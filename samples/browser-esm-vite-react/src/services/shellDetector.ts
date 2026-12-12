/**
 * ShellDetector
 *
 * Implements idle vs running detection for the terminal session.
 * 1. Primary: parses shell integration prompt markers (OSC 133 sequences) emitted by modern shells.
 *    - OSC 133 ; A ST: Prompt start -> idle
 *    - OSC 133 ; B ST: Command start -> running
 *    - OSC 133 ; C ST: Command execution / output -> running
 *    - OSC 133 ; D [; exitcode] ST: Command finished -> idle
 *
 * 2. Fallback Heuristic: for standard shells without OSC 133 (e.g. default Windows PowerShell, bash):
 *    - Explicit command trigger transitions to 'running'.
 *    - Stream inspection checks for typical prompt signatures (PS ...>, $, #, >, ❯) at line ends.
 *    - Debounced output settling (150ms of silence after a prompt marker is observed) confirms 'idle'.
 *    - SIGINT cancels execution and restores 'idle'.
 */

export type ExecutionState = 'idle' | 'running';

export class ShellDetector {
	private state: ExecutionState = 'idle';
	private listeners = new Set<(state: ExecutionState) => void>();
	private hasOsc133Support = false;
	private settleTimer: any = null;
	private recentBuffer = '';

	// OSC 133 detection regex: ESC ] 133 ; <command> [; <args>] (BEL | ESC \)
	private readonly osc133Regex = /\x1b\]133;([A-D])(?:;([^\x07\x1b]*))?(?:\x07|\x1b\\)/g;

	// Heuristic prompt regex patterns (stripped of ANSI escape codes)
	private readonly promptPatterns = [
		/PS\s+[A-Za-z]:\\[^>\r\n]*>\s*$/, // Windows PowerShell standard prompt
		/PS>[ ]*$/, // Simplified PowerShell
		/[a-zA-Z0-9_\-.~/]+@[a-zA-Z0-9_\-.]+:[^$#\r\n]*[$#]\s*$/, // Linux user@host:path$
		/(?:^|\r|\n)[^>\r\n$#%❯]{0,40}[$#%❯]\s*$/, // Bash / Zsh / Fish prompt characters
		/(?:^|\r|\n)>>>\s*$/, // Python REPL prompt
		/(?:^|\r|\n)>\s*$/ // Generic arrow prompt
	];

	public getState(): ExecutionState {
		return this.state;
	}

	public onExecutionChange(cb: (state: ExecutionState) => void): () => void {
		this.listeners.add(cb);
		cb(this.state);
		return () => this.listeners.delete(cb);
	}

	public notifyCommandSent(command?: string): void {
		// When user submits a command via Enter, mark as running immediately
		if (this.settleTimer) {
			clearTimeout(this.settleTimer);
			this.settleTimer = null;
		}
		this.setState('running');
	}

	public notifySigint(): void {
		// Program was sent SIGINT
		if (this.settleTimer) {
			clearTimeout(this.settleTimer);
		}
		// Expect prompt to return soon
		this.settleTimer = setTimeout(() => {
			this.setState('idle');
		}, 200);
	}

	public notifyDataReceived(rawChunk: string): void {
		// 1. Check for OSC 133 sequences first
		let match: RegExpExecArray | null;
		let foundOsc = false;

		while ((match = this.osc133Regex.exec(rawChunk)) !== null) {
			foundOsc = true;
			this.hasOsc133Support = true;
			const oscType = match[1];

			if (oscType === 'A' || oscType === 'D') {
				this.setState('idle');
			} else if (oscType === 'B' || oscType === 'C') {
				this.setState('running');
			}
		}

		if (foundOsc) return;

		// 2. Fallback heuristic if OSC 133 is not emitted by the active shell
		// Accumulate recent chunk up to 500 chars to check for multi-packet prompts
		this.recentBuffer = (this.recentBuffer + rawChunk).slice(-600);
		const cleanText = this.stripAnsi(this.recentBuffer);

		// Check if tail of stream matches prompt signatures
		const isAtPrompt = this.promptPatterns.some((pattern) => pattern.test(cleanText));

		if (isAtPrompt) {
			// Delay slightly to ensure output stream has truly settled
			if (this.settleTimer) clearTimeout(this.settleTimer);
			this.settleTimer = setTimeout(() => {
				this.setState('idle');
			}, 180);
		} else if (this.state === 'running') {
			// Still spitting out program output or waiting for input
			if (this.settleTimer) {
				clearTimeout(this.settleTimer);
				this.settleTimer = null;
			}
		}
	}

	private setState(newState: ExecutionState): void {
		if (this.state !== newState) {
			this.state = newState;
			this.listeners.forEach((cb) => {
				try {
					cb(newState);
				} catch (e) {
					console.error('Error in ExecutionChange listener:', e);
				}
			});
		}
	}

	private stripAnsi(str: string): string {
		// Strips standard ANSI CSI and OSC escape sequences
		return str
			.replace(/\x1b\[[0-9;?]*[a-zA-Z]/g, '')
			.replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g, '')
			.replace(/\x1b[()][AB012]/g, '');
	}
}
