'use strict';
// HLB PLUX · printing from the Windows program: list printers, print a receipt silently to the chosen printer,
// or print the page that is on screen (reports). Settings (printer, silent or not) are sent by the screen on each job.
const { ipcMain, BrowserWindow } = require('electron');
const fs = require('fs');
const PDF = process.env.HLB_TEST_PRINT_PDF;           // developer tests only: write a PDF instead of printing

ipcMain.handle('hlb:printers', async e => {
  try { const l = await e.sender.getPrintersAsync(); return l.map(p => ({ name: p.name, label: p.displayName || p.name, def: !!p.isDefault })); }
  catch (err) { return { error: err.message }; }
});

function doPrint(wc, o) {
  return new Promise(res => {
    const opt = { silent: o.silent !== false, printBackground: true, copies: Math.min(5, Math.max(1, Math.floor(+o.copies) || 1)), margins: { marginType: 'none' } };
    if (o.printer) opt.deviceName = String(o.printer);
    if (PDF) { wc.printToPDF({ printBackground: true, preferCSSPageSize: true }).then(b => { fs.writeFileSync(PDF, b); res({ ok: true }); }).catch(err => res({ error: err.message })); return; }
    wc.print(opt, (ok, why) => res(ok ? { ok: true } : { error: why === 'cancelled' ? 'Printing was cancelled.' : (why && why !== 'Print job failed' ? why : 'The printer did not accept the job. Check that it is on and connected.') }));
  });
}

// A receipt: rendered in a hidden window so nothing appears on screen.
ipcMain.handle('hlb:printHtml', async (e, o) => {
  o = o || {};
  if (typeof o.html !== 'string' || !o.html || o.html.length > 3e6) return { error: 'Nothing to print.' };
  const w = new BrowserWindow({ show: false, webPreferences: { javascript: false } });
  try {
    await w.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(o.html));
    await new Promise(r => setTimeout(r, 300));
    return await doPrint(w.webContents, o);
  } catch (err) { return { error: err.message }; }
  finally { if (!w.isDestroyed()) w.destroy(); }
});

// The page on screen (reports use the page's own print layout).
ipcMain.handle('hlb:printPage', async (e, o) => { try { return await doPrint(e.sender, o || {}); } catch (err) { return { error: err.message }; } });
