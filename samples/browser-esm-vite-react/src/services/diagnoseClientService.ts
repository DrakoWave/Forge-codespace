import { AI_API_KEY_STORAGE_KEY, AI_ENABLED_STORAGE_KEY } from '../components/ConfigModal';
import { aiConfigService, AIHelpfulness } from './aiConfigService';
import { aiQuotaService, isQuotaErrorMessage } from './aiQuotaService';

export interface DiagnosticItem {
	line: number;
	endLine: number;
	severity: 'error' | 'improvement';
	title: string;
	message: string;
	patch?: string;
}

export interface DiagnoseResult {
	score: number;
	timeComplexity: string;
	spaceComplexity: string;
	optimizationSummary: string;
	suggestions: string[];
	items: DiagnosticItem[];
	filename: string;
	timestamp: number;
}

export interface DiagnoseState {
	result: DiagnoseResult | null;
	isScanning: boolean;
	error: string | null;
	reviewPulseId: number;
}

class DiagnoseClientService {
	private state: DiagnoseState = {
		result: null,
		isScanning: false,
		error: null,
		reviewPulseId: 0
	};
	private listeners = new Set<(state: DiagnoseState) => void>();
	private activeController: AbortController | null = null;
	private lastScannedHash = '';

	public getState(): DiagnoseState {
		return this.state;
	}

	public onChange(cb: (state: DiagnoseState) => void): () => void {
		this.listeners.add(cb);
		cb(this.state);
		return () => this.listeners.delete(cb);
	}

	private emit(partial: Partial<DiagnoseState>): void {
		this.state = { ...this.state, ...partial };
		this.listeners.forEach((cb) => {
			try {
				cb(this.state);
			} catch {}
		});
	}

	public clear(): void {
		this.activeController?.abort();
		this.activeController = null;
		this.lastScannedHash = '';
		this.emit({ result: null, isScanning: false, error: null });
	}

	public async scan(options: {
		filename: string;
		code: string;
		language: string;
		terminalOutput?: string;
		force?: boolean;
		pulseReview?: boolean;
		helpfulnessOverride?: AIHelpfulness;
	}): Promise<DiagnoseResult | null> {
		const {
			filename,
			code,
			language,
			terminalOutput = '',
			force = false,
			pulseReview = false,
			helpfulnessOverride
		} = options;

		try {
			if (localStorage.getItem(AI_ENABLED_STORAGE_KEY) === 'false') {
				return null;
			}
		} catch {}

		const helpfulness = helpfulnessOverride || aiConfigService.getConfig().helpfulness;
		const hash = `${filename}|${helpfulness}|${code}|${terminalOutput.slice(-400)}`;
		if (!force && hash === this.lastScannedHash && this.state.result) {
			if (pulseReview) {
				this.emit({ reviewPulseId: this.state.reviewPulseId + 1 });
			}
			return this.state.result;
		}

		this.activeController?.abort();
		const controller = new AbortController();
		this.activeController = controller;

		this.emit({ isScanning: true, error: null });

		let apiKey: string | undefined;
		try {
			apiKey = localStorage.getItem(AI_API_KEY_STORAGE_KEY) || undefined;
		} catch {}

		try {
			const res = await fetch('/api/diagnose', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				signal: controller.signal,
				body: JSON.stringify({
					filename,
					code,
					language,
					terminalOutput,
					helpfulness,
					apiKey
				})
			});

			const data = await res.json();
			if (!res.ok) {
				const errMsg = data?.error || `Diagnose HTTP ${res.status}`;
				if (isQuotaErrorMessage(res.status, errMsg)) {
					aiQuotaService.markLimitReached(errMsg);
				}
				throw new Error(errMsg);
			}

			if (data?.tokenUsage) {
				aiQuotaService.recordUsage(data.tokenUsage);
			}

			const result: DiagnoseResult = {
				...data,
				filename,
				timestamp: Date.now()
			};

			this.lastScannedHash = hash;
			this.emit({
				result,
				isScanning: false,
				error: null,
				reviewPulseId: pulseReview ? this.state.reviewPulseId + 1 : this.state.reviewPulseId
			});
			return result;
		} catch (err: any) {
			if (err?.name === 'AbortError') {
				return null;
			}
			this.emit({
				isScanning: false,
				error: err?.message || 'Diagnosis failed'
			});
			return null;
		} finally {
			if (this.activeController === controller) {
				this.activeController = null;
			}
		}
	}
}

export const diagnoseClientService = new DiagnoseClientService();
