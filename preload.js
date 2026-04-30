const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  loginClaude: () => ipcRenderer.invoke('login-claude'),
  startLarkSetup: () => ipcRenderer.send('start-lark-setup'),
  onQrCodeReady: (callback) => ipcRenderer.on('qr-code-ready', callback),
  onSetupComplete: (callback) => ipcRenderer.on('setup-complete', callback)
});
