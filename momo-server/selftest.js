'use strict';
// Run:  node selftest.js      Starts the server twice (test mode and live mode against a FAKE Hubtel) and checks every path.
const { spawn } = require('child_process'), http = require('http'), assert = require('assert');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TOKEN = 'selftest-token-0123456789';
let pass = 0; const ok = (c, m) => { assert(c, m); pass++; console.log('  ✓ ' + m); };

function startServer(port, env) {
  const p = spawn(process.execPath, [__dirname + '/server.js'], { env: Object.assign({}, process.env, { ENV_FILE: '/nonexistent', POS_TOKEN: TOKEN, PORT: String(port), DATA_FILE: '/tmp/momo-test-' + port + '.json' }, env), stdio: ['ignore', 'pipe', 'pipe'] });
  p.stderr.on('data', d => process.stderr.write(d));
  return new Promise(r => p.stdout.on('data', d => { if (/running on port/.test(d)) r(p); }));
}
async function api(port, method, path, body, token = TOKEN, hdr = {}) {
  const r = await fetch('http://127.0.0.1:' + port + path, { method, headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}, hdr), body: body ? JSON.stringify(body) : undefined });
  return { s: r.status, j: await r.json().catch(() => ({})) };
}

(async () => {
  try { require('fs').unlinkSync('/tmp/momo-test-8801.json'); require('fs').unlinkSync('/tmp/momo-test-8802.json'); } catch (e) {}
  console.log('TEST MODE');
  const t = await startServer(8801, { MODE: 'test', CALLBACK_IPS: '' });
  ok((await api(8801, 'GET', '/api/ping', null, 'wrong')).s === 401, 'wrong token is refused');
  ok((await api(8801, 'GET', '/api/ping')).j.mode === 'test', 'right token works');
  ok((await api(8801, 'POST', '/api/pay', { amount: 5, phone: '0245550101', channel: 'mtn-gh' })).s === 400, 'badly formatted number is refused');
  ok((await api(8801, 'POST', '/api/pay', { amount: 0, phone: '233245550101', channel: 'mtn-gh' })).s === 400, 'zero amount is refused');
  ok((await api(8801, 'POST', '/api/pay', { amount: 5, phone: '233245550101', channel: 'bad' })).s === 400, 'unknown network is refused');
  let a = await api(8801, 'POST', '/api/pay', { amount: 25.5, phone: '233245550101', channel: 'mtn-gh', description: 'Receipt 12', idem: 'k1' });
  ok(a.s === 200 && a.j.status === 'pending' && /^HP[A-Z0-9]+$/.test(a.j.ref) && a.j.ref.length <= 36, 'request accepted and waiting');
  ok(!JSON.stringify(a.j).includes('233245550101'), 'full phone number is not echoed back');
  ok((await api(8801, 'POST', '/api/pay', { amount: 25.5, phone: '233245550101', channel: 'mtn-gh', idem: 'k1' })).j.ref === a.j.ref, 'same request twice gives the same payment (no double prompt)');
  ok((await api(8801, 'POST', '/api/pay', { amount: 9, phone: '233245550101', channel: 'mtn-gh', idem: 'k2' })).s === 409, 'a second prompt to a waiting number is blocked');
  await sleep(6300);
  let g = await api(8801, 'GET', '/api/pay/' + a.j.ref);
  ok(g.j.status === 'paid' && g.j.txn, 'pretend customer approved -> paid');
  let d = await api(8801, 'POST', '/api/pay', { amount: 3, phone: '233245550100', channel: 'vodafone-gh' });
  await sleep(5300);
  ok((await api(8801, 'GET', '/api/pay/' + d.j.ref)).j.status === 'failed', 'number ending 0 -> declined');
  let n = await api(8801, 'POST', '/api/pay', { amount: 3, phone: '233245550109', channel: 'tigo-gh' });
  await sleep(6500);
  ok((await api(8801, 'GET', '/api/pay/' + n.j.ref)).j.status === 'pending', 'number ending 9 -> never answers');
  ok((await api(8801, 'GET', '/api/pay/NOPE')).s === 404, 'unknown reference -> 404');
  t.kill();

  console.log('LIVE MODE (against a fake Hubtel)');
  const seen = []; let payReply = { code: '0001' }, statusReply = { status: 'Unpaid' }, forbid = false;
  const mock = http.createServer((req, res) => {
    let b = ''; req.on('data', c => b += c); req.on('end', () => {
      seen.push({ method: req.method, url: req.url, auth: req.headers.authorization, body: b ? JSON.parse(b) : null });
      res.setHeader('Content-Type', 'application/json');
      if (forbid) { res.statusCode = 403; return res.end('{}'); }
      if (req.url.startsWith('/pay/')) return res.end(JSON.stringify({ Message: 'x', ResponseCode: payReply.code, Data: { TransactionId: 'TX1', Charges: 0.05, AmountCharged: 10.05, Amount: 10 } }));
      if (req.url.startsWith('/status/')) return res.end(JSON.stringify({ message: 'Successful', responseCode: '0000', data: { status: statusReply.status, transactionId: 'TX1', externalTransactionId: 'EXT9', charges: 0.05 } }));
      res.statusCode = 404; res.end('{}');
    });
  }).listen(8899);
  const L = await startServer(8802, { MODE: 'live', HUBTEL_API_ID: 'myid', HUBTEL_API_KEY: 'mykey', HUBTEL_COLLECTION_ACCOUNT: '11684', PUBLIC_URL: 'https://pay.example.com',
    HUBTEL_PAY_URL: 'http://127.0.0.1:8899/pay/{ACCOUNT}/receive/mobilemoney', HUBTEL_STATUS_URL: 'http://127.0.0.1:8899/status/{ACCOUNT}', CALLBACK_IPS: '127.0.0.1', TRUST_PROXY: '0' });
  let p = await api(8802, 'POST', '/api/pay', { amount: 10, phone: '233245550101', channel: 'mtn-gh', description: 'HLB PLUX – Receipt #5 & more!' });
  const q = seen[0];
  ok(p.j.status === 'pending', 'Hubtel answered 0001 -> pending');
  ok(q.url === '/pay/11684/receive/mobilemoney' && q.method === 'POST', 'posts to the Collection Account receive-money path');
  ok(q.auth === 'Basic ' + Buffer.from('myid:mykey').toString('base64'), 'uses Basic auth with API ID : API key');
  ok(q.body.CustomerMsisdn === '233245550101' && q.body.Channel === 'mtn-gh' && q.body.Amount === 10 && q.body.ClientReference === p.j.ref && q.body.PrimaryCallbackUrl === 'https://pay.example.com/hubtel/callback', 'request body has the fields Hubtel requires');
  ok(!/[&!]/.test(q.body.Description), 'strange characters are removed from the description (Hubtel rejects them)');
  // fake callback: wrong amount
  const cb = (ref, amt, code = '0000', ip) => api(8802, 'POST', '/hubtel/callback', { ResponseCode: code, Data: { ClientReference: ref, Amount: amt, TransactionId: 'TX1', ExternalTransactionId: 'EXT9' } }, null);
  statusReply = { status: 'Paid' };
  await cb(p.j.ref, 1); await sleep(100);
  ok((await api(8802, 'GET', '/api/pay/' + p.j.ref)).j.status === 'pending', 'callback with the wrong amount is ignored');
  statusReply = { status: 'Unpaid' };
  await cb(p.j.ref, 10); await sleep(100);
  ok((await api(8802, 'GET', '/api/pay/' + p.j.ref)).j.status === 'pending', 'callback that Hubtel does not confirm is not trusted (status says Unpaid; sender IP matched but status call worked)');
  statusReply = { status: 'Paid' };
  await cb(p.j.ref, 10); await sleep(150);
  g = await api(8802, 'GET', '/api/pay/' + p.j.ref);
  ok(g.j.status === 'paid' && g.j.ext === 'EXT9', 'genuine callback confirmed with Hubtel -> paid, with the network reference');
  // failed callback
  statusReply = { status: 'Unpaid' };
  let p2 = await api(8802, 'POST', '/api/pay', { amount: 4, phone: '233205550102', channel: 'vodafone-gh' });
  await cb(p2.j.ref, 4, '2001'); await sleep(100);
  ok((await api(8802, 'GET', '/api/pay/' + p2.j.ref)).j.status === 'failed', 'failed callback (2001) -> failed');
  // late callback -> status check fallback
  let p3 = await api(8802, 'POST', '/api/pay', { amount: 6, phone: '233265550103', channel: 'tigo-gh' });
  statusReply = { status: 'Paid' };
  g = await api(8802, 'GET', '/api/pay/' + p3.j.ref + '?verify=1');
  ok(g.j.status === 'paid', 'missing callback: "check again" asks Hubtel and finds it paid');
  seen.length = 0; forbid = true;
  let p4 = await api(8802, 'POST', '/api/pay', { amount: 2, phone: '233245550111', channel: 'mtn-gh' });
  ok(p4.j.status === 'failed' && /IP address/.test(p4.j.message), 'Hubtel 403 -> clear message about the allowed IP address');
  forbid = false; payReply = { code: '4101' };
  let p5 = await api(8802, 'POST', '/api/pay', { amount: 2, phone: '233245550112', channel: 'mtn-gh' });
  ok(p5.j.status === 'failed' && /Receive Money/.test(p5.j.message), 'Hubtel 4101 -> explains the permission problem');
  ok(!JSON.stringify(p5.j).includes('mykey'), 'API key never appears in responses');
  L.kill(); mock.close();
  console.log('\nALL ' + pass + ' CHECKS PASSED');
  process.exit(0);
})().catch(e => { console.error('\nFAILED:', e.message); process.exit(1); });
