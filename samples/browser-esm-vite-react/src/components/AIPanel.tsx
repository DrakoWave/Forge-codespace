import React, { useState, useRef, useEffect, useImperativeHandle, forwardRef } from 'react';
import { useFileSystem } from '../context/FileSystemContext';
import { terminalSession } from '../services/terminalSession';
import { aiConfigService } from '../services/aiConfigService';
import { aiQuotaService, isQuotaErrorMessage } from '../services/aiQuotaService';
import { diagnoseClientService, DiagnoseState } from '../services/diagnoseClientService';
import styles from './AIPanel.module.css';

interface Message {
	id: string;
	role: 'user' | 'assistant';
	content: string;
}

export interface AIPanelHandle {
	askQuestion: (prompt: string) => void;
}

interface AIPanelProps {
	isOpen: boolean;
	onClose: () => void;
	width: number;
	isFloating?: boolean;
	onToggleFloating?: () => void;
	onInsertCode?: (code: string) => void;
	onScanNow?: () => void;
}

const DEFAULT_FLOAT_SIZE = 340;
const WINDOW_MARGIN = 8;

function getFloatingSize(): number {
	if (typeof window === 'undefined') return DEFAULT_FLOAT_SIZE;
	return Math.max(
		240,
		Math.min(DEFAULT_FLOAT_SIZE, window.innerWidth - WINDOW_MARGIN * 2, window.innerHeight - WINDOW_MARGIN * 2)
	);
}

function clampFloatingPos(x: number, y: number, size: number): { x: number; y: number } {
	if (typeof window === 'undefined') return { x, y };
	const maxX = Math.max(WINDOW_MARGIN, window.innerWidth - size - WINDOW_MARGIN);
	const maxY = Math.max(WINDOW_MARGIN, window.innerHeight - size - WINDOW_MARGIN);
	return {
		x: Math.min(Math.max(WINDOW_MARGIN, x), maxX),
		y: Math.min(Math.max(WINDOW_MARGIN, y), maxY)
	};
}

