import React, { useEffect, useRef, useState, useImperativeHandle, forwardRef, useCallback } from 'react';
import { Terminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import 'xterm/css/xterm.css';
import { terminalSession, TerminalStatusEvent } from '../services/terminalSession';
import { onlineCompilerService } from '../services/onlineCompilerService';
import { diagnoseClientService, DiagnoseState } from '../services/diagnoseClientService';
import { keybindingRegistry } from '../services/keybindingRegistry';
import { useFileSystem } from '../context/FileSystemContext';
import styles from './TerminalPanel.module.css';

export interface TerminalPanelHandle {
	runCommand: (command: string) => void;
	runOnlineActiveFile: () => Promise<void>;
	focus: () => void;
}

interface TerminalPanelProps {
	height: number;
	isOpen: boolean;
	onClose: () => void;
	onToggleMaximize?: () => void;
	isMaximized?: boolean;
	onJumpToLine?: (line: number) => void;
}

interface AwaitingStdinState {
	lines: string[];
	currentLine: string;
	suggestedSample?: string;
	resolve: (value: string | null) => void;
}

export const TerminalPanel = forwardRef<TerminalPanelHandle, TerminalPanelProps>(
	({ height, isOpen, isMaximized, onJumpToLine }, ref) => {
		const { files, activeFileId } = useFileSystem();
		const filesRef = useRef(files);
		const activeFileIdRef = useRef(activeFileId);

		useEffect(() => {
			filesRef.current = files;
		}, [files]);

		useEffect(() => {
			activeFileIdRef.current = activeFileId;
		}, [activeFileId]);

		const terminalRef = useRef<HTMLDivElement>(null);
		const xtermInstance = useRef<Terminal | null>(null);
		const fitAddonRef = useRef<FitAddon | null>(null);
		const [status, setStatus] = useState<TerminalStatusEvent>(terminalSession.getStatus());
		const [activeTab, setActiveTab] = useState<'terminal' | 'review'>('terminal');
		const [diagnoseState, setDiagnoseState] = useState<DiagnoseState>(diagnoseClientService.getState());
		const [isShining, setIsShining] = useState<boolean>(false);
		const [showReviewPopup, setShowReviewPopup] = useState<boolean>(false);
		const lastPulseIdRef = useRef<number>(diagnoseClientService.getState().reviewPulseId);

		useEffect(() => {
			return diagnoseClientService.onChange((next) => {
				setDiagnoseState(next);
				if (next.reviewPulseId > lastPulseIdRef.current) {
					lastPulseIdRef.current = next.reviewPulseId;
					setIsShining(true);
					setShowReviewPopup(true);
					const t = setTimeout(() => {
						setIsShining(false);
						setShowReviewPopup(false);
					}, 2000);
					return () => clearTimeout(t);
				}
			});
		}, []);

		const isOpenRef = useRef(isOpen);
		useEffect(() => {
			isOpenRef.current = isOpen;
		}, [isOpen]);

		const awaitingStdinRef = useRef<AwaitingStdinState | null>(null);

		const requestStdinInTerminal = useCallback(
			(hint?: string, suggestedSample?: string): Promise<string | null> => {
				const term = xtermInstance.current;
				if (!term) return Promise.resolve(suggestedSample || '');

				return new Promise((resolve) => {
					term.write(`\r\n\x1b[33m[Input Needed]\x1b[0m ${hint || 'Program reads stdin.'}\r\n`);
					if (suggestedSample) {
						const preview = suggestedSample.replace(/\r?\n/g, '\\n');
						term.write(
							`\x1b[90mType input & press empty Enter or Ctrl+D to run, or press Enter immediately for AI sample ("${preview}"):\x1b[0m\r\n> `
						);
					} else {
						term.write(
							`\x1b[90mType input & press empty Enter or Ctrl+D to run (Ctrl+C to cancel):\x1b[0m\r\n> `
						);
					}

					awaitingStdinRef.current = {
						lines: [],
						currentLine: '',
						suggestedSample,
						resolve
					};
					term.focus();
				});
			},
			[]
		);

		const runOnlineCommand = useCallback(
			async (command: string) => {
				const term = xtermInstance.current;
				const trimmed = command.trim();
				if (!trimmed || !term) return;

				const currentFiles = filesRef.current;
				const activeNode = activeFileIdRef.current ? currentFiles[activeFileIdRef.current] : null;
				const activeFilePath = activeNode?.type === 'file' ? activeNode.path : null;

				term.write(`\x1b[36m[Online Compiler]\x1b[0m Planning "${trimmed}"...\r\n`);

				try {
					const plan = await onlineCompilerService.planExecution(
						trimmed,
						activeFilePath,
						currentFiles
					);

					if (!plan.isRunCommand || !plan.compiler || !plan.entryFilePath) {
						// Not a code run command -> run normally in local shell
						terminalSession.replaceCommandLine(trimmed);
						return;
					}

					const entryFile = Object.values(currentFiles).find(
						(f) => f.type === 'file' && f.path === plan.entryFilePath
					);

					if (!entryFile) {
						term.write(`\x1b[31mError: Could not find entry file "${plan.entryFilePath}" in workspace.\x1b[0m\r\n`);
						terminalSession.write('\r');
						return;
					}

					const extraFiles = (plan.extraFilePaths || [])
						.map((p) => Object.values(currentFiles).find((f) => f.type === 'file' && f.path === p))
						.filter((f): f is NonNullable<typeof f> => Boolean(f))
						.map((f) => ({ name: f.path, content: f.content || '' }));

					let stdin = '';
					if (plan.stdinSourcePath) {
						const stdinNode = Object.values(currentFiles).find(
							(f) => f.type === 'file' && f.path === plan.stdinSourcePath
						);
						stdin = stdinNode?.content || '';
						term.write(`\x1b[90mUsing stdin from ${plan.stdinSourcePath}\x1b[0m\r\n`);
					} else if (plan.needsStdin) {
						const userInput = await requestStdinInTerminal(
							plan.stdinHint,
							plan.suggestedSampleStdin
						);
						if (userInput === null) {
							term.write(`\r\n\x1b[33m[Cancelled]\x1b[0m\r\n`);
							terminalSession.write('\r');
							return;
						}
						stdin = userInput;
					}

					term.write(
						`\x1b[36mRunning ${entryFile.name} on ${plan.compiler}${plan.usedAI ? ' (AI-selected)' : ''}...\x1b[0m\r\n`
					);

					const result = await onlineCompilerService.runCompiled({
						compiler: plan.compiler,
						code: entryFile.content || '',
						input: stdin,
						extraFiles
					});

					if (result.output) {
						terminalSession.recordExternalOutput(result.output + '\n');
						term.write(result.output.replace(/\r?\n/g, '\r\n'));
						if (!result.output.endsWith('\n')) term.write('\r\n');
					}
					if (result.error) {
						terminalSession.recordExternalOutput(result.error + '\n');
						term.write(`\x1b[31m${result.error.replace(/\r?\n/g, '\r\n')}\x1b[0m`);
						if (!result.error.endsWith('\n')) term.write('\r\n');
					}

					const metaParts = [
						result.status,
						result.exitCode !== null ? `exit ${result.exitCode}` : null,
						result.time !== null ? `${result.time}s` : null,
						result.memory !== null ? `${result.memory} KB` : null,
						result.isGuest ? 'guest' : null
					].filter(Boolean);

					terminalSession.recordExternalOutput(`[${metaParts.join(' | ')}]\n`);
					term.write(`\x1b[90m[${metaParts.join(' | ')}]\x1b[0m\r\n`);
					terminalSession.write('\r');
					terminalSession.notifyExternalRunComplete();
				} catch (err: any) {
					const errMsg = `[Online Compiler Error] ${err?.message || err}`;
					terminalSession.recordExternalOutput(errMsg + '\n');
					term.write(`\x1b[31m${errMsg}\x1b[0m\r\n`);
					terminalSession.write('\r');
					terminalSession.notifyExternalRunComplete();
				}
			},
			[requestStdinInTerminal]
		);

		// Expose runCommand, runOnlineActiveFile, and focus methods
		useImperativeHandle(
			ref,
			() => ({
				runCommand: (command: string) => {
					terminalSession.replaceCommandLine(command);
					xtermInstance.current?.focus();
				},
				runOnlineActiveFile: async () => {
					const activeNode = activeFileIdRef.current
						? filesRef.current[activeFileIdRef.current]
						: null;
					if (!activeNode || activeNode.type !== 'file') return;
					xtermInstance.current?.focus();
					await runOnlineCommand(`run ${activeNode.name}`);
				},
				focus: () => {
					xtermInstance.current?.focus();
				}
			}),
			[runOnlineCommand]
		);

		// Subscribe to status changes
		useEffect(() => {
			const unsubscribe = terminalSession.onStatus((newStatus) => {
				setStatus(newStatus);
			});
			return unsubscribe;
		}, []);

		// Initialize xterm Once on mount and wire to shared terminalSession
		useEffect(() => {
			if (!terminalRef.current || xtermInstance.current) return;

			const term = new Terminal({
				cursorBlink: true,
				cursorStyle: 'block',
				fontSize: 13,
				fontFamily: "Consolas, 'Courier New', monospace",
				lineHeight: 1.2,
				scrollback: 5000,
				theme: {
					background: '#181818',
					foreground: '#cccccc',
					cursor: '#ffffff',
					cursorAccent: '#000000',
					selectionBackground: 'rgba(255, 255, 255, 0.25)',
					black: '#000000',
					red: '#cd3131',
					green: '#0dbc79',
					yellow: '#e5e510',
					blue: '#2472c8',
					magenta: '#bc3fbc',
					cyan: '#11a8cd',
					white: '#e5e5e5',
					brightBlack: '#666666',
					brightRed: '#f14c4c',
					brightGreen: '#23d18b',
					brightYellow: '#f5f543',
					brightBlue: '#3b8eea',
					brightMagenta: '#d670d6',
					brightCyan: '#29b8db',
					brightWhite: '#ffffff'
				}
			});

			const fitAddon = new FitAddon();
			term.loadAddon(fitAddon);
			term.open(terminalRef.current);

			// Allow Ctrl+C to copy when text is selected, and Forge keybindings to bypass xterm.js
			term.attachCustomKeyEventHandler((e) => {
				if (e.type === 'keydown') {
					if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && term.hasSelection()) {
						const selected = term.getSelection();
						if (selected) {
							navigator.clipboard?.writeText(selected).catch(() => {});
						}
						term.clearSelection();
						return false;
					}
					if (keybindingRegistry.handleKeyEvent(e)) {
						return false;
					}
				}
				return true;
			});

			// Track focus context for central keybinding registry
			const focusDisposable = term.textarea
				? (() => {
						const onFocus = () => keybindingRegistry.setFocusContext('main-terminal');
						const onBlur = () => {
							if (keybindingRegistry.getFocusContext() === 'main-terminal') {
								keybindingRegistry.setFocusContext('global');
							}
						};
						term.textarea?.addEventListener('focus', onFocus);
						term.textarea?.addEventListener('blur', onBlur);
						return () => {
							term.textarea?.removeEventListener('focus', onFocus);
							term.textarea?.removeEventListener('blur', onBlur);
						};
				  })()
				: undefined;

			// Terminal resizing feeds into shared session
			term.onResize(({ cols, rows }) => {
				terminalSession.resize(cols, rows);
			});

			// Handle user keystrokes (supports awaitingStdin & Online Compiler interception)
			term.onData((data) => {
				// 1. If awaiting stdin for Online Compiler, capture locally without sending to PowerShell
				if (awaitingStdinRef.current) {
					const st = awaitingStdinRef.current;

					for (let i = 0; i < data.length; i++) {
						const ch = data[i];
						if (ch === '\x03') {
							// Ctrl+C cancels stdin prompt
							awaitingStdinRef.current = null;
							st.resolve(null);
							return;
						}
						if (ch === '\x04') {
							// Ctrl+D submits immediately
							const allLines = st.currentLine ? [...st.lines, st.currentLine] : st.lines;
							const finalInput =
								allLines.length === 0 && st.suggestedSample
									? st.suggestedSample
									: allLines.join('\n');
							term.write('\r\n');
							awaitingStdinRef.current = null;
							st.resolve(finalInput);
							return;
						}
						if (ch === '\r' || ch === '\n') {
							term.write('\r\n');
							if (st.currentLine === '') {
								// Empty Enter submits (using AI sample if nothing was typed yet)
								const finalInput =
									st.lines.length === 0 && st.suggestedSample
										? st.suggestedSample
										: st.lines.join('\n');
								if (st.lines.length === 0 && st.suggestedSample) {
									term.write(`\x1b[90m[Using AI sample input]\x1b[0m\r\n`);
								}
								awaitingStdinRef.current = null;
								st.resolve(finalInput);
								return;
							}
							st.lines.push(st.currentLine);
							st.currentLine = '';
							term.write('> ');
						} else if (ch === '\x7f' || ch === '\b') {
							if (st.currentLine.length > 0) {
								st.currentLine = st.currentLine.slice(0, -1);
								term.write('\b \b');
							}
						} else if (ch >= ' ') {
							st.currentLine += ch;
							term.write(ch);
						}
					}
					return;
				}

				// 2. Normal local terminal input goes straight to the shared session
				terminalSession.write(data);
			});

			// Subscribe to raw output from the shared session (ONLY consumer of raw output)
			const unsubscribeData = terminalSession.onData((data) => {
				term.write(data);
			});

			xtermInstance.current = term;
			fitAddonRef.current = fitAddon;

			// Handle window resize safely without resetting terminal when hidden or mid-drag
			let resizeTimer: any = null;
			const handleResize = () => {
				if (!isOpenRef.current || !terminalRef.current) return;
				if (terminalRef.current.clientWidth === 0 || terminalRef.current.clientHeight === 0) return;
				if (resizeTimer) clearTimeout(resizeTimer);
				resizeTimer = setTimeout(() => {
					if (isOpenRef.current && terminalRef.current && terminalRef.current.clientHeight > 0) {
						fitAddon.fit();
					}
				}, 60);
			};
			window.addEventListener('resize', handleResize);

			return () => {
				if (resizeTimer) clearTimeout(resizeTimer);
				window.removeEventListener('resize', handleResize);
				focusDisposable?.();
				unsubscribeData();
				term.dispose();
				xtermInstance.current = null;
			};
		}, []);

		// Re-fit on open or panel height change (debounced so dragging doesn't reset ConPTY)
		useEffect(() => {
			if (isOpen) {
				const timer = setTimeout(() => {
					if (terminalRef.current && terminalRef.current.clientHeight > 0) {
						fitAddonRef.current?.fit();
					}
					xtermInstance.current?.focus();
				}, 80);
				return () => clearTimeout(timer);
			}
		}, [isOpen, height, isMaximized]);

		// Mouse right-click: copy selection if text is selected, otherwise paste
		const handleContextMenu = async (e: React.MouseEvent<HTMLDivElement>) => {
			e.preventDefault();
			const term = xtermInstance.current;
			if (!term) return;

			if (term.hasSelection()) {
				const selected = term.getSelection();
				if (selected) {
					try {
						await navigator.clipboard.writeText(selected);
					} catch {}
				}
				term.clearSelection();
			} else {
				try {
					const text = await navigator.clipboard.readText();
					if (text) {
						terminalSession.write(text);
					}
				} catch {}
			}
		};

		const firstErrorItem = diagnoseState.result?.items.find((item) => item.severity === 'error');
		const reviewData = diagnoseState.result;

		return (
			<div
				className={styles.terminalContainer}
				style={{
					height: isMaximized ? '100%' : `${height}px`,
					display: isOpen ? 'flex' : 'none'
				}}
			>
				<div className={styles.terminalHeader}>
					<div className={styles.titleSection}>
						<div className={styles.tabSwitchGroup}>
							<button
								type="button"
								className={`${styles.panelTabBtn} ${
									activeTab === 'terminal' ? styles.panelTabActive : ''
								}`}
								onClick={() => setActiveTab('terminal')}
							>
								⌨ TERMINAL
							</button>

							<div className={styles.reviewBtnWrapper}>
								{showReviewPopup && (
									<div className={styles.reviewPopup}>Review</div>
								)}
								<button
									type="button"
									className={`${styles.panelTabBtn} ${
										activeTab === 'review' ? styles.panelTabActive : ''
									} ${isShining ? styles.shineActive : ''}`}
									onClick={() => {
										setActiveTab('review');
										setShowReviewPopup(false);
									}}
								>
									✨ REVIEW{reviewData ? ` (${reviewData.score}%)` : ''}
								</button>
							</div>
						</div>

						<span
							className={styles.statusBadge}
							style={{
								color:
									status.connection === 'connected'
										? '#4ec9b0'
										: status.connection === 'connecting'
										? '#dcdcaa'
										: '#f44747'
							}}
						>
							● {status.connection === 'connected' ? (status.execution === 'running' ? 'Running' : 'Ready') : status.connection}
						</span>
					</div>
				</div>

				{/* Terminal View (kept mounted so shell never resets when switching to Review) */}
				<div
					className={styles.terminalBody}
					ref={terminalRef}
					onContextMenu={handleContextMenu}
					style={{ display: activeTab === 'terminal' ? 'block' : 'none' }}
				/>

				{/* Terminal Error Pill */}
				{activeTab === 'terminal' && firstErrorItem && onJumpToLine && (
					<button
						type="button"
						className={styles.diagnoseErrorPill}
						onClick={() => onJumpToLine(firstErrorItem.line)}
						title={`Jump to line ${firstErrorItem.line}`}
					>
						⚡ Diagnose Error (Ln {firstErrorItem.line})
					</button>
				)}

				{/* Review & Complexity Panel */}
				{activeTab === 'review' && (
					<div className={styles.reviewPanel}>
						{diagnoseState.isScanning && (
							<div style={{ color: '#a855f7', fontSize: 12 }}>
								✨ Analyzing complexity, optimization paths, and edge cases...
							</div>
						)}

						{diagnoseState.error && (
							<div style={{ color: '#f48771', fontSize: 12 }}>
								⚠️ {diagnoseState.error}
							</div>
						)}

						{!reviewData && !diagnoseState.isScanning && !diagnoseState.error && (
							<div className={styles.emptyReview}>
								Run your code (or click Scan in Diagnose mode) to view complexity, score, and optimization review.
							</div>
						)}

						{reviewData && (
							<>
								<div className={styles.reviewMetricsRow}>
									<div className={styles.metricCard}>
										<span className={styles.metricLabel}>Code Score</span>
										<span
											className={styles.metricValue}
											style={{
												color:
													reviewData.score >= 80
														? '#4ec9b0'
														: reviewData.score >= 55
														? '#dcdcaa'
														: '#f48771'
											}}
										>
											{reviewData.score}%
										</span>
									</div>

									<div className={styles.metricCard}>
										<span className={styles.metricLabel}>Time Complexity</span>
										<span className={styles.metricValue}>{reviewData.timeComplexity}</span>
									</div>

									<div className={styles.metricCard}>
										<span className={styles.metricLabel}>Space Complexity</span>
										<span className={styles.metricValue}>{reviewData.spaceComplexity}</span>
									</div>
								</div>

								<div className={styles.reviewSummary}>{reviewData.optimizationSummary}</div>

								{reviewData.suggestions.length > 0 && (
									<div>
										<div className={styles.reviewSectionTitle}>Optimization & Improvement Notes</div>
										<ul className={styles.suggestionList}>
											{reviewData.suggestions.map((s, idx) => (
												<li key={idx}>{s}</li>
											))}
										</ul>
									</div>
								)}

								{reviewData.items.length > 0 && (
									<div>
										<div className={styles.reviewSectionTitle}>
											Highlighted Areas ({reviewData.items.length})
										</div>
										<div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
											{reviewData.items.map((item, idx) => (
												<div
													key={idx}
													className={styles.findingItem}
													onClick={() => onJumpToLine?.(item.line)}
												>
													<div className={styles.findingHeader}>
														<span
															style={{
																color: item.severity === 'error' ? '#f48771' : '#e5e510'
															}}
														>
															{item.severity === 'error' ? '● ' : '💡 '}
															{item.title}
														</span>
														<span className={styles.findingLine}>
															Ln {item.line}
															{item.endLine > item.line ? `–${item.endLine}` : ''}
														</span>
													</div>
													<div style={{ color: '#cccccc', fontSize: 12 }}>{item.message}</div>
												</div>
											))}
										</div>
									</div>
								)}
							</>
						)}
					</div>
				)}
			</div>
		);
	}
);
