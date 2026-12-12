const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('forgeDesktop', {
	isDesktop: true,
	getAdminPolicy: () => ipcRenderer.invoke('admin:get-policy')
});
