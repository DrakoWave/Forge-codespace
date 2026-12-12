import React, { useState, useEffect, useRef } from 'react';
import { useFileSystem } from '../context/FileSystemContext';
import { onlineCompilerService } from '../services/onlineCompilerService';
import styles from './TopBar.module.css';

interface TopBarProps {
	isSidebarOpen: boolean;
	onToggleSidebar: () => void;
	isTerminalOpen: boolean;
	onToggleTerminal: () => void;
	isAIOpen: boolean;
	aiEnabled?: boolean;
	onToggleAI: () => void;
	onOpenQuickTerminal: () => void;
	onOpenKeybindings: () => void;
	onOpenConfig: () => void;
	onOpenFileSearch: () => void;
	onNewFile: () => void;
	onNewFolder: () => void;
	onAskAI?: (prompt: string) => void;
}

export const TopBar: React.FC<TopBarProps> = ({
	isSidebarOpen,
	onToggleSidebar,
	isTerminalOpen,
	onToggleTerminal,
	isAIOpen,
	aiEnabled = true,
	onToggleAI,
	onOpenQuickTerminal,
	onOpenKeybindings,
	onOpenConfig,
	onOpenFileSearch,
	onNewFile,
	onNewFolder,
	onAskAI
}) => {
	const {
		saveFile,
		saveAllFiles,
		openLocalFolder,
		exportZip,
		importZip,
		autoSaveEnabled,
		toggleAutoSave
	} = useFileSystem();

	const [activeMenu, setActiveMenu] = useState<string | null>(null);
	const [isOnlineCompiler, setIsOnlineCompiler] = useState<boolean>(() =>
		onlineCompilerService.isEnabled()
	);
	const barRef = useRef<HTMLDivElement>(null);
	const zipInputRef = useRef<HTMLInputElement>(null);

	useEffect(() => {
		return onlineCompilerService.onChange(setIsOnlineCompiler);
	}, []);

	// Close dropdown when clicking outside
	useEffect(() => {
		const handleClickOutside = (e: MouseEvent) => {
			if (barRef.current && !barRef.current.contains(e.target as Node)) {
				setActiveMenu(null);
			}
		};

		window.addEventListener('mousedown', handleClickOutside);
		return () => window.removeEventListener('mousedown', handleClickOutside);
	}, []);

	const handleMenuClick = (menu: string) => {
		setActiveMenu(activeMenu === menu ? null : menu);
	};

	const handleMenuHover = (menu: string) => {
		if (activeMenu !== null) {
			setActiveMenu(menu);
		}
	};

	const handleAction = (callback: () => void) => {
		callback();
		setActiveMenu(null);
	};

	return (
		<header className={styles.topBar} ref={barRef}>
			<input
				type="file"
				accept=".zip"
				ref={zipInputRef}
				style={{ display: 'none' }}
				onChange={(e) => {
					const file = e.target.files?.[0];
					if (file) {
						importZip(file);
					}
				}}
			/>

			<div className={styles.leftSection}>
				{/* 1. FILE MENU */}
				<div className={styles.menuItemContainer}>
					<button
						className={`${styles.menuButton} ${activeMenu === 'file' ? styles.active : ''}`}
						onClick={() => handleMenuClick('file')}
						onMouseEnter={() => handleMenuHover('file')}
					>
						File
					</button>

					{activeMenu === 'file' && (
						<div className={styles.dropdownMenu}>
							<div
								className={styles.dropdownItem}
								onClick={() => handleAction(onNewFile)}
							>
								<div className={styles.itemLeft}>
									<span>📄</span>
									<span>New File</span>
								</div>
							</div>

							<div
								className={styles.dropdownItem}
								onClick={() => handleAction(onNewFolder)}
							>
								<div className={styles.itemLeft}>
									<span>📁</span>
									<span>New Folder</span>
								</div>
							</div>

							<div
								className={styles.dropdownItem}
								onClick={() => handleAction(onOpenFileSearch)}
							>
								<div className={styles.itemLeft}>
									<span>🔍</span>
									<span>Go to File...</span>
								</div>
							</div>

							<div className={styles.separator} />

							<div
								className={styles.dropdownItem}
								onClick={() => handleAction(openLocalFolder)}
							>
								<div className={styles.itemLeft}>
									<span>📂</span>
									<span>Open Local Folder...</span>
								</div>
							</div>

							<div className={styles.separator} />

							<div
								className={styles.dropdownItem}
								onClick={() => handleAction(() => saveFile())}
							>
								<div className={styles.itemLeft}>
									<span>💾</span>
									<span>Save File</span>
								</div>
							</div>

							<div
								className={styles.dropdownItem}
								onClick={() => handleAction(saveAllFiles)}
							>
								<div className={styles.itemLeft}>
									<span>💾</span>
									<span>Save All</span>
								</div>
							</div>

							<div className={styles.separator} />

							<div
								className={styles.dropdownItem}
								onClick={() => handleAction(exportZip)}
							>
								<div className={styles.itemLeft}>
									<span>📦</span>
									<span>Export as ZIP</span>
								</div>
							</div>

							<div
								className={styles.dropdownItem}
								onClick={() => handleAction(() => zipInputRef.current?.click())}
							>
								<div className={styles.itemLeft}>
									<span>📥</span>
									<span>Import ZIP...</span>
								</div>
							</div>
						</div>
					)}
				</div>

				{/* 2. TERMINAL MENU */}
				<div className={styles.menuItemContainer}>
					<button
						className={`${styles.menuButton} ${activeMenu === 'terminal' ? styles.active : ''}`}
						onClick={() => handleMenuClick('terminal')}
						onMouseEnter={() => handleMenuHover('terminal')}
					>
						Terminal
					</button>

					{activeMenu === 'terminal' && (
						<div className={styles.dropdownMenu}>
							<div
								className={styles.dropdownItem}
								onClick={() => handleAction(onOpenQuickTerminal)}
							>
								<div className={styles.itemLeft}>
									<span>⌨</span>
									<span>Quick Terminal</span>
								</div>
							</div>

							<div
								className={styles.dropdownItem}
								onClick={() => handleAction(onToggleTerminal)}
							>
								<div className={styles.itemLeft}>
									<span>💻</span>
									<span>{isTerminalOpen ? 'Hide Terminal' : 'Show Terminal'}</span>
								</div>
							</div>
						</div>
					)}
				</div>

				{/* 3. AI MENU */}
				<div className={styles.menuItemContainer}>
					<button
						className={`${styles.menuButton} ${activeMenu === 'ai' ? styles.active : ''}`}
						onClick={() => handleMenuClick('ai')}
						onMouseEnter={() => handleMenuHover('ai')}
					>
						AI
					</button>

					{activeMenu === 'ai' && (
						<div className={styles.dropdownMenu}>
							{aiEnabled && (
								<>
									<div
										className={styles.dropdownItem}
										onClick={() => handleAction(onToggleAI)}
									>
										<div className={styles.itemLeft}>
											<span>✨</span>
											<span>{isAIOpen ? 'Hide AI Assistant' : 'Show AI Assistant'}</span>
										</div>
									</div>

									<div className={styles.separator} />

									<div
										className={styles.dropdownItem}
										onClick={() =>
											handleAction(() => {
												if (!isAIOpen) onToggleAI();
												onAskAI?.('Explain this code step-by-step');
											})
										}
									>
										<div className={styles.itemLeft}>
											<span>🔍</span>
											<span>Explain Code</span>
										</div>
									</div>

									<div
										className={styles.dropdownItem}
										onClick={() =>
											handleAction(() => {
												if (!isAIOpen) onToggleAI();
												onAskAI?.('Analyze this code for bugs and propose fixes');
											})
										}
									>
										<div className={styles.itemLeft}>
											<span>🐛</span>
											<span>Fix Bugs</span>
										</div>
									</div>

									<div
										className={styles.dropdownItem}
										onClick={() =>
											handleAction(() => {
												if (!isAIOpen) onToggleAI();
												onAskAI?.('Refactor this code cleanly for better readability');
											})
										}
									>
										<div className={styles.itemLeft}>
											<span>⚡</span>
											<span>Refactor</span>
										</div>
									</div>

									<div
										className={styles.dropdownItem}
										onClick={() =>
											handleAction(() => {
												if (!isAIOpen) onToggleAI();
												onAskAI?.('Write comprehensive unit tests for this code');
											})
										}
									>
										<div className={styles.itemLeft}>
											<span>🧪</span>
											<span>Write Tests</span>
										</div>
									</div>

									<div className={styles.separator} />
								</>
							)}

							<div
								className={styles.dropdownItem}
								onClick={() => handleAction(onOpenConfig)}
							>
								<div className={styles.itemLeft}>
									<span>⚙</span>
									<span>Configuration</span>
								</div>
							</div>
						</div>
					)}
				</div>

				{/* 4. VIEW MENU */}
				<div className={styles.menuItemContainer}>
					<button
						className={`${styles.menuButton} ${activeMenu === 'view' ? styles.active : ''}`}
						onClick={() => handleMenuClick('view')}
						onMouseEnter={() => handleMenuHover('view')}
					>
						View
					</button>

					{activeMenu === 'view' && (
						<div className={styles.dropdownMenu}>
							<div
								className={styles.dropdownItem}
								onClick={() => handleAction(onToggleSidebar)}
							>
								<div className={styles.itemLeft}>
									<span>◧</span>
									<span>{isSidebarOpen ? 'Hide Explorer' : 'Show Explorer'}</span>
								</div>
							</div>

							<div
								className={styles.dropdownItem}
								onClick={() => handleAction(onToggleTerminal)}
							>
								<div className={styles.itemLeft}>
									<span>⌨</span>
									<span>{isTerminalOpen ? 'Hide Terminal' : 'Show Terminal'}</span>
								</div>
							</div>

							{aiEnabled && (
								<div
									className={styles.dropdownItem}
									onClick={() => handleAction(onToggleAI)}
								>
									<div className={styles.itemLeft}>
										<span>✨</span>
										<span>{isAIOpen ? 'Hide AI Panel' : 'Show AI Panel'}</span>
									</div>
								</div>
							)}

							<div className={styles.separator} />

							<div
								className={styles.dropdownItem}
								onClick={() => handleAction(onOpenKeybindings)}
							>
								<div className={styles.itemLeft}>
									<span>⌨</span>
									<span>Keyboard Shortcuts</span>
								</div>
							</div>
						</div>
					)}
				</div>

				{/* 5. HELP MENU */}
				<div className={styles.menuItemContainer}>
					<button
						className={`${styles.menuButton} ${activeMenu === 'help' ? styles.active : ''}`}
						onClick={() => handleMenuClick('help')}
						onMouseEnter={() => handleMenuHover('help')}
					>
						Help
					</button>

					{activeMenu === 'help' && (
						<div className={styles.dropdownMenu}>
							<div
								className={styles.dropdownItem}
								onClick={() => handleAction(onOpenKeybindings)}
							>
								<div className={styles.itemLeft}>
									<span>⌨</span>
									<span>Keyboard Shortcuts</span>
								</div>
							</div>
						</div>
					)}
				</div>
			</div>

			{/* Center Section: Interactive Autosave Toggle */}
			<div className={styles.centerSection}>
				<button
					type="button"
					onClick={toggleAutoSave}
					className={`${styles.autosaveToggle} ${
						autoSaveEnabled ? styles.autosaveOn : styles.autosaveOff
					}`}
					title={
						autoSaveEnabled
							? 'Autosave is ON (click to turn OFF)'
							: 'Autosave is OFF (click to turn ON)'
					}
				>
					● Autosave
				</button>
				<button
					type="button"
					onClick={() => onlineCompilerService.toggle()}
					className={`${styles.cloudButton} ${
						isOnlineCompiler ? styles.cloudOnline : styles.cloudOffline
					}`}
					title={
						isOnlineCompiler
							? 'Online Compiler Mode ON (click to switch to Local)'
							: 'Local Mode (click to enable Online Compiler Mode)'
					}
				>
					☁
				</button>
			</div>

			{/* Right Section: Shortcuts & Quick Terminal Trigger */}
			<div className={styles.rightSection}>
				<button
					className={styles.topActionBtn}
					onClick={onOpenQuickTerminal}
					title="Open Quick Terminal"
				>
					<span>⌨ Quick Terminal</span>
				</button>
				<button
					className={styles.shortcutsButton}
					onClick={onOpenKeybindings}
					title="View and rebind all keyboard shortcuts"
				>
					<span>⌨ Shortcuts</span>
				</button>
			</div>
		</header>
	);
};
