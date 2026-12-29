const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('cybercuberDesktop', {
  isDesktop: true,
  readJson: (slot) => ipcRenderer.sendSync('cybercuber:read-json', slot),
  writeJson: (slot, data) => ipcRenderer.send('cybercuber:write-json', { slot, data }),
  getDataDir: () => ipcRenderer.sendSync('cybercuber:data-dir')
});
