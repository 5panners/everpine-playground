// Menu navigation for keyboard and game controller: moving focus, choosing, going back, and typing with a pad.
const $ = id => document.getElementById(id);
const DIR = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };

// every controller that is plugged in (a stray receiver with hardly any buttons doesn't count)
export const pads = () => [...(navigator.getGamepads?.() || [])].filter(g => g && g.connected !== false && g.buttons.length >= 8);
// all of them as one, so menus and solo play answer to whichever you pick up
export function anyPad() {
  const all = pads(); if (all.length < 2) return all[0] || null;
  return {
    buttons: Array.from({ length: Math.max(...all.map(g => g.buttons.length)) }, (_, i) => ({ pressed: all.some(g => g.buttons[i]?.pressed), value: Math.max(...all.map(g => g.buttons[i]?.value || 0)) })),
    axes: [0, 1, 2, 3].map(i => all.reduce((a, g) => Math.abs(g.axes[i] || 0) > Math.abs(a) ? g.axes[i] : a, 0)),
  };
}

// Camera orbit from the right stick. A small push turns slowly, and the turn builds up and settles instead of
// starting and stopping dead, which is what makes people queasy. s holds the current rate, -1 to 1 each way.
export function orbit(s, x, y, dt) {
  for (const [k, v] of [['x', x || 0], ['y', y || 0]]) {
    const a = Math.max(0, Math.abs(v) - .16) / .84, to = Math.sign(v) * a * a;
    s[k] += (to - s[k]) * (1 - Math.exp(-(Math.abs(to) > Math.abs(s[k]) ? 3.5 : 10) * dt)); if (!to && Math.abs(s[k]) < .004) s[k] = 0;
  }
  return s;
}

