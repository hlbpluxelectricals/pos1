const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('hlbDesktop', {
  info: () => ipcRenderer.invoke('hlb:info'),
  backup: json => ipcRenderer.invoke('hlb:backup', json),
  openFolder: () => ipcRenderer.invoke('hlb:open'),
  http: rq => ipcRenderer.invoke('hlb:http', rq),
  printers: () => ipcRenderer.invoke('hlb:printers'),
  printHtml: o => ipcRenderer.invoke('hlb:printHtml', o),
  printPage: o => ipcRenderer.invoke('hlb:printPage', o),
  printRaw: o => ipcRenderer.invoke('hlb:printRaw', o),
  printImage: o => ipcRenderer.invoke('hlb:printImage', o),
  hubtel: {
    info: () => ipcRenderer.invoke('hlb:hubtel:info'),
    save: c => ipcRenderer.invoke('hlb:hubtel:save', c),
    clear: () => ipcRenderer.invoke('hlb:hubtel:clear'),
    ip: () => ipcRenderer.invoke('hlb:hubtel:ip'),
    test: () => ipcRenderer.invoke('hlb:hubtel:test'),
    pay: b => ipcRenderer.invoke('hlb:hubtel:pay', b),
    status: b => ipcRenderer.invoke('hlb:hubtel:status', b)
  },
  // the program asks the page to save and back up one last time before it closes
  onFlush: cb => ipcRenderer.on('hlb:flush', async () => { try { await cb(); } catch (e) {} ipcRenderer.send('hlb:flushed'); })
});
