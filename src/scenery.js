// Valley, mountains, village, forest, the Everpine, and level meshes.
import * as THREE from 'three';
import { Kit, PAT, rigid, rng } from './kit.js';
import { ground, LAKE, SUN_AZ, noise } from './terrain.js';
import { C, pine, treeR, reindeer } from './level.js';
import { surface, clouds, glows, glass, U } from './materials.js';
import { house } from './homes.js';

const vr = (y, HT) => { const base = Math.log(1 + (HT - y) / 60) * 5.2, f = base - Math.floor(base); return treeR(y, HT) * (.66 + .34 * f * f) - .6; }; // skirts: each tier flares out, then tucks in
const nc = o => ({ ...o, nc: 1 }), PI = Math.PI;
import { boardPark, inRun } from './board.js';

// Which slice of the valley a point is in: the middle, or a wedge of an inner or outer ring.
const sector = (x, z, n, far) => { const r = Math.hypot(x, z); return r < 40 ? 0 : 1 + Math.floor((Math.atan2(z, x) + PI) / (PI * 2) * n) % n + (r > far ? n : 0); };
// Cut one big mesh into wedges that share its vertices, so the parts behind the camera (and outside the shadow box) are skipped.
function split(geo, n = 10, far = 190) {
  const P = geo.attributes.position, I = geo.index.array, parts = new Map();
  for (let i = 0; i < I.length; i += 3) { const a = I[i], b = I[i + 1], c = I[i + 2], key = sector((P.getX(a) + P.getX(b) + P.getX(c)) / 3, (P.getZ(a) + P.getZ(b) + P.getZ(c)) / 3, n, far); let l = parts.get(key); if (!l) parts.set(key, l = []); l.push(a, b, c); }
  const v = new THREE.Vector3();
  return [...parts.values()].map(l => {
    const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(l);
    const box = new THREE.Box3(); for (const i of l) box.expandByPoint(v.fromBufferAttribute(P, i)); g.boundingBox = box; const s = g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); let r2 = 0; for (const i of l) r2 = Math.max(r2, v.fromBufferAttribute(P, i).distanceToSquared(s.center)); s.radius = Math.sqrt(r2); return g;
  });
}

