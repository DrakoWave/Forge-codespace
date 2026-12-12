import React, { useState, useEffect } from 'react';
import { aiConfigService, AIMode, AIHelpfulness } from '../services/aiConfigService';
import {
	aiQuotaService,
	AIQuotaState,
	DEFAULT_DAILY_TOKEN_LIMIT,
	SAFE_QUOTA_PERCENT
} from '../services/aiQuotaService';
import styles from './ConfigModal.module.css';

export const AI_API_KEY_STORAGE_KEY = 'monaco_ai_api_key';
export const ONLINE_COMPILER_KEY_STORAGE_KEY = 'forge_online_compiler_api_key';
export const AI_ENABLED_STORAGE_KEY = 'forge_ai_enabled';

interface ConfigModalProps {
	isOpen: boolean;
	onClose: () => void;
	aiEnabled: boolean;
	onChangeAiEnabled: (enabled: boolean) => void;
}

export const ConfigModal: React.FC<ConfigModalProps> = ({
	isOpen,
	onClose,
	aiEnabled,
	onChangeAiEnabled
}) => {
	const [apiKey, setApiKey] = useState<string>('');
	const [compilerKey, setCompilerKey] = useState<string>('');
	const [draftAiEnabled, setDraftAiEnabled] = useState<boolean>(aiEnabled);
	const [draftMode, setDraftMode] = useState<AIMode>(() => aiConfigService.getConfig().mode);
	const [draftHelpfulness, setDraftHelpfulness] = useState<AIHelpfulness>(
		() => aiConfigService.getConfig().helpfulness
	);
	const [quotaState, setQuotaState] = useState<AIQuotaState>(() => aiQuotaService.getState());
	const [draftDailyLimit, setDraftDailyLimit] = useState<string>(() =>
		String(aiQuotaService.getState().dailyLimit)
	);

	useEffect(() => {
		return aiQuotaService.onChange(setQuotaState);
	}, []);

	useEffect(() => {
		if (isOpen) {
			setDraftAiEnabled(aiEnabled);
			const cfg = aiConfigService.getConfig();
			setDraftHelpfulness(cfg.helpfulness);
			setDraftMode(
				cfg.helpfulness === 'review' && cfg.mode === 'active-monitoring'
					? 'diagnose'
					: cfg.mode
			);
			setDraftDailyLimit(String(aiQuotaService.getState().dailyLimit));
			try {
				setApiKey(localStorage.getItem(AI_API_KEY_STORAGE_KEY) || '');
				setCompilerKey(localStorage.getItem(ONLINE_COMPILER_KEY_STORAGE_KEY) || '');
			} catch {
				setApiKey('');
				setCompilerKey('');
			}
		}
	}, [isOpen, aiEnabled]);

	const handleSave = () => {
		try {
			const trimmed = apiKey.trim();
			if (trimmed) {
				localStorage.setItem(AI_API_KEY_STORAGE_KEY, trimmed);
			} else {
				localStorage.removeItem(AI_API_KEY_STORAGE_KEY);
			}

			const trimmedCompiler = compilerKey.trim();
			if (trimmedCompiler) {
				localStorage.setItem(ONLINE_COMPILER_KEY_STORAGE_KEY, trimmedCompiler);
			} else {
				localStorage.removeItem(ONLINE_COMPILER_KEY_STORAGE_KEY);
			}
		} catch {}
		const parsedLimit = parseInt(draftDailyLimit, 10);
		aiQuotaService.setDailyLimit(
			Number.isFinite(parsedLimit) && parsedLimit >= 1000 ? parsedLimit : DEFAULT_DAILY_TOKEN_LIMIT
		);
		aiConfigService.setConfig({ mode: draftMode, helpfulness: draftHelpfulness });
		onChangeAiEnabled(draftAiEnabled);
		onClose();
	};

	const handleClear = () => {
		setApiKey('');
		setCompilerKey('');
		try {
			localStorage.removeItem(AI_API_KEY_STORAGE_KEY);
			localStorage.removeItem(ONLINE_COMPILER_KEY_STORAGE_KEY);
		} catch {}
	};

	if (!isOpen) return null;

	return (
		<div className={styles.modalOverlay} onClick={onClose}>
			<div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
				<div className={styles.header}>
					<div className={styles.titleArea}>
						<span className={styles.titleIcon}>⚙</span>
						<span className={styles.titleText}>Configuration</span>
					</div>
					<button className={styles.closeBtn} onClick={onClose} type="button">
						✕
					</button>
				</div>

				<div className={styles.body}>
					<label className={styles.toggleRow}>
						<div>
							<div className={styles.fieldLabel}>Enable AI Features</div>
							<div className={styles.helperText}>
								Turn off to disable the AI Assistant panel and AI build planning.
							</div>
						</div>
						<input
							type="checkbox"
							className={styles.toggleCheckbox}
							checked={draftAiEnabled}
							onChange={(e) => setDraftAiEnabled(e.target.checked)}
						/>
					</label>

					{draftAiEnabled && (
						<>
							<div className={styles.selectGrid}>
								<div className={styles.selectCol}>
									<label className={styles.fieldLabel} htmlFor="forge-ai-mode">
										AI Mode
									</label>
									<select
										id="forge-ai-mode"
										className={styles.select}
										value={draftMode}
										onChange={(e) => setDraftMode(e.target.value as AIMode)}
									>
										<option value="bot">Bot (Chat)</option>
										<option value="diagnose">Diagnose (On Run / Scan)</option>
										<option
											value="active-monitoring"
											disabled={draftHelpfulness === 'review'}
										>
											{draftHelpfulness === 'review'
												? 'Active Monitoring (Disabled in Review)'
												: 'Active Monitoring (2s Live)'}
										</option>
									</select>
								</div>

								<div className={styles.selectCol}>
									<label className={styles.fieldLabel} htmlFor="forge-ai-helpfulness">
										Helpfulness Level
									</label>
									<select
										id="forge-ai-helpfulness"
										className={styles.select}
										value={draftHelpfulness}
										onChange={(e) => {
											const nextHelp = e.target.value as AIHelpfulness;
											setDraftHelpfulness(nextHelp);
											if (nextHelp === 'review' && draftMode === 'active-monitoring') {
												setDraftMode('diagnose');
											}
										}}
									>
										<option value="review">Review (Score & Complexity)</option>
										<option value="tutor">Tutor (Guided Logic)</option>
										<option value="auto-fix">Auto-Fix (Full Solution)</option>
									</select>
								</div>
							</div>

							{draftHelpfulness === 'review' && (
								<p className={styles.helperText}>
									Active Monitoring is disabled in Review mode to avoid background token usage.
								</p>
							)}

							{(() => {
								const pct =
									quotaState.dailyLimit > 0
										? Math.min(100, Math.round((quotaState.totalTokens / quotaState.dailyLimit) * 100))
										: 100;
								const isLimitHit =
									Boolean(quotaState.limitReachedReason) ||
									quotaState.totalTokens >= quotaState.dailyLimit;
								const isWarn = !isLimitHit && pct >= SAFE_QUOTA_PERCENT;
								const barColor = isLimitHit
									? '#f48771'
									: isWarn
									? '#ffd54f'
									: '#4ec9b0';

								return (
									<div className={styles.quotaCard}>
										<div className={styles.quotaHeader}>
											<span className={styles.fieldLabel}>AI Token Quota (Today)</span>
											<span
												className={`${styles.quotaBadge} ${
													isLimitHit
														? styles.quotaLimit
														: isWarn
														? styles.quotaWarn
														: styles.quotaSafe
												}`}
											>
												{isLimitHit
													? 'Limit Reached'
													: isWarn
													? `Near Safe Limit (${pct}%)`
													: `Safe (${pct}%)`}
											</span>
										</div>

										<div className={styles.quotaBarTrack}>
											<div
												className={styles.quotaBarFill}
												style={{ width: `${pct}%`, backgroundColor: barColor }}
											/>
										</div>

										<div className={styles.quotaRow}>
											<span>
												{quotaState.totalTokens.toLocaleString()} /{' '}
												{quotaState.dailyLimit.toLocaleString()} tokens
											</span>
											<span>{quotaState.requests} reqs</span>
										</div>

										{quotaState.limitReachedReason && (
											<p className={styles.helperText} style={{ color: '#f48771' }}>
												{quotaState.limitReachedReason}
											</p>
										)}

										<div className={styles.quotaControls}>
											<label className={styles.helperText} htmlFor="forge-quota-limit">
												Daily Limit:
											</label>
											<input
												id="forge-quota-limit"
												type="number"
												min={1000}
												step={10000}
												className={styles.quotaLimitInput}
												value={draftDailyLimit}
												onChange={(e) => setDraftDailyLimit(e.target.value)}
											/>
											<button
												type="button"
												className={styles.resetQuotaBtn}
												onClick={() => aiQuotaService.resetUsage()}
											>
												Reset Usage
											</button>
										</div>
									</div>
								);
							})()}
						</>
					)}

					<label className={styles.fieldLabel} htmlFor="forge-gemini-key">
						Optional Gemini API Key
					</label>
					<input
						id="forge-gemini-key"
						type="password"
						className={styles.input}
						placeholder="Paste your Gemini API key (optional)..."
						value={apiKey}
						onChange={(e) => setApiKey(e.target.value)}
						onKeyDown={(e) => {
							if (e.key === 'Enter') {
								e.preventDefault();
								handleSave();
							} else if (e.key === 'Escape') {
								e.preventDefault();
								onClose();
							}
						}}
						autoFocus
					/>
					<p className={styles.helperText}>
						Leave blank to use the configured server <code>.env</code> key (<code>GEMINI_API_KEY</code>).
					</p>

					<label className={styles.fieldLabel} htmlFor="forge-compiler-key" style={{ marginTop: 8 }}>
						Optional OnlineCompiler.io API Key
					</label>
					<input
						id="forge-compiler-key"
						type="password"
						className={styles.input}
						placeholder="Paste your OnlineCompiler.io key (optional)..."
						value={compilerKey}
						onChange={(e) => setCompilerKey(e.target.value)}
						onKeyDown={(e) => {
							if (e.key === 'Enter') {
								e.preventDefault();
								handleSave();
							} else if (e.key === 'Escape') {
								e.preventDefault();
								onClose();
							}
						}}
					/>
					<p className={styles.helperText}>
						Leave blank to use <code>ONLINECOMPILER_API_KEY</code> from <code>.env</code> or guest execution.
					</p>
				</div>

				<div className={styles.footer}>
					<button type="button" className={styles.clearBtn} onClick={handleClear}>
						Clear Key
					</button>
					<div className={styles.footerRight}>
						<button type="button" className={styles.cancelBtn} onClick={onClose}>
							Cancel
						</button>
						<button type="button" className={styles.saveBtn} onClick={handleSave}>
							Save
						</button>
					</div>
				</div>
			</div>
		</div>
	);
};
