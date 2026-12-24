// Avalanche Run: an off-piste snowmobile race down its own mountain. It has its own scene, so the climb is never touched.
import * as THREE from 'three';
import { Kit, PAT, rng } from './kit.js';
import { noise } from './terrain.js';
import { surface, skyDome, snowfall, glows, U, light, setProgress } from './materials.js';
import { Particles } from './fx.js';
import { sledModel } from './rides.js';
import { Character } from './characters.js';

export const LENGTH = 1900;
const PI = Math.PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const nc = o => ({ ...o, nc: 1 }), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// the clean line through the trees; obstacles never stand on it
export const line = z => (22 * Math.sin(z / 140) + 11 * Math.sin(z / 61)) * ss(40, 200, z);

export class Avalanche {
  constructor() {
    const R = rng(2412), scene = this.scene = new THREE.Scene(), mat = this.mat = surface();
    this.kickers = []; for (let z = 260; z < LENGTH - 150; z += 190 + R() * 70) this.kickers.push({ x: line(z), z });
    this.sun = new THREE.DirectionalLight('#fff', 3); this.sun.castShadow = true; Object.assign(this.sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 320 }); this.sun.shadow.bias = -.0005; this.sun.shadow.normalBias = .08; this.sun.shadow.mapSize.set(2048, 2048);
    this.hemi = new THREE.HemisphereLight('#fff', '#fff', 1); scene.add(this.sun, this.sun.target, this.hemi);
    this.sky = skyDome(); this.flakes = snowfall(1800); this.fx = new Particles(1600); scene.add(this.sky, this.flakes, this.fx.o);
    this.terrain();
    // forest and rocks
    const tree = (seg, tiers) => { const p = new Kit(); p.cyl(.16, 1, nc({ c: '#4a2f22', c2: '#3a2417', p: PAT.wood, seg: 6 }), [0, .4, 0]); for (let i = 0; i < tiers; i++) { const t = i / tiers; p.mesh(new THREE.ConeGeometry(1.35 * (1 - t * .78), 5.2 / tiers + .75, seg, 1), nc({ c: '#25785a', c2: '#0e3f33', p: PAT.needle, r: .95, s: .9 }), [0, 1.2 + t * 4.7, 0], [0, i * .7, 0]); } return p.geometry(); };
    const rock = new Kit(); rock.mesh(new THREE.IcosahedronGeometry(1, 1), nc({ c: '#77718a', c2: '#4f4a62', p: PAT.stone, r: .9, s: 1 }), [0, .35, 0], [0, 0, 0], [1.2, .85, 1]);
    this.obstacles = []; const trees = [], rocks = [], scenery = [];
    const put = (list, x, z, s, sy = s) => list.push(new THREE.Matrix4().compose(V(x, this.ground(x, z) - .25, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, R() * 6, 0)), V(s, sy, s)));
    for (let z = 75; z < LENGTH - 45; z += 2.7 - 1.2 * (z / LENGTH)) {
      const x = (R() - .5) * 112; if (Math.abs(x - line(z)) < 7 || this.kickers.some(k => z > k.z - 18 && z < k.z + 30 && Math.abs(x - k.x) < 12)) continue;
      if (R() < .2) { const s = .8 + R() * .7; put(rocks, x, z, s); this.obstacles.push({ x, z, r: s * 1.05, h: s * 1.1 }); }
      else { const s = .9 + R() * .9; put(trees, x, z, s, s * (1.1 + R() * .4)); this.obstacles.push({ x, z, r: s * .6, h: s * 6 }); }
    }
    for (let i = 0; i < 2600; i++) { const z = R() * (LENGTH + 500) - 120, x = (R() < .5 ? -1 : 1) * (58 + R() * R() * 150), s = 1.2 + R() * 1.8; put(scenery, x, z, s, s * (1.1 + R() * .5)); }
    this.buckets = new Map(); for (const o of this.obstacles) { const k = Math.floor(o.z / 12); (this.buckets.get(k) || this.buckets.set(k, []).get(k)).push(o); }
    const inst = (g, l, shadow) => { for (let j = 0; j < 10; j++) { const part = l.filter(m => clamp(Math.floor(m.elements[14] / LENGTH * 10), 0, 9) === j); if (!part.length) continue; const im = new THREE.InstancedMesh(g, mat, part.length); part.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = shadow; im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im); } };
    inst(tree(12, 5), trees, true); inst(rock.geometry(), rocks, true); inst(tree(6, 3), scenery, false);
    // golden bells: each one tops up the turbo
    this.bells = []; for (let z = 110, i = 0; z < LENGTH - 80; z += 34, i++) { const x = line(z) + (i % 5 === 4 ? (R() < .5 ? -13 : 13) : Math.sin(i * 1.7) * 3.5); this.bells.push({ x, z, y: this.ground(x, z) + 1, got: false }); }
    const bk = new Kit(); bk.cyl(.42, .5, nc({ c: '#ffc24a', m: 1, r: .22, e: .35, rt: .24, s: 0 })); bk.sph(.25, nc({ c: '#ffc24a', m: 1, r: .22, e: .35, s: 0 }), [0, .25, 0]); bk.sph(.11, nc({ c: '#d31f3c', r: .3, s: 0 }), [0, -.3, 0]);
    this.bellM = new THREE.InstancedMesh(bk.geometry(), mat, this.bells.length); this.bellM.frustumCulled = false; scene.add(this.bellM);
    // flags marking the line, and the finish arch
    const fk = new Kit(), lights = []; for (let z = 40, i = 0; z < LENGTH - 30; z += 55, i++) { const s = i % 2 ? 1 : -1, x = line(z) + s * 6.5, y = this.ground(x, z); fk.cyl(.06, 2.6, nc({ c: '#2b2f45', s: 0 }), [x, y + 1.3, z]); fk.box([.9, .55, .06], nc({ c: s > 0 ? '#d31f3c' : '#1f7d4c', s: 0 }), [x - s * .45, y + 2.3, z]); lights.push({ p: V(x, y + 2.7, z), c: new THREE.Color('#ffd27a'), s: .7 }); }
    for (const z of [8, LENGTH]) { const cx = line(z); for (const s of [-1, 1]) fk.cyl(.45, 9, nc({ c: '#d31f3c', c2: '#ffffff', p: PAT.candy, k: .8, r: .3, s: .2 }), [cx + s * 9, this.ground(cx + s * 9, z) + 4.2, z]); const top = this.ground(cx, z) + 8.2; fk.box([19, .7, .5], nc({ c: '#1f7d4c', c2: '#0f4a30', p: PAT.needle }), [cx, top, z]); for (let i = 0; i <= 24; i++) lights.push({ p: V(cx - 9 + i * .75, top - .5, z - .3), c: new THREE.Color(['#ff5a4a', '#ffd06a', '#63e08a', '#6aa8ff'][i % 4]), s: .5 }); }
    const fm = new THREE.Mesh(fk.geometry(), mat); fm.castShadow = true; scene.add(fm, glows(lights));
    // the avalanche: a rolling wall of snow boulders
    const sk = new Kit(); sk.mesh(new THREE.IcosahedronGeometry(1, 2), nc({ c: '#f4f6ff', c2: '#c9d3f2', p: PAT.puff, r: 1, s: 1 }));
    this.wall = new THREE.InstancedMesh(sk.geometry(), mat, 520); this.wall.frustumCulled = false; scene.add(this.wall);
    this.lumps = Array.from({ length: 520 }, (_, i) => { const d = Math.pow(R(), 1.3) * 44; return { x: (R() - .5) * 150, d, s: 1.3 + R() * 2.6 + d * .09, h: R(), p: R() * 6.3, w: 1.5 + R() * 3 }; });
    this.sledGeo = sledModel('#d31f3c'); this.sled = new THREE.Mesh(this.sledGeo, mat); this.sled.castShadow = true; this.sled.rotation.order = 'YXZ'; scene.add(this.sled);
    this.ghosts = new Map(); this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.cam = V(); this.look = V();
  }
  ground(x, z) {
    let h = 620 - z * .3 + (noise(x * .11 + 3, z * .11) - .5) * 1.1 + (noise(x * .028, z * .028 + 9) - .5) * 5 + Math.sin(z / 47) * 1.6;
    const ax = Math.abs(x); if (ax > 48) h += Math.pow(ax - 48, 1.25) * .3; if (ax > 130) h += ss(130, 330, ax) * (40 + 170 * noise(x * .012 + 5, z * .008));
    if (z > LENGTH) h += ss(LENGTH, LENGTH + 160, z) * (z - LENGTH) * .27; // flatten out past the finish
    for (const k of this.kickers) { const d = z - (k.z - 10); if (d > 0 && d < 10 && Math.abs(x - k.x) < 5) h += 2.4 * Math.pow(d / 10, 1.6) * (1 - ss(3.2, 5, Math.abs(x - k.x))); }
    return h;
  }
  terrain() {
    const xs = []; for (let x = -420; x < -60; x += 18) xs.push(x); for (let x = -60; x < 60; x += 1.5) xs.push(x); for (let x = 60; x <= 420; x += 18) xs.push(x);
    const DZ = 2.5, n = 112; // rows per chunk
    for (let z0 = -140; z0 < LENGTH + 500; z0 += n * DZ) {
      const pos = [], idx = []; for (let j = 0; j <= n; j++) for (const x of xs) pos.push(x, this.ground(x, z0 + j * DZ), z0 + j * DZ);
      const w = xs.length; for (let j = 0; j < n; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i; idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      const k = new Kit(); k.mesh(g, nc({ c: '#f6f8ff', c2: '#dfe6fb', p: PAT.puff, k: .35, r: .92, s: 1 })); const m = new THREE.Mesh(k.geometry(), this.mat); m.receiveShadow = true; this.scene.add(m);
    }
  }
  start(char, accent, env) {
    this.scene.environment = env;
    if (this.hero) this.scene.remove(this.hero.root); this.hero = new Character(char, accent); this.hero.root.rotation.order = 'YXZ'; this.scene.add(this.hero.root);
    for (const g of this.ghosts.values()) this.scene.remove(g.sled, g.ch.root); this.ghosts.clear();
    Object.assign(this, { x: 0, z: 14, yaw: 0, v: 9, y: this.ground(0, 14), vy: 0, air: 0, boost: .5, stun: 0, safe: 0, t: 0, wait: 3, front: -24, score: 0, state: 'count', shake: 0, roll: 0 });
    this.gy = this.y; for (const b of this.bells) b.got = false; this.cam.set(0, this.y + 4.5, 4); this.look.set(0, this.y, 24); this.update(0, {});
  }
  get gap() { return this.z - this.front; }
  // c: {gas, turn, boost, jump, back}
  update(dt, c) {
    const ev = [], counting = this.wait > 0;
    if (counting) { const n = Math.ceil(this.wait); this.wait -= dt; if (this.wait <= 0) { this.state = 'run'; ev.push('go'); } else if (Math.ceil(this.wait) !== n) ev.push('tick'); }
    else {
      const run = this.state === 'run'; if (run) this.t += dt;
      this.stun = Math.max(0, this.stun - dt); this.safe = Math.max(0, this.safe - dt);
      const turbo = run && c.boost && this.boost > 0 && !this.stun; if (turbo) this.boost = Math.max(0, this.boost - dt * .3);
      if (run) {
        const grounded = !this.air;
        if (grounded) { this.v += (9 * Math.cos(this.yaw) + (this.stun ? 0 : (c.gas > .1 ? 5 * c.gas : c.gas < -.1 ? 17 * c.gas : 0)) + (turbo ? 13 : 0) - .0156 * this.v * this.v) * dt; }
        const turn = this.stun ? 0 : c.turn || 0; this.yaw = clamp(this.yaw - turn * (grounded ? 1.8 : .7) * dt, -1.15, 1.15); if (!turn) this.yaw -= this.yaw * Math.min(1, dt * .9);
        this.roll += (turn * .28 - this.roll) * Math.min(1, dt * 6); this.v = Math.max(5, this.v);
      } else this.v = Math.max(0, this.v - dt * (this.state === 'won' ? 14 : 60));
      this.x += Math.sin(this.yaw) * this.v * dt; this.z += Math.cos(this.yaw) * this.v * dt;
      if (Math.abs(this.x) > 57) { this.x = Math.sign(this.x) * 57; this.yaw *= .5; }
      // hop, and fly off the kickers
      const gy = this.ground(this.x, this.z), rate = clamp((gy - this.gy) / Math.max(dt, 1e-3), -18, 14); this.gy = gy; this.vy -= 24 * dt; const ny = this.y + this.vy * dt;
      if (ny <= gy + .03 || (!this.air && ny - gy < .22)) { if (this.air > .55 && run) { this.boost = Math.min(1, this.boost + .25); ev.push('bigair'); } else if (this.air > .2) ev.push('land'); this.y = gy; this.vy = rate; this.air = 0; }
      else { this.y = ny; this.air += dt; }
      if (c.jump && !this.air && run && !this.stun) { this.vy = Math.max(0, rate) + 8; this.y += .25; this.air = dt; ev.push('jump'); }
      if (run && !this.safe) for (let k = Math.floor(this.z / 12) - 1; k <= Math.floor(this.z / 12) + 1; k++) for (const o of this.buckets.get(k) || []) {
        if (this.safe) break; const dx = this.x - o.x, dz = this.z - o.z; if (Math.hypot(dx, dz) > o.r + .75 || this.y > this.ground(o.x, o.z) + o.h) continue;
        this.v *= .3; this.stun = .45; this.safe = 1.3; this.yaw = clamp((dx >= 0 ? .55 : -.55), -1.15, 1.15); this.x = o.x + (dx >= 0 ? 1 : -1) * (o.r + .9); this.shake = .8; ev.push('crash');
      }
      for (const b of this.bells) if (!b.got && Math.abs(b.z - this.z) < 2 && Math.abs(b.x - this.x) < 2 && Math.abs(b.y - this.y - .6) < 2.6) { b.got = true; this.score++; this.boost = Math.min(1, this.boost + .18); ev.push('bell'); this.fx.spark(V(b.x, b.y, b.z), 18); }
      // the avalanche gathers speed, and never falls hopelessly far behind
      if (run) { this.front += (22 + Math.min(7, this.t * .15) + Math.max(0, this.gap - 42) * .7) * dt; if (this.gap < 1.5) { this.state = 'lost'; ev.push('caught'); } else if (this.z >= LENGTH) { this.state = 'won'; ev.push('won'); } }
      else if (this.state === 'lost') this.front += 22 * dt; else this.front = Math.min(this.front + 16 * dt, LENGTH - 22);
      // snow thrown off the track
      if (!this.air && this.v > 6) for (const s of [-.5, .5]) if (Math.random() < dt * this.v * 1.6) this.fx.add(this.x - Math.sin(this.yaw) * 1.2 + Math.cos(this.yaw) * s, this.y + .2, this.z - Math.cos(this.yaw) * 1.2 - Math.sin(this.yaw) * s, s * 3 + this.roll * 6, 1.5 + Math.random() * 2, this.v * .45, .45, .18 + this.v * .006, '#eef2ff', { grow: .6, a: .45, g: 6 });
      if (turbo) this.fx.add(this.x - Math.sin(this.yaw) * 1.4, this.y + .5, this.z - Math.cos(this.yaw) * 1.4, (Math.random() - .5) * 2, 1, this.v * .6, .25, .3, '#ffb03a', { add: 1, k: 2, a: 1 });
    }
    this.place(dt, c); return ev;
  }
  place(dt, c) {
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), pitch = this.air ? clamp(-this.vy * .03, -.45, .45) : -Math.atan2(this.ground(this.x + fx, this.z + fz) - this.ground(this.x - fx, this.z - fz), 2);
    this.pitch = (this.pitch ?? pitch) + (pitch - (this.pitch ?? pitch)) * Math.min(1, dt * 12);
    this.sled.position.set(this.x, this.y, this.z); this.sled.rotation.set(this.pitch, this.yaw, this.roll);
    this.hero.root.position.set(this.x - fx * .35, this.y + .5, this.z - fz * .35); this.hero.root.rotation.set(this.pitch, 0, this.roll); this.hero.update(dt, { ride: true, speed: 0, grounded: true, vy: 0, yaw: this.yaw });
    this.hero.root.visible = this.sled.visible = !(this.state === 'lost' && this.gap < -3);
    // wall of snow
    const T = performance.now() / 1000;
    this.lumps.forEach((l, i) => { const z = this.front - l.d + Math.sin(T * l.w + l.p) * 1.4, x = l.x + Math.sin(T * .7 + l.p) * 2, up = l.h * (2.5 + l.d * .28) + Math.abs(Math.sin(T * l.w * 1.3 + l.p)) * 1.8; this.q.setFromEuler(new THREE.Euler(T * l.w + l.p, l.p, 0)); this.m.compose(V(x, this.ground(x, z) + up - l.s * .25, z), this.q, V(l.s, l.s * .85, l.s)); this.wall.setMatrixAt(i, this.m); });
    this.wall.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < Math.min(6, dt * 200); i++) { const x = this.x + (Math.random() - .5) * 90, z = this.front + Math.random() * 3; this.fx.add(x, this.ground(x, z) + 1 + Math.random() * 6, z, (Math.random() - .5) * 6, 3 + Math.random() * 7, 12 + Math.random() * 14, 1.1, 1.6 + Math.random() * 2.4, '#e9eeff', { grow: 1.4, a: .45, g: 7 }); }
    this.bells.forEach((b, i) => { this.m.makeRotationY(T * 2 + i).setPosition(b.x, b.y + Math.sin(T * 3 + i) * .12, b.z); if (b.got) this.m.scale(V()); this.bellM.setMatrixAt(i, this.m); }); this.bellM.instanceMatrix.needsUpdate = true;
    this.fx.update(dt);
  }
  camera(cam, dt, back) {
    const s = Math.sin(this.yaw * .6), k = Math.cos(this.yaw * .6), d = back ? -9 : 8.5, portrait = cam.aspect < 1 ? 1.35 : 1;
    const want = V(this.x - s * d * portrait, this.y + (back ? 3.2 : 4.1) * portrait, this.z - k * d * portrait); want.y = Math.max(want.y, this.ground(want.x, want.z) + 2);
    if (this.state === 'lost') { want.set(this.x + 11, this.ground(this.x + 11, this.z + 16) + 8, this.z + 16); }
    const a = dt ? 1 - Math.exp(-9 * dt) : 1; this.cam.lerp(want, a); this.cam.z = want.z + (this.cam.z - want.z) * (this.state === 'lost' ? 1 : .15); this.look.lerp(V(this.x + s * (back ? -12 : 7), this.y + (back ? 2 : .4), this.z + (back ? -12 : 8)), dt ? 1 - Math.exp(-14 * dt) : 1);
    this.shake *= Math.exp(-5 * dt); const rumble = Math.max(this.shake, clamp((38 - this.gap) / 38, 0, 1) * .5);
    cam.position.copy(this.cam); cam.position.x += Math.sin(this.t * 53) * rumble * .25; cam.position.y += Math.sin(this.t * 71) * rumble * .25; cam.lookAt(this.look);
    cam.fov = 60 + clamp((this.v - 18) * .8, 0, 20); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    // light and weather follow the rider
    setProgress(.07); this.sun.color.copy(light.color); this.sun.intensity = light.i; this.hemi.color.copy(light.hs); this.hemi.groundColor.copy(light.hg); this.hemi.intensity = light.hi;
    this.sun.target.position.set(this.x, this.y, this.z); this.sun.position.copy(this.sun.target.position).addScaledVector(light.dir, 130); this.sky.position.copy(cam.position);
  }
  // friends racing alongside: seen, not solid
  ghost(id, d, o) {
    let g = this.ghosts.get(id);
    if (!g) { g = { sled: new THREE.Mesh(sledModel(['#1f7d4c', '#2f7fe0', '#ff8a24', '#8c6bd6', '#19a7a0'][this.ghosts.size % 5]), this.mat), ch: new Character(o.char, o.accent) }; g.sled.rotation.order = g.ch.root.rotation.order = 'YXZ'; this.scene.add(g.sled, g.ch.root); this.ghosts.set(id, g); g.pos = V(d[0], d[1], d[2]); }
    g.to = V(d[0], d[1], d[2]); g.yaw = d[3];
  }
  dropGhost(id) { const g = this.ghosts.get(id); if (g) { this.scene.remove(g.sled, g.ch.root); this.ghosts.delete(id); } }
  moveGhosts(dt) { for (const g of this.ghosts.values()) { g.pos.lerp(g.to, 1 - Math.exp(-12 * dt)); g.sled.position.copy(g.pos); g.sled.rotation.set(0, g.yaw, 0); g.ch.root.position.set(g.pos.x - Math.sin(g.yaw) * .35, g.pos.y + .5, g.pos.z - Math.cos(g.yaw) * .35); g.ch.update(dt, { ride: true, speed: 0, grounded: true, vy: 0, yaw: g.yaw }); } }
}

