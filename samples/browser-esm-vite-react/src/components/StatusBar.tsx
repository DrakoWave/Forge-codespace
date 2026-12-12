import React, { useEffect, useState } from 'react';
import { aiQuotaService, AIQuotaState, SAFE_QUOTA_PERCENT } from '../services/aiQuotaService';
import styles from './StatusBar.module.css';

interface StatusBarProps {
	isSidebarOpen: boolean;
	onToggleSidebar: () => void;
	isTerminalOpen: boolean;
	onToggleTerminal: () => void;
	isAIOpen?: boolean;
	onToggleAI?: () => void;
	aiEnabled?: boolean;
	onOpenConfig?: () => void;
	activeLanguage: string;
	cursorPos: { lineNumber: number; column: number };
}

export const StatusBar: React.FC<StatusBarProps> = ({
	isSidebarOpen,
	onToggleSidebar,
	isTerminalOpen,
	onToggleTerminal,
	isAIOpen,
	onToggleAI,
	aiEnabled = true,
	onOpenConfig,
	activeLanguage,
	cursorPos
}) => {
	const [quotaState, setQuotaState] = useState<AIQuotaState>(() => aiQuotaService.getState());

	useEffect(() => {
		return aiQuotaService.onChange(setQuotaState);
	}, []);

	const quotaPct = quotaState.dailyLimit > 0
		? Math.min(100, Math.round((quotaState.totalTokens / quotaState.dailyLimit) * 100))
		: 100;
	const isLimitHit = Boolean(quotaState.limitReachedReason) || quotaState.totalTokens >= quotaState.dailyLimit;
	const isNearLimit = !isLimitHit && quotaPct >= SAFE_QUOTA_PERCENT;

	const formatLanguage = (lang: string) => {
		if (!lang || lang === 'plaintext') return 'Plain Text';
		return lang.charAt(0).toUpperCase() + lang.slice(1);
	};

	return (
		<footer className={styles.statusBar}>
			<div className={styles.leftSection}>
				<div
					className={`${styles.item} ${styles.toggleBtn}`}
					onClick={onToggleSidebar}
					title="Toggle Sidebar"
				>
					<span>{isSidebarOpen ? '◧' : '◨'}</span>
					<span>Explorer</span>
				</div>

				<div
					className={styles.item}
					onClick={onToggleTerminal}
					title="Toggle Terminal"
				>
					<span>💻</span>
					<span>Terminal</span>
				</div>

				{onToggleAI && (
					<div
						className={styles.item}
						onClick={onToggleAI}
						title="Toggle AI Assistant"
					>
						<span aria-hidden="true">✦</span>
						<span>AI Help</span>
					</div>
				)}
			</div>

			<div className={styles.rightSection}>
				{aiEnabled && (
					<div
						className={`${styles.item} ${isLimitHit ? styles.quotaLimit : isNearLimit ? styles.quotaWarn : ''}`}
						onClick={onOpenConfig}
						title={`AI Token Quota: ${quotaState.totalTokens.toLocaleString()} / ${quotaState.dailyLimit.toLocaleString()} tokens (${quotaPct}%)${quotaState.limitReachedReason ? ` — ${quotaState.limitReachedReason}` : ''}. Click to configure.`}
					>
						<span>{isLimitHit ? '⛔' : isNearLimit ? '⚠' : '⚡'}</span>
						<span>
							{isLimitHit
								? 'Quota Limit'
								: `Quota ${quotaPct}%`}
						</span>
					</div>
				)}
				<div className={styles.item} title="Current Cursor Position">
					Ln {cursorPos.lineNumber}, Col {cursorPos.column}
				</div>
				<div className={styles.item} title="Indentation">
					Spaces: 2
				</div>
				<div className={styles.item} title="File Encoding">
					UTF-8
				</div>
				<div className={styles.item} title="Active Language Mode">
					🌐 {formatLanguage(activeLanguage)}
				</div>
			</div>
		</footer>
	);
};
