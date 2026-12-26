// Kit: a tiny modelling kit. Every primitive adds geometry (with per-vertex
// material data for the one shared shader) and, unless `nc`, a matching collider.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Pattern ids understood by the shader in materials.js
export const PAT = {
  plain: 0, candy: 1, wood: 2, dots: 3, stripes: 4, plaid: 5, knit: 6, ice: 7, mint: 8, ginger: 9,
  stone: 10, light: 11, fur: 12, pages: 13, window: 14, shingle: 15, puff: 16, flakes: 17, needle: 18, terrain: 19,
};

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color();
const _p = new THREE.Vector3(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), _n3 = new THREE.Matrix3();
const ZERO = [0, 0, 0];
const srgb = new Map();
function rgb(hex) {
  let a = srgb.get(hex);
  if (!a) {
    _c.set(hex);
    const h = _c.getHex(THREE.SRGBColorSpace);
    srgb.set(hex, a = [h >> 16 & 255, h >> 8 & 255, h & 255]);
  }
  return a;
}
const cache = new Map();
const cached = (key, make) => cache.get(key) || (cache.set(key, make()), cache.get(key));

export function rigid(pos = ZERO, rot = ZERO) {
  return new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1));
}

export class Kit {
  constructor() {
    this.pos = []; this.nor = []; this.loc = []; this.c1 = []; this.c2 = []; this.mt = []; this.idx = [];
    this.M = new THREE.Matrix4(); this.stack = []; this.cols = []; this.step = -1; this.lod = 1;
  }
  push(pos, rot) { this.stack.push(this.M.clone()); this.M.multiply(rigid(pos, rot)); return this; }
  pop() { this.M.copy(this.stack.pop()); return this; }

