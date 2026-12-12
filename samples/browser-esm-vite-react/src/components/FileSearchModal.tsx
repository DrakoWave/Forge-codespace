import React, { useState, useEffect, useRef } from 'react';
import { useFileSystem } from '../context/FileSystemContext';
import { FileIcon } from './FileIcon';
import styles from './FileSearchModal.module.css';

interface FileSearchModalProps {
	isOpen: boolean;
	onClose: () => void;
	onSelectFile: (fileId: string) => void;
}

export const FileSearchModal: React.FC<FileSearchModalProps> = ({
	isOpen,
	onClose,
	onSelectFile
}) => {
	const { files } = useFileSystem();
	const [query, setQuery] = useState<string>('');
	const [selectedIndex, setSelectedIndex] = useState<number>(0);
	const inputRef = useRef<HTMLInputElement>(null);

	const allFiles = Object.values(files).filter((node) => node.type === 'file');

	const filteredFiles = allFiles.filter((node) => {
		if (!query.trim()) return true;
		const q = query.toLowerCase();
		return node.name.toLowerCase().includes(q) || node.path.toLowerCase().includes(q);
	});

	useEffect(() => {
		if (isOpen) {
			setQuery('');
			setSelectedIndex(0);
			setTimeout(() => {
				inputRef.current?.focus();
				inputRef.current?.select();
			}, 30);
		}
	}, [isOpen]);

	useEffect(() => {
		setSelectedIndex(0);
	}, [query]);

	const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
		if (e.key === 'Escape') {
			e.preventDefault();
			onClose();
			return;
		}

		if (e.key === 'ArrowDown') {
			e.preventDefault();
			setSelectedIndex((prev) => (prev < filteredFiles.length - 1 ? prev + 1 : 0));
			return;
		}

		if (e.key === 'ArrowUp') {
			e.preventDefault();
			setSelectedIndex((prev) => (prev > 0 ? prev - 1 : filteredFiles.length - 1));
			return;
		}

		if (e.key === 'Enter') {
			e.preventDefault();
			const selected = filteredFiles[selectedIndex];
			if (selected) {
				onSelectFile(selected.id);
				onClose();
			}
			return;
		}
	};

	if (!isOpen) return null;

	return (
		<div className={styles.modalOverlay} onClick={onClose}>
			<div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
				<div className={styles.searchHeader}>
					<span className={styles.searchIcon}>🔍</span>
					<input
						ref={inputRef}
						type="text"
						className={styles.searchInput}
						placeholder="Search files by name..."
						value={query}
						onChange={(e) => setQuery(e.target.value)}
						onKeyDown={handleKeyDown}
						spellCheck={false}
					/>
				</div>

				<div className={styles.resultsList}>
					{filteredFiles.length === 0 ? (
						<div className={styles.emptyState}>No matching files found</div>
					) : (
						filteredFiles.map((file, idx) => (
							<div
								key={file.id}
								className={`${styles.resultItem} ${idx === selectedIndex ? styles.selected : ''}`}
								onClick={() => {
									onSelectFile(file.id);
									onClose();
								}}
								onMouseEnter={() => setSelectedIndex(idx)}
							>
								<FileIcon name={file.name} type="file" />
								<div className={styles.fileInfo}>
									<span className={styles.fileName}>{file.name}</span>
									<span className={styles.filePath}>{file.path}</span>
								</div>
							</div>
						))
					)}
				</div>
			</div>
		</div>
	);
};
