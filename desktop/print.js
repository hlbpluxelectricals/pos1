'use strict';
// HLB PLUX · printing from the Windows program: list printers, print a receipt silently to the chosen printer,
// or print the page that is on screen (reports). Settings (printer, silent or not) are sent by the screen on each job.
const { ipcMain, BrowserWindow } = require('electron');
const fs = require('fs'), os = require('os'), path = require('path');
const { execFile } = require('child_process');
const RAWTEST = process.env.HLB_TEST_PRINT_RAW;        // developer tests only: write the bytes to a file instead of printing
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

// ---- Text mode for thermal receipt printers: the bytes go straight to the printer (Windows "RAW" job), no driver drawing ----
const RAW_PS = `param([string]$PrinterName,[string]$DataPath)
$sig = @'
using System; using System.Runtime.InteropServices;
public class RawPrn {
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
  public class DOCINFOW { [MarshalAs(UnmanagedType.LPWStr)] public string pDocName; [MarshalAs(UnmanagedType.LPWStr)] public string pOutputFile; [MarshalAs(UnmanagedType.LPWStr)] public string pDataType; }
  [DllImport("winspool.drv", EntryPoint = "OpenPrinterW", SetLastError = true, CharSet = CharSet.Unicode)] public static extern bool OpenPrinter(string src, out IntPtr h, IntPtr pd);
  [DllImport("winspool.drv", SetLastError = true)] public static extern bool ClosePrinter(IntPtr h);
  [DllImport("winspool.drv", EntryPoint = "StartDocPrinterW", SetLastError = true, CharSet = CharSet.Unicode)] public static extern bool StartDocPrinter(IntPtr h, int level, [In, MarshalAs(UnmanagedType.LPStruct)] DOCINFOW di);
  [DllImport("winspool.drv", SetLastError = true)] public static extern bool EndDocPrinter(IntPtr h);
  [DllImport("winspool.drv", SetLastError = true)] public static extern bool StartPagePrinter(IntPtr h);
  [DllImport("winspool.drv", SetLastError = true)] public static extern bool EndPagePrinter(IntPtr h);
  [DllImport("winspool.drv", SetLastError = true)] public static extern bool WritePrinter(IntPtr h, IntPtr p, int n, out int written);
  public static int Send(string printer, byte[] data) {
    IntPtr h; if (!OpenPrinter(printer, out h, IntPtr.Zero)) return 1;
    DOCINFOW di = new DOCINFOW(); di.pDocName = "HLB PLUX receipt"; di.pDataType = "RAW"; int rc = 2;
    if (StartDocPrinter(h, 1, di)) { if (StartPagePrinter(h)) { IntPtr p = Marshal.AllocCoTaskMem(data.Length); Marshal.Copy(data, 0, p, data.Length); int w; rc = WritePrinter(h, p, data.Length, out w) ? 0 : 3; Marshal.FreeCoTaskMem(p); EndPagePrinter(h); } EndDocPrinter(h); }
    ClosePrinter(h); return rc; }
}
'@
Add-Type -TypeDefinition $sig
$b = [System.IO.File]::ReadAllBytes($DataPath)
exit ([RawPrn]::Send($PrinterName, $b))
`;
async function sendRaw(e, o, buf) {
  if (!buf.length || buf.length > 3000000) return { error: 'Nothing to print, or too much to print.' };
  if (RAWTEST) { fs.writeFileSync(RAWTEST, buf); return { ok: true }; }
  if (process.platform !== 'win32') return { error: 'Text-mode printing works in the Windows program only.' };
  const list = await e.sender.getPrintersAsync();
  let name = String(o.printer || '');
  if (!name) { const d = list.find(p => p.isDefault) || list[0]; if (!d) return { error: 'No printer is installed on this computer.' }; name = d.name; }
  if (!list.some(p => p.name === name)) return { error: 'That printer is not installed on this computer.' };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hlbraw-')), bin = path.join(dir, 'job.bin'), ps = path.join(dir, 'raw.ps1');
  fs.writeFileSync(bin, buf); fs.writeFileSync(ps, RAW_PS);
  const copies = Math.min(5, Math.max(1, Math.floor(+o.copies) || 1));
  try {
    for (let i = 0; i < copies; i++) {
      await new Promise((res, rej) => execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', ps, '-PrinterName', name, '-DataPath', bin], { timeout: 20000, windowsHide: true }, (err, so, se) => {
        if (!err) return res();
        const code = err.code, msg = code === 1 ? 'Windows could not open this printer.' : code === 2 ? 'The printer did not accept the job.' : code === 3 ? 'Sending to the printer failed.' : String(se || so || err.message).slice(0, 200);
        rej(new Error(msg));
      }));
    }
  } finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (x) {} }
  return { ok: true };
}
ipcMain.handle('hlb:printRaw', async (e, o) => {
  o = o || {};
  try {
    if (typeof o.data !== 'string' || !o.data) return { error: 'Nothing to print.' };
    return await sendRaw(e, o, Buffer.from(o.data, 'base64'));
  } catch (err) { return { error: err.message }; }
});

