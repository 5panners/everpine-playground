// The Grand Prix itself: two race sleds, drifting, boosts, pickups and a rival, human or not.
import * as THREE from 'three';
import { Kit, PAT } from './kit.js';
import { ground } from './terrain.js';
import { PTS, N, STEP, HW, LAPS, START, PADS, BOXES, GRID, lane, nearest, surface } from './circuit.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const ITEMS = { rocket: ['🚀', 'Rocket'], snowball: ['⚪', 'Snowball'], star: ['⭐', 'Star'], leap: ['🦌', 'Reindeer leap'], freeze: ['❄️', 'Deep freeze'], blizzard: ['🌨️', 'Blizzard'], coal: ['⚫', 'Lump of coal'] };
// what you can draw, weighted: trailing drivers get ways to catch up, leaders get ways to hold on
const DRAW = { behind: { rocket: 26, star: 17, freeze: 16, leap: 13, snowball: 13, blizzard: 10, coal: 5 }, ahead: { coal: 28, snowball: 18, leap: 17, rocket: 14, blizzard: 12, freeze: 6, star: 5 } };
export const TIERS = [[1.8, 1.5, '#ff5fd0'], [.75, .8, '#ffb02e'], [0, 0, '#6fd0ff']]; // charge, seconds of boost, spark colour
const CPU = 'Rusty the elf';
const fmt = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

// who is where round the lap: total counts samples travelled since the start line
const tracker = (x, z) => { const i = nearest(x, z).i; let d = i - START; if (d > N / 2) d -= N; if (d < -N / 2) d += N; return { i, total: d, off: 0 }; };
function follow(t, x, z) {
  const n = nearest(x, z, t.i); if (n.off > 22) { t.off = n.off; return; } // too far out to count: no shortcuts
  let d = n.i - t.i; if (d > N / 2) d -= N; if (d < -N / 2) d += N; t.total += d; t.i = n.i; t.off = n.off;
}
const WHAT = { rocket: 'Rocket boost!', star: 'Star power! Snowball proof', snowball: 'Snowball away!', leap: 'Reindeer leap!', freeze: 'Deep freeze sent!', blizzard: 'Blizzard sent!', coal: 'Coal dropped!' };
const HITS = { snowball: 'Hit by a snowball!', coal: 'You hit a lump of coal!', freeze: 'Frozen! Top speed slashed', blizzard: 'Blizzard! Hold your line' };
const racer = v => ({ steer: 0, lean: 0, rocket: 0, frozen: 0, blind: 0, leap: false, note: '', noteN: 0, v, ...tracker(v.pos.x, v.pos.z), boost: 0, star: 0, stun: 0, spin: 0, drift: 0, charge: 0, item: null, itemAt: 0, air: false, trick: false, done: 0, lapAt: 0, best: 0, lap: 1, stuck: 0, pad: null });