  mesh(geo, o, p = ZERO, r = ZERO, s = null) {
    _m.compose(_p.set(...p), _q.setFromEuler(_e.set(...r)), s ? _s.set(...s) : _s.set(1, 1, 1)).premultiply(this.M);
    _n3.getNormalMatrix(_m);
    const base = this.pos.length / 3, P = geo.attributes.position, N = geo.attributes.normal, k = o.k ?? 1;
    const a = rgb(o.c ?? '#ffffff'), b = rgb(o.c2 ?? o.c ?? '#ffffff');
    const pat = o.p ?? 0, R = (o.r ?? .6) * 255, Mt = (o.m ?? 0) * 255, E = Math.min(1, o.e ?? 0) * 255, S = (o.s ?? 1) * 255;
    const sx = s ? s[0] : 1, sy = s ? s[1] : 1, sz = s ? s[2] : 1;
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i);
      this.loc.push(_v.x * sx * k, _v.y * sy * k, _v.z * sz * k);
      _v.applyMatrix4(_m); this.pos.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(N, i).applyMatrix3(_n3).normalize(); this.nor.push(_v.x, _v.y, _v.z);
      this.c1.push(a[0], a[1], a[2], 255); this.c2.push(b[0], b[1], b[2], pat); this.mt.push(R, Mt, E, S);
    }
    if (geo.index) { const I = geo.index.array; for (let i = 0; i < I.length; i++) this.idx.push(I[i] + base); }
    else for (let i = 0; i < P.count; i++) this.idx.push(i + base);
    return this;
  }
  col(t, a, b, c, o, p, r) {
    if (o.nc) return;
    this.cols.push({ t, a, b, c, m: this.M.clone().multiply(rigid(p, r)), step: this.step, bounce: o.b || 0, ice: !!o.ice });
  }
  box(d, o, p = ZERO, r = ZERO) {
    const rad = Math.min(o.rad ?? .09, Math.min(...d) * .45);
    const key = `b${d}|${rad}`;
    this.mesh(cached(key, () => new RoundedBoxGeometry(d[0], d[1], d[2], rad > .12 ? 3 : 1, rad)), o, p, r);
    this.col('box', d[0] / 2, d[1] / 2, d[2] / 2, o, p, r);
    return this;
  }
  cyl(rb, h, o, p = ZERO, r = ZERO) {
    const rt = o.rt ?? rb, seg = o.seg ?? Math.max(6, Math.round((Math.max(rb, rt) > 1.2 ? 32 : Math.max(rb, rt) > .3 ? 20 : 10) * this.lod));
    const g = cached(`c${rb},${rt},${h},${seg},${o.rad}`, () => {
      const b = Math.min(o.rad ?? .07, h * .3, Math.max(rb, rt) * .4), H = h / 2, pts = [];
      const P = (x, y) => pts.push(new THREE.Vector2(Math.max(x, 0), y));
      P(0, -H); if (rb > .02) { P(rb - b * 1.3, -H); P(rb - b * .3, -H + b * .3); P(rb, -H + b); }
      P(rt + (rb - rt) * .02, H - b * 1.05);
      if (rt > .02) { P(rt - b * .3, H - b * .3); P(rt - b * 1.3, H); P(0, H); } else P(0, H);
      return new THREE.LatheGeometry(pts.map(q => q), seg);
    });
    this.mesh(g, o, p, r);
    this.col(rb === rt ? 'cyl' : 'cone', rb, rt, h / 2, o, p, r);
    return this;
  }
  sph(rad, o, p = ZERO, r = ZERO, s = null) {
    const seg = o.seg ?? Math.max(7, Math.round((rad > 1 ? 28 : rad > .25 ? (o.p === 12 ? 34 : 18) : (o.p === 12 && rad > .12 ? 22 : 10)) * this.lod));
    this.mesh(cached(`s${rad},${seg}`, () => new THREE.SphereGeometry(rad, seg, Math.ceil(seg * .7))), o, p, r, s);
    if (s) this.col('ell', rad * s[0], rad * s[1], rad * s[2], o, p, r); else this.col('sph', rad, 0, 0, o, p, r);
    return this;
  }
  // torus lying flat (axis = local Y)
  tor(R, rad, o, p = ZERO, r = ZERO, arc = Math.PI * 2) {
    const seg = o.seg ?? Math.round((R > .6 ? 36 : 18) * this.lod), g = cached(`t${R},${rad},${arc},${seg},${this.lod}`, () => { const t = new THREE.TorusGeometry(R, rad, this.lod < 1 ? 6 : 10, seg, arc); t.rotateX(-Math.PI / 2); return t; });
    this.mesh(g, o, p, r);
    if (arc > 6) this.col('tor', R, rad, 0, o, p, r);
    return this;
  }
  cap(rad, h, o, p = ZERO, r = ZERO) {
    this.mesh(cached(`p${rad},${h}`, () => new THREE.CapsuleGeometry(rad, h, 5, rad > .3 ? 18 : 10)), o, p, r);
    this.col('cap', rad, 0, h / 2, o, p, r);
    return this;
  }
  star(R, q, depth, o, p = ZERO, r = ZERO, n = 5) {
    const g = cached(`x${R},${q},${depth},${n}`, () => {
      const sh = new THREE.Shape();
      for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n + Math.PI / 2, l = i % 2 ? q : R; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * l, Math.sin(a) * l); }
      const b = Math.min(depth * .4, R * .14);
      const e = new THREE.ExtrudeGeometry(sh, { depth: depth - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b * .7, bevelOffset: -b * .7, bevelSegments: 2 });
      e.translate(0, 0, -(depth - 2 * b) / 2); return e;
    });
    this.mesh(g, { ...o }, p, r);
    if (!o.nc) this.cols.push({ t: 'cyl', a: (R + q) / 2, b: 0, c: depth / 2, m: this.M.clone().multiply(rigid(p, r)).multiply(rigid(ZERO, [Math.PI / 2, 0, 0])), step: this.step, bounce: o.b || 0, ice: !!o.ice });
    return this;
  }
  tube(pts, rad, o, seg = 40) {
    const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
    const g = new THREE.TubeGeometry(cv, seg, rad, 10);
    // local coords along the tube: y = arc length, so stripes wrap it
    const len = cv.getLength(), k = o.k ?? 1, at = this.loc.length;
    this.mesh(g, o);
    for (let i = 0; i <= seg; i++) for (let j = 0; j <= 10; j++) {
      const n = at + (i * 11 + j) * 3, a = j / 10 * Math.PI * 2;
      this.loc[n] = Math.cos(a) * rad * k; this.loc[n + 1] = i / seg * len * k; this.loc[n + 2] = Math.sin(a) * rad * k;
    }
    const e0 = cv.getPoint(0), e1 = cv.getPoint(1);
    // rounded tips carry on the tube's own coordinates, so stripes run over them without a seam
    const F = g.parameters.path.computeFrenetFrames(seg), n3 = new THREE.Matrix3().getNormalMatrix(this.M), v = new THREE.Vector3();
    for (const [pt, i, s] of [[e0, 0, 0], [e1, seg, len]]) {
      const from = this.pos.length / 3; this.sph(rad, { ...o, nc: 1, seg: 20 }, pt.toArray());
      const c = pt.clone().applyMatrix4(this.M), [T, N, B] = [F.tangents, F.normals, F.binormals].map(a => a[i].clone().applyMatrix3(n3));
      for (let q = from; q < this.pos.length / 3; q++) { v.fromArray(this.pos, q * 3).sub(c); this.loc[q * 3] = -v.dot(N) * k; this.loc[q * 3 + 1] = (s + v.dot(T)) * k; this.loc[q * 3 + 2] = v.dot(B) * k; }
    }
    if (!o.nc) {
      const n = Math.max(3, Math.round(len / 1.1)), up = new THREE.Vector3(0, 1, 0);
      for (let i = 0; i < n; i++) {
        const a = cv.getPoint(i / n), b = cv.getPoint((i + 1) / n), d = b.clone().sub(a), l = d.length();
        const m = new THREE.Matrix4().compose(a.add(b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(up, d.normalize()), new THREE.Vector3(1, 1, 1));
        this.cols.push({ t: 'cap', a: rad, b: 0, c: l / 2, m: this.M.clone().multiply(m), step: this.step, bounce: o.b || 0, ice: !!o.ice });
      }
    }
    return this;
  }
  geometry() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n), u = a => new THREE.Uint8BufferAttribute(new Uint8Array(a), 4, true);
    g.setAttribute('position', f(this.pos, 3)); g.setAttribute('normal', f(this.nor, 3)); g.setAttribute('aL', f(this.loc, 3));
    g.setAttribute('aC1', u(this.c1)); g.setAttribute('aC2', u(this.c2)); g.setAttribute('aM', u(this.mt));
    g.setIndex(this.idx.length > 0 && this.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    g.computeBoundingSphere();
    return g;
  }
}

export function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
