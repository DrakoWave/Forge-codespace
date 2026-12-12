import { FileNode } from '../types/fileSystem';
import {
	AI_API_KEY_STORAGE_KEY,
	ONLINE_COMPILER_KEY_STORAGE_KEY,
	AI_ENABLED_STORAGE_KEY
} from '../components/ConfigModal';

const ONLINE_COMPILER_ENABLED_KEY = 'forge_online_compiler_enabled';

export interface OnlineExecutionPlan {
	isRunCommand: boolean;
	entryFilePath: string | null;
	extraFilePaths: string[];
	compiler: string | null;
	needsStdin: boolean;
	stdinSourcePath: string | null;
	stdinHint?: string;
	suggestedSampleStdin?: string;
	usedAI: boolean;
}

export interface OnlineCompileResult {
	output: string;
	error: string;
	status: string;
	exitCode: number | null;
	time: string | number | null;
	memory: number | null;
	isGuest: boolean;
}

class OnlineCompilerService {
	private enabled: boolean;
	private listeners = new Set<(enabled: boolean) => void>();

	constructor() {
		try {
			this.enabled = localStorage.getItem(ONLINE_COMPILER_ENABLED_KEY) === 'true';
		} catch {
			this.enabled = false;
		}
	}

	public isEnabled(): boolean {
		return this.enabled;
	}

	public setEnabled(val: boolean): void {
		if (this.enabled !== val) {
			this.enabled = val;
			try {
				localStorage.setItem(ONLINE_COMPILER_ENABLED_KEY, String(val));
			} catch {}
			this.listeners.forEach((cb) => cb(val));
		}
	}

	public toggle(): boolean {
		this.setEnabled(!this.enabled);
		return this.enabled;
	}

	public onChange(cb: (enabled: boolean) => void): () => void {
		this.listeners.add(cb);
		cb(this.enabled);
		return () => this.listeners.delete(cb);
	}

	public async planExecution(
		command: string,
		activeFilePath: string | null,
		files: Record<string, FileNode>
	): Promise<OnlineExecutionPlan> {
		const workspaceFiles = Object.values(files)
			.filter((f) => f.type === 'file')
			.map((f) => ({ path: f.path, content: f.content || '' }));

		let geminiApiKey: string | undefined;
		let aiEnabled = true;
		try {
			aiEnabled = localStorage.getItem(AI_ENABLED_STORAGE_KEY) !== 'false';
			geminiApiKey = aiEnabled ? localStorage.getItem(AI_API_KEY_STORAGE_KEY) || undefined : undefined;
		} catch {}

		const res = await fetch('/api/compile-plan', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				command,
				activeFilePath,
				workspaceFiles,
				geminiApiKey,
				aiEnabled
			})
		});

		if (!res.ok) {
			throw new Error(`Compile planner HTTP ${res.status}`);
		}

		return (await res.json()) as OnlineExecutionPlan;
	}

	public async runCompiled(options: {
		compiler: string;
		code: string;
		input: string;
		extraFiles: { name: string; content: string }[];
	}): Promise<OnlineCompileResult> {
		let onlineCompilerApiKey: string | undefined;
		try {
			onlineCompilerApiKey = localStorage.getItem(ONLINE_COMPILER_KEY_STORAGE_KEY) || undefined;
		} catch {}

		const res = await fetch('/api/compile-run', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				...options,
				onlineCompilerApiKey
			})
		});

		const data = await res.json();
		if (!res.ok) {
			throw new Error(data?.error || `Online compiler HTTP ${res.status}`);
		}
		return data as OnlineCompileResult;
	}
}

export const onlineCompilerService = new OnlineCompilerService();
