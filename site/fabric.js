// Surfaces seen from close by, made when the game starts: cotton, denim, the knit of a tee shirt, skin. Each is a tile of slopes (red, green), roughness (blue) and shade (alpha).
import * as THREE from 'three';

const N = 256, TAU = 2 * Math.PI;
export const COTTON = 0, DENIM = 1, KNIT = 2, SKIN = 3, TILE = [.034, .036, .034, .026];      // metres across one tile
// heights from 0 to 1, each repeating without a seam
export function heights(kind, n = N) {
  let seed = 7 + kind; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, h = new Float32Array(n * n), T = 32, fat = Array.from({ length: 2 }, () => Array.from({ length: T }, () => .75 + .25 * rnd())), spots = Array.from({ length: 420 }, () => [rnd(), rnd()]);
  const cells = 14, grid = Array.from({ length: cells * cells }, () => []); for (const p of spots) grid[Math.floor(p[1] * cells) * cells + Math.floor(p[0] * cells)].push(p);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (i + .5) / n, y = (j + .5) / n; let v;
    if (kind === SKIN) {                                      // little plates with furrows between them
      let a = 9, b = 9; const cx = Math.floor(x * cells), cy = Math.floor(y * cells); for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) for (const [u, w] of grid[(cy + q + cells) % cells * cells + (cx + p + cells) % cells]) { let dx = Math.abs(u - x), dy = Math.abs(w - y); dx = Math.min(dx, 1 - dx); dy = Math.min(dy, 1 - dy); const d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
      v = Math.min(1, (b - a) * 55) ** .6;
    } else if (kind === KNIT) {                               // columns of little Vs
      const u = x * 26, f = u - Math.floor(u), s = Math.abs(f - .5) * 2, w = y * 30 + (f < .5 ? f : 1 - f) * 1.3; v = Math.sqrt(Math.max(0, 1 - (s * 2 - 1) ** 2)) * (.55 + .45 * Math.abs(Math.sin(Math.PI * w)));
    } else {                                                  // threads over and under: one and one for cotton, three and one for denim
      const u = x * T, w = y * T, a = Math.floor(u), b = Math.floor(w), over = kind === DENIM ? (a + b) % 4 !== 0 : (a + b) % 2 === 0, round = f => Math.sqrt(Math.max(0, 1 - (2 * (f - Math.floor(f)) - 1) ** 2));
      v = (over ? .45 + .55 * round(u) * (.6 + .4 * round(kind === DENIM ? (w + a) / 4 : w)) : .45 * round(w) * (.5 + .5 * round(u))) * (over ? fat[0][a] : fat[1][b]);
    }
    h[j * n + i] = v;
  }
  return h;
}
const DEEP = [.00022, .00026, .00022, .00013];               // how high the threads stand, in metres
let made = null;
export function fabric() {
  if (made) return made; const all = new Uint8Array(N * N * 4 * 4);
  for (const kind of [COTTON, DENIM, KNIT, SKIN]) {
    const h = heights(kind), at = (x, y) => h[(y + N) % N * N + (x + N) % N], k = DEEP[kind] * N / TILE[kind] / 2, clamp = v => Math.max(0, Math.min(255, Math.round(v)));
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = (kind * N * N + y * N + x) * 4, v = at(x, y); all[o] = clamp(128 + (at(x + 1, y) - at(x - 1, y)) * k * 127); all[o + 1] = clamp(128 + (at(x, y + 1) - at(x, y - 1)) * k * 127); all[o + 2] = clamp(255 * (1 - v)); all[o + 3] = clamp(255 * v); }
  }
  made = new THREE.DataArrayTexture(all, N, N, 4); made.wrapS = made.wrapT = THREE.RepeatWrapping; made.minFilter = THREE.LinearMipmapLinearFilter; made.magFilter = THREE.LinearFilter; made.generateMipmaps = true; made.anisotropy = 4; made.needsUpdate = true; return made;
}
// laid on the body as it stands at rest, round trunk, arms and legs. Gives yarn (the tile) and ply (how the height changes from dot to dot)
export const WOVEN = `uniform mediump sampler2DArray fabrics; vec4 yarn = vec4(.5); vec2 ply = vec2(0.); float rub = 0.;
  void woven(vec3 p, float kind, float much) {
    float arm = smoothstep(.17, .2, abs(p.x)) * step(.8, p.y); vec3 q = arm > .5 ? vec3(abs(p.x) * .72 + p.y * .69, abs(p.x) * .69 - p.y * .72, p.z) : p, a = dFdx(q), b = dFdy(q), n = abs(normalize(cross(a, b) + 1e-12));
    bool side = n.x > n.z; vec2 uv = side ? q.zy : q.xy, dx = side ? a.zy : a.xy, dy = side ? b.zy : b.xy; float tile = kind < .5 ? ${TILE[0]} : kind < 1.5 ? ${TILE[1]} : kind < 2.5 ? ${TILE[2]} : ${TILE[3]};
    yarn = textureGrad(fabrics, vec3(uv / tile, kind), dx / tile, dy / tile); vec2 tilt = (yarn.xy - .502) * 2. * much; ply = vec2(dot(tilt, dx), dot(tilt, dy)); rub = much; }`;
