import React from 'react';
import { useFileSystem } from '../context/FileSystemContext';
import { FileIcon } from './FileIcon';
import styles from './Tabs.module.css';

interface TabsProps {
	isAIOpen?: boolean;
	onToggleAI?: () => void;
	isOnlineCompiler?: boolean;
	onRunOnline?: () => void;
}

export const Tabs: React.FC<TabsProps> = ({
	isAIOpen,
	onToggleAI,
	isOnlineCompiler = false,
	onRunOnline
}) => {
	const { openFileIds, activeFileId, dirtyFileIds, files, openFile, closeFile } = useFileSystem();
	const activeFile = activeFileId ? files[activeFileId] : null;

	return (
		<div className={styles.tabsContainer}>
			<div className={styles.tabsList}>
				{openFileIds.map((id) => {
					const file = files[id];
					if (!file) return null;
					const isActive = id === activeFileId;
					const isDirty = dirtyFileIds.includes(id);

					return (
						<div
							key={id}
							className={`${styles.tab} ${isActive ? styles.active : ''}`}
							onClick={() => openFile(id)}
						>
							<div className={styles.tabTitle}>
								<FileIcon name={file.name} type="file" />
								<span>{file.name}</span>
							</div>
							<button
								className={styles.closeButton}
								title={isDirty ? 'Unsaved changes (saving automatically)' : 'Close'}
								onClick={(e) => {
									e.stopPropagation();
									closeFile(id);
								}}
							>
								{isDirty ? (
									<>
										<span className={styles.dirtyDot} />
										<span className={styles.closeIconHover}>×</span>
									</>
								) : (
									'×'
								)}
							</button>
						</div>
					);
				})}
			</div>

			<div className={styles.tabsActions}>
				{/* Online Compiler Run Button (hidden in Local mode) */}
				{isOnlineCompiler && activeFile && activeFile.type === 'file' && onRunOnline && (
					<button
						type="button"
						className={styles.runButton}
						onClick={onRunOnline}
						title={`Run ${activeFile.name} with Online Compiler`}
					>
						<span className={styles.runIcon}>▶</span>
						<span>Run</span>
					</button>
				)}

				{/* AI Assistant Button */}
				{onToggleAI && (
					<button
						className={`${styles.aiButton} ${isAIOpen ? styles.active : ''}`}
						onClick={onToggleAI}
						title="Toggle AI Help Panel"
					>
						<span>✨</span>
						<span>AI Help</span>
					</button>
				)}
			</div>
		</div>
	);
};
