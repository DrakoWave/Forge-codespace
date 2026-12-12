import React, { useRef, useEffect, useState, useImperativeHandle, forwardRef } from 'react';
import * as monaco from 'monaco-editor';
import { useFileSystem } from '../context/FileSystemContext';
import { getOrCreateModel, detectLanguageFromPath } from '../utils/monacoModelManager';
import { keybindingRegistry } from '../services/keybindingRegistry';
import { diagnoseClientService, DiagnosticItem, DiagnoseState } from '../services/diagnoseClientService';
import styles from './Editor.module.css';

export interface EditorHandle {
	insertText: (text: string) => void;
	getValue: () => string;
	focus: () => void;
	jumpToLine: (line: number) => void;
	getSelection: () => monaco.Selection | null;
	getPosition: () => monaco.Position | null;
	restoreSelection: (selection: monaco.Selection | null, position: monaco.Position | null) => void;
}

interface EditorProps {
	onCursorChange?: (pos: { lineNumber: number; column: number }) => void;
	onLanguageChange?: (lang: string) => void;
}

export const Editor = forwardRef<EditorHandle, EditorProps>(
	({ onCursorChange, onLanguageChange }, ref) => {
		const { activeFileId, files, updateFileContent, saveFile } = useFileSystem();
		const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
		const monacoEl = useRef<HTMLDivElement>(null);
		const activeFile = activeFileId ? files[activeFileId] : null;

		const viewStates = useRef<Map<string, monaco.editor.ICodeEditorViewState | null>>(new Map());
		const currentFileIdRef = useRef<string | null>(null);
		const saveFileRef = useRef(saveFile);
		const decorationsRef = useRef<string[]>([]);
		const [diagnoseState, setDiagnoseState] = useState<DiagnoseState>(diagnoseClientService.getState());
		const [selectedDiag, setSelectedDiag] = useState<DiagnosticItem | null>(null);
		const activeItemsRef = useRef<DiagnosticItem[]>([]);

		useEffect(() => {
			return diagnoseClientService.onChange(setDiagnoseState);
		}, []);

		useEffect(() => {
			saveFileRef.current = saveFile;
		}, [saveFile]);

		// Expose methods for inserting code, reading value, jumping to line, and exact cursor restoration
		useImperativeHandle(ref, () => ({
			insertText: (text: string) => {
				const editor = editorRef.current;
				if (!editor) return;

				const selection = editor.getSelection();
				if (selection) {
					editor.executeEdits('ai-assistant', [
						{
							range: selection,
							text: text,
							forceMoveMarkers: true
						}
					]);
					editor.focus();
				}
			},
			getValue: () => editorRef.current?.getValue() || '',
			focus: () => editorRef.current?.focus(),
			jumpToLine: (line: number) => {
				const editor = editorRef.current;
				if (!editor) return;
				const pos = { lineNumber: line, column: 1 };
				editor.setPosition(pos);
				editor.revealPositionInCenter(pos);
				editor.focus();
				const match = activeItemsRef.current.find((i) => line >= i.line && line <= i.endLine);
				if (match) {
					setSelectedDiag(match);
				}
			},
			getSelection: () => editorRef.current?.getSelection() || null,
			getPosition: () => editorRef.current?.getPosition() || null,
			restoreSelection: (selection, position) => {
				const editor = editorRef.current;
				if (!editor) return;
				editor.focus();
				if (selection) {
					editor.setSelection(selection);
				}
				if (position) {
					editor.setPosition(position);
					editor.revealPositionInCenterIfOutsideViewport(position);
				}
			}
		}));

		// Initialize Editor Once
		useEffect(() => {
			if (monacoEl.current && !editorRef.current) {
				const editorInstance = monaco.editor.create(monacoEl.current, {
					theme: 'vs-dark',
					automaticLayout: true,
					glyphMargin: true,
					fontSize: 14,
					lineNumbers: 'on',
					renderWhitespace: 'selection',
					tabSize: 2,
					minimap: {
						enabled: true
					},
					scrollBeyondLastLine: false
				});

				// Track focus context
				editorInstance.onDidFocusEditorText(() => {
					keybindingRegistry.setFocusContext('editor');
				});
				editorInstance.onDidBlurEditorText(() => {
					if (keybindingRegistry.getFocusContext() === 'editor') {
						keybindingRegistry.setFocusContext('global');
					}
				});

				editorInstance.onDidChangeCursorPosition((e) => {
					onCursorChange?.({
						lineNumber: e.position.lineNumber,
						column: e.position.column
					});
				});

				editorInstance.onMouseDown((e) => {
					const line = e.target.position?.lineNumber;
					if (!line) return;
					const match = activeItemsRef.current.find(
						(item) => line >= item.line && line <= item.endLine
					);
					if (match) {
						setSelectedDiag(match);
					}
				});

				// Monaco Action: Quick Terminal (Ctrl+Shift+Enter)
				// Explicitly bound in Monaco to avoid conflict with Monaco's default Ctrl+Enter
				editorInstance.addAction({
					id: 'forge.action.quickTerminal',
					label: 'Quick Terminal',
					keybindings: [
						monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.Enter
					],
					run: () => {
						keybindingRegistry.triggerAction('workbench.action.terminal.quickTerminal');
					}
				});

				// Monaco Action: File Search (Ctrl+P)
				editorInstance.addAction({
					id: 'forge.action.quickOpen',
					label: 'Go to File',
					keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyP],
					run: () => {
						keybindingRegistry.triggerAction('workbench.action.quickOpen');
					}
				});

				// Monaco Action: Save (Ctrl+S)
				editorInstance.addAction({
					id: 'forge.action.save',
					label: 'Save File',
					keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS],
					run: () => {
						saveFileRef.current();
					}
				});

				// Monaco Action: Toggle Terminal (Ctrl+`)
				editorInstance.addAction({
					id: 'forge.action.toggleTerminal',
					label: 'Toggle Integrated Terminal',
					keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.Backquote],
					run: () => {
						keybindingRegistry.triggerAction('workbench.action.terminal.toggleTerminal');
					}
				});

				// Monaco Action: Toggle Online Compiler Mode (Ctrl+F8)
				editorInstance.addAction({
					id: 'forge.action.toggleOnlineCompiler',
					label: 'Toggle Online Compiler Mode',
					keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.F8],
					run: () => {
						keybindingRegistry.triggerAction('workbench.action.terminal.toggleOnlineCompiler');
					}
				});

				editorRef.current = editorInstance;
			}

			return () => {
				if (editorRef.current) {
					editorRef.current.dispose();
					editorRef.current = null;
				}
			};
		}, []);

		// Switch Model when activeFile changes
		useEffect(() => {
			const editor = editorRef.current;
			if (!editor) return;

			// 1. Save previous view state
			if (currentFileIdRef.current) {
				viewStates.current.set(currentFileIdRef.current, editor.saveViewState());
			}

			if (!activeFile || activeFile.type !== 'file') {
				editor.setModel(null);
				currentFileIdRef.current = null;
				onLanguageChange?.('plaintext');
				return;
			}

			// 2. Fetch or create model with file's specific language
			const model = getOrCreateModel(activeFile.path, activeFile.content || '');
			const lang = detectLanguageFromPath(activeFile.path);
			onLanguageChange?.(lang);

			if (editor.getModel() !== model) {
				editor.setModel(model);

				// 3. Restore previous view state
				const savedState = viewStates.current.get(activeFile.id);
				if (savedState) {
					editor.restoreViewState(savedState);
				}
				editor.focus();
			}

			currentFileIdRef.current = activeFile.id;

			// 4. Update cursor position immediately
			const pos = editor.getPosition();
			if (pos) {
				onCursorChange?.({ lineNumber: pos.lineNumber, column: pos.column });
			}

			// 5. Sync edits with file system
			const disposable = model.onDidChangeContent(() => {
				updateFileContent(activeFile.id, model.getValue());
			});

			return () => {
				disposable.dispose();
			};
		}, [activeFile?.id, activeFile?.path]);

		// Apply AI Diagnostic markers & yellow improvement highlights to active Monaco model
		useEffect(() => {
			const editor = editorRef.current;
			const model = editor?.getModel();
			if (!editor || !model || !activeFile) {
				activeItemsRef.current = [];
				setSelectedDiag(null);
				return;
			}

			const diag = diagnoseState.result;
			const items = diag && diag.filename === activeFile.name ? diag.items : [];
			activeItemsRef.current = items;

			const lineCount = model.getLineCount();

			// Red error markers
			const errorMarkers: monaco.editor.IMarkerData[] = items
				.filter((i) => i.severity === 'error')
				.map((i) => {
					const startLine = Math.min(Math.max(1, i.line), lineCount);
					const endLine = Math.min(Math.max(startLine, i.endLine), lineCount);
					return {
						severity: monaco.MarkerSeverity.Error,
						startLineNumber: startLine,
						startColumn: 1,
						endLineNumber: endLine,
						endColumn: model.getLineMaxColumn(endLine),
						message: `${i.title}: ${i.message}`
					};
				});
			monaco.editor.setModelMarkers(model, 'forge-diagnose', errorMarkers);

			// Yellow improvement line highlights + lightbulb glyph
			const improvementDecorations: monaco.editor.IModelDeltaDecoration[] = items
				.filter((i) => i.severity === 'improvement')
				.map((i) => {
					const startLine = Math.min(Math.max(1, i.line), lineCount);
					const endLine = Math.min(Math.max(startLine, i.endLine), lineCount);
					return {
						range: new monaco.Range(startLine, 1, endLine, model.getLineMaxColumn(endLine)),
						options: {
							isWholeLine: true,
							className: 'forge-improvement-line',
							glyphMarginClassName: 'forge-improvement-glyph',
							hoverMessage: { value: `**💡 ${i.title}**\n\n${i.message}` }
						}
					};
				});

			decorationsRef.current = editor.deltaDecorations(
				decorationsRef.current,
				improvementDecorations
			);
		}, [diagnoseState.result, activeFile?.id, activeFile?.name]);

		const handleApplyPatch = (item: DiagnosticItem) => {
			const editor = editorRef.current;
			const model = editor?.getModel();
			if (!editor || !model || !item.patch) return;

			const lineCount = model.getLineCount();
			const startLine = Math.min(Math.max(1, item.line), lineCount);
			const endLine = Math.min(Math.max(startLine, item.endLine), lineCount);

			editor.executeEdits('forge-autofix', [
				{
					range: new monaco.Range(startLine, 1, endLine, model.getLineMaxColumn(endLine)),
					text: item.patch,
					forceMoveMarkers: true
				}
			]);
			setSelectedDiag(null);
			editor.focus();
		};

		return (
			<div className={styles.editorWrapper}>
				<div
					ref={monacoEl}
					className={styles.editorContainer}
					style={{ display: activeFile ? 'block' : 'none' }}
				/>
				{selectedDiag && activeFile && (
					<div
						className={`${styles.inlineDiagCard} ${
							selectedDiag.severity === 'error'
								? styles.inlineDiagError
								: styles.inlineDiagImprovement
						}`}
					>
						<div className={styles.inlineDiagHeader}>
							<span
								style={{
									color: selectedDiag.severity === 'error' ? '#f48771' : '#eab308'
								}}
							>
								{selectedDiag.severity === 'error' ? '● ' : '💡 '}
								{selectedDiag.title} (Ln {selectedDiag.line})
							</span>
							<button
								type="button"
								className={styles.inlineDiagClose}
								onClick={() => setSelectedDiag(null)}
							>
								✕
							</button>
						</div>
						<div className={styles.inlineDiagMsg}>{selectedDiag.message}</div>
						{selectedDiag.patch && (
							<button
								type="button"
								className={styles.applyFixBtn}
								onClick={() => handleApplyPatch(selectedDiag)}
							>
								Apply Fix
							</button>
						)}
					</div>
				)}
				{!activeFile && (
					<div className={styles.emptyState}>
						<div className={styles.emptyIcon}>📝</div>
						<div>No open files</div>
						<div style={{ fontSize: 12, marginTop: 6, color: '#4e4e4e' }}>
							Select a file from the explorer on the left or use Go to File
						</div>
					</div>
				)}
			</div>
		);
	}
);

Editor.displayName = 'Editor';
