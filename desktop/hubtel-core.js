'use strict';
// HLB PLUX · Hubtel "Direct Receive Money" client (runs inside the Windows program, no server).
// Pure logic: the network call and the stored keys are passed in, so it can be tested without Electron.
const crypto = require('crypto');
const CHANNELS = ['mtn-gh', 'vodafone-gh', 'tigo-gh'];
const MSG = {
  '2001': 'The customer did not approve, entered a wrong PIN, has too little money, or the prompt timed out.',
  '4000': 'Hubtel rejected the request details. Check the number and network.',
  '4070': 'Hubtel has no fee set for this amount. Ask your Hubtel contact to set up fees for your account.',
  '4101': 'Hubtel does not accept these keys for receiving money. Check the API ID, API key and Collection Account Number, and ask Hubtel to enable "Receive Money".',
  '4103': 'Hubtel says this account may not use this network. Contact your Hubtel contact.'
};
const mask = p => String(p).replace(/^(\d{5})\d+(\d{2})$/, '$1•••••$2');
const clean = s => String(s || '').replace(/[^A-Za-z0-9 .,\-#:()\/]/g, '').trim().slice(0, 100) || 'Payment';
const newRef = () => 'HP' + Date.now().toString(36).toUpperCase() + crypto.randomBytes(4).toString('hex').toUpperCase();

function createHubtel(o) {
  // o.fetchJson(url, {method, headers, body}, ms) -> {http, json}   o.creds() -> {id,key,account,callback}|null   o.payUrl / o.statusUrl with {ACCOUNT}
  const seen = new Map();                      // idem -> result (stops a double prompt on retry)
  const pending = new Map();                   // phone -> started time
  const auth = c => 'Basic ' + Buffer.from(c.id + ':' + c.key).toString('base64');
  const fill = (u, c) => u.replace('{ACCOUNT}', encodeURIComponent(c.account));
  const need = () => { const c = o.creds(); if (!c || !c.id || !c.key || !c.account) throw new Error('Hubtel details are not saved on this computer yet. Fill in the boxes and press Save (or Test connection).'); return c; };
  const net = e => e && e.name === 'AbortError' ? 'slow' : 'Could not reach Hubtel (' + (e && e.cause && e.cause.code || e && e.message || 'network') + '). Check the internet connection.';

  async function pay(b) {
    const c = need(), amount = Math.round(+b.amount * 100) / 100, phone = String(b.phone || '').replace(/\D/g, ''), channel = String(b.channel || '');
    if (b.idem && seen.has(b.idem)) return seen.get(b.idem);
    if (!(amount >= 0.01) || amount > (o.maxAmount || 5000)) throw new Error('Amount must be between 0.01 and ' + (o.maxAmount || 5000) + '.');
    if (!/^233\d{9}$/.test(phone)) throw new Error('The phone number must look like 233245550101.');
    if (!CHANNELS.includes(channel)) throw new Error('Choose MTN, Telecel or AirtelTigo.');
    if (!/^https:\/\/[^\s]+$/.test(c.callback || '') && !o.allowHttp) throw new Error('Set the callback address in Settings (any https web address of yours; Hubtel requires one).');
    const t0 = pending.get(phone); if (t0 && Date.now() - t0 < 180000) throw new Error('A request to this number is still waiting for approval. Wait for it to finish.');
    const ref = newRef(), res = { ref, status: 'pending', message: 'Prompt sent. Waiting for the customer to approve.', amount, phone: mask(phone), channel, created: Date.now(), mode: 'live', txn: '', ext: '' };
    pending.set(phone, Date.now());
    let out;
    try {
      out = await o.fetchJson(fill(o.payUrl, c), { method: 'POST', headers: { Authorization: auth(c), 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ CustomerMsisdn: phone, Channel: channel, Amount: amount, PrimaryCallbackUrl: c.callback, Description: clean(b.description), ClientReference: ref }) }, 25000);
    } catch (e) {
      const m = net(e);
      if (m === 'slow') { res.message = 'Hubtel is slow to answer. Waiting for the result…'; res.uncertain = true; }
      else { pending.delete(phone); res.status = 'failed'; res.message = m; }
      if (b.idem) seen.set(b.idem, res); return res;
    }
    const j = out.json || {}, code = String(j.ResponseCode || ''), d = j.Data || {};
    if (out.http === 403) { pending.delete(phone); res.status = 'failed'; res.message = 'Hubtel refused this computer (403). This shop\'s public IP address has not been allowed by Hubtel yet, or it has changed. Use "Find this shop\'s IP" in Settings and send it to Hubtel.'; }
    else if (out.http === 401) { pending.delete(phone); res.status = 'failed'; res.message = 'Hubtel did not accept the API ID / API key.'; }
    else if (code === '0001') { res.txn = d.TransactionId || ''; res.charges = d.Charges; res.charged = d.AmountCharged; }
    else if (code === '0000') { pending.delete(phone); res.status = 'paid'; res.message = 'Paid'; res.txn = d.TransactionId || ''; res.ext = d.ExternalTransactionId || ''; res.charges = d.Charges; res.charged = d.AmountCharged; }
    else { pending.delete(phone); res.status = 'failed'; res.message = MSG[code] || j.Message || ('Hubtel refused the request (HTTP ' + out.http + ').'); }
    if (b.idem) seen.set(b.idem, res);
    return res;
  }

  async function status(ref, amount, startedAt) {
    const c = need();
    if (!/^[A-Za-z0-9]{6,40}$/.test(String(ref || ''))) throw new Error('Unknown payment reference.');
    const out = await o.fetchJson(fill(o.statusUrl, c) + '?clientReference=' + encodeURIComponent(ref), { method: 'GET', headers: { Authorization: auth(c), Accept: 'application/json' } }, 15000);
    const res = { ref, status: 'pending', message: 'Waiting for the customer to approve.', mode: 'live' };
    if (out.http === 403) { res.message = 'Hubtel refused this computer (403): the shop\'s IP is not allowed.'; return res; }
    if (out.http === 401) { res.message = 'Hubtel did not accept the API ID / API key.'; return res; }
    const d = (out.json && out.json.data) || {}, st = String(d.status || '').toLowerCase(), age = Date.now() - (+startedAt || Date.now());
    if (st === 'paid') {
      if (d.amount != null && amount != null && Math.abs(+d.amount - +amount) > 0.005) { res.status = 'failed'; res.message = 'Hubtel reports ' + d.amount + ' paid, but the sale was ' + amount + '. Check the Hubtel dashboard.'; return res; }
      Object.assign(res, { status: 'paid', message: 'Paid', txn: d.transactionId || '', ext: d.externalTransactionId || '', charges: d.charges });
    } else if (st === 'refunded') { res.status = 'failed'; res.message = 'This payment was refunded.'; }
    else if (st === 'unpaid' && age > 6 * 60000) { res.status = 'failed'; res.message = 'The customer did not approve in time.'; }
    return res;
  }

  // Connection test: asks about a reference that does not exist. 401/403 tell us what is wrong; anything else means Hubtel accepted us.
  async function check() {
    const c = need();
    const out = await o.fetchJson(fill(o.statusUrl, c) + '?clientReference=HPCHECK' + crypto.randomBytes(3).toString('hex').toUpperCase(), { method: 'GET', headers: { Authorization: auth(c), Accept: 'application/json' } }, 15000);
    if (out.http === 403) return { ok: false, message: 'Hubtel refused this computer (403). This shop\'s IP address is not allowed yet. Use "Find this shop\'s IP" and send it to Hubtel.' };
    if (out.http === 401) return { ok: false, message: 'Hubtel did not accept the API ID / API key.' };
    return { ok: true, message: 'Hubtel accepted this computer and these keys (HTTP ' + out.http + ').' };
  }
  return { pay, status, check };
}
module.exports = { createHubtel, CHANNELS };
