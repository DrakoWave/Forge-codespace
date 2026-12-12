import { FileNode } from '../types/fileSystem';

export interface WorkspaceLayout {
	sidebarWidth: number;
	isSidebarOpen: boolean;
	terminalHeight: number;
	isTerminalOpen: boolean;
	aiPanelWidth: number;
	isAIOpen: boolean;
}

export interface WorkspaceState {
	openFileIds: string[];
	activeFileId: string | null;
	rootFolderName: string;
	cursorPositions?: Record<string, { lineNumber: number; column: number }>;
}

export interface WorkspaceData {
	files: Record<string, FileNode>;
	state: WorkspaceState;
	layout: WorkspaceLayout;
}

export interface IWorkspaceStorage {
	loadWorkspace(): Promise<WorkspaceData | null>;
	saveFile(node: FileNode): Promise<void>;
	saveAllFiles(files: Record<string, FileNode>): Promise<void>;
	deleteNode(id: string): Promise<void>;
	saveState(state: WorkspaceState): Promise<void>;
	saveLayout(layout: WorkspaceLayout): Promise<void>;
}

const DB_NAME = 'ForgeWorkspaceDB';
const DB_VERSION = 1;
const STORE_FILES = 'files';
const STORE_META = 'metadata';

/**
 * IndexedDB-backed Workspace Storage Adapter
 * Provides high-quota asynchronous storage for all files, state, and layouts.
 * Easily swapped with a Linux server backend in the future.
 */
export class IndexedDBWorkspaceStorage implements IWorkspaceStorage {
	private dbPromise: Promise<IDBDatabase> | null = null;
	private onErrorCallback?: (err: Error) => void;

	constructor(onError?: (err: Error) => void) {
		this.onErrorCallback = onError;
	}

