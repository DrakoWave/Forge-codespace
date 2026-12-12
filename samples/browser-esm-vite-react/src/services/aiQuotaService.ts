export interface TokenUsage {
	inputTokens: number;
	outputTokens: number;
	totalTokens: number;
}

export interface AIQuotaState {
	date: string;
	inputTokens: number;
	outputTokens: number;
	totalTokens: number;
	requests: number;
	dailyLimit: number;
	limitReachedReason: string | null;
}

const QUOTA_USAGE_STORAGE_KEY = 'forge_ai_quota_usage';
const QUOTA_LIMIT_STORAGE_KEY = 'forge_ai_quota_limit';
export const DEFAULT_DAILY_TOKEN_LIMIT = 250000;
export const SAFE_QUOTA_PERCENT = 75;

function getTodayKey(): string {
	return new Date().toISOString().slice(0, 10);
}

export function isQuotaErrorMessage(status: number, message: string): boolean {
	if (status === 429) return true;
	const lower = (message || '').toLowerCase();
	return (
		lower.includes('quota') ||
		lower.includes('rate limit') ||
		lower.includes('resource_exhausted') ||
		lower.includes('too many requests')
	);
}

class AIQuotaService {
	private state: AIQuotaState;
	private listeners = new Set<(state: AIQuotaState) => void>();

	constructor() {
		this.state = this.loadState();
	}

	private loadState(): AIQuotaState {
		const today = getTodayKey();
		let dailyLimit = DEFAULT_DAILY_TOKEN_LIMIT;
		let saved: Partial<AIQuotaState> | null = null;

		try {
			const rawLimit = localStorage.getItem(QUOTA_LIMIT_STORAGE_KEY);
			if (rawLimit) {
				const parsedLimit = parseInt(rawLimit, 10);
				if (Number.isFinite(parsedLimit) && parsedLimit >= 1000) {
					dailyLimit = parsedLimit;
				}
			}

			const rawUsage = localStorage.getItem(QUOTA_USAGE_STORAGE_KEY);
			if (rawUsage) {
				saved = JSON.parse(rawUsage);
			}
		} catch {}

		if (saved && saved.date === today) {
			return {
				date: today,
				inputTokens: Number(saved.inputTokens) || 0,
				outputTokens: Number(saved.outputTokens) || 0,
				totalTokens: Number(saved.totalTokens) || 0,
				requests: Number(saved.requests) || 0,
				dailyLimit,
				limitReachedReason: typeof saved.limitReachedReason === 'string' ? saved.limitReachedReason : null
			};
		}

		return {
			date: today,
			inputTokens: 0,
			outputTokens: 0,
			totalTokens: 0,
			requests: 0,
			dailyLimit,
			limitReachedReason: null
		};
	}

	private persistAndEmit(): void {
		try {
			localStorage.setItem(QUOTA_LIMIT_STORAGE_KEY, String(this.state.dailyLimit));
			localStorage.setItem(QUOTA_USAGE_STORAGE_KEY, JSON.stringify(this.state));
		} catch {}

		this.listeners.forEach((cb) => {
			try {
				cb(this.state);
			} catch {}
		});
	}

	private ensureToday(): void {
		const today = getTodayKey();
		if (this.state.date !== today) {
			this.state = {
				date: today,
				inputTokens: 0,
				outputTokens: 0,
				totalTokens: 0,
				requests: 0,
				dailyLimit: this.state.dailyLimit,
				limitReachedReason: null
			};
			this.persistAndEmit();
		}
	}

	public getState(): AIQuotaState {
		this.ensureToday();
		return this.state;
	}

	public getUsagePercent(): number {
		const s = this.getState();
		if (s.dailyLimit <= 0) return 100;
		return Math.min(100, Math.round((s.totalTokens / s.dailyLimit) * 100));
	}

	public isLimitReached(): boolean {
		const s = this.getState();
		return Boolean(s.limitReachedReason) || s.totalTokens >= s.dailyLimit;
	}

	public recordUsage(usage?: Partial<TokenUsage> | null): void {
		this.ensureToday();
		const input = Math.max(0, Number(usage?.inputTokens) || 0);
		const output = Math.max(0, Number(usage?.outputTokens) || 0);
		const total = Math.max(input + output, Number(usage?.totalTokens) || 0);

		this.state = {
			...this.state,
			inputTokens: this.state.inputTokens + input,
			outputTokens: this.state.outputTokens + output,
			totalTokens: this.state.totalTokens + total,
			requests: this.state.requests + 1,
			limitReachedReason: null
		};
		this.persistAndEmit();
	}

	public markLimitReached(reason: string): void {
		this.ensureToday();
		this.state = {
			...this.state,
			limitReachedReason: reason || 'API rate/token quota limit reached.'
		};
		this.persistAndEmit();
	}

	public setDailyLimit(limit: number): void {
		const clean = Math.max(1000, Math.round(Number(limit) || DEFAULT_DAILY_TOKEN_LIMIT));
		this.state = {
			...this.state,
			dailyLimit: clean
		};
		this.persistAndEmit();
	}

	public resetUsage(): void {
		this.state = {
			date: getTodayKey(),
			inputTokens: 0,
			outputTokens: 0,
			totalTokens: 0,
			requests: 0,
			dailyLimit: this.state.dailyLimit,
			limitReachedReason: null
		};
		this.persistAndEmit();
	}

	public onChange(cb: (state: AIQuotaState) => void): () => void {
		this.listeners.add(cb);
		cb(this.getState());
		return () => this.listeners.delete(cb);
	}
}

export const aiQuotaService = new AIQuotaService();