export class Race {
  // h: {rides, scene, mat, fx, audio, trails, toast, remotes(), send(e), online(), at(ms), clock(), name(), shake(x), count(text, sound), boxes}
  constructor(h) {
    this.h = h; this.phase = 'off'; this.sleds = h.rides.list.filter(v => v.gp !== undefined); this.shots = []; this.coals = []; this.boxOff = BOXES.map(() => 0); this.t = 0;
    const b = new Kit(); b.sph(.45, { c: '#ffffff', p: PAT.puff, r: .9, e: .15, s: 0, nc: 1 }); this.ballGeo = b.geometry();
    const c = new Kit(); c.sph(.45, { c: '#2a2a33', c2: '#0e0e14', p: PAT.stone, r: .6, s: 0, nc: 1 }, [0, 0, 0], [0, 0, 0], [1.1, .8, 1]); for (const [x, y, z] of [[.3, .2, .1], [-.25, .15, -.2], [0, .3, -.1]]) c.sph(.2, { c: '#3a3a46', r: .5, s: 0, nc: 1 }, [x, y, z]); c.sph(.09, { c: '#ff7a2a', e: 1, s: 0, nc: 1 }, [.1, .42, .12]); this.coalGeo = c.geometry();
    try { this.record = JSON.parse(localStorage.getItem('everpine.gp3') || '{}'); } catch { this.record = {}; }
  }
  get racing() { return this.phase === 'count' || this.phase === 'run'; }
  get local() { return !!this.duo; } // two players on one screen
  other() { return this.sleds.find(v => v !== this.me?.v); }
  // the friend sitting on the other race sled, if there is one
  friend() { const o = this.other(); if (!o) return null; for (const r of this.h.remotes()) if (r.ride === o) return r; return null; }
  enter(v) { this.phase = 'grid'; this.me = racer(v); this.cpu = this.duo = this.rival = null; this.clear(); }
  leave() {
    if (this.phase === 'off') return; const mine = this.me.v; this.stopCpu(); this.clear(); this.phase = 'off'; if (this.duo) this.h.rides.park(this.duo.v); this.me = this.rival = this.duo = null; this.h.count('');
    this.h.rides.park(mine);
  }
  clear() { this.marks?.forEach(s => s.visible = false); for (const c of this.coals) this.h.scene.remove(c.mesh); this.coals = []; for (const s of this.shots) this.h.scene.remove(s.mesh); this.shots = []; this.coals = []; this.boxOff.fill(0); this.h.boxes.forEach(m => m.visible = true); }
  stopCpu() { const c = this.cpu; this.cpu = null; if (c && c.v.rider === 'cpu') this.h.rides.park(c.v); }

  // the start button: a friend on the other sled means both get the same countdown
  start(at, second) {
    if (this.phase !== 'grid' && this.phase !== 'done') return;
    const f = second ? null : this.friend(), delay = at ? Math.max(500, at - this.h.clock()) : 3600;
    if (!at && f) this.h.send({ k: 'gp', at: this.h.clock() + delay });
    this.stopCpu(); this.clear(); second ||= this.duo?.v; const v = this.me.v; this.h.rides.park(v); v.rider = 'me';
    this.me = racer(v); this.rival = this.duo = null;
    const o = this.other();
    if (second) { this.h.rides.park(second); second.rider = 'p2'; this.duo = this.rival = racer(second); this.duo.name = 'Player 2'; }
    else if (f) this.rival = { name: f.o?.name || 'your friend', remote: f, ...tracker(f.pos.x, f.pos.z), done: 0 };
    else if (o && !o.rider) { this.h.rides.park(o); o.rider = 'cpu'; this.cpu = racer(o); this.rival = this.cpu; this.cpu.name = CPU; }
    this.phase = 'count'; this.left = delay / 1000; this.t = 0; this.cd = 9;
  }
  // a friend pressed start
  invited(at) { if (this.phase === 'grid' || this.phase === 'done') this.start(at); }
  friendFinished(t) { if (this.rival?.remote) { this.rival.done = t; if (this.phase === 'done') this.verdict(); } }
  // something from the other driver landed on us, over the network
  hit(what = 'snowball') {
    const m = this.me; if (!m || !this.racing) return; if (!this.afflict(m, what)) return;
    this.h.shake(.45); this.h.toast(HITS[what], 'Sent by your rival', 2000, 'fall');
  }
  // returns false if a star shrugged it off
  afflict(r, what) {
    if (r.star > 0) { this.note(r, 'Your star blocked it!'); return false; }
    if (what === 'freeze') { r.frozen = 3; r.boost = r.rocket = 0; this.note(r, HITS.freeze); this.h.fx.spark(r.v.pos, 30, '#bfe6ff', 4); }
    else if (what === 'blizzard') { r.blind = 3.5; this.note(r, HITS.blizzard); this.h.fx.puff(r.v.pos, 40, 6, .9, '#ffffff', 2); }
    else this.spinOut(r, HITS[what]);
    this.h.audio.play('hit'); return true;
  }
  note(r, text) { r.note = text; r.noteN++; }
  spinOut(r, why = HITS.snowball) { this.note(r, why); r.rocket = 0; r.stun = r === this.cpu ? .9 : 1.2; r.spin = 0; r.boost = 0; r.drift = 0; r.v.speed *= .35; r.v.vx *= .35; r.v.vz *= .35; this.h.fx.puff(r.v.pos, 40, 5, .5, '#ffffff', 2.5); }