export function buildScenery(scene, level, q) {
  const mat = surface(), out = { cols: [], movers: [], update: [], mat, chimneys: [], lampPos: [], homes: [], parking: [], snowTrees: [] };
  const add = (kit, cast = true) => { const geo = kit.geometry(); for (const g of geo.index.count > 60000 ? split(geo) : [geo]) { const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m); } };
  const glow = []; const gl = (p, c, s, w = 1, k = 1) => glow.push({ p, c: new THREE.Color(c).multiplyScalar(k), s, w });

  // ---- terrain: polar grid, dense where people walk
  {
    const A = 288, rad = [0]; let r = 1.6; while (r < 3300) { rad.push(r); r += r < 110 ? 1.7 : r < 260 ? 3.6 : r < 440 ? 4.5 : r * .021; }
    const pos = [], loc = [], idx = []; rad.forEach((r, i) => { for (let j = 0; j < A; j++) { const a = (j + (i % 2) * .5) / A * PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r; pos.push(x, ground(x, z), z); loc.push(x, 0, z); } });
    for (let i = 0; i < rad.length - 1; i++) for (let j = 0; j < A; j++) { const a = i * A + j, b = i * A + (j + 1) % A, c = a + A, d = b + A; if (i % 2) idx.push(a, b, c + 1 - (j === A - 1 ? A : 0), a, c + 1 - (j === A - 1 ? A : 0), c); else idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aL', new THREE.Float32BufferAttribute(loc, 3)); const n = pos.length / 3;
    const u = (a) => { const b = new Uint8Array(n * 4); for (let i = 0; i < n; i++) b.set(a, i * 4); return new THREE.BufferAttribute(b, 4, true); };
    g.setAttribute('aC1', u([255, 255, 255, 255])); g.setAttribute('aC2', u([255, 255, 255, PAT.terrain])); g.setAttribute('aM', u([230, 0, 0, 255])); g.setIndex(idx); g.computeVertexNormals();
    for (const part of split(g, 12, 420)) { const m = new THREE.Mesh(part, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m); }
  }
  // ---- lake
  { const k = new Kit(); k.cyl(LAKE.r + 3, .3, { c: '#bfe2ff', c2: '#5f9fdc', p: PAT.ice, k: .16, r: .06, s: 0, seg: 64, nc: 1 }, [LAKE.x, -.68, LAKE.z]); add(k, false); }

  // ---- village
  const k = new Kit(), R = rng(21), lampsV = []; k.lod = .72; // village props are never seen very close
  const lamp = (x, z) => { const y = ground(x, z); k.push([x, y, z]); k.cyl(.09, 3.2, { c: '#2b2f45', m: .5, r: .4, rt: .06, s: 0 }, [0, 1.6, 0]); k.cyl(.2, .3, { c: '#2b2f45', m: .5, r: .4 }, [0, .15, 0]); k.box([.4, .5, .4], nc({ c: '#ffd27a', e: .8, s: 0 }), [0, 3.4, 0]); k.cyl(.38, .28, nc({ c: '#2b2f45', rt: .04, seg: 4 }), [0, 3.78, 0], [0, PI / 4, 0]); k.tor(.3, .1, nc({ c: '#1f7d4c', c2: '#0f4a30', p: PAT.needle, r: .9 }), [0, 2.7, .12], [PI / 2, 0, 0]); k.sph(.07, nc({ c: C.red, s: 0 }), [0, 2.45, .22]); k.pop(); lampsV.push(new THREE.Vector3(x, y + 3.4, z)); gl(new THREE.Vector3(x, y + 3.4, z), '#ffb45a', .85, .15, .8); };
  const chalet = (...a) => house(k, out, gl, ...a);
  const cs = ['#7d4b2c', '#946041', '#6d422b', '#a27250'], rs = ['#9c2f38', '#3e5d6e', '#7a3a2c', '#2f6b58'];
  const homes = []; const S = level.start, sA = Math.atan2(S.z, S.x);
  const okSpot = (x, z, m) => { if (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 9) return false; if (Math.hypot(x - S.x, z - S.z) < 13) return false; for (const h of homes) if (Math.hypot(h[0] - x, h[1] - z) < m) return false; return true; };
  const cA = sA - 1.95, cX = Math.cos(cA) * 96, cZ = Math.sin(cA) * 96; homes.push([cX, cZ]); // the church claims its plot first
  for (let i = 0, t = 0; i < 24 && t < 1200; t++) { const a = sA + (R() - .5) * 3.6, r = 80 + R() * 56, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!okSpot(x, z, 14.5) || Math.abs(Math.atan2(Math.sin(a - sA + .32), Math.cos(a - sA + .32))) < .16) continue; homes.push([x, z]); const big = R() > .45; chalet(x, z, Math.atan2(-x, -z) + (R() - .5) * .7, 6.5 + R() * 2.4, 7 + R() * 2, big ? 5 : 3.1, cs[i % 4], rs[(i * 3) % 4]); i++; }
  { // church, with its tower at the back so the door is clear
    const ry = Math.atan2(-cX, -cZ); chalet(cX, cZ, ry, 8, 13, 6, '#efe6da', '#3e5d6e'); k.push([cX, out.homes.at(-1).floor - .6, cZ], [0, ry, 0]); k.box([3.8, 15, 3.8], { c: '#efe6da', c2: '#d9cbb9', p: PAT.stone, k: .6, r: .9 }, [0, 6, -8.4]); k.cyl(3.1, 8, nc({ c: '#3e5d6e', rt: .05, seg: 4, r: .7, s: .8 }), [0, 17.5, -8.4], [0, PI / 4, 0]); k.star(.7, .3, .16, nc({ c: C.gold, m: 1, r: .25, e: .2, s: 0 }), [0, 22.1, -8.4]); for (const s of [0, 1, 2, 3]) k.box([1.1, 2, 4], nc({ c: '#ffc36a', p: PAT.window, e: .6, s: 0 }), [0, 10.9, -8.4], [0, s * PI / 2, 0]); k.pop();
  }
  // keep doorways clear of lamps and trees
  const doorClear = (x, z, m) => out.homes.every(h => [h.door, h.foot].every(p => Math.hypot(p.x - x, p.z - z) > m));
  for (let i = 0; i < 26; i++) { const a = sA + (i / 25 - .5) * 3.9, r = i % 2 ? 72 : 90, x = Math.cos(a) * r, z = Math.sin(a) * r; if (okSpot(x, z, 7) && doorClear(x, z, 3.5) && Math.hypot(x - S.x, z - S.z) > 26) lamp(x, z); }
  // the starting plaza: bench, snowman, sign, gifts, lights on strings
  const D = new THREE.Vector3(Math.sin(level.startYaw), 0, Math.cos(level.startYaw)), Q = new THREE.Vector3(D.z, 0, -D.x); // Q: to the player's left
  const at = (f, s, h = 0) => { const x = S.x + D.x * f + Q.x * s, z = S.z + D.z * f + Q.z * s; return [x, ground(x, z) + h, z]; };
  { const sm = at(1.5, -6.5); k.push(sm, [0, level.startYaw + 2.6, 0]); const sno = { c: '#ffffff', p: PAT.puff, r: .95, s: 0 }; k.sph(1.1, sno, [0, .9, 0]); k.sph(.8, sno, [0, 2.3, 0]); k.sph(.58, sno, [0, 3.35, 0]); k.cyl(.12, .8, nc({ c: C.orange, rt: .01, s: 0 }), [0, 3.35, .85], [PI / 2, 0, 0]); for (const s of [-1, 1]) { k.sph(.08, nc({ c: '#15151d', r: .2, s: 0 }), [s * .2, 3.52, .52]); k.cyl(.05, 1.4, nc({ c: C.dark, s: 0 }), [s * 1.2, 2.6, 0], [0, 0, -s * 1]); } for (let i = 0; i < 3; i++) k.sph(.08, nc({ c: '#15151d', s: 0 }), [0, 1.9 + i * .3, .78 - Math.abs(i - 1) * .04]); k.tor(.6, .16, nc({ c: C.red, c2: '#fff', p: PAT.knit, s: 0 }), [0, 2.92, 0]); k.box([.3, .9, .16], nc({ c: C.red, p: PAT.knit, c2: '#fff', s: 0 }), [.3, 2.5, .72], [.1, 0, .1]); k.cyl(.62, .1, { c: '#222533' }, [0, 3.78, 0]); k.cyl(.4, .7, { c: '#222533' }, [0, 4.1, 0]); k.cyl(.42, .16, nc({ c: C.red, s: 0 }), [0, 3.9, 0]); k.pop(); }
  for (const [f, s] of [[-6, -9], [-6, 9], [6, -9.5], [6.5, 9.5], [0, 11.5], [-12, 0]]) { const p = at(f, s); lamp(p[0], p[2]); }
  { const strand = (a, b) => { for (let i = 0; i <= 16; i++) { const t = i / 16, p = new THREE.Vector3(...a).lerp(new THREE.Vector3(...b), t); p.y += 3.6 - Math.sin(t * PI) * 1.1; gl(p, ['#ffd27a', '#ff7a66', '#7fe0a0', '#8fc0ff', '#ffd27a'][i % 5], .26, .6, 1.4); } k.tube([0, .25, .5, .75, 1].map(t => { const p = new THREE.Vector3(...a).lerp(new THREE.Vector3(...b), t); return [p.x, p.y + 3.7 - Math.sin(t * PI) * 1.1, p.z]; }), .025, nc({ c: '#1d2a25', s: 0 }), 16); }; strand(at(-6, -9), at(6, -9.5)); strand(at(-6, 9), at(6.5, 9.5)); strand(at(-6, -9), at(-12, 0)); strand(at(-12, 0), at(-6, 9)); }
  for (const [f, s, sz, c, p] of [[4.5, 5.5, 1.2, C.red, PAT.dots], [5.6, 6.2, .9, C.green, PAT.stripes], [4.3, 6.7, .7, C.gold, PAT.flakes], [5, 5.8, .6, C.lilac, PAT.dots]]) { const h = sz === .6 ? 1.2 : 0, q0 = at(f, s, sz / 2 + h); k.push(q0, [0, f * 3, 0]); k.box([sz, sz, sz], { c, c2: '#fff', p, k: 1.4, r: .4, s: .4 }); k.box([sz + .04, sz + .04, sz * .16], nc({ c: C.gold, m: .4, r: .3, s: 0 })); k.box([sz * .16, sz + .04, sz + .04], nc({ c: C.gold, m: .4, r: .3, s: 0 })); k.pop(); }
  { const p = at(3.2, -3.6); k.push(p, [0, level.startYaw + PI + .5, 0]); k.box([.2, 2.4, .2], { c: C.wood, c2: C.dark, p: PAT.wood }, [0, 1.2, 0]); k.box([2, .55, .14], { c: '#b98149', c2: C.dark, p: PAT.wood, s: .8 }, [.3, 2.05, .1], [0, 0, .06]); k.cyl(.32, .5, nc({ c: '#b98149', rt: .01, seg: 3 }), [1.5, 2.12, .1], [0, 0, -PI / 2 + .06]); k.pop(); }
  // snowmobiles: a row by the start and a few dotted round the village
  for (const [f, s, turn] of [[-2, 8.3, 0], [-2, 13.3, 0], [-3, -11, 0], [-3, -13.8, 0]]) { const p = at(f, s); out.parking.push([p[0], p[2], level.startYaw + turn]); }
  for (let i = 0; i < 400 && out.parking.length < 7; i++) { const a = sA + (R() - .5) * 3, r = 62 + R() * 70, x = Math.cos(a) * r, z = Math.sin(a) * r; if (okSpot(x, z, 9) && doorClear(x, z, 5) && out.parking.every(p => Math.hypot(p[0] - x, p[1] - z) > 25)) out.parking.push([x, z, R() * 6]); }
  // the microlight and the balloon stand further out, on open snow (clear of the sleds and the run gate)
  const D0 = new THREE.Vector3(Math.sin(level.startYaw), 0, Math.cos(level.startYaw));
  { const out1 = new THREE.Vector2(S.x, S.z).normalize(), side = new THREE.Vector2(-out1.y, out1.x);
    for (const [type, f, sd] of [['plane', 13, -9], ['balloon', 14, 10]]) { let best = null; for (let i = 0; i < 60 && !best; i++) { const x = S.x + out1.x * (f + (i % 6) * 2.5) + side.x * (sd + (Math.floor(i / 6) - 3) * 3), z = S.z + out1.y * (f + (i % 6) * 2.5) + side.y * (sd + (Math.floor(i / 6) - 3) * 3); if (homes.every(h => Math.hypot(h[0] - x, h[1] - z) > 13) && doorClear(x, z, 7) && out.parking.every(p => Math.hypot(p[0] - x, p[1] - z) > 9) && Math.hypot(x - S.x - D0.x * 10 - D0.z * 13.3, z - S.z - D0.z * 10 + D0.x * 13.3) > 9) best = [x, z, Math.atan2(out1.x, out1.y), type]; } if (best) out.parking.push(best); } }
  // an open patch for the playground
  { const clear = (x, z) => Math.hypot(x, z) > 64 && homes.every(h => Math.hypot(h[0] - x, h[1] - z) > 19) && out.parking.every(p => Math.hypot(p[0] - x, p[1] - z) > 15) && lampsV.every(l => Math.hypot(l.x - x, l.z - z) > 11) && Math.hypot(x - LAKE.x, z - LAKE.z) > LAKE.r + 16 && doorClear(x, z, 12);
    let best = null; for (let r = 22; r < 90 && !best; r += 3) for (let i = 0; i < 48 && !best; i++) { const a = sA + i / 48 * PI * 2, x = S.x + Math.cos(a) * r, z = S.z + Math.sin(a) * r; if (clear(x, z)) best = [x, z, Math.atan2(S.x - x, S.z - z)]; } out.playground = best; }
  // snowboard stand, a few steps from the start
  { const p = at(-8.5, 4.5); out.boardStand = [p[0], p[2], level.startYaw + PI]; scene.add(boardPark(mat, out.boardStand)); }
  // forest
  // ragged, drooping branch tips instead of smooth cones
  const bough = (r, h, seg, open) => { const g = new THREE.ConeGeometry(r, h, seg, 1, open), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); if (P.getY(i) > -h / 2 + .01 || Math.hypot(x, z) < .01) continue; const tip = Math.round(Math.atan2(x, z) / (PI * 2 / seg) + seg) % 2; P.setXYZ(i, x * (tip ? .62 : 1.2), P.getY(i) + (tip ? .22 : -.16), z * (tip ? .62 : 1.2)); } g.computeVertexNormals(); return g; };
  const mk = (h, seg, tiers) => { const p = new Kit(); p.cyl(.16, 1, nc({ c: C.dark, c2: '#3a2417', p: PAT.wood, seg: 6 }), [0, .4, 0]); for (let i = 0; i < tiers; i++) { const t = i / tiers; p.mesh(bough(1.35 * (1 - t * .78), 5.2 / tiers + .75, seg, seg < 10), nc({ c: '#25785a', c2: '#0e3f33', p: PAT.needle, r: .95, s: .9 }), [0, 1.2 + t * 4.7, 0], [0, i * .7, 0]); } return p.geometry(); };
  const near = [], far = []; const clearRide = (x, z) => out.parking.every(p => Math.hypot(p[0] - x, p[1] - z) > (p[3] ? 14 : 7)); const N = q === 0 ? 1500 : q === 1 ? 2600 : 3800;
  for (let i = 0, t = 0; i < N && t < N * 8; t++) { const a = R() * PI * 2, r = 88 + Math.pow(R(), 1.5) * 760, x = Math.cos(a) * r, z = Math.sin(a) * r; if (inRun(x, z) || !okSpot(x, z, r < 145 ? 8 : 7) || !doorClear(x, z, 4.5) || !clearRide(x, z) || (out.playground && Math.hypot(x - out.playground[0], z - out.playground[1]) < 25)) continue; if (r < 160 && (R() > .28 || Math.abs(Math.atan2(Math.sin(a - sA), Math.cos(a - sA))) < .25)) continue; if (noise(x * .018 + 40, z * .018) < .36 && r > 160) continue; const y = ground(x, z), sl = Math.abs(ground(x + 2, z) - y) + Math.abs(ground(x, z + 2) - y); if (sl > 3 || y > 260) continue; const s = 1 + R() * 1.7 + (r > 200 ? .5 : 0); (r < 195 ? near : far).push(new THREE.Matrix4().compose(new THREE.Vector3(x, y - .3, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, R() * 6, 0)), new THREE.Vector3(s, s * (1.1 + R() * .5), s))); if (r > 140 && r < 480) out.snowTrees.push({ x, y, z, s }); if (r < 280) k.cols.push({ t: 'cone', a: 1.05 * s, b: .1, c: 3 * s, m: rigid([x, y + 3.4 * s, z]), step: -2, bounce: 0, ice: false }); i++; }
  for (const [l, g, sh] of [[near, mk(1, 14, 5), true], [far, mk(1, 8, 3), false]]) { const bins = new Map(); for (const m of l) { const k = sector(m.elements[12], m.elements[14], 10, 320); (bins.get(k) || bins.set(k, []).get(k)).push(m); } for (const b of bins.values()) { const im = new THREE.InstancedMesh(g, mat, b.length); b.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = sh; im.receiveShadow = sh; im.computeBoundingSphere(); im.matrixAutoUpdate = false; scene.add(im); } }
  add(k); out.cols.push(...k.cols.map(c => ({ ...c, step: -2 })));

  // warm light spilling onto the snow from lamps and doorways
  { const pos = [], al = [], idx = [], N = 18;
    for (const [x, z, R, a] of [...lampsV.map(l => [l.x, l.z, 4.2, 1]), ...out.homes.map(h => [h.foot.x, h.foot.z, 3.6, .8])]) {
      const base = pos.length / 3; pos.push(x, ground(x, z) + .07, z); al.push(a);
      for (const [f, v] of [[.45, .55], [1, 0]]) for (let i = 0; i < N; i++) { const t = i / N * PI * 2, px = x + Math.cos(t) * R * f, pz = z + Math.sin(t) * R * f; pos.push(px, ground(px, pz) + .07, pz); al.push(a * v); }
      for (let i = 0; i < N; i++) { const j = (i + 1) % N, m = base + 1 + i, m2 = base + 1 + j, o = m + N, o2 = m2 + N; idx.push(base, m2, m, m, m2, o, o, m2, o2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('a', new THREE.Float32BufferAttribute(al, 1)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, uniforms: { uNight: U.uNight },
      vertexShader: 'attribute float a;varying float vA;void main(){vA=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uNight;varying float vA;void main(){gl_FragColor=vec4(vec3(1.,.55,.2)*vA*vA*(.3+.75*uNight),1.);}' }));
    scene.add(m); }

  // ---- the Everpine
  {
    const HT = level.HT, t = new Kit(); t.cyl(9, 16, nc({ c: '#6d4326', c2: '#3f2416', p: PAT.wood, rt: 7, s: .2, seg: 24 }), [0, 6, 0]); for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; t.sph(2.2, nc({ c: '#6d4326', c2: '#3f2416', p: PAT.wood, s: .4 }), [Math.cos(a) * 8.4, -.2, Math.sin(a) * 8.4], [0, -a, 0], [1.6, .8, .6]); }
    for (let y = 8; y < HT - 4; y += 6) { const a = Math.max(.5, treeR(y, HT) * .62 - 1.6), b = Math.max(.3, treeR(y + 9, HT) * .62 - 1.6); t.cyl(a, 10, nc({ c: '#0f4636', c2: '#07261f', p: PAT.needle, r: 1, rt: b, s: .15, seg: 28 }), [0, y + 4, 0]); } add(t, false);
    // one bough: spine with drooping needle fans, snow settles on top through the shader
    const b = new Kit(), nd = { c: '#2f9a66', c2: '#0b4a35', p: PAT.needle, r: .95, s: .62, nc: 1 };
    b.mesh(new THREE.ConeGeometry(1, 6.4, 7, 3).rotateX(PI / 2).translate(0, 0, 3.2), nd, [0, 0, -1], [.22, 0, 0], [1, .3, 1]);
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) b.mesh(new THREE.ConeGeometry(.36, 2.75 - i * .22, 5, 1).rotateX(PI / 2).translate(0, 0, 1.2 - i * .09), nd, [0, .08 - i * .15, -.1 + i * .66], [.3 + (i % 3) * .07, s * (1.02 - i * .03), 0], [1, .42, 1]);
    const bg = b.geometry(), L = []; let ring = 0;
    for (let y = 11; y < HT - 3; y += 2.9 + (1 - y / HT) * 2.3, ring++) { const r = vr(y, HT), sc = .42 + 1.5 * Math.min(1, r / 42), n = Math.round(PI * 2 * r / (2.15 * sc)); for (let i = 0; i < n; i++) { const a = (i + ring * .5 + R() * .35) / n * PI * 2, rr = r - 4.6 * sc, s = sc * (.88 + R() * .3); L.push(new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * rr, y + (R() - .5) * 2.4 * sc, Math.sin(a) * rr), new THREE.Quaternion().setFromEuler(new THREE.Euler(.1 + R() * .5, -a + PI / 2 + (R() - .5) * .3, (R() - .5) * .5, 'YXZ')), new THREE.Vector3(s, s, s))); } }
    // split by height so shadows and frustum culling stay cheap
    for (let j = 0; j < 8; j++) { const part = L.filter(m => Math.min(7, Math.floor(m.elements[13] / HT * 8)) === j); if (!part.length) continue; const im = new THREE.InstancedMesh(bg, mat, part.length); part.forEach((m, i) => im.setMatrixAt(i, m)); im.receiveShadow = im.castShadow = true; im.computeBoundingSphere(); scene.add(im); }
    // garlands of light and hanging baubles
    const col = ['#ffd98a', '#ffd98a', '#ff5a4a', '#ffd98a', '#62d98c', '#ffd98a', '#6fb0ff']; let a = 0, n = 0;
    for (let y = 10; y < HT - 2;) { const r = vr(y, HT) + .3; const st = 1.5 / Math.max(r, 1.2); a += st; y += st * (4.2 + 4 * (1 - y / HT)) / (PI * 2) * 1.6; gl(new THREE.Vector3(Math.cos(a) * r, y + Math.sin(a * r * .55) * .5, Math.sin(a) * r), col[n++ % 7], .55, 1, 1.5); }
    for (const [ci, c] of [C.red, C.gold, '#d8e2ff', '#2f7fe0'].entries()) { const bk = new Kit(); bk.sph(1, nc({ c, m: .9, r: .14, s: .1, seg: 11 })); bk.cyl(.22, .3, nc({ c: C.gold, m: 1, r: .3, s: 0 }), [0, 1.05, 0]); const l = []; for (let i = 0; i < 90; i++) { const y = 10 + (HT - 16) * Math.pow(R(), 1.25), an = R() * PI * 2, r = vr(y, HT) + .1, s = (.5 + R() * .8) * (.6 + .8 * (1 - y / HT)); l.push(new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(an) * r, y - .6, Math.sin(an) * r), new THREE.Quaternion(), new THREE.Vector3(s, s, s))); } const im = new THREE.InstancedMesh(bk.geometry(), mat, l.length); l.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = true; im.frustumCulled = false; scene.add(im); }
    // summit star
    const s = new Kit(); s.star(4.2, 1.9, 1.5, nc({ c: '#ffd35e', m: .35, r: .25, e: .5, s: 0 })); s.star(3.1, 1.3, 1.9, nc({ c: '#fff0bf', m: .2, r: .3, e: .85, s: 0 })); const star = new THREE.Mesh(s.geometry(), mat); star.position.set(0, level.topY + 8, 0); star.scale.setScalar(1.35); scene.add(star); out.star = star;
    const post = new Kit(); post.cyl(1.4, 4.6, { c: '#1d6b4a', c2: '#0f4a36', p: PAT.needle, r: .9, rt: .25 }, [0, level.topY + 2.2, 0]); add(post); out.cols.push(...post.cols.map(c => ({ ...c, step: -3 })));
    gl(new THREE.Vector3(0, level.topY + 8, 0), '#ffce6a', 26, .15, .8); gl(new THREE.Vector3(0, level.topY + 8, 0), '#ffe9b0', 9, .1, 1);
    out.update.push(t => { star.rotation.y = t * .5; star.position.y = level.topY + 8 + Math.sin(t) * .25; });
  }
  // ---- level
  out.climb = levelMeshes(level, mat); scene.add(out.climb);
  // flying sleighs circle the tree, just for show
  for (const [Rr, y, T, ph] of [[84, 110, 105, 0], [58, 205, 75, 2.4]]) { const g = new Kit(); g.push([0, 0, 0], [0, PI / 2, 0]); g.box([3.4, 1, 1.7], nc({ c: C.red, r: .3 }), [-1, 0, 0]); g.box([.3, 1.7, 1.7], nc({ c: C.red, r: .3 }), [-2.6, .6, 0]); g.sph(1, nc({ c: '#9a6a3c', c2: C.dark, p: PAT.knit }), [-1.6, 1, 0]); for (const z of [-.8, .8]) g.tube([[-3, -.9, z], [0, -.9, z], [1.4, -.4, z]], .09, nc({ c: C.gold, m: 1, r: .3 }), 12); for (let i = 0; i < 4; i++) reindeer(g, [2.6 + i * 2.1, -.4, 0], i === 3); g.pop(); const m = new THREE.Mesh(g.geometry(), mat); m.matrixAutoUpdate = false; m.castShadow = false; m.scale.setScalar(1); scene.add(m); out.movers.push({ base: new THREE.Matrix4(), a: { type: 'orbit', R: -Rr, y, T, ph, wave: 5 }, cols: [], mesh: m, trail: '#ffd98a' }); }
  scene.add(out.glow = glows(glow));
  // sea of cloud round the valley, open in the middle
  { const l = [], n = q === 0 ? 60 : q === 1 ? 120 : 190; for (let i = 0; i < n; i++) { const a = R() * PI * 2, r = 330 + Math.pow(R(), .8) * 900; l.push({ x: Math.cos(a) * r, y: 112 + (R() - .5) * 26 + r * .02, z: Math.sin(a) * r, s: 55 + R() * 80 }); } for (let i = 0; i < n * .1; i++) { const a = R() * PI * 2, r = 85 + R() * 60; l.push({ x: Math.cos(a) * r, y: 90 + R() * 120, z: Math.sin(a) * r, s: 14 + R() * 16 }); } l.sort((a, b) => Math.hypot(b.x, b.z) - Math.hypot(a.x, a.z)); scene.add(clouds(l)); }
  return out;
}

