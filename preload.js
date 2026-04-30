const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  loginAI: (provider) => ipcRenderer.invoke('login-ai', provider),
  setupTelegram: (token) => ipcRenderer.invoke('setup-telegram', token),
  startLarkSetup: () => ipcRenderer.send('start-lark-setup'),
  onQrCodeReady: (callback) => ipcRenderer.on('qr-code-ready', callback),
  onSetupComplete: (callback) => ipcRenderer.on('setup-complete', callback)
});
