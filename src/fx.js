import * as THREE from 'three';
import { U } from './materials.js';
// CPU particles: puffs, sparkles, smoke, fireworks
export class Particles {
  constructor(n = 1400) {
    this.n = n; this.i = 0; this.d = Array.from({ length: n }, () => ({ l: 0 })); const g = this.g = new THREE.BufferGeometry(); this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 4); this.s = new Float32Array(n * 2);
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('c', new THREE.BufferAttribute(this.c, 4)); g.setAttribute('s', new THREE.BufferAttribute(this.s, 2));
    this.o = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uRes: U.uRes },
      vertexShader: `attribute vec4 c;attribute vec2 s;uniform vec2 uRes;varying vec4 vC;varying float vG;void main(){vec4 v=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=c.a>0.?clamp(s.x*uRes.y*1.3/-v.z,1.,uRes.y*.3):0.;vC=c;vG=s.y;}`,
      fragmentShader: `varying vec4 vC;varying float vG;void main(){float r=length(gl_PointCoord-.5)*2.;float a=mix(smoothstep(1.,.2,r),exp(-r*r*7.)+smoothstep(.3,.1,r),vG)*vC.a;gl_FragColor=vec4(vC.rgb*a,a*(1.-vG));}` })); this.o.frustumCulled = false; this.o.renderOrder = 9; this.col = new THREE.Color();
  }
  add(x, y, z, vx, vy, vz, life, size, color, o = {}) { const q = this.d[this.i], c = this.col.set(color), k = o.k ?? 1; Object.assign(q, { l: life, L: life, vx, vy, vz, s: size, g: o.g ?? 0, drag: o.drag ?? 1.5, grow: o.grow ?? 0, a: o.a ?? .8, r: c.r * k, gr: c.g * k, b: c.b * k, add: o.add ? 1 : 0 }); this.p.set([x, y, z], this.i * 3); this.i = (this.i + 1) % this.n; }
  puff(p, n = 8, v = 1.6, size = .28, color = '#f3f5ff', up = .8) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = v * (.4 + Math.random() * .7); this.add(p.x, p.y + .08, p.z, Math.cos(a) * r, up * Math.random(), Math.sin(a) * r, .45 + Math.random() * .4, size * (.6 + Math.random() * .8), color, { grow: .7, a: .55, drag: 3 }); } }
  spark(p, n = 14, color = '#ffd36a', v = 3) { for (let i = 0; i < n; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.28, r = Math.sqrt(1 - u * u) * v * (.4 + Math.random() * .6); this.add(p.x, p.y, p.z, Math.cos(a) * r, u * v, Math.sin(a) * r, .5 + Math.random() * .5, .12, color, { add: 1, g: 3, k: 2.2, a: 1 }); } }
  firework(p, color) { for (let i = 0; i < 110; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.28, v = 15 * (.85 + Math.random() * .2), r = Math.sqrt(1 - u * u) * v; this.add(p.x, p.y, p.z, Math.cos(a) * r, u * v, Math.sin(a) * r, 1.4 + Math.random() * .9, .55, i % 5 ? color : '#ffffff', { add: 1, g: 4, k: 3, a: 1, drag: 1.6 }); } }
  update(dt) {
    let live = 0; for (let i = 0; i < this.n; i++) { const q = this.d[i]; if (q.l <= 0) { this.c[i * 4 + 3] = 0; continue; } live++; q.l -= dt; const f = Math.exp(-q.drag * dt); q.vx *= f; q.vz *= f; q.vy = q.vy * f - q.g * dt; this.p[i * 3] += q.vx * dt; this.p[i * 3 + 1] += q.vy * dt; this.p[i * 3 + 2] += q.vz * dt; const t = Math.max(0, q.l / q.L); this.c[i * 4] = q.r; this.c[i * 4 + 1] = q.gr; this.c[i * 4 + 2] = q.b; this.c[i * 4 + 3] = q.a * Math.min(1, t * 2) * Math.min(1, (1 - t) * 8 + .2); this.s[i * 2] = q.s * (1 + q.grow * (1 - t) * 2); this.s[i * 2 + 1] = q.add; }
    // nothing to send to the graphics card while the air is clear (once more after the last one dies)
    if (live || this.live) for (const k of ['position', 'c', 's']) this.g.attributes[k].needsUpdate = true; this.live = live;
  }
}

// tracks left in the snow by boards and sleds: a ring of thin quads that fill back in
export class Trails {
  constructor(n = 700) {
    this.n = n; this.i = 0; const g = this.g = new THREE.BufferGeometry(); this.p = new Float32Array(n * 12); this.born = new Float32Array(n * 4).fill(-999); const idx = [];
    for (let i = 0; i < n; i++) { const a = i * 4; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('born', new THREE.BufferAttribute(this.born, 1)); g.setIndex(idx);
    this.o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, uniforms: { uTime: U.uTime, uNight: U.uNight },
      vertexShader: `attribute float born;uniform float uTime;varying float vA;void main(){vA=clamp(1.-(uTime-born)/14.,0.,1.);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float uNight;varying float vA;void main(){gl_FragColor=vec4(mix(vec3(.2,.27,.62),vec3(.03,.05,.16),uNight),.3*vA);}` })); this.o.frustumCulled = false; this.o.renderOrder = 2; this.last = new Map();
  }
  // key: one per track; a, b: the two edges where it is now
  mark(key, ax, ay, az, bx, by, bz) {
    const q = this.last.get(key), t = U.uTime.value; this.last.set(key, [ax, ay, az, bx, by, bz, t]);
    if (!q || t - q[6] > .2) return; const d = Math.hypot(ax - q[0], az - q[2]); if (d > 4) return; if (d < .25) { this.last.set(key, q); q[6] = t; return; }
    this.p.set([q[0], q[1], q[2], q[3], q[4], q[5], ax, ay, az, bx, by, bz], this.i * 12); this.born.fill(t, this.i * 4, this.i * 4 + 4); this.i = (this.i + 1) % this.n; this.g.attributes.position.needsUpdate = this.g.attributes.born.needsUpdate = true;
  }
}
