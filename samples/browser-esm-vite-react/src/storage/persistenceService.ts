import { IWorkspaceStorage, IndexedDBWorkspaceStorage, WorkspaceData, WorkspaceState, WorkspaceLayout } from './workspaceStorage';
import { FileNode } from '../types/fileSystem';

export interface PersistenceStatus {
	isDirty: boolean;
	lastSavedAt: Date | null;
	error: string | null;
}

export class PersistenceService {
	private storage: IWorkspaceStorage;
	private debounceTimer: any = null;
	private pendingFileSaves = new Map<string, FileNode>();
	private statusListeners = new Set<(status: PersistenceStatus) => void>();
	private currentStatus: PersistenceStatus = {
		isDirty: false,
		lastSavedAt: null,
		error: null
	};

	constructor(storage?: IWorkspaceStorage) {
		this.storage =
			storage ||
			new IndexedDBWorkspaceStorage((err) => {
				this.reportError(`Storage Error: ${err.message || 'Failed writing to disk'}`);
			});

		this.setupWindowListeners();
	}

	private setupWindowListeners(): void {
		if (typeof window === 'undefined') return;

		// Immediate flush on tab switch / window blur
		window.addEventListener('blur', () => {
			this.flushPendingSync();
		});

		// Immediate flush on page hide / visibilitychange
		document.addEventListener('visibilitychange', () => {
			if (document.visibilityState === 'hidden') {
				this.flushPendingSync();
			}
		});

		// Immediate flush on beforeunload
		window.addEventListener('beforeunload', () => {
			this.flushPendingSync();
		});
	}

	public onStatusChange(cb: (status: PersistenceStatus) => void): () => void {
		this.statusListeners.add(cb);
		cb(this.currentStatus);
		return () => this.statusListeners.delete(cb);
	}

	public async loadWorkspace(): Promise<WorkspaceData | null> {
		return this.storage.loadWorkspace();
	}

	public async persistStructureImmediately(files: Record<string, FileNode>): Promise<void> {
		try {
			await this.storage.saveAllFiles(files);
			this.updateStatus({ error: null });
		} catch (err: any) {
			this.reportError(`Failed saving file structure: ${err.message}`);
		}
	}

	public async persistFileImmediately(node: FileNode): Promise<void> {
		try {
			this.pendingFileSaves.delete(node.id);
			await this.storage.saveFile(node);
			this.updateStatus({
				isDirty: this.pendingFileSaves.size > 0,
				lastSavedAt: new Date(),
				error: null
			});
		} catch (err: any) {
			this.reportError(`Failed saving file "${node.name}": ${err.message}`);
		}
	}

	public async persistDeleteImmediately(id: string): Promise<void> {
		try {
			this.pendingFileSaves.delete(id);
			await this.storage.deleteNode(id);
			this.updateStatus({
				isDirty: this.pendingFileSaves.size > 0,
				error: null
			});
		} catch (err: any) {
			this.reportError(`Failed deleting file: ${err.message}`);
		}
	}

	public scheduleAutosave(node: FileNode, delayMs = 400): void {
		this.pendingFileSaves.set(node.id, node);
		this.updateStatus({ isDirty: true });

		if (this.debounceTimer) {
			clearTimeout(this.debounceTimer);
		}

		this.debounceTimer = setTimeout(() => {
			this.debounceTimer = null;
			this.flushPending();
		}, delayMs);
	}

	public async flushPending(): Promise<void> {
		if (this.debounceTimer) {
			clearTimeout(this.debounceTimer);
			this.debounceTimer = null;
		}

		if (this.pendingFileSaves.size === 0) {
			this.updateStatus({ isDirty: false });
			return;
		}

		const toSave = Array.from(this.pendingFileSaves.values());
		this.pendingFileSaves.clear();

		try {
			for (const file of toSave) {
				await this.storage.saveFile(file);
			}
			this.updateStatus({
				isDirty: this.pendingFileSaves.size > 0,
				lastSavedAt: new Date(),
				error: null
			});
		} catch (err: any) {
			this.reportError(`Autosave write failed: ${err.message}`);
		}
	}

	private flushPendingSync(): void {
		if (this.pendingFileSaves.size > 0) {
			this.flushPending();
		}
	}

	public async persistState(state: WorkspaceState): Promise<void> {
		try {
			await this.storage.saveState(state);
		} catch (err: any) {
			console.error('Failed saving workspace state:', err);
		}
	}

	public async persistLayout(layout: WorkspaceLayout): Promise<void> {
		try {
			await this.storage.saveLayout(layout);
		} catch (err: any) {
			console.error('Failed saving layout:', err);
		}
	}

	private updateStatus(partial: Partial<PersistenceStatus>): void {
		this.currentStatus = { ...this.currentStatus, ...partial };
		this.statusListeners.forEach((cb) => {
			try {
				cb(this.currentStatus);
			} catch (e) {
				console.error('Error in persistence status listener:', e);
			}
		});
	}

	private reportError(msg: string): void {
		this.updateStatus({ error: msg });
	}
}

export const persistenceService = new PersistenceService();
