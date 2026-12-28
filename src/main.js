import * as THREE from 'three';
import { buildLevel, treeColliders, LEVELS, treeR } from './level.js';
import { World, Player } from './physics.js';
import { ground, onIce, BOUND, TREE_ZONE } from './terrain.js';
import { U, setProgress, light, skyDome, snowfall, surface } from './materials.js';
import { buildScenery, levelMeshes } from './scenery.js';
import { insideHome } from './homes.js';
import { Presents } from './presents.js';
import { Rides } from './rides.js';
import { circuitModel, surface as snowTop, PTS, START, LAPS } from './circuit.js';
import { Race, ITEMS, TIERS, GRID, raceTime } from './race.js';
import { Fishing } from './fishing.js';
import { Playground } from './playground.js';
import { signpost } from './signs.js';
import { Balance, R as BALL, FALL } from './snowball.js';
import { Boarder, boardModel, snowAt, FOOT } from './board.js';
import { Menus, pads, anyPad, orbit } from './ui.js';
import { Versus, GAMES } from './versus.js';
import { Character, CAST, ACCENTS } from './characters.js';
import { Kit, PAT } from './kit.js';
import { Particles, Trails } from './fx.js';
import { Post } from './post.js';
import { Audio } from './audio.js';
import { Net, available, normalise, MAX } from './net.js';
import { drawQr } from './qr.js';

