// Street life: vehicles, carts, cows, people, wires and shop boards. Models face -z; parts coloured pure white take a colour per copy.
import * as THREE from 'three';

let seed = 23;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = list => list[Math.floor(rnd() * list.length)];
const T = '#ffffff', PI = Math.PI;

// ---------- soft bodies: rounded limbs melted together, then skinned with a mesh ----------
// limb: [colour, x,y,z,radius, x,y,z,radius]; m() mirrors a limb to the other side
export function sculpt(limbs, cell, melt) {
  const L = limbs.map(([hex, ...n]) => ({ c: new THREE.Color(hex), n })), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const { n } of L) for (const o of [0, 4]) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], n[o + k] - n[o + 3] - cell * 2); hi[k] = Math.max(hi[k], n[o + k] + n[o + 3] + cell * 2); }
  const dist = ({ n }, x, y, z) => { const a = n[4] - n[0], b = n[5] - n[1], c = n[6] - n[2], t = Math.max(0, Math.min(1, ((x - n[0]) * a + (y - n[1]) * b + (z - n[2]) * c) / (a * a + b * b + c * c || 1))); return Math.hypot(x - n[0] - a * t, y - n[1] - b * t, z - n[2] - c * t) - n[3] - (n[7] - n[3]) * t; };
  const field = (x, y, z) => { let d = 9; for (const l of L) { const e = dist(l, x, y, z), h = Math.max(melt - Math.abs(d - e), 0) / melt; d = Math.min(d, e) - h * h * melt / 4; } return d; };
  const N = lo.map((v, k) => Math.ceil((hi[k] - v) / cell) + 1), at = (i, j, k) => (k * N[1] + j) * N[0] + i, F = new Float32Array(N[0] * N[1] * N[2]), V = new Int32Array(F.length).fill(-1), p = [], nor = [], col = [], idx = [];
  for (let k = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) F[at(i, j, k)] = field(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  const corner = [...Array(8).keys()].map(c => [c & 1, c >> 1 & 1, c >> 2]), edge = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) edge.push([a, a | b]);
  for (let k = 0; k < N[2] - 1; k++) for (let j = 0; j < N[1] - 1; j++) for (let i = 0; i < N[0] - 1; i++) {
    const f = corner.map(([a, b, c]) => F[at(i + a, j + b, k + c)]); let n = 0; const s = [0, 0, 0];
    for (const [a, b] of edge) if (f[a] < 0 !== f[b] < 0) { const t = f[a] / (f[a] - f[b]); for (let q = 0; q < 3; q++) s[q] += corner[a][q] + (corner[b][q] - corner[a][q]) * t; n++; }
    if (!n) continue;
    const [x, y, z] = [i, j, k].map((v, q) => lo[q] + (v + s[q] / n) * cell), e = cell * .5, g = new THREE.Vector3(field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)).normalize();
    let near = L[0], best = 9; for (const l of L) { const d = dist(l, x, y, z); if (d < best) { best = d; near = l; } }
    V[at(i, j, k)] = p.length / 3; p.push(x, y, z); nor.push(g.x, g.y, g.z); col.push(near.c.r, near.c.g, near.c.b);
  }
  const quad = (a, b, c, d, flip) => flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d);
  for (let k = 1; k < N[2] - 1; k++) for (let j = 1; j < N[1] - 1; j++) for (let i = 1; i < N[0] - 1; i++) {
    const f = F[at(i, j, k)] < 0;
    if (f !== F[at(i + 1, j, k)] < 0) quad(V[at(i, j - 1, k - 1)], V[at(i, j, k - 1)], V[at(i, j, k)], V[at(i, j - 1, k)], !f);
    if (f !== F[at(i, j + 1, k)] < 0) quad(V[at(i - 1, j, k - 1)], V[at(i - 1, j, k)], V[at(i, j, k)], V[at(i, j, k - 1)], !f);
    if (f !== F[at(i, j, k + 1)] < 0) quad(V[at(i - 1, j - 1, k)], V[at(i, j - 1, k)], V[at(i, j, k)], V[at(i - 1, j, k)], !f);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return g;
}
const both = list => list.flatMap(([c, x, y, z, r, a, b, d, e]) => [[c, x, y, z, r, a, b, d, e], [c, -x, y, z, r, -a, b, d, e]]);