export class Menus {
  // layer(): the screen or dialog that is taking input now, or null while playing
  constructor({ layer, first, back, cycle, onPad }) {
    Object.assign(this, { layer, first, back, cycle, onPad, was: {}, held: null, wait: 0, mode: 'mouse', last: null });
    addEventListener('keydown', e => this.key(e), true);
    // (browsers also report "moves" that go nowhere, such as when the pointer is captured)
    for (const n of ['mousemove', 'mousedown', 'touchstart']) addEventListener(n, e => { if (this.mode !== 'mouse' && (n !== 'mousemove' || Math.abs(e.movementX) + Math.abs(e.movementY) > 2)) this.use('mouse'); }, { passive: true });
  }
  use(mode) { this.mode = mode; document.body.classList.toggle('nav', mode !== 'mouse'); this.onPad?.(mode); }
  get top() { return $('osk').classList.contains('on') ? $('osk') : this.layer(); }
  items(root) { return [...root.querySelectorAll('button,input')].filter(e => !e.disabled && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'); }
  focus(e) { e?.focus({ focusVisible: true, preventScroll: false }); e?.scrollIntoView?.({ block: 'nearest' }); }
  // the nearest control in that direction, favouring ones in line with the current one
  move(root, [dx, dy]) {
    const all = this.items(root), cur = all.includes(document.activeElement) ? document.activeElement : null; if (!cur) return this.focus(this.first(root, all));
    const c = r => [r.left + r.width / 2, r.top + r.height / 2], a = cur.getBoundingClientRect(), [ax, ay] = c(a);
    let best = null, score = 1e9;
    for (const e of all) {
      if (e === cur) continue; const b = e.getBoundingClientRect(), [bx, by] = c(b), along = (bx - ax) * dx + (by - ay) * dy; if (along < 4) continue;
      const gap = dx ? Math.max(0, b.top - a.bottom, a.top - b.bottom) : Math.max(0, b.left - a.right, a.left - b.right); if (dx && gap) continue; const s = along + gap * 4 + Math.abs(dx ? by - ay : bx - ax) * .3; if (s < score) { score = s; best = e; }
    }
    // wrap from one end of a list to the other
    if (!best && dy) best = [...all].sort((p, q) => (p.getBoundingClientRect().top - q.getBoundingClientRect().top) * dy)[0];
    this.focus(best || cur);
  }
  step(root, dir) {
    const e = document.activeElement;
    if (e?.type === 'range' && dir[0]) { dir[0] > 0 ? e.stepUp() : e.stepDown(); e.dispatchEvent(new Event('input', { bubbles: true })); return; }
    if (dir[0] && (e?.id === 'prev' || e?.id === 'next')) return this.cycle(dir[0]);
    this.move(root, dir);
  }
  activate(root, pad) {
    const e = document.activeElement; if (!this.items(root).includes(e)) return this.focus(this.first(root, this.items(root)));
    if (e.tagName === 'INPUT') { if (pad && e.type !== 'range') this.type(e); return; }
    const label = e.getAttribute('aria-label'); e.click();
    if (!e.isConnected && label) this.focus(root.querySelector(`[aria-label="${label}"]`)); // the colour swatches redraw themselves
  }
  key(e) {
    const root = this.top; if (!root) return;
    const typing = e.target.tagName === 'INPUT' && e.target.type !== 'range';
    if (e.code === 'Escape' || e.code === 'Backspace' && !typing) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) this.goBack(root); return; }
    if (typing && (e.code === 'Enter' || !/^Arrow(Up|Down)$/.test(e.code) && e.code !== 'Tab')) return; // let the text field have it
    e.stopImmediatePropagation(); this.use('keys');
    if (DIR[e.code]) { e.preventDefault(); this.step(root, DIR[e.code]); }
    else if (e.code === 'KeyQ' || e.code === 'KeyE') this.cycle(e.code === 'KeyE' ? 1 : -1);
    else if ((e.code === 'Enter' || e.code === 'Space') && !this.items(root).includes(document.activeElement)) { e.preventDefault(); this.focus(this.first(root, this.items(root))); }
    // otherwise Enter and Space press the focused button by themselves
  }
  goBack(root) { if (root.id === 'osk') this.closeKeyboard(); else this.back(root); }
  // call every frame. Returns true while a menu has the controller.
  update(dt) {
    const g = anyPad(), root = this.top;
    if (root !== this.last) {
      this.last = root; this.wantFocus = !!root && this.mode !== 'mouse';
      // never leave the highlight on something that has gone: Space in the game would press it
      const e = document.activeElement; if (e && e !== document.body && !(root && root.contains(e))) e.blur();
    }
    // a screen that is still fading in can't take focus yet, so keep trying until it has it
    if (this.wantFocus && root) { const all = this.items(root); if (all.includes(document.activeElement)) this.wantFocus = false; else this.focus(this.first(root, all)); }
    if (!g) return !!root;
    const b = i => !!g.buttons[i]?.pressed, hit = i => b(i) && !this.was[i], [ax, ay] = [g.axes[0] || 0, g.axes[1] || 0];
    if (g.buttons.some(x => x.pressed) || Math.hypot(ax, ay) > .5) { if (this.mode !== 'pad') { this.use('pad'); this.wantFocus = !!root; } }
    if (root) {
      const dir = b(12) || ay < -.6 ? [0, -1] : b(13) || ay > .6 ? [0, 1] : b(14) || ax < -.6 ? [-1, 0] : b(15) || ax > .6 ? [1, 0] : null, k = String(dir);
      if (!dir) this.held = null; else if (k !== this.held) { this.held = k; this.wait = .4; this.step(root, dir); } else if ((this.wait -= dt) <= 0) { this.wait = .12; this.step(root, dir); }
    }
    const press = { a: hit(0), b: hit(1), x: hit(2), lb: hit(4), rb: hit(5), start: hit(9) };
    g.buttons.forEach((x, i) => this.was[i] = x.pressed);
    if (!root) return false;
    if (press.a) this.activate(root, true); else if (press.b) this.goBack(root);
    else if (root.id === 'osk') { if (press.x) this.put(null); else if (press.start) this.closeKeyboard(); }
    else if (press.start) this.goBack(root); else if (press.lb || press.rb) this.cycle(press.rb ? 1 : -1, pads().findIndex(q => q.buttons[4]?.pressed || q.buttons[5]?.pressed));
    return true;
  }
  // ---------- on-screen keyboard ----------
  type(input) {
    this.field = input; const box = $('osk-keys'); $('osk-label').textContent = input.id === 'name' ? 'Your name' : 'Shared password';
    if (!box.childElementCount) for (const k of [...'1234567890qwertyuiopasdfghjkl-zxcvbnm', 'Space', 'Delete', 'Done']) { const n = document.createElement('button'); n.type = 'button'; n.textContent = k; n.className = k.length > 1 ? 'wide' : ''; n.onclick = () => k === 'Done' ? this.closeKeyboard() : this.put(k === 'Delete' ? null : k === 'Space' ? ' ' : k); box.append(n); }
    $('osk-text').textContent = input.value; $('osk').classList.add('on'); this.wantFocus = true;
  }
  // null deletes. Names start with a capital.
  put(c) { const f = this.field; if (c === null) f.value = f.value.slice(0, -1); else if (f.value.length < f.maxLength) f.value += f.id === 'name' && !f.value ? c.toUpperCase() : c; $('osk-text').textContent = f.value; }
  closeKeyboard() { $('osk').classList.remove('on'); this.focus(this.field); }
}
