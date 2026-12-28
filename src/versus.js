// Two players, one screen. Each half has its own camera and controls, and plays one of the competitive games.
import * as THREE from 'three';
import { Player } from './physics.js';
import { pads, orbit } from './ui.js';
import { Character } from './characters.js';
import { Boarder, boardModel, RUNS, TOP, FOOT, snowAt } from './board.js';
import { Balance, R as BALL, FALL } from './snowball.js';
import { Fishing } from './fishing.js';
import { ITEMS, TIERS, raceTime } from './race.js';
import { LAPS } from './circuit.js';
import { ground } from './terrain.js';

const $ = id => document.getElementById(id), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), damp = (r, dt) => 1 - Math.exp(-r * dt), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const NAMES = ['Player 1', 'Player 2'], COLS = ['#e2304a', '#2f7de0'];

const KEYS = [
  { left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'], jump: ['Space'], act: ['KeyE'], back: ['KeyR'], run: ['ShiftLeft'], lookL: ['KeyQ'], lookR: ['KeyC'] },
  { left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'], jump: ['Enter', 'NumpadEnter', 'Numpad0'], act: ['Slash', 'NumpadAdd'], back: ['Period', 'NumpadDecimal'], run: ['ShiftRight'], lookL: ['KeyM'], lookR: ['Comma'] },
];
const ALL = new Set(KEYS.flatMap(k => Object.values(k).flat()));
export const LABELS = [{ move: 'WASD', jump: 'Space', act: 'E', back: 'R' }, { move: 'Arrows', jump: 'Enter', act: '/', back: '.' }];
const PAD = { move: 'Left stick', jump: 'A', act: 'X', back: 'Y', pad: true };
// two controllers: one each. One controller: it is player two's, and player one has the keyboard.
const padFor = i => { const all = pads(); return all.length > 1 ? all[i] : i === 1 ? all[0] : null; };

// ---------- the games ----------
// Each has setup(v), update(v, dt, live), cam(v, p, dt), hud(v, p) and, once decided, sets v.result.
const climb = {
  name: 'Tree climb', blurb: 'First to the star wins.', help: k => `${k.move} move, ${k.jump} jump, ${k.back} back to lantern`,
  setup(v) {
    v.h.clearBells(); const L = v.h.L(), side = V(Math.cos(L.startYaw), 0, -Math.sin(L.startYaw));
    for (const p of v.players) { p.body = new Player(); p.shadow = v.add(v.h.blob.clone()); p.shadow.material = v.h.blob.material.clone(); p.body.reset(L.start.clone().addScaledVector(side, p.i ? -1.3 : 1.3), L.startYaw); Object.assign(p, { from: -1, check: 0, best: 0, bells: 0 }); p.look(p.body.pos, L.startYaw, .4); }
  },
  update(v, dt, live) {
    const L = v.h.L(), world = v.h.world;
    for (const p of v.players) {
      const b = p.body, c = p.cv, q = p.pad, s = Math.sin(c.yaw), co = Math.cos(c.yaw);
      const inp = live ? { x: -q.y * s - q.x * co, z: -q.y * co + q.x * s, jump: q.jump, held: q.hold, sprint: q.run } : { x: 0, z: 0, jump: false, held: false, sprint: false };
      if (live && q.back) { const l = L.checks[p.check]; b.reset(l.pos.clone(), L.startYaw); v.h.audio.play('check'); }
      if (Math.hypot(inp.x, inp.z) > .1) b.yaw = Math.atan2(inp.x, inp.z);
      b.update(dt, inp, world);
      for (const e of b.events) { if (e === 'jump') v.h.audio.play('jump'); else if (e === 'bounce') { v.h.audio.play('bounce'); p.ch.squash(5); } else if (e[0] === 'land' && e[1] > 8) { v.h.audio.play('land', .6); v.h.fx.puff(b.pos, 10, 2, .3); } } b.events.length = 0;
      if (live) p.bells += v.h.takeBell(b.pos);
      const on = b.on;
      if (b.grounded && on && on.step >= 0) { p.from = on.step; for (let i = p.check + 1; i < L.checks.length; i++) if (on.step >= L.checks[i].step) { p.check = i; v.say(p, 'Lantern lit'); v.h.audio.play('check'); } if (on.step === L.steps.length - 1 && !v.result) v.win(p.i, 'reached the star'); }
      else if (b.grounded && !on) p.from = -1;
      p.best = Math.max(p.best, b.pos.y - L.start.y);
      // a shadow underneath shows where you will land
      const gy = world.down(b.cands, b.pos.x, b.pos.y + .3, b.pos.z, 3) ?? world.down(world.near(b.pos.x, b.pos.y - 9, b.pos.z, 10, []), b.pos.x, b.pos.y + .2, b.pos.z, 18);
      p.shadow.visible = gy !== null; if (gy !== null) { const h = b.pos.y - gy; p.shadow.position.set(b.pos.x, gy + .03, b.pos.z); p.shadow.scale.setScalar(.45 + Math.min(.35, h * .06)); p.shadow.material.uniforms.a.value = b.grounded ? .34 : .55; }
      p.ch.root.position.copy(b.pos); const sp = Math.hypot(b.vel.x, b.vel.z);
      p.ch.update(dt, { speed: b.mantle ? 0 : sp, grounded: b.grounded || b.coyote > .06, vy: b.vel.y, mantle: !!b.mantle, yaw: b.yaw, wind: b.inWind });
    }
    if (live && v.t > 300 && !v.result) { const [a, b] = v.players; v.win(a.best === b.best ? -1 : a.best > b.best ? 0 : 1, 'climbed highest'); }
  },
  cam(v, p, dt) {
    const L = v.h.L(), b = p.body, n = L.steps[p.from + 1]; let yaw = null;
    if (n && b.grounded && v.t - p.cv.lookT > 1.5) { const e = n.mv ? V().copy(n.mvLocal).applyMatrix4(n.mv.mat) : n.way.length ? n.enter : n.enter.clone().lerp(n.exit, .5); if (Math.hypot(e.x - b.pos.x, e.z - b.pos.z) > 1.4) yaw = Math.atan2(e.x - b.pos.x, e.z - b.pos.z); }
    p.follow(V().copy(b.pos).setY(b.pos.y + 1.2), yaw, .42, 7.5, dt, 2); // looking down a little, to judge the landing
  },
  hud: (v, p) => [`${Math.max(0, Math.round(p.body.pos.y - v.h.L().start.y))} m`, `${p.bells} ${p.bells === 1 ? 'bell' : 'bells'}${p.check ? `  ·  Lantern ${p.check}` : ''}`],
  cleanup(v) { v.h.clearBells(); },
};

const LEGS = RUNS.length, FINISH = FOOT + 14; // the race takes in every run on the mountain
const board = {
  name: 'Snowboard race', blurb: 'All four runs. First to finish wins.', help: k => `${k.pad ? 'Left stick carves, RT speeds up, LT brakes' : `${k.move}: carve, up to speed up, down to brake`}. ${k.jump} to jump and grab`,
  setup(v) {
    this.run = ((this.run ?? -1) + 1) % RUNS.length;
    for (const p of v.players) {
      p.rider = new Boarder(v.h.S.snowTrees); p.leg = 0; p.end = 0; this.drop(v, p);
      p.deck = v.add(new THREE.Mesh(boardModel(COLS[p.i]), v.h.mat)); p.deck.castShadow = true; v.h.poseBoard(p.ch.root, p.deck, p.rider.pos, p.rider.yaw, 0, 0);
    }
  },
  // to the top of this player's next run
  drop(v, p) {
    const r = p.rider, i = (this.run + p.leg) % LEGS, run = RUNS[i], side = p.i ? 3 : -3; r.drop(i);
    r.pos.x += -run.dz * side; r.pos.z += run.dx * side; r.pos.y = snowAt(r.pos.x, r.pos.z); p.look(r.pos, r.yaw, .34);
  },
  update(v, dt, live) {
    for (const p of v.players) {
      const r = p.rider, q = p.pad;
      const ev = !live ? [] : r.update(dt, p.end ? { turn: 0, gas: -1, jump: false, hold: false } : { turn: q.x, gas: q.brake ? -1 : q.gas ? 1 : -q.y, jump: q.jump, hold: q.hold });
      for (const e of ev) {
        if (e === 'jump') v.h.audio.play('jump'); else if (e === 'land') { v.h.audio.play('land', .8); v.h.fx.puff(r.pos, 10, 3, .24); } else if (e === 'bump') v.h.audio.play('hard'); else if (e === 'grind') v.h.audio.play('grind');
        else if (e === 'wipe') { v.h.audio.play('poof'); v.h.fx.puff(r.pos, 40, 6, .7, '#ffffff', 3); v.say(p, 'Wipeout!'); } else if (e.trick) { v.say(p, `${e.trick}  +${e.pts}`); v.h.audio.play('trick'); }
      }
      if (live && !p.end && Math.hypot(r.pos.x, r.pos.z) < FINISH) {
        v.h.audio.play('check');
        if (p.leg < LEGS - 1) { p.leg++; this.drop(v, p); v.say(p, `Run ${p.leg + 1} of ${LEGS}: ${RUNS[r.run].name}`); } else { p.end = v.t; v.say(p, 'Finished'); }
      }
      p.ch.yaw = r.yaw + r.spin + r.slide; v.h.poseBoard(p.ch.root, p.deck, r.pos, p.ch.yaw, r.pitch + r.flip, r.roll);
      p.ch.update(dt, { board: true, grab: r.grab, speed: 0, grounded: r.grounded, vy: r.vy, yaw: p.ch.yaw });
      if (live && r.grounded && r.speed > 3) for (let i = Math.floor(dt * r.speed * (2 + (r.brake + r.skid) * 16) + Math.random()); i > 0; i--) v.h.fx.add(r.pos.x - r.vx / r.speed * .7, r.pos.y + .1, r.pos.z - r.vz / r.speed * .7, -r.vx * .08 + Math.random() * 2 - 1, .6 + Math.random() * 1.8, -r.vz * .08 + Math.random() * 2 - 1, .6, .2 + (r.brake + r.skid) * .25, '#eef3ff', { grow: 1, a: .6, g: 3 });
    }
    // first across the line. Should nobody get there, whoever is furthest down takes it.
    const [a, b] = v.players; if (!live || v.result) return;
    if (a.end || b.end) v.win(a.end && b.end && a.end === b.end ? -1 : a.end && (!b.end || a.end < b.end) ? 0 : 1, `was first to the finish, in ${raceTime(a.end && b.end ? Math.min(a.end, b.end) : a.end || b.end)}`);
    else if (v.t > 240) { const x = this.toGo(a), y = this.toGo(b); v.win(x === y ? -1 : x < y ? 0 : 1, 'got furthest'); }
  },
  cam(v, p, dt) { const r = p.rider; p.follow(V().copy(r.pos).setY(r.pos.y + 1.25), r.speed > 2 && v.t - p.cv.lookT > 1 ? Math.atan2(r.vx, r.vz) : null, .33, 8.5, dt, 3); },
  toGo: p => p.end ? 0 : Math.max(0, Math.hypot(p.rider.pos.x, p.rider.pos.z) - FINISH) + (LEGS - 1 - p.leg) * (TOP - FINISH),
  hud(v, p) { const o = v.players[1 - p.i], mine = this.toGo(p), ahead = p.end || o.end ? p.end && (!o.end || p.end <= o.end) : mine <= this.toGo(o); return [ahead ? '1st' : '2nd', p.end ? `Finished  ${raceTime(p.end)}` : `Run ${p.leg + 1}/${LEGS}  ${Math.round(mine)} m to go  ${raceTime(v.t)}`]; },
};

const race = {
  name: 'Snowmobile Grand Prix', blurb: `${LAPS} laps, drifting, boosts and pickups.`, help: k => `${k.pad ? 'RT accelerates, LT brakes, left stick steers' : `${k.move}: up to accelerate, down to brake`}. Hold ${k.jump} to drift, ${k.act} uses your item`, ownCount: true,
  setup(v) {
    const gp = v.h.gp, sleds = v.h.rides.list.filter(x => x.gp !== undefined); gp.leave(); for (const s of sleds) v.h.rides.park(s);
    gp.enter(sleds[0]); sleds[0].rider = 'me'; gp.start(0, sleds[1]); this.after = 0;
    for (const p of v.players) { p.r = p.i ? gp.duo : gp.me; p.look(p.r.v.pos, p.r.v.yaw, .25); }
  },
  update(v, dt, live) {
    const gp = v.h.gp;
    for (const p of v.players) {
      const r = p.r, s = r.v, q = p.pad; if (v.paused) continue;
      if (q.act) gp.use(r);
      const ev = gp.drive(dt, r.done ? { turn: 0, gas: 0, brake: Math.abs(s.speed) > 1 && s.speed > 0, hold: false } : { turn: q.x, gas: q.gas ? 1 : 0, brake: q.brake, hold: q.hold }, r);
      for (const e of ev) { if (e === 'jump') v.h.audio.play('jump'); else if (e === 'land') { if (r.trick) { r.trick = false; r.boost = Math.max(r.boost, .9); v.h.audio.play('trick'); } v.h.audio.play('land', 1); v.h.fx.puff(s.pos, 18, 4, .5, '#ffffff', 2); p.cv.shake = .3; } else if (e === 'hit') { v.h.audio.play('hit'); p.cv.shake = .3; } }
      v.h.sledSnow(s, dt, p.i);
      v.h.seat(p.ch.root, s); p.ch.root.rotation.y = s.mesh.rotation.y; p.ch.update(dt, { ride: true, speed: 0, grounded: true, vy: 0, yaw: s.mesh.rotation.y }); p.ch.root.rotation.y = s.mesh.rotation.y;
    }
    gp.update(dt, v.paused);
    const [a, b] = v.players.map(p => p.r.done);
    if (a || b) { this.after += dt; if (!v.result && (a && b || this.after > 15)) v.win(a && (!b || a < b) ? 0 : b && (!a || b < a) ? 1 : -1, `in ${raceTime(Math.min(a || 1e9, b || 1e9))}`); }
    v.h.audio.engine(Math.min(1, Math.max(...v.players.map(p => Math.hypot(p.r.v.vx, p.r.v.vz))) / 27));
  },
  cam(v, p, dt) {
    const s = p.r.v, sp = Math.hypot(s.vx, s.vz), move = Math.atan2(s.vx, s.vz), to = sp < 4 ? s.yaw : p.r.stun > 0 ? move : s.yaw + wrap(move - s.yaw) * .6;
    p.follow(V().copy(s.pos).setY(s.pos.y + 1.25), v.t - p.cv.lookT > .8 ? to : null, .25, 7.5, dt, 5); p.fov += ((p.r.boost > 0 ? 70 : 58) - p.fov) * damp(5, dt);
  },
  hud(v, p) { const gp = v.h.gp, r = p.r, o = v.players[1 - p.i].r, ahead = r.done || o.done ? r.done && (!o.done || r.done <= o.done) : r.total >= o.total; return [gp.phase === 'count' ? 'Ready' : ahead ? '1st' : '2nd', `Lap ${Math.min(r.lap, LAPS)}/${LAPS}  ${raceTime(r.done || (gp.phase === 'count' ? 0 : gp.t))}`]; },
  item: p => p.r.item && ITEMS[p.r.item],
  effect: p => p.r.rocket > 0 ? { label: 'Rocket', v: p.r.rocket / 2.2, c: '#ff8a3a', kind: 'rocket' } : p.r.star > 0 ? { label: 'Star', v: p.r.star / 4.5, c: '#ffd35e', kind: 'star' } : p.r.stun > 0 ? { label: 'Spun out', v: p.r.stun / 1.2, c: '#8fd0ff', kind: 'hit' } : p.r.boost > 0 ? { label: 'Boost', v: p.r.boost / 1.5, c: '#6fd0ff', kind: 'boost' } : null,
  news: p => [p.r.noteN, p.r.note],
  meter: p => p.r.drift ? { v: p.r.charge / TIERS[0][0], c: TIERS.find(t => p.r.charge >= t[0])[2] } : null,
  map: true,
  cleanup(v) { v.h.gp.leave(); },
};

const fishing = {
  name: 'Ice fishing', blurb: 'Most centimetres of fish in 90 seconds.', help: k => `${k.jump} casts and strikes. Hold to reel, let go when it pulls`,
  setup(v) {
    this.second ||= new Fishing(v.h.scene, v.h.mat, { still: false });
    for (const p of v.players) {
      const f = p.fish = p.i ? this.second : v.h.fishing, h = p.hole = f.holes[p.i ? 2 : 0]; f.start(h); p.cm = 0; p.n = 0; p.was = false; p.note = 'Cast when ready';
      p.ch.root.position.copy(h.seat).y += .2; p.ch.yaw = h.yaw; p.look(h.seat, h.yaw + .55, .3);
    }
  },
  update(v, dt, live) {
    for (const p of v.players) {
      const held = live && (p.pad.hold || p.pad.actHold), pressed = held && !p.was, f = p.fish; p.was = held;
      if (live && !v.result) for (const e of f.update(dt, pressed, held)) {
        const h = p.hole;
        if (e === 'cast') { v.h.audio.play('throw'); p.note = 'Waiting for a bite'; } else if (e === 'bite') { v.h.audio.play('bell'); v.say(p, 'Bite! Strike now'); } else if (e === 'hook') { v.h.audio.play('bounce'); p.note = 'Reel it in'; } else if (e === 'surge') p.note = 'It pulls! Let go';
        else if (e === 'catch') { const cm = f.last.cm || 10; p.cm += cm; p.n++; p.note = `${f.last.name}, ${cm} cm`; v.h.audio.play('check'); v.h.fx.spark(h.water.clone().setY(h.water.y + 1.4), 36, '#ffd36a', 4); }
        else if (e === 'snap' || e === 'away' || e === 'early') { v.h.audio.play('hard'); p.note = e === 'early' ? 'Too soon' : f.why; }
      }
      else f.pose(dt);
      if (live && f.state === 'reel') p.note = f.pull ? 'It pulls! Let go' : 'Hold to reel';
      p.ch.update(dt, { ride: true, speed: 0, grounded: true, vy: 0, yaw: p.hole.yaw });
    }
    if (live && !v.result && v.t > 90) { const [a, b] = v.players; v.win(a.cm === b.cm ? -1 : a.cm > b.cm ? 0 : 1, `landed ${Math.max(a.cm, b.cm)} cm to ${Math.min(a.cm, b.cm)} cm`); }
  },
  cam(v, p, dt) { p.follow(V().copy(p.hole.seat).setY(p.hole.seat.y + 1), null, .3, 5.8, dt, 2); },
  hud: (v, p) => [`${p.cm} cm`, `${p.note}  (${Math.max(0, Math.ceil(90 - v.t))} s)`],
  meter: p => p.fish.state === 'reel' ? { v: p.fish.progress, c: '#4fbf7a' } : null,
  strain: p => p.fish.state === 'reel' ? { v: p.fish.tension, c: p.fish.tension > .7 ? '#e2304a' : '#ffb02e' } : null,
  cleanup(v) { for (const p of v.players) p.fish.stop(); },
};

const balance = {
  name: 'Snowball balance', blurb: 'Stay on your snowball longest.', help: k => `${k.move} steer toward the way you tip, ${k.jump} hops`,
  setup(v) {
    this.second ||= new Balance(v.h.scene, v.h.mat, v.h.world, v.h.park.at(8, 13));
    for (const p of v.players) {
      const b = p.ball = p.i ? this.second : v.h.balance; b.spin.visible = true; b.reset(); b.mount(b.centre, V()); b.sv = 0; b.time = 0; p.fell = 0; p.stars = 0;
      p.look(b.pos, v.h.L().startYaw, .34); b.feet(p.ch.root.position); p.ch.root.rotation.set(0, p.cv.yaw, 0);
    }
  },
  update(v, dt, live) {
    for (const p of v.players) {
      const b = p.ball, c = p.cv, q = p.pad, s = Math.sin(c.yaw), co = Math.cos(c.yaw), l = b.lean;
      const dir = { x: -q.y * s - q.x * co, z: -q.y * co + q.x * s };
      if (live) for (const e of b.update(dt, b.riding ? dir : { x: 0, z: 0 }, b.riding && q.jump)) {
        if (e === 'boing') v.h.audio.play('bounce'); else if (e === 'bonk') v.h.audio.play('land', .7); else if (e === 'star') { p.stars++; v.h.audio.play('check'); v.h.fx.spark(b.feet(V()).setY(b.pos.y + 2), 26, '#ffd36a', 4); }
        else if (e === 'fall') { p.fell = v.t; v.say(p, 'Tumbled off!'); v.h.audio.play('poof'); const out = V(l.x, 0, l.z).normalize(), at = b.centre.addScaledVector(out, BALL + .75); at.y = ground(at.x, at.z); p.ch.root.position.copy(at); p.ch.root.rotation.set(0, Math.atan2(-out.x, -out.z), 0); p.ch.yaw = p.ch.root.rotation.y; v.h.fx.puff(at, 24, 4, .4); }
      }
      if (b.riding) { if (Math.hypot(b.vel.x, b.vel.z) > .4) p.ch.yaw = Math.atan2(b.vel.x, b.vel.z); b.feet(p.ch.root.position); const f = [Math.sin(p.ch.yaw), Math.cos(p.ch.yaw)], y = p.ch.yaw; p.ch.update(dt, { speed: Math.hypot(b.vel.x, b.vel.z) > .3 ? 3 : 0, grounded: true, vy: 0, yaw: y }); p.ch.root.rotation.set(l.x * f[0] + l.z * f[1], y, -(l.x * f[1] - l.z * f[0]), 'YXZ'); }
      else p.ch.update(dt, { speed: 0, grounded: true, vy: 0, yaw: p.ch.yaw });
    }
    const [a, b] = v.players; if (!live || v.result) return;
    if (a.fell || b.fell) v.win(a.fell && b.fell ? (a.fell === b.fell ? -1 : a.fell > b.fell ? 0 : 1) : a.fell ? 1 : 0, 'stayed on longest');
    else if (v.t > 90) v.win(a.stars === b.stars ? -1 : a.stars > b.stars ? 0 : 1, 'collected the most stars');
  },
  cam(v, p, dt) { const b = p.ball; p.follow(V(b.pos.x, ground(b.pos.x, b.pos.z) + BALL * 2 + .3, b.pos.z), null, .34, 7.5, dt, 2); },
  hud: (v, p) => [raceTime(p.fell || v.t), `${p.stars} stars`],
  meter: p => p.ball.riding ? { v: Math.hypot(p.ball.lean.x, p.ball.lean.z) / FALL, c: Math.hypot(p.ball.lean.x, p.ball.lean.z) > FALL * .65 ? '#e2304a' : '#4fbf7a' } : null,
  cleanup(v) { for (const p of v.players) p.ball.reset(); this.second.spin.visible = false; this.second.col.y = -999; this.second.col.inv[7] = 999; },
};

export const GAMES = { race, climb, board, fishing, balance };

// ---------- the screen, shared ----------
export class Versus {
  // h: {scene, world, L(), S, mat, fx, audio, rides, gp, fishing, balance, park, seat, poseBoard, sledSnow, renderer, post, pr(), light(focus), drawMap(ctx, dots), chars()}
  constructor(h) {
    this.h = h; this.game = null; this.keys = new Set(); this.hit = new Set(); this.padWas = [{}, {}]; this.extra = [];
    addEventListener('keydown', e => {
      if (!this.game || this.paused || this.over) return;
      if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) this.pause(true); return; }
      if (ALL.has(e.code)) { e.preventDefault(); this.keys.add(e.code); if (!e.repeat) this.hit.add(e.code); }
    });
    addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => this.keys.clear());
    this.map = $('vs-map').getContext('2d');
  }
  add(o) { this.h.scene.add(o); this.extra.push(o); return o; }
  start(id) {
    this.stop(); const game = this.game = GAMES[id]; this.id = id;
    const [a, b] = this.h.chars();
    this.players = [a, b].map((c, i) => this.player(i, c));
    Object.assign(this, { t: 0, count: game.ownCount ? 0 : 3.4, result: null, over: false, paused: false, endT: 0, cd: 9 }); this.keys.clear(); this.hit.clear();
    game.setup(this); for (const p of this.players) p.newsN = 0;
    for (const i of [0, 1]) { const el = $('vs' + i); el.querySelector('.vs-name').textContent = NAMES[i]; el.querySelector('.vs-help').style.opacity = 1; el.querySelector('.vs-say').textContent = ''; }
    $('vs-map').hidden = !game.map; $('vs').classList.add('on'); $('vspause').classList.remove('on'); $('vsend').classList.remove('on');
    for (const p of this.players) game.cam(this, p, 1);
    this.update(1 / 60);
  }
  player(i, c) {
    const v = this, ch = new Character(c.id, c.accent); this.add(ch.root); ch.root.rotation.order = 'YXZ';
    const p = {
      i, cam: new THREE.PerspectiveCamera(58, 1, .12, 5200), cv: { yaw: 0, pitch: .25, pos: V(), d: 7, peek: 0, lookT: -9, shake: 0 }, fov: 58, pad: {}, sayT: 0,
      look(at, yaw, pitch) { this.cv.pos.copy(at); this.cv.pos.y += 1.2; this.cv.yaw = yaw; this.cv.pitch = pitch; this.cv.lookT = -9; this.cv.peek = 0; this.cv.d = 7; },
      // chase camera: eases to the wanted heading, and rises over anything in the way
      follow(at, yaw, pitch, dist, dt, rate) {
        const c = this.cv, world = v.h.world; c.pos.lerp(at, damp(12, dt)); if (yaw !== null) c.yaw += wrap(yaw - c.yaw) * damp(rate, dt); c.pitch += (pitch - c.pitch) * damp(1.5, dt);
        const near = world.near(c.pos.x, c.pos.y, c.pos.z, dist + 1, []).filter(q => !q.soft && world.dist([q], c.pos.x, c.pos.y, c.pos.z) > .25), dir = V(), aim = q => dir.set(-Math.sin(c.yaw) * Math.cos(q), Math.sin(q), -Math.cos(c.yaw) * Math.cos(q)), need = Math.min(3.2, dist);
        let base = c.pitch; if (Math.hypot(c.pos.x, c.pos.z) > 150) base = Math.max(base, Math.min(1.1, Math.atan2(ground(c.pos.x - Math.sin(c.yaw) * dist, c.pos.z - Math.cos(c.yaw) * dist) - c.pos.y + 1.25, dist) + .16));
        let up = 0, most = 0; for (const u of [0, .25, .5, .75, 1]) { const h = world.ray(near, c.pos, aim(Math.min(1.35, base + u)), dist, .22); if (h > most + .1) { most = h; up = u; } if (h >= need) break; }
        c.peek += (up - c.peek) * damp(up > c.peek ? 9 : 2.5, dt); const hit = Math.max(need, world.ray(near, c.pos, aim(Math.min(1.35, base + c.peek)), dist, .22)); c.d += (hit - c.d) * damp(hit < c.d ? 26 : 4, dt);
        this.cam.position.copy(c.pos).addScaledVector(dir, c.d); c.shake *= Math.exp(-6 * dt); this.cam.position.y += Math.sin(v.t * 60) * c.shake * .16; this.cam.lookAt(c.pos.x, c.pos.y + .25, c.pos.z);
      },
    };
    p.ch = ch; return p;
  }
  say(p, text) { const el = $('vs' + p.i).querySelector('.vs-say'); el.textContent = text; p.sayT = this.t + 2.4; }
  win(i, why) {
    if (this.result) return; this.result = { i, why }; this.h.audio.play('win'); this.endT = 0;
    if (i >= 0) { const p = this.players[i]; this.h.fx.spark(V().copy(p.ch.root.position).setY(p.ch.root.position.y + 2), 60, '#ffd36a', 6); p.ch.play(3); }
    const k = `${i < 0 ? 'A draw' : NAMES[i] + ' wins'}`; $('vs-title').textContent = k; $('vs-why').textContent = i < 0 ? 'Nothing between you.' : `${NAMES[i]} ${why}.`;
  }
  pause(on) { if (!this.game || this.over) return; this.paused = on; $('vspause').classList.toggle('on', on); this.keys.clear(); if (on) this.h.audio.engine(null); }
  again() { this.start(this.id); }
  stop() {
    if (!this.game) return; this.game.cleanup?.(this); this.game = null;
    for (const o of this.extra) this.h.scene.remove(o); this.extra.length = 0; this.players = [];
    this.h.audio.engine(null); this.h.count(''); for (const id of ['vs', 'vspause', 'vsend']) $(id).classList.remove('on');
  }
  // keys and controllers into one little pad per player
  input(dt, frozen) {
    const dz = x => Math.abs(x) < .18 ? 0 : x;
    for (const p of this.players) {
      const k = KEYS[p.i], held = n => k[n].some(c => this.keys.has(c)), tap = n => k[n].some(c => this.hit.has(c));
      const g = padFor(p.i), was = this.padWas[p.i], b = n => !!g?.buttons[n]?.pressed, edge = n => b(n) && !was[n];
      let x = held('right') - held('left'), y = held('down') - held('up');
      if (g && (dz(g.axes[0]) || dz(g.axes[1]))) { x = dz(g.axes[0]); y = dz(g.axes[1]); }
      const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
      const turn = orbit(p.turn ||= { x: 0, y: 0 }, frozen ? 0 : g?.axes[2], 0, dt), look = (held('lookR') - held('lookL')) * 2.2 + turn.x * 2.4; if (look && !frozen) { p.cv.yaw -= look * dt; p.cv.lookT = this.t; }
      Object.assign(p.pad, { x, y, jump: tap('jump') || edge(0), hold: held('jump') || b(0), act: tap('act') || edge(2) || edge(4), actHold: held('act') || b(2), back: tap('back') || edge(3), run: held('run') || b(7) || b(1), gas: y < -.25 || b(7), brake: y > .6 || b(6) });
      if (edge(9) && !this.paused && !this.over) this.pause(true);
      if (g) g.buttons.forEach((q, n) => was[n] = q.pressed);
    }
    this.hit.clear();
  }
  update(dt) {
    if (!this.game) return; const game = this.game; this.input(dt, this.paused);
    if (this.paused) return;
    let live = true;
    if (this.count > 0) {
      this.count -= dt; live = this.count <= 0; const n = Math.ceil(this.count);
      if (live) { this.h.count('Go!', 'go'); this.count = 0; } else if (n !== this.cd && n < 4) { this.cd = n; this.h.count(String(n), 'count'); }
    }
    if (live) this.t += dt;
    game.update(this, dt, live);
    for (const p of this.players) game.cam(this, p, dt);
    if (this.result && !this.over) { this.endT += dt; if (this.endT > 2.6) { this.over = true; $('vsend').classList.add('on'); this.h.audio.engine(null); } }
    this.hud();
  }
  hud() {
    const g = this.game;
    for (const p of this.players) {
      const el = $('vs' + p.i), [big, small] = g.hud(this, p), set = (c, t) => { const n = el.querySelector(c); if (n.textContent !== t) n.textContent = t; };
      const keys = padFor(p.i) ? PAD : LABELS[p.i]; set('.vs-big', big); set('.vs-sub', small); set('.vs-help', g.help(keys)); if (this.t > p.sayT) set('.vs-say', ''); if (this.t > 8) el.querySelector('.vs-help').style.opacity = 0;
      const item = g.item?.(p), box = el.querySelector('.vs-item'); box.hidden = !item; if (item) { set('.vs-item b', item[0]); set('.vs-item span', item[1]); set('.vs-item kbd', `Press ${keys.act}`); }
      const e = g.effect?.(p), bar = el.querySelector('.vs-fx'); bar.hidden = !e; if (e) { set('.vs-fx span', e.label); bar.querySelector('i').style.cssText = `width:${clamp(e.v, 0, 1) * 100}%;background:${e.c}`; } el.dataset.fx = e?.kind || '';
      const n = g.news?.(p); if (n && n[0] !== p.newsN) { p.newsN = n[0]; if (n[1]) this.say(p, n[1]); }
      for (const [c, fn] of [['.vs-bar', g.meter], ['.vs-strain', g.strain]]) { const m = fn?.(p), bar = el.querySelector(c); bar.style.opacity = m ? 1 : 0; if (m) bar.firstChild.style.cssText = `width:${clamp(m.v, 0, 1) * 100}%;background:${m.c}`; }
    }
    if (g.map) this.h.drawMap(this.map, this.players.map(p => [p.r.v.pos, COLS[p.i]]));
  }
  // one pass per player, each into its own half
  render() {
    const { renderer, post } = this.h, W = innerWidth, H = innerHeight, side = W >= H, w = side ? W / 2 : W, h = side ? H : H / 2, pr = this.h.pr(), was = [post.cam, post.rp.camera];
    $('vs').classList.toggle('tall', !side);
    post.size(Math.floor(w), Math.floor(h), pr); renderer.setScissorTest(true);
    this.players.forEach((p, i) => {
      const x = Math.floor((side ? i * w : 0) * pr), y = Math.floor((side ? 0 : (1 - i) * h) * pr);
      renderer.setViewport(x, y, Math.floor(w * pr), Math.floor(h * pr)); renderer.setScissor(x, y, Math.floor(w * pr), Math.floor(h * pr));
      p.cam.aspect = w / h; p.cam.fov = p.fov; p.cam.updateProjectionMatrix(); p.cam.updateMatrixWorld(); this.h.light(p.cv.pos, p.cam); post.cam = post.rp.camera = p.cam; post.render(.016);
    });
    [post.cam, post.rp.camera] = was; renderer.setScissorTest(false); renderer.setViewport(0, 0, Math.floor(W * pr), Math.floor(H * pr)); post.size(W, H, pr);
  }
}