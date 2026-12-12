import React, { useState, useEffect, useRef, useCallback } from 'react';
import { TopBar } from './components/TopBar';
import { Sidebar, SidebarHandle } from './components/Sidebar';
import { Tabs } from './components/Tabs';
import { Editor, EditorHandle } from './components/Editor';
import { TerminalPanel, TerminalPanelHandle } from './components/TerminalPanel';
import { AIPanel, AIPanelHandle } from './components/AIPanel';
import { StatusBar } from './components/StatusBar';
import { QuickTerminal } from './components/QuickTerminal';
import { FileSearchModal } from './components/FileSearchModal';
import { KeybindingsModal } from './components/KeybindingsModal';
import { ConfigModal, AI_ENABLED_STORAGE_KEY } from './components/ConfigModal';
import { useFileSystem } from './context/FileSystemContext';
import { keybindingRegistry } from './services/keybindingRegistry';
import { onlineCompilerService } from './services/onlineCompilerService';
import { aiConfigService, AIConfigState } from './services/aiConfigService';
import { diagnoseClientService } from './services/diagnoseClientService';
import { terminalSession } from './services/terminalSession';
import { persistenceService } from './storage/persistenceService';
import styles from './App.module.css';

const DEFAULT_SIDEBAR_WIDTH = 260;
const MIN_SIDEBAR_WIDTH = 160;
const MAX_SIDEBAR_WIDTH = 600;

const DEFAULT_AI_WIDTH = 340;
const MIN_AI_WIDTH = 260;
const MAX_AI_WIDTH = 600;

const DEFAULT_TERMINAL_HEIGHT = 220;
const MIN_TERMINAL_HEIGHT = 100;

