const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');

function getUserDir() {
  return app.getPath('userData');
}

function getSessionsDir() {
  return path.join(getUserDir(), 'sessions');
}

function safeFileName(id) {
  return String(id || 'session').replace(/[^a-zA-Z0-9_-]/g, '_') + '.json';
}

function atomicWriteJson(fp, data) {
  const dir = path.dirname(fp);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const tmp = fp + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, fp);
}

function readJsonFile(fp) {
  if (!fs.existsSync(fp)) return null;
  return JSON.parse(fs.readFileSync(fp, 'utf8'));
}

function loadSettingsFromDisk() {
  try {
    return readJsonFile(path.join(getUserDir(), 'settings.json'));
  } catch (_) {
    return null;
  }
}

function loadDataFromDisk() {
  try {
    const userDir = getUserDir();
    const indexPath = path.join(userDir, 'index.json');
    const legacyPath = path.join(userDir, 'data.json');
    const sessDir = getSessionsDir();

    // Migrate legacy monolithic data.json -> index.json + sessions/*.json
    if (!fs.existsSync(indexPath) && fs.existsSync(legacyPath)) {
      const legacy = readJsonFile(legacyPath);
      if (legacy && Array.isArray(legacy.sessions) && legacy.sessions.length > 0) {
        saveDataToDisk(legacy);
        try { fs.renameSync(legacyPath, legacyPath + '.bak'); } catch (_) {}
      }
    }

    const index = readJsonFile(indexPath);
    if (!index || !Array.isArray(index.sessions) || index.sessions.length === 0) {
      return null;
    }

    const sessions = index.sessions.map((meta) => {
      let solves = [];
      try {
        const sPath = path.join(sessDir, safeFileName(meta.id));
        const loaded = readJsonFile(sPath);
        if (Array.isArray(loaded)) solves = loaded;
        else if (loaded && Array.isArray(loaded.solves)) solves = loaded.solves;
      } catch (_) {}
      return {
        id: meta.id,
        name: meta.name,
        event: meta.event,
        goalMs: Number(meta.goalMs) || 0,
        createdAt: Number(meta.createdAt) || Math.floor(Date.now() / 1000),
        solves
      };
    });

    return {
      version: index.version || 2,
      activeSessionId: index.activeSessionId || sessions[0].id,
      sessions
    };
  } catch (_) {
    return null;
  }
}

function saveDataToDisk(data) {
  if (!data || !Array.isArray(data.sessions)) return;
  const userDir = getUserDir();
  const sessDir = getSessionsDir();
  if (!fs.existsSync(sessDir)) fs.mkdirSync(sessDir, { recursive: true });

  const keepFiles = new Set();
  const indexSessions = data.sessions.map((s) => {
    const fileName = safeFileName(s.id);
    keepFiles.add(fileName);
    atomicWriteJson(path.join(sessDir, fileName), {
      id: s.id,
      name: s.name,
      event: s.event,
      solves: Array.isArray(s.solves) ? s.solves : []
    });
    return {
      id: s.id,
      name: s.name,
      event: s.event,
      goalMs: Number(s.goalMs) || 0,
      createdAt: Number(s.createdAt) || Math.floor(Date.now() / 1000),
      file: fileName
    };
  });

  // Remove orphaned session files after deletions
  try {
    for (const existing of fs.readdirSync(sessDir)) {
      if (existing.endsWith('.json') && !keepFiles.has(existing)) {
        fs.unlinkSync(path.join(sessDir, existing));
      }
    }
  } catch (_) {}

  atomicWriteJson(path.join(userDir, 'index.json'), {
    version: 2,
    activeSessionId: data.activeSessionId || (indexSessions[0] && indexSessions[0].id),
    sessions: indexSessions
  });
}

ipcMain.on('cybercuber:read-json', (event, slot) => {
  event.returnValue = slot === 'settings' ? loadSettingsFromDisk() : loadDataFromDisk();
});

ipcMain.on('cybercuber:write-json', (event, payload) => {
  try {
    if (!payload || typeof payload !== 'object') return;
    if (payload.slot === 'settings') {
      atomicWriteJson(path.join(getUserDir(), 'settings.json'), payload.data);
    } else if (payload.slot === 'data') {
      saveDataToDisk(payload.data);
    }
  } catch (_) {}
});

ipcMain.on('cybercuber:data-dir', (event) => {
  event.returnValue = getUserDir();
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
