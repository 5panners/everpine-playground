// Everything you hear is synthesised here: carols (all public domain), wind, and effects.
const N = { C: 0, 'C#': 1, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };
const hz = m => 440 * 2 ** ((m - 69) / 12);
const mel = s => s.trim().split(/\s+/).map(x => { const [n, d] = x.split(':'); if (n === '-') return [null, +d]; const m = n.match(/^([A-G](?:#|b)?)(\d)$/); return [N[m[1]] + 12 * (+m[2] + 1), +d]; });
const ch = s => s.trim().split(/\s+/).map(x => { const [n, d] = x.split(':'), mi = n.endsWith('m'), r = N[mi ? n.slice(0, -1) : n]; return [[r, r + (mi ? 3 : 4), r + 7], +d]; });
const T = {
  jingle: { bpm: 168, bells: 1, m: mel('E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4 F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:1 E5:1 D5:1 D5:1 E5:1 D5:2 G5:2 E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4 F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:1 G5:1 G5:1 F5:1 D5:1 C5:4 G4:1 E5:1 D5:1 C5:1 G4:4 G4:1 E5:1 D5:1 C5:1 A4:4 A4:1 F5:1 E5:1 D5:1 B4:4 G5:1 G5:1 F5:1 D5:1 E5:4 G4:1 E5:1 D5:1 C5:1 G4:4 G4:1 E5:1 D5:1 C5:1 A4:4 A4:1 F5:1 E5:1 D5:1 G5:1 G5:1 G5:1 G5:1 A5:1 G5:1 F5:1 D5:1 C5:4'), c: ch('C:16 F:4 C:4 D:4 G:4 C:16 F:4 C:4 G:4 C:4 C:8 C:4 F:4 F:4 G:4 G:4 C:4 C:8 C:4 F:4 F:4 G:4 G:4 C:4') },
  deck: { bpm: 176, bells: 1, m: mel('C6:1.5 Bb5:.5 A5:1 G5:1 F5:1 G5:1 A5:1 F5:1 G5:.5 A5:.5 Bb5:.5 G5:.5 A5:1.5 G5:.5 F5:1 E5:1 F5:2 C6:1.5 Bb5:.5 A5:1 G5:1 F5:1 G5:1 A5:1 F5:1 G5:.5 A5:.5 Bb5:.5 G5:.5 A5:1.5 G5:.5 F5:1 E5:1 F5:2 G5:1.5 A5:.5 Bb5:1 G5:1 A5:1.5 Bb5:.5 C6:1 G5:1 A5:.5 B5:.5 C6:1 D6:.5 E6:.5 F6:1 E6:1 D6:1 C6:2 C6:1.5 Bb5:.5 A5:1 G5:1 F5:1 G5:1 A5:1 F5:1 D6:.5 D6:.5 D6:.5 D6:.5 C6:1.5 Bb5:.5 A5:1 G5:1 F5:2'), c: ch('F:8 C:2 F:2 C:2 F:2 F:8 C:2 F:2 C:2 F:2 C:4 F:4 F:2 C:2 G:2 C:2 F:8 Bb:2 F:2 C:2 F:2') },
  tree: { bpm: 104, m: mel('C5:.75 C5:.25 F5:1 F5:1 F5:.5 G5:.5 A5:.75 A5:.25 A5:1.5 A5:.5 G5:.5 A5:.5 Bb5:1 E5:1 G5:1 F5:1 C5:.75 C5:.25 F5:1 F5:1 F5:.5 G5:.5 A5:.75 A5:.25 A5:1.5 A5:.5 G5:.5 A5:.5 Bb5:1 E5:1 G5:1 F5:1 C6:.5 C6:.5 A5:.5 D6:1.5 C6:.5 C6:.5 Bb5:.5 Bb5:1.5 Bb5:.5 Bb5:.5 G5:.5 C6:1.5 Bb5:.5 Bb5:.5 A5:.5 A5:1.5 C5:.75 C5:.25 F5:1 F5:1 F5:.5 G5:.5 A5:.75 A5:.25 A5:1.5 A5:.5 G5:.5 A5:.5 Bb5:1 E5:1 G5:1 F5:2'), c: ch('F:4 C:1 F:4 C:2 F:2 F:3 C:1 F:4 C:2 F:2 F:3 Bb:3 C:3 F:3 F:3 C:1 F:4 C:2 F:2') },
  carol: { bpm: 178, m: mel(('Bb5:1 A5:.5 Bb5:.5 G5:1 '.repeat(8) + 'D6:1 C6:.5 D6:.5 Bb5:1 '.repeat(4) + 'G5:.5 G5:.5 G5:.5 F5:.5 Eb5:1 '.repeat(2) + 'D5:.5 D5:.5 D5:.5 C5:.5 Bb4:1 '.repeat(2) + 'D5:.5 E5:.5 F#5:.5 G5:.5 A5:.5 Bb5:.5 C6:.5 Bb5:.5 A5:1 G5:1 ' + 'Bb5:1 A5:.5 Bb5:.5 G5:1 '.repeat(4))), c: ch('Gm:6 F:6 Eb:6 D:6 Gm:6 Eb:6 Eb:6 Gm:6 D:7 Gm:12') },
  silent: { bpm: 92, m: mel('G5:1.5 A5:.5 G5:1 E5:3 G5:1.5 A5:.5 G5:1 E5:3 D6:2 D6:1 B5:3 C6:2 C6:1 G5:3 A5:2 A5:1 C6:1.5 B5:.5 A5:1 G5:1.5 A5:.5 G5:1 E5:3 A5:2 A5:1 C6:1.5 B5:.5 A5:1 G5:1.5 A5:.5 G5:1 E5:3 D6:2 D6:1 F6:1.5 D6:.5 B5:1 C6:3 E6:3 C6:1 G5:1 E5:1 G5:1.5 F5:.5 D5:1 C5:6'), c: ch('C:12 G:6 C:6 F:6 C:6 F:6 C:6 G:6 C:6 C:3 G:3 C:6') },
  wish: { bpm: 172, bells: 1, m: mel('D5:1 G5:1 G5:.5 A5:.5 G5:.5 F#5:.5 E5:1 E5:1 E5:1 A5:1 A5:.5 B5:.5 A5:.5 G5:.5 F#5:1 D5:1 D5:1 B5:1 B5:.5 C6:.5 B5:.5 A5:.5 G5:1 E5:1 D5:.5 D5:.5 E5:1 A5:1 F#5:1 G5:2 D5:1 G5:1 G5:1 G5:1 F#5:2 F#5:1 G5:1 F#5:1 E5:1 D5:2 A5:1 B5:1 A5:1 G5:1 D6:1 D5:1 D5:.5 D5:.5 E5:1 A5:1 F#5:1 G5:2'), c: ch('G:4 C:3 A:3 D:3 G:3 Em:3 C:3 G:3 G:3 D:3 A:3 D:3 D:3 G:3 C:3 G:2') },
};
const LISTS = [['jingle', 'wish', 'deck'], ['tree', 'deck', 'wish'], ['carol', 'tree'], ['silent', 'carol', 'silent']];

export class Audio {
  constructor() { this.on = false; this.vol = .8; this.mus = .7; this.quiet = false; this.zone = 0; this.li = 0; }
  start() {
    if (this.on) { this.x.resume(); return; } const X = window.AudioContext || window.webkitAudioContext; if (!X) return; this.on = true; const x = this.x = new X();
    this.out = x.createDynamicsCompressor(); this.out.threshold.value = -16; this.master = x.createGain(); this.master.gain.value = this.vol; this.out.connect(this.master).connect(x.destination);
    const L = x.sampleRate * 2.8, ir = x.createBuffer(2, L, x.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < L; i++) { l += (Math.random() * 2 - 1 - l) * .45; d[i] = l * (1 - i / L) ** 3.2; } }
    this.rev = x.createConvolver(); this.rev.buffer = ir; const rg = x.createGain(); rg.gain.value = .75; this.rev.connect(rg).connect(this.out);
    this.m = x.createGain(); this.m.gain.value = this.musicLevel(); this.m.connect(this.out); const ms = x.createGain(); ms.gain.value = .5; this.m.connect(ms).connect(this.rev); this.fx = x.createGain(); this.fx.connect(this.out); const fs = x.createGain(); fs.gain.value = .22; this.fx.connect(fs).connect(this.rev);
    const nb = this.nb = x.createBuffer(1, x.sampleRate * 2, x.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const w = x.createBufferSource(); w.buffer = nb; w.loop = true; this.wf = x.createBiquadFilter(); this.wf.type = 'bandpass'; this.wf.frequency.value = 380; this.wf.Q.value = .7; this.wg = x.createGain(); this.wg.gain.value = .03; w.connect(this.wf).connect(this.wg).connect(this.out); w.start();
    this.next = x.currentTime + .4; this.song(); this.timer = setInterval(() => this.sched(), 120);
  }
  set(v, m) { this.vol = v; this.mus = m; if (this.on) { this.master.gain.setTargetAtTime(v, this.x.currentTime, .05); this.m.gain.setTargetAtTime(this.musicLevel(), this.x.currentTime, .05); } }
  musicLevel() { return this.quiet ? 0 : this.mus * .5; }
  // no music on this device; wind and effects carry on
  hush(q) { if (q === this.quiet) return; this.quiet = q; this.set(this.vol, this.mus); }
  song() { const l = LISTS[this.zone]; const s = this.cur = T[l[this.li++ % l.length]]; this.b = 60 / s.bpm; this.q = [[s.m, 0, this.next, 0], [s.c, 0, this.next, 1]]; this.end = this.next + s.m.reduce((a, n) => a + n[1], 0) * this.b; this.beat = 0; this.bt = this.next; }
  sched() {
    const x = this.x, h = x.currentTime + .5; if (x.state !== 'running') return; if (this.next < x.currentTime - 1 && this.end < x.currentTime - 1) { this.next = x.currentTime + .3; this.song(); }
    for (const q of this.q) while (q[1] < q[0].length && q[2] < h) { const [n, d] = q[0][q[1]++], t = Math.max(q[2], x.currentTime), D = d * this.b; if (q[3]) this.chord(n, t, D, d); else if (n !== null) { this.cel(n, t, .2); this.cel(n - 12, t, .06); if (this.zone > 1) this.cel(n + 12, t + this.b * .5, .035); } q[2] += D; }
    while (this.cur.bells && this.bt < h && this.bt < this.end) { this.noise(Math.max(this.bt, x.currentTime), .07, 7600, this.beat % 2 ? .035 : .06, 'highpass', this.m); this.bt += this.b; this.beat++; }
    if (h > this.end) { this.next = this.end + 2.4; this.song(); }
  }
  cel(n, t, g) { const x = this.x, f = hz(n); for (const [r, a, d] of [[1, 1, 1.7], [3.01, .22, .6], [6.2, .07, .25]]) { const o = x.createOscillator(), e = x.createGain(); o.frequency.value = f * r; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g * a, t + .006); e.gain.exponentialRampToValueAtTime(.0004, t + d); o.connect(e).connect(this.m); o.start(t); o.stop(t + d + .05); } }
  chord(n, t, D, beats) { const x = this.x; for (const c of n) { const o = x.createOscillator(), o2 = x.createOscillator(), e = x.createGain(), f = x.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 850; o.type = o2.type = 'sawtooth'; o.frequency.value = hz(48 + c); o2.frequency.value = hz(48 + c) * 1.006; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(.022, t + .25); e.gain.setValueAtTime(.022, t + Math.max(.26, D - .15)); e.gain.linearRampToValueAtTime(0, t + D + .35); o.connect(f); o2.connect(f); f.connect(e).connect(this.m); o.start(t); o2.start(t); o.stop(t + D + .4); o2.stop(t + D + .4); }
    for (let i = 0; i < beats; i += 1) { const m = 36 + n[i % 2 ? 2 : 0], o = x.createOscillator(), e = x.createGain(), tt = t + i * this.b; o.type = 'triangle'; o.frequency.value = hz(m); e.gain.setValueAtTime(.12, tt); e.gain.exponentialRampToValueAtTime(.001, tt + .45); o.connect(e).connect(this.m); o.start(tt); o.stop(tt + .5); } }
  noise(t, d, f, g, type = 'bandpass', to = this.fx) { const x = this.x, s = x.createBufferSource(), b = x.createBiquadFilter(), e = x.createGain(); s.buffer = this.nb; b.type = type; b.frequency.value = f; b.Q.value = .8; e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(.0005, t + d); s.connect(b).connect(e).connect(to); s.start(t, Math.random()); s.stop(t + d + .02); }
  tone(f0, f1, d, g, type = 'sine', at = 0) { const x = this.x, t = x.currentTime + at, o = x.createOscillator(), e = x.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(.0005, t + d); o.connect(e).connect(this.fx); o.start(t); o.stop(t + d + .02); }
  play(n, v = 1) {
    if (!this.on) return; const t = this.x.currentTime;
    if (n === 'step') { this.noise(t, .09, 1500 + Math.random() * 900, .07 * v); this.noise(t + .02, .07, 3200, .03 * v); }
    else if (n === 'hard') { this.tone(240 + Math.random() * 60, 120, .06, .07); this.noise(t, .04, 2400, .03); }
    else if (n === 'jump') { this.tone(300, 620, .16, .11, 'triangle'); this.noise(t, .1, 1200, .04); }
    else if (n === 'land') { this.tone(150, 60, .14, .22 * v); this.noise(t, .16, 900, .16 * v); }
    else if (n === 'poof') { this.tone(110, 38, .4, .4); this.noise(t, .7, 700, .4, 'lowpass'); }
    // a slide whistle all the way down, longer for a longer fall, then the thud in the snow
    else if (n === 'grind') { this.noise(t, .5, 3200, .14); this.tone(520, 500, .45, .05, 'sawtooth'); }
    else if (n === 'trick') { this.tone(660, 660, .09, .12, 'triangle'); this.tone(990, 990, .16, .12, 'triangle', .08); }
    else if (n === 'fall') { const d = .8 + v * .8; this.tone(1500, 220, d, .2); this.tone(1520, 226, d, .08, 'triangle'); this.tone(110, 38, .5, .45, 'sine', d); this.tone(90, 45, .25, .3, 'triangle', d); this.noise(t + d, .7, 700, .45, 'lowpass'); }
    else if (n === 'bounce') { this.tone(160, 760, .32, .24, 'triangle'); this.tone(240, 1100, .26, .08, 'sine', .04); }
    else if (n === 'mantle') { this.noise(t, .14, 1100, .09); this.tone(220, 330, .1, .06, 'triangle'); }
    else if (n === 'bell') [88, 93, 100].forEach((m, i) => { this.tone(hz(m), hz(m) * .999, .7, .1, 'sine', i * .07); this.tone(hz(m) * 2.76, hz(m) * 2.75, .25, .025, 'sine', i * .07); });
    else if (n === 'throw') { this.noise(t, .18, 1800, .1); } else if (n === 'hit') { this.noise(t, .2, 1300, .3); this.tone(200, 90, .12, .2); }
    else if (n === 'check') [72, 76, 79, 84].forEach((m, i) => this.tone(hz(m), hz(m), .8, .1, 'triangle', i * .09));
    else if (n === 'ui') this.tone(720, 900, .07, .07, 'triangle'); else if (n === 'count') this.tone(660, 660, .22, .16, 'triangle'); else if (n === 'go') { this.tone(1320, 1320, .6, .16, 'triangle'); this.tone(990, 990, .6, .1, 'triangle'); }
    else if (n === 'boom') { this.tone(120, 40, .5, .25); this.noise(t, .9, 2400, .12); this.noise(t + .25, .8, 6000, .05, 'highpass'); }
    else if (n === 'rumble') { this.noise(t, .5, 130, .5 * v, 'lowpass'); this.noise(t, .4, 600, .08 * v, 'lowpass'); }
    else if (n === 'win') [67, 72, 76, 79, 84, 88, 91].forEach((m, i) => { this.tone(hz(m), hz(m), 1.4, .13, 'triangle', i * .11); });
  }
  wind(sp, alt) { if (!this.on) return; const t = this.x.currentTime; this.wg.gain.setTargetAtTime(.022 + alt * .035 + Math.min(.32, sp * sp * .00019), t, .15); this.wf.frequency.setTargetAtTime(300 + alt * 200 + sp * 22 + Math.sin(t * .4) * 80, t, .2); }
  engine(v) { // null = no engine
    if (!this.on) return; const x = this.x; if (!this.eg) { if (v === null) return; this.eo = x.createOscillator(); this.eo.type = 'sawtooth'; const f = x.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; this.eg = x.createGain(); this.eg.gain.value = 0; this.eo.connect(f).connect(this.eg).connect(this.fx); this.eo.start(); }
    this.eg.gain.setTargetAtTime(v === null ? 0 : .035 + v * .05, x.currentTime, .08); if (v !== null) this.eo.frequency.setTargetAtTime(48 + v * 95, x.currentTime, .08);
  }
  setZone(z) { this.zone = z; }
}
