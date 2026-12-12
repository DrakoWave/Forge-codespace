import * as monaco from 'monaco-editor';

export function detectLanguageFromPath(path: string): string {
	const ext = path.split('.').pop()?.toLowerCase();
	switch (ext) {
		case 'ts':
		case 'tsx':
			return 'typescript';
		case 'js':
		case 'jsx':
		case 'mjs':
		case 'cjs':
			return 'javascript';
		case 'json':
			return 'json';
		case 'html':
		case 'htm':
			return 'html';
		case 'css':
			return 'css';
		case 'scss':
			return 'scss';
		case 'less':
			return 'less';
		case 'md':
		case 'markdown':
			return 'markdown';
		case 'py':
		case 'python':
			return 'python';
		case 'sql':
			return 'sql';
		case 'yaml':
		case 'yml':
			return 'yaml';
		case 'xml':
		case 'svg':
			return 'xml';
		case 'rs':
			return 'rust';
		case 'go':
			return 'go';
		case 'cpp':
		case 'cc':
		case 'cxx':
		case 'c':
		case 'h':
		case 'hpp':
			return 'cpp';
		case 'java':
			return 'java';
		case 'sh':
		case 'bash':
		case 'zsh':
			return 'shell';
		case 'dockerfile':
			return 'dockerfile';
		case 'php':
			return 'php';
		case 'rb':
			return 'ruby';
		case 'cs':
			return 'csharp';
		case 'graphql':
		case 'gql':
			return 'graphql';
		case 'ini':
			return 'ini';
		case 'bat':
		case 'cmd':
			return 'bat';
		default:
			return 'plaintext';
	}
}

export function getModelUri(path: string): monaco.Uri {
	const normalizedPath = path.startsWith('/') ? path : `/${path}`;
	return monaco.Uri.file(normalizedPath);
}

export function getOrCreateModel(path: string, content: string = ''): monaco.editor.ITextModel {
	const uri = getModelUri(path);
	let model = monaco.editor.getModel(uri);
	const language = detectLanguageFromPath(path);

	if (!model) {
		model = monaco.editor.createModel(content, language, uri);
	} else {
		// Ensure model language is up to date with the file extension
		if (model.getLanguageId() !== language) {
			monaco.editor.setModelLanguage(model, language);
		}
	}

	return model;
}

export function disposeModel(path: string): void {
	const uri = getModelUri(path);
	const model = monaco.editor.getModel(uri);
	if (model) {
		model.dispose();
	}
}

export function renameModel(oldPath: string, newPath: string, fallbackContent: string = ''): monaco.editor.ITextModel {
	const oldUri = getModelUri(oldPath);
	const oldModel = monaco.editor.getModel(oldUri);
	const content = oldModel ? oldModel.getValue() : fallbackContent;

	if (oldModel) {
		oldModel.dispose();
	}

	return getOrCreateModel(newPath, content);
}
