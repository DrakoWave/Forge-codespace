import {
	ITerminalTransport,
	WebSocketTerminalTransport,
	ConnectionStatus
} from './terminalTransport';
import { ShellDetector, ExecutionState } from './shellDetector';

export interface TerminalStatusEvent {
	connection: ConnectionStatus;
	execution: ExecutionState;
}

export class TerminalSession {
	private transport: ITerminalTransport;
	private shellDetector: ShellDetector;
	private statusListeners = new Set<(event: TerminalStatusEvent) => void>();
	private runCompleteListeners = new Set<(recentOutput: string) => void>();
	private recentOutputBuffer = '';
	private prevExecution: ExecutionState = 'idle';
	private unsubscribeTransportData?: () => void;
	private unsubscribeTransportStatus?: () => void;
	private unsubscribeDetector?: () => void;

	constructor(customTransport?: ITerminalTransport) {
		this.transport = customTransport || new WebSocketTerminalTransport();
		this.shellDetector = new ShellDetector();

		// Pipe raw data from transport to shell detector & rolling output buffer
		this.unsubscribeTransportData = this.transport.onData((data) => {
			this.appendOutputBuffer(data);
			this.shellDetector.notifyDataReceived(data);
		});

		// Forward status changes
		this.unsubscribeTransportStatus = this.transport.onStatus(() => {
			this.emitStatus();
		});

		this.unsubscribeDetector = this.shellDetector.onExecutionChange((execState) => {
			if (this.prevExecution === 'running' && execState === 'idle') {
				this.emitRunComplete();
			}
			this.prevExecution = execState;
			this.emitStatus();
		});

		// Auto attach
		this.transport.attach();
	}

	private appendOutputBuffer(raw: string): void {
		const clean = raw
			.replace(/\x1b\[[0-9;?]*[a-zA-Z]/g, '')
			.replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g, '')
			.replace(/\x1b[()][AB012]/g, '');
		this.recentOutputBuffer = (this.recentOutputBuffer + clean).slice(-4500);
	}

	public getRecentOutput(): string {
		const lines = this.recentOutputBuffer.split(/\r?\n/);
		return lines.slice(-60).join('\n').trim();
	}

	public recordExternalOutput(text: string): void {
		this.appendOutputBuffer(text);
	}

	public notifyExternalRunComplete(): void {
		this.emitRunComplete();
	}

	public onRunComplete(cb: (recentOutput: string) => void): () => void {
		this.runCompleteListeners.add(cb);
		return () => this.runCompleteListeners.delete(cb);
	}

	private emitRunComplete(): void {
		const snapshot = this.getRecentOutput();
		this.runCompleteListeners.forEach((cb) => {
			try {
				cb(snapshot);
			} catch (err) {
				console.error('Error in onRunComplete listener:', err);
			}
		});
	}

	public getStatus(): TerminalStatusEvent {
		return {
			connection: this.transport.getStatus(),
			execution: this.shellDetector.getState()
		};
	}

	public isProgramRunning(): boolean {
		return this.shellDetector.getState() === 'running';
	}

	public isConnected(): boolean {
		return this.transport.getStatus() === 'connected';
	}

	public write(data: string): void {
		if (data.includes('\r') || data.includes('\n')) {
			this.shellDetector.notifyCommandSent(data);
		}
		this.transport.input(data);
	}

	/**
	 * Line replacement logic:
	 * If the shell is at a prompt and has partial text, replace that line entirely
	 * with the new command without clearing scrollback or screen.
	 *
	 * - PSReadLine / PowerShell: Escape (\x1b) clears the line buffer back to prompt.
	 * - Bash / readline: Ctrl+U (\x15) or Ctrl+E followed by Ctrl+U clears to line start.
	 * Sending \x15\x1b clears both bash and PowerShell prompts cleanly.
	 */
	public replaceCommandLine(newCommand: string): void {
		// Line-clear sequence for bash (\x15) and PowerShell/PSReadLine (\x1b)
		const lineClearSequence = '\x15\x1b';
		this.shellDetector.notifyCommandSent(newCommand);
		this.transport.input(`${lineClearSequence}${newCommand}\r`);
	}

	public signal(sig: 'SIGINT' | 'SIGTERM' = 'SIGINT'): void {
		this.shellDetector.notifySigint();
		this.transport.signal(sig);
	}

	public resize(cols: number, rows: number): void {
		this.transport.resize(cols, rows);
	}

	/**
	 * Raw output subscription.
	 * Note: The main bottom terminal (xterm.js) is the ONLY place that renders output and subscribes to this.
	 */
	public onData(cb: (data: string) => void): () => void {
		return this.transport.onData(cb);
	}

	/**
	 * High-level status subscription (Connection + Execution state).
	 * The Quick Terminal subscribes only to status events, never raw output.
	 */
	public onStatus(cb: (event: TerminalStatusEvent) => void): () => void {
		this.statusListeners.add(cb);
		cb(this.getStatus());
		return () => this.statusListeners.delete(cb);
	}

	public setTransport(newTransport: ITerminalTransport): void {
		this.transport.detach();
		this.unsubscribeTransportData?.();
		this.unsubscribeTransportStatus?.();

		this.transport = newTransport;
		this.unsubscribeTransportData = this.transport.onData((data) => {
			this.shellDetector.notifyDataReceived(data);
		});
		this.unsubscribeTransportStatus = this.transport.onStatus(() => {
			this.emitStatus();
		});

		this.transport.attach();
		this.emitStatus();
	}

	private emitStatus(): void {
		const status = this.getStatus();
		this.statusListeners.forEach((cb) => {
			try {
				cb(status);
			} catch (err) {
				console.error('Error in TerminalSession onStatus listener:', err);
			}
		});
	}

	public destroy(): void {
		this.unsubscribeTransportData?.();
		this.unsubscribeTransportStatus?.();
		this.unsubscribeDetector?.();
		this.transport.detach();
		this.statusListeners.clear();
	}
}

// Global shared singleton for the application
export const terminalSession = new TerminalSession();
