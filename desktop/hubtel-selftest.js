'use strict';
// Run:  node hubtel-selftest.js   (checks the direct Hubtel logic against a pretend Hubtel)
const http = require('http'), assert = require('assert');
const { createHubtel } = require('./hubtel-core');
let pass = 0; const ok = (c, m) => { assert(c, m); pass++; console.log('  ✓ ' + m); };
const seen = []; let reply = { code: '0001' }, st = { status: 'Unpaid', amount: 10 }, forbid = 0;
const mock = http.createServer((req, res) => { let b = ''; req.on('data', c => b += c); req.on('end', () => {
  seen.push({ m: req.method, u: req.url, a: req.headers.authorization, b: b ? JSON.parse(b) : null }); res.setHeader('Content-Type', 'application/json');
  if (forbid) { res.statusCode = forbid; return res.end('{}'); }
  if (req.url.startsWith('/pay/')) return res.end(JSON.stringify({ ResponseCode: reply.code, Message: 'm', Data: { TransactionId: 'TX1', Charges: 0.05, AmountCharged: 10.05 } }));
  if (req.url.startsWith('/status/')) { if (st.none) { res.statusCode = 404; return res.end('{}'); } return res.end(JSON.stringify({ responseCode: '0000', data: { status: st.status, amount: st.amount, transactionId: 'TX1', externalTransactionId: 'EXT9', charges: 0.05 } })); }
  res.statusCode = 404; res.end('{}'); }); }).listen(8898, async () => {
  const fetchJson = async (url, opt) => { const r = await fetch(url, opt); const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch (e) {} return { http: r.status, json: j }; };
  let creds = { id: 'myid', key: 'mykey', account: '11684', callback: 'https://shop.example.com/cb' };
  const H = createHubtel({ fetchJson, creds: () => creds, payUrl: 'http://127.0.0.1:8898/pay/{ACCOUNT}/receive/mobilemoney', statusUrl: 'http://127.0.0.1:8898/status/{ACCOUNT}' });
  const bad = async (f, re, m) => { try { await f(); } catch (e) { return ok(re.test(e.message), m); } assert.fail('should have thrown: ' + m); };
  try {
    console.log('REQUEST FORMAT');
    let p = await H.pay({ amount: 10, phone: '233245550101', channel: 'mtn-gh', description: 'HLB PLUX – Sale #5 & more!', idem: 'a1' });
    const q = seen[0];
    ok(p.status === 'pending' && /^HP[A-Z0-9]+$/.test(p.ref), 'Hubtel 0001 -> waiting');
    ok(q.u === '/pay/11684/receive/mobilemoney' && q.m === 'POST', 'posts to the Collection Account receive-money path');
    ok(q.a === 'Basic ' + Buffer.from('myid:mykey').toString('base64'), 'Basic login with API ID : API key');
    ok(q.b.CustomerMsisdn === '233245550101' && q.b.Channel === 'mtn-gh' && q.b.Amount === 10 && q.b.ClientReference === p.ref && q.b.PrimaryCallbackUrl === 'https://shop.example.com/cb', 'body has every field Hubtel requires');
    ok(!/[&!–]/.test(q.b.Description), 'odd characters removed from the description');
    ok(!JSON.stringify(p).includes('233245550101') && !JSON.stringify(p).includes('mykey'), 'full number and key never returned to the screen');
    ok((await H.pay({ amount: 10, phone: '233245550101', channel: 'mtn-gh', idem: 'a1' })).ref === p.ref, 'a retry gives the same payment (no double prompt)');
    await bad(() => H.pay({ amount: 5, phone: '233245550101', channel: 'mtn-gh', idem: 'a2' }), /still waiting/, 'a second prompt to a waiting number is blocked');
    console.log('CHECKING THE RESULT');
    st = { status: 'Unpaid', amount: 10 }; let s = await H.status(p.ref, 10, Date.now());
    ok(s.status === 'pending', 'Hubtel says Unpaid -> still waiting');
    st = { status: 'Paid', amount: 10 }; s = await H.status(p.ref, 10, Date.now());
    ok(s.status === 'paid' && s.ext === 'EXT9', 'Hubtel says Paid -> paid, with the network reference');
    ok(seen[seen.length - 1].u.includes('clientReference=' + p.ref), 'status check asks for our own reference');
    st = { status: 'Paid', amount: 1 }; s = await H.status(p.ref, 10, Date.now());
    ok(s.status === 'failed' && /dashboard/.test(s.message), 'paid amount different from the sale -> NOT accepted');
    st = { status: 'Unpaid', amount: 10 }; s = await H.status(p.ref, 10, Date.now() - 7 * 60000);
    ok(s.status === 'failed', 'unpaid for 6+ minutes -> failed');
    st = { status: 'Refunded', amount: 10 }; ok((await H.status(p.ref, 10, Date.now())).status === 'failed', 'refunded -> not treated as paid');
    await bad(() => H.status('bad ref!', 1), /Unknown payment/, 'strange reference is refused');
    console.log('PROBLEM CASES');
    reply = { code: '2001' }; let p2 = await H.pay({ amount: 4, phone: '233205550102', channel: 'vodafone-gh' });
    ok(p2.status === 'failed' && /did not approve/.test(p2.message), 'Hubtel 2001 -> failed with a plain message');
    reply = { code: '4101' }; p2 = await H.pay({ amount: 4, phone: '233205550103', channel: 'mtn-gh' });
    ok(p2.status === 'failed' && /Receive Money/.test(p2.message), 'Hubtel 4101 -> explains the permission');
    forbid = 403; p2 = await H.pay({ amount: 4, phone: '233205550104', channel: 'mtn-gh' });
    ok(p2.status === 'failed' && /IP address/.test(p2.message), 'Hubtel 403 -> says the shop IP is not allowed');
    let c = await H.check(); ok(!c.ok && /IP/.test(c.message), 'connection test: 403 -> IP not allowed');
    forbid = 401; c = await H.check(); ok(!c.ok && /API ID/.test(c.message), 'connection test: 401 -> wrong keys');
    forbid = 0; st = { none: true }; c = await H.check(); ok(c.ok, 'connection test: keys and IP accepted');
    await bad(() => H.pay({ amount: 0, phone: '233245550105', channel: 'mtn-gh' }), /Amount/, 'zero amount refused');
    await bad(() => H.pay({ amount: 5, phone: '0245550105', channel: 'mtn-gh' }), /phone number/, 'badly formatted number refused');
    await bad(() => H.pay({ amount: 5, phone: '233245550105', channel: 'x' }), /MTN, Telecel/, 'unknown network refused');
    creds = { ...creds, callback: '' };
    await bad(() => H.pay({ amount: 5, phone: '233245550105', channel: 'mtn-gh' }), /callback/, 'missing callback address -> clear message');
    creds = null; await bad(() => H.pay({ amount: 5, phone: '233245550105', channel: 'mtn-gh' }), /not saved/, 'no keys saved -> clear message');
    console.log('\nALL ' + pass + ' CHECKS PASSED'); mock.close(); process.exit(0);
  } catch (e) { console.error('\nFAILED:', e.message); process.exit(1); } });
