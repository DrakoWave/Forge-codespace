import React, { useEffect } from 'react';
import styles from './ConfirmModal.module.css';

interface ConfirmModalProps {
	isOpen: boolean;
	title: string;
	itemName: string;
	isFolder?: boolean;
	onConfirm: () => void;
	onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
	isOpen,
	title,
	itemName,
	isFolder,
	onConfirm,
	onCancel
}) => {
	useEffect(() => {
		const handleKeyDown = (e: KeyboardEvent) => {
			if (!isOpen) return;
			if (e.key === 'Escape') onCancel();
			if (e.key === 'Enter') onConfirm();
		};

		window.addEventListener('keydown', handleKeyDown);
		return () => window.removeEventListener('keydown', handleKeyDown);
	}, [isOpen, onConfirm, onCancel]);

	if (!isOpen) return null;

	return (
		<div className={styles.overlay} onClick={onCancel}>
			<div className={styles.modal} onClick={(e) => e.stopPropagation()}>
				<div className={styles.header}>
					<span className={styles.warningIcon}>⚠️</span>
					<span className={styles.title}>{title}</span>
				</div>
				<div className={styles.body}>
					Are you sure you want to delete <span className={styles.targetName}>{itemName}</span>?
					{isFolder && (
						<div style={{ marginTop: 8, color: '#f48771', fontSize: 12 }}>
							All nested files and folders inside will also be permanently deleted.
						</div>
					)}
				</div>
				<div className={styles.footer}>
					<button className={styles.cancelButton} onClick={onCancel}>
						Cancel
					</button>
					<button className={styles.deleteButton} autoFocus onClick={onConfirm}>
						Delete
					</button>
				</div>
			</div>
		</div>
	);
};
