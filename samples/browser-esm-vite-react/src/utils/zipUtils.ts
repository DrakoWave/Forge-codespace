import JSZip from 'jszip';
import { FileNode } from '../types/fileSystem';

export async function exportProjectAsZip(
	files: Record<string, FileNode>,
	projectName: string = 'project'
): Promise<void> {
	const zip = new JSZip();

	Object.values(files).forEach((node) => {
		if (node.type === 'file') {
			// Strip leading slash for zip paths
			const relativePath = node.path.startsWith('/') ? node.path.slice(1) : node.path;
			zip.file(relativePath, node.content || '');
		}
	});

	const blob = await zip.generateAsync({ type: 'blob' });
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = `${projectName}.zip`;
	document.body.appendChild(a);
	a.click();
	document.body.removeChild(a);
	URL.revokeObjectURL(url);
}

export async function importZipIntoFiles(
	file: File
): Promise<Record<string, FileNode>> {
	const zip = await JSZip.loadAsync(file);
	const newFiles: Record<string, FileNode> = {};

	// Helper to track and create folders on demand
	const folderMap: Record<string, string> = {}; // path -> id

	const getOrCreateFolder = (dirPath: string): string => {
		const normalized = dirPath.startsWith('/') ? dirPath : `/${dirPath}`;
		if (folderMap[normalized]) return folderMap[normalized];

		const parts = normalized.split('/').filter(Boolean);
		let currentPath = '';
		let parentId: string | null = null;

		for (const part of parts) {
			currentPath = `${currentPath}/${part}`;
			if (!folderMap[currentPath]) {
				const id = Date.now().toString() + Math.random().toString(36).substring(2, 6);
				folderMap[currentPath] = id;
				newFiles[id] = {
					id,
					name: part,
					path: currentPath,
					type: 'folder',
					parentId,
					isOpen: true
				};
			}
			parentId = folderMap[currentPath];
		}

		return parentId!;
	};

	const entries = Object.keys(zip.files);
	for (const filename of entries) {
		const zipEntry = zip.files[filename];
		const cleanPath = filename.startsWith('/') ? filename : `/${filename}`;

		if (zipEntry.dir) {
			const trimmedPath = cleanPath.replace(/\/$/, '');
			getOrCreateFolder(trimmedPath);
		} else {
			const pathParts = cleanPath.split('/').filter(Boolean);
			const fileName = pathParts.pop() || '';
			const dirParts = pathParts.join('/');
			const parentId = dirParts ? getOrCreateFolder(dirParts) : null;

			const content = await zipEntry.async('text');
			const id = Date.now().toString() + Math.random().toString(36).substring(2, 6);

			newFiles[id] = {
				id,
				name: fileName,
				path: cleanPath,
				type: 'file',
				parentId,
				content
			};
		}
	}

	return newFiles;
}

export async function importFileListIntoFiles(
	filesList: FileList
): Promise<Record<string, FileNode>> {
	const newFiles: Record<string, FileNode> = {};
	const folderMap: Record<string, string> = {};

	const getOrCreateFolder = (dirPath: string): string => {
		const normalized = dirPath.startsWith('/') ? dirPath : `/${dirPath}`;
		if (folderMap[normalized]) return folderMap[normalized];

		const parts = normalized.split('/').filter(Boolean);
		let currentPath = '';
		let parentId: string | null = null;

		for (const part of parts) {
			currentPath = `${currentPath}/${part}`;
			if (!folderMap[currentPath]) {
				const id = Date.now().toString() + Math.random().toString(36).substring(2, 6);
				folderMap[currentPath] = id;
				newFiles[id] = {
					id,
					name: part,
					path: currentPath,
					type: 'folder',
					parentId,
					isOpen: true
				};
			}
			parentId = folderMap[currentPath];
		}

		return parentId!;
	};

	for (let i = 0; i < filesList.length; i++) {
		const file = filesList[i];
		// webkitRelativePath contains e.g. "my-project/src/index.js"
		const relativePath = file.webkitRelativePath || file.name;
		const cleanPath = relativePath.startsWith('/') ? relativePath : `/${relativePath}`;

		const pathParts = cleanPath.split('/').filter(Boolean);
		const fileName = pathParts.pop() || file.name;
		const dirParts = pathParts.join('/');
		const parentId = dirParts ? getOrCreateFolder(dirParts) : null;

		const content = await file.text();
		const id = Date.now().toString() + Math.random().toString(36).substring(2, 6);

		newFiles[id] = {
			id,
			name: fileName,
			path: cleanPath,
			type: 'file',
			parentId,
			content
		};
	}

	return newFiles;
}
