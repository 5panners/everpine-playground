// Height field for the valley. Shared by the mesh and by physics.
const h2 = (x, y) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967295; };
export function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
  return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v;
}
export function fbm(x, y, o = 5) { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise(x, y); [x, y] = [x * 1.62 + y * 1.17 + 3.1, y * 1.62 - x * 1.17 + 1.7]; a *= .5; } return s; }
function ridge(x, y, o = 6) { let s = 0, a = .55, p = 1; for (let i = 0; i < o; i++) { const n = 1 - Math.abs(noise(x, y) * 2 - 1); s += a * n * n * p; p = Math.min(1, n * 1.4); [x, y] = [x * 1.65 + y * 1.13 + 5.3, y * 1.65 - x * 1.13 + 9.1]; a *= .47; } return s; }
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

export const SUN_AZ = Math.atan2(-.60, -.80); // the valley opens toward the sunset
export const LAKE = { x: -146, z: 62, r: 42 };
export const BOUND = 480; // how far out anyone can go on foot, by sled or by air
export const TREE_ZONE = 95; // height only counts as climbing this close to the Everpine
export function ground(x, z) {
  const r = Math.hypot(x, z);
  let h = (noise(x * .045 + 7, z * .045) - .5) * 1.5 * ss(20, 80, r) + (noise(x * .16, z * .16) - .5) * .22;
  const lk = Math.hypot(x - LAKE.x, z - LAKE.z); h = h * ss(LAKE.r - 4, LAKE.r + 14, lk) - 1.1 * (1 - ss(LAKE.r - 6, LAKE.r + 5, lk));
  if (lk < LAKE.r) h = Math.max(h, -.55);
  if (r > 160) {
    const az = Math.atan2(z, x), d = Math.abs(Math.atan2(Math.sin(az - SUN_AZ), Math.cos(az - SUN_AZ))), open = .1 + .9 * ss(.18, .85, d);
    h += ss(160, 460, r) * (18 + 80 * fbm(x * .006 + 4, z * .006, 4)) * (.35 + .65 * open);
    if (r > 300) h += ss(300, 1250, r) * open * 900 * ridge(x * .00135 + 11.3, z * .00135 + 4.2) * (1 - .55 * ss(1700, 2800, r));
  }
  return h;
}
export const onIce = (x, z) => Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r - 3;
