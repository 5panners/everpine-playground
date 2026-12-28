// The Everpine Grand Prix: a snowmobile circuit on the flat snow behind the tree.
import * as THREE from 'three';
import { Kit, PAT } from './kit.js';
import { ground } from './terrain.js';

const PI = Math.PI, TAU = PI * 2;
export const HW = 6, LAPS = 2;
const AZ = 1.9, DIST = 112, ca = Math.cos(AZ), sa = Math.sin(AZ), CX = ca * DIST, CZ = sa * DIST;
// u runs round the tree, v away from it
export const at = (u, v) => [CX - sa * u + ca * v, CZ + ca * u + sa * v];
// out from the grid, a long sweep round behind the frozen lake, and back along the foot of the hills
const CTRL = [[-32, -37], [0, -33], [27, -24], [47, 13], [46, 47], [76, 67], [136, 49], [177, -11], [180, -81], [164, -125], [166, -169], [193, -205], [239, -168], [249, -69], [205, 20], [143, 96], [47, 122], [-37, 134], [-102, 98], [-94, 60], [-59, 50], [-14, 58], [0, 32], [-32, 12], [-64, -8], [-52, -36]];
const curve = new THREE.CatmullRomCurve3(CTRL.map(([u, v]) => { const [x, z] = at(u, v); return new THREE.Vector3(x, 0, z); }), true, 'centripetal');
export const N = 1680;
export const LENGTH = curve.getLength(), STEP = LENGTH / N;
export const PTS = curve.getSpacedPoints(N).slice(0, N).map((p, i, l) => ({ x: p.x, z: p.z }));
PTS.forEach((p, i) => { const a = PTS[(i + N - 1) % N], b = PTS[(i + 1) % N], l = Math.hypot(b.x - a.x, b.z - a.z); p.tx = (b.x - a.x) / l; p.tz = (b.z - a.z) / l; p.yaw = Math.atan2(p.tx, p.tz); });
// how hard the road bends just ahead of each sample, 0 to about 1.5 radians
PTS.forEach((p, i) => { const d = PTS[(i + 14) % N].yaw - p.yaw; p.bend = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); });
export const idx = f => ((Math.round(f * N) % N) + N) % N;

// nearest sample to a point. Searching only near the last one is what stops a corner being cut.
export function nearest(x, z, from = -1, win = 16) {
  let best = 0, bd = 1e18;
  for (let k = from < 0 ? 0 : -win; k <= (from < 0 ? N - 1 : win); k++) { const i = from < 0 ? k : (from + k + N) % N, p = PTS[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; best = i; } }
  return { i: best, off: Math.sqrt(bd) };
}
const REACH = Math.max(...PTS.map(p => Math.hypot(p.x - CX, p.z - CZ))) + HW + 6;
export const inCircuit = (x, z, m = 0) => Math.hypot(x - CX, z - CZ) < REACH + m && nearest(x, z).off < HW + 5 + m;
// a point `side` metres left(+) or right(-) of the middle of the road
export const lane = (i, side) => { const p = PTS[((i % N) + N) % N]; return [p.x + p.tz * side, p.z - p.tx * side]; };
export const START = idx(.011);
export const GRID = [-2.4, 2.4].map(side => { const i = (START - 5 + N) % N, [x, z] = lane(i, side); return [x, z, PTS[i].yaw]; });

export const JUMPS = [.147, .212, .278, .379, .444, .509, .574, .64, .705, .771].map(f => ({ i: idx(f), len: 7, h: 1.45, w: HW - 2.6 }));
export function lift(x, z) {
  if (Math.hypot(x - CX, z - CZ) > REACH) return 0;
  let h = 0;
  for (const j of JUMPS) { const p = PTS[j.i], dx = x - p.x, dz = z - p.z, u = dx * p.tx + dz * p.tz, w = Math.abs(dx * p.tz - dz * p.tx); if (u > 0 && u < j.len && w < j.w + .8) h = Math.max(h, j.h * (u / j.len) ** 1.5 * Math.min(1, (j.w + .8 - w) / .8)); }
  return h;
}
export const surface = (x, z) => ground(x, z) + lift(x, z);

