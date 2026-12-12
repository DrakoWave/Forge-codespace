import React, { useState, useRef, useImperativeHandle, forwardRef } from 'react';
import { useFileSystem } from '../context/FileSystemContext';
import { FileNode } from '../types/fileSystem';
import { FileIcon } from './FileIcon';
import { ContextMenu, ContextMenuItem } from './ContextMenu';
import { ConfirmModal } from './ConfirmModal';
import styles from './Sidebar.module.css';

interface CreatingState {
	parentId: string | null;
	type: 'file' | 'folder';
}

interface ContextMenuState {
	x: number;
	y: number;
	targetNode: FileNode | null;
}

export interface SidebarHandle {
	startNewFile: (parentId?: string | null) => void;
	startNewFolder: (parentId?: string | null) => void;
}

interface SidebarProps {
	width?: number;
	isCollapsed?: boolean;
	onToggle?: () => void;
}

export const Sidebar = forwardRef<SidebarHandle, SidebarProps>(
	({ width = 260, isCollapsed = false, onToggle }, ref) => {
	const {
		files,
		activeFileId,
		isLocalFolder,
		rootFolderName,
		openFile,
		createFile,
		deleteFile,
		renameFile,
		moveNode,
		toggleFolder,
		openLocalFolder,
		exportZip,
		importZip,
		importFolderFiles
	} = useFileSystem();

	const zipInputRef = useRef<HTMLInputElement>(null);
	const folderInputRef = useRef<HTMLInputElement>(null);

	// Creation & Rename states
	const [creating, setCreating] = useState<CreatingState | null>(null);
	const [inputName, setInputName] = useState('');
	const [renamingId, setRenamingId] = useState<string | null>(null);
	const [renameValue, setRenameValue] = useState('');

	// Drag & Drop states
	const [draggedId, setDraggedId] = useState<string | null>(null);
	const [dragOverTargetId, setDragOverTargetId] = useState<string | null>(null);
	const [dragOverRoot, setDragOverRoot] = useState(false);

	// Context menu & Deletion modal states
	const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
	const [deletingNode, setDeletingNode] = useState<FileNode | null>(null);

	// Selected folder or file for header toolbar actions
	const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);

	useImperativeHandle(ref, () => ({
		startNewFile: (parentId) => {
			setCreating({
				parentId: parentId !== undefined ? parentId : selectedFolderId,
				type: 'file'
			});
			setInputName('');
		},
		startNewFolder: (parentId) => {
			setCreating({
				parentId: parentId !== undefined ? parentId : selectedFolderId,
				type: 'folder'
			});
			setInputName('');
		}
	}));

	if (isCollapsed) {
		return null;
	}

	/* ---------------- Drag and Drop Handlers ---------------- */
	const handleDragStart = (e: React.DragEvent, id: string) => {
		e.stopPropagation();
		setDraggedId(id);
		e.dataTransfer.setData('text/plain', id);
		e.dataTransfer.effectAllowed = 'move';
	};

	const handleDragEnd = () => {
		setDraggedId(null);
		setDragOverTargetId(null);
		setDragOverRoot(false);
	};

	const handleItemDragOver = (e: React.DragEvent, targetNode: FileNode) => {
		e.preventDefault();
		e.stopPropagation();
		if (!draggedId || draggedId === targetNode.id) return;

		const targetFolderId = targetNode.type === 'folder' ? targetNode.id : targetNode.parentId;
		if (targetFolderId !== dragOverTargetId) {
			setDragOverTargetId(targetFolderId);
		}
	};

	const handleItemDrop = (e: React.DragEvent, targetNode: FileNode) => {
		e.preventDefault();
		e.stopPropagation();
		if (!draggedId || draggedId === targetNode.id) return;

		const targetFolderId = targetNode.type === 'folder' ? targetNode.id : targetNode.parentId;
		moveNode(draggedId, targetFolderId);
		handleDragEnd();
	};

	const handleRootDragOver = (e: React.DragEvent) => {
		e.preventDefault();
		if (draggedId) {
			setDragOverRoot(true);
			setDragOverTargetId(null);
		}
	};

	const handleRootDrop = (e: React.DragEvent) => {
		e.preventDefault();
		if (draggedId) {
			moveNode(draggedId, null);
		}
		handleDragEnd();
	};

	/* ---------------- Creation & Rename Handlers ---------------- */
	const handleCreateSubmit = (e: React.KeyboardEvent<HTMLInputElement>) => {
		if (e.key === 'Enter' && inputName.trim() && creating) {
			createFile(inputName.trim(), creating.parentId, creating.type);
			setInputName('');
			setCreating(null);
		} else if (e.key === 'Escape') {
			setCreating(null);
			setInputName('');
		}
	};

	const handleRenameSubmit = (e: React.KeyboardEvent<HTMLInputElement>) => {
		if (e.key === 'Enter' && renameValue.trim() && renamingId) {
			renameFile(renamingId, renameValue.trim());
			setRenamingId(null);
			setRenameValue('');
		} else if (e.key === 'Escape') {
			setRenamingId(null);
			setRenameValue('');
		}
	};

	/* ---------------- Import Handlers ---------------- */
	const handleZipUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (file) {
			importZip(file);
			e.target.value = '';
		}
	};

	const handleFolderUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
		const fileList = e.target.files;
		if (fileList && fileList.length > 0) {
			importFolderFiles(fileList);
			e.target.value = '';
		}
	};

	/* ---------------- Context Menu Builder ---------------- */
	const handleContextMenu = (e: React.MouseEvent, node: FileNode | null) => {
		e.preventDefault();
		e.stopPropagation();
		setContextMenu({
			x: e.clientX,
			y: e.clientY,
			targetNode: node
		});
	};

	const getContextMenuItems = (): ContextMenuItem[] => {
		if (!contextMenu) return [];
		const { targetNode } = contextMenu;

		if (!targetNode) {
			return [
				{
					label: 'New File',
					icon: '📄',
					action: () => {
						setCreating({ parentId: null, type: 'file' });
						setInputName('');
					}
				},
				{
					label: 'New Folder',
					icon: '📁',
					action: () => {
						setCreating({ parentId: null, type: 'folder' });
						setInputName('');
					}
				},
				{
					label: 'Export as ZIP',
					icon: '📦',
					separatorBefore: true,
					action: exportZip
				}
			];
		}

		const isFolder = targetNode.type === 'folder';
		const parentFolderId = isFolder ? targetNode.id : targetNode.parentId;

		return [
			{
				label: 'New File',
				icon: '📄',
				action: () => {
					setCreating({ parentId: parentFolderId, type: 'file' });
					setInputName('');
				}
			},
			{
				label: 'New Folder',
				icon: '📁',
				action: () => {
					setCreating({ parentId: parentFolderId, type: 'folder' });
					setInputName('');
				}
			},
			{
				label: 'Rename',
				icon: '✏️',
				separatorBefore: true,
				action: () => {
					setRenamingId(targetNode.id);
					setRenameValue(targetNode.name);
				}
			},
			{
				label: 'Delete',
				icon: '🗑️',
				danger: true,
				separatorBefore: true,
				action: () => {
					setDeletingNode(targetNode);
				}
			}
		];
	};

	/* ---------------- Recursive Tree Renderer ---------------- */
	const renderTree = (parentId: string | null = null, depth = 0) => {
		const children = Object.values(files)
			.filter((file) => file.parentId === parentId)
			.sort((a, b) => {
				if (a.type !== b.type) {
					return a.type === 'folder' ? -1 : 1;
				}
				return a.name.localeCompare(b.name);
			});

		return (
			<React.Fragment>
				{creating && creating.parentId === parentId && (
					<div
						className={styles.inlineInputRow}
						style={{ paddingLeft: `${depth * 14 + 10}px` }}
					>
						<span style={{ marginRight: 6 }}>
							{creating.type === 'folder' ? '📁' : '📄'}
						</span>
						<input
							autoFocus
							type="text"
							placeholder={`${creating.type} name...`}
							className={styles.inputBox}
							value={inputName}
							onChange={(e) => setInputName(e.target.value)}
							onKeyDown={handleCreateSubmit}
							onBlur={() => setCreating(null)}
						/>
					</div>
				)}

				{children.map((item) => {
					const isFolder = item.type === 'folder';
					const isActive = item.id === activeFileId;
					const isSelected = item.id === selectedFolderId;
					const isDragTarget = isFolder && item.id === dragOverTargetId;
					const isBeingDragged = item.id === draggedId;

					return (
						<React.Fragment key={item.id}>
							<div
								draggable={renamingId !== item.id}
								onDragStart={(e) => handleDragStart(e, item.id)}
								onDragEnd={handleDragEnd}
								onDragOver={(e) => handleItemDragOver(e, item)}
								onDrop={(e) => handleItemDrop(e, item)}
								onContextMenu={(e) => handleContextMenu(e, item)}
								className={`
									${styles.treeItem}
									${isActive ? styles.active : ''}
									${isSelected ? styles.selected : ''}
									${isDragTarget ? styles.dragOver : ''}
									${isBeingDragged ? styles.dragging : ''}
								`}
								style={{ paddingLeft: `${depth * 14 + 10}px` }}
								onClick={() => {
									if (isFolder) {
										toggleFolder(item.id);
										setSelectedFolderId(item.id);
									} else {
										openFile(item.id);
										setSelectedFolderId(item.parentId);
									}
								}}
							>
								<div className={styles.treeItemContent}>
									{isFolder && (
										<span style={{ fontSize: 10, marginRight: 4, color: '#858585' }}>
											{item.isOpen ? '▼' : '▶'}
										</span>
									)}
									<FileIcon name={item.name} type={item.type} isOpen={item.isOpen} />

									{renamingId === item.id ? (
										<input
											autoFocus
											type="text"
											className={styles.inputBox}
											value={renameValue}
											onChange={(e) => setRenameValue(e.target.value)}
											onKeyDown={handleRenameSubmit}
											onBlur={() => setRenamingId(null)}
											onClick={(e) => e.stopPropagation()}
										/>
									) : (
										<span>{item.name}</span>
									)}
								</div>

								{renamingId !== item.id && (
									<button
										className={styles.deleteButton}
										title="Delete"
										onClick={(e) => {
											e.stopPropagation();
											setDeletingNode(item);
										}}
									>
										×
									</button>
								)}
							</div>

							{isFolder && item.isOpen && renderTree(item.id, depth + 1)}
						</React.Fragment>
					);
				})}
			</React.Fragment>
		);
	};

	return (
		<aside className={styles.sidebar} style={{ width: `${width}px` }}>
			{/* Hidden inputs for imports */}
			<input
				type="file"
				accept=".zip"
				ref={zipInputRef}
				style={{ display: 'none' }}
				onChange={handleZipUpload}
			/>
			<input
				type="file"
				ref={folderInputRef}
				multiple
				style={{ display: 'none' }}
				onChange={handleFolderUpload}
			/>

			<div className={styles.header}>
				<span>Explorer</span>
				<div className={styles.headerActions}>
					{onToggle && (
						<button
							className={styles.iconButton}
							title="Collapse Sidebar (Ctrl+B)"
							onClick={onToggle}
						>
							◧
						</button>
					)}
				</div>
			</div>

			{/* Project Name and Badge */}
			<div className={styles.projectTitleBar}>
				<span title={rootFolderName}>📁 {rootFolderName}</span>
				<span className={styles.projectBadge}>
					{isLocalFolder ? 'Local Disk' : 'Virtual'}
				</span>
			</div>

			{/* Action Toolbar */}
			<div className={styles.toolbarActions}>
				<button
					className={styles.toolbarButton}
					title="Open actual folder from your computer"
					onClick={openLocalFolder}
				>
					📂 Open Local
				</button>
				<button
					className={styles.toolbarButton}
					title="Export whole project as .zip"
					onClick={exportZip}
				>
					📦 Export
				</button>
				<button
					className={styles.toolbarButton}
					title="Import .zip project"
					onClick={() => zipInputRef.current?.click()}
				>
					📥 Import
				</button>
			</div>

			<div
				className={`${styles.treeContainer} ${dragOverRoot ? styles.dragOverRoot : ''}`}
				onDragOver={handleRootDragOver}
				onDragLeave={() => setDragOverRoot(false)}
				onDrop={handleRootDrop}
				onContextMenu={(e) => handleContextMenu(e, null)}
			>
				{renderTree(null, 0)}
			</div>

			{/* Context Menu */}
			{contextMenu && (
				<ContextMenu
					x={contextMenu.x}
					y={contextMenu.y}
					items={getContextMenuItems()}
					onClose={() => setContextMenu(null)}
				/>
			)}

			{/* Custom Deletion Warning Modal */}
			<ConfirmModal
				isOpen={!!deletingNode}
				title={deletingNode?.type === 'folder' ? 'Delete Folder' : 'Delete File'}
				itemName={deletingNode?.name || ''}
				isFolder={deletingNode?.type === 'folder'}
				onConfirm={() => {
					if (deletingNode) {
						deleteFile(deletingNode.id);
						setDeletingNode(null);
					}
				}}
				onCancel={() => setDeletingNode(null)}
			/>
		</aside>
	);
});

Sidebar.displayName = 'Sidebar';
