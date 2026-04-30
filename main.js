const { app, BrowserWindow, ipcMain, session } = require('electron');
const path = require('path');
const { spawn, execSync } = require('child_process');
const fs = require('fs');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 800,
    height: 750,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true
    }
  });
  mainWindow.loadFile('index.html');
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// Handle AI Login
ipcMain.handle('login-ai', async (event, provider) => {
  return new Promise((resolve, reject) => {
    let authWindow = new BrowserWindow({
      width: 600, height: 800,
      title: `Login to ${provider === 'claude' ? 'Claude' : 'ChatGPT'}`,
      webPreferences: { nodeIntegration: false, contextIsolation: true }
    });

    session.defaultSession.clearStorageData();

    const targetUrl = provider === 'claude' ? 'https://claude.ai/login' : 'https://chatgpt.com';
    const cookieDomain = provider === 'claude' ? 'claude.ai' : 'chatgpt.com';
    const cookieName = provider === 'claude' ? 'sessionKey' : '__Secure-next-auth.session-token';

    authWindow.loadURL(targetUrl);

    const checkCookies = () => {
      session.defaultSession.cookies.get({ domain: cookieDomain })
        .then((cookies) => {
          const tokenCookie = cookies.find(c => c.name === cookieName);
          if (tokenCookie) {
            // Write token and update openclaw.json
            const openclawDir = path.join(app.getPath('home'), '.openclaw');
            const tokenPath = path.join(openclawDir, `${provider}_session.json`);
            fs.mkdirSync(openclawDir, { recursive: true });
            fs.writeFileSync(tokenPath, JSON.stringify({ token: tokenCookie.value }));
            
            // Update openclaw.json model
            const configPath = path.join(openclawDir, 'openclaw.json');
            if (fs.existsSync(configPath)) {
              try {
                let config = JSON.parse(fs.readFileSync(configPath));
                if (!config.agents) config.agents = {};
                if (!config.agents.defaults) config.agents.defaults = {};
                if (!config.agents.defaults.model) config.agents.defaults.model = {};
                config.agents.defaults.model.primary = provider === 'claude' ? 'anthropic/claude-web' : 'openai/chatgpt-web';
                fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
              } catch (e) { console.error("Error updating config:", e); }
            }

            authWindow.close();
            resolve(tokenCookie.value);
          }
        }).catch(console.error);
    };

    authWindow.webContents.on('did-navigate-in-page', checkCookies);
    authWindow.webContents.on('did-finish-load', checkCookies);
  });
});

// Handle Telegram Setup
ipcMain.handle('setup-telegram', async (event, token) => {
  return new Promise((resolve, reject) => {
    try {
      const openclawDir = path.join(app.getPath('home'), '.openclaw');
      const configPath = path.join(openclawDir, 'openclaw.json');
      fs.mkdirSync(openclawDir, { recursive: true });
      
      if (fs.existsSync(configPath)) {
        let config = JSON.parse(fs.readFileSync(configPath));
        if (!config.channels) config.channels = {};
        config.channels.telegram = { enabled: true, connectionMode: 'polling', token: token };
        fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
      }
      resolve(true);
    } catch (e) {
      reject(e);
    }
  });
});

// Handle LarkSuite Setup (QR Code)
ipcMain.on('start-lark-setup', (event) => {
  const openclaw = spawn('openclaw', ['channels', 'login', '--channel', 'feishu']);
  openclaw.stdout.on('data', (data) => {
    const text = data.toString();
    const urlMatch = text.match(/https:\/\/[^\s]+/);
    if (urlMatch) event.reply('qr-code-ready', urlMatch[0]);
  });
  openclaw.on('close', (code) => event.reply('setup-complete', code));
});