// ---- Same as the screen: the receipt the web version prints is drawn in a hidden window, turned into a black-and-white picture and sent to the thermal printer ----
const wait = ms => new Promise(r => setTimeout(r, ms));
ipcMain.handle('hlb:printImage', async (e, o) => {
  o = o || {};
  if (typeof o.html !== 'string' || !o.html || o.html.length > 3e6) return { error: 'Nothing to print.' };
  const dots = o.width === '58' ? 384 : 576;
  const w = new BrowserWindow({ show: false, useContentSize: true, width: dots, height: 900, backgroundColor: '#ffffff', webPreferences: { backgroundThrottling: false } });
  try {
    await w.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(o.html));
    await wait(350);
    const wc = w.webContents;
    const rcW = await wc.executeJavaScript("(function(){var r=document.querySelector('.rc')||document.body;return r.getBoundingClientRect().width})()");
    if (!(rcW > 50)) return { error: 'The receipt could not be drawn.' };
    wc.setZoomFactor(dots / rcW);
    await wait(250);
    const hCss = await wc.executeJavaScript('Math.ceil(document.documentElement.scrollHeight)');
    const hPx = Math.min(6000, Math.ceil(hCss * (dots / rcW)) + 4);
    w.setContentSize(dots, hPx);
    await wait(350);
    let img = await wc.capturePage();
    let sz = img.getSize();
    if (!sz.width || !sz.height) return { error: 'The receipt could not be drawn.' };
    if (sz.width !== dots) { img = img.resize({ width: dots, quality: 'best' }); sz = img.getSize(); }
    const bmp = img.toBitmap(), W = sz.width, H = sz.height, wb = W >> 3, rows = [];
    let dark = 0;
    for (let y = 0; y < H; y++) {
      const row = Buffer.alloc(wb);
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4, lum = 0.114 * bmp[i] + 0.587 * bmp[i + 1] + 0.299 * bmp[i + 2];
        if (lum < 165) { row[x >> 3] |= 0x80 >> (x & 7); dark++; }
      }
      rows.push(row);
    }
    if (!dark) return { error: 'The receipt came out blank.' };
    // trim empty rows at the bottom
    let last = rows.length; while (last > 1 && !rows[last - 1].some(b => b)) last--;
    const parts = [Buffer.from([0x1B, 0x40])];
    for (let y0 = 0; y0 < last; y0 += 128) {
      const n = Math.min(128, last - y0);
      parts.push(Buffer.from([0x1D, 0x76, 0x30, 0x00, wb & 255, wb >> 8, n & 255, n >> 8]), ...rows.slice(y0, y0 + n));
    }
    parts.push(Buffer.from([0x1B, 0x64, 4])); if (o.cut !== false) parts.push(Buffer.from([0x1D, 0x56, 0x42, 0x00]));
    if (process.env.HLB_TEST_PRINT_PNG) fs.writeFileSync(process.env.HLB_TEST_PRINT_PNG, img.toPNG());
    return await sendRaw(e, o, Buffer.concat(parts));
  } catch (err) { return { error: err.message }; }
  finally { if (!w.isDestroyed()) w.destroy(); }
});
