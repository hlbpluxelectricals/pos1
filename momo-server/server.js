'use strict';
/*  HLB PLUX · MoMo payment server
 *  Sits between your tills and Hubtel "Direct Receive Money".
 *  - holds your Hubtel keys (the tills never see them)
 *  - asks Hubtel to send the approval prompt to the customer's phone
 *  - receives Hubtel's result and tells the till "paid" / "failed"
 *  No packages to install. Needs Node.js 18 or newer.  Settings come from the .env file next to this file.
 */
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');

// ---------- settings ----------
function loadEnv() {
  const f = process.env.ENV_FILE || path.join(__dirname, '.env');
  if (!fs.existsSync(f)) return;
  for (const line of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
loadEnv();
const E = process.env;
const CFG = {
  port: +E.PORT || 8787,
  mode: (E.MODE || 'test').toLowerCase(),                       // test = pretend customers, live = real Hubtel
  token: E.POS_TOKEN || '',
  publicUrl: (E.PUBLIC_URL || '').replace(/\/+$/, ''),
  apiId: E.HUBTEL_API_ID || '', apiKey: E.HUBTEL_API_KEY || '', account: E.HUBTEL_COLLECTION_ACCOUNT || '',
  payUrl: E.HUBTEL_PAY_URL || 'https://rmp.hubtel.com/merchantaccount/merchants/{ACCOUNT}/receive/mobilemoney',
  statusUrl: E.HUBTEL_STATUS_URL || 'https://api-txnstatus.hubtel.com/transactions/{ACCOUNT}/status',
  origin: E.ALLOWED_ORIGIN || '*',
  maxAmount: +E.MAX_AMOUNT || 5000,
  callbackIps: (E.CALLBACK_IPS === undefined ? '18.202.122.131' : E.CALLBACK_IPS).split(',').map(s => s.trim()).filter(Boolean),
  trustProxy: E.TRUST_PROXY === '1',
  dataFile: E.DATA_FILE || path.join(__dirname, 'data', 'payments.json'),
  waitSec: +E.WAIT_SEC || 180                                    // how long a request may stay "waiting"
};
if (!['test', 'live'].includes(CFG.mode)) fail('MODE must be test or live');
if (CFG.token.length < 16) fail('POS_TOKEN must be set to a long random password (at least 16 characters).');
if (CFG.mode === 'live') {
  if (!CFG.apiId || !CFG.apiKey || !CFG.account) fail('Live mode needs HUBTEL_API_ID, HUBTEL_API_KEY and HUBTEL_COLLECTION_ACCOUNT.');
  if (!/^https:\/\//.test(CFG.publicUrl) && !E.ALLOW_HTTP_CALLBACK) fail('Live mode needs PUBLIC_URL, the https:// address Hubtel can reach (for example https://pay.yourshop.com).');
}
function fail(m) { console.error('\nSETTINGS PROBLEM: ' + m + '\n'); process.exit(1); }

// ---------- storage (one small file) ----------
let DB = { pay: {}, idem: {} };
try { DB = Object.assign(DB, JSON.parse(fs.readFileSync(CFG.dataFile, 'utf8'))); } catch (e) {}
function save() {
  try {
    fs.mkdirSync(path.dirname(CFG.dataFile), { recursive: true });
    const t = CFG.dataFile + '.tmp'; fs.writeFileSync(t, JSON.stringify(DB)); fs.renameSync(t, CFG.dataFile);
  } catch (e) { console.error('Could not save payments file:', e.message); }
}
function purge() {                                               // keep 45 days
  const lim = Date.now() - 45 * 864e5;
  for (const k in DB.pay) if (DB.pay[k].created < lim) { delete DB.idem[DB.pay[k].idem]; delete DB.pay[k]; }
}
purge(); setInterval(() => { purge(); save(); }, 6 * 36e5).unref();

// ---------- helpers ----------
const CHANNELS = ['mtn-gh', 'vodafone-gh', 'tigo-gh'];
const log = (...a) => console.log(new Date().toISOString(), ...a);
const mask = p => String(p).replace(/^(\d{5})\d+(\d{2})$/, '$1•••••$2');
const eq = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const hubtelAuth = () => 'Basic ' + Buffer.from(CFG.apiId + ':' + CFG.apiKey).toString('base64');
const fill = u => u.replace('{ACCOUNT}', encodeURIComponent(CFG.account));
const clean = s => String(s || '').replace(/[^A-Za-z0-9 .,\-#:()\/]/g, '').trim().slice(0, 100) || 'Payment';
const newRef = () => 'HP' + Date.now().toString(36).toUpperCase() + crypto.randomBytes(4).toString('hex').toUpperCase();
const pub = r => ({ ref: r.ref, status: r.status, message: r.message, amount: r.amount, charges: r.charges ?? null, charged: r.charged ?? null, txn: r.txn || '', ext: r.ext || '', phone: mask(r.phone), channel: r.channel, mode: CFG.mode, created: r.created, updated: r.updated });
const MSG = {
  '2001': 'The customer did not approve, entered a wrong PIN, has too little money, or the prompt timed out.',
  '4000': 'Hubtel rejected the request details. Check the number and network.',
  '4070': 'Hubtel has no fee set for this amount. Ask your Hubtel contact to set up fees for your account.',
  '4101': 'Hubtel does not accept these keys for receiving money. Check the API ID, API key and Collection Account Number, and ask Hubtel to enable "Receive Money".',
  '4103': 'Hubtel says this account may not use this network. Contact your Hubtel contact.'
};
function setState(r, status, message, extra) {
  r.status = status; r.message = message; r.updated = Date.now(); Object.assign(r, extra || {}); save();
  log('payment', r.ref, status, mask(r.phone), r.amount);
}

// ---------- talking to Hubtel ----------
async function hubtel(url, opts, ms = 25000) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms);
  try {
    const res = await fetch(url, Object.assign({ signal: ac.signal, headers: {} }, opts));
    const text = await res.text(); let j = {}; try { j = JSON.parse(text); } catch (e) {}
    return { http: res.status, json: j };
  } finally { clearTimeout(t); }
}
async function requestPrompt(r, description) {
  const callback = CFG.publicUrl + '/hubtel/callback';
  let out;
  try {
    out = await hubtel(fill(CFG.payUrl), {
      method: 'POST',
      headers: { Authorization: hubtelAuth(), 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ CustomerMsisdn: r.phone, Channel: r.channel, Amount: r.amount, PrimaryCallbackUrl: callback, Description: description, ClientReference: r.ref })
    });
  } catch (e) {
    if (e.name === 'AbortError') return setState(r, 'pending', 'Hubtel is slow to answer. Waiting for the result…', { uncertain: true });
    return setState(r, 'failed', 'Could not reach Hubtel (' + (e.cause && e.cause.code || e.message) + ').');
  }
  const j = out.json, code = String(j.ResponseCode || ''), d = j.Data || {};
  if (out.http === 403) return setState(r, 'failed', 'Hubtel refused this server (403). The server\'s public IP address has not been allowed by Hubtel yet.');
  if (out.http === 401) return setState(r, 'failed', 'Hubtel did not accept the API ID / API key.');
  if (code === '0001') return setState(r, 'pending', 'Prompt sent. Waiting for the customer to approve.', { txn: d.TransactionId || '', charges: d.Charges, charged: d.AmountCharged });
  if (code === '0000') return setState(r, 'paid', 'Paid', { txn: d.TransactionId || '', ext: d.ExternalTransactionId || '', charges: d.Charges, charged: d.AmountCharged });
  return setState(r, 'failed', MSG[code] || j.Message || ('Hubtel refused the request (HTTP ' + out.http + ').'));
}
async function statusCheck(r) {
  try {
    const out = await hubtel(fill(CFG.statusUrl) + '?clientReference=' + encodeURIComponent(r.ref), { method: 'GET', headers: { Authorization: hubtelAuth(), Accept: 'application/json' } }, 15000);
    const d = (out.json && out.json.data) || {}, st = String(d.status || '').toLowerCase();
    return { ok: out.http === 200, status: st, d };
  } catch (e) { return { ok: false, status: '', d: {} }; }
}
async function refresh(r, force) {                                // asks Hubtel when the callback is late
  if (r.status !== 'pending') return;
  if (CFG.mode === 'test') {
    if (Date.now() >= r.simAt) {
      if (r.sim === 'approve') setState(r, 'paid', 'Paid (test)', { txn: 'TEST' + r.ref.slice(2, 10), ext: 'TESTMTN' + r.ref.slice(-6), charges: 0, charged: r.amount });
      else if (r.sim === 'decline') setState(r, 'failed', 'The customer declined the payment (test).');
    }
    return;
  }
  const age = Date.now() - r.created;
  if (!force && age < 60000) return;
  if (r.lastCheck && Date.now() - r.lastCheck < 15000) return;
  r.lastCheck = Date.now();
  const s = await statusCheck(r);
  if (!s.ok) return;
  if (s.status === 'paid') setState(r, 'paid', 'Paid', { txn: s.d.transactionId || r.txn, ext: s.d.externalTransactionId || '', charges: s.d.charges ?? r.charges });
  else if (s.status === 'refunded') setState(r, 'refunded', 'This payment was refunded.');
  else if (s.status === 'unpaid' && age > 6 * 60000) setState(r, 'failed', 'The customer did not approve in time.');
}

// ---------- web server ----------
const hits = [];
function limited() { const now = Date.now(); while (hits.length && hits[0] < now - 60000) hits.shift(); if (hits.length >= 40) return true; hits.push(now); return false; }
function send(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': CFG.origin, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}
function body(req) {
  return new Promise((ok, no) => { let b = ''; req.on('data', c => { b += c; if (b.length > 20000) { no(new Error('too big')); req.destroy(); } }); req.on('end', () => { try { ok(b ? JSON.parse(b) : {}); } catch (e) { no(new Error('bad json')); } }); req.on('error', no); });
}
const clientIp = req => (CFG.trustProxy && String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()) || String(req.socket.remoteAddress || '').replace(/^::ffff:/, '');
const authed = req => eq((req.headers.authorization || '').replace(/^Bearer\s+/i, ''), CFG.token);

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x'), p = url.pathname.replace(/\/+$/, '') || '/';
    if (req.method === 'OPTIONS') return send(res, 204, {});
    if (p === '/api/health') return send(res, 200, { ok: true, service: 'hlb-plux-momo', mode: CFG.mode });

    // Hubtel's result (no password; protected by IP check + confirmation with Hubtel)
    if (p === '/hubtel/callback' && req.method === 'POST') {
      const j = await body(req).catch(() => ({})), d = j.Data || {}, r = DB.pay[d.ClientReference];
      send(res, 200, { ok: true });
      if (!r || r.status === 'paid' || CFG.mode !== 'live') return;
      const ip = clientIp(req), ipOk = CFG.callbackIps.length && CFG.callbackIps.includes(ip);
      if (CFG.callbackIps.length && !ipOk) return log('callback ignored: unexpected sender', ip);
      const code = String(j.ResponseCode || '');
      if (code === '0000') {
        if (Math.abs((+d.Amount || 0) - r.amount) > 0.005) return log('callback ignored: amount mismatch', r.ref);
        const s = await statusCheck(r);                                  // never trust the callback alone
        if (s.ok && s.status === 'paid') return setState(r, 'paid', 'Paid', { txn: d.TransactionId || r.txn, ext: d.ExternalTransactionId || '', charges: d.Charges, charged: d.AmountCharged });
        if (!s.ok && ipOk) return setState(r, 'paid', 'Paid', { txn: d.TransactionId || r.txn, ext: d.ExternalTransactionId || '', charges: d.Charges, charged: d.AmountCharged });
        return log('callback not confirmed by Hubtel', r.ref);
      }
      if (code !== '0001') setState(r, 'failed', MSG[code] || 'The payment was not completed.');
      return;
    }

    if (!p.startsWith('/api/')) return send(res, 404, { error: 'not found' });
    if (!authed(req)) return send(res, 401, { error: 'Wrong or missing access token.' });
    if (p === '/api/ping') return send(res, 200, { ok: true, mode: CFG.mode });

    if (p === '/api/pay' && req.method === 'POST') {
      if (limited()) return send(res, 429, { error: 'Too many requests. Wait a moment.' });
      const b = await body(req);
      const amount = Math.round(+b.amount * 100) / 100, phone = String(b.phone || '').replace(/\D/g, ''), channel = String(b.channel || '');
      if (b.idem && DB.idem[b.idem] && DB.pay[DB.idem[b.idem]]) return send(res, 200, pub(DB.pay[DB.idem[b.idem]]));
      if (!(amount >= 0.01) || amount > CFG.maxAmount) return send(res, 400, { error: 'Amount must be between 0.01 and ' + CFG.maxAmount + '.' });
      if (!/^233\d{9}$/.test(phone)) return send(res, 400, { error: 'The phone number must look like 233245550101.' });
      if (!CHANNELS.includes(channel)) return send(res, 400, { error: 'Choose MTN, Telecel or AirtelTigo.' });
      for (const k in DB.pay) { const o = DB.pay[k]; if (o.phone === phone && o.status === 'pending' && Date.now() - o.created < CFG.waitSec * 1000) return send(res, 409, { error: 'A request to this number is still waiting for approval. Wait for it to finish.', ref: o.ref }); }
      const r = { ref: newRef(), idem: String(b.idem || ''), amount, phone, channel, status: 'pending', message: 'Sending the prompt…', created: Date.now(), updated: Date.now() };
      DB.pay[r.ref] = r; if (r.idem) DB.idem[r.idem] = r.ref; save();
      log('request', r.ref, mask(phone), amount, channel, CFG.mode);
      if (CFG.mode === 'test') {
        const last = phone.slice(-1);
        r.sim = last === '0' ? 'decline' : last === '9' ? 'silent' : 'approve';
        r.simAt = Date.now() + (r.sim === 'decline' ? 5000 : 6000);
        setState(r, 'pending', 'Prompt sent (test). Waiting for the customer to approve.');
      } else await requestPrompt(r, clean(b.description));
      return send(res, 200, pub(r));
    }
    const m = p.match(/^\/api\/pay\/([A-Za-z0-9]+)$/);
    if (m && req.method === 'GET') {
      const r = DB.pay[m[1]]; if (!r) return send(res, 404, { error: 'Unknown payment reference.' });
      await refresh(r, url.searchParams.get('verify') === '1');
      if (r.status === 'pending' && Date.now() - r.created > (CFG.waitSec + 30) * 1000 && !r.uncertain) { /* keep waiting; the till decides when to stop */ }
      return send(res, 200, pub(r));
    }
    send(res, 404, { error: 'not found' });
  } catch (e) { log('error', e.message); send(res, 500, { error: 'Server problem. See the server log.' }); }
});

server.listen(CFG.port, () => {
  log('HLB PLUX MoMo server running on port ' + CFG.port + ' · mode: ' + CFG.mode.toUpperCase() + (CFG.mode === 'test' ? ' (no real money, no Hubtel)' : ''));
});
module.exports = server;
