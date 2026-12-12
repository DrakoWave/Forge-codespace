import React, { useState, useEffect } from 'react';
import { keybindingRegistry, KeybindingDef } from '../services/keybindingRegistry';
import styles from './KeybindingsModal.module.css';

interface KeybindingsModalProps {
	isOpen: boolean;
	onClose: () => void;
}

export const KeybindingsModal: React.FC<KeybindingsModalProps> = ({ isOpen, onClose }) => {
	const [bindings, setBindings] = useState<KeybindingDef[]>([]);
	const [searchQuery, setSearchQuery] = useState<string>('');
	const [editingId, setEditingId] = useState<string | null>(null);
	const [recordedChord, setRecordedChord] = useState<string>('');

	useEffect(() => {
		const update = () => {
			setBindings(keybindingRegistry.getAllBindings());
		};
		update();
		const unsubscribe = keybindingRegistry.onKeybindingsChange(update);
		return unsubscribe;
	}, []);

	useEffect(() => {
		if (isOpen) {
			setEditingId(null);
			setRecordedChord('');
			setSearchQuery('');
		}
	}, [isOpen]);

	const handleRecordKeyDown = (e: React.KeyboardEvent) => {
		e.preventDefault();
		e.stopPropagation();

		if (e.key === 'Escape') {
			setEditingId(null);
			return;
		}

		const parts: string[] = [];
		if (e.ctrlKey) parts.push('Ctrl');
		if (e.metaKey && !e.ctrlKey) parts.push('Cmd');
		if (e.altKey) parts.push('Alt');
		if (e.shiftKey) parts.push('Shift');

		const key = e.key;
		if (!['Control', 'Shift', 'Alt', 'Meta'].includes(key)) {
			let formattedKey = key;
			if (key === ' ') formattedKey = 'Space';
			else if (key.length === 1) formattedKey = key.toUpperCase();
			parts.push(formattedKey);

			const chord = parts.join('+');
			setRecordedChord(chord);
		}
	};

	const saveRecording = (id: string) => {
		if (recordedChord) {
			keybindingRegistry.rebind(id, recordedChord);
		}
		setEditingId(null);
		setRecordedChord('');
	};

	const resetBinding = (id: string) => {
		keybindingRegistry.resetToDefault(id);
	};

	if (!isOpen) return null;

	const filtered = bindings.filter(
		(b) =>
			b.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
			b.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
			(b.userChord || b.defaultChord).toLowerCase().includes(searchQuery.toLowerCase())
	);

	return (
		<div className={styles.modalOverlay} onClick={onClose}>
			<div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
				<div className={styles.header}>
					<div className={styles.titleArea}>
						<span className={styles.titleIcon}>⌨</span>
						<span className={styles.titleText}>Keyboard Shortcuts</span>
					</div>
					<button className={styles.closeBtn} onClick={onClose}>
						✕
					</button>
				</div>

				<div className={styles.searchBar}>
					<input
						type="text"
						className={styles.searchInput}
						placeholder="Search shortcuts..."
						value={searchQuery}
						onChange={(e) => setSearchQuery(e.target.value)}
						autoFocus
					/>
				</div>

				<div className={styles.tableContainer}>
					<table className={styles.table}>
						<thead>
							<tr>
								<th>Command</th>
								<th>Category</th>
								<th>Keybinding</th>
								<th>Actions</th>
							</tr>
						</thead>
						<tbody>
							{filtered.map((item) => {
								const effectiveChord = item.userChord || item.defaultChord;
								const isCustom = item.userChord && item.userChord !== item.defaultChord;
								const isEditing = editingId === item.id;

								return (
									<tr key={item.id} className={isEditing ? styles.editingRow : ''}>
										<td className={styles.commandCell}>
											<div className={styles.cmdTitle}>{item.title}</div>
											<div className={styles.cmdId}>{item.id}</div>
										</td>
										<td className={styles.categoryCell}>{item.category}</td>
										<td className={styles.chordCell}>
											{isEditing ? (
												<div className={styles.recordingArea}>
													<input
														type="text"
														className={styles.recordingInput}
														value={recordedChord || 'Press desired shortcut...'}
														onKeyDown={handleRecordKeyDown}
														readOnly
														autoFocus
													/>
													<button
														className={styles.saveBtn}
														onClick={() => saveRecording(item.id)}
														disabled={!recordedChord}
													>
														Save
													</button>
													<button
														className={styles.cancelBtn}
														onClick={() => setEditingId(null)}
													>
														Cancel
													</button>
												</div>
											) : (
												<span
													className={`${styles.chordPill} ${isCustom ? styles.customChord : ''}`}
													onClick={() => {
														setEditingId(item.id);
														setRecordedChord('');
													}}
													title="Click to edit keybinding"
												>
													{effectiveChord}
												</span>
											)}
										</td>
										<td className={styles.actionsCell}>
											{!isEditing && (
												<>
													<button
														className={styles.editBtn}
														onClick={() => {
															setEditingId(item.id);
															setRecordedChord('');
														}}
													>
														Edit
													</button>
													{isCustom && (
														<button
															className={styles.resetBtn}
															onClick={() => resetBinding(item.id)}
															title="Reset to default chord"
														>
															Reset
														</button>
													)}
												</>
											)}
										</td>
									</tr>
								);
							})}
						</tbody>
					</table>
				</div>

				<div className={styles.footer}>
					<span>Click a shortcut pill or "Edit" to customize. Changes persist automatically in browser storage.</span>
				</div>
			</div>
		</div>
	);
};