  use(r) {
    const item = r?.item; if (!item || this.phase !== 'run' || r.stun > 0) return false; r.item = null; const mine = r === this.me; this.note(r, WHAT[item]);
    this.h.fx.spark(r.v.pos, 34, item === 'rocket' ? '#ff8a3a' : item === 'star' ? '#fff3a0' : item === 'coal' ? '#6a6a78' : '#bfe6ff', 5);
    if (item === 'rocket') { r.boost = Math.max(r.boost, 2.2); r.rocket = 2.2; this.h.audio.play('bounce'); }
    else if (item === 'star') { r.star = 4.5; if (mine) this.h.audio.play('check'); }
    else if (item === 'leap') { r.leap = true; this.h.audio.play('jump'); }
    else if (item === 'freeze' || item === 'blizzard') {
      const target = mine ? this.rival : this.me; if (!target) return true;
      if (target.remote) this.h.send({ k: 'gpz', w: item }); else this.afflict(target, item);
      this.h.audio.play('throw');
    } else if (item === 'coal') {
      const mesh = new THREE.Mesh(this.coalGeo, this.h.mat), x = r.v.pos.x - Math.sin(r.v.yaw) * 2.6, z = r.v.pos.z - Math.cos(r.v.yaw) * 2.6;
      mesh.position.set(x, surface(x, z) + .35, z); this.h.scene.add(mesh); this.coals.push({ mesh, arm: .7, life: 30 }); this.h.audio.play('throw');
      if (this.coals.length > 6) this.h.scene.remove(this.coals.shift().mesh);
    } else {
      const target = mine ? this.rival : this.me; if (!target) return true;
      const mesh = new THREE.Mesh(this.ballGeo, this.h.mat); mesh.position.copy(r.v.pos).y += 1; this.h.scene.add(mesh);
      // it only hunts someone ahead of you: thrown from the front it just flies straight
      this.shots.push({ mesh, target, home: target.total > r.total, life: 4, vx: Math.sin(r.v.yaw), vz: Math.cos(r.v.yaw) }); this.h.audio.play('throw');
    }
    return true;
  }

  roll(behind) { const t = DRAW[behind ? 'behind' : 'ahead'], all = Object.entries(t); let p = Math.random() * all.reduce((a, [, w]) => a + w, 0); return (all.find(([, w]) => (p -= w) < 0) || all[0])[0]; }

  // pads, boxes and timers, the same for both racers
  common(r, dt) {
    const v = r.v, p = v.pos; r.boost = Math.max(0, r.boost - dt); r.star = Math.max(0, r.star - dt); r.rocket = Math.max(0, r.rocket - dt); r.frozen = Math.max(0, r.frozen - dt); r.blind = Math.max(0, r.blind - dt);
    if (r.frozen > 0 && Math.random() < dt * 24) this.h.fx.add(p.x + (Math.random() - .5) * 1.4, p.y + .3 + Math.random() * 1.2, p.z + (Math.random() - .5) * 1.4, 0, -.3, 0, .6, .2, '#bfe6ff', { add: 1, k: 2 });
    let on = null; for (const q of PADS) { const dx = p.x - q.x, dz = p.z - q.z, u = dx * Math.sin(q.yaw) + dz * Math.cos(q.yaw), w = dx * Math.cos(q.yaw) - dz * Math.sin(q.yaw); if (Math.abs(u) < 2.6 && Math.abs(w) < 2 && v.grounded) on = q; }
    if (on && r.pad !== on) { r.boost = Math.max(r.boost, 1.1); if (r === this.me) this.h.audio.play('bounce'); this.h.fx.spark(p, 16, '#8fe6ff', 3); } r.pad = on;
    BOXES.forEach((b, i) => {
      if (this.boxOff[i] > 0 || Math.hypot(p.x - b.x, p.z - b.z) > 1.7 || Math.abs(p.y - b.y) > 2.2) return;
      this.boxOff[i] = 5; this.h.boxes[i].visible = false; this.h.fx.spark(this.h.boxes[i].position, 26, '#ffd36a', 4);
      if (!r.item) { r.item = this.roll(!!this.rival && r.total < (r === this.me ? this.rival : this.me).total); r.itemAt = this.t; this.note(r, `You got a ${ITEMS[r.item][1]}!`); if (r === this.me || r === this.duo) this.h.audio.play('check'); }
    });
    if (r.star > 0 && Math.random() < dt * 30) this.h.fx.add(p.x + (Math.random() - .5) * 1.6, p.y + .4 + Math.random() * 1.6, p.z + (Math.random() - .5) * 1.6, 0, .6, 0, .5, .16, ['#fff3a0', '#ff9bd0', '#9be7ff'][Math.floor(Math.random() * 3)], { add: 1, k: 2.5 });
    if (r.boost > 0) for (const s of [-.3, .3]) if (Math.random() < dt * 40) this.h.fx.add(p.x - Math.sin(v.yaw) * 1.1 + Math.cos(v.yaw) * s, p.y + .45, p.z - Math.cos(v.yaw) * 1.1 - Math.sin(v.yaw) * s, -v.vx * .15, .5, -v.vz * .15, .28, .34, Math.random() < .5 ? '#7fd8ff' : '#ffd36a', { add: 1, k: 3, a: .9 });
  }
  topSpeed(r, off) { return r.frozen > 0 ? 11 : r.boost > 0 ? 33 : r.star > 0 ? 29 : off ? 13 : 24; }

