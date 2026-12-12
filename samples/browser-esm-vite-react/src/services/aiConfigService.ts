export type AIMode = 'bot' | 'diagnose' | 'active-monitoring';
export type AIHelpfulness = 'review' | 'tutor' | 'auto-fix';

export interface AIConfigState {
	mode: AIMode;
	helpfulness: AIHelpfulness;
}

const AI_MODE_STORAGE_KEY = 'forge_ai_mode';
const AI_HELPFULNESS_STORAGE_KEY = 'forge_ai_helpfulness';

class AIConfigService {
	private state: AIConfigState;
	private listeners = new Set<(state: AIConfigState) => void>();

	constructor() {
		let mode: AIMode = 'bot';
		let helpfulness: AIHelpfulness = 'tutor';

		try {
			const savedMode = localStorage.getItem(AI_MODE_STORAGE_KEY);
			if (savedMode === 'bot' || savedMode === 'diagnose' || savedMode === 'active-monitoring') {
				mode = savedMode;
			}
			const savedHelp = localStorage.getItem(AI_HELPFULNESS_STORAGE_KEY);
			if (savedHelp === 'review' || savedHelp === 'tutor' || savedHelp === 'auto-fix') {
				helpfulness = savedHelp;
			}
		} catch {}

		if (helpfulness === 'review' && mode === 'active-monitoring') {
			mode = 'diagnose';
		}

		this.state = { mode, helpfulness };
	}

	public getConfig(): AIConfigState {
		return this.state;
	}

	public setConfig(partial: Partial<AIConfigState>): void {
		const next: AIConfigState = {
			...this.state,
			...partial
		};

		if (next.helpfulness === 'review' && next.mode === 'active-monitoring') {
			next.mode = 'diagnose';
		}

		if (next.mode === this.state.mode && next.helpfulness === this.state.helpfulness) {
			return;
		}

		this.state = next;
		try {
			localStorage.setItem(AI_MODE_STORAGE_KEY, next.mode);
			localStorage.setItem(AI_HELPFULNESS_STORAGE_KEY, next.helpfulness);
		} catch {}

		this.listeners.forEach((cb) => {
			try {
				cb(this.state);
			} catch {}
		});
	}

	public onChange(cb: (state: AIConfigState) => void): () => void {
		this.listeners.add(cb);
		cb(this.state);
		return () => this.listeners.delete(cb);
	}
}

export const aiConfigService = new AIConfigService();
