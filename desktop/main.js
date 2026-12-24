// HLB PLUX POS - desktop shell. The system itself is the same index.html as the website; this file only
//  - opens it in its own window with no internet needed,
//  - keeps its data on this computer,
//  - writes an automatic backup file into Documents/HLB PLUX Backups.
const { app, BrowserWindow, protocol, ipcMain, shell, Menu, session } = require('electron');
const path = require('path'), fs = require('fs');

const APP_DIR = path.join(__dirname, 'app');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.txt': 'text/plain' };
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);

if (!app.requestSingleInstanceLock()) { app.quit(); }
let win = null, flushed = false;

const backupDir = () => path.join(app.getPath('documents'), 'HLB PLUX Backups');
const listBackups = () => { try { return fs.readdirSync(backupDir()).filter(f => /^HLB-PLUX-backup-.*\.json$/.test(f)).sort(); } catch (e) { return []; } };
const info = () => {
  const fl = listBackups(); let last = null;
  if (fl.length) { try { last = fs.statSync(path.join(backupDir(), fl[fl.length - 1])).mtimeMs; } catch (e) {} }
  return { dir: backupDir(), last, count: fl.length };
};

// Sending SMS: the page asks this program to call the SMS provider (no browser restrictions apply here).
// Only the two supported providers may be called.
const SMS_HOSTS = ['sms.arkesel.com', 'api.mnotify.com', 'sms.nalosolutions.com', 'sms.hubtel.com'];
ipcMain.handle('hlb:http', async (e, rq) => {
  const u = new URL(String(rq && rq.url));
  if (u.protocol !== 'https:' || !SMS_HOSTS.includes(u.hostname)) throw new Error('This address is not allowed');
  const method = rq.method === 'GET' ? 'GET' : 'POST';
  const { net } = require('electron');
  const r = await net.fetch(u.toString(), { method, headers: rq.headers || {}, body: method === 'POST' ? String(rq.body || '') : undefined });
  return { ok: r.ok, status: r.status, text: (await r.text()).slice(0, 20000) };
});
require('./hubtel');
require('./print');       // silent receipt printing + printer list   // direct Hubtel MoMo prompt (keys kept encrypted on this computer)
ipcMain.handle('hlb:info', () => info());
ipcMain.handle('hlb:open', () => { fs.mkdirSync(backupDir(), { recursive: true }); return shell.openPath(backupDir()); });
ipcMain.handle('hlb:backup', (e, json) => {
  if (typeof json !== 'string' || json.length < 20 || json.length > 900 * 1024 * 1024) throw new Error('bad backup');
  fs.mkdirSync(backupDir(), { recursive: true });
  const d = new Date(), p2 = n => String(n).padStart(2, '0');
  const name = `HLB-PLUX-backup-${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}.json`;  // one file per day, refreshed all day
  const f = path.join(backupDir(), name), tmp = f + '.tmp';
  fs.writeFileSync(tmp, json); fs.renameSync(tmp, f);
  for (const old of listBackups().slice(0, -30)) { try { fs.unlinkSync(path.join(backupDir(), old)); } catch (e) {} }  // keep the newest 30 days
  return info();
});

function createWindow() {
  win = new BrowserWindow({
    width: 1366, height: 860, minWidth: 1000, minHeight: 640, backgroundColor: '#0B1F3A', title: 'HLB PLUX POS',
    icon: path.join(__dirname, 'build', 'icon.png'), autoHideMenuBar: true, show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false }
  });
  win.once('ready-to-show', () => win.show());
  win.loadURL('app://hlb/index.html');
  win.webContents.on('context-menu', e => e.preventDefault());   // no right-click menu in the program
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/i.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://')) { e.preventDefault(); if (/^https?:/i.test(url)) shell.openExternal(url); } });
  win.on('close', e => {
    if (flushed || !win) return;
    e.preventDefault();                                   // let the page save and back up first
    let done = false;
    const finish = () => { if (done) return; done = true; flushed = true; if (win) win.close(); };
    ipcMain.once('hlb:flushed', finish); setTimeout(finish, 5000);
    try { win.webContents.send('hlb:flush'); } catch (err) { finish(); }
  });
  win.on('closed', () => { win = null; });
}

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(() => {
  protocol.handle('app', async req => {
    let p = decodeURIComponent(new URL(req.url).pathname); if (p === '/' || p === '') p = '/index.html';
    const f = path.normalize(path.join(APP_DIR, p));
    if (!f.startsWith(APP_DIR)) return new Response('Forbidden', { status: 403 });
    try { return new Response(await fs.promises.readFile(f), { headers: { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' } }); }
    catch (e) { return new Response('Not found', { status: 404 }); }
  });
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(['media', 'clipboard-read', 'clipboard-sanitized-write'].includes(perm)));
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Edit', submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
    { label: 'View', submenu: [{ role: 'reload' }, { role: 'togglefullscreen' }, { type: 'separator' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }] },
    { label: 'Window', submenu: [{ role: 'minimize' }, { role: 'close' }] }
  ]));
  createWindow();

  if (process.env.HLB_SELFTEST) {            // used by the build check only
    win.webContents.once('did-finish-load', () => setTimeout(async () => {
      const js = `(async()=>{const r={title:document.title,desk:!!window.hlbDesktop,xlsx:typeof XLSX,font:document.fonts.check('600 14px Inter'),idb:typeof idbOK!=='undefined'&&idbOK};
        document.body.classList.remove('locked');me=0;drawNav();go('settings');await new Promise(r=>setTimeout(r,400));
        r.card=/Desktop app/.test(document.body.innerText);await deskBackup(true);r.after=await hlbDesktop.info();return JSON.stringify(r)})()`;
      try { console.log('SELFTEST ' + await win.webContents.executeJavaScript(js)); } catch (e) { console.log('SELFTEST ERROR ' + e); }
      flushed = true; app.quit();
    }, 2500));
  }
});
app.on('window-all-closed', () => app.quit());