  // Turns what the driver is holding into what the sled does. inp: {turn, brake, hold}
  drive(dt, inp, m = this.me) {
    m.inHold = inp.hold; const v = m.v, still = this.phase === 'count', ev = [];
    if (this.phase === 'grid' || still) { v.speed = v.vx = v.vz = 0; this.h.rides.place(v); return ev; }
    const off = m.off > HW + .9, speed = Math.abs(v.speed);
    if (m.stun > 0) { m.stun -= dt; m.spin += dt * 11; ev.push(...this.h.rides.drive(v, dt, { gas: 0, turn: 0, race: true })); v.mesh.rotation.y += m.stun > 0 ? m.spin : 0; }
    else {
      // the skis take a moment to answer, turn heavier at speed, and bite harder with the weight thrown forward
      // a small push on the stick steers only a little, for fine control down the straights
      m.steer += (inp.turn * (.45 + .55 * Math.abs(inp.turn)) - m.steer) * Math.min(1, dt * 6.5);
      const x = m.steer, gas = inp.brake ? -1 : inp.gas ?? 1; let turn = x, rate = 1.9 * (1 - .24 * clamp((speed - 9) / 18, 0, 1)) * (gas > 0 ? 1 : 1.18), grip = inp.brake && speed > 10 ? 4.2 : 6, hop = false;
      if (inp.hold && !m.held && !v.grounded) m.trick = true; // press in the air for a landing boost
      if (!m.drift && inp.hold && Math.abs(x) > .17 && speed > 8 && v.grounded) { m.drift = Math.sign(x); m.charge = 0; if (!m.held) hop = true; }
      m.held = inp.hold;
      if (m.drift) {
        // clipping the kerb doesn't throw the charge away
        if (inp.hold && speed > 6 && m.off < HW + 4) { turn = m.drift * (.72 + .5 * x * m.drift); rate = 1.8; grip = 3; m.charge += dt * (1 + .5 * Math.max(0, x * m.drift)); }
        else { const [, secs] = TIERS.find(t => m.charge >= t[0]); if (secs) { m.boost = Math.max(m.boost, secs); this.h.audio.play('bounce'); } m.drift = 0; m.charge = 0; }
      }
      if (v.grounded && !m.drift && speed > 8) v.speed -= v.speed * Math.abs(x) * .05 * dt; // hard cornering scrubs speed
      if (m.leap && v.grounded) { m.leap = false; hop = 10.5; m.boost = Math.max(m.boost, 1); m.drift = 0; }
      ev.push(...this.h.rides.drive(v, dt, { gas, turn, rate, grip, boost: m.boost > 0, top: this.topSpeed(m, off), jump: !!hop, hop: hop === true ? 3 : hop || 3, race: true }));
    }
    // squat under power, dive on the brakes
    const go = this.phase === 'run' && v.grounded && m.stun <= 0 ? (inp.brake && speed > 2 ? .13 : (inp.gas ?? 1) > 0 && speed < 20 ? -.08 : 0) : 0;
    m.lean += (go - m.lean) * Math.min(1, dt * 8); v.mesh.rotation.x += m.lean;
    if (inp.brake && speed > 8 && v.grounded && Math.random() < dt * 50) this.h.fx.add(v.pos.x + Math.sin(v.yaw) * .9 + (Math.random() - .5), v.pos.y + .15, v.pos.z + Math.cos(v.yaw) * .9 + (Math.random() - .5), v.vx * .25, 1.6, v.vz * .25, .5, .3, '#eef3ff', { grow: 1, a: .6, g: 4 });
    if (m.drift && v.grounded) this.sparks(m, dt);
    return ev;
  }
  sparks(r, dt) {
    const v = r.v, col = TIERS.find(t => r.charge >= t[0])[2];
    for (const s of [-.62, .62]) if (Math.random() < dt * 34) this.h.fx.add(v.pos.x - Math.sin(v.yaw) * .9 + Math.cos(v.yaw) * s, v.pos.y + .12, v.pos.z - Math.cos(v.yaw) * .9 - Math.sin(v.yaw) * s, (Math.random() - .5) * 3 - v.vx * .2, 1.5 + Math.random() * 2, (Math.random() - .5) * 3 - v.vz * .2, .35, .13, col, { add: 1, k: 3, g: 9 });
  }

