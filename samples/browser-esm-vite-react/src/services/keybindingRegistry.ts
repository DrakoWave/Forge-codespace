import * as monaco from 'monaco-editor';

export type FocusContext = 'editor' | 'main-terminal' | 'quick-terminal' | 'overlay' | 'global';

export interface KeybindingDef {
	id: string;
	title: string;
	category: string;
	defaultChord: string;
	userChord?: string;
	context?: FocusContext;
	description?: string;
}

const STORAGE_KEYBINDINGS_KEY = 'forge_keybinding_overrides';

export const DEFAULT_KEYBINDINGS: KeybindingDef[] = [
	{
		id: 'workbench.action.terminal.quickTerminal',
		title: 'Quick Terminal',
		category: 'Terminal',
		defaultChord: 'Ctrl+Shift+Enter',
		description: 'Toggle the compact Quick Terminal command overlay'
	},
	{
		id: 'workbench.action.terminal.toggleTerminal',
		title: 'Toggle Terminal',
		category: 'Terminal',
		defaultChord: 'Ctrl+`',
		description: 'Open or close the bottom integrated terminal'
	},
	{
		id: 'workbench.action.terminal.toggleOnlineCompiler',
		title: 'Toggle Online Compiler Mode',
		category: 'Terminal',
		defaultChord: 'Ctrl+F8',
		description: 'Route terminal run commands through OnlineCompiler.io'
	},
	{
		id: 'workbench.action.files.save',
		title: 'Save File',
		category: 'File',
		defaultChord: 'Ctrl+S',
		description: 'Save changes to the current file'
	},
	{
		id: 'workbench.action.quickOpen',
		title: 'Go to File / Quick Open',
		category: 'Navigation',
		defaultChord: 'Ctrl+P',
		description: 'Quickly find and open any file in the workspace'
	},
	{
		id: 'workbench.action.showCommands',
		title: 'Command Palette',
		category: 'View',
		defaultChord: 'Ctrl+Shift+P',
		description: 'Show and run commands'
	},
	{
		id: 'workbench.action.tabs.switch',
		title: 'Switch Next Tab',
		category: 'Navigation',
		defaultChord: 'Ctrl+Tab',
		description: 'Cycle through open editor tabs'
	},
	{
		id: 'actions.find',
		title: 'Find in File',
		category: 'Editor',
		defaultChord: 'Ctrl+F',
		description: 'Find text inside the current editor'
	},
	{
		id: 'workbench.action.toggleSidebar',
		title: 'Toggle Explorer',
		category: 'View',
		defaultChord: 'Ctrl+B',
		description: 'Toggle the file explorer sidebar'
	},
	{
		id: 'workbench.action.toggleAI',
		title: 'Toggle AI Help',
		category: 'AI',
		defaultChord: 'Ctrl+L',
		description: 'Toggle the AI assistance panel'
	},
	{
		id: 'workbench.action.openKeybindings',
		title: 'Keyboard Shortcuts',
		category: 'Preferences',
		defaultChord: 'Ctrl+K Ctrl+S',
		description: 'View and rebind keyboard shortcuts'
	},
	{
		id: 'overlay.close',
		title: 'Close Active Overlay',
		category: 'Navigation',
		defaultChord: 'Escape',
		description: 'Close open dialogs, quick open, or quick terminal'
	}
];

export class KeybindingRegistry {
	private bindings: Map<string, KeybindingDef> = new Map();
	private actionHandlers: Map<string, (e?: KeyboardEvent) => void> = new Map();
	private currentContext: FocusContext = 'global';
	private listeners = new Set<() => void>();

	constructor() {
		this.initBindings();
	}

	private initBindings(): void {
		let overrides: Record<string, string> = {};
		try {
			const saved = localStorage.getItem(STORAGE_KEYBINDINGS_KEY);
			if (saved) overrides = JSON.parse(saved);
		} catch {}

		DEFAULT_KEYBINDINGS.forEach((def) => {
			this.bindings.set(def.id, {
				...def,
				userChord: overrides[def.id] || def.defaultChord
			});
		});
	}

