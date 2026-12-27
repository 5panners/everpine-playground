// The camera eases toward the next hop from every prop, and yields to the player.
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 320, height: 180 } }); let f = 0; const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) f++; };
p.on('pageerror', e => { console.log('PAGEERR', e.message); f++; });
await p.goto('file://' + process.cwd() + '/dist/everpine-playground.html?manual&fixed&q=0'); await p.waitForSelector('body[data-ready]');
const r = await p.evaluate(() => {
  const g = window.__game, { me, cv, G, L } = g; g.toSelect(false); g.start(); const run = n => { for (let i = 0; i < n; i++) g.step(1 / 30); };
  const err = () => { const t = G.aim, o = Math.atan2(t.x - me.pos.x, t.z - me.pos.z) - cv.yaw; return Math.abs(Math.atan2(Math.sin(o), Math.cos(o))); };
  const put = i => { const s = L.steps[i]; const q = (s.mv ? s.mvLocal.clone().applyMatrix4(s.mv.mat) : s.enter.clone()); q.y += .1; me.reset(q); G.from = i; };
  const bad = []; let n = 0;
  for (let i = 0; i < L.steps.length - 1; i++) { const s = L.steps[i]; if (s.bounce || s.wind) continue; put(i); run(8); if (!me.grounded || !G.aim) continue; const t = Math.atan2(G.aim.x - me.pos.x, G.aim.z - me.pos.z); cv.yaw = t + 1.6; G.lookT = -9; G.ease = 0; run(150); if (!G.aim || !me.grounded) continue; n++; if (err() > .2) bad.push(`${i} ${s.name} ${err().toFixed(2)}`); }
  put(3); run(10); const t = () => Math.atan2(G.aim.x - me.pos.x, G.aim.z - me.pos.z); cv.yaw = t() + 2; G.ease = 0; const a = cv.yaw; run(12); const first = Math.abs(cv.yaw - a); const c = cv.yaw; run(12); const second = Math.abs(cv.yaw - c);
  cv.yaw = t() + 2; G.lookT = G.now; const d = cv.yaw; run(30); const held = Math.abs(cv.yaw - d); run(150); return { n, bad, first, second, held, after: err() };
});
ok(r.bad.length === 0, `faces the next hop from ${r.n} props ${r.bad.join(', ')}`); ok(r.second > r.first * 2 && r.first < .15, `eases in: ${r.first.toFixed(2)} then ${r.second.toFixed(2)} rad per 0.4 s`);
ok(r.held === 0, 'holds still after the player looks around'); ok(r.after < .2, 'then resumes');
// whatever is behind the player, the camera never closes in until they vanish
const z = await p.evaluate(() => {
  const g = window.__game, { me, cv, G, L } = g, run = n => { for (let i = 0; i < n; i++) g.step(1 / 30); }; let n = 0, worst = 99;
  for (let i = 0; i < L.steps.length; i++) {
    const s = L.steps[i]; if (!['globe', 'crystal', 'stars', 'books', 'canes'].includes(s.name)) continue;
    for (const pt of [s.enter, ...s.way, s.exit]) { const q = pt.clone(); q.y += .1; me.reset(q); G.from = i; G.lookT = G.now + 999; run(20); for (let a = 0; a < 8 && me.grounded; a++) { cv.yaw = a * Math.PI / 4; cv.pitch = .26; G.lookT = G.now + 999; run(20); n++; worst = Math.min(worst, cv.d); } }
  }
  G.lookT = -9; return { n, worst };
});
ok(z.n > 80 && z.worst > 2.5, `camera keeps its distance in ${z.n} views, closest ${z.worst.toFixed(1)} m`);
// portrait phones: the middle of the next platform sits in the middle of the screen
await p.setViewportSize({ width: 195, height: 422 });
const x = await p.evaluate(() => {
  const g = window.__game, { me, cv, G, L, cam } = g; dispatchEvent(new Event('resize')); const run = n => { for (let i = 0; i < n; i++) g.step(1 / 30); }, xs = [];
  for (let i = 0; i < L.steps.length - 2 && xs.length < 12; i++) {
    const s = L.steps[i], n = L.steps[i + 1]; if (s.bounce || s.wind || s.mv || n.mv || n.way.length) continue;
    const q = s.exit.clone(); q.y += .1; me.reset(q); G.from = i; run(8); if (!me.grounded || !G.aim) continue; cv.yaw = Math.atan2(G.aim.x - me.pos.x, G.aim.z - me.pos.z) + .8; G.lookT = -9; G.ease = 0; run(150); if (!me.grounded || G.from !== i) continue;
    cam.updateMatrixWorld(); xs.push(Math.abs(n.enter.clone().lerp(n.exit, .5).setY(n.enter.y).project(cam).x));
  }
  return { n: xs.length, worst: Math.max(...xs) };
});
ok(x.n > 5 && x.worst < .15, `portrait: next platform centred from ${x.n} props, worst ${x.worst.toFixed(2)} of half a screen`);
await b.close(); process.exit(f ? 1 : 0);