export const PADS = [[.049, -2.2], [.165, 2], [.197, 0], [.245, 2.4], [.3, -2], [.33, 0], [.4, 2.2], [.46, -2.4], [.49, 0], [.53, 2], [.59, -2.2], [.62, 2.4], [.665, -2], [.7, 0], [.745, 2.2], [.8, -2.4]].map(([f, side]) => { const i = idx(f), [x, z] = lane(i, side); return { x, z, i, yaw: PTS[i].yaw }; });
export const BOXES = [.085, .161, .228, .27, .324, .414, .48, .548, .6, .686, .74, .928].flatMap(f => [-3.2, 0, 3.2].map(side => { const i = idx(f), [x, z] = lane(i, side); return { x, z, y: ground(x, z) + 1.05 }; }));

// ---------- scenery ----------
function ribbon(k, i0, i1, a, b, rise, o, cross = 1) {
  const g = new THREE.BufferGeometry(), pos = [], ix = [], n = i1 - i0;
  for (let q = 0; q <= n; q++) for (let c = 0; c <= cross; c++) { const [x, z] = lane(i0 + q, a + (b - a) * c / cross); pos.push(x, ground(x, z) + rise, z); }
  for (let q = 0; q < n; q++) for (let c = 0; c < cross; c++) { const s = q * (cross + 1) + c, t = s + cross + 1; ix.push(s, s + 1, t, t, s + 1, t + 1); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) { ix.reverse(); g.setIndex(ix); g.computeVertexNormals(); }
  k.mesh(g, { nc: 1, ...o });
}

