import { FileNode } from '../types/fileSystem';

export const INITIAL_FILES: Record<string, FileNode> = {
	'1': {
		id: '1',
		name: 'src',
		path: '/src',
		type: 'folder',
		parentId: null,
		isOpen: true
	},
	'2': {
		id: '2',
		name: 'App.tsx',
		path: '/src/App.tsx',
		type: 'file',
		parentId: '1',
		content: `import React, { useState } from 'react';

export const App = () => {
  const [count, setCount] = useState<number>(0);

  return (
    <div className="container">
      <h1>Hello Monaco + React!</h1>
      <p>Current count: {count}</p>
      <button onClick={() => setCount(count + 1)}>
        Increment
      </button>
    </div>
  );
};
`
	},
	'3': {
		id: '3',
		name: 'styles.css',
		path: '/src/styles.css',
		type: 'file',
		parentId: '1',
		content: `/* Modern Clean Styles */
.container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background: #1e1e1e;
  color: #ffffff;
}

button {
  background: #0e639c;
  color: #ffffff;
  border: none;
  padding: 8px 16px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: background 0.2s;
}

button:hover {
  background: #1177bb;
}
`
	},
	'4': {
		id: '4',
		name: 'index.html',
		path: '/index.html',
		type: 'file',
		parentId: null,
		content: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Monaco Virtual App</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/App.tsx"></script>
  </body>
</html>
`
	},
	'5': {
		id: '5',
		name: 'package.json',
		path: '/package.json',
		type: 'file',
		parentId: null,
		content: `{
  "name": "monaco-virtual-project",
  "version": "1.0.0",
  "description": "In-browser virtual file system with Monaco Editor",
  "dependencies": {
    "react": "^17.0.2",
    "react-dom": "^17.0.2"
  }
}
`
	},
	'6': {
		id: '6',
		name: 'README.md',
		path: '/README.md',
		type: 'file',
		parentId: null,
		content: `# Monaco Virtual Project

Welcome to your in-browser code editor!

## Features
- **Virtual File System**: Files live in browser memory.
- **Monaco Models**: Each file has its own \`monaco.editor.ITextModel\`.
- **Preserved History**: Undo/redo stacks and cursors persist across tab switches.
- **Multi-language**: TypeScript, HTML, CSS, JSON, and Markdown.
`
	}
};
