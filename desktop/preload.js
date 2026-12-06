const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('hlbDesktop', {
  info: () => ipcRenderer.invoke('hlb:info'),
  backup: json => ipcRenderer.invoke('hlb:backup', json),
  openFolder: () => ipcRenderer.invoke('hlb:open'),
  http: rq => ipcRenderer.invoke('hlb:http', rq),
  // the program asks the page to save and back up one last time before it closes
  onFlush: cb => ipcRenderer.on('hlb:flush', async () => { try { await cb(); } catch (e) {} ipcRenderer.send('hlb:flushed'); })
});
