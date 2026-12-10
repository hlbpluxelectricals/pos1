'use strict';
// Windows-program side of the direct Hubtel payment prompt.
// The API key is stored encrypted by Windows (safeStorage) and is never sent back to the screen.
const { ipcMain, safeStorage, app, net } = require('electron');
const fs = require('fs'), path = require('path');
const { createHubtel } = require('./hubtel-core');

const TEST = process.env.HLB_TEST_HUBTEL === '1';                     // developer tests only
const HOSTS = ['rmp.hubtel.com', 'api-txnstatus.hubtel.com', 'api.ipify.org'];
const file = () => path.join(app.getPath('userData'), 'hubtel.json');
const read = () => { try { return JSON.parse(fs.readFileSync(file(), 'utf8')); } catch (e) { return {}; } };
const canEncrypt = () => { try { return safeStorage.isEncryptionAvailable(); } catch (e) { return false; } };
const creds = () => {
  const s = read(); if (!s.id || !s.key) return null;
  try { return { id: s.id, account: s.account, callback: s.callback, key: safeStorage.decryptString(Buffer.from(s.key, 'base64')) }; } catch (e) { return null; }
};
async function fetchJson(url, opt, ms) {
  const u = new URL(url);
  if (!TEST && (u.protocol !== 'https:' || !HOSTS.includes(u.hostname))) throw new Error('This address is not allowed');
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms || 20000);
  try {
    const r = await net.fetch(url, Object.assign({ signal: ac.signal }, opt));
    const text = await r.text(); let j = {}; try { j = JSON.parse(text); } catch (e) {}
    return { http: r.status, json: j, text: text.slice(0, 300) };
  } finally { clearTimeout(t); }
}
const hubtel = createHubtel({
  fetchJson, creds, allowHttp: TEST,
  payUrl: TEST ? process.env.HLB_HUBTEL_PAY_URL : 'https://rmp.hubtel.com/merchantaccount/merchants/{ACCOUNT}/receive/mobilemoney',
  statusUrl: TEST ? process.env.HLB_HUBTEL_STATUS_URL : 'https://api-txnstatus.hubtel.com/transactions/{ACCOUNT}/status'
});
const wrap = fn => async (e, ...a) => { try { return await fn(...a); } catch (err) { return { error: err.message }; } };

if (TEST && process.platform === 'linux') { try { safeStorage.setUsePlainTextEncryption(true); } catch (e) {} }

ipcMain.handle('hlb:hubtel:info', wrap(async () => { const s = read(); return { available: canEncrypt(), id: s.id || '', account: s.account || '', callback: s.callback || '', hasKey: !!s.key }; }));
ipcMain.handle('hlb:hubtel:save', wrap(async c => {
  if (!canEncrypt()) throw new Error('This computer cannot store the key safely (Windows encryption is not available).');
  const s = read(), n = { id: String(c.id || '').trim(), account: String(c.account || '').trim(), callback: String(c.callback || '').trim(), key: s.key };
  if (c.key) n.key = safeStorage.encryptString(String(c.key).trim()).toString('base64');
  if (!n.id || !n.key) throw new Error('Enter the API ID and the API key.');
  if (!/^\d{3,20}$/.test(n.account)) throw new Error('The Collection Account Number should be digits only.');
  if (!/^https:\/\/[^\s]+$/.test(n.callback) && !TEST) throw new Error('The callback address must start with https://');
  fs.mkdirSync(path.dirname(file()), { recursive: true }); fs.writeFileSync(file(), JSON.stringify(n)); return { ok: true };
}));
ipcMain.handle('hlb:hubtel:clear', wrap(async () => { try { fs.unlinkSync(file()); } catch (e) {} return { ok: true }; }));
ipcMain.handle('hlb:hubtel:ip', wrap(async () => { const r = await fetchJson('https://api.ipify.org?format=json', { method: 'GET' }, 10000); if (!r.json.ip) throw new Error('Could not find the IP address. Check the internet connection.'); return { ip: r.json.ip }; }));
ipcMain.handle('hlb:hubtel:test', wrap(() => hubtel.check()));
ipcMain.handle('hlb:hubtel:pay', wrap(b => hubtel.pay(b || {})));
ipcMain.handle('hlb:hubtel:status', wrap(b => hubtel.status((b || {}).ref, (b || {}).amount, (b || {}).started)));
