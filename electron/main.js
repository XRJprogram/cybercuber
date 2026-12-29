const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');

function getSlotPath(slot) {
  const safe = slot === 'settings' ? 'settings.json' : 'data.json';
  return path.join(app.getPath('userData'), safe);
}

ipcMain.on('cybercuber:read-json', (event, slot) => {
  try {
    const fp = getSlotPath(slot);
    if (!fs.existsSync(fp)) {
      event.returnValue = null;
      return;
    }
    const raw = fs.readFileSync(fp, 'utf8');
    event.returnValue = JSON.parse(raw);
  } catch (_) {
    event.returnValue = null;
  }
});

ipcMain.on('cybercuber:write-json', (event, payload) => {
  try {
    if (!payload || typeof payload !== 'object') return;
    const fp = getSlotPath(payload.slot);
    const dir = path.dirname(fp);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const tmp = fp + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(payload.data), 'utf8');
    fs.renameSync(tmp, fp);
  } catch (_) {}
});

ipcMain.on('cybercuber:data-dir', (event) => {
  event.returnValue = app.getPath('userData');
});

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 880,
    minHeight: 600,
    backgroundColor: '#fcfdfd',
    title: 'cybercuber',
    autoHideMenuBar: true,
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  win.setMenuBarVisibility(false);
  win.loadFile(path.join(__dirname, '..', 'index.html'));

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