const cow = () => sculpt([
  [T, 0, .98, -.45, .33, 0, 1, .55, .35], [T, 0, .86, -.1, .33, 0, .88, .3, .34], [T, 0, 1.38, -.52, .15, 0, 1.24, -.36, .16], [T, 0, 1.12, -.68, .23, 0, 1.36, -1.08, .14],
  [T, 0, 1.4, -1.12, .13, 0, 1.17, -1.42, .085], ['#2a2220', 0, 1.13, -1.46, .075, 0, 1.12, -1.48, .07], [T, 0, .92, -.86, .09, 0, .72, -.58, .1], [T, 0, 1.12, .86, .05, 0, .72, 1.0, .03], ['#2f2723', 0, .68, 1.0, .045, 0, .45, 1.0, .035],
  ...both([[T, .15, .78, -.48, .13, .15, .42, -.5, .07], [T, .15, .42, -.5, .065, .15, .1, -.48, .05], [T, .17, .86, .56, .19, .17, .46, .68, .08], [T, .17, .46, .68, .07, .17, .1, .6, .052], ['#2f2723', .15, .07, -.49, .06, .15, .03, -.5, .062], ['#2f2723', .17, .07, .59, .06, .17, .03, .58, .062],
    ['#4a4038', .08, 1.5, -1.06, .04, .17, 1.7, -1.02, .026], ['#4a4038', .17, 1.7, -1.02, .026, .15, 1.84, -.98, .018], [T, .12, 1.42, -1.03, .045, .28, 1.35, -.98, .035], ['#1a1412', .105, 1.37, -1.2, .022, .105, 1.37, -1.21, .022]])], .036, .1);

const SKIN = '#8a5c3e', HAIR = '#1a1411';
const head = y => [[SKIN, 0, y - .17, 0, .05, 0, y - .1, -.005, .052], [SKIN, 0, y, -.01, .096, 0, y - .06, -.03, .078], [SKIN, 0, y - .02, -.11, .014, 0, y - .04, -.12, .018]];
const man = () => sculpt([                                      // kurta over trousers
  ...head(1.62), [HAIR, 0, 1.66, .02, .1, 0, 1.62, .035, .095], [T, 0, 1.33, .01, .15, 0, 1.05, .01, .15], [T, 0, 1.05, .01, .155, 0, .68, .01, .185],
  ...both([[T, .1, 1.39, .01, .085, .16, 1.38, .01, .072], [T, .19, 1.35, .01, .062, .25, 1.09, .02, .048], [T, .25, 1.09, .02, .046, .235, .92, -.06, .04], [SKIN, .235, .88, -.08, .036, .23, .8, -.1, .036], ['#cfc8b8', .085, .66, .01, .085, .09, .12, .02, .058], ['#3a2a20', .09, .05, .02, .045, .095, .04, -.12, .042]])], .026, .045);
const woman = () => sculpt([                                    // sari with the end drawn over the head
  ...head(1.54), [HAIR, 0, 1.56, .05, .09, 0, 1.5, .07, .08], [T, 0, 1.6, .03, .108, 0, 1.44, .08, .1], [T, 0, 1.42, .08, .1, .04, 1, .12, .1], [T, 0, 1.25, .01, .135, 0, 1.02, .01, .135], [T, 0, 1, .01, .15, 0, .62, .01, .19], [T, 0, .6, .01, .19, 0, .1, .02, .22],
  ...both([['#7a2438', .1, 1.31, .01, .07, .16, 1.28, .01, .06], ['#7a2438', .18, 1.25, .01, .055, .21, 1.12, .01, .046], [SKIN, .215, 1.1, .01, .04, .21, .94, -.08, .034], [SKIN, .21, .94, -.08, .033, .1, .92, -.19, .032], [SKIN, .08, .03, -.12, .04, .08, .03, -.16, .035]])], .026, .045);

