// Minimal in-memory Nostr relay, for local tests and for LAN parties without internet:  node test/relay.mjs 7777
import { WebSocketServer } from 'ws';
export function relay(port) {
  const s = new WebSocketServer({ port }), subs = new Map();
  s.on('connection', c => { subs.set(c, new Map()); c.on('close', () => subs.delete(c)); c.on('message', m => { let d; try { d = JSON.parse(m); } catch { return; }
    if (d[0] === 'REQ') { subs.get(c).set(d[1], d.slice(2)); c.send(JSON.stringify(['EOSE', d[1]])); } else if (d[0] === 'CLOSE') subs.get(c).delete(d[1]);
    else if (d[0] === 'EVENT') { const e = d[1]; c.send(JSON.stringify(['OK', e.id, true, ''])); for (const [o, m] of subs) for (const [id, fs] of m) if (fs.some(f => (!f.kinds || f.kinds.includes(e.kind)) && Object.entries(f).every(([k, v]) => k[0] !== '#' || e.tags.some(t => t[0] === k[1] && v.includes(t[1]))))) o.send(JSON.stringify(['EVENT', id, e])); } }); });
  return s;
}
if (process.argv[1].endsWith('relay.mjs')) { relay(+process.argv[2] || 7777); console.log('relay on ws://localhost:' + (process.argv[2] || 7777)); }