export const App: React.FC = () => {
	const {
		files,
		activeFileId,
		openFileIds,
		openFile,
		saveFile,
		storageError,
		clearStorageError
	} = useFileSystem();

	// Sidebar state
	const [sidebarWidth, setSidebarWidth] = useState<number>(DEFAULT_SIDEBAR_WIDTH);
	const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
	const [isResizingSidebar, setIsResizingSidebar] = useState<boolean>(false);
	const isResizingSidebarRef = useRef(false);
	const sidebarRef = useRef<SidebarHandle>(null);

	// AI Assistant state
	const [aiEnabled, setAiEnabled] = useState<boolean>(() => {
		try {
			return localStorage.getItem(AI_ENABLED_STORAGE_KEY) !== 'false';
		} catch {
			return true;
		}
	});
	const [isAIOpen, setIsAIOpen] = useState<boolean>(false);
	const [aiConfig, setAiConfig] = useState<AIConfigState>(() => aiConfigService.getConfig());
	const [isAIFloating, setIsAIFloating] = useState<boolean>(false);
	const [aiPanelWidth, setAiPanelWidth] = useState<number>(DEFAULT_AI_WIDTH);
	const [isResizingAI, setIsResizingAI] = useState<boolean>(false);
	const isResizingAIRef = useRef(false);
	const aiPanelRef = useRef<AIPanelHandle>(null);

	// Terminal state
	const [isTerminalOpen, setIsTerminalOpen] = useState<boolean>(false);
	const [isOnlineCompiler, setIsOnlineCompiler] = useState<boolean>(() =>
		onlineCompilerService.isEnabled()
	);
	const [terminalHeight, setTerminalHeight] = useState<number>(DEFAULT_TERMINAL_HEIGHT);
	const [isTerminalMaximized, setIsTerminalMaximized] = useState<boolean>(false);
	const [isResizingTerminal, setIsResizingTerminal] = useState<boolean>(false);
	const isResizingTerminalRef = useRef(false);

	// Overlays state
	const [isQuickTerminalOpen, setIsQuickTerminalOpen] = useState<boolean>(false);
	const [isFileSearchOpen, setIsFileSearchOpen] = useState<boolean>(false);
	const [isKeybindingsOpen, setIsKeybindingsOpen] = useState<boolean>(false);
	const [isConfigOpen, setIsConfigOpen] = useState<boolean>(false);

	// Preserved Monaco cursor & selection for restoring after Quick Terminal closes
	const savedEditorCursorRef = useRef<{
		selection: any;
		position: any;
	} | null>(null);

	const terminalHandleRef = useRef<TerminalPanelHandle>(null);
	const editorHandleRef = useRef<EditorHandle>(null);

	// Editor state
	const [activeLanguage, setActiveLanguage] = useState<string>('typescript');
	const [cursorPos, setCursorPos] = useState<{ lineNumber: number; column: number }>({
		lineNumber: 1,
		column: 1
	});

	useEffect(() => {
		return onlineCompilerService.onChange((enabled) => {
			setIsOnlineCompiler(enabled);
		});
	}, []);

	useEffect(() => {
		return aiConfigService.onChange(setAiConfig);
	}, []);

	const triggerDiagnoseScan = useCallback(
		(options?: { terminalOutput?: string; force?: boolean; pulseReview?: boolean }) => {
			if (!aiEnabled || !activeFileId) return;
			const activeNode = files[activeFileId];
			if (!activeNode || activeNode.type !== 'file') return;

			const helpfulnessOverride = aiConfig.mode === 'bot' ? 'review' : aiConfig.helpfulness;

			diagnoseClientService.scan({
				filename: activeNode.name,
				code: activeNode.content || '',
				language: activeLanguage,
				terminalOutput: options?.terminalOutput ?? terminalSession.getRecentOutput(),
				force: options?.force,
				pulseReview: options?.pulseReview,
				helpfulnessOverride
			});
		},
		[aiEnabled, activeFileId, files, activeLanguage, aiConfig]
	);

	// Run post-submission Review / Diagnose scan whenever a terminal or Online Compiler run finishes
	useEffect(() => {
		return terminalSession.onRunComplete((recentOutput) => {
			triggerDiagnoseScan({
				terminalOutput: recentOutput,
				force: true,
				pulseReview: true
			});
		});
	}, [triggerDiagnoseScan]);

	// Active Monitoring mode: auto-scan after 2 seconds of editor inactivity (disabled in Review helpfulness mode)
	const activeFileContent = activeFileId ? files[activeFileId]?.content : undefined;
	useEffect(() => {
		if (!aiEnabled || aiConfig.mode !== 'active-monitoring' || aiConfig.helpfulness === 'review' || !activeFileId) return;
		const timer = setTimeout(() => {
			triggerDiagnoseScan({ pulseReview: false });
		}, 2000);
		return () => clearTimeout(timer);
	}, [aiEnabled, aiConfig.mode, aiConfig.helpfulness, activeFileId, activeFileContent, triggerDiagnoseScan]);

	// Restore Layout on initial load from IndexedDB
	const isLayoutRestoredRef = useRef(false);

	useEffect(() => {
		async function restoreLayout() {
			try {
				const data = await persistenceService.loadWorkspace();
				if (data && data.layout) {
					const l = data.layout;
					if (typeof l.sidebarWidth === 'number') setSidebarWidth(l.sidebarWidth);
					if (typeof l.isSidebarOpen === 'boolean') setIsSidebarOpen(l.isSidebarOpen);
					if (typeof l.terminalHeight === 'number') setTerminalHeight(l.terminalHeight);
					if (typeof l.isTerminalOpen === 'boolean') setIsTerminalOpen(l.isTerminalOpen);
					if (typeof l.aiPanelWidth === 'number') setAiPanelWidth(l.aiPanelWidth);
					if (typeof l.isAIOpen === 'boolean') setIsAIOpen(l.isAIOpen);
				}
			} catch (err) {
				console.error('Failed restoring layout from storage:', err);
			} finally {
				isLayoutRestoredRef.current = true;
			}
		}
		restoreLayout();
	}, []);

	// Persist Layout changes only AFTER initial layout restore has completed
	useEffect(() => {
		if (!isLayoutRestoredRef.current) return;
		persistenceService.persistLayout({
			sidebarWidth,
			isSidebarOpen,
			terminalHeight,
			isTerminalOpen,
			aiPanelWidth,
			isAIOpen
		});
	}, [sidebarWidth, isSidebarOpen, terminalHeight, isTerminalOpen, aiPanelWidth, isAIOpen]);

	// TopBar Menu Action Handlers
	const handleNewFile = () => {
		if (!isSidebarOpen) setIsSidebarOpen(true);
		setTimeout(() => sidebarRef.current?.startNewFile(), 50);
	};

	const handleNewFolder = () => {
		if (!isSidebarOpen) setIsSidebarOpen(true);
		setTimeout(() => sidebarRef.current?.startNewFolder(), 50);
	};

	const handleChangeAiEnabled = (enabled: boolean) => {
		setAiEnabled(enabled);
		try {
			localStorage.setItem(AI_ENABLED_STORAGE_KEY, String(enabled));
		} catch {}
		if (!enabled) {
			setIsAIOpen(false);
		}
	};

	const handleAskAI = (prompt: string) => {
		if (!aiEnabled) return;
		if (!isAIOpen) setIsAIOpen(true);
		setTimeout(() => aiPanelRef.current?.askQuestion(prompt), 100);
	};

	const handleInsertCodeFromAI = (code: string) => {
		editorHandleRef.current?.insertText(code);
	};

	// Quick Terminal Toggle
	const handleToggleQuickTerminal = useCallback(() => {
		setIsQuickTerminalOpen((prev) => {
			if (!prev) {
				// Opening: snapshot exact editor cursor position and selection
				savedEditorCursorRef.current = {
					selection: editorHandleRef.current?.getSelection() || null,
					position: editorHandleRef.current?.getPosition() || null
				};
				return true;
			} else {
				// Closing: restore focus to editor
				setTimeout(() => {
					if (savedEditorCursorRef.current) {
						editorHandleRef.current?.restoreSelection(
							savedEditorCursorRef.current.selection,
							savedEditorCursorRef.current.position
						);
					} else {
						editorHandleRef.current?.focus();
					}
				}, 30);
				return false;
			}
		});
	}, []);

	// Restore exact editor cursor
	const handleRestoreEditorFocus = useCallback(() => {
		if (savedEditorCursorRef.current) {
			editorHandleRef.current?.restoreSelection(
				savedEditorCursorRef.current.selection,
				savedEditorCursorRef.current.position
			);
		} else {
			editorHandleRef.current?.focus();
		}
	}, []);

	// Register keybindings into central keybinding registry
	useEffect(() => {
		const unsubs = [
			keybindingRegistry.registerAction('workbench.action.terminal.quickTerminal', () => {
				handleToggleQuickTerminal();
			}),
			keybindingRegistry.registerAction('workbench.action.terminal.toggleTerminal', () => {
				setIsTerminalOpen((prev) => !prev);
			}),
			keybindingRegistry.registerAction('workbench.action.terminal.toggleOnlineCompiler', () => {
				onlineCompilerService.toggle();
			}),
			keybindingRegistry.registerAction('workbench.action.quickOpen', () => {
				setIsFileSearchOpen((prev) => !prev);
			}),
			keybindingRegistry.registerAction('workbench.action.openKeybindings', () => {
				setIsKeybindingsOpen(true);
			}),
			keybindingRegistry.registerAction('workbench.action.toggleSidebar', () => {
				setIsSidebarOpen((prev) => !prev);
			}),
			keybindingRegistry.registerAction('workbench.action.toggleAI', () => {
				if (aiEnabled) {
					setIsAIOpen((prev) => !prev);
				}
			}),
			keybindingRegistry.registerAction('workbench.action.files.save', () => {
				saveFile();
			}),
			keybindingRegistry.registerAction('workbench.action.tabs.switch', () => {
				if (openFileIds.length > 1) {
					const idx = openFileIds.indexOf(activeFileId || '');
					const nextIdx = (idx + 1) % openFileIds.length;
					openFile(openFileIds[nextIdx]);
				}
			}),
			keybindingRegistry.registerAction('overlay.close', () => {
				if (isQuickTerminalOpen) {
					setIsQuickTerminalOpen(false);
					handleRestoreEditorFocus();
				}
				if (isFileSearchOpen) setIsFileSearchOpen(false);
				if (isKeybindingsOpen) setIsKeybindingsOpen(false);
				if (isConfigOpen) setIsConfigOpen(false);
			})
		];

		const handleKeyDown = (e: KeyboardEvent) => {
			keybindingRegistry.handleKeyEvent(e);
		};

		window.addEventListener('keydown', handleKeyDown);

		return () => {
			window.removeEventListener('keydown', handleKeyDown);
			unsubs.forEach((unsub) => unsub());
		};
	}, [
		handleToggleQuickTerminal,
		handleRestoreEditorFocus,
		isQuickTerminalOpen,
		isFileSearchOpen,
		isKeybindingsOpen,
		isConfigOpen,
		openFileIds,
		activeFileId,
		openFile,
		saveFile
	]);

	// Sidebar Resizing
	const handleSidebarMouseDown = (e: React.MouseEvent) => {
		e.preventDefault();
		setIsResizingSidebar(true);
		isResizingSidebarRef.current = true;
		document.body.style.cursor = 'col-resize';
		document.body.style.userSelect = 'none';

		const handleMouseMove = (moveEvent: MouseEvent) => {
			if (!isResizingSidebarRef.current) return;
			const newWidth = Math.min(
				Math.max(moveEvent.clientX, MIN_SIDEBAR_WIDTH),
				MAX_SIDEBAR_WIDTH
			);
			setSidebarWidth(newWidth);
		};

		const handleMouseUp = () => {
			setIsResizingSidebar(false);
			isResizingSidebarRef.current = false;
			document.body.style.cursor = '';
			document.body.style.userSelect = '';
			window.removeEventListener('mousemove', handleMouseMove);
			window.removeEventListener('mouseup', handleMouseUp);
		};

		window.addEventListener('mousemove', handleMouseMove);
		window.addEventListener('mouseup', handleMouseUp);
	};

	// Terminal Resizing
	const handleTerminalMouseDown = (e: React.MouseEvent) => {
		e.preventDefault();
		setIsResizingTerminal(true);
		isResizingTerminalRef.current = true;
		document.body.style.cursor = 'row-resize';
		document.body.style.userSelect = 'none';

		const startY = e.clientY;
		const startHeight = terminalHeight;

		const handleMouseMove = (moveEvent: MouseEvent) => {
			if (!isResizingTerminalRef.current) return;
			const deltaY = startY - moveEvent.clientY;
			const maxHeight = window.innerHeight - 150;
			const newHeight = Math.min(
				Math.max(startHeight + deltaY, MIN_TERMINAL_HEIGHT),
				maxHeight
			);
			setTerminalHeight(newHeight);
		};

		const handleMouseUp = () => {
			setIsResizingTerminal(false);
			isResizingTerminalRef.current = false;
			document.body.style.cursor = '';
			document.body.style.userSelect = '';
			window.removeEventListener('mousemove', handleMouseMove);
			window.removeEventListener('mouseup', handleMouseUp);
		};

		window.addEventListener('mousemove', handleMouseMove);
		window.addEventListener('mouseup', handleMouseUp);
	};

	// AI Panel Resizing
	const handleAIMouseDown = (e: React.MouseEvent) => {
		e.preventDefault();
		setIsResizingAI(true);
		isResizingAIRef.current = true;
		document.body.style.cursor = 'col-resize';
		document.body.style.userSelect = 'none';

		const startX = e.clientX;
		const startWidth = aiPanelWidth;

		const handleMouseMove = (moveEvent: MouseEvent) => {
			if (!isResizingAIRef.current) return;
			const deltaX = startX - moveEvent.clientX;
			const newWidth = Math.min(Math.max(startWidth + deltaX, MIN_AI_WIDTH), MAX_AI_WIDTH);
			setAiPanelWidth(newWidth);
		};

		const handleMouseUp = () => {
			setIsResizingAI(false);
			isResizingAIRef.current = false;
			document.body.style.cursor = '';
			document.body.style.userSelect = '';
			window.removeEventListener('mousemove', handleMouseMove);
			window.removeEventListener('mouseup', handleMouseUp);
		};

		window.addEventListener('mousemove', handleMouseMove);
		window.addEventListener('mouseup', handleMouseUp);
	};

	return (
		<div className={styles.appContainer}>
			{/* Storage Error Warning Banner */}
			{storageError && (
				<div className={styles.storageErrorBanner}>
					<span>⚠️ {storageError}</span>
					<button onClick={clearStorageError} className={styles.dismissBtn}>
						Dismiss
					</button>
				</div>
			)}

			{/* Global Top Menu Bar */}
			<TopBar
				isSidebarOpen={isSidebarOpen}
				onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
				isTerminalOpen={isTerminalOpen}
				onToggleTerminal={() => setIsTerminalOpen((prev) => !prev)}
				isAIOpen={isAIOpen}
				aiEnabled={aiEnabled}
				onToggleAI={() => {
					if (aiEnabled) setIsAIOpen((prev) => !prev);
				}}
				onOpenQuickTerminal={handleToggleQuickTerminal}
				onOpenKeybindings={() => setIsKeybindingsOpen(true)}
				onOpenConfig={() => setIsConfigOpen(true)}
				onOpenFileSearch={() => setIsFileSearchOpen(true)}
				onNewFile={handleNewFile}
				onNewFolder={handleNewFolder}
				onAskAI={handleAskAI}
			/>

			<div className={styles.workbench}>
				{/* Sidebar */}
				<Sidebar
					ref={sidebarRef}
					width={sidebarWidth}
					isCollapsed={!isSidebarOpen}
					onToggle={() => setIsSidebarOpen((prev) => !prev)}
				/>

				{/* Sidebar Resizer Splitter */}
				{isSidebarOpen && (
					<div
						className={`${styles.resizer} ${isResizingSidebar ? styles.isResizing : ''}`}
						onMouseDown={handleSidebarMouseDown}
						onDoubleClick={() => setSidebarWidth(DEFAULT_SIDEBAR_WIDTH)}
						title="Drag to resize, double-click to reset"
					/>
				)}

				{/* Main Editor & Terminal Area */}
				<main className={styles.mainArea}>
					{/* Top Tabs */}
					<Tabs
						isAIOpen={isAIOpen}
						onToggleAI={aiEnabled ? () => setIsAIOpen((prev) => !prev) : undefined}
						isOnlineCompiler={isOnlineCompiler}
						onRunOnline={() => {
							setIsTerminalOpen(true);
							setTimeout(() => {
								terminalHandleRef.current?.runOnlineActiveFile();
							}, 80);
						}}
					/>

					{/* Monaco Editor Container */}
					<div className={styles.editorSection}>
						<Editor
							ref={editorHandleRef}
							onLanguageChange={setActiveLanguage}
							onCursorChange={setCursorPos}
						/>

						{/* Quick Terminal Overlay (anchored at bottom of editor) */}
						<QuickTerminal
							isOpen={isQuickTerminalOpen}
							onClose={() => setIsQuickTerminalOpen(false)}
							onOpenMainTerminal={() => setIsTerminalOpen(true)}
							onFocusMainTerminal={() => terminalHandleRef.current?.focus()}
							onRestoreEditorFocus={handleRestoreEditorFocus}
						/>
					</div>

					{/* Terminal Resizer Splitter */}
					{isTerminalOpen && !isTerminalMaximized && (
						<div
							className={`${styles.terminalResizer} ${isResizingTerminal ? styles.isResizing : ''}`}
							onMouseDown={handleTerminalMouseDown}
							onDoubleClick={() => setTerminalHeight(DEFAULT_TERMINAL_HEIGHT)}
							title="Drag to resize terminal height, double-click to reset"
						/>
					)}

					{/* Bottom Terminal Panel */}
					<TerminalPanel
						ref={terminalHandleRef}
						height={terminalHeight}
						isOpen={isTerminalOpen}
						onClose={() => setIsTerminalOpen(false)}
						isMaximized={isTerminalMaximized}
						onToggleMaximize={() => setIsTerminalMaximized((prev) => !prev)}
						onJumpToLine={(line) => editorHandleRef.current?.jumpToLine(line)}
					/>
				</main>

				{/* AI Panel Resizer Splitter */}
				{aiEnabled && isAIOpen && !isAIFloating && (
					<div
						className={`${styles.aiResizer} ${isResizingAI ? styles.isResizing : ''}`}
						onMouseDown={handleAIMouseDown}
						onDoubleClick={() => setAiPanelWidth(DEFAULT_AI_WIDTH)}
						title="Drag to resize AI panel, double-click to reset"
					/>
				)}

				{/* Right-side AI Assistant Panel */}
				<AIPanel
					ref={aiPanelRef}
					isOpen={aiEnabled && isAIOpen}
					width={aiPanelWidth}
					isFloating={isAIFloating}
					onToggleFloating={() => setIsAIFloating((prev) => !prev)}
					onClose={() => setIsAIOpen(false)}
					onInsertCode={handleInsertCodeFromAI}
					onScanNow={() => triggerDiagnoseScan({ force: true, pulseReview: true })}
				/>
			</div>

			{/* Bottom Status Bar */}
			<StatusBar
				isSidebarOpen={isSidebarOpen}
				onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
				isTerminalOpen={isTerminalOpen}
				onToggleTerminal={() => setIsTerminalOpen((prev) => !prev)}
				isAIOpen={isAIOpen}
				onToggleAI={aiEnabled ? () => setIsAIOpen((prev) => !prev) : undefined}
				aiEnabled={aiEnabled}
				onOpenConfig={() => setIsConfigOpen(true)}
				activeLanguage={activeLanguage}
				cursorPos={cursorPos}
			/>

			{/* File Search Modal (Ctrl+P) */}
			<FileSearchModal
				isOpen={isFileSearchOpen}
				onClose={() => setIsFileSearchOpen(false)}
				onSelectFile={(id) => openFile(id)}
			/>

			{/* Keyboard Shortcuts Settings Modal */}
			<KeybindingsModal
				isOpen={isKeybindingsOpen}
				onClose={() => setIsKeybindingsOpen(false)}
			/>

			{/* Configuration Modal */}
			<ConfigModal
				isOpen={isConfigOpen}
				onClose={() => setIsConfigOpen(false)}
				aiEnabled={aiEnabled}
				onChangeAiEnabled={handleChangeAiEnabled}
			/>
		</div>
	);
};