export const AIPanel = forwardRef<AIPanelHandle, AIPanelProps>(
	({ isOpen, onClose, width, isFloating = false, onToggleFloating, onInsertCode, onScanNow }, ref) => {
	const { files, activeFileId } = useFileSystem();
	const [diagnoseState, setDiagnoseState] = useState<DiagnoseState>(() =>
		diagnoseClientService.getState()
	);

	useEffect(() => {
		return diagnoseClientService.onChange(setDiagnoseState);
	}, []);
	const activeFile = activeFileId ? files[activeFileId] : null;

	const [messages, setMessages] = useState<Message[]>([
		{
			id: 'welcome',
			role: 'assistant',
			content:
				"Hello! I'm your AI coding assistant. Ask me questions, request code snippets, or use the quick actions above to explain, refactor, or debug your active file."
		}
	]);

	const [input, setInput] = useState('');
	const [isLoading, setIsLoading] = useState(false);
	const [copiedId, setCopiedId] = useState<string | null>(null);
	const [floatingSize, setFloatingSize] = useState<number>(() => getFloatingSize());
	const [floatingPos, setFloatingPos] = useState<{ x: number; y: number }>(() => {
		const size = getFloatingSize();
		return clampFloatingPos(window.innerWidth - size - 20, 48, size);
	});

	const messagesEndRef = useRef<HTMLDivElement>(null);
	const textareaRef = useRef<HTMLTextAreaElement>(null);
	const abortControllerRef = useRef<AbortController | null>(null);
	const dragOffsetRef = useRef<{ dx: number; dy: number } | null>(null);

	// Keep floating popup positioned and confined inside window bounds on resize
	useEffect(() => {
		if (!isFloating) return;

		const size = getFloatingSize();
		setFloatingSize(size);
		setFloatingPos((prev) => clampFloatingPos(prev.x, prev.y, size));

		const handleWindowResize = () => {
			const nextSize = getFloatingSize();
			setFloatingSize(nextSize);
			setFloatingPos((prev) => clampFloatingPos(prev.x, prev.y, nextSize));
		};

		window.addEventListener('resize', handleWindowResize);
		return () => window.removeEventListener('resize', handleWindowResize);
	}, [isFloating]);

	const handlePanelMouseDown = (e: React.MouseEvent<HTMLElement>) => {
		if (!isFloating || e.button !== 0) return;
		if ((e.target as HTMLElement).closest('button, textarea, input, pre, code')) return;

		e.preventDefault();
		dragOffsetRef.current = {
			dx: e.clientX - floatingPos.x,
			dy: e.clientY - floatingPos.y
		};

		const handleMouseMove = (moveEvent: MouseEvent) => {
			if (!dragOffsetRef.current) return;
			const nextX = moveEvent.clientX - dragOffsetRef.current.dx;
			const nextY = moveEvent.clientY - dragOffsetRef.current.dy;
			setFloatingPos(clampFloatingPos(nextX, nextY, floatingSize));
		};

		const handleMouseUp = () => {
			dragOffsetRef.current = null;
			window.removeEventListener('mousemove', handleMouseMove);
			window.removeEventListener('mouseup', handleMouseUp);
		};

		window.addEventListener('mousemove', handleMouseMove);
		window.addEventListener('mouseup', handleMouseUp);
	};

	const scrollToBottom = () => {
		messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
	};

	useEffect(() => {
		if (isOpen) {
			scrollToBottom();
			textareaRef.current?.focus();
		}
	}, [isOpen, messages]);

	useImperativeHandle(ref, () => ({
		askQuestion: (prompt: string) => {
			handleSend(prompt);
		}
	}));

	const handleSend = async (customPrompt?: string) => {
		const promptToSend = customPrompt || input.trim();
		if (!promptToSend || isLoading) return;

		const userMsg: Message = {
			id: Date.now().toString(),
			role: 'user',
			content: promptToSend
		};

		setMessages((prev) => [...prev, userMsg]);
		if (!customPrompt) setInput('');
		setIsLoading(true);

		const controller = new AbortController();
		abortControllerRef.current = controller;

		try {
			const workspaceFiles = Object.values(files)
				.filter((node) => node.type === 'file')
				.map((node) => ({
					path: node.path,
					content: node.content || ''
				}));

			const storedApiKey = localStorage.getItem('monaco_ai_api_key') || undefined;
			const recentTerminalOutput = terminalSession.getRecentOutput();
			const { helpfulness } = aiConfigService.getConfig();

			const res = await fetch('/api/ai-chat', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				signal: controller.signal,
				body: JSON.stringify({
					prompt: promptToSend,
					filename: activeFile?.name,
					code: activeFile?.content || '',
					recentTerminalOutput,
					workspaceFiles,
					apiKey: storedApiKey,
					helpfulness,
					history: messages.slice(-6)
				})
			});

			const data = await res.json();
			if (!res.ok && isQuotaErrorMessage(res.status, data?.error || '')) {
				aiQuotaService.markLimitReached(data?.error || 'API quota limit reached.');
			} else if (data?.tokenUsage) {
				aiQuotaService.recordUsage(data.tokenUsage);
			}
			const replyContent = data.reply || data.error || 'No response received.';

			const assistantMsg: Message = {
				id: (Date.now() + 1).toString(),
				role: 'assistant',
				content: replyContent
			};

			setMessages((prev) => [...prev, assistantMsg]);
		} catch (err: any) {
			if (err?.name === 'AbortError') {
				setMessages((prev) => [
					...prev,
					{
						id: (Date.now() + 1).toString(),
						role: 'assistant',
						content: '⏹️ Request aborted.'
					}
				]);
			} else {
				setMessages((prev) => [
					...prev,
					{
						id: (Date.now() + 1).toString(),
						role: 'assistant',
						content: `⚠️ Error communicating with assistant: ${err.message}`
					}
				]);
			}
		} finally {
			abortControllerRef.current = null;
			setIsLoading(false);
		}
	};

	const handleAbort = () => {
		abortControllerRef.current?.abort();
	};

	const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
		if (e.key === 'Enter' && !e.shiftKey) {
			e.preventDefault();
			handleSend();
		}
	};

	const handleCopyCode = (code: string, blockId: string) => {
		navigator.clipboard.writeText(code);
		setCopiedId(blockId);
		setTimeout(() => setCopiedId(null), 2000);
	};

	// Formats text into plain text paragraphs and interactive code blocks
	const renderFormattedMessage = (msg: Message) => {
		const parts = msg.content.split(/(```[\s\S]*?```)/g);

		return parts.map((part, index) => {
			if (part.startsWith('```') && part.endsWith('```')) {
				const lines = part.slice(3, -3).trim().split('\n');
				const firstLine = lines[0].trim();
				const hasLang = !firstLine.includes(' ') && firstLine.length > 0;
				const lang = hasLang ? firstLine : '';
				const code = hasLang ? lines.slice(1).join('\n') : lines.join('\n');
				const blockId = `${msg.id}-${index}`;

				return (
					<div key={index} className={styles.codeBlock}>
						<div className={styles.codeHeader}>
							<span>{lang.toUpperCase() || 'CODE'}</span>
							<div className={styles.codeActions}>
								<button
									className={styles.codeActionBtn}
									onClick={() => handleCopyCode(code, blockId)}
								>
									{copiedId === blockId ? '✓ Copied' : '📋 Copy'}
								</button>
								{onInsertCode && (
									<button
										className={styles.codeActionBtn}
										onClick={() => onInsertCode(code)}
										title="Insert into active editor at cursor"
									>
										📥 Insert
									</button>
								)}
							</div>
						</div>
						<pre className={styles.codeContent}>{code}</pre>
					</div>
				);
			}

			return (
				<div key={index} className={styles.messageContent}>
					{part.split('\n\n').map((para, pIdx) => (
						<p key={pIdx}>{para}</p>
					))}
				</div>
			);
		});
	};

	if (!isOpen) return null;

	const panelStyle: React.CSSProperties = isFloating
		? {
				width: `${floatingSize}px`,
				height: `${floatingSize}px`,
				left: `${floatingPos.x}px`,
				top: `${floatingPos.y}px`
			}
		: { width: `${width}px` };

	return (
		<aside
			className={`${styles.aiPanel} ${isFloating ? styles.floatingPopup : ''}`}
			style={panelStyle}
			onDoubleClick={(e) => {
				if ((e.target as HTMLElement).closest('button, textarea, input')) return;
				onToggleFloating?.();
			}}
			onMouseDown={handlePanelMouseDown}
			title={isFloating ? 'Drag anywhere to move, double-click to dock' : 'Double-click anywhere to pop out'}
		>
			{/* Minimalist White Pixel Cat Header (retained in both docked & floating popup modes) */}
			<div className={styles.catHeader} aria-hidden="true">
				<div className={styles.catEarsRow}>
					<svg
						className={styles.catPixelEar}
						viewBox="0 0 9 6"
						shapeRendering="crispEdges"
						xmlns="http://www.w3.org/2000/svg"
					>
						<rect x="0" y="0" width="2" height="6" fill="#ffffff" />
						<rect x="2" y="1" width="2" height="5" fill="#ffffff" />
						<rect x="4" y="2" width="2" height="4" fill="#ffffff" />
						<rect x="6" y="4" width="3" height="2" fill="#ffffff" />
					</svg>
					<svg
						className={styles.catPixelEar}
						viewBox="0 0 9 6"
						shapeRendering="crispEdges"
						xmlns="http://www.w3.org/2000/svg"
					>
						<rect x="7" y="0" width="2" height="6" fill="#ffffff" />
						<rect x="5" y="1" width="2" height="5" fill="#ffffff" />
						<rect x="3" y="2" width="2" height="4" fill="#ffffff" />
						<rect x="0" y="4" width="3" height="2" fill="#ffffff" />
					</svg>
				</div>
				<div className={styles.catFace}>
					<span className={`${styles.catEye} ${isLoading ? styles.catEyeThinking : ''}`} />
					<span className={styles.catNose}>
						<span className={styles.catNoseTop} />
						<span className={styles.catNoseBottom} />
					</span>
					<span className={`${styles.catEye} ${isLoading ? styles.catEyeThinking : ''}`} />
				</div>
			</div>

			{/* Minimal Header Actions (hidden when floating as small popup) */}
			{!isFloating && (
				<div className={styles.header}>
					<div className={styles.headerActions}>
						{onScanNow && (
							<button
								type="button"
								className={styles.scanBtn}
								onClick={onScanNow}
								disabled={diagnoseState.isScanning}
								title="Run AI Diagnose / Review Scan on active file"
							>
								{diagnoseState.isScanning ? 'Scanning…' : 'Scan'}
							</button>
						)}
						<button
							className={styles.iconBtn}
							title="Clear Chat"
							onClick={() =>
								setMessages([
									{
										id: 'welcome',
										role: 'assistant',
										content: 'Chat cleared. How can I help you next?'
									}
								])
							}
						>
							⌫
						</button>
						<button className={styles.iconBtn} title="Close AI Panel" onClick={onClose}>
							×
						</button>
					</div>
				</div>
			)}

			{/* Active File Context Banner */}
			<div className={styles.contextBanner}>
				<span>Active Context:</span>
				<span className={styles.contextFile}>
					{activeFile ? `📄 ${activeFile.name}` : 'No file selected'}
				</span>
			</div>

			{/* Quick Action Pills (hidden when floating as small popup) */}
			{!isFloating && (
				<div className={styles.quickActions}>
					<button
						className={styles.quickActionPill}
						onClick={() =>
							handleSend(
								`Explain ${activeFile?.name || 'this code'} and how it functions step-by-step.`
							)
						}
					>
						🔍 Explain
					</button>
					<button
						className={styles.quickActionPill}
						onClick={() =>
							handleSend(
								`Analyze ${activeFile?.name || 'this code'} for bugs, potential issues, and suggest fixes.`
							)
						}
					>
						🐛 Fix Bugs
					</button>
					<button
						className={styles.quickActionPill}
						onClick={() =>
							handleSend(
								`Refactor ${activeFile?.name || 'this code'} for better performance and readability.`
							)
						}
					>
						⚡ Refactor
					</button>
					<button
						className={styles.quickActionPill}
						onClick={() =>
							handleSend(`Generate comprehensive unit tests for ${activeFile?.name || 'this code'}.`)
						}
					>
						🧪 Write Tests
					</button>
				</div>
			)}

			{/* Chat Messages */}
			<div className={styles.messagesContainer}>
				{messages.map((msg) => (
					<div
						key={msg.id}
						className={`${styles.message} ${
							msg.role === 'user' ? styles.userMessage : styles.assistantMessage
						}`}
					>
						{renderFormattedMessage(msg)}
					</div>
				))}

				{isLoading && (
					<div className={styles.thinkingIndicator}>
						<span>✨ Thinking & analyzing code...</span>
					</div>
				)}

				<div ref={messagesEndRef} />
			</div>

			{/* Input Section */}
			<div className={styles.inputSection}>
				<div className={styles.inputWrapper}>
					<textarea
						ref={textareaRef}
						rows={1}
						className={styles.textarea}
						placeholder={
							activeFile ? `Ask about ${activeFile.name}...` : 'Ask a question or request code...'
						}
						value={input}
						onChange={(e) => setInput(e.target.value)}
						onKeyDown={handleKeyDown}
					/>
					{isLoading ? (
						<button
							type="button"
							className={styles.abortButton}
							onClick={handleAbort}
							title="Abort request"
						>
							■
						</button>
					) : (
						<button
							type="button"
							className={styles.sendButton}
							disabled={!input.trim()}
							onClick={() => handleSend()}
							title="Send (Enter)"
						>
							➤
						</button>
					)}
				</div>
			</div>
		</aside>
	);
});

AIPanel.displayName = 'AIPanel';
