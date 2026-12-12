import React, { useState, useEffect, useRef } from 'react';
import { terminalSession, TerminalStatusEvent } from '../services/terminalSession';
import styles from './QuickTerminal.module.css';

const HISTORY_KEY = 'forge_quick_terminal_history';
const SETTING_KEEP_FOCUS_KEY = 'forge_quick_terminal_keep_focus';
const MAX_HISTORY = 200;

interface QuickTerminalProps {
	isOpen: boolean;
	onClose: () => void;
	onOpenMainTerminal: () => void;
	onFocusMainTerminal: () => void;
	onRestoreEditorFocus: () => void;
}

export const QuickTerminal: React.FC<QuickTerminalProps> = ({
	isOpen,
	onClose,
	onOpenMainTerminal,
	onFocusMainTerminal,
	onRestoreEditorFocus
}) => {
	const [command, setCommand] = useState<string>('');
	const [status, setStatus] = useState<TerminalStatusEvent>(terminalSession.getStatus());
	const [showTerminateConfirm, setShowTerminateConfirm] = useState<boolean>(false);
	const [statusBanner, setStatusBanner] = useState<string | null>(null);

	// Settings
	const [keepFocus, setKeepFocus] = useState<boolean>(() => {
		return localStorage.getItem(SETTING_KEEP_FOCUS_KEY) === 'true';
	});

	// History
	const [history, setHistory] = useState<string[]>(() => {
		try {
			const saved = localStorage.getItem(HISTORY_KEY);
			return saved ? JSON.parse(saved) : [];
		} catch {
			return [];
		}
	});
	const [historyIndex, setHistoryIndex] = useState<number>(-1);
	const draftRef = useRef<string>('');

	const inputRef = useRef<HTMLInputElement>(null);

	// Subscribe to session status (Quick Terminal subscribes ONLY to status, never to raw data)
	useEffect(() => {
		const unsubscribe = terminalSession.onStatus((newStatus) => {
			setStatus(newStatus);
		});
		return unsubscribe;
	}, []);

	// Focus input and reset history index on open
	useEffect(() => {
		if (isOpen) {
			setHistoryIndex(-1);
			setShowTerminateConfirm(false);
			setStatusBanner(null);
			setTimeout(() => {
				inputRef.current?.focus();
				inputRef.current?.select();
			}, 30);
		}
	}, [isOpen]);

	const saveToHistory = (cmd: string) => {
		if (!cmd.trim()) return;
		setHistory((prev) => {
			// Remove consecutive duplicates
			if (prev.length > 0 && prev[prev.length - 1] === cmd) {
				return prev;
			}
			const next = [...prev, cmd].slice(-MAX_HISTORY);
			localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
			return next;
		});
	};

	const toggleKeepFocus = () => {
		const next = !keepFocus;
		setKeepFocus(next);
		localStorage.setItem(SETTING_KEEP_FOCUS_KEY, String(next));
	};

	const executeCommand = (cmd: string) => {
		if (!cmd.trim()) {
			onClose();
			onRestoreEditorFocus();
			return;
		}

		saveToHistory(cmd);

		// Send command with line replacement to local shell
		terminalSession.replaceCommandLine(cmd);

		// Open main terminal if hidden
		onOpenMainTerminal();

		if (keepFocus) {
			setCommand('');
			setHistoryIndex(-1);
			draftRef.current = '';
			inputRef.current?.focus();
		} else {
			setCommand('');
			setHistoryIndex(-1);
			draftRef.current = '';
			onClose();
			setTimeout(() => {
				onFocusMainTerminal();
			}, 60);
		}
	};

	const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
		// 1. Esc: close overlay and restore exact editor cursor
		if (e.key === 'Escape') {
			e.preventDefault();
			if (showTerminateConfirm) {
				setShowTerminateConfirm(false);
				inputRef.current?.focus();
				return;
			}
			onClose();
			onRestoreEditorFocus();
			return;
		}

		// 2. Expand shortcut: Alt+Enter closes overlay, keeps text, focuses main terminal
		if (e.key === 'Enter' && e.altKey) {
			e.preventDefault();
			handleExpand();
			return;
		}

		// 3. Enter: run command
		if (e.key === 'Enter') {
			e.preventDefault();

			// Disconnected check
			if (status.connection !== 'connected') {
				setStatusBanner('Terminal is disconnected. Please wait for reconnection before running.');
				return;
			}

			// Running check: program is still executing
			if (status.execution === 'running') {
				setShowTerminateConfirm(true);
				return;
			}

			executeCommand(command);
			return;
		}

		// 4. Ctrl+C: if selection -> copy; else send SIGINT
		if (e.ctrlKey && e.key.toLowerCase() === 'c') {
			const input = inputRef.current;
			const hasSelection = input && input.selectionStart !== input.selectionEnd;
			if (!hasSelection) {
				e.preventDefault();
				terminalSession.signal('SIGINT');
				setStatusBanner('Sent SIGINT');
				setTimeout(() => setStatusBanner(null), 1500);
				return;
			}
			// Otherwise normal copy
			return;
		}

		// 5. Up Arrow: navigate history backwards
		if (e.key === 'ArrowUp') {
			e.preventDefault();
			if (history.length === 0) return;

			if (historyIndex === -1) {
				draftRef.current = command;
				const newIndex = history.length - 1;
				setHistoryIndex(newIndex);
				setCommand(history[newIndex]);
			} else if (historyIndex > 0) {
				const newIndex = historyIndex - 1;
				setHistoryIndex(newIndex);
				setCommand(history[newIndex]);
			}
			return;
		}

		// 6. Down Arrow: navigate history forwards
		if (e.key === 'ArrowDown') {
			e.preventDefault();
			if (historyIndex === -1) return;

			if (historyIndex < history.length - 1) {
				const newIndex = historyIndex + 1;
				setHistoryIndex(newIndex);
				setCommand(history[newIndex]);
			} else {
				// Restore draft
				setHistoryIndex(-1);
				setCommand(draftRef.current);
			}
			return;
		}
	};

	// Expand to main terminal
	const handleExpand = () => {
		onOpenMainTerminal();
		if (command.trim()) {
			// Write the partial command text without pressing Enter
			terminalSession.write(command);
		}
		setCommand('');
		onClose();
		setTimeout(() => {
			onFocusMainTerminal();
		}, 60);
	};

	// Terminate running program and execute command
	const handleTerminateAndRun = () => {
		setShowTerminateConfirm(false);
		terminalSession.signal('SIGINT');
		setTimeout(() => {
			executeCommand(command);
		}, 120);
	};

	const handleCancelTerminate = () => {
		setShowTerminateConfirm(false);
		inputRef.current?.focus();
	};

	if (!isOpen) return null;

	return (
		<div className={styles.overlayContainer}>
			<div className={styles.quickTerminalCard}>
				{/* Top Header / Status bar */}
				<div className={styles.cardHeader}>
					<div className={styles.statusIndicator}>
						<span
							className={styles.statusDot}
							style={{
								backgroundColor:
									status.connection === 'connected'
										? status.execution === 'running'
											? '#cca700'
											: '#4ec9b0'
										: '#f44747'
							}}
						/>
						<span className={styles.statusText}>
							{status.connection === 'connected'
								? status.execution === 'running'
									? 'Program Running'
									: 'Shell Idle'
								: 'Disconnected'}
						</span>
					</div>

					<div className={styles.headerControls}>
						<label className={styles.settingLabel} title="Keep focus in Quick Terminal after running">
							<input
								type="checkbox"
								checked={keepFocus}
								onChange={toggleKeepFocus}
								className={styles.checkbox}
							/>
							<span>Keep Focus</span>
						</label>

						<button
							className={styles.iconBtn}
							onClick={handleExpand}
							title="Expand to Full Terminal"
						>
							⤢
						</button>

						<button
							className={styles.iconBtn}
							onClick={() => {
								onClose();
								onRestoreEditorFocus();
							}}
							title="Close"
						>
							✕
						</button>
					</div>
				</div>

				{/* Notice Banner */}
				{statusBanner && <div className={styles.statusBanner}>{statusBanner}</div>}

				{/* Input Line */}
				<div className={styles.inputWrapper}>
					<span className={styles.promptSymbol}>$</span>
					<input
						ref={inputRef}
						type="text"
						className={styles.commandInput}
						value={command}
						onChange={(e) => setCommand(e.target.value)}
						onKeyDown={handleKeyDown}
						placeholder="Type command and press Enter..."
						spellCheck={false}
						autoComplete="off"
					/>
					<button
						className={styles.runActionBtn}
						onClick={() => {
							if (status.execution === 'running') {
								setShowTerminateConfirm(true);
							} else {
								executeCommand(command);
							}
						}}
						title="Execute Command"
					>
						↵ Run
					</button>
				</div>

				{/* Confirmation Modal if program is still running */}
				{showTerminateConfirm && (
					<div className={styles.confirmModalOverlay}>
						<div className={styles.confirmModalCard}>
							<div className={styles.confirmTitle}>⚠️ Program Still Running</div>
							<div className={styles.confirmMessage}>
								A program is currently running in the terminal. Terminate it and run this command?
							</div>
							<div className={styles.confirmActions}>
								<button
									className={styles.terminateBtn}
									onClick={handleTerminateAndRun}
									autoFocus
								>
									Terminate and Run
								</button>
								<button
									className={styles.cancelBtn}
									onClick={handleCancelTerminate}
								>
									Cancel
								</button>
							</div>
						</div>
					</div>
				)}
			</div>
		</div>
	);
};
