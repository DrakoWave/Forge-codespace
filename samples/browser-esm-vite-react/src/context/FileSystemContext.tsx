import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { FileNode, FileSystemContextType } from '../types/fileSystem';
import { INITIAL_FILES } from '../utils/initialFiles';
import { getOrCreateModel, disposeModel, renameModel } from '../utils/monacoModelManager';
import { exportProjectAsZip, importZipIntoFiles, importFileListIntoFiles } from '../utils/zipUtils';
import { persistenceService } from '../storage/persistenceService';

const STORAGE_FILES_KEY = 'monaco_virtual_fs_files';
const STORAGE_TABS_KEY = 'monaco_virtual_fs_open_tabs';
const STORAGE_ACTIVE_TAB_KEY = 'monaco_virtual_fs_active_tab';
const STORAGE_FOLDER_NAME_KEY = 'monaco_virtual_fs_folder_name';
const STORAGE_AUTOSAVE_KEY = 'forge_autosave_enabled';

function getInitialFiles(): Record<string, FileNode> {
	try {
		const saved = localStorage.getItem(STORAGE_FILES_KEY);
		if (saved) {
			const parsed = JSON.parse(saved);
			if (parsed && Object.keys(parsed).length > 0) return parsed;
		}
	} catch {}
	return INITIAL_FILES;
}

function getInitialTabs(): string[] {
	try {
		const saved = localStorage.getItem(STORAGE_TABS_KEY);
		if (saved) {
			const parsed = JSON.parse(saved);
			if (Array.isArray(parsed) && parsed.length > 0) return parsed;
		}
	} catch {}
	return ['2'];
}

function getInitialActiveFile(): string | null {
	try {
		const saved = localStorage.getItem(STORAGE_ACTIVE_TAB_KEY);
		if (saved) return saved;
	} catch {}
	return '2';
}

function getInitialFolderName(): string {
	try {
		const saved = localStorage.getItem(STORAGE_FOLDER_NAME_KEY);
		if (saved) return saved;
	} catch {}
	return 'project';
}

const FileSystemContext = createContext<FileSystemContextType | undefined>(undefined);