// Everything that belongs to one climb, so that another can take its place.
export function levelMeshes(level, mat) {
  const g = new THREE.Group(), add = m => { m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  for (const ch of level.chunks) { const m = new Kit(); for (const q of ch.kits) { const b = m.pos.length / 3; for (const f of ['pos', 'nor', 'loc', 'c1', 'c2', 'mt']) { const s = q[f], d = m[f]; for (let i = 0; i < s.length; i++) d.push(s[i]); } for (const i of q.idx) m.idx.push(i + b); } add(new THREE.Mesh(m.geometry(), mat)).matrixAutoUpdate = false; }
  for (const mv of level.movers) { const k = mv.kit; if (!k.idx.length) continue; mv.mesh = add(new THREE.Mesh(k.geometry(), mat)); mv.mesh.matrixAutoUpdate = false; }
  const gm = glass(); for (const b of level.glass) { const m = new THREE.Mesh(new THREE.SphereGeometry(b.r, 40, 28), gm); m.applyMatrix4(b.m); m.renderOrder = 6; g.add(m); }
  const light = (p, c, s, w, k) => ({ p, c: new THREE.Color(c).multiplyScalar(k), s, w });
  g.add(glows([...level.lamps.map(p => light(p, '#ffb45a', 1.3, .15, .8)), ...level.fires.map(p => light(p, '#ff8a3a', 2.4, .5, .8))]));
  return g;
}
