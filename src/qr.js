import qrcode from 'qrcode-generator';
export const GAME_URL = 'https://5panners.github.io/everpine-playground/';
// Plain black squares on white, drawn on a canvas so browser dark modes can't recolour them.
// scanning goes straight to the join screen
export function drawQr(cv, text = GAME_URL + '?join') {
  if (cv.dataset.done) return; cv.dataset.done = '1';
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount(), m = 4, s = Math.ceil(480 / (n + 2 * m)), z = (n + 2 * m) * s;
  cv.width = cv.height = z; const x = cv.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, z, z); x.fillStyle = '#000';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) x.fillRect((c + m) * s, (r + m) * s, s, s);
}