  steerCpu(dt) {
    const c = this.cpu, v = c.v, p = v.pos;
    if (v.rider !== 'cpu') { this.cpu = null; if (this.rival === c) this.rival = null; return; } // a friend took the sled
    if (this.phase !== 'run') { v.speed = v.vx = v.vz = 0; this.h.rides.place(v); return; }
    const look = Math.round((7 + Math.abs(v.speed) * .32) / STEP), [tx, tz] = lane(c.i + look, Math.sin((c.total + look) * .045) * 2.4);
    const diff = wrap(Math.atan2(tx - p.x, tz - p.z) - v.yaw + (c.blind > 0 ? Math.sin(this.t * 5) * .35 : 0)), off = c.off > HW + .9;
    // keeps the race close: eases off when well ahead, pushes when well behind
    const gap = (this.me.total - c.total) * STEP, catchUp = clamp(gap * .2, -6, 6.5);
    const top = c.frozen > 0 ? this.topSpeed(c, off) : this.topSpeed(c, off) + (c.boost > 0 ? Math.min(3, catchUp) : catchUp - .5 - PTS[c.i].bend * (gap > 20 ? .5 : 1.4));
    if (c.stun > 0) { c.stun -= dt; c.spin += dt * 11; this.h.rides.drive(v, dt, { gas: 0, turn: 0, race: true }); v.mesh.rotation.y += c.stun > 0 ? c.spin : 0; }
    else {
      const jump = c.leap && v.grounded; if (jump) { c.leap = false; c.boost = Math.max(c.boost, 1); }
      this.h.rides.drive(v, dt, { gas: 1, turn: clamp(-diff * 2.6, -1, 1), rate: 2.8, grip: 7, boost: c.boost > 0, top, jump, hop: 10.5, race: true });
    }
    if (Math.abs(diff) > .35 && Math.abs(v.speed) > 9 && v.grounded) { c.charge += dt; this.sparks(c, dt); } else c.charge = 0;
    // no sniping from the front, and a moment's pause before anything else
    if (c.item && this.t - c.itemAt > 1.4) { if (c.item === 'snowball' && gap < 0 || c.item === 'coal' && gap > 0) c.item = null; else this.use(c); }
    c.stuck = Math.abs(v.speed) < 3 ? c.stuck + dt : 0; if (c.stuck > 2.5 || c.off > 14) { this.rescue(c); c.stuck = 0; }
    if (v.grounded && Math.abs(v.speed) > 2) for (const s of [-.6, .6]) { const cx = p.x - Math.sin(v.yaw) * .7 + Math.cos(v.yaw) * s, cz = p.z - Math.cos(v.yaw) * .7 - Math.sin(v.yaw) * s, ex = Math.cos(v.yaw) * .13, ez = -Math.sin(v.yaw) * .13; this.h.trails.mark('cpu' + s, cx + ex, surface(cx + ex, cz + ez) + .1, cz + ez, cx - ex, surface(cx - ex, cz - ez) + .1, cz - ez); if (Math.random() < dt * 16) this.h.fx.add(cx, p.y + .2, cz, -v.vx * .1, 1.2, -v.vz * .1, .6, .5, '#eef2ff', { grow: .9, a: .5, g: 4 }); }
  }
  rescue(r) { const q = PTS[r.i], v = r.v; v.pos.set(q.x, ground(q.x, q.z), q.z); v.yaw = q.yaw; v.speed = v.vx = v.vz = v.vy = 0; v.gy = v.pos.y; v.grounded = true; r.off = 0; this.h.rides.place(v); }