	private getDB(): Promise<IDBDatabase> {
		if (this.dbPromise) return this.dbPromise;

		this.dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
			if (typeof indexedDB === 'undefined') {
				reject(new Error('IndexedDB is not supported in this environment'));
				return;
			}

			const request = indexedDB.open(DB_NAME, DB_VERSION);

			request.onupgradeneeded = (event) => {
				const db = (event.target as IDBOpenDBRequest).result;
				if (!db.objectStoreNames.contains(STORE_FILES)) {
					db.createObjectStore(STORE_FILES, { keyPath: 'id' });
				}
				if (!db.objectStoreNames.contains(STORE_META)) {
					db.createObjectStore(STORE_META, { keyPath: 'key' });
				}
			};

			request.onsuccess = () => {
				resolve(request.result);
			};

			request.onerror = () => {
				const err = request.error || new Error('Failed to open IndexedDB');
				this.onErrorCallback?.(err);
				reject(err);
			};
		});

		return this.dbPromise;
	}

	private sanitizeNode(node: FileNode): Record<string, any> {
		return {
			id: node.id,
			name: node.name,
			path: node.path,
			type: node.type,
			content: node.content ?? '',
			parentId: node.parentId,
			isOpen: node.isOpen
		};
	}

	public async loadWorkspace(): Promise<WorkspaceData | null> {
		try {
			const db = await this.getDB();

			const files = await new Promise<Record<string, FileNode>>((resolve, reject) => {
				const tx = db.transaction(STORE_FILES, 'readonly');
				const store = tx.objectStore(STORE_FILES);
				const req = store.getAll();

				req.onsuccess = () => {
					const list: FileNode[] = req.result || [];
					const map: Record<string, FileNode> = {};
					list.forEach((item) => {
						map[item.id] = item;
					});
					resolve(map);
				};
				req.onerror = () => reject(req.error);
			});

			// If no files in IndexedDB, return null to allow initial files fallback
			if (Object.keys(files).length === 0) {
				return null;
			}

			const meta = await new Promise<Record<string, any>>((resolve, reject) => {
				const tx = db.transaction(STORE_META, 'readonly');
				const store = tx.objectStore(STORE_META);
				const req = store.getAll();

				req.onsuccess = () => {
					const result: Record<string, any> = {};
					(req.result || []).forEach((item: { key: string; value: any }) => {
						result[item.key] = item.value;
					});
					resolve(result);
				};
				req.onerror = () => reject(req.error);
			});

			const state: WorkspaceState = meta['workspace_state'] || {
				openFileIds: ['2'],
				activeFileId: '2',
				rootFolderName: 'project'
			};

			const layout: WorkspaceLayout = meta['workspace_layout'] || {
				sidebarWidth: 260,
				isSidebarOpen: true,
				terminalHeight: 220,
				isTerminalOpen: false,
				aiPanelWidth: 340,
				isAIOpen: false
			};

			return { files, state, layout };
		} catch (err: any) {
			console.error('Error loading workspace from IndexedDB:', err);
			this.onErrorCallback?.(err);
			return null;
		}
	}

	public async saveFile(node: FileNode): Promise<void> {
		try {
			const db = await this.getDB();
			await new Promise<void>((resolve, reject) => {
				const tx = db.transaction(STORE_FILES, 'readwrite');
				const store = tx.objectStore(STORE_FILES);
				const clean = this.sanitizeNode(node);
				const req = store.put(clean);
				req.onsuccess = () => resolve();
				req.onerror = () => reject(req.error);
			});
		} catch (err: any) {
			console.error(`Error saving file ${node.id} to IndexedDB:`, err);
			this.onErrorCallback?.(err);
			throw err;
		}
	}

	public async saveAllFiles(files: Record<string, FileNode>): Promise<void> {
		try {
			const db = await this.getDB();
			await new Promise<void>((resolve, reject) => {
				const tx = db.transaction(STORE_FILES, 'readwrite');
				const store = tx.objectStore(STORE_FILES);
				store.clear();
				Object.values(files).forEach((node) => {
					store.put(this.sanitizeNode(node));
				});
				tx.oncomplete = () => resolve();
				tx.onerror = () => reject(tx.error);
			});
		} catch (err: any) {
			console.error('Error saving all files to IndexedDB:', err);
			this.onErrorCallback?.(err);
			throw err;
		}
	}

	public async deleteNode(id: string): Promise<void> {
		try {
			const db = await this.getDB();
			await new Promise<void>((resolve, reject) => {
				const tx = db.transaction(STORE_FILES, 'readwrite');
				const store = tx.objectStore(STORE_FILES);
				const req = store.delete(id);
				req.onsuccess = () => resolve();
				req.onerror = () => reject(req.error);
			});
		} catch (err: any) {
			console.error(`Error deleting node ${id} from IndexedDB:`, err);
			this.onErrorCallback?.(err);
			throw err;
		}
	}

	public async saveState(state: WorkspaceState): Promise<void> {
		try {
			const db = await this.getDB();
			await new Promise<void>((resolve, reject) => {
				const tx = db.transaction(STORE_META, 'readwrite');
				const store = tx.objectStore(STORE_META);
				const req = store.put({ key: 'workspace_state', value: state });
				req.onsuccess = () => resolve();
				req.onerror = () => reject(req.error);
			});
		} catch (err: any) {
			console.error('Error saving workspace state to IndexedDB:', err);
			this.onErrorCallback?.(err);
		}
	}

	public async saveLayout(layout: WorkspaceLayout): Promise<void> {
		try {
			const db = await this.getDB();
			await new Promise<void>((resolve, reject) => {
				const tx = db.transaction(STORE_META, 'readwrite');
				const store = tx.objectStore(STORE_META);
				const req = store.put({ key: 'workspace_layout', value: layout });
				req.onsuccess = () => resolve();
				req.onerror = () => reject(req.error);
			});
		} catch (err: any) {
			console.error('Error saving layout to IndexedDB:', err);
			this.onErrorCallback?.(err);
		}
	}
}