const banner = (text, w = 1024, h = 160, bg = '#c8243f') => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const draw = () => { x.fillStyle = bg; x.fillRect(0, 0, w, h); for (let i = 0; i < w / 40; i++) for (const y of [0, h - 20]) { x.fillStyle = (i + (y ? 1 : 0)) % 2 ? '#fff6e6' : '#14101a'; x.fillRect(i * 40, y, 40, 20); } x.fillStyle = '#fff6e6'; x.font = `${h * .56}px "Lilita One", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h / 2 + 4); tex.needsUpdate = true; };
  draw(); document.fonts?.load('80px "Lilita One"').then(draw).catch(() => { }); return tex;
};

export function circuitModel(mat) {
  const group = new THREE.Group(), k = new Kit(), nc = o => ({ s: 0, nc: 1, ...o });
  const wood = nc({ c: '#8a5a36', c2: '#4a2c19', p: PAT.wood, s: .8 }), snow = nc({ c: '#f4f8ff', p: PAT.puff, r: .95, s: 1 }), cols = ['#ff4d5e', '#ffd35e', '#4fbf7a', '#5c9dff', '#c98bff'];
  // packed blue road, candy-striped kerbs
  ribbon(k, 0, N, -HW, HW, .07, { c: '#93aede', c2: '#7f9bd2', p: PAT.puff, r: .42, s: 0 }, 6);
  for (const s of [-1, 1]) for (let i = 0; i < N; i += 3) ribbon(k, i, i + 3, s * HW, s * (HW + .65), .1, { c: (i / 3) % 2 ? '#fff6e6' : '#e2304a', r: .4, s: 0, e: .08 });
  for (let i = 0; i < N; i += 6) ribbon(k, i, i + 2, -.12, .12, .09, { c: '#dfeaff', r: .3, s: 0, e: .1 });
  // chequered start line
  for (let c = 0; c < 10; c++) for (let r = 0; r < 2; r++) ribbon(k, START + r, START + r + 1, -HW + c * HW / 5, -HW + (c + 1) * HW / 5, .12, { c: (c + r) % 2 ? '#14101a' : '#ffffff', r: .5, s: 0 });
  // candy cane marker posts, with a lit bauble on every other one
  for (let i = 0; i < N; i += 7) for (const s of [-1, 1]) {
    const [x, z] = lane(i, s * (HW + 1.5)); if (nearest(x, z).off < HW + 1.1) continue; const y = ground(x, z);
    k.cyl(.09, 1.1, nc({ c: '#ffffff', c2: '#e2304a', p: PAT.candy, k: 2.4, r: .3 }), [x, y + .55, z]);
    if ((i / 7) % 2) k.sph(.15, nc({ c: cols[(i + s + 1) % 5], e: 1, p: PAT.light }), [x, y + 1.24, z]); else k.sph(.16, snow, [x, y + 1.18, z]);
  }
  // jumps
  for (const j of JUMPS) {
    const p = PTS[j.i], g = new THREE.BufferGeometry(), pos = [], ix = [], nu = 8, nw = 6, W = j.w + .8;
    const put = (u, w, y) => { const x = p.x + p.tx * u + p.tz * w, z = p.z + p.tz * u - p.tx * w; pos.push(x, y ?? surface(x, z) + .12, z); };
    for (let a = 0; a <= nu; a++) for (let b = 0; b <= nw; b++) put((j.len - .03) * a / nu, -W + 2 * W * b / nw);
    for (let b = 0; b <= nw; b++) { const u = j.len, w = -W + 2 * W * b / nw; put(u, w, ground(p.x + p.tx * u + p.tz * w, p.z + p.tz * u - p.tx * w)); }
    for (let a = 0; a <= nu; a++) for (let b = 0; b < nw; b++) { const s = a * (nw + 1) + b, t = s + nw + 1; ix.push(s, t, s + 1, t, t + 1, s + 1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); k.mesh(g, snow);
    for (const s of [-1, 1]) { const x = p.x + p.tx * j.len + p.tz * s * (W + .2), z = p.z + p.tz * j.len - p.tx * s * (W + .2), y = ground(x, z); k.cyl(.08, 3.2, wood, [x, y + 1.6, z]); k.box([.9, .5, .08], nc({ c: '#ffd35e', e: .35 }), [x, y + 3, z], [0, p.yaw, 0]); }
  }
  // start gantry
  {
    const p = PTS[START], y = ground(p.x, p.z), half = HW + 1.6;
    for (const s of [-1, 1]) { const [x, z] = lane(START, s * half); k.cyl(.32, 6.4, nc({ nc: 0,  c: '#ffffff', c2: '#e2304a', p: PAT.candy, k: 1.2, r: .3 }), [x, y + 3.2, z]); k.sph(.5, nc({ c: '#ffd35e', m: 1, r: .25, e: .2 }), [x, y + 6.7, z]); k.cyl(.8, .5, snow, [x, y + .25, z]); }
    k.push([p.x, y, p.z], [0, p.yaw, 0]); k.box([half * 2, .35, .5], wood, [0, 6.2, 0]); k.box([half * 2, .25, .4], wood, [0, 4.55, 0]);
    for (let i = 0; i < 17; i++) k.sph(.14, nc({ c: cols[i % 5], e: 1, p: PAT.light }), [-half + .5 + i * (half * 2 - 1) / 16, 4.32, 0]);
    k.pop();
    const tex = banner('EVERPINE GRAND PRIX');
    for (const [off, turn] of [[-.27, PI], [.27, 0]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(half * 2 - 1.2, 1.45), new THREE.MeshBasicMaterial({ map: tex, color: '#dddddd' })); m.position.set(p.x + p.tx * off, y + 5.38, p.z + p.tz * off); m.rotation.y = p.yaw + turn; group.add(m); }
  }
  // grandstand beside the line, full of snowmen
  {
    const i = (START + 6) % N, p = PTS[i], [x, z] = lane(i, -(HW + 6)), y = ground(x, z);
    k.push([x, y, z], [0, p.yaw + PI / 2, 0]);
    for (let r = 0; r < 3; r++) { k.box([11, .5 + r * .7, 1.3], { ...wood, nc: 0 }, [0, (.5 + r * .7) / 2, -r * 1.3]); for (let n = 0; n < 8; n++) { const px = -4.6 + n * 1.3 + (r % 2) * .4, py = .5 + r * .7, c = cols[(n + r * 2) % 5]; k.sph(.38, snow, [px, py + .36, -r * 1.3]); k.sph(.27, snow, [px, py + .9, -r * 1.3]); k.cyl(.2, .34, nc({ c, rt: .02 }), [px, py + 1.3, -r * 1.3]); k.tor(.26, .07, nc({ c }), [px, py + .68, -r * 1.3], [PI / 2, 0, 0]); for (const e of [-.09, .09]) k.sph(.035, nc({ c: '#15151d' }), [px + e, py + .96, -r * 1.3 + .25]); } }
    for (const s of [-5.6, 5.6]) k.box([.18, 4.4, .18], wood, [s, 2.2, -3.1]);
    for (let n = 0; n < 12; n++) k.box([.96, .14, 3.6], nc({ c: n % 2 ? '#fff6e6' : '#c8243f', s: .7 }), [-5.28 + n * .96, 4.35, -1.55], [.14, 0, 0]);
    k.pop();
  }
  // bunting on the tight corners and floodlights round the outside
  for (const f of [.08, .17, .25, .33, .42, .53, .61, .69, .76, .84, .92]) {
    const i = idx(f), [ax, az] = lane(i, HW + 2), [bx, bz] = lane(i, -(HW + 2)), ya = ground(ax, az) + 4.6, yb = ground(bx, bz) + 4.6;
    k.cyl(.12, 4.8, { ...wood, nc: 0 }, [ax, ya - 2.3, az]); k.cyl(.12, 4.8, { ...wood, nc: 0 }, [bx, yb - 2.3, bz]);
    const P = t => [ax + (bx - ax) * t, ya + (yb - ya) * t - Math.sin(t * PI) * .8, az + (bz - az) * t];
    k.tube([0, .25, .5, .75, 1].map(P), .03, nc({ c: '#1d2a25' }), 16);
    for (let n = 1; n < 14; n++) { const [x, y, z] = P(n / 14); k.cyl(.3, .52, nc({ c: cols[n % 5], rt: .01, seg: 3, e: .15 }), [x, y - .3, z], [PI, PTS[i].yaw, 0]); }
  }
  const lamps = [];
  for (let f = .08; f < 1; f += .035) { const i = idx(f), [x, z] = lane(i, HW + 3.4); if (nearest(x, z).off < HW + 2) continue; const y = ground(x, z); k.cyl(.13, 4.4, nc({ nc: 0, c: '#2b3044', m: .6, r: .4 }), [x, y + 2.2, z]); k.sph(.34, nc({ c: '#ffe2a0', e: 1, p: PAT.light }), [x, y + 4.55, z]); k.cyl(.45, .24, snow, [x, y + 4.88, z]); lamps.push([x, z]); }
  const mesh = new THREE.Mesh(k.geometry(), mat); mesh.receiveShadow = true; mesh.castShadow = true; mesh.matrixAutoUpdate = false; group.add(mesh);
  // boost pads: chevrons that run
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = 'rgba(30,170,255,.55)'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#eaffff'; x.lineWidth = 20; x.lineCap = 'round';
  for (const yy of [6, 70]) { x.beginPath(); x.moveTo(24, yy + 46); x.lineTo(64, yy + 8); x.lineTo(104, yy + 46); x.stroke(); }
  const chevrons = new THREE.CanvasTexture(c); chevrons.colorSpace = THREE.SRGBColorSpace; chevrons.wrapT = THREE.RepeatWrapping;
  const padMat = new THREE.MeshBasicMaterial({ map: chevrons, transparent: true, depthWrite: false, color: '#ffffff', polygonOffset: true, polygonOffsetFactor: -2 });
  for (const p of PADS) { const g = new THREE.PlaneGeometry(3.2, 4.4, 2, 4); g.rotateX(-PI / 2); g.rotateY(p.yaw + PI); const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, ground(p.x + P.getX(i), p.z + P.getZ(i)) + .15); g.translate(p.x, 0, p.z); group.add(new THREE.Mesh(g, padMat)); }
  // item boxes: spinning presents in a ring of light
  const boxGeo = (() => { const b = new Kit(), gold = nc({ c: '#ffd35e', m: .6, r: .25, e: .3 }); b.box([.85, .85, .85], nc({ c: '#c8243f', c2: '#fff6e6', p: PAT.flakes, k: 1.6, r: .3, e: .25, rad: .1 })); b.box([.9, .9, .16], gold); b.box([.16, .9, .9], gold); for (const s of [-1, 1]) b.tor(.17, .055, gold, [s * .15, .55, 0], [0, 0, s * .7]); b.tor(.82, .03, nc({ c: '#8fe6ff', e: 1 }), [0, 0, 0], [PI / 2, 0, 0]); return b.geometry(); })();
  const boxes = BOXES.map(b => { const m = new THREE.Mesh(boxGeo, mat); m.position.set(b.x, b.y, b.z); m.castShadow = true; group.add(m); return m; });
  return { group, boxes, cols: k.cols, lamps, animate(t) { chevrons.offset.y = -t * 1.6 % 1; boxes.forEach((m, i) => { m.rotation.y = t * 1.6 + i; m.position.y = BOXES[i].y + Math.sin(t * 2.4 + i) * .14; }); } };
}
