// Direct WebRTC mesh, up to six players. The shared password is the only thing anybody types: it names the room and
// encrypts the handshake. Public Nostr relays only introduce the browsers; game traffic never passes through them.
import { joinRoom, defaultRelayUrls } from 'trystero';

export const MAX = 6;
const wall = () => performance.timeOrigin + performance.now();
export const available = () => typeof RTCPeerConnection !== 'undefined' && !!globalThis.crypto?.subtle && !window.claude && typeof WebSocket !== 'undefined';
export const normalise = s => s.trim().toLowerCase().replace(/\s+/g, ' ');
async function digest(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('everpine|' + s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }

export class Net {
  constructor(h) { this.h = h; this.peers = new Map(); this.room = null; this.off = 0; this.seq = 0; }
  async join(password, me, spec = false) {
    const pw = normalise(password), id = (await digest(pw)).slice(0, 24); this.me = me; this.spec = spec;
    const relays = new URLSearchParams(location.search).get('relay')?.split(',');
    const room = this.room = joinRoom({ appId: 'everpine-climb-v1', password: pw, maxUsers: MAX + 3, identity: 'none', ...(relays ? { relayConfig: { urls: relays } } : { relayConfig: { redundancy: Math.min(8, defaultRelayUrls.length) } }) }, id);
    this.id = (await room.getSelf()).peerId;
    const hi = this.aHi = room.makeAction('hi'), st = this.aSt = room.makeAction('st'), ev = this.aEv = room.makeAction('ev'), ck = this.aCk = room.makeAction('ck');
    const climbers = () => [...this.peers.values()].filter(o => !o.spec).length, hosts = () => [...this.peers.values()].filter(o => o.spec).length;
    const known = (p, sp) => this.peers.has(p) || (sp ? hosts() < 2 : climbers() < MAX - (this.spec ? 0 : 1));
    hi.onMessage((d, { peerId: p }) => { if (!d || typeof d !== 'object' || !known(p, !!d.spec)) return; const isNew = !this.peers.has(p); const o = this.peers.get(p) || { id: p, rtt: 0 }; Object.assign(o, { spec: !!d.spec, name: String(d.name || 'Climber').slice(0, 14), char: String(d.char), accent: d.accent | 0, best: +d.best || 0, done: +d.done || 0, bells: d.bells | 0, lv: d.lv | 0 || 1 }); this.peers.set(p, o); this.h.peer(o, isNew); if (isNew) hi.send(this.me, { target: p }).catch(() => { }); });
    st.onMessage((d, { peerId: p }) => { const o = this.peers.get(p); if (!o || !(d instanceof ArrayBuffer || ArrayBuffer.isView(d))) return; const b = d instanceof ArrayBuffer ? d : d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength); if (b.byteLength !== 48) return; const f = new Float32Array(b); if (!f.every(Number.isFinite)) return; this.h.state(o, f); });
    ev.onMessage((d, { peerId: p }) => { const o = this.peers.get(p); if (o && d && typeof d === 'object') this.h.event(o, d); });
    ck.onMessage((d, { peerId: p }) => { if (!Array.isArray(d)) return; if (d.length === 1) ck.send([+d[0], this.clock()], { target: p }).catch(() => { }); else { const now = wall(), rtt = now - d[0], o = this.peers.get(p); if (o) o.rtt = rtt; if (p === this.leader() && rtt < 1500) { const t = d[1] + rtt / 2 - now; this.off = Math.abs(t - this.off) > 400 ? t : this.off + (t - this.off) * .25; } } });
    room.onPeerJoin(({ peerId: p }) => { hi.send(this.me, { target: p }).catch(() => { }); });
    room.onPeerLeave(({ peerId: p }) => { const o = this.peers.get(p); if (o) { this.peers.delete(p); this.h.left(o); } });
    room.onError(e => this.h.error?.(e));
    this.tick = setInterval(() => { for (const p of this.peers.keys()) ck.send([wall()], { target: p }).catch(() => { }); }, 2000);
  }
  // the lowest id keeps time, so moving platforms line up for everyone
  leader() { let l = this.spec ? '\uffff' : this.id; for (const [p, o] of this.peers) if (!o.spec && p < l) l = p; return l; }
  clock() { return wall() + this.off; }
  update(me) { this.me = { ...this.me, ...me }; if (this.room) this.aHi.send(this.me).catch(() => { }); }
  state(f) { if (this.room && !this.spec && this.peers.size) this.aSt.send(f.buffer.slice(0)).catch(() => { }); }
  event(e) { if (this.room && !this.spec && this.peers.size) this.aEv.send(e).catch(() => { }); }
  leave() { clearInterval(this.tick); this.room?.leave(); this.room = null; this.peers.clear(); this.off = 0; }
}
