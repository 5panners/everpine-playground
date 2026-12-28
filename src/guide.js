// The button guide in the lower right corner: what each control does right now.
// A button is written as its controller name; on a keyboard it shows the key instead.
const PAD = { move: 'LS', look: 'RS', jump: 'A', back: 'B', act: 'LB', use: 'X', alt: 'Y', gas: 'RT', brake: 'LT', sprint: 'RT', race: 'View', emote: 'D-pad', pause: 'Menu', nav: 'D-pad', ok: 'A' };
export const SOLO_KEYS = { move: 'WASD', look: 'Mouse', jump: 'Space', back: 'Esc', act: 'E', use: 'F', alt: 'R', gas: 'W', brake: 'S', sprint: 'Shift', race: 'G', emote: '1 2 3', pause: 'Esc', nav: 'Arrows', ok: 'Enter' };
export const SPLIT_KEYS = [
  { move: 'WASD', look: 'Q C', jump: 'Space', act: 'E', use: 'E', alt: 'R', gas: 'W', brake: 'S', sprint: 'Shift', pause: 'Esc', nav: 'WASD', ok: 'Space', back: 'R' },
  { move: 'Arrows', look: 'M ,', jump: 'Enter', act: '/', use: '/', alt: '.', gas: 'Up', brake: 'Down', sprint: 'Shift', pause: 'Esc', nav: 'Arrows', ok: 'Enter', back: '.' },
];
const FACE = { A: 'a', B: 'b', X: 'x', Y: 'y' };

// rows: [action, what it does]. keys is null when a controller is being used.
export function guide(el, rows, keys) {
  const sig = rows ? (keys ? keys.move : 'pad') + rows.join('|') : '';
  if (el.dataset.sig === sig) return;
  el.dataset.sig = sig; el.hidden = !rows;
  el.replaceChildren(...(rows || []).map(([a, text]) => {
    const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span');
    b.textContent = keys ? keys[a] : PAD[a]; b.className = keys ? 'key' : FACE[PAD[a]] || (a === 'move' || a === 'look' ? 'stick' : 'pad');
    s.textContent = text; li.append(s, b); return li;
  }));
}