// the gate in the village: ride through it to start a run
export function gate(pos, yaw, mat) {
  const k = new Kit(); for (const s of [-1, 1]) { k.cyl(.28, 4.6, nc({ c: '#d31f3c', c2: '#ffffff', p: PAT.candy, r: .3, s: .2 }), [s * 2.6, 2.3, 0]); k.sph(.34, nc({ c: '#ffc24a', m: 1, r: .25, s: .6 }), [s * 2.6, 4.75, 0]); }
  const c = document.createElement('canvas'); c.width = 1024; c.height = 192; const x = c.getContext('2d'); const paint = () => { x.fillStyle = '#a90f2c'; x.fillRect(0, 0, 1024, 192); x.strokeStyle = '#ffdf9a'; x.lineWidth = 12; x.strokeRect(10, 10, 1004, 172); x.fillStyle = '#fff'; x.font = '104px "Lilita One", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('AVALANCHE RUN', 512, 102); };
  paint(); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; document.fonts?.load('104px "Lilita One"').then(() => { paint(); tex.needsUpdate = true; }).catch(() => { });
  const g = new THREE.Group(); g.position.copy(pos); g.rotation.y = yaw; const posts = new THREE.Mesh(k.geometry(), mat); posts.castShadow = true; g.add(posts);
  for (const [z, r] of [[-.04, PI], [.04, 0]]) { const sign = new THREE.Mesh(new THREE.PlaneGeometry(5, .94), new THREE.MeshBasicMaterial({ map: tex, color: '#cfcfcf' })); sign.position.set(0, 4, z); sign.rotation.y = r; g.add(sign); }
  return g;
}