export const FileSystemProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
	// Synchronous state initialization to guarantee zero blank-screen delay
	const [files, setFiles] = useState<Record<string, FileNode>>(getInitialFiles);
	const [openFileIds, setOpenFileIds] = useState<string[]>(getInitialTabs);
	const [activeFileId, setActiveFileId] = useState<string | null>(getInitialActiveFile);
	const [dirtyFileIds, setDirtyFileIds] = useState<string[]>([]);
	const [isLocalFolder, setIsLocalFolder] = useState<boolean>(false);
	const [rootFolderName, setRootFolderName] = useState<string>(getInitialFolderName);
	const [autoSaveEnabled, setAutoSaveEnabled] = useState<boolean>(() => {
		try {
			const saved = localStorage.getItem(STORAGE_AUTOSAVE_KEY);
			return saved === null ? true : saved === 'true';
		} catch {
			return true;
		}
	});
	const [storageError, setStorageError] = useState<string | null>(null);

	// Synchronously initialize Monaco models for initial files
	useEffect(() => {
		Object.values(files).forEach((node) => {
			if (node.type === 'file') {
				getOrCreateModel(node.path, node.content || '');
			}
		});
	}, []);

	// Background restore from IndexedDB
	useEffect(() => {
		let isMounted = true;

		async function restoreFromIndexedDB() {
			try {
				const data = await persistenceService.loadWorkspace();
				if (!isMounted) return;

				if (data && Object.keys(data.files).length > 0) {
					setFiles(data.files);
					if (data.state.openFileIds) setOpenFileIds(data.state.openFileIds);
					if (data.state.activeFileId !== undefined) setActiveFileId(data.state.activeFileId);
					if (data.state.rootFolderName) setRootFolderName(data.state.rootFolderName);

					// Initialize models for any restored files
					Object.values(data.files).forEach((node) => {
						if (node.type === 'file') {
							getOrCreateModel(node.path, node.content || '');
						}
					});
				} else {
					// IndexedDB is empty: populate with current initial files
					await persistenceService.persistStructureImmediately(files);
					await persistenceService.persistState({
						openFileIds,
						activeFileId,
						rootFolderName
					});
				}
			} catch (err: any) {
				console.error('IndexedDB restore note:', err);
			}
		}

		restoreFromIndexedDB();

		// Subscribe to persistence service status events
		const unsubscribe = persistenceService.onStatusChange((status) => {
			if (status.error) {
				setStorageError(status.error);
			} else {
				setStorageError(null);
			}

			// When autosave finishes, clear dirty indicator
			if (!status.isDirty) {
				setDirtyFileIds([]);
			}
		});

		return () => {
			isMounted = false;
			unsubscribe();
		};
	}, []);

	// Synchronous localStorage backup + IndexedDB state sync
	useEffect(() => {
		try {
			const serializable: Record<string, any> = {};
			Object.entries(files).forEach(([id, node]) => {
				serializable[id] = {
					id: node.id,
					name: node.name,
					path: node.path,
					type: node.type,
					content: node.content,
					parentId: node.parentId,
					isOpen: node.isOpen
				};
			});
			localStorage.setItem(STORAGE_FILES_KEY, JSON.stringify(serializable));
		} catch {}
	}, [files]);

	useEffect(() => {
		try {
			localStorage.setItem(STORAGE_TABS_KEY, JSON.stringify(openFileIds));
		} catch {}

		persistenceService.persistState({
			openFileIds,
			activeFileId,
			rootFolderName
		});
	}, [openFileIds, activeFileId, rootFolderName]);

	useEffect(() => {
		try {
			if (activeFileId) {
				localStorage.setItem(STORAGE_ACTIVE_TAB_KEY, activeFileId);
			} else {
				localStorage.removeItem(STORAGE_ACTIVE_TAB_KEY);
			}
		} catch {}
	}, [activeFileId]);

	useEffect(() => {
		try {
			localStorage.setItem(STORAGE_FOLDER_NAME_KEY, rootFolderName);
		} catch {}
	}, [rootFolderName]);

	// Validate open tabs against existing files
	useEffect(() => {
		const validOpenIds = openFileIds.filter((id) => files[id] && files[id].type === 'file');
		if (validOpenIds.length !== openFileIds.length) {
			setOpenFileIds(validOpenIds);
			if (activeFileId && !validOpenIds.includes(activeFileId)) {
				setActiveFileId(validOpenIds.length > 0 ? validOpenIds[validOpenIds.length - 1] : null);
			}
		}
	}, [files]);

	const clearStorageError = () => {
		setStorageError(null);
	};

	const toggleAutoSave = () => {
		setAutoSaveEnabled((prev) => {
			const next = !prev;
			try {
				localStorage.setItem(STORAGE_AUTOSAVE_KEY, String(next));
			} catch {}
			if (next) {
				dirtyFileIds.forEach((id) => {
					const node = files[id];
					if (node && node.type === 'file') {
						persistenceService.scheduleAutosave(node, 100);
					}
				});
			}
			return next;
		});
	};

	// Open file tab
	const openFile = (fileId: string) => {
		persistenceService.flushPending();

		const node = files[fileId];
		if (!node || node.type !== 'file') return;

		if (!openFileIds.includes(fileId)) {
			setOpenFileIds((prev) => [...prev, fileId]);
		}
		setActiveFileId(fileId);
	};

	// Close file tab
	const closeFile = (fileId: string) => {
		persistenceService.flushPending();

		const newOpenIds = openFileIds.filter((id) => id !== fileId);
		setOpenFileIds(newOpenIds);

		if (activeFileId === fileId) {
			if (newOpenIds.length > 0) {
				setActiveFileId(newOpenIds[newOpenIds.length - 1]);
			} else {
				setActiveFileId(null);
			}
		}
	};

	const toggleFolder = (folderId: string) => {
		setFiles((prev) => {
			const node = prev[folderId];
			if (!node || node.type !== 'folder') return prev;
			const updated = {
				...prev,
				[folderId]: {
					...node,
					isOpen: !node.isOpen
				}
			};
			persistenceService.persistStructureImmediately(updated);
			return updated;
		});
	};

	const computePath = (name: string, parentId: string | null, currentFiles = files): string => {
		if (!parentId || !currentFiles[parentId]) {
			return `/${name}`;
		}
		const parentPath = currentFiles[parentId].path;
		return parentPath === '/' ? `/${name}` : `${parentPath}/${name}`;
	};

	const createFile = async (name: string, parentId: string | null, type: 'file' | 'folder') => {
		const id = Date.now().toString() + Math.random().toString(36).substring(2, 6);
		const path = computePath(name, parentId);

		let fileHandle: FileSystemFileHandle | undefined;
		let dirHandle: FileSystemDirectoryHandle | undefined;

		const parentNode = parentId ? files[parentId] : null;
		const targetDirHandle = parentNode?.dirHandle;

		if (targetDirHandle) {
			try {
				if (type === 'file') {
					fileHandle = await targetDirHandle.getFileHandle(name, { create: true });
				} else {
					dirHandle = await targetDirHandle.getDirectoryHandle(name, { create: true });
				}
			} catch (err) {
				console.error('Failed to create file/folder on local disk:', err);
			}
		}

		const newNode: FileNode = {
			id,
			name,
			path,
			type,
			parentId,
			content: type === 'file' ? '' : undefined,
			isOpen: type === 'folder' ? true : undefined,
			fileHandle,
			dirHandle
		};

		if (type === 'file') {
			getOrCreateModel(path, '');
		}

		const nextFiles = { ...files, [id]: newNode };
		if (parentId && nextFiles[parentId]) {
			nextFiles[parentId] = { ...nextFiles[parentId], isOpen: true };
		}

		setFiles(nextFiles);

		// Persist structure immediately to browser storage
		await persistenceService.persistStructureImmediately(nextFiles);

		if (type === 'file') {
			openFile(id);
		}
	};

	const deleteFile = async (fileId: string) => {
		const node = files[fileId];
		if (!node) return;

		const parentNode = node.parentId ? files[node.parentId] : null;
		const targetDirHandle = parentNode?.dirHandle;
		if (targetDirHandle) {
			try {
				await targetDirHandle.removeEntry(node.name, { recursive: node.type === 'folder' });
			} catch (err) {
				console.error('Failed to remove entry from local disk:', err);
			}
		}

		const toDeleteIds = new Set<string>();
		const collect = (id: string) => {
			toDeleteIds.add(id);
			Object.values(files).forEach((child) => {
				if (child.parentId === id) {
					collect(child.id);
				}
			});
		};
		collect(fileId);

		toDeleteIds.forEach((id) => {
			const item = files[id];
			if (item && item.type === 'file') {
				disposeModel(item.path);
			}
		});

		setOpenFileIds((prev) => prev.filter((id) => !toDeleteIds.has(id)));
		setDirtyFileIds((prev) => prev.filter((id) => !toDeleteIds.has(id)));

		if (activeFileId && toDeleteIds.has(activeFileId)) {
			const remaining = openFileIds.filter((id) => !toDeleteIds.has(id));
			setActiveFileId(remaining.length > 0 ? remaining[remaining.length - 1] : null);
		}

		const nextFiles = { ...files };
		toDeleteIds.forEach((id) => delete nextFiles[id]);
		setFiles(nextFiles);

		// Persist deletion immediately
		await persistenceService.persistStructureImmediately(nextFiles);
	};

	const renameFile = async (fileId: string, newName: string) => {
		const node = files[fileId];
		if (!node || node.name === newName) return;

		const updated = { ...files };
		const newPath = computePath(newName, node.parentId, updated);

		if (node.type === 'file') {
			renameModel(node.path, newPath, node.content);
			updated[fileId] = { ...node, name: newName, path: newPath };
		} else {
			updated[fileId] = { ...node, name: newName, path: newPath };

			const updateChildren = (parentId: string, parentNewPath: string) => {
				Object.values(updated)
					.filter((child) => child.parentId === parentId)
					.forEach((child) => {
						const childNewPath = `${parentNewPath}/${child.name}`;
						if (child.type === 'file') {
							renameModel(child.path, childNewPath, child.content);
						}
						updated[child.id] = { ...child, path: childNewPath };
						if (child.type === 'folder') {
							updateChildren(child.id, childNewPath);
						}
					});
			};

			updateChildren(fileId, newPath);
		}

		setFiles(updated);

		// Persist renamed structure immediately
		await persistenceService.persistStructureImmediately(updated);
	};

	const moveNode = async (sourceId: string, targetFolderId: string | null) => {
		if (sourceId === targetFolderId) return;

		const source = files[sourceId];
		if (!source) return;

		if (targetFolderId) {
			let current: string | null = targetFolderId;
			while (current) {
				if (current === sourceId) return;
				current = files[current]?.parentId || null;
			}
		}

		const updated = { ...files };
		const newPath = computePath(source.name, targetFolderId, updated);

		if (source.type === 'file') {
			renameModel(source.path, newPath, source.content);
			updated[sourceId] = { ...source, parentId: targetFolderId, path: newPath };
		} else {
			updated[sourceId] = { ...source, parentId: targetFolderId, path: newPath };

			const updateChildren = (parentId: string, parentNewPath: string) => {
				Object.values(updated)
					.filter((child) => child.parentId === parentId)
					.forEach((child) => {
						const childNewPath = `${parentNewPath}/${child.name}`;
						if (child.type === 'file') {
							renameModel(child.path, childNewPath, child.content);
						}
						updated[child.id] = { ...child, path: childNewPath };
						if (child.type === 'folder') {
							updateChildren(child.id, childNewPath);
						}
					});
			};

			updateChildren(sourceId, newPath);
		}

		if (targetFolderId && updated[targetFolderId]) {
			updated[targetFolderId] = { ...updated[targetFolderId], isOpen: true };
		}

		setFiles(updated);

		// Persist structure immediately
		await persistenceService.persistStructureImmediately(updated);
	};

	const updateFileContent = (fileId: string, newContent: string) => {
		const node = files[fileId];
		if (!node || node.type !== 'file') return;

		const updatedNode: FileNode = {
			...node,
			content: newContent
		};

		setFiles((prev) => ({
			...prev,
			[fileId]: updatedNode
		}));

		// Mark as unsaved/dirty
		setDirtyFileIds((prev) => (prev.includes(fileId) ? prev : [...prev, fileId]));

		// Schedule debounced autosave only when autosave is enabled
		if (autoSaveEnabled) {
			persistenceService.scheduleAutosave(updatedNode, 400);
		}
	};

	const saveFile = async (fileId?: string) => {
		const targetId = fileId || activeFileId;
		if (!targetId) return;

		const node = files[targetId];
		if (!node || node.type !== 'file') return;

		if (node.fileHandle) {
			try {
				const writable = await (node.fileHandle as any).createWritable();
				await writable.write(node.content || '');
				await writable.close();
			} catch (err) {
				console.error(`Failed to save to local disk for ${node.name}:`, err);
			}
		}

		// Persist immediately to browser storage
		await persistenceService.persistFileImmediately(node);

		// Clear dirty state
		setDirtyFileIds((prev) => prev.filter((id) => id !== targetId));
	};

	const saveAllFiles = async () => {
		for (const id of dirtyFileIds) {
			await saveFile(id);
		}
	};

	const openLocalFolder = async () => {
		if (!('showDirectoryPicker' in window)) {
			alert('Your browser does not support the File System Access API. Please use Google Chrome or Microsoft Edge.');
			return;
		}

		try {
			const dirHandle = await (window as any).showDirectoryPicker({ mode: 'readwrite' });
			const scannedFiles: Record<string, FileNode> = {};
			const ignored = new Set(['node_modules', '.git', '.vscode', 'dist', 'build', '.next']);

			async function scanDirectory(
				handle: FileSystemDirectoryHandle,
				parentPath: string,
				parentId: string | null
			) {
				for await (const entry of (handle as any).values()) {
					if (ignored.has(entry.name)) continue;

					const entryPath = `${parentPath}/${entry.name}`;
					const id = Date.now().toString() + Math.random().toString(36).substring(2, 6);

					if (entry.kind === 'file') {
						const file = await entry.getFile();
						const content = await file.text();
						scannedFiles[id] = {
							id,
							name: entry.name,
							path: entryPath,
							type: 'file',
							parentId,
							content,
							fileHandle: entry
						};
					} else if (entry.kind === 'directory') {
						scannedFiles[id] = {
							id,
							name: entry.name,
							path: entryPath,
							type: 'folder',
							parentId,
							isOpen: false,
							dirHandle: entry
						};
						await scanDirectory(entry, entryPath, id);
					}
				}
			}

			await scanDirectory(dirHandle, '', null);

			Object.values(files).forEach((item) => {
				if (item.type === 'file') disposeModel(item.path);
			});

			setFiles(scannedFiles);
			setIsLocalFolder(true);
			setRootFolderName(dirHandle.name);

			const firstFile = Object.values(scannedFiles).find((n) => n.type === 'file');
			if (firstFile) {
				setOpenFileIds([firstFile.id]);
				setActiveFileId(firstFile.id);
			} else {
				setOpenFileIds([]);
				setActiveFileId(null);
			}
			setDirtyFileIds([]);

			await persistenceService.persistStructureImmediately(scannedFiles);
		} catch (err: any) {
			if (err?.name !== 'AbortError') {
				console.error('Error opening local folder:', err);
			}
		}
	};

	const exportZip = async () => {
		await exportProjectAsZip(files, rootFolderName);
	};

	const importZip = async (file: File) => {
		try {
			const imported = await importZipIntoFiles(file);
			Object.values(files).forEach((item) => {
				if (item.type === 'file') disposeModel(item.path);
			});

			setFiles(imported);
			setIsLocalFolder(false);
			const baseName = file.name.replace(/\.zip$/i, '');
			setRootFolderName(baseName);

			const first = Object.values(imported).find((n) => n.type === 'file');
			if (first) {
				setOpenFileIds([first.id]);
				setActiveFileId(first.id);
			}
			setDirtyFileIds([]);

			await persistenceService.persistStructureImmediately(imported);
		} catch (err) {
			console.error('Failed to import zip:', err);
			alert('Failed to extract and import ZIP file.');
		}
	};

	const importFolderFiles = async (filesList: FileList) => {
		try {
			const imported = await importFileListIntoFiles(filesList);
			Object.values(files).forEach((item) => {
				if (item.type === 'file') disposeModel(item.path);
			});

			setFiles(imported);
			setIsLocalFolder(false);
			const first = Object.values(imported).find((n) => n.type === 'file');
			if (first) {
				setOpenFileIds([first.id]);
				setActiveFileId(first.id);
			}
			setDirtyFileIds([]);

			await persistenceService.persistStructureImmediately(imported);
		} catch (err) {
			console.error('Failed to import folder files:', err);
		}
	};

	return (
		<FileSystemContext.Provider
			value={{
				files,
				activeFileId,
				openFileIds,
				dirtyFileIds,
				isLocalFolder,
				rootFolderName,
				autoSaveEnabled,
				toggleAutoSave,
				storageError,
				clearStorageError,
				openFile,
				closeFile,
				createFile,
				deleteFile,
				renameFile,
				moveNode,
				updateFileContent,
				saveFile,
				saveAllFiles,
				toggleFolder,
				openLocalFolder,
				exportZip,
				importZip,
				importFolderFiles
			}}
		>
			{children}
		</FileSystemContext.Provider>
	);
};

export const useFileSystem = (): FileSystemContextType => {
	const context = useContext(FileSystemContext);
	if (!context) {
		throw new Error('useFileSystem must be used within a FileSystemProvider');
	}
	return context;
};
