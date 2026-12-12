const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

const isDev = !app.isPackaged;
const ADMIN_SERVER_URL = process.env.ADMIN_SERVER_URL || 'http://localhost:8000';

let mainWindow = null;

function createWindow() {
	mainWindow = new BrowserWindow({
		width: 1400,
		height: 900,
		minWidth: 900,
		minHeight: 600,
		backgroundColor: '#1e1e1e',
		title: 'Forge',
		webPreferences: {
			preload: path.join(__dirname, 'preload.cjs'),
			contextIsolation: true,
			nodeIntegration: false
		}
	});

	if (isDev) {
		mainWindow.loadURL('http://localhost:5173');
	} else {
		mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
	}

	mainWindow.on('closed', () => {
		mainWindow = null;
	});
}

ipcMain.handle('admin:get-policy', async () => {
	try {
		const res = await fetch(`${ADMIN_SERVER_URL}/api/policy`);
		if (!res.ok) {
			throw new Error(`HTTP ${res.status}`);
		}
		return await res.json();
	} catch {
		// Default fallback policy when no remote admin server is reachable yet
		return {
			aiEnabled: true,
			guardrailMode: 'strict-tutor',
			examMode: false
		};
	}
});

app.whenReady().then(() => {
	createWindow();

	app.on('activate', () => {
		if (BrowserWindow.getAllWindows().length === 0) {
			createWindow();
		}
	});
});

app.on('window-all-closed', () => {
	if (process.platform !== 'darwin') {
		app.quit();
	}
});
