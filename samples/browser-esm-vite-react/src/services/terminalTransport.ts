export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

export interface ITerminalTransport {
	attach(): void;
	detach(): void;
	input(data: string): void;
	resize(cols: number, rows: number): void;
	signal(sig: 'SIGINT' | 'SIGTERM'): void;
	onData(cb: (data: string) => void): () => void;
	onStatus(cb: (status: ConnectionStatus) => void): () => void;
	getStatus(): ConnectionStatus;
}

export class WebSocketTerminalTransport implements ITerminalTransport {
	private ws: WebSocket | null = null;
	private status: ConnectionStatus = 'disconnected';
	private dataListeners = new Set<(data: string) => void>();
	private statusListeners = new Set<(status: ConnectionStatus) => void>();
	private reconnectTimer: any = null;
	private reconnectAttempts = 0;
	private isIntentionallyClosed = false;
	private lastCols = 80;
	private lastRows = 24;

	constructor(private getWsUrl?: () => string) {}

	private defaultWsUrl(): string {
		const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
		return `${protocol}//${window.location.host}/terminal`;
	}

	public attach(): void {
		this.isIntentionallyClosed = false;
		if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
			return;
		}
		this.connect();
	}

	public detach(): void {
		this.isIntentionallyClosed = true;
		if (this.reconnectTimer) {
			clearTimeout(this.reconnectTimer);
			this.reconnectTimer = null;
		}
		if (this.ws) {
			this.ws.close();
			this.ws = null;
		}
		this.updateStatus('disconnected');
	}

	public input(data: string): void {
		if (this.ws && this.ws.readyState === WebSocket.OPEN) {
			this.ws.send(data);
		}
	}

	public resize(cols: number, rows: number): void {
		this.lastCols = cols;
		this.lastRows = rows;
		if (this.ws && this.ws.readyState === WebSocket.OPEN) {
			this.ws.send(JSON.stringify({ type: 'resize', cols, rows }));
		}
	}

	public signal(sig: 'SIGINT' | 'SIGTERM'): void {
		if (sig === 'SIGINT') {
			this.input('\x03');
		} else {
			this.input('\x1c'); // SIGQUIT / terminate
		}
	}

	public onData(cb: (data: string) => void): () => void {
		this.dataListeners.add(cb);
		return () => this.dataListeners.delete(cb);
	}

	public onStatus(cb: (status: ConnectionStatus) => void): () => void {
		this.statusListeners.add(cb);
		cb(this.status);
		return () => this.statusListeners.delete(cb);
	}

	public getStatus(): ConnectionStatus {
		return this.status;
	}

	private connect(): void {
		const url = this.getWsUrl ? this.getWsUrl() : this.defaultWsUrl();
		this.updateStatus('connecting');

		try {
			this.ws = new WebSocket(url);
		} catch (err) {
			this.updateStatus('error');
			this.scheduleReconnect();
			return;
		}

		this.ws.onopen = () => {
			this.reconnectAttempts = 0;
			this.updateStatus('connected');
			// Resync dimensions on connect
			if (this.lastCols && this.lastRows) {
				this.resize(this.lastCols, this.lastRows);
			}
		};

		this.ws.onmessage = (event) => {
			const data = typeof event.data === 'string' ? event.data : String(event.data);
			this.dataListeners.forEach((cb) => {
				try {
					cb(data);
				} catch (e) {
					console.error('Error in onData listener:', e);
				}
			});
		};

		this.ws.onerror = () => {
			this.updateStatus('error');
		};

		this.ws.onclose = () => {
			this.ws = null;
			this.updateStatus('disconnected');
			if (!this.isIntentionallyClosed) {
				this.scheduleReconnect();
			}
		};
	}

	private updateStatus(newStatus: ConnectionStatus): void {
		if (this.status !== newStatus) {
			this.status = newStatus;
			this.statusListeners.forEach((cb) => cb(newStatus));
		}
	}

	private scheduleReconnect(): void {
		if (this.isIntentionallyClosed || this.reconnectTimer) return;
		const delay = Math.min(1000 * Math.pow(1.5, this.reconnectAttempts), 8000);
		this.reconnectAttempts++;
		this.reconnectTimer = setTimeout(() => {
			this.reconnectTimer = null;
			this.connect();
		}, delay);
	}
}
