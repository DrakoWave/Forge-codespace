export interface FileNode {
	id: string;
	name: string;
	path: string;
	type: 'file' | 'folder';
	content?: string;
	parentId: string | null;
	isOpen?: boolean;
	fileHandle?: FileSystemFileHandle;
	dirHandle?: FileSystemDirectoryHandle;
}

export interface FileSystemContextType {
	files: Record<string, FileNode>;
	activeFileId: string | null;
	openFileIds: string[];
	dirtyFileIds: string[];
	isLocalFolder: boolean;
	rootFolderName: string;
	autoSaveEnabled: boolean;
	toggleAutoSave: () => void;
	storageError: string | null;
	clearStorageError: () => void;
	openFile: (fileId: string) => void;
	closeFile: (fileId: string) => void;
	createFile: (name: string, parentId: string | null, type: 'file' | 'folder') => Promise<void>;
	deleteFile: (fileId: string) => Promise<void>;
	renameFile: (fileId: string, newName: string) => Promise<void>;
	moveNode: (sourceId: string, targetFolderId: string | null) => Promise<void>;
	updateFileContent: (fileId: string, content: string) => void;
	saveFile: (fileId?: string) => Promise<void>;
	saveAllFiles: () => Promise<void>;
	toggleFolder: (folderId: string) => void;
	openLocalFolder: () => Promise<void>;
	exportZip: () => Promise<void>;
	importZip: (file: File) => Promise<void>;
	importFolderFiles: (filesList: FileList) => Promise<void>;
}