  progress(r) {
    follow(r, r.v.pos.x, r.v.pos.z); const lap = clamp(Math.floor(r.total / N) + 1, 1, LAPS);
    if (lap > r.lap) { const t = this.t - r.lapAt; r.lapAt = this.t; r.lap = lap; if (!r.best || t < r.best) r.best = t; if (r === this.me && !this.duo) { this.h.audio.play('check'); this.h.toast(lap === LAPS ? 'Final lap!' : `Lap ${lap}`, `Last lap ${fmt(t)}`, 2200, 'gold'); } }
    if (!r.done && r.total >= LAPS * N) { r.done = this.t; const t = this.t - r.lapAt; if (!r.best || t < r.best) r.best = t; return true; }
    return false;
  }

  update(dt, frozen) {
    const h = this.h;
    for (let i = 0; i < this.boxOff.length; i++) if (this.boxOff[i] > 0 && (this.boxOff[i] -= dt) <= 0) h.boxes[i].visible = true;
    if (this.phase === 'off' || frozen) return;
    if (this.phase === 'count') {
      this.left -= dt; const n = Math.ceil(this.left);
      if (n !== this.cd && n > 0 && n < 4) { this.cd = n; h.count(String(n), 'count'); }
      if (this.left <= 0) { this.phase = 'run'; h.count('Go!', 'go'); for (const r of [this.me, this.duo]) if (r) r.boost = r.held = r.inHold ? .9 : 0; } // hold drift on the line for a flying start
    }
    const m = this.me, f = this.rival?.remote;
    if (this.phase === 'run' || this.phase === 'done') {
      if (this.phase === 'run') this.t += dt; else this.t += dt;
      if (f) { if (f.ride === this.other()) follow(this.rival, f.pos.x, f.pos.z); else if (!this.rival.done) { h.toast(`${this.rival.name} left the race`, '', 2200); this.rival = null; } }
    }
    if (this.cpu) { this.steerCpu(dt); const c = this.cpu; if (c && this.phase !== 'count' && this.phase !== 'grid') { this.common(c, dt); this.progress(c); } }
    const d = this.duo;
    if (d && (this.phase === 'run' || this.phase === 'done')) { this.common(d, dt); if (d.off > 30) this.rescue(d); this.progress(d); }
    if (this.phase === 'run') {
      this.common(m, dt); if (m.off > 30) this.rescue(m);
      if (this.progress(m)) this.finish();
    } else if (this.phase === 'done') this.common(m, dt);
    this.fly(dt); this.hazards(dt); this.badges();
  }
  badge(item) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    g.beginPath(); g.arc(64, 64, 56, 0, 7); g.fillStyle = '#c8243f'; g.fill(); g.lineWidth = 10; g.strokeStyle = '#fff6e6'; g.stroke(); g.font = '68px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(ITEMS[item][0], 64, 68);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.SpriteMaterial({ map: t });
  }
  badges() {
    this.marks ||= new Map(); const mats = this.mats ||= {};
    for (const v of this.sleds) {
      const r = [this.me, this.duo, this.cpu].find(q => q && q.v === v); let s = this.marks.get(v);
      if (!r?.item) { if (s) s.visible = false; continue; }
      if (!s) { s = new THREE.Sprite(); s.scale.setScalar(.85); this.marks.set(v, s); this.h.scene.add(s); }
      s.material = mats[r.item] ||= this.badge(r.item); s.visible = true; s.position.copy(v.pos).y += 2.65 + Math.sin(this.t * 6) * .1;
    }
  }
  // coal waits on the road for whoever drives into it, once the one who dropped it is clear
  hazards(dt) {
    const f = this.rival?.remote;
    this.coals = this.coals.filter(c => {
      c.life -= dt; c.arm -= dt; const q = c.mesh.position; c.mesh.rotation.y += dt;
      let gone = c.life <= 0;
      if (!gone && c.arm <= 0) {
        const near = p => Math.hypot(p.x - q.x, p.z - q.z) < 1.5 && Math.abs(p.y - q.y) < 1.4, r = [this.me, this.duo, this.cpu].find(r => r && near(r.v.pos));
        if (r) { if (this.afflict(r, 'coal') && r === this.me) this.h.shake(.4); gone = true; } else if (f && near(f.pos)) { this.h.send({ k: 'gpz', w: 'coal' }); gone = true; }
        if (gone) this.h.fx.puff(q, 20, 3, .4, '#3a3a46', 2);
      }
      if (gone) this.h.scene.remove(c.mesh); return !gone;
    });
  }
  fly(dt) {
    this.shots = this.shots.filter(s => {
      const t = s.target, q = t.remote ? t.remote.pos : t.v.pos, p = s.mesh.position, dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1; s.life -= dt;
      const k = s.home ? Math.min(1, dt * 6) : 0; s.vx += (dx / d - s.vx) * k; s.vz += (dz / d - s.vz) * k; p.x += s.vx * 36 * dt; p.z += s.vz * 36 * dt; p.y = surface(p.x, p.z) + .9; s.mesh.rotation.x += dt * 14;
      if (Math.random() < dt * 30) this.h.fx.add(p.x, p.y, p.z, 0, .2, 0, .4, .3, '#eaf4ff', { a: .7, grow: .8 });
      if (d < 1.6) { if (t.remote) this.h.send({ k: 'gpz' }); else if (t === this.me) this.hit(); else if (t.star <= 0) { this.spinOut(t); this.h.audio.play('hit'); } }
      const gone = d < 1.6 || s.life <= 0; if (gone) this.h.scene.remove(s.mesh); return !gone;
    });
  }
  finish() {
    const m = this.me; this.phase = 'done'; m.drift = 0; m.item = null; this.h.audio.play('win'); this.h.fx.spark(m.v.pos, 60, '#ffd36a', 6);
    this.h.send({ k: 'gpf', t: m.done });
    this.newRecord = !this.record.race || m.done < this.record.race;
    this.record = { race: this.newRecord ? m.done : this.record.race, lap: Math.min(m.best, this.record.lap || 1e9) };
    try { localStorage.setItem('everpine.gp3', JSON.stringify(this.record)); } catch { /* private window */ }
    if (!this.duo) this.verdict();
  }
  get won() { const r = this.rival; return !r?.done || this.me.done <= r.done; }
  verdict() { const r = this.rival; this.h.toast(!r ? 'Finished!' : this.won ? 'You win!' : `${r.name} wins`, `${fmt(this.me.done)}, best lap ${fmt(this.me.best)}${this.newRecord ? '. New record!' : ''}`, 5200, this.won ? 'gold' : 'fall'); }
  get place() { const r = this.rival, m = this.me; if (!r) return 1; if (r.done || m.done) return m.done && (!r.done || m.done <= r.done) ? 1 : 2; return m.total >= r.total ? 1 : 2; }
}
export { fmt as raceTime, GRID };