	public getAllBindings(): KeybindingDef[] {
		return Array.from(this.bindings.values());
	}

	public getEffectiveChord(id: string): string {
		const b = this.bindings.get(id);
		return b?.userChord || b?.defaultChord || '';
	}

	public rebind(id: string, newChord: string): void {
		const item = this.bindings.get(id);
		if (!item) return;

		item.userChord = newChord;
		this.saveOverrides();
		this.notify();
	}

	public resetToDefault(id: string): void {
		const item = this.bindings.get(id);
		if (!item) return;

		item.userChord = item.defaultChord;
		this.saveOverrides();
		this.notify();
	}

	private saveOverrides(): void {
		const overrides: Record<string, string> = {};
		this.bindings.forEach((def, id) => {
			if (def.userChord && def.userChord !== def.defaultChord) {
				overrides[id] = def.userChord;
			}
		});
		localStorage.setItem(STORAGE_KEYBINDINGS_KEY, JSON.stringify(overrides));
	}

	public registerAction(id: string, handler: (e?: KeyboardEvent) => void): () => void {
		this.actionHandlers.set(id, handler);
		return () => this.actionHandlers.delete(id);
	}

	public triggerAction(id: string, e?: KeyboardEvent): boolean {
		const handler = this.actionHandlers.get(id);
		if (handler) {
			handler(e);
			return true;
		}
		return false;
	}

	public setFocusContext(ctx: FocusContext): void {
		this.currentContext = ctx;
	}

	public getFocusContext(): FocusContext {
		return this.currentContext;
	}

	public onKeybindingsChange(cb: () => void): () => void {
		this.listeners.add(cb);
		return () => this.listeners.delete(cb);
	}

	private notify(): void {
		this.listeners.forEach((cb) => cb());
	}

	/**
	 * Matches a KeyboardEvent against a chord string (e.g. "Ctrl+Shift+Enter", "Ctrl+`", "Escape")
	 */
	public matchesEvent(chord: string, e: KeyboardEvent): boolean {
		if (!chord) return false;

		const parts = chord.split('+').map((s) => s.trim().toLowerCase());
		const hasCtrl = parts.includes('ctrl');
		const hasShift = parts.includes('shift');
		const hasAlt = parts.includes('alt');
		const hasMeta = parts.includes('meta') || parts.includes('cmd');

		const eventCtrl = e.ctrlKey || e.metaKey;
		const eventShift = e.shiftKey;
		const eventAlt = e.altKey;

		if (hasCtrl !== eventCtrl) return false;
		if (hasShift !== eventShift) return false;
		if (hasAlt !== eventAlt) return false;

		// Key representation
		const keyPart = parts[parts.length - 1];
		const eventKey = e.key.toLowerCase();

		if (keyPart === 'enter') return eventKey === 'enter';
		if (keyPart === 'escape' || keyPart === 'esc') return eventKey === 'escape';
		if (keyPart === 'tab') return eventKey === 'tab';
		if (keyPart === '`') return eventKey === '`' || eventKey === '~';

		return eventKey === keyPart;
	}

	/**
	 * Central Keyboard Event Handler
	 */
	public handleKeyEvent(e: KeyboardEvent): boolean {
		// 1. Context check: if user is in main terminal, respect terminal programs
		if (this.currentContext === 'main-terminal') {
			// Don't intercept Esc in terminal so vim/nano can receive it
			if (e.key === 'Escape') {
				return false;
			}
			// Don't intercept normal typing (except function keys like F8)
			const isFunctionKey = /^f\d+$/i.test(e.key);
			if (!e.ctrlKey && !e.metaKey && !e.altKey && !isFunctionKey) {
				return false;
			}
		}

		// 2. Iterate registered keybindings to find match
		for (const [id, def] of this.bindings.entries()) {
			const chord = def.userChord || def.defaultChord;
			if (this.matchesEvent(chord, e)) {
				const handler = this.actionHandlers.get(id);
				if (handler) {
					e.preventDefault();
					e.stopPropagation();
					handler(e);
					return true;
				}
			}
		}

		return false;
	}
}

export const keybindingRegistry = new KeybindingRegistry();