// ---------- things with edges ----------
export function shape(pts, width, bevel = .03, detail = 1) {                       // a side view [z, y], given a rounded thickness across x
  const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(-z, y))), g = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: detail, curveSegments: 6 });
  g.translate(0, 0, -(width - bevel * 2) / 2); g.rotateY(PI / 2); return g;
}
export const tinted = (roughness, metalness) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nif (min(color.r, min(color.g, color.b)) < .97) vColor.rgb = color.rgb;\n#endif'); }; m.customProgramCacheKey = () => 'tinted'; return m; };
export function rides({ join, box, rod, ball, tube }, wheels) {   // wheels are left off when they have to turn
  const V = (x, y, z) => new THREE.Vector3(x, y, z), one = [1, 1, 1], AX = [0, 0, PI / 2], rubber = '#19191a', steel = '#a9adb0';
  const wheel = (x, y, z, r, w, spokes) => [[new THREE.TorusGeometry(r - w / 2, w / 2, 6, 16), rubber, x, y, z, one, [0, PI / 2, 0]], ...(spokes ? [[rod(.04, .1), steel, x, y, z, one, AX], ...[...Array(6).keys()].map(i => [rod(.006, r * 1.85, 4), steel, x, y, z, one, [i * PI / 6, 0, 0]])] : [[rod(r * .62, w * .7, 14), steel, x, y, z, one, AX], [rod(r * .2, w * .95, 10), '#55585b', x, y, z, one, AX]])];

  const on = (...a) => wheels ? wheel(...a) : [];
  const scooter = join([...on(0, .24, -.62, .24, .1), ...on(0, .24, .52, .24, .1),
    [shape([[-.36, .3], [-.44, .62], [-.52, .98], [-.46, 1], [-.36, .66], [-.27, .3]], .4, .04), T], [shape([[-.3, .24], [.12, .24], [.14, .32], [-.3, .32]], .3), '#2b2c2e'],
    [shape([[.02, .3], [.06, .62], [.16, .74], [.72, .8], [.86, .7], [.62, .5], [.36, .42], [.2, .28]], .34, .07), T], [shape([[.02, .74], [.06, .84], [.4, .82], [.8, .9], [.84, .82], [.4, .75]], .28, .04), '#1d1d1f'],
    [shape([[-.86, .42], [-.7, .54], [-.5, .54], [-.38, .4], [-.5, .46], [-.7, .46]], .16, .03), T], tube(V(0, .3, -.6), V(0, 1, -.46), .025)(steel), tube(V(-.32, 1.06, -.36), V(.32, 1.06, -.36), .018)('#2b2c2e'),
    [ball(.13), T, 0, 1.02, -.46, [1.25, .8, .8]], [ball(.075), '#eef3f5', 0, 1.02, -.55, [1.2, .9, .5]], [box(.12, .05, .03), '#b3201a', 0, .72, .87], [box(.2, .12, .01), '#f2f2ee', 0, .55, .84], [rod(.035, .42), '#54575a', .2, .3, .5, one, [1.45, 0, 0]],
    ...[-1, 1].flatMap(s => [tube(V(s * .24, 1.06, -.38), V(s * .32, 1.26, -.42), .008)('#2b2c2e'), [ball(.06), '#7f9099', s * .33, 1.28, -.42, [1, .75, .25]]]), tube(V(-.1, .28, .1), V(-.26, .02, .16), .014)('#2b2c2e')]);
  const rick = join([...on(0, .25, -1.08, .25, .1), ...[-.44, .44].flatMap(x => on(x, .25, .86, .25, .1)),
    [shape([[-1.2, .42], [-1.26, .8], [-1.06, 1.1], [-.98, 1.1], [-.92, .42]], .92, .06), T], [shape([[-1.38, .4], [-1.3, .52], [-.86, .52], [-.84, .42]], .2, .03), T], [box(.98, .1, 2.1), '#2c2e31', 0, .4, .12], [box(1.02, .3, .06), T, 0, .52, 1.18],
    ...[-.5, .5].map(x => [box(.04, .22, .95), T, x, .55, .72]), [box(.9, .32, .4), '#3a3033', 0, .6, .1], [box(.9, .1, .44), '#8e2f2b', 0, .8, .1], [box(.9, .44, .09), '#8e2f2b', 0, 1.02, .32], [box(.92, .3, .42), '#3a3033', 0, .6, .9], [box(.92, .1, .44), '#8e2f2b', 0, .8, .9], [box(.92, .46, .09), '#8e2f2b', 0, 1.02, 1.12],
    [box(.42, .1, .3), '#2a2a2c', 0, .78, -.42], ...[[-.46, -.98], [.46, -.98], [-.48, .3], [.48, .3], [-.48, 1.16], [.48, 1.16]].map(([x, z]) => tube(V(x, .55, z), V(x, 1.78, z + (z < -.5 ? .16 : 0)), .018)('#d8dadb')),
    [shape([[-1.02, 1.76], [-.9, 1.84], [.4, 1.88], [1.3, 1.82], [1.3, 1.76], [.4, 1.8], [-.9, 1.76]], 1.1, .03), T], [box(.86, .56, .02), '#8fa6b0', 0, 1.42, -.92, one, [-.24, 0, 0]], tube(V(-.3, 1.12, -.72), V(.3, 1.12, -.72), .018)('#222'), tube(V(0, .5, -1), V(0, 1.12, -.72), .02)('#333'),
    [ball(.09), '#eef3f5', 0, .86, -1.25, [1.2, 1.2, .4]], ...[-.4, .4].flatMap(x => [[box(.1, .07, .02), '#c3261d', x, .56, 1.22], [box(.08, .06, .03), '#ef8a1a', x, .72, -1.18]]), [box(1.06, .16, .02), '#f0c419', 0, 1.7, 1.24]]);
  return { scooter, rick, wheel, steel };
}
export function streetLife(city, { join, box, rod, ball, lathe, tube, scatter, Mesher, scene, far, walls, lite }) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), one = [1, 1, 1], AX = [0, 0, PI / 2];
  const gloss = tinted(.32, .1), cloth = tinted(.85, 0), kit = { join, box, rod, ball, tube }, { scooter, rick, wheel, steel } = rides(kit, true);
  const fruit = ['#e08a1e', '#c22f25', '#7fa23a', '#e3c23c', '#7a3b63'], heaps = [];
  for (let k = 0; k < 5; k++) for (let i = 0; i < 26; i++) { const t = Math.sqrt(rnd()), a = rnd() * 2 * PI, r = t * .24; heaps.push([new THREE.IcosahedronGeometry(.052, 1), fruit[k], -.4 + (k % 2) * .8 * .55 + (k === 4 ? .2 : 0), 1 + (1 - t) * .17 + .03, -.72 + Math.floor(k / 2) * .68 + (k === 4 ? .05 : 0), one]); const h = heaps.at(-1); h[2] += Math.cos(a) * r; h[4] += Math.sin(a) * r; }
  const cart = join([...[[-.58, -.62], [.58, -.62], [-.58, .62], [.58, .62]].flatMap(([x, z]) => wheel(x, .32, z, .32, .05, true)), [box(1.06, .06, 2), '#7d5a38', 0, .9, 0], ...[-1, 1].flatMap(s => [[box(.05, .16, 2.04), '#2f6f8f', s * .54, .96, 0], [box(1.06, .16, .05), '#2f6f8f', 0, .96, s * 1.01], [box(.06, .5, .06), '#5a3f27', s * .45, .62, -.62], [box(.06, .5, .06), '#5a3f27', s * .45, .62, .62], tube(V(s * .4, .92, 1), V(s * .4, 1.02, 1.42), .022)('#5a3f27')]), tube(V(-.58, .32, -.62), V(.58, .32, -.62), .02)(steel), tube(V(-.58, .32, .62), V(.58, .32, .62), .02)(steel),
    [box(.98, .02, 1.94), '#5d7f4c', 0, .94, 0], ...heaps, tube(V(0, .9, .1), V(0, 2.35, .1), .02)(steel), [lathe([[1.15, 0], [1.1, .08], [.6, .3], [0, .42]], 8), T, 0, 2, .1], [box(.24, .2, .2), '#8d9396', .34, 1.06, .72]]);

  // every kind: model, material, colours, how far it is drawn, and its footprint for bumping into
  const dress = ['#f3efe4', '#d9e4ee', '#c9744a', '#4f6f9a', '#e6cf9a', '#8b9a72', '#b8453a'], sari = ['#c8324a', '#d9822b', '#2f7f78', '#7a3f8f', '#e0b52f', '#d4567f', '#3f6fb0'];
  const kinds = { scooter: [scooter, gloss, ['#b3202a', '#23344f', '#d9d9d6', '#2b2b2d', '#8a8f94', '#1f6f7a'], 120, .9, .35], rickshaw: [rick, gloss, ['#c4262c', '#1f7a4a', '#1f5fae', '#d9a51e'], 260, 1.3, .55], cart: [cart, cloth, ['#c8402f', '#2f6fae', '#e0b030', '#3f8a5a'], 220, 1.05, .6], cow: [cow(), cloth, ['#efe8dc', '#d9cdbb', '#8f8a86', '#a8734a', '#f4f0e8'], 200, 1.1, .35], man: [man(), cloth, dress, 150, .25, .25], woman: [woman(), cloth, sari, 150, .25, .25] };
  for (const [k, [geo, mat, hues, reach, l, w]] of Object.entries(kinds)) {
    const items = city.life[k].map(([x, y, a]) => { const X = x / 10, Y = y / 10, t = a * PI / 180, f = [-Math.sin(t), Math.cos(t)], s = [f[1], -f[0]], c = [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([p, q]) => [X + f[0] * p * l + s[0] * q * w, Y + f[1] * p * l + s[1] * q * w]); c.forEach((p, i) => walls.add(...p, ...c[(i + 1) % 4])); return [X, Y, 0, t, k === 'man' || k === 'woman' ? .93 + rnd() * .13 : k === 'cow' ? .85 + rnd() * .2 : 1, pick(hues)]; });
    scatter(geo, items, 70, lite ? reach * .6 : reach, mat);
  }

  // ---------- poles and wires ----------
  const post = join([[rod(.16, 8.2, 8, .1), '#9d9a92', 0, 4.1], [box(1.7, .09, .09), '#5b5e60', 0, 7.7], [box(1.1, .08, .08), '#5b5e60', 0, 7.1], ...[-.75, -.3, .3, .75].map(x => [rod(.045, .16, 8, .03), '#6b3324', x, 7.83]), [box(.3, .42, .2), '#6f7577', 0, 2.2, -.2]]);
  const mast = join([[rod(.05, .1), '#777', 0, 5], ...[-1, 1].map(s => [rod(.12, 9, 8, .1), '#9d9a92', s * .8, 4.5]), [box(1.9, .1, .3), '#5b5e60', 0, 3.4], [box(.9, .95, .6), '#7f8784', 0, 3.95], ...[-.45, -.3, -.15, 0, .15, .3, .45].map(x => [box(.04, .7, .74), '#6c7471', x, 3.9]), ...[-.25, 0, .25].map(x => [rod(.05, .3, 8, .03), '#6b3324', x, 4.55]), [box(1.9, .09, .09), '#5b5e60', 0, 7.7]]);
  const posts = [], masts = [], cells = new Map(), S = 200;
  for (const run of city.poles) {
    const p = []; for (let i = 0; i < run.length; i += 2) p.push([run[i] / 10, run[i + 1] / 10]);
    p.forEach(([x, y], i) => {
      const [ax, ay] = p[Math.max(0, i - 1)], [bx, by] = p[Math.min(p.length - 1, i + 1)], t = Math.atan2(by - ay, bx - ax) - PI / 2; (rnd() < .05 ? masts : posts).push([x, y, 0, t, 1]); walls.add(x - .1, y, x + .1, y);
      if (!i) return;
      const [qx, qy] = p[i - 1], L = Math.hypot(x - qx, y - qy); if (L > 48) return;
      const nx = -(y - qy) / L, ny = (x - qx) / L, key = Math.floor(x / S) + ',' + Math.floor(y / S); if (!cells.has(key)) cells.set(key, { v: [], x, y });
      for (const [o, h, sag] of [[-.75, 7.9, .5], [-.3, 7.9, .62], [.3, 7.9, .55], [.75, 7.9, .7], [.1, 7.1, .95], [-.2, 6.9, 1.1]]) for (let k = 0; k < 8; k++) for (const u of [k / 8, (k + 1) / 8]) cells.get(key).v.push(qx + (x - qx) * u + nx * o, h - sag * 4 * u * (1 - u), -(qy + (y - qy) * u + ny * o));
    });
  }
  scatter(post, posts, 130, 330); scatter(mast, masts, 400, 330);
  const wire = new THREE.LineBasicMaterial({ color: '#17181a' });
  for (const { v, x, y } of cells.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); const l = new THREE.LineSegments(g, wire); scene.add(l); far.push([l, x, y, lite ? 200 : 330, 0]); }

  // ---------- Hindi shop boards (every name is invented) ----------
  const names = [['कृष्णा मिष्ठान भंडार', 'शुद्ध देसी घी'], ['श्री बालाजी मेडिकल', 'दवाइयाँ'], ['गीता पुस्तक भंडार', 'पुस्तकें व स्टेशनरी'], ['अर्जुन साइकिल वर्क्स', 'मरम्मत व पुर्ज़े'], ['शर्मा किराना स्टोर', 'आटा, दाल, चावल'], ['कुरुक्षेत्र वस्त्रालय', 'साड़ी व सूट'], ['मोबाइल रिपेयर सेंटर', 'रिचार्ज व एक्सेसरीज़'], ['अन्नपूर्णा भोजनालय', 'शाकाहारी भोजन'], ['जय माँ चाय स्टाल', 'चाय, नाश्ता'], ['स्वर्ण ज्वैलर्स', 'सोना व चाँदी'], ['सरस्वती ज़ेरॉक्स', 'फ़ोटोकॉपी, प्रिंट'], ['हरियाणा हार्डवेयर', 'पेंट व सेनेटरी'], ['रॉयल टेलर्स', 'सूट स्पेशलिस्ट'], ['ताज़ा जूस कॉर्नर', 'फलों का रस'], ['नटराज हेयर सैलून', 'कटिंग व शेविंग'], ['पंडित जी पूजा भंडार', 'पूजन सामग्री']];
  const looks = [['#b3201f', '#ffe9a8'], ['#0f6b46', '#ffffff'], ['#1c4fa0', '#ffe14d'], ['#f2c21a', '#8f1616'], ['#f4f0e6', '#b3201f'], ['#e0641c', '#ffffff'], ['#5a2170', '#ffe9a8'], ['#127a86', '#ffffff']];
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 2048; c.height = 2304; g.textAlign = 'center'; g.textBaseline = 'middle';
  names.forEach(([a, b], i) => {
    const x = i % 2 * 1024, y = Math.floor(i / 2) * 256, [bg, ink] = looks[i * 5 % 8]; g.fillStyle = bg; g.fillRect(x, y, 1024, 256); g.strokeStyle = ink; g.lineWidth = 8; g.strokeRect(x + 14, y + 14, 996, 228);
    g.fillStyle = ink; let s = 118; do g.font = `700 ${s -= 4}px Mukta, "Kohinoor Devanagari", "Noto Sans Devanagari", sans-serif`; while (g.measureText(a).width > 920); g.fillText(a, x + 512, y + 108); g.font = '500 52px Mukta, "Kohinoor Devanagari", "Noto Sans Devanagari", sans-serif'; g.fillText(b, x + 512, y + 204);
  });
  for (let i = 0; i < 32; i++) { g.fillStyle = i % 2 ? '#f3efe6' : '#ffffff'; g.fillRect(i * 32, 2048, 32, 256); g.fillStyle = i % 2 ? '#f3efe6' : '#b8b8b8'; g.fillRect(i * 32, 2048, 32, 256); } g.fillStyle = '#fff'; g.fillRect(1024, 2048, 1024, 256);
  for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(60,45,30,${rnd() * .07})`; g.fillRect(rnd() * 2048, rnd() * 2048, rnd() * 90, 2 + rnd() * 5); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const boardMat = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: .5, side: THREE.DoubleSide }), blocks = new Map(), W = [.75, .02, .76, .02, .76, .03, .75, .03], rgb = h => { const k = new THREE.Color(h); return [k.r, k.g, k.b]; };
  for (const [sx, sy, a, w10, name, extra] of city.signs) {
    const x = sx / 10, y = sy / 10, t = a * PI / 180, nx = -Math.sin(t), ny = Math.cos(t), tx = -ny, ty = nx, w = Math.min(w10 / 10, 4.6) / 2, key = Math.floor(x / 220) + ',' + Math.floor(y / 220);
    if (!blocks.has(key)) blocks.set(key, { m: new Mesher(), x, y }); const { m } = blocks.get(key), P = (s, o, h) => [x + tx * s + nx * o, h, -(y + ty * s + ny * o)], lo = 2.62, hi = lo + w / 2, u = name % 2 / 2, v = 1 - Math.floor(name / 2) / 9, dark = [.12, .12, .12];
    m.quad(P(-w, .24, lo), P(w, .24, lo), P(w, .24, hi), P(-w, .24, hi), [nx, 0, -ny], [u + .002, v - 1 / 9 + .002, u + .498, v - 1 / 9 + .002, u + .498, v - .002, u + .002, v - .002], [1, 1, 1]);
    m.quad(P(-w, .24, hi), P(w, .24, hi), P(w, 0, hi), P(-w, 0, hi), [0, 1, 0], W, dark); m.quad(P(-w, 0, lo), P(w, 0, lo), P(w, .24, lo), P(-w, .24, lo), [0, -1, 0], W, dark);
    for (const s of [-w, w]) m.quad(P(s, 0, lo), P(s, .24, lo), P(s, .24, hi), P(s, 0, hi), [tx * Math.sign(s), 0, -ty * Math.sign(s)], W, dark);
    if (extra < 2) { const col = rgb(['#c23a2c', '#2f6fae', '#3b8a57', '#d08a1f'][(name + extra) % 4]), r = w / 5; m.quad(P(-w, 1.35, 2.2), P(w, 1.35, 2.2), P(w, .1, 2.62), P(-w, .1, 2.62), [nx * .3, .95, -ny * .3], [0, 0, r, 0, r, .1, 0, .1].map((q, i) => i % 2 ? q : q * .45), col); m.quad(P(-w, 1.36, 2.02), P(w, 1.36, 2.02), P(w, 1.35, 2.2), P(-w, 1.35, 2.2), [nx, 0, -ny], [0, 0, r, 0, r, .1, 0, .1].map((q, i) => i % 2 ? q : q * .45), col); }
  }
  for (const { m, x, y } of blocks.values()) { const mesh = m.mesh(boardMat); mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh); far.push([mesh, x, y, 480, 0]); }
}
