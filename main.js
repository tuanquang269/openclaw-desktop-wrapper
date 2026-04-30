const { app, BrowserWindow, ipcMain, session } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 800,
    height: 700,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  mainWindow.loadFile('index.html');
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});

// Handle Claude Login via WebKit window
ipcMain.handle('login-claude', async () => {
  return new Promise((resolve, reject) => {
    let authWindow = new BrowserWindow({
      width: 600,
      height: 800,
      title: 'Login to Claude',
      webPreferences: { nodeIntegration: false, contextIsolation: true }
    });

    // Clear session to ensure fresh login
    session.defaultSession.clearStorageData();

    authWindow.loadURL('https://claude.ai/login');

    const checkCookies = () => {
      session.defaultSession.cookies.get({ url: 'https://claude.ai' })
        .then((cookies) => {
          const sessionKey = cookies.find(c => c.name === 'sessionKey');
          if (sessionKey) {
            // Save token locally
            const tokenPath = path.join(app.getPath('home'), '.openclaw', 'claude_session.json');
            fs.mkdirSync(path.dirname(tokenPath), { recursive: true });
            fs.writeFileSync(tokenPath, JSON.stringify({ token: sessionKey.value }));
            
            authWindow.close();
            resolve(sessionKey.value);
          }
        }).catch(error => console.log(error));
    };

    authWindow.webContents.on('did-navigate-in-page', checkCookies);
    authWindow.webContents.on('did-finish-load', checkCookies);

    authWindow.on('closed', () => {
      authWindow = null;
    });
  });
});

// Handle LarkSuite Setup (QR Code)
ipcMain.on('start-lark-setup', (event) => {
  // Spawn OpenClaw CLI
  const openclaw = spawn('openclaw', ['channels', 'login', '--channel', 'feishu']);
  
  openclaw.stdout.on('data', (data) => {
    const text = data.toString();
    console.log(`stdout: ${text}`);
    
    // Look for a URL which is usually the QR code payload
    // Larksuite QR link usually looks like https://applink.larksuite.com/... or similar
    // Let's capture any http/https URL outputted by OpenClaw
    const urlMatch = text.match(/https:\/\/[^\s]+/);
    if (urlMatch) {
      event.reply('qr-code-ready', urlMatch[0]);
    }
  });

  openclaw.stderr.on('data', (data) => {
    console.error(`stderr: ${data}`);
  });

  openclaw.on('close', (code) => {
    console.log(`child process exited with code ${code}`);
    event.reply('setup-complete', code);
  });
});