const $ = id => document.getElementById(id), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), damp = (r, dt) => 1 - Math.exp(-r * dt);
const params = new URLSearchParams(location.search), TOUCH = matchMedia('(pointer:coarse)').matches;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('everpine.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('everpine.' + k, JSON.stringify(v)); } catch { /* storage may be off */ } } };
const cfg = Object.assign({ sky: 'climb', dayLen: 6, q: TOUCH ? 1 : 2, sens: 1, music: .7, vol: .8, name: '', char: 'pip', accents: {}, mode: 'cozy' }, store.get('cfg', {})); const save = () => store.set('cfg', cfg);
if (params.has('q')) cfg.q = +params.get('q');
const fmt = t => { const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`; };

// ---------- renderer ----------
const canvas = $('c'); let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); } catch { $('load').innerHTML = '<p>This game needs WebGL 2. On a phone, open it in your web browser (Safari or Chrome). On a computer, try turning on hardware acceleration.</p>'; throw new Error('no webgl2'); }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.info.autoReset = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, 1, .12, 5200), post = new Post(renderer, scene, cam);
const sun = new THREE.DirectionalLight('#fff', 3); sun.castShadow = true; scene.add(sun, sun.target); const hemi = new THREE.HemisphereLight('#fff', '#fff', 1); scene.add(hemi);
Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 1, far: 260 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .06; sun.shadow.mapSize.set(cfg.q === 2 ? 3072 : cfg.q ? 2048 : 1024, cfg.q === 2 ? 3072 : cfg.q ? 2048 : 1024);
const sky = skyDome(); scene.add(sky); const pm = new THREE.PMREMGenerator(renderer), envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(sky.geometry, sky.material)); let envRT = null, envT = -1;
const pool = Array.from({ length: cfg.q ? 4 : 2 }, () => { const l = new THREE.PointLight('#ffab55', 0, 15, 1.7); scene.add(l); return l; });

// ---------- world ----------
let L = buildLevel(); const S = buildScenery(scene, L, cfg.q); let movers = [...L.movers, ...S.movers]; for (const c of L.cols) c.level = true;
const circuit = circuitModel(S.mat); scene.add(circuit.group);
const world = new World([...L.cols, ...S.cols, ...circuit.cols, ...treeColliders(L.HT)], movers, snowTop, L.zones); world.iceGround = onIce;
const trails = new Trails(); scene.add(trails.o);
const fx = new Particles(), flakes = snowfall(cfg.q === 2 ? 4500 : cfg.q ? 2600 : 1200); scene.add(fx.o, flakes);
const presents = new Presents(scene, S.mat, S.homes), rides = new Rides(scene, S.mat, world, [...S.parking, ...GRID.map(([x, z, yaw], i) => [x, z, yaw, 'sled', ['#e2304a', '#2f7de0'][i]])], L.HT);
rides.surface = snowTop; rides.list.slice(-GRID.length).forEach((v, i) => v.gp = i);
const nc = o => ({ ...o, nc: 1 }), bk = new Kit(); bk.lod = .7; { const g = nc({ c: '#ffc23f', m: 1, r: .18, s: 0, e: .1 }); bk.sph(.3, g, [0, 0, 0]); bk.tor(.31, .035, g); bk.tor(.09, .03, g, [0, .36, 0], [Math.PI / 2, 0, 0]); bk.box([.06, .2, .1], nc({ c: '#4a2a10', s: 0 }), [0, -.22, .2], [.7, 0, 0]); for (const s of [-1, 1]) bk.sph(.12, nc({ c: '#d61f3a', r: .4, s: 0 }), [s * .13, .34, 0], [0, 0, s * .4], [1.2, .65, .4]); }
const bellGeo = bk.geometry(), bellMat = surface(), bellsFor = n => { const m = new THREE.InstancedMesh(bellGeo, bellMat, n); m.frustumCulled = false; scene.add(m); return m; }; let bellM = bellsFor(L.bells.length), got = new Set();
const ballK = new Kit(); ballK.sph(.16, nc({ c: '#ffffff', p: PAT.puff, r: .95 })); const ballM = new THREE.InstancedMesh(ballK.geometry(), S.mat, 48); ballM.frustumCulled = false; ballM.castShadow = true; scene.add(ballM); let balls = [];
const blob = new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, uniforms: { a: { value: .5 } }, vertexShader: 'varying vec2 v;void main(){v=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float a;varying vec2 v;void main(){float r=length(v);gl_FragColor=vec4(.06,.06,.2,a*smoothstep(1.,.35,r));}' })); blob.renderOrder = 4; scene.add(blob);

// ---------- game state ----------
const G = { st: 'title', multi: false, paused: false, t: 0, run: 0, running: false, done: false, falls: 0, peak: 0, best: 0, check: 0, region: -1, race: 0, mode: cfg.mode, level: 1, rank: [] };
const me = new Player(); let hero = new Character(cfg.char, cfg.accents[cfg.char]); scene.add(hero.root); const audio = new Audio(); audio.vol = cfg.vol; audio.mus = cfg.music;
const cv = { yaw: 0, pitch: .24, dist: 6.4, d: 6.4, pos: V(), tgt: V(), shake: 0, fov: 58 }; const remotes = new Map(); let net = null;
const inp = { x: 0, z: 0, jump: false, held: false, sprint: false }, keys = new Set(); let locked = false, touch = { x: 0, y: 0, id: null };
const wt = () => ((net ? net.clock() : performance.timeOrigin + performance.now()) / 1000) % 36000;
const alt = () => Math.max(0, me.pos.y - L.start.y);
const atTree = p => Math.hypot(p.x, p.z) < TREE_ZONE;

function toast(a, b = '', ms = 2600, cls = '') { const e = document.createElement('div'); e.className = 'toast ' + cls; const h = document.createElement('b'); h.textContent = a; e.append(h); if (b) { const s = document.createElement('span'); s.textContent = b; e.append(s); } $('toasts').append(e); while ($('toasts').children.length > 3) $('toasts').firstChild.remove(); setTimeout(() => { e.classList.add('bye'); setTimeout(() => e.remove(), 400); }, ms); }
const show = (...ids) => document.querySelectorAll('.scr').forEach(e => e.classList.toggle('on', ids.includes(e.id)));

// ---------- character line-up ----------
const D = V(Math.sin(L.startYaw), 0, Math.cos(L.startYaw)), Q = V(D.z, 0, -D.x), line = CAST.map((c, i) => { const ch = new Character(c.id, cfg.accents[c.id]), s = i - 3.5; ch.home = L.start.clone().addScaledVector(D, -4.6 - Math.abs(s) * .12 + s * s * .1).addScaledVector(Q, s * 1.32); ch.home.y = ground(ch.home.x, ch.home.z); ch.root.position.copy(ch.home); ch.yaw = L.startYaw + s * .06; ch.off = 0; scene.add(ch.root); return ch; });
let sel = Math.max(0, CAST.findIndex(c => c.id === cfg.char));
function reskin(i) { const o = line[i], n = new Character(CAST[i].id, cfg.accents[CAST[i].id]); n.home = o.home; n.off = o.off; n.yaw = o.yaw; n.root.position.copy(o.root.position); scene.remove(o.root); scene.add(n.root); line[i] = n; }
function pick(i, wave = true) {
  sel = (i + CAST.length) % CAST.length; const c = CAST[sel]; cfg.char = c.id; save(); $('cname').textContent = c.name; $('ckind').textContent = c.kind; $('cline').textContent = c.line; if (wave) { line[sel].play(1 + Math.floor(Math.random() * 3)); line[sel].squash(3); audio.play('ui'); }
  const a = cfg.accents[c.id] ?? c.accent; $('acc').replaceChildren(...ACCENTS.map((x, j) => { const b = document.createElement('button'); b.type = 'button'; b.style.background = x; b.className = j === a ? 'on' : ''; b.setAttribute('aria-label', `Outfit colour ${j + 1}`); b.setAttribute('aria-pressed', j === a); b.onclick = () => { cfg.accents[c.id] = j; save(); reskin(sel); pick(sel); }; return b; }));
}

// ---------- the three climbs ----------
const climbs = new Map([[1, { L, group: S.climb }]]), sceneLamps = S.lampPos;
const lampsFor = () => S.lampPos = [...sceneLamps, ...L.lamps, ...L.fires]; lampsFor();
function setLevel(n) {
  n = LEVELS[n - 1] ? n : 1;
  if (n !== G.level) {
    endAct(false); climbs.get(G.level).group.visible = false;
    let c = climbs.get(n); if (!c) { const l = buildLevel(n), group = levelMeshes(l, S.mat); scene.add(group); climbs.set(n, c = { L: l, group }); }
    c.group.visible = true; L = c.L; G.level = n; movers = [...L.movers, ...S.movers]; world.setLevel(L.cols, movers, L.zones, wt());
    scene.remove(bellM); bellM.dispose(); bellM = bellsFor(L.bells.length); got = new Set(); me.on = null; me.mantle = null; lampsFor(); net?.update({ lv: n, best: 0, done: 0, bells: 0 });
  }
  for (const b of document.querySelectorAll('[data-lv]')) b.setAttribute('aria-pressed', +b.dataset.lv === n);
  $('levelline').textContent = LEVELS[n - 1].blurb; modeline();
}
const bestKey = mode => 'best.' + mode + (G.level > 1 ? '.' + G.level : '');

// ---------- flow ----------
function toSelect(multi) { G.multi = multi; G.st = 'select'; show('select'); $('pwrow').hidden = !multi; $('qrrow').hidden = !multi; if (multi) drawQr($('qr1')); $('go').textContent = multi ? 'Join the climb' : 'Start climbing'; $('msg').textContent = ''; audio.start(); audio.play('ui'); pick(sel, false); line[sel].play(1); const off = multi && !available(); $('offline').hidden = !off; $('go').disabled = off; if (!TOUCH && menus.mode !== 'pad') (multi && cfg.name ? $('pw') : $('name')).focus(); }
function setMode(m) { G.mode = cfg.mode = m; save(); for (const k of ['cozy', 'classic']) { $('m-' + k).setAttribute('aria-pressed', m === k); } modeline(); }
function modeline() { $('modeline').textContent = G.mode === 'cozy' ? `${L.checks.length - 1} lanterns save your progress. ${hint('Tap the arrow', 'Press R', 'Press Y')} to return to the last one.` : 'No lanterns, no mercy. If you fall, you fall.'; }
const profile = () => ({ name: cfg.name || CAST[sel].name, char: cfg.char, accent: cfg.accents[cfg.char] ?? CAST[sel].accent, best: 0, done: 0, bells: 0, lv: G.level });
async function start() {
  cfg.name = $('name').value.trim().slice(0, 14); save();
  if (G.multi) {
    const pw = normalise($('pw').value); if (pw.length < 3) { $('msg').textContent = 'Pick a password of at least 3 characters, and give your friends the same one.'; $('pw').focus(); return; }
    $('go').disabled = true; $('msg').textContent = 'Opening the lodge…';
    try { if (net) net.leave(); net = new Net(handlers); await net.join(pw, profile()); $('room').textContent = pw; } catch (e) { console.error(e); net?.leave(); net = null; $('msg').textContent = 'Could not open a connection. Check your internet and try again.'; $('go').disabled = false; return; }
    $('go').disabled = false;
  }
  scene.remove(hero.root); hero = new Character(cfg.char, cfg.accents[cfg.char]); scene.add(hero.root); line.forEach(c => c.root.visible = false);
  G.st = 'play'; reset(); show('hud'); if (!TOUCH) lock(); $('mp').hidden = !net; roster(); setPause(false); const sent = G.goTrack; if (sent) { G.goTrack = false; toTrack(); }
  if (!sent) toast(net ? 'You are in the valley' : 'Climb the Everpine', hint('Drag left to move, right to look', 'WASD to move, Space to jump, Shift to run', 'Left stick moves, A jumps, RT runs, Start pauses'), 5200); if (net) toast('Waiting for friends', 'Anyone with the same password joins right here', 5200);
}
function reset() { endAct(false); balance.reset(); dismount(false); presents.reset(); for (const v of rides.list) if (!v.rider) rides.park(v); me.reset(L.start.clone(), L.startYaw); cv.yaw = L.startYaw; cv.pitch = .2; Object.assign(G, { run: 0, running: false, done: false, falls: 0, peak: me.pos.y, best: 0, check: 0, region: -1, from: -1, ease: 0, lookT: -9 }); got = new Set(); $('t-check').hidden = G.mode !== 'cozy'; cam.position.copy(me.pos).add(V(0, 3, 0)).addScaledVector(D, -7); cv.pos.copy(me.pos).add(V(0, 1.2, 0)); $('end').classList.remove('on'); hud(true); if (net) { net.update({ best: 0, done: 0, bells: 0 }); roster(); } }
function quit() { $('end').classList.remove('on'); endAct(false); dismount(false); net?.leave(); net = null; for (const r of remotes.values()) dropRemote(r); remotes.clear(); G.st = 'title'; G.paused = false; line.forEach(c => c.root.visible = true); show('title'); document.exitPointerLock?.(); }
function setPause(p) { G.paused = p; $('pause').classList.toggle('on', p); if (p) { document.exitPointerLock?.(); keys.clear(); inp.x = inp.z = 0; } $('p-room').hidden = !net; $('p-qr').hidden = !net; if (net && p) drawQr($('qr2')); $('p-reset').textContent = net ? 'Back to the start' : 'Restart the climb'; }
function toLantern() { if (G.st !== 'play') return; if (G.ride?.gp !== undefined) { dismount(); return; } if (G.done) return; if (G.act?.board) { dropTo(rider.run); return; } if (G.mode !== 'cozy') { toast('Classic climb', 'No lanterns in this mode. Restart from the menu.'); return; } const c = L.checks[G.check]; endAct(false); dismount(false); fx.puff(me.pos, 18, 3); me.reset(c.pos.clone(), L.startYaw); const s = L.steps[Math.max(0, c.step)], d = V().setFromMatrixColumn(s.base, 0); cv.yaw = me.yaw = Math.atan2(d.x, d.z); G.peak = me.pos.y; fx.puff(me.pos, 18, 3); audio.play('check'); $('back').hidden = true; }
function lock() { try { const p = canvas.requestPointerLock?.(); p?.catch?.(() => { }); } catch { /* drag to look instead */ } }

// ---------- multiplayer ----------
function freeRide(r) { if (r.ride) { if (r.ride.rider === r.id) { r.ride.rider = null; r.ride.vy = 0; r.ride.speed = 0; r.ride.roll = 0; r.ride.pos.y = ground(r.ride.pos.x, r.ride.pos.z); rides.place(r.ride); if (r.ride.gp !== undefined) rides.park(r.ride); } r.ride = null; } }
function dropRemote(r) { r.deck && scene.remove(r.deck); r.bm?.parent && scene.remove(r.bm); freeRide(r); scene.remove(r.ch.root); r.tag.remove(); world.dyn = world.dyn.filter(c => c !== r.col); }
const handlers = {
  peer(o, isNew) {
    if (o.spec) { if (isNew && G.st !== 'host') toast('Big screen connected', 'Your climb is on the TV'); return; }
    let r = remotes.get(o.id); if (r && (r.char !== o.char || r.accent !== o.accent)) { dropRemote(r); r = null; }
    if (!r) { const tag = document.createElement('div'); tag.className = 'tag'; $('tags').append(tag); const ch = new Character(o.char, o.accent); scene.add(ch.root); ch.root.visible = false; const col = { t: 'sph', a: .44, soft: true, inv: new Float64Array([1, 0, 0, 0, 0, 1, 0, -999, 0, 0, 1, 0]), x: 0, y: -999, z: 0, step: -9, bounce: 0 }; world.dyn.push(col); r = { id: o.id, ch, tag, col, char: o.char, accent: o.accent, buf: [], pos: V(), v: V(), alive: false }; remotes.set(o.id, r); }
    r.o = o; r.tag.textContent = o.name; if (isNew && G.st !== 'host') { toast(`${o.name} joined`, `${remotes.size + 1} of ${MAX} climbers`); audio.play('check'); } roster();
  },
  left(o) { const r = remotes.get(o.id); if (r) { dropRemote(r); remotes.delete(o.id); toast(`${o.name} left the valley`); roster(); } },
  state(o, f) { if (o.spec) return; const r = remotes.get(o.id); if (!r) return; const now = performance.now() / 1000; let dl = now - f[0]; if (r.dl === undefined || Math.abs(dl - r.dl) > 1) { r.dl = dl; r.buf.length = 0; } else r.dl += (dl - r.dl) * (dl < r.dl ? .2 : .02); r.buf.push(f); if (r.buf.length > 14) r.buf.shift(); },
  event(o, e) {
    if (G.st === 'host') { if (e.k === 'gpf') toast(`${o.name} finished the Grand Prix`, raceTime(+e.t || 0), 6000, 'gold'); if (e.k === 'fall') announceFall(o.name, clamp(Math.round(+e.d) || 0, 1, 400)); else if (e.k === 'race') setLevel(e.lv | 0); else if (e.k === 'done') toast(`${o.name} reached the star`, fmt(+e.t || 0), 6000, 'gold'); }
    const r = remotes.get(o.id); if (!r) return; const nums = a => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite);
    if (e.k === 'throw' && nums(e.p) && nums(e.v)) { r.ch.play(4); balls.push({ p: V(...e.p), v: V(...e.v).clampLength(0, 40), l: 4, own: o.id }); }
    else if (e.k === 'gp') { if (Number.isFinite(e.at)) gp.invited(e.at); }
    else if (e.k === 'gpf') gp.friendFinished(+e.t || 0);
    else if (e.k === 'gpz') gp.hit();
    else if (e.k === 'emote') r.ch.play(clamp(e.e | 0, 1, 3));
    else if (e.k === 'race' && G.st !== 'host') countdown(e.mode === 'classic' ? 'classic' : 'cozy', o.name, clamp((+e.at || 0) - net.clock(), 200, 5000), e.lv | 0);
    else if (e.k === 'drop' && nums(e.p) && nums(e.v)) spawnDrop(V(...e.p), V(...e.v).clampLength(0, 30), Math.abs(e.t | 0) % 14);
    else if (e.k === 'done' && G.st !== 'host') { toast(`${o.name} reached the star`, fmt(+e.t || 0), 6000, 'gold'); audio.play('win'); burst(6); }
  }, error(e) { if (e.code === 'room-full') { toast('This room is full', 'Six climbers is the limit. Try another password.', 7000); if (!remotes.size) quit(); } else if (e.code === 'peer-connect-failed') toast('One friend could not connect', 'Their network may block direct connections.', 6000); else console.warn('net', e.code, e.message); },
};
// ---------- big-screen host ----------
// what the big screen says when somebody comes off: {n} is the climber, {d} how far
const SHORT = ['{n} missed a step. {d} m of regret.', '{n} has gone to check on the snow. It is {d} m down.', 'Butter-fingers {n} slid {d} m.', '{n} took the express lift. Down. {d} m.', 'An elf saw {n} drop {d} m and is telling everyone.'];
const LONG = ['{n} just fell {d} m. Santa has added it to the list.', 'Look out below! {n} is delivering themselves, {d} m straight down.', '{n} plunged {d} m. The reindeer are laughing.', '{d} metres! {n} will be finding snow in their socks until Easter.', '{n} fell {d} m and would like it noted that they meant to.'];
let lastQuip = '', fallT = 0;
function announceFall(name, d) {
  const pool = (d >= 25 ? LONG : SHORT).filter(q => q !== lastQuip), q = lastQuip = pool[Math.floor(Math.random() * pool.length)], el = $('hfall');
  $('hfd').textContent = `▼ ${d} m`; $('hfq').textContent = q.replace('{n}', () => name).replace('{d}', d);
  el.hidden = false; el.style.animation = 'none'; el.offsetWidth; el.style.animation = ''; clearTimeout(fallT); fallT = setTimeout(() => el.hidden = true, 6000); audio.play('fall', Math.min(1, d / 60));
}
const hostSet = { a: 0, lvT: 0, rT: 0 };
function hostCam(dt) {
  const list = [...remotes.values()].filter(r => r.o && (r.o.lv || 1) === G.level), H = L.topY - L.start.y; let top = 0;
  for (const r of list) top = Math.max(top, r.o.now || 0);
  const span = clamp(top + 34, 70, H + 10), cy = L.start.y + span * .47 - 4;
  hostSet.a += dt * .05; hostSet.sp ??= span; hostSet.cy ??= cy; hostSet.sp += (span - hostSet.sp) * damp(.7, dt); hostSet.cy += (cy - hostSet.cy) * damp(.7, dt);
  const sp = hostSet.sp, d = treeR(hostSet.cy - L.start.y, L.HT) + 24 + sp * 1.05, tgtY = hostSet.cy;
  camA.set(Math.cos(hostSet.a) * d, Math.max(hostSet.cy + sp * .08, L.start.y + 6), Math.sin(hostSet.a) * d); camB.set(0, tgtY, 0); cv.fov = 50;
  if (!G.snap) { cam.position.copy(camA); cv.tgt.copy(camB); G.snap = 1; } cam.position.copy(camA); cv.tgt.copy(camB); cam.lookAt(cv.tgt);
  hero.root.visible = false; blob.visible = false; post.fin.uniforms.uSpeed.value = 0; audio.wind(3, 0); line.forEach(c => c.root.visible = false);
  hostSet.rT -= dt; if (hostSet.rT <= 0) { hostSet.rT = .5; hostRoster(H); }
}
function hostRoster(H) {
  const all = [...remotes.values()].map(r => r.o).filter(Boolean); $('hw').hidden = all.length > 0;
  const lv = all[0]?.lv || 1; if (all.length && all.every(o => (o.lv || 1) !== G.level) && performance.now() > hostSet.lvT) { hostSet.lvT = performance.now() + 4000; setLevel(lv); }
  $('hl').replaceChildren(...all.sort((a, b) => (a.done || 1e9) - (b.done || 1e9) || (b.now || 0) - (a.now || 0)).map(o => { const li = document.createElement('li'), i = document.createElement('i'), n = document.createElement('span'), v = document.createElement('em'), bar = document.createElement('b'), u = document.createElement('u'); i.style.background = u.style.background = ACCENTS[o.accent] || '#fff'; n.textContent = o.name; v.textContent = o.done ? fmt(o.done) : `${Math.max(0, Math.round(o.now || 0))} m`; u.style.width = (o.done ? 100 : clamp((o.now || 0) / H, 0, 1) * 100) + '%'; bar.append(u); li.append(i, n, v, bar); return li; }));
}
async function openHost() {
  const pw = normalise($('hpw').value); if (pw.length < 3) { $('hmsg').textContent = 'Type the same password your climbers use (3 or more characters).'; return; }
  if (!available()) { $('hmsg').textContent = 'This browser cannot make direct connections.'; return; }
  $('hgo').disabled = true; $('hmsg').textContent = 'Opening the lodge…';
  try { if (net) net.leave(); net = new Net(handlers); await net.join(pw, { name: 'Big screen', char: cfg.char, accent: 0, best: 0, done: 0, bells: 0, lv: G.level, spec: true }, true); } catch (e) { console.error(e); net?.leave(); net = null; $('hmsg').textContent = 'Could not open a connection. Check your internet and try again.'; $('hgo').disabled = false; return; }
  $('hgo').disabled = false; $('hmsg').textContent = ''; $('hroom').textContent = pw; drawQr($('hq')); line.forEach(c => c.root.visible = false); hostSet.sp = hostSet.cy = undefined; $('hfall').hidden = true; G.st = 'host'; G.snap = 0; show('host'); $('hw').hidden = false; hostRoster(L.topY - L.start.y); audio.start();
}
function countdown(mode, who, ms, level) { setLevel(level); G.mode = mode; G.race = performance.now() + ms; G.cd = 9; toast(`${who} started a race`, mode === 'classic' ? 'Classic rules: no lanterns' : 'Cozy rules: lanterns on'); reset(); setPause(false); }
function race() { if (!net) return; const at = net.clock() + 4000; net.event({ k: 'race', at, mode: cfg.mode, lv: G.level }); countdown(cfg.mode, 'You', 4000, G.level); if (!TOUCH) lock(); }
function roster() { if (!net) return; const all = [{ name: cfg.name || hero.def.name, lv: G.level, best: G.best, done: G.done ? G.run : 0, accent: cfg.accents[cfg.char] ?? hero.def.accent, me: 1 }, ...[...remotes.values()].map(r => r.o)]; $('mpn').textContent = `${all.length}/${MAX}`; $('mpl').replaceChildren(...all.sort((a, b) => (a.done || 1e9) - (b.done || 1e9) || b.best - a.best).map(o => { const li = document.createElement('li'), i = document.createElement('i'), n = document.createElement('span'), v = document.createElement('em'); i.style.background = ACCENTS[o.accent] || '#fff'; n.textContent = o.name; v.textContent = (o.done ? fmt(o.done) : `${Math.round(o.best)} m`) + ((o.lv || 1) !== G.level ? ` (level ${o.lv || 1})` : ''); if (o.me) li.className = 'me'; li.append(i, n, v); return li; })); }
function throwBall() { if (G.st !== 'play' || G.paused || G.ride || G.act || G.now - (G.lt || 0) < .45) return; G.lt = G.now; hero.play(4); me.yaw = cv.yaw; audio.play('throw'); const f = V(Math.sin(cv.yaw) * Math.cos(cv.pitch - .2), -Math.sin(cv.pitch - .2) + .04, Math.cos(cv.yaw) * Math.cos(cv.pitch - .2)), p = me.pos.clone().add(V(0, 1.05, 0)).addScaledVector(f, .6), v = f.multiplyScalar(23).addScaledVector(me.vel, .5); balls.push({ p, v, l: 4, own: 'me' }); net?.event({ k: 'throw', p: p.toArray(), v: v.toArray() }); }
function emote(e) { if (G.st === 'play') { hero.play(e); net?.event({ k: 'emote', e }); } }
function burst(n) { for (let i = 0; i < n; i++) setTimeout(() => { const a = Math.random() * 6.28, r = 16 + Math.random() * 22, p = V(Math.cos(a) * r, L.topY + 8 + Math.random() * 20, Math.sin(a) * r); fx.firework(p, ['#ff5a5a', '#ffd35e', '#6be08f', '#6fb4ff', '#ff8fd0'][i % 5]); if (me.pos.y > L.topY - 90) audio.play('boom'); }, i * 420 + Math.random() * 200); }

// ---------- presents and snowmobiles ----------
function action() {
  if (G.st !== 'play' || G.paused || G.done) return null;
  if (G.act?.board) { if (rider.down > 0) return null; if (Math.hypot(rider.pos.x, rider.pos.z) < FOOT + 14) return { lift: true, label: 'Ride the chairlift up' }; return rider.grounded && rider.speed < 6 ? { off: true, label: 'Take the board off' } : null; }
  if (G.act) return G.act.play || G.act.ball ? { off: true, label: 'Get off' } : null; if (G.ride?.gp !== undefined) return raceAction(); if (G.ride) return G.ride.grounded || G.ride.type === 'sled' ? { ride: null, label: G.ride.type === 'sled' ? 'Hop off' : 'Climb out' } : null;
  if (!me.grounded) return null; let v = rides.free(me.pos);
  if (Math.hypot(stand.x - me.pos.x, stand.z - me.pos.z) < 2.8 && Math.abs(stand.y - me.pos.y) < 2) return { board: true, label: 'Go snowboarding' };
  // whichever is closer wins, so a present that lands beside a vehicle can still be opened
  const gift = presents.near(me.pos); if (v && gift?.dropped && Math.hypot(gift.pos.x - me.pos.x, gift.pos.z - me.pos.z) < Math.hypot(v.pos.x - me.pos.x, v.pos.z - me.pos.z)) v = null; if (v) return { ride: v, label: { sled: 'Ride the snowmobile', plane: 'Fly the microlight', balloon: 'Board the balloon' }[v.type] };
  const hole = fishing.near(me.pos); if (hole) return { fish: hole, label: 'Go ice fishing' }; const toy = park.near(me.pos); if (toy) return { play: toy, label: toy.label };
  const p = presents.near(me.pos); return p && (p.dropped || insideHome(S.homes, me.pos, 0)) ? { present: p, label: 'Unwrap the present' } : null;
}
function interact() {
  const a = action(); if (!a) return;
  if (a.gp) { if (a.gp === 'item') gp.use(gp.me); else gp.start(); }
  else if (a.off) endAct(); else if (a.lift) liftUp(); else if (a.board) startBoard(); else if (a.fish || a.play) startAct(a); else if (a.present) { const [name, line] = presents.open(a.present); hero.play(3); audio.play('check'); audio.play('bell'); const q = a.present.pos.clone(); q.y += 1; fx.spark(q, 40, '#ffd36a', 4); fx.spark(q, 20, '#ff6a8a', 3); toast(name, line, 4200, 'gold'); hud(true); }
  else if (a.ride) mount(a.ride); else dismount();
}
function mount(v) { G.ride = v; v.rider = 'me'; if (v.type !== 'sled') toast(v.type === 'plane' ? 'Christmas microlight' : 'Hot air balloon', hint('Jump goes up, Down goes down, the gift drops presents', `Space up, Shift down, ${v.type === 'plane' ? 'W faster, A and D turn' : 'WASD to drift'}, F drops a present`, 'Hold A to go up, RT to go down, X drops a present'), 5200); me.vel.set(0, 0, 0); me.mantle = null; me.on = null; me.events.length = 0; cv.yaw = v.yaw; G.lookT = -9; audio.play('bounce'); if (v.gp !== undefined) { gp.enter(v); v.rider = 'me'; toast('Everpine Grand Prix', hint('Steer, hold Drift through corners, grab presents. Start when ready.', 'A D steer, hold Space to drift, E uses your item, R leaves', 'Steer, hold A to drift, LB uses your item, Y leaves'), 5600, 'gold'); } }
function dismount(place = true) {
  const v = G.ride; if (!v) return; G.ride = null; v.rider = null; v.speed = v.vx = v.vz = v.vy = 0; v.burn = false; v.pos.y = snowTop(v.pos.x, v.pos.z); v.grounded = true; v.roll = 0; rides.place(v); audio.engine(null); hero.root.rotation.x = 0;
  if (!place) { if (v.gp !== undefined) gp.leave(); return; } const rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw); let q = null;
  for (const s of v.type === 'sled' ? [1.3, -1.3, 2] : [2.6, -2.6, 3.4]) { const x = v.pos.x + rx * s, z = v.pos.z + rz * s, y = ground(x, z), l = world.near(x, y + .8, z, 1.5, []); if (world.dist(l, x, y + .8, z) > .38) { q = V(x, y + .05, z); break; } }
  me.reset(q || v.pos.clone().setY(v.pos.y + 1.2), v.yaw); G.peak = me.pos.y; if (v.gp !== undefined) gp.leave();
}
function rideUpdate(dt) {
  if (G.ride.gp !== undefined) { raceRide(dt); return; }
  const v = G.ride, still = G.paused || G.race > performance.now(), raw = G.raw || { x: 0, y: 0 };
  const flying = v.type !== 'sled', up = !still && (keys.has('j') || touch.held || G.padA), down = !still && (inp.sprint && !touch.run || keys.has('s') || touch.boost);
  const ev = rides.drive(v, dt, { gas: still ? 0 : -raw.y, turn: still ? 0 : raw.x, boost: inp.sprint, jump: inp.jump, up, down }); inp.jump = false; v.burn = up;
  for (const e of ev) { if (e === 'jump') audio.play('jump'); else if (e === 'land') { audio.play('land', 1); fx.puff(v.pos, 22, 4, .5, '#ffffff', 2); cv.shake = .3; } else if (e === 'bump') { if (G.now - (G.bt || 0) > .5) { G.bt = G.now; audio.play('hard'); cv.shake = .2; } } else if (e === 'hit') { audio.play('hit'); cv.shake = .35; fx.puff(v.pos, 12, 3, .3); } }
  me.pos.copy(v.pos); me.vel.set(v.vx, 0, v.vz); me.yaw = v.yaw; G.drop = Math.max(0, (G.drop || 0) - dt); me.grounded = true; me.on = null; me.inWind = false; G.peak = me.pos.y; G.from = -1;
  const sp = Math.abs(v.speed); audio.engine(v.type === 'balloon' ? (v.burn ? .15 : null) : v.type === 'plane' ? .35 + sp / 40 : Math.min(1, sp / 25));
  if (flying) { if (v.type === 'plane' && !v.grounded && Math.random() < dt * 30) fx.add(v.pos.x - Math.sin(v.yaw) * 2.4, v.pos.y + .9, v.pos.z - Math.cos(v.yaw) * 2.4, 0, -.2, 0, 1.6, .2, ['#ff6a6a', '#ffd36a', '#8fe0a8'][Math.floor(G.now * 8) % 3], { add: 1, k: 1.8, a: .8 }); }
  if (!flying) sledSnow(v, dt);
  if (G.now - G.lookT > 1 && sp > 2) { const d = v.yaw - cv.yaw; cv.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * damp(2.6, dt); cv.pitch += (.24 - cv.pitch) * damp(1.5, dt); }
}
function sledSnow(v, dt, who = '') {
  const sp = Math.abs(v.speed); if (!v.grounded) return;
  if (sp > 4) for (const s of [-.45, .45]) if (Math.random() < dt * sp * 2) fx.add(v.pos.x - Math.sin(v.yaw) * 1.1 + Math.cos(v.yaw) * s, v.pos.y + .2, v.pos.z - Math.cos(v.yaw) * 1.1 - Math.sin(v.yaw) * s, -v.vx * .1, 1.2 + Math.random(), -v.vz * .1, .6, .35 + sp * .012, '#eef2ff', { grow: .9, a: .55, g: 4 });
  if (sp > 1) for (const s of [-.6, .6]) { const cx = v.pos.x - Math.sin(v.yaw) * .7 + Math.cos(v.yaw) * s, cz = v.pos.z - Math.cos(v.yaw) * .7 - Math.sin(v.yaw) * s, ex = Math.cos(v.yaw) * .13, ez = -Math.sin(v.yaw) * .13; trails.mark('sled' + who + s, cx + ex, snowTop(cx + ex, cz + ez) + .1, cz + ez, cx - ex, snowTop(cx - ex, cz - ez) + .1, cz - ez); }
}

// ---------- the Grand Prix ----------
const gp = new Race({
  rides, scene, mat: S.mat, fx, audio, trails, toast, boxes: circuit.boxes, remotes: () => remotes.values(), send: e => net?.event(e), clock: () => net ? net.clock() : performance.now(), shake: x => cv.shake = x,
  count: (text, sound) => { const c = $('count'); c.textContent = text; if (sound) audio.play(sound); c.style.animation = 'none'; c.offsetWidth; c.style.animation = ''; if (sound === 'go') setTimeout(() => c.textContent = '', 900); },
});
// someone has to be on the computer's sled
const rusty = new Character('tinsel', 3); rusty.root.visible = false; rusty.root.rotation.order = 'YXZ'; scene.add(rusty.root);
function rustyUpdate(dt) {
  const v = gp.cpu?.v; rusty.root.visible = !!v; if (!v) return;
  seat(rusty.root, v); rusty.update(dt, { ride: true, speed: 0, grounded: true, vy: 0, yaw: v.mesh.rotation.y }); rusty.root.rotation.y = v.mesh.rotation.y;
}
function raceAction() {
  if (gp.phase === 'grid') { const f = gp.friend(); return { gp: 'start', label: f ? `Race ${f.o?.name || 'your friend'}` : 'Race Rusty the elf' }; }
  if (gp.phase === 'done') return { gp: 'start', label: 'Race again' };
  return gp.phase === 'run' && gp.me.item ? { gp: 'item', label: `Use ${ITEMS[gp.me.item][1]}` } : null;
}
function raceRide(dt) {
  const v = G.ride, raw = G.raw || { x: 0, y: 0 }, held = !G.paused && (keys.has('j') || !!touch.held || !!G.padA); inp.jump = false; gp.inputHeld = held;
  if (G.paused && !net) return;
  // touch screens hold the throttle for you; keys and pads drive it themselves
  const gas = gp.auto != null || TOUCH && menus.mode !== 'pad' || raw.y < -.25 || G.padRT ? 1 : 0;
  const ev = gp.drive(dt, { turn: G.paused ? 0 : gp.auto ?? raw.x, gas: G.paused ? 0 : gas, brake: !G.paused && (raw.y > .6 || !!G.padLT), hold: held });
  for (const e of ev) { if (e === 'jump') audio.play('jump'); else if (e === 'land') { const trick = gp.me.trick; gp.me.trick = false; if (trick) { gp.me.boost = Math.max(gp.me.boost, .9); audio.play('trick'); } audio.play('land', 1); fx.puff(v.pos, 22, 4, .5, '#ffffff', 2); cv.shake = .3; } else if ((e === 'bump' || e === 'hit') && G.now - (G.bt || 0) > .5) { G.bt = G.now; audio.play(e === 'hit' ? 'hit' : 'hard'); cv.shake = .25; } }
  me.pos.copy(v.pos); me.vel.set(v.vx, 0, v.vz); me.yaw = v.yaw; me.grounded = true; me.on = null; me.inWind = false; G.peak = me.pos.y; G.from = -1;
  const sp = Math.hypot(v.vx, v.vz); audio.engine(Math.min(1, sp / 27)); sledSnow(v, dt);
  // the camera sits behind the direction of travel, so a drift swings the sled across the screen
  if (G.now - G.lookT > .8) { const to = sp > 4 && gp.me.stun <= 0 ? v.yaw + Math.atan2(Math.sin(Math.atan2(v.vx, v.vz) - v.yaw), Math.cos(Math.atan2(v.vx, v.vz) - v.yaw)) * .6 : sp > 4 ? Math.atan2(v.vx, v.vz) : v.yaw, d = to - cv.yaw; cv.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * damp(5, dt); cv.pitch += (.25 - cv.pitch) * damp(2.5, dt); }
}
// off to the start line, from anywhere
function toTrack() {
  if (G.st !== 'play') return; const v = rides.list.find(v => v.gp !== undefined && !v.rider) || (G.ride?.gp !== undefined ? G.ride : null);
  if (!v) { toast('Race sleds are both taken', 'Wait for one to come free'); return; }
  if (G.ride === v) return; endAct(false); dismount(false); rides.park(v); me.reset(v.pos.clone().setY(v.pos.y + .2), v.yaw); G.peak = me.pos.y; mount(v); cv.pos.copy(v.pos).y += 1.25; cv.pitch = .25; cam.position.copy(cv.pos);
}
const gpMap = $('gp-map').getContext('2d'), mapAt = (() => { const xs = PTS.map(p => p.x), zs = PTS.map(p => p.z), mx = (Math.min(...xs) + Math.max(...xs)) / 2, mz = (Math.min(...zs) + Math.max(...zs)) / 2, k = 170 / Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)); return (x, z) => [100 - (x - mx) * k, 100 - (z - mz) * k]; })();
let gpShown = false;
function drawTrack(g, dots) {
  g.clearRect(0, 0, 200, 200); g.lineJoin = g.lineCap = 'round'; g.beginPath(); PTS.forEach((p, i) => i ? g.lineTo(...mapAt(p.x, p.z)) : g.moveTo(...mapAt(p.x, p.z))); g.closePath(); g.strokeStyle = '#1b1240aa'; g.lineWidth = 14; g.stroke(); g.strokeStyle = '#fff6e6'; g.lineWidth = 6; g.stroke();
  for (const [p, c, r] of dots) { g.beginPath(); g.arc(...mapAt(p.x, p.z), r, 0, Math.PI * 2); g.fillStyle = c; g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke(); }
}
function raceHud() {
  const show = gp.phase !== 'off' && G.st === 'play';
  if (show !== gpShown) { gpShown = show; $('gp').classList.toggle('on', show); $('hud').classList.toggle('gp', show); document.body.classList.toggle('gp', show); if (!show) { G.hintKey = null; G.fovKick = 0; $('t-jump').textContent = 'Jump'; } }
  if (!show) return; const m = gp.me, n = gp.place;
  $('back').hidden = false; if ($('back').textContent[0] !== 'L') $('back').textContent = `Leave race (${hint('R', 'R', 'Y')})`; $('t-jump').textContent = 'Drift'; $('t-check').hidden = false;
  $('gp-place').textContent = gp.phase === 'grid' ? 'Ready' : gp.rival ? ['1st', '2nd'][n - 1] : 'Solo'; $('gp-lap').textContent = `Lap ${Math.min(m.lap, LAPS)}/${LAPS}`; $('gp-time').textContent = raceTime(m.done || (gp.phase === 'run' ? gp.t : 0));
  $('gp-best').textContent = gp.record.lap ? `Best lap ${raceTime(gp.record.lap)}` : '';
  const fx2 = m.rocket > 0 ? ['Rocket', m.rocket / 2.2, '#ff8a3a', 'rocket'] : m.star > 0 ? ['Star', m.star / 4.5, '#ffd35e', 'star'] : m.stun > 0 ? ['Spun out', m.stun / 1.2, '#8fd0ff', 'hit'] : m.boost > 0 ? ['Boost', m.boost / 1.5, '#6fd0ff', 'boost'] : null;
  $('gp').dataset.fx = fx2?.[3] || ''; $('gp-fx').hidden = !fx2; if (fx2) { $('gp-fx').firstChild.textContent = fx2[0]; $('gp-fx').querySelector('i').style.cssText = `width:${Math.min(1, fx2[1]) * 100}%;background:${fx2[2]}`; }
  if (m.note !== G.note) { G.note = m.note; G.noteAt = G.now; } $('gp-say').textContent = G.now - G.noteAt < 2.2 ? m.note : '';
  const it = m.item ? ITEMS[m.item] : null; $('gp-item').classList.toggle('full', !!it); $('gp-item').dataset.label = it ? `${it[1]}  ·  ${hint('tap Use', 'press E', 'press LB')}` : ''; if ($('gp-icon').textContent !== (it?.[0] || '')) $('gp-icon').textContent = it?.[0] || '';
  const tier = TIERS.find(t => m.charge >= t[0]); $('gp-charge').style.opacity = m.drift ? 1 : 0; $('gp-charge').firstChild.style.cssText = `width:${Math.min(100, m.charge / TIERS[0][0] * 100)}%;background:${tier[2]}`;
  const r = gp.rival, rp = r?.remote ? r.remote.pos : r?.v?.pos, dots = [[PTS[START], '#14101a', 5]]; if (rp) dots.push([rp, r.remote ? '#c98bff' : '#4fbf7a', 8]); dots.push([gp.me.v.pos, gp.me.v.gp ? '#2f7de0' : '#e2304a', 10]); drawTrack(gpMap, dots);
}

function dropPresent() {
  const v = G.ride; if (G.st !== 'play' || G.paused || !v || v.type === 'sled' || v.grounded || G.drop > 0) return; G.drop = .6;
  const p = v.pos.clone().add(V(0, -.9, 0)), vel = V(Math.sin(v.yaw) * v.speed, -1, Math.cos(v.yaw) * v.speed), toy = Math.floor(Math.random() * 14);
  spawnDrop(p, vel, toy); audio.play('throw'); net?.event({ k: 'drop', p: p.toArray(), v: vel.toArray(), t: toy });
}
// land on whatever is underneath: a platform, a roof, or the snow
function spawnDrop(p, vel, toy) { presents.drop(p, vel, q => { const l = world.near(q.x, q.y - 1, q.z, 2.5, []).filter(c => !c.soft), top = world.down(l, q.x, q.y + .2, q.z, 3); return Math.max(ground(q.x, q.z), top ?? -1e9); }, toy); }

// ---------- snowboarding ----------
const rider = new Boarder(S.snowTrees), myBoard = new THREE.Mesh(boardModel(), S.mat), stand = V(S.boardStand[0], 0, S.boardStand[1]); stand.y = ground(stand.x, stand.z); myBoard.castShadow = true; myBoard.visible = false; scene.add(myBoard);
scene.add(signpost(stand.clone().addScaledVector(Q, 2.6), Math.atan2(L.start.x - stand.x, L.start.z - stand.z), 'SNOWBOARD', S.mat));
const bq = new THREE.Quaternion(), be = new THREE.Euler(0, 0, 0, 'YXZ'), bv = V();
// feet on the deck, spinning and flipping about the middle of the rider
function poseBoard(root, deck, pos, yaw, pitch, roll) {
  bq.setFromEuler(be.set(pitch, yaw, roll)); bv.copy(pos); bv.y += .65;
  root.position.set(0, -.54, 0).applyQuaternion(bq).add(bv); deck.position.set(0, -.65, 0).applyQuaternion(bq).add(bv); deck.quaternion.copy(bq); root.rotation.order = 'YXZ'; root.rotation.x = pitch; root.rotation.z = roll;
}
let trickT = 0;
function dropTo(i) {
  const run = rider.drop(i); me.reset(rider.pos.clone(), rider.yaw); me.grounded = true; cv.yaw = rider.yaw; cv.pitch = .34; cv.pos.copy(rider.pos).y += 1.25; cv.d = 8; hero.yaw = rider.yaw; myBoard.visible = true; G.peak = rider.pos.y;
  $('bd-run').textContent = run.name.toUpperCase(); $('bd-score').textContent = '0'; $('bd-trick').textContent = ''; $('boardui').classList.add('on'); $('hud').classList.add('boarding'); audio.play('check');
  $('bd-help').textContent = hint('Stick steers. Jump, then steer to spin or push up and down to flip. Hold Jump to grab.', 'A D carve, W tuck, S brake, Space jump. In the air: A D spin, W S flip, hold Space to grab.', 'Stick carves, A jumps. In the air: stick spins and flips, hold A to grab.'); $('bd-help').style.opacity = 1; G.helpT = G.now + 9;
}
function startBoard() { G.act = { board: true }; G.boardRun = (G.boardRun ?? -1) + 1; me.vel.set(0, 0, 0); me.on = null; me.mantle = null; me.events.length = 0; inp.jump = false; keys.delete('j'); dropTo(G.boardRun); toast('Snowboarding', 'Kickers, rails and fresh powder. The chairlift waits at the bottom.', 4200, 'gold'); }
function liftUp() { G.boardRun = (rider.run + 1) % 4; dropTo(G.boardRun); toast('Up the chairlift', 'A different run this time', 2600); }
function endBoard(place, at) {
  myBoard.visible = false; $('boardui').classList.remove('on'); $('hud').classList.remove('boarding'); hero.lean.rotation.y = 0; hero.root.rotation.set(0, hero.root.rotation.y, 0); if (!place) return;
  me.reset(at || rider.pos.clone().setY(rider.pos.y + .2), rider.yaw); G.peak = me.pos.y;
}
function boardUpdate(dt) {
  const still = G.paused || G.race > performance.now(), raw = G.raw || { x: 0, y: 0 }, hold = keys.has('j') || touch.held || G.padA;
  const ev = still ? [] : rider.update(dt, { turn: raw.x, gas: -raw.y, jump: inp.jump, hold }); inp.jump = false; const p = rider.pos, sp = rider.speed;
  for (const e of ev) {
    if (e === 'jump') audio.play('jump'); else if (e === 'land') { audio.play('land', 1); fx.puff(p, 12, 3.4, .24, '#ffffff', 1.4); cv.shake = .18; } else if (e === 'bump') audio.play('hard'); else if (e === 'grind') audio.play('grind');
    else if (e === 'wipe') { audio.play('poof'); audio.play('hit'); fx.puff(p, 46, 6, .7, '#ffffff', 3); cv.shake = .45; trick('Wipeout! Snow everywhere.'); }
    else if (e.trick) { trick(`${e.trick}  +${e.pts}`); audio.play('trick'); if (e.pts > 500) fx.spark(bv.copy(p).setY(p.y + 1.2), 30, '#ffd36a', 4); }
  }
  me.pos.copy(p); me.vel.set(rider.vx, rider.vy, rider.vz); me.yaw = rider.yaw + rider.spin + rider.slide; me.grounded = rider.grounded || !!rider.rail; me.on = null; me.mantle = null; me.inWind = false; G.peak = p.y; G.from = -1;
  hero.yaw = me.yaw; poseBoard(hero.root, myBoard, p, me.yaw, rider.pitch + rider.flip, rider.roll);
  // powder off the edge, more of it the harder you carve
  if (rider.grounded && rider.down <= 0 && sp > 3) { const side = Math.sign(rider.roll) || 1, n = dt * sp * (1 + Math.abs(rider.roll) * 9 + (rider.brake + rider.skid) * 14); for (let i = Math.floor(n + Math.random()); i > 0; i--) fx.add(p.x - rider.vx / sp * .7, p.y + .1, p.z - rider.vz / sp * .7, -rider.vx * .08 + Math.cos(me.yaw) * side * 2 * Math.random(), .6 + Math.random() * 1.8, -rider.vz * .08 - Math.sin(me.yaw) * side * 2 * Math.random(), .5 + Math.random() * .5, .2 + Math.abs(rider.roll) * .5, '#eef3ff', { grow: 1, a: .6, g: 3 }); }
  if (rider.rail && Math.random() < dt * 60) fx.add(p.x, p.y, p.z, (Math.random() - .5) * 3, 1 + Math.random() * 2, (Math.random() - .5) * 3, .35, .07, '#ffd36a', { add: 1, k: 3, g: 9 });
  // the edge's line in the snow, wider when carving
  if (rider.grounded && !rider.rail && sp > 1) { const w = .12 + Math.abs(rider.roll) * .5 + (rider.down > 0 ? .4 : 0), sx = rider.vz / sp * w, sz = -rider.vx / sp * w; trails.mark('board', p.x + sx, snowAt(p.x + sx, p.z + sz) + .07, p.z + sz, p.x - sx, snowAt(p.x - sx, p.z - sz) + .07, p.z - sz); }
  rider.best = Math.max(rider.best, rider.score); const sc = Math.round(rider.score); if (sc !== G.bs) { G.bs = sc; $('bd-score').textContent = sc; }
  if (G.now > trickT && $('bd-trick').textContent) $('bd-trick').textContent = ''; if (G.now > G.helpT) $('bd-help').style.opacity = 0;
  if (G.now - G.lookT > 1 && sp > 2) { const d = Math.atan2(rider.vx, rider.vz) - cv.yaw; cv.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * damp(2.8, dt); cv.pitch += (.33 - cv.pitch) * damp(1.6, dt); }
}
function trick(text) { const el = $('bd-trick'); el.textContent = text; el.classList.remove('pop'); el.offsetWidth; el.classList.add('pop'); trickT = G.now + 2.5; }

// ---------- playground and ice fishing ----------
const fishing = new Fishing(scene, S.mat), park = new Playground(scene, S.mat, S.playground);
{ // fingerposts by the start so both are easy to find
  const post = (f, s, text, to) => { const p = L.start.clone().addScaledVector(D, f).addScaledVector(Q, s); p.y = ground(p.x, p.z); scene.add(signpost(p, Math.atan2(to.x - p.x, to.z - p.z), text, S.mat)); };
  post(8, -5, 'PLAYGROUND', park.at(0, 0)); post(8, 6, 'ICE FISHING', fishing.holes[1].seat); post(-4, 7, 'RACE TRACK', { x: GRID[0][0], z: GRID[0][1] });
}
const fbtn = { down: false, was: false };
const balance = new Balance(scene, S.mat, world, park.at(0, 13));
function mountBall() { const vel = me.vel.clone(); G.act = { ball: true }; me.on = null; me.mantle = null; me.events.length = 0; inp.jump = false; balance.mount(me.pos, vel); me.vel.set(0, 0, 0); $('bal').classList.add('on'); audio.play('bounce'); toast('Keep your balance!', 'Steer toward the way you are tipping', 3600, 'gold'); }
function startAct(a) {
  G.act = a; me.vel.set(0, 0, 0); me.on = null; me.mantle = null; me.events.length = 0; inp.jump = false; keys.delete('j'); audio.play('ui');
  if (a.fish) { fishing.start(a.fish); fbtn.down = fbtn.was = false; cv.yaw = a.fish.yaw + .55; cv.pitch = .3; $('fish').classList.add('on'); document.exitPointerLock?.(); }
  else { park.start(a.play); G.lookT = -9; cv.yaw = park.yaw + (a.play.type === 'swing' ? .55 : a.play.type === 'slide' ? 1.0 : .6); cv.pitch = .28; if (a.play.type === 'swing') toast('Swings', hint('Push up to swing higher, Jump to leap off', 'Hold W to swing higher, Space to leap off', 'Push up to swing higher, A to leap off'), 3600); if (a.play.type === 'seesaw') toast('Seesaw', hint('Tap Jump at the bottom for a big push', 'Hold Space at the bottom for a big push', 'Hold A at the bottom for a big push'), 3600); if (a.play.type === 'roundabout') toast('Roundabout', hint('Push up to spin faster, Jump to fly off', 'Hold W to spin faster, Space to fly off', 'Push up to spin faster, A to fly off'), 3600); }
}
// stand the climber back up where it makes sense; fling is the velocity of a flying dismount
function endAct(place = true, at, fling) {
  const a = G.act; if (!a) return; G.act = null; $('bal').classList.remove('on');
  if (a.board) { endBoard(place, at); return; }
  if (a.ball) { if (balance.riding) balance.fall(); hero.root.rotation.set(0, hero.root.rotation.y, 0); if (place) { const c = balance.centre, q = at || V(c.x - Math.sin(me.yaw) * (BALL + .75), c.y - .6, c.z - Math.cos(me.yaw) * (BALL + .75)); me.reset(q, me.yaw); if (fling) { me.vel.copy(fling); me.grounded = false; } G.peak = me.pos.y; } return; } fishing.stop(); $('fish').classList.remove('on'); if (a.play) park.stop(a.play); hero.root.rotation.x = 0;
  if (!place) return; const q = (at || (a.fish ? a.fish.seat.clone().add(V(-Math.sin(a.fish.yaw) * .8, .05, -Math.cos(a.fish.yaw) * .8)) : a.play.pos.clone().add(V(0, .1, 0)))).clone();
  me.reset(q, me.yaw); if (fling) { me.vel.copy(fling); me.grounded = false; audio.play('bounce'); } G.peak = me.pos.y; if (!TOUCH && a.fish) lock();
}
function actUpdate(dt) {
  if (G.act.board) { boardUpdate(dt); return; }
  const a = G.act, jump = inp.jump; inp.jump = false;
  if (a.ball) {
    const ev = balance.update(dt, { x: inp.x, z: inp.z }, jump), l = balance.lean, sp = balance.vel.length();
    for (const e of ev) { if (e === 'boing') audio.play('bounce'); else if (e === 'bonk') { audio.play('land', .7); cv.shake = .25; fx.puff(balance.centre, 10, 2, .3); } else if (e === 'star') { audio.play('check'); fx.spark(balance.feet(V()).add(V(0, .6, 0)), 30, '#ffd36a', 4); } }
    if (sp > .4) me.yaw = Math.atan2(balance.vel.x, balance.vel.z);
    balance.feet(me.pos); const f = [Math.sin(me.yaw), Math.cos(me.yaw)]; hero.root.position.copy(me.pos); hero.root.rotation.set(l.x * f[0] + l.z * f[1], 0, -(l.x * f[1] - l.z * f[0])); G.sit = false; G.walk = sp > .3;
    if (sp > 1 && Math.random() < dt * sp * 3) fx.puff(balance.pos.clone().setY(ground(balance.pos.x, balance.pos.z)), 1, .8, .18);
    // the dot shows which way you are tipping, as seen by the camera
    const s = Math.sin(cv.yaw), c = Math.cos(cv.yaw), right = -l.x * c + l.z * s, fwd = l.x * s + l.z * c, m = Math.hypot(l.x, l.z) / FALL; $('b-dot').style.transform = `translate(${right / FALL * 40}px,${-fwd / FALL * 40}px)`; $('b-dot').style.background = m > .65 ? '#e2304a' : '#2f9a66';
    $('b-time').textContent = fmt(balance.time); $('b-stars').textContent = balance.stars; $('b-best').textContent = balance.best ? `Best ${fmt(balance.best)}` : '';
    if (ev.includes('fall')) { const t = balance.time, out = V(l.x, 0, l.z).normalize(), q = me.pos.clone().addScaledVector(out, .5); audio.play('poof'); toast('Tumbled off!', `You lasted ${fmt(t)} with ${balance.stars} star${balance.stars === 1 ? '' : 's'}`, 3200, 'fall'); endAct(true, q, V(out.x * 4, 3, out.z * 4)); }
  } else if (a.fish) {
    const h = a.fish; me.pos.copy(h.seat).y += .2; me.yaw = h.yaw; hero.root.position.copy(h.seat).y += .2; hero.root.rotation.x = 0;
    const held = fbtn.down || keys.has('j') || G.padA, pressed = held && !fbtn.was; fbtn.was = held; const was = fishing.state;
    for (const e of fishing.update(dt, pressed || jump, held)) {
      if (e === 'cast') { audio.play('throw'); fx.puff(h.water, 6, .8, .12, '#bfe0ff', 1); } else if (e === 'bite') { audio.play('bell'); fx.spark(fishing.bob.position, 10, '#bfe0ff', 2); } else if (e === 'hook') { audio.play('bounce'); hero.squash(3); } else if (e === 'surge') audio.play('mantle');
      else if (e === 'catch') { audio.play('check'); audio.play('bell'); hero.play(2); fx.spark(h.water.clone().add(V(0, 1.4, 0)), 36, '#ffd36a', 4); fx.puff(h.water, 20, 2.4, .25, '#bfe0ff', 3); } else if (e === 'snap') { audio.play('hit'); cv.shake = .3; }
    }
    if (fishing.state !== was && fishing.state === 'lost') fx.puff(h.water, 8, 1.2, .15, '#bfe0ff', 1);
    const s = fishing.state, f = fishing.last;
    $('f-title').textContent = s === 'got' ? f.name : s === 'bite' ? 'A bite!' : s === 'reel' ? 'Fish on!' : s === 'wait' ? 'Waiting…' : s === 'lost' ? 'It got away' : 'Ice fishing';
    $('f-note').textContent = s === 'got' ? (f.cm ? `${f.cm} cm. ` : '') + f.line : s === 'bite' ? 'Strike now!' : s === 'reel' ? 'Hold to reel. Let go when it pulls.' : s === 'wait' ? 'Watch the float. Strike when it dips.' : s === 'lost' ? fishing.why : hint('Tap Cast to drop your line.', 'Press Space to drop your line. E leaves.', 'Press A to drop your line. B leaves.');
    const label = s === 'bite' ? 'Strike!' : s === 'reel' ? 'Reel' : s === 'wait' ? 'Pull in' : s === 'ready' ? 'Cast' : 'Cast again'; if ($('f-act').textContent !== label) $('f-act').textContent = label;
    $('f-bars').hidden = s !== 'reel'; if (s === 'reel') { $('f-prog').style.width = fishing.progress * 100 + '%'; $('f-tens').style.width = fishing.tension * 100 + '%'; $('fish').classList.toggle('pulling', !!fishing.pull); } else $('fish').classList.remove('pulling');
    $('f-tally').textContent = fishing.total ? `Caught ${fishing.total}${fishing.best ? `. Biggest: ${fishing.best.cm} cm` : ''}` : '';
  } else {
    const r = park.ride(a.play, dt, { pump: (G.raw?.y || 0) < -.4, jump: jump || (a.play.type === 'seesaw' && (keys.has('j') || touch.held || G.padA)) });
    me.pos.copy(r.pos); me.yaw = r.yaw; hero.root.position.copy(r.pos); hero.root.rotation.x = r.pitch; G.sit = !r.stand; G.walk = !!r.walk;
    if (r.bump) { audio.play('land', .5); fx.puff(r.pos, 6, 1.2, .2); }
    if (r.sliding && Math.random() < dt * 30) fx.add(r.pos.x, r.pos.y + .3, r.pos.z, 0, .6, 0, .5, .1, '#ffe9a0', { add: 1, k: 2 });
    if (r.cheer) { hero.play(2); audio.play('check'); }
    if (r.done) endAct(true, r.exit || r.pos.clone().setY(r.pos.y + .4), r.fling);
  }
}

// ---------- menus: keyboard and controller ----------
const isOn = id => $(id).classList.contains('on');
const menus = new Menus({
  layer: () => isOn('settings') ? $('settings') : isOn('vsend') ? $('vsend') : isOn('vspause') ? $('vspause') : G.st === 'vsmenu' ? $('vsmenu') : isOn('end') ? $('end') : isOn('pause') ? $('pause') : G.st === 'title' ? $('title') : G.st === 'select' ? $('select') : G.st === 'hostin' ? $('hostin') : G.st === 'host' ? $('host') : null,
  first: (root, all) => ({ vsmenu: $('vs-race'), vspause: $('vs-go'), vsend: $('vs-again'), title: $('b-solo'), select: $('go').disabled ? $('s-back') : $('go'), pause: $('p-go'), end: $('e-next').hidden ? $('e-stay') : $('e-next'), hostin: $('hpw'), settings: root.querySelector('[data-q][aria-pressed="true"]') }[root.id] || all[0]),
  back: root => { const id = { vsmenu: 'vs-back', vspause: 'vs-go', vsend: 'vs-other', settings: 's-close', pause: 'p-go', end: 'e-stay', select: 's-back', hostin: 'h-back', host: 'h-quit' }[root.id]; if (id) $(id).click(); },
  cycle: (d, who) => {
    if (G.st === 'select') pick(sel + d);
    else if (G.st === 'vsmenu' && who >= 0) vsChar(pads().length > 1 ? Math.min(1, who) : 1, d); // each controller picks its own character
  },
  onPad: () => { G.hintKey = null; if (G.mode) modeline(); },
});
// the right words for whatever is in the player's hands
// a controller wins: if one is plugged in, every prompt names its buttons, whatever was touched last
const padOn = () => menus.mode === 'pad' || pads().length > 0;
const hint = (touchText, keyText, padText) => padOn() ? padText : TOUCH ? touchText : keyText;
for (const n of ['gamepadconnected', 'gamepaddisconnected']) addEventListener(n, () => { G.hintKey = null; if (G.mode) modeline(); vsNote(); });
for (const n of ['pointerdown', 'keydown']) addEventListener(n, () => audio.start(), { once: true });

// ---------- input ----------
const K = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', ShiftLeft: 's', ShiftRight: 's', Space: 'j', KeyQ: 'cl', KeyE: 'cr' };
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') { if (e.key === 'Enter' && G.st === 'select') { e.preventDefault(); start(); } return; }
  if (G.st === 'select' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) { pick(sel + (e.code === 'ArrowRight' ? 1 : -1)); return; }
  if (G.st !== 'play') return; if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) { setPause(!G.paused); if (!G.paused) lock(); } return; } if (G.paused) return;
  if (e.code === 'KeyE' && G.act?.fish) { if (!e.repeat) endAct(); e.preventDefault(); return; }
  if (e.code === 'KeyE' && action()) { if (!e.repeat) interact(); e.preventDefault(); return; }
  if (K[e.code]) { if (K[e.code] === 'j' && !e.repeat) inp.jump = true; keys.add(K[e.code]); e.preventDefault(); return; } if (e.repeat) return;
  if (e.code === 'KeyR') toLantern(); else if (e.code === 'KeyF') { if (G.ride?.gp !== undefined) gp.use(gp.me); else if (G.ride && G.ride.type !== 'sled') dropPresent(); else throwBall(); } else if (e.code === 'KeyG') race(); else if (/^Digit[123]$/.test(e.code)) emote(+e.code[5]);
});
addEventListener('keyup', e => { if (K[e.code]) keys.delete(K[e.code]); }); addEventListener('blur', () => keys.clear());
document.addEventListener('pointerlockchange', () => { const l = document.pointerLockElement === canvas; if (locked && !l && G.st === 'play' && !G.paused && !G.act?.fish && !$('end').classList.contains('on')) setPause(true); locked = l; });
let drag = null; const look = (dx, dy, k = 1) => { if (Math.abs(dx) + Math.abs(dy) > 1) G.lookT = G.now; cv.yaw -= dx * .0024 * cfg.sens * k; cv.pitch = clamp(cv.pitch + dy * .0021 * cfg.sens * k, -1.05, 1.35); };
canvas.addEventListener('mousedown', e => { if (G.st === 'select') { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); let b = -1, bd = .8; line.forEach((c, i) => { const d = r.ray.distanceToPoint(c.root.position.clone().add(V(0, .7, 0))); if (d < bd) { bd = d; b = i; } }); if (b >= 0) pick(b); return; } if (TOUCH || G.st !== 'play' || G.act) return; if (!locked) { lock(); drag = [e.clientX, e.clientY]; } else if (G.ride?.gp !== undefined) gp.use(gp.me); else if (G.ride && G.ride.type !== 'sled') dropPresent(); else throwBall(); });
addEventListener('mouseup', () => drag = null); addEventListener('mousemove', e => { if (G.st !== 'play' || G.paused) return; if (locked) look(clamp(e.movementX, -200, 200), clamp(e.movementY, -200, 200)); else if (drag) { look((e.clientX - drag[0]) * 1.8, (e.clientY - drag[1]) * 1.8); drag = [e.clientX, e.clientY]; } });
addEventListener('wheel', e => { if (G.st === 'play' && !G.paused) cv.dist = clamp(cv.dist * (1 + Math.sign(e.deltaY) * .09), 3, 12); }, { passive: true });
let lt = null; canvas.addEventListener('touchstart', e => { if (G.st === 'select') return; e.preventDefault(); for (const t of e.changedTouches) if (t.clientX < innerWidth * .45 && touch.id === null) { touch = { id: t.identifier, ox: t.clientX, oy: t.clientY, x: 0, y: 0 }; const j = $('stick'); j.style.left = t.clientX + 'px'; j.style.top = t.clientY + 'px'; j.classList.add('on'); } else lt = { id: t.identifier, x: t.clientX, y: t.clientY }; }, { passive: false });
canvas.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) { if (t.identifier === touch.id) { let x = (t.clientX - touch.ox) / 52, y = (t.clientY - touch.oy) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } touch.x = x; touch.y = y; touch.run = l > 1.25; $('nub').style.transform = `translate(${x * 34}px,${y * 34}px)`; } else if (lt && t.identifier === lt.id) { look(t.clientX - lt.x, t.clientY - lt.y, 2.3); lt.x = t.clientX; lt.y = t.clientY; } } }, { passive: false });
const tend = e => { for (const t of e.changedTouches) { if (t.identifier === touch.id) { touch = { id: null, x: 0, y: 0 }; $('stick').classList.remove('on'); $('nub').style.transform = ''; } if (lt && t.identifier === lt.id) lt = null; } }; canvas.addEventListener('touchend', tend); canvas.addEventListener('touchcancel', tend);
const hold = (id, dn, up) => { $(id).addEventListener('pointerdown', e => { e.preventDefault(); dn(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) $(id).addEventListener(n, () => up?.()); }; hold('t-jump', () => { inp.jump = true; touch.held = true; }, () => touch.held = false); hold('t-check', toLantern); hold('f-act', () => fbtn.down = true, () => fbtn.down = false); $('f-leave').addEventListener('click', () => endAct()); hold('t-drop', dropPresent); hold('act', interact); hold('t-pause', () => setPause(true)); hold('t-boost', () => touch.boost = true, () => touch.boost = false);
let pad = {}; const camTurn = { x: 0, y: 0 }; function gamepad(dt) {
  const g = anyPad(); G.padA = G.padRT = G.padLT = false; if (!g) return null;
  const dz = v => Math.abs(v) < .16 ? 0 : v, b = i => g.buttons[i]?.pressed, busy = G.menu, on = (i, f) => { if (b(i) && !pad[i] && !busy) f(); pad[i] = b(i); };
  // while a menu is up, just remember what is held so it doesn't fire when the menu closes
  if (busy) { camTurn.x = camTurn.y = 0; g.buttons.forEach((x, i) => pad[i] = x.pressed); return { x: 0, y: 0, held: false, run: false }; }
  G.padA = b(0); G.padRT = b(7); G.padLT = b(6);
  if (G.st === 'play') {
    const o = orbit(camTurn, g.axes[2], g.axes[3], dt); if (o.x || o.y) { look(o.x * 1000 * dt, o.y * 620 * dt); G.lookT = G.now; }
    on(0, () => inp.jump = true); on(1, () => { if (G.act?.fish) endAct(); }); on(2, () => G.ride?.gp !== undefined ? gp.use(gp.me) : G.ride && G.ride.type !== 'sled' ? dropPresent() : throwBall()); on(3, toLantern); on(4, () => G.act?.fish ? endAct() : interact()); on(8, race); on(9, () => setPause(true)); on(12, () => emote(1)); on(13, () => emote(2)); on(15, () => emote(3));
  }
  return { x: dz(g.axes[0]), y: dz(g.axes[1]), held: b(0), run: b(7) || b(1) || b(10) };
}
function readInput(dt) { const p = gamepad(dt); let x = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0), y = (keys.has('d') ? 1 : 0) - (keys.has('u') ? 1 : 0); if (keys.has('cl') || keys.has('cr')) G.lookT = G.now; if (keys.has('cl')) cv.yaw += 2.2 * dt; if (keys.has('cr')) cv.yaw -= 2.2 * dt; if (p && (p.x || p.y)) { x = p.x; y = p.y; } if (touch.id !== null) { x = touch.x; y = touch.y; } const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } G.strafe = Math.abs(x) > .5 && Math.abs(x) > Math.abs(y); G.raw = { x, y }; const s = Math.sin(cv.yaw), c = Math.cos(cv.yaw); inp.x = -y * s - x * c; inp.z = -y * c + x * s; inp.held = keys.has('j') || !!touch.held || !!p?.held; inp.sprint = keys.has('s') || !!touch.run || !!p?.run; if (G.paused || G.race > performance.now()) { inp.x = inp.z = 0; inp.jump = inp.held = false; } }

// ---------- camera assist ----------
const aimV = V(), aimC = V(), aimPrev = V(), flat = p => Math.hypot(p.x - me.pos.x, p.z - me.pos.z);
// Where the next hop goes: the next part of this prop, then the way onto the following one.
function aimPoint() {
  const cur = L.steps[G.from], nxt = L.steps[G.from + 1]; if (!nxt) return null;
  const entry = nxt.mv ? aimV.copy(nxt.mvLocal).applyMatrix4(nxt.mv.mat) : nxt.enter;
  // A tall phone screen shows little to either side, so face the middle of what's ahead rather than its near edge.
  // (The route curves left round the tree, so aiming at the edge looks off to the right.)
  let face = entry;
  if (innerHeight > innerWidth) { if (nxt.mv) face = aimC.setFromMatrixPosition(nxt.mv.mat).setY(entry.y); else if (!nxt.way.length) face = aimC.copy(nxt.enter).lerp(nxt.exit, .5).setY(entry.y); }
  if (!cur) return flat(entry) < 20 ? face : null;
  const onward = !nxt.mv && flat(entry) < 1.4 ? nxt.exit : face; // a swinging ride can carry you right up to it
  if (cur.mv) return onward;
  const pts = [cur.enter, ...cur.way, cur.exit]; let k = 0; pts.forEach((p, i) => { if (p.distanceToSquared(me.pos) < pts[k].distanceToSquared(me.pos)) k = i; });
  return pts.slice(k + 1).find(p => flat(p) > 1.4) || onward;
}
function followRoute(dt) {
  if (me.grounded) { if (!me.on) G.from = -1; else if (me.on.step >= 0) G.from = me.on.step; }
  const t = aimPoint(); G.aim = t;
  if (!t || G.paused || G.done || G.strafe || G.race > performance.now() || G.now - G.lookT < 1.5) { G.ease = 0; return; }
  if (t.distanceTo(aimPrev) > 1.5) G.ease = Math.min(G.ease, .15); aimPrev.copy(t);
  const d = flat(t); if (d < 1.2 || (!me.grounded && (d < 3 || me.vel.y < -14))) return; // never swing round mid-jump
  G.ease = Math.min(1, G.ease + dt / 1.4); const k = G.ease * G.ease; // ease in
  const off = Math.atan2(t.x - me.pos.x, t.z - me.pos.z) - cv.yaw, turn = Math.atan2(Math.sin(off), Math.cos(off));
  cv.yaw += clamp(turn * damp(1.8 * k, dt), -1.5 * k * dt, 1.5 * k * dt);
  cv.pitch += (clamp(.26 - (t.y - me.pos.y) * .07, .08, .45) - cv.pitch) * damp(.8 * k, dt);
}

// ---------- per-frame ----------
const FALLS = ['The snow caught you.', 'Gravity sends its regards.', 'That was a scenic route.', 'Santa saw that.', 'Nice view on the way down?', 'The Everpine is patient.', 'Soft landing. Hard feelings.'], tmp = V(), tm = new THREE.Matrix4();
function hud(force) {
  const a = Math.round(alt()); if (force || a !== G.ha) { G.ha = a; $('alt').textContent = a; } const s = fmt(G.run); if (force || s !== G.hs) { G.hs = s; $('time').textContent = s; } $('pres').hidden = !presents.count; $('presn').textContent = `${presents.count}/${presents.list.length}`; const b = got.size; if (force || b !== G.hb) { G.hb = b; $('bells').textContent = `${b}/${L.bells.length}`; }
  const H = L.topY - L.start.y; $('meT').style.bottom = clamp(alt() / H, 0, 1) * 100 + '%'; $('fill').style.height = clamp(G.best / H, 0, 1) * 100 + '%';
}
function playUpdate(dt, t) {
  readInput(dt); if (G.race) { const l = G.race - performance.now(), n = Math.ceil(l / 1000); if (n !== G.cd) { G.cd = n; const c = $('count'); if (n > 0 && n < 4) { c.textContent = n; audio.play('count'); } else if (n <= 0) { c.textContent = 'Climb!'; audio.play('go'); G.race = 0; setTimeout(() => c.textContent = '', 900); } c.style.animation = 'none'; c.offsetWidth; c.style.animation = ''; } }
  const moving = Math.hypot(inp.x, inp.z); if (moving > .1) { const y = Math.atan2(inp.x, inp.z); me.yaw = y; if (!G.running && !G.done && !G.race && !G.ride && !G.act) G.running = true; }
  if (!G.act && !G.ride && balance.catches(me.pos, me.grounded ? 0 : me.vel.y)) mountBall(); else if (!G.act?.ball) { const e = balance.update(dt, { x: 0, z: 0 }, false); if (e.includes('home')) fx.puff(balance.centre, 14, 2, .3); }
  const y0 = me.pos.y; if (G.ride) rideUpdate(dt); else if (G.act) actUpdate(dt); else { me.update(dt, inp, world); inp.jump = false; } const r = Math.hypot(me.pos.x, me.pos.z); if (r > BOUND && !G.act?.board) { me.pos.x *= BOUND / r; me.pos.z *= BOUND / r; } if (!Number.isFinite(me.pos.y)) toLantern();
  if (G.running && !G.done && !G.paused) G.run += dt;
  for (const e of me.events) {
    if (e === 'jump') { audio.play('jump'); hero.squash(3.2); fx.puff(me.pos, 5, 1.2, .2); }
    else if (e === 'bounce') { if (L.steps[G.from + 1]?.bounce) G.from++; audio.play('bounce'); hero.squash(5); fx.spark(me.pos, 10, '#ffd0e4'); }
    else if (e === 'mantle') { audio.play('mantle'); }
    else if (e[0] === 'land') { const v = e[1], drop = G.peak - me.pos.y; hero.squash(-clamp(v * .3, 1, 6)); if (v > 20) { audio.play('poof'); fx.puff(me.pos, 34, 5, .6, '#ffffff', 3); cv.shake = .5; } else { audio.play('land', clamp(v / 14, .3, 1)); fx.puff(me.pos, 7, 1.7, .24); } if (drop > 8 && !G.done) net?.event({ k: 'fall', d: Math.round(drop) }); if (drop > 14 && !G.done) { G.falls++; toast(`−${Math.round(drop)} m`, FALLS[G.falls % FALLS.length], 3200, 'fall'); } G.peak = me.pos.y; }
  } me.events.length = 0; if (me.pos.y > G.peak || me.grounded && !me.on) G.peak = me.pos.y; // walking down a hill isn't falling if (me.inWind) { G.peak = me.pos.y; if (Math.random() < dt * 30) fx.add(me.pos.x + (Math.random() - .5) * 2, me.pos.y - 1, me.pos.z + (Math.random() - .5) * 2, 0, 11, 0, .7, .12, '#dff2ff', { a: .7 }); }
  const a = alt(); if (a > G.best && !G.ride && !G.act && atTree(me.pos)) { G.best = a; if (net && a - (G.sent || 0) > 5) { G.sent = a; } }
  const on = me.on; if (me.grounded && on && on.step >= 0) {
    const st = L.steps[on.step]; if (st && st.region > G.region) { G.region = st.region; const g = L.regions[st.region]; $('rn').textContent = g.name; $('rs').textContent = g.sub; const c = $('region'); c.classList.remove('go'); c.offsetWidth; c.classList.add('go'); audio.setZone(Math.min(3, st.region >> 1)); }
    if (G.mode === 'cozy') { let c = G.check; for (let i = c + 1; i < L.checks.length; i++) if (on.step >= L.checks[i].step) c = i; if (c > G.check) { G.check = c; toast('Lantern lit', hint('Tap the arrow to come back here', 'Press R to come back here', 'Press Y to come back here'), 2600, 'gold'); audio.play('check'); fx.spark(L.checks[c].pos, 24, '#ffb45a', 4); } }
    if (on.step === L.steps.length - 1 && !G.done) finish();
  }
  $('back').hidden = !(G.mode === 'cozy' && G.check > 0 && !G.done && me.pos.y < L.checks[G.check].pos.y - 6);
  L.bells.forEach((b, i) => { if (!G.ride && !G.act && !got.has(i) && b.distanceToSquared(tmp.copy(me.pos).setY(me.pos.y + .65)) < 1.25) { got.add(i); audio.play('bell'); fx.spark(b, 20); } });
  hero.root.rotation.order = 'YXZ'; if (!G.act) hero.root.position.copy(me.pos); const sp = Math.hypot(me.vel.x, me.vel.z); if (G.ride) seat(hero.root, G.ride); hero.update(dt, { ride: !!G.ride && G.ride.type !== 'balloon' || !!G.act && (!!G.act.fish || G.sit), speed: G.act && !G.act.fish && G.walk ? 3 : me.mantle || G.ride || G.act ? 0 : sp, grounded: me.grounded || me.coyote > .06, vy: me.vel.y, mantle: !!me.mantle, yaw: me.yaw, wind: me.inWind }); if (hero.stepped) { audio.play(me.on && !me.on.ice ? 'hard' : 'step', .5 + sp / 16); fx.puff(me.pos, inp.sprint ? 3 : 1, .7, .16); }
  const gy = world.down(me.cands, me.pos.x, me.pos.y + .3, me.pos.z, 3) ?? (() => { const l = world.near(me.pos.x, me.pos.y - 9, me.pos.z, 10, []); return world.down(l, me.pos.x, me.pos.y + .2, me.pos.z, 18); })(); blob.visible = gy !== null && !G.ride && !G.act; if (blob.visible) { const h = me.pos.y - gy; blob.position.set(me.pos.x, gy + .03, me.pos.z); blob.scale.setScalar(.42 + Math.min(.35, h * .06)); blob.material.uniforms.a.value = me.grounded ? .34 : .5; }
  // camera
  const indoors = !G.ride && insideHome(S.homes, me.pos, 0); if (!indoors && !G.ride && !G.act) followRoute(dt); else { G.aim = null; G.ease = 0; }
  const air = !!G.ride && G.ride.type !== 'sled'; $('t-drop').hidden = !air || G.ride.grounded; $('t-boost').hidden = !air; $('t-boost').textContent = 'Down'; $('t-jump').textContent = air ? 'Up' : 'Jump'; $('t-check').hidden = G.mode !== 'cozy' || air;
  const act = action(), btn = $('act'); btn.hidden = !act; if (act && btn.dataset.l !== act.label) { btn.dataset.l = act.label; $('actl').textContent = act.label; }
  const hk = menus.mode + padOn(); if (G.hintKey !== hk) { G.hintKey = hk; btn.querySelector('kbd').textContent = hint('E', 'E', 'LB'); $('back').textContent = `Return to lantern (${hint('R', 'R', 'Y')})`; $('b-race').textContent = `Start race (${hint('G', 'G', 'View')})`; }
  const dist = G.ride ? Math.max(cv.dist, { sled: 7.5, plane: 11, balloon: 17 }[G.ride.type]) : G.act ? (G.act.fish ? 5.5 : G.act.ball ? 7 : 8) : indoors ? Math.min(cv.dist, 3.8) : cv.dist;
  const wantP = tmp.copy(me.pos); wantP.y += G.ride?.type === 'balloon' ? 3.6 : 1.25; const k = damp(16, dt); cv.pos.x += (wantP.x - cv.pos.x) * k; cv.pos.z += (wantP.z - cv.pos.z) * k; cv.pos.y += (wantP.y - cv.pos.y) * damp(me.grounded ? 9 : Math.abs(me.vel.y) > 16 ? 22 : 7, dt);
  if (G.done && G.now - G.doneAt < 7) { cv.yaw += dt * .5; cv.pitch += (.13 - cv.pitch) * damp(2, dt); }
  const hill = Math.hypot(me.pos.x, me.pos.z) > 150, behind = hill ? Math.atan2(ground(me.pos.x - Math.sin(cv.yaw) * dist, me.pos.z - Math.cos(cv.yaw) * dist) - ground(me.pos.x, me.pos.z), dist) : -9;
  G.lift = (G.lift ?? 0) + (Math.max(0, Math.min(1.1, behind + .16) - cv.pitch) - (G.lift ?? 0)) * damp(6, dt); const pitch = cv.pitch + G.lift;
  // Something behind the player: rise and look over it rather than closing in until they vanish.
  const near = world.near(cv.pos.x, cv.pos.y, cv.pos.z, dist + 1, []).filter(c => !c.soft && world.dist([c], cv.pos.x, cv.pos.y, cv.pos.z) > .25); // whatever they're pressed against can't be dodged
  const need = indoors ? 1.1 : Math.min(3.2, dist), dir = V(), aim = q => { const cq = Math.cos(q); return dir.set(-Math.sin(cv.yaw) * cq, Math.sin(q), -Math.cos(cv.yaw) * cq); };
  let up = 0, most = 0; if (!indoors) for (const u of [0, .25, .5, .75, 1]) { const h = world.ray(near, cv.pos, aim(Math.min(1.35, pitch + u)), dist, .22); if (h > most + .1) { most = h; up = u; } if (h >= need) break; }
  G.peek = (G.peek ?? 0) + (up - (G.peek ?? 0)) * damp(up > (G.peek ?? 0) ? 9 : 2.5, dt);
  const hit = Math.max(need, world.ray(near, cv.pos, aim(Math.min(1.35, pitch + G.peek)), dist, .22)); cv.d += (hit - cv.d) * (hit < cv.d ? damp(26, dt) : damp(4, dt));
  cam.position.copy(cv.pos).addScaledVector(dir, cv.d); cv.shake *= Math.exp(-6 * dt); cam.position.y += Math.sin(G.now * 60) * cv.shake * .16; if (hill) cam.position.y = Math.max(cam.position.y, snowAt(cam.position.x, cam.position.z) + 1.1); cam.lookAt(cv.pos.x, cv.pos.y + .25, cv.pos.z); const fall = clamp((-me.vel.y - 15) / 30, 0, 1); cv.fov += ((58 + (gp.me?.boost > 0 ? 12 : inp.sprint && sp > 6 && !gp.me ? 5 : 0) + fall * 16) - cv.fov) * damp(5, dt); post.fin.uniforms.uSpeed.value = fall; audio.wind(Math.hypot(me.vel.x, me.vel.y, me.vel.z) * (G.act?.board ? .9 : me.grounded ? .3 : 1), clamp(a / 240, 0, 1)); hero.root.visible = cv.d > 1.3; hud();
  void y0;
}
// sit the climber on the saddle
function seat(o, v) { const back = v.type === 'balloon' ? 0 : v.type === 'plane' ? .25 : .35, up = v.type === 'balloon' ? .2 : v.type === 'plane' ? .42 : .5; o.position.set(v.pos.x - Math.sin(v.yaw) * back, v.pos.y + up, v.pos.z - Math.cos(v.yaw) * back); o.rotation.x = v.type === 'sled' ? v.pitch : 0; }
function finish() {
  G.done = true; G.doneAt = G.now; hero.play(3); audio.play('win'); burst(12); const k = bestKey(G.mode), old = store.get(k, 0), rec = !old || G.run < old; if (rec) store.set(k, G.run);
  $('e-time').textContent = fmt(G.run); $('e-bells').textContent = `${got.size}/${L.bells.length}`; $('e-falls').textContent = G.falls; $('e-best').textContent = rec ? 'Your best climb yet.' : `Your best is ${fmt(old)}.`; $('e-race').hidden = !net; $('e-next').hidden = G.level >= LEVELS.length; $('e-next').textContent = `Climb level ${G.level + 1}: ${LEVELS[G.level]?.name}`; $('e-title').textContent = G.level < LEVELS.length ? 'You reached the star!' : 'You beat all the odds!'; net?.event({ k: 'done', t: G.run }); net?.update({ best: G.best, done: G.run, bells: got.size }); roster();
  setTimeout(() => { if (G.st === 'play' && G.done) { $('end').classList.add('on'); document.exitPointerLock?.(); } }, 5200);
}
function remoteUpdate(dt) {
  const now = performance.now() / 1000; for (const r of remotes.values()) {
    const b = r.buf; if (!b.length) continue; const t = now - r.dl - .13; let i = b.length - 1; while (i > 0 && b[i][0] > t) i--; const A = b[i], B = b[Math.min(i + 1, b.length - 1)], f = A === B ? 0 : clamp((t - A[0]) / Math.max(.001, B[0] - A[0]), 0, 1), l = j => A[j] + (B[j] - A[j]) * f, other = (r.o?.lv || 1) !== G.level, m = !other && A[8] >= 0 && A[8] === B[8] ? L.movers[A[8]] : null, prev = r.pos.clone();
    if (m) r.pos.set(l(9), l(10), l(11)).applyMatrix4(m.mat); else r.pos.set(l(1), l(2), l(3)); let dy = B[4] - A[4]; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); const fl = A[7];
    r.ch.root.visible = G.st === 'host' || !other || r.pos.y - L.start.y < 4; if (!r.ch.root.visible) { freeRide(r); r.deck && scene.remove(r.deck); r.tag.style.display = 'none'; r.col.y = -999; r.col.inv[7] = 999; if (r.o) r.o.now = r.pos.y - L.start.y; continue; } r.ch.root.rotation.order = 'YXZ'; r.ch.root.position.copy(r.pos);
    const v = fl & 8 ? rides.list[A[9]] : null; if (r.ride !== v) freeRide(r);
    if (v && v.rider !== 'me') { r.ride = v; v.rider = r.id; v.pos.copy(r.pos); v.yaw = A[4] + dy * f; v.speed = A[10]; v.grounded = r.pos.y - ground(r.pos.x, r.pos.z) < .3; rides.place(v); seat(r.ch.root, v); } else r.ch.root.rotation.x = 0;
    const bd = !!(fl & 32); if (bd) { r.deck ||= new THREE.Mesh(boardModel(ACCENTS[r.accent] || '#e8435a'), S.mat); if (!r.deck.parent) scene.add(r.deck); r.ch.yaw = A[4] + dy * f; poseBoard(r.ch.root, r.deck, r.pos, r.ch.yaw, l(9), l(10)); } else { r.ch.root.rotation.z = 0; if (r.deck) { scene.remove(r.deck); r.ch.lean.rotation.y = 0; } }
    r.ch.update(dt, { board: bd, lean: bd ? l(10) : 0, ride: !!v && v.type !== 'balloon' || !!(fl & 16), speed: v ? 0 : l(5), grounded: !!(fl & 1), vy: l(6), mantle: !!(fl & 2), wind: !!(fl & 4), yaw: A[4] + dy * f }); if (r.ch.stepped) fx.puff(r.pos, 1, .6, .15);
    const c = r.col; c.x = r.pos.x; c.y = r.pos.y + .95; c.z = r.pos.z; c.inv[3] = -c.x; c.inv[7] = -c.y; c.inv[11] = -c.z; if (r.o) { r.o.boarding = bd; if (!((fl | B[7]) & 40) && atTree(r.pos) && Math.hypot(B[1] - A[1], B[3] - A[3]) < 8) r.o.best = Math.max(r.o.best, r.pos.y - L.start.y); r.o.now = bd || !atTree(r.pos) ? 0 : r.pos.y - L.start.y; }
    tmp.copy(r.pos).setY(r.pos.y + 1.75); const d = tmp.distanceTo(cam.position); tmp.project(cam); const vis = G.st === 'host' && tmp.z < 1 && Math.abs(tmp.x) < 1.1 && Math.abs(tmp.y) < 1.1 && d < 600; if (vis) { const label = r.o.name + (other ? ` · level ${r.o.lv || 1}` : r.o.boarding ? ' · snowboarding' : ''); if (r.tag.textContent !== label) r.tag.textContent = label; } r.tag.style.display = vis ? '' : 'none'; if (vis) r.tag.style.transform = `translate(-50%,-100%) translate(${(tmp.x * .5 + .5) * innerWidth}px,${(.5 - tmp.y * .5) * innerHeight}px) scale(.9)`; if (G.st === 'host') { r.bm ||= new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: ACCENTS[r.accent] || '#fff', fog: false, depthTest: false, transparent: true, opacity: .9 })); r.bm.renderOrder = 9; if (!r.bm.parent) scene.add(r.bm); r.bm.position.copy(r.pos).setY(r.pos.y + 1); r.bm.scale.setScalar(clamp(d / 70, .25, 6)); } else if (r.bm?.parent) scene.remove(r.bm); void prev;
  }
  if (net && G.st === 'play') { G.ns = (G.ns || 0) - dt; if (G.ns <= 0) { G.ns = .05; const m = me.on?.mover ? L.movers.indexOf(me.on.mover) : -1, q = G.act?.board ? V(rider.pitch + rider.flip, rider.roll, 0) : G.ride ? V(G.ride.i, G.ride.speed, 0) : m >= 0 ? me.pos.clone().applyMatrix4(tm.copy(L.movers[m].mat).invert()) : V(); net.state(new Float32Array([now, me.pos.x, me.pos.y, me.pos.z, me.yaw, me.mantle ? 0 : Math.hypot(me.vel.x, me.vel.z), me.vel.y, (me.grounded ? 1 : 0) | (me.mantle ? 2 : 0) | (me.inWind ? 4 : 0) | (G.ride ? 8 : 0) | (G.act && !G.act.board ? 16 : 0) | (G.act?.board ? 32 : 0), G.act?.board ? -1 : m, q.x, q.y, q.z])); }
    G.rs = (G.rs || 0) - dt; if (G.rs <= 0) { G.rs = 1; roster(); const H = L.topY - L.start.y; $('others').replaceChildren(...[...remotes.values()].map(r => { const i = document.createElement('i'); i.style.background = ACCENTS[r.accent] || '#fff'; i.style.bottom = clamp((r.o.now || 0) / H, 0, 1) * 100 + '%'; i.title = r.o.name; return i; })); } }
}
function ballsUpdate(dt) {
  balls = balls.filter(b => { b.l -= dt; b.v.y -= 15 * dt; b.p.addScaledVector(b.v, dt); let hit = b.l <= 0; const l = world.near(b.p.x, b.p.y, b.p.z, .6, []).filter(c => !c.soft); if (world.dist(l, b.p.x, b.p.y, b.p.z) < .14) hit = true;
    if (b.own !== 'me' && G.st === 'play' && b.p.distanceTo(tmp.copy(me.pos).setY(me.pos.y + .75)) < .95) { hit = true; me.vel.x += b.v.x * .3; me.vel.z += b.v.z * .3; me.vel.y = Math.max(me.vel.y, 3.6); me.grounded = false; me.on = null; me.mantle = null; me.coyote = 0; me.stun = .3; hero.squash(-5); audio.play('hit'); cv.shake = .3; }
    for (const r of remotes.values()) if (r.id !== b.own && b.p.distanceTo(tmp.copy(r.pos).setY(r.pos.y + .75)) < .95) { hit = true; r.ch.squash(-4); if (b.own === 'me') audio.play('hit'); }
    if (hit) fx.puff(b.p, 12, 2.6, .24, '#ffffff', 2); return !hit; });
  if (balls.length > 48) balls.splice(0, balls.length - 48); ballM.count = balls.length; balls.forEach((b, i) => ballM.setMatrixAt(i, tm.makeTranslation(b.p.x, b.p.y, b.p.z))); ballM.instanceMatrix.needsUpdate = true;
}
const camA = V(), camB = V();
function menuCam(dt, t) {
  if (G.st === 'title' || G.st === 'vsmenu') { const a = -1.02 + Math.sin(t * .05) * .12, p = innerWidth < innerHeight; camA.set(Math.cos(a) * (p ? 400 : 345), p ? 165 : 62, Math.sin(a) * (p ? 400 : 345)); camB.set(p ? 0 : -Math.sin(a) * 74, p ? 72 : 116, p ? 0 : Math.cos(a) * 74); cv.fov = p ? 56 : 50; }
  if (G.st !== 'select' || innerWidth < innerHeight) cam.clearViewOffset();
  if (G.st === 'title' || G.st === 'vsmenu') { /* set above */ } else if (innerWidth >= innerHeight) {
    // wide screens: the panel takes the right-hand side, so stand back far enough to fit everyone in what's left
    const W = innerWidth, H = innerHeight, taken = W - $('panel').getBoundingClientRect().left, free = Math.max(.35, (W - taken) / W); cv.fov = 45;
    const d = clamp(12.6 / (2 * Math.tan(cv.fov * Math.PI / 360) * (W / H) * free), 7, 19), c = L.start.clone().addScaledVector(D, -4.4);
    camA.copy(c).addScaledVector(D, d).addScaledVector(Q, Math.sin(t * .3) * .14); camA.y = ground(camA.x, camA.z) + 1 + d * .13; camB.copy(c); camB.y = ground(c.x, c.z) + .75;
    cam.setViewOffset(W, H, taken / 2, 0, W, H);
  } else { const p = true, c = line[sel].home; camA.copy(c).addScaledVector(D, p ? 7.2 : 5.6).addScaledVector(Q, Math.sin(t * .3) * .14); camA.lerp(L.start.clone().addScaledVector(D, 1.6), p ? .15 : .35); camA.y = ground(camA.x, camA.z) + 1.35; camB.copy(c).lerp(L.start.clone().addScaledVector(D, -4.6), p ? 0 : .3).addScaledVector(Q, p ? 0 : -1.0); camB.y = c.y + (p ? -.75 : .78); cv.fov = p ? 50 : 45; }
  if (!G.snap) { cam.position.copy(camA); cv.tgt.copy(camB); G.snap = 1; } const k = damp(G.st === 'title' ? 1.6 : 2.4, dt); cam.position.lerp(camA, k); cv.tgt.lerp(camB, k); const g = ground(cam.position.x, cam.position.z) + 1; if (cam.position.y < g) cam.position.y = g; cam.lookAt(cv.tgt);
  line.forEach((c, i) => { const on = i === sel && G.st === 'select'; c.off += ((on ? .85 : 0) - c.off) * damp(9, dt); c.root.position.copy(c.home).addScaledVector(D, c.off); c.root.position.y = ground(c.root.position.x, c.root.position.z) + (on && c.off < .75 ? Math.sin(c.off / .85 * Math.PI) * .35 : 0); if (!on && Math.random() < dt * .05) c.play(1 + Math.floor(Math.random() * 3)); c.update(dt, { speed: 0, grounded: true, vy: 0, yaw: c.yaw }); });
  hero.root.visible = false; blob.visible = false; post.fin.uniforms.uSpeed.value = 0; audio.wind(3, 0);
}
let W = 0, H = 0, res = 1, acc = 0, fr = 0, last = performance.now(), sSnap = V(), q0 = cfg.q;
const maxRes = () => Math.min(devicePixelRatio || 1, cfg.q === 2 ? 1.6 : cfg.q ? 1.25 : 1); const fixed = params.has('fixed');
function resize() { W = innerWidth; H = innerHeight; renderer.setPixelRatio(1); const pr = maxRes() * res; renderer.setSize(Math.floor(W * pr), Math.floor(H * pr), false); post.size(W, H, pr); cam.aspect = W / H; }
addEventListener('resize', resize);
// ---------- two players, one screen ----------
const vsPick = [Math.max(0, CAST.findIndex(c => c.id === cfg.char)), 0]; vsPick[1] = (vsPick[0] + 1) % CAST.length;
function vsLight(f, c) {
  const sc = sun.shadow.camera; if (sc.right !== 40) { sc.left = sc.bottom = -40; sc.right = sc.top = 40; sc.far = 200; sc.updateProjectionMatrix(); }
  const tx = 80 / sun.shadow.mapSize.x * 8; sun.target.position.set(Math.round(f.x / tx) * tx, Math.round(f.y / tx) * tx, Math.round(f.z / tx) * tx); sun.position.copy(sun.target.position).addScaledVector(light.dir, 96); sun.target.updateMatrixWorld(); sky.position.copy(c.position);
}
const versus = new Versus({
  scene, world, L: () => L, S, mat: S.mat, fx, audio, rides, gp, fishing, balance, park, seat, poseBoard, renderer, post, pr: () => maxRes() * res, light: vsLight, blob,
  clearBells: () => { got = new Set(); }, // bells are up for grabs: first one there takes each
  takeBell: pos => { let n = 0; L.bells.forEach((b, i) => { if (!got.has(i) && b.distanceToSquared(tmp.copy(pos).setY(pos.y + .65)) < 1.25) { got.add(i); n++; audio.play('bell'); fx.spark(b, 20); } }); return n; },
  sledSnow: (v, dt, i) => sledSnow(v, dt, i), count: (text, sound) => { const c = $('count'); c.textContent = text; if (sound) audio.play(sound); c.style.animation = 'none'; c.offsetWidth; c.style.animation = ''; if (sound === 'go') setTimeout(() => c.textContent = '', 900); },
  drawMap: (g, dots) => drawTrack(g, dots.map(([p, c]) => [p, c, 9])), chars: () => vsPick.map((n, i) => ({ id: CAST[n].id, accent: i ? (CAST[n].accent + 2) % ACCENTS.length : cfg.accents[CAST[n].id] ?? CAST[n].accent })),
});
function vsMenu() {
  versus.stop(); if (net) { net.leave(); net = null; for (const r of remotes.values()) dropRemote(r); remotes.clear(); }
  endAct(false); dismount(false); presents.reset(); G.st = 'vsmenu'; G.paused = false; line.forEach(c => c.root.visible = true); show('vsmenu'); vsNames(); vsNote(); audio.start(); audio.play('ui');
}
const vsNote = () => {
  const n = pads().length; $('vs-note').textContent = n > 1 ? '2 controllers ready. Player 1 and Player 2 each pick a character with LB and RB. Left stick moves, A jumps, X uses items.'
    : padOn() ? '1 controller: it plays Player 2, and Player 1 has WASD and Space. For two, press a button on the second controller.'
      : 'Player 1: WASD and Space. Player 2: arrows and Enter. For controllers, press a button on each.';
};
function vsChar(i, d) { do vsPick[i] = (vsPick[i] + d + CAST.length) % CAST.length; while (vsPick[0] === vsPick[1]); vsNames(); line[vsPick[i]].play(1); audio.play('ui'); }
const vsNames = () => vsPick.forEach((n, i) => $('vs-c' + i).textContent = `Player ${i + 1}: ${CAST[n].name}`);
function vsStart(id) {
  G.st = 'versus'; setLevel(1); show(); line.forEach(c => c.root.visible = false); hero.root.visible = false; blob.visible = false; myBoard.visible = false; cam.clearViewOffset(); document.exitPointerLock?.(); document.activeElement?.blur(); versus.start(id);
}
function vsQuit() { versus.stop(); quit(); }

function frame(ts) {
  requestAnimationFrame(frame); adapt(); step(Math.min(.05, Math.max(.001, (ts - last) / 1000)), (last = ts)); draw(); renderer.info.reset();
}
const draw = () => G.st === 'versus' ? versus.render() : post.render(.016);
// hold the frame rate by scaling resolution. Resizing wipes the canvas, so this has to run before the frame is drawn.
let good = 0, ceil = 1, rose = false;
function adapt() {
  acc += Math.min(.25, (performance.now() - (adapt.p || performance.now())) / 1000); adapt.p = performance.now(); if (++fr < 50) return;
  const ms = acc / fr * 1000; fr = acc = 0; if (fixed || document.hidden) return;
  if (ms > 21 && res > .5) { if (rose) ceil = res / 1.08; rose = false; good = 0; res = Math.max(.5, res * (ms > 32 ? .75 : .88)); resize(); }
  // only climb back after a long smooth spell, and never to a level that has already proved too much
  else if (ms < 17.4) { if (++good >= 10 && res < ceil - .001) { good = 0; rose = true; res = Math.min(ceil, res * 1.08); resize(); } }
  else { good = 0; if (ms > 30 && res <= .5 && cfg.q > 0 && !adapt.low) { adapt.low = 1; post.quality(cfg.q - 1); } }
}
const SKY_AT = { day: -.5, sunset: .2, night: .9 };
function skyTarget() {
  if (cfg.sky in SKY_AT) return SKY_AT[cfg.sky];
  if (cfg.sky === 'cycle') { // by the shared clock, so friends see the same sky
    const f = (wt() / (cfg.dayLen * 60)) % 1, ease = x => x * x * (3 - 2 * x);
    return f < .35 ? -.5 : f < .5 ? -.5 + 1.4 * ease((f - .35) / .15) : f < .85 ? .9 : .9 - 1.4 * ease((f - .85) / .15);
  }
  if (G.st !== 'play' && G.st !== 'host') return 0;
  const near = clamp((170 - Math.hypot(cam.position.x, cam.position.z)) / 70, 0, 1); // out on the hills it stays golden
  return clamp((cam.position.y - L.start.y) / (L.topY - L.start.y), 0, 1) * near;
}
function step(dt) {
  G.now = (G.now || 0) + dt; const t = wt(); U.uTime.value = G.now; world.tick(t); G.menu = menus.update(dt);
  // in a friends game the music comes from the big screen alone
  const hush = G.st !== 'host' && (!!net || G.st === 'select' && G.multi); audio.hush(hush); $('musnote').hidden = !hush;
  if (G.st === 'play') playUpdate(dt, t); else if (G.st === 'host') hostCam(dt); else if (G.st === 'versus') { if (!G.menu) versus.update(dt); hero.root.visible = false; blob.visible = false; post.fin.uniforms.uSpeed.value = 0; } else { menuCam(dt, G.now); }
  remoteUpdate(dt); if (G.st === 'play') gp.update(dt, G.paused && !net); raceHud(); rustyUpdate(dt); circuit.animate(G.now); ballsUpdate(dt); presents.update(dt); rides.animate(dt); park.update(dt); flakes.visible = !insideHome(S.homes, cam.position, -.3); for (const m of movers) if (m.mesh) { m.mesh.matrix.copy(m.mat); m.mesh.matrixWorldNeedsUpdate = true; } S.update.forEach(f => f(G.now));
  L.bells.forEach((b, i) => { const g = got.has(i); tm.makeRotationY(G.now * 1.8 + i).setPosition(b.x, b.y + Math.sin(G.now * 2.2 + i) * .1, b.z); if (g) tm.scale(tmp.set(0, 0, 0)); bellM.setMatrixAt(i, tm); }); bellM.instanceMatrix.needsUpdate = true;
  if (Math.random() < dt * 9) { const c = S.chimneys[Math.floor(Math.random() * S.chimneys.length)]; if (c.distanceTo(cam.position) < 160) fx.add(c.x, c.y, c.z, .5, 1.5, .2, 5, .8, '#cfc6dd', { grow: 1.6, a: .28, drag: .1 }); }
  if (Math.random() < dt * 8) { const f = L.fires[Math.floor(Math.random() * L.fires.length)]; if (f.distanceTo(cam.position) < 40) fx.add(f.x, f.y, f.z, (Math.random() - .5) * .6, 1.6, (Math.random() - .5) * .6, 1.2, .07, '#ff9a3a', { add: 1, k: 2.5, a: 1 }); }
  for (const z of L.zones) if (Math.abs(z.y - cam.position.y) < 40 && Math.random() < dt * 40) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * z.r; fx.add(z.x + Math.cos(a) * r, z.y, z.z + Math.sin(a) * r, 0, 9, 0, z.h / 8, .15, '#ffffff', { a: .6, drag: .15 }); }
  fx.update(dt);
  // time of day: by default the light follows you up the tree; settings can fix it or let it turn
  const h = skyTarget(); G.day = (G.day ?? 0) + (h - (G.day ?? 0)) * damp(1.5, dt); setProgress(params.has('day') ? +params.get('day') : G.day); sun.color.copy(light.color); sun.intensity = light.i; hemi.color.copy(light.hs); hemi.groundColor.copy(light.hg); hemi.intensity = light.hi;
  const day = params.has('day') ? +params.get('day') : G.day; if (Math.abs(day - envT) > .06) { envT = day; const n = pm.fromScene(envScene, 0, .1, 10); scene.environment = n.texture; envRT?.dispose(); envRT = n; }
  const f = G.st === 'title' ? V(0, 30, 0) : G.st === 'play' ? me.pos : G.st === 'host' ? cv.tgt : L.start, wide = G.st === 'title' ? 170 : G.st === 'host' ? 90 : 46, sc = sun.shadow.camera; if (sc.right !== wide) { sc.left = sc.bottom = -wide; sc.right = sc.top = wide; sc.far = wide * 5; sc.updateProjectionMatrix(); }
  const tx = wide * 2 / sun.shadow.mapSize.x * 8; sSnap.set(Math.round(f.x / tx) * tx, Math.round(f.y / tx) * tx, Math.round(f.z / tx) * tx); sun.target.position.copy(sSnap); sun.position.copy(sSnap).addScaledVector(light.dir, wide * 2.4);
  // which lamps are nearest changes slowly, so it is only worked out a few times a second
  if (pool.length && (G.lampT = (G.lampT || 0) - dt) <= 0) { G.lampT = .15; G.near = S.lampPos.map(p => [p.distanceToSquared(f), p]).sort((a, b) => a[0] - b[0]).slice(0, pool.length).map(x => x[1]); }
  pool.forEach((p, i) => { const l = G.near?.[i]; if (l) { p.position.copy(l); p.position.y += .3; p.intensity = (13 - 3 * U.uNight.value) * (l.indoor ? .45 : 1) * (1 + Math.sin(G.now * 9 + i * 2) * .07) * clamp(1.4 - Math.sqrt(l.distanceToSquared(f)) / 30, 0, 1); } });
  cam.fov = cv.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); sky.position.copy(cam.position);
}

// ---------- wiring ----------
const on = (id, f) => $(id).addEventListener('click', f);
const openHostForm = () => { G.st = 'hostin'; show('hostin'); $('hmsg').textContent = available() ? '' : $('offline').textContent; if (!TOUCH && menus.mode !== 'pad') $('hpw').focus(); audio.start(); audio.play('ui'); };
// a phone joins as a climber; a bigger screen becomes the view of everyone's climb
const friends = () => TOUCH ? toSelect(true) : openHostForm();
on('b-split', vsMenu); on('vs-back', () => { G.st = 'title'; show('title'); }); for (const id in GAMES) on('vs-' + id, () => vsStart(id)); for (const i of [0, 1]) on('vs-c' + i, () => vsChar(i, 1));
on('vs-go', () => versus.pause(false)); on('vs-restart', () => { $('vspause').classList.remove('on'); versus.again(); }); on('vs-again', () => versus.again()); on('vs-other', vsMenu); on('vs-quit', vsQuit); on('vs-end-quit', vsQuit);
on('h-join', () => toSelect(true)); on('h-back', () => { G.st = 'title'; show('title'); }); $('hostform').addEventListener('submit', e => { e.preventDefault(); openHost(); }); on('h-quit', quit); on('b-solo', () => { G.goTrack = false; toSelect(false); }); on('b-gp', () => { G.goTrack = true; toSelect(false); $('go').textContent = 'Go to the track'; }); on('p-track', () => { setPause(false); toTrack(); if (!TOUCH) lock(); }); on('b-friends', friends); on('b-set', () => { $('settings').classList.add('on'); audio.start(); }); on('p-set', () => $('settings').classList.add('on')); on('s-close', () => $('settings').classList.remove('on'));
on('prev', () => pick(sel - 1)); on('next', () => pick(sel + 1)); on('s-back', () => { G.st = 'title'; show('title'); }); $('panel').addEventListener('submit', e => { e.preventDefault(); start(); }); on('m-cozy', () => setMode('cozy')); for (const n of [1, 2, 3]) on('m-l' + n, () => { setLevel(n); cfg.level = n; save(); audio.play('ui'); }); on('e-next', () => { setLevel(G.level + 1); cfg.level = G.level; save(); reset(); toast(`Level ${G.level}: ${LEVELS[G.level - 1].name}`, LEVELS[G.level - 1].blurb, 5200); if (!TOUCH) lock(); }); on('m-classic', () => setMode('classic'));
on('p-go', () => { setPause(false); if (!TOUCH) lock(); }); on('p-reset', () => { setPause(false); reset(); if (!TOUCH) lock(); }); on('p-quit', () => { setPause(false); quit(); }); on('back', toLantern); on('b-race', race); on('p-race', race); on('e-race', race); on('e-stay', () => { $('end').classList.remove('on'); if (!TOUCH) lock(); }); on('e-again', () => { reset(); if (!TOUCH) lock(); }); on('e-quit', quit);
on('e-emote', () => emote(2)); $('name').value = cfg.name; for (const [id, k] of [['r-music', 'music'], ['r-vol', 'vol'], ['r-sens', 'sens']]) { $(id).value = cfg[k]; $(id).addEventListener('input', () => { cfg[k] = +$(id).value; save(); audio.set(cfg.vol, cfg.music); }); }
{ const paint = () => { for (const [k, key] of [['sky', 'sky'], ['len', 'dayLen']]) document.querySelectorAll(`[data-${k}]`).forEach(x => x.setAttribute('aria-pressed', String(x.dataset[k]) === String(cfg[key]))); $('lenrow').hidden = cfg.sky !== 'cycle'; };
  document.querySelectorAll('[data-sky]').forEach(b => b.onclick = () => { cfg.sky = b.dataset.sky; save(); paint(); }); document.querySelectorAll('[data-len]').forEach(b => b.onclick = () => { cfg.dayLen = +b.dataset.len; save(); paint(); }); paint(); }
document.querySelectorAll('[data-q]').forEach(b => { const paint = () => document.querySelectorAll('[data-q]').forEach(x => x.setAttribute('aria-pressed', +x.dataset.q === cfg.q)); paint(); b.onclick = () => { cfg.q = +b.dataset.q; save(); paint(); post.quality(cfg.q); adapt.low = 0; res = 1; ceil = 1; good = 0; rose = false; resize(); $('qnote').hidden = cfg.q === q0; }; });
if (TOUCH) document.body.classList.add('touch'); for (const k of ['cozy', 'classic']) { const b = store.get('best.' + k, 0); if (b) { $('record').textContent += `${$('record').textContent ? ', ' : 'Best climb: '}${fmt(b)} ${k}`; } }
{ // snow settles on the logo: find the top edge of every letter and pile it up
  const c = $('logo'), x = c.getContext('2d'); const paint = () => { const w = c.width, h = c.height; x.clearRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = '218px "Lilita One", sans-serif'; x.lineJoin = 'round'; const T = 'EVERPINE', y = 248; x.fillStyle = '#fff'; x.fillText(T, w / 2, y); const d = x.getImageData(0, 0, w, h).data; x.clearRect(0, 0, w, h);
    x.shadowColor = 'rgba(20,14,60,.45)'; x.shadowBlur = 30; x.shadowOffsetY = 14; x.strokeStyle = '#7d1026'; x.lineWidth = 34; x.strokeText(T, w / 2, y + 7); x.shadowColor = 'transparent'; const g = x.createLinearGradient(0, y - 170, 0, y); g.addColorStop(0, '#ff4d5e'); g.addColorStop(.55, '#dd1f3c'); g.addColorStop(1, '#a90f2c'); x.fillStyle = g; x.strokeStyle = '#ffdf9a'; x.lineWidth = 9; x.strokeText(T, w / 2, y); x.fillText(T, w / 2, y);
    const P = []; for (let i = 6; i < w; i += 3) { let run = 0; for (let j = 40; j < h - 40; j++) { const a = d[(j * w + i) * 4 + 3] > 128; if (a) { if (run > 26 || j === 40) { let k = j; while (k < h && d[(k * w + i) * 4 + 3] > 128) k++; if (k - j > 18) P.push([i, j]); } run = 0; } else run++; } } const R = i => 9 + 5 * Math.sin(i * .05) + 3.5 * Math.sin(i * .17 + 1); for (const [col, o] of [['#b9c8f2', 6], ['#ffffff', -1]]) { x.fillStyle = col; for (const [i, j] of P) { x.beginPath(); x.arc(i, j - 1 + o, R(i), 0, 7); x.fill(); } }
    x.font = '112px "Lilita One", sans-serif'; x.textAlign = 'center'; x.lineWidth = 22; x.strokeStyle = '#14503a'; x.shadowColor = 'rgba(20,14,60,.45)'; x.shadowBlur = 20; x.shadowOffsetY = 8; x.strokeText('PLAYGROUND', w / 2, 362); x.shadowColor = 'transparent'; x.fillStyle = '#ffd35e'; x.fillText('PLAYGROUND', w / 2, 362); };
  paint(); document.fonts?.load('236px "Lilita One"').then(paint).catch(() => { }); }
setMode(cfg.mode); setLevel(cfg.level | 0 || 1); pick(sel, false); post.quality(cfg.q); resize(); show('title'); 
const snap = () => G.st === 'play' && !G.multi ? { pos: me.pos.toArray(), yaw: cv.yaw, level: G.level, run: G.run, running: G.running, done: G.done, falls: G.falls, check: G.check, best: G.best, bells: [...got], presents: presents.list.filter(p => p.t >= 0).map(p => [p.i, p.toy]) } : {};
function restore(d) {
  if (!Array.isArray(d?.pos)) return; G.multi = false; setLevel(d.level | 0 || 1); start(); me.reset(V(...d.pos), d.yaw); cv.yaw = d.yaw; cv.pos.copy(me.pos); G.peak = me.pos.y;
  Object.assign(G, { run: d.run, running: d.running, done: d.done, falls: d.falls, check: d.check, best: d.best }); got = new Set(d.bells); for (const [i, toy] of d.presents || []) { const p = presents.list[i]; if (p) { p.toy = toy; presents.open(p, true); } } hud(true);
  addEventListener('pointerdown', () => audio.start(), { once: true }); addEventListener('keydown', () => audio.start(), { once: true });
}
window.claude?.hot?.snapshot?.(snap);
window.__ground = ground; window.__game = { line, rider, startBoard, liftUp, action, stand, audio, setLevel, get level() { return G.level; }, menus, balance, mountBall, fishing, park, startAct, endAct, dropPresent, D, presents, rides, gp, toTrack, circuit, PTS, S, interact, snap, restore, G, me, get L() { return L; }, cv, world, cam, step, remotes, inp, reset, start, toSelect, cfg, renderer, post, get net() { return net; }, get hero() { return hero; }, render: () => draw(), versus, vsMenu, vsStart, vsQuit };
setTimeout(() => { step(.016); try { renderer.compile(scene, cam); } catch { /* compiled on first draw */ } post.render(.016); $('load').classList.add('gone'); setTimeout(() => $('load').remove(), 900); if (!params.has('manual')) requestAnimationFrame(t => { last = t; frame(t); }); document.body.dataset.ready = 1; if (window.claude?.hot?.ready) window.claude.hot.ready(restore); else restore(window.claude?.hot?.data);
  if (params.has('join') && G.st === 'title') toSelect(true); // the QR code leads straight to joining
}, 60);
