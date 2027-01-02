// Street life: vehicles, carts, cows, people, wires and shop boards. Models face -z; parts coloured pure white take a colour per copy.
import * as THREE from 'three';
import { contact, footprint } from './ground.js';

let seed = 23;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = list => list[Math.floor(rnd() * list.length)];
const T = '#ffffff', PI = Math.PI;

// ---------- soft bodies: rounded limbs melted together, then skinned with a mesh ----------
// limb: [colour, x,y,z,radius, x,y,z,radius]; melt: how softly limbs flow together, one number or a rule from a limb's thickness
export function sculpt(limbs, cell, melt) {
  const L = limbs.map(([hex, ...n]) => ({ c: new THREE.Color(hex), n, m: melt.call ? melt(Math.min(n[3], n[7])) : melt, x: (n[0] + n[4]) / 2, y: (n[1] + n[5]) / 2, z: (n[2] + n[6]) / 2, R: Math.hypot(n[4] - n[0], n[5] - n[1], n[6] - n[2]) / 2 + Math.max(n[3], n[7]) })), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const { n } of L) for (const o of [0, 4]) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], n[o + k] - n[o + 3] - cell * 2); hi[k] = Math.max(hi[k], n[o + k] + n[o + 3] + cell * 2); }
  const dist = ({ n }, x, y, z) => { const a = n[4] - n[0], b = n[5] - n[1], c = n[6] - n[2], t = Math.max(0, Math.min(1, ((x - n[0]) * a + (y - n[1]) * b + (z - n[2]) * c) / (a * a + b * b + c * c || 1))); return Math.hypot(x - n[0] - a * t, y - n[1] - b * t, z - n[2] - c * t) - n[3] - (n[7] - n[3]) * t; };
  const field = (x, y, z) => { let d = 9; for (const l of L) { const far = d + l.m + l.R, a = x - l.x, b = y - l.y, c = z - l.z; if (far > 0 && a * a + b * b + c * c > far * far) continue; const e = dist(l, x, y, z), h = Math.max(l.m - Math.abs(d - e), 0) / l.m; d = Math.min(d, e) - h * h * l.m / 4; } return d; };      // limbs too far off to matter are skipped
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

// an Indian street dog, from photos: lean, deep chest and tucked belly, long legs, big pricked ears, white throat and paws, tail carried in a curl
const run = (hex, ...p) => p.slice(1).map((b, i) => [hex, ...p[i], ...b]);      // eyes, nose and markings are painted on in people.js
export const dog = (cell) => sculpt([
  ...run(T, [0, .5, -.2, .106], [0, .507, -.02, .099], [0, .527, .16, .077], [0, .525, .27, .074]), [T, 0, .428, -.2, .074, 0, .455, -.02, .056], ...run(T, [0, .55, -.225, .088], [0, .635, -.305, .068], [0, .705, -.362, .056]), ...run(T, [0, .625, -.345, .046], [0, .52, -.3, .055], [0, .43, -.245, .05]),
  [T, 0, .735, -.378, .06, 0, .732, -.405, .055], ...run(T, [0, .718, -.44, .041], [0, .708, -.51, .033], [0, .709, -.528, .024]), [T, 0, .714, -.541, .0145, 0, .712, -.545, .0135], [T, 0, .687, -.42, .034, 0, .684, -.508, .022],
  ...run(T, [0, .54, .325, .028], [0, .595, .39, .025], [0, .685, .428, .026], [0, .765, .412, .024], [0, .808, .355, .019], [0, .805, .305, .011]),
  ...both([[T, .03, .717, -.385, .042, .017, .706, -.45, .03], [T, .025, .757, -.418, .02, .03, .748, -.398, .026], [T, .013, .7, -.49, .021, .012, .699, -.518, .019],
    ...run(T, [.036, .768, -.366, .026], [.059, .806, -.362, .0185], [.076, .838, -.366, .0095], [.084, .828, -.386, .006]), [T, .026, .786, -.38, .016, .07, .83, -.368, .009], [T, .06, .762, -.352, .018, .08, .83, -.362, .009],
    [T, .05, .53, -.215, .072, .062, .42, -.225, .048], ...run(T, [.064, .42, -.195, .04], [.064, .25, -.2, .024], [.063, .222, -.204, .0245], [.063, .09, -.199, .018], [.063, .034, -.21, .021]), [T, .053, .017, -.232, .0145, .052, .014, -.252, .0115], [T, .074, .017, -.23, .0145, .076, .014, -.249, .0115],
    [T, .05, .5, .235, .083, .07, .37, .19, .057], ...run(T, [.071, .36, .19, .045], [.071, .285, .25, .029], [.071, .212, .316, .02], [.07, .085, .288, .0175], [.07, .034, .278, .0205]), [T, .06, .017, .258, .014, .059, .014, .238, .0115], [T, .08, .017, .26, .014, .082, .014, .241, .0115]])].map(l => l.map((v, i) => i === 4 || i === 8 ? Math.max(v, cell * .8) : v)), cell, r => Math.max(.013, Math.min(.042, r * .75)));

// thin parts a melted body cannot hold: a tapering tube through points [x, y, z, half width, half thickness], its width lying along `wide`; cup hollows one face, like an ear
const taper = (pts, wide = [1, 0, 0], sides = 8, cup = 0) => {
  const C = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2]))), n = (pts.length - 1) * (sides > 7 ? 3 : 1), p = [], idx = [], W = new THREE.Vector3(...wide), a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const t = i / n, k = Math.min(pts.length - 2, Math.floor(t * (pts.length - 1))), f = t * (pts.length - 1) - k, r = q => pts[k][q] + (pts[k + 1][q] - pts[k][q]) * f, c = C.getPoint(t), d = C.getTangent(t); b.crossVectors(d, W).normalize(); a.crossVectors(b, d).normalize();
    for (let s = 0; s < sides; s++) { const u = s / sides * 2 * PI, x = Math.cos(u) * r(3), y = Math.sin(u) * r(4) + cup * r(3) * Math.cos(u) ** 2; p.push(c.x + a.x * x + b.x * y, c.y + a.y * x + b.y * y, c.z + a.z * x + b.z * y); }
  }
  for (let i = 0; i < n; i++) for (let s = 0; s < sides; s++) { const A = i * sides + s, B = i * sides + (s + 1) % sides; idx.push(A, B, A + sides, B, B + sides, A + sides); }
  for (const [o, flip] of [[0, 1], [n * sides, 0]]) for (let s = 1; s < sides - 1; s++) idx.push(o, o + s + flip, o + s + 1 - flip);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(p.map(() => 1), 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
};
// a Haryana cow, from photos: long narrow face, short horns curving up and in, ears held out sideways, hump, dewlap, bony hips, a deep belly on thin jointed legs with split hooves. Muzzle, eyes, hooves and hide are painted on in people.js
const two = list => both(list.map(p => [T, ...p])), line = (...p) => p.slice(1).map((b, i) => [...p[i], ...b]);
export const cow = (cell) => {
  const body = sculpt([
  ...run(T, [0, 1.215, -.45, .085], [0, 1.2, .1, .06], [0, 1.235, .5, .06], [0, 1.215, .8, .055]), ...run(T, [0, .88, -.6, .17], [0, .84, -.25, .22], [0, .81, .18, .24], [0, .88, .48, .17]),
  ...run(T, [0, 1.27, -.56, .1], [0, 1.41, -.47, .078], [0, 1.37, -.38, .075], [0, 1.25, -.22, .06]), ...run(T, [0, 1.27, -.58, .115], [0, 1.4, -.96, .078]), ...run(T, [0, 1.08, -.62, .16], [0, 1.26, -.98, .09]),
  ...run(T, [0, 1.17, -1.06, .028], [0, .99, -.98, .026], [0, .82, -.87, .026], [0, .68, -.7, .028], [0, .64, -.5, .032], [0, .66, -.34, .04]), ...run(T, [0, 1.2, -1.0, .06], [0, 1.08, -.93, .066], [0, .92, -.82, .066], [0, .78, -.62, .07]), ...run(T, [0, 1.12, -.84, .1], [0, .95, -.72, .1]),
  ...run(T, [0, 1.475, -1.055, .05], [0, 1.39, -1.19, .05], [0, 1.2, -1.4, .046], [0, 1.158, -1.432, .044]), ...run(T, [0, 1.36, -1.12, .07], [0, 1.16, -1.38, .05]),
  ...two([...line([.07, .98, -.42, .215], [.1, .94, .1, .262], [.075, .97, .46, .2]),
    ...line([.17, 1.2, .42, .05], [.1, 1.215, .5, .07], [.05, 1.225, .74, .06]), [.19, 1.19, .41, .046, .2, 1.13, .42, .05], [.095, 1.1, .85, .05, .08, 1.15, .7, .07], [.11, 1.05, .56, .175, .115, 1.02, .74, .13],      // hip bones, pin bones, rump
    ...line([.16, .96, .62, .155], [.18, .74, .62, .1], [.17, .62, .72, .062], [.165, .5, .8, .042]), [.18, .8, .5, .08, .17, .72, .58, .08], [.165, .55, .84, .016, .165, .47, .815, .036], ...line([.165, .46, .795, .038], [.16, .4, .785, .03], [.16, .2, .745, .026], [.16, .135, .735, .035], [.16, .085, .712, .031]),
    [.13, 1.22, -.42, .05, .2, .96, -.6, .085], [.15, 1.17, -.44, .08, .2, .9, -.58, .09], ...line([.19, .9, -.56, .1], [.175, .7, -.49, .07], [.158, .47, -.5, .042], [.156, .41, -.508, .046], [.155, .35, -.5, .033], [.155, .18, -.49, .027], [.155, .13, -.49, .035], [.155, .085, -.51, .031]),
    [.05, 1.445, -1.08, .056, .048, 1.36, -1.18, .05], [.048, 1.36, -1.18, .05, .03, 1.2, -1.36, .04], [.06, 1.35, -1.08, .052, .046, 1.27, -1.15, .046], ...line([.045, 1.28, -1.1, .05], [.03, 1.17, -1.26, .036], [.022, 1.108, -1.4, .031]), [.028, 1.175, -1.4, .042, .03, 1.145, -1.43, .038],
    [.09, 1.418, -1.135, .02, .072, 1.408, -1.205, .018], [.082, 1.378, -1.165, .027, .08, 1.376, -1.175, .026], [.055, 1.48, -1.045, .034, .078, 1.505, -1.05, .031], [.07, 1.43, -1.02, .034, .11, 1.415, -1.02, .026],
    [.05, .67, .44, .075, .05, .67, .54, .07], [.055, .6, .43, .014, .055, .57, .43, .012], [.055, .605, .54, .014, .055, .575, .54, .012]])].map(l => l.map((v, i) => i === 4 || i === 8 ? Math.max(v, cell * .84) : v)), cell,      // nothing thinner than the mesh can hold
  r => Math.max(.02, Math.min(.075, r * .8)));
  const fine = cell < .04, sides = fine ? 9 : 5, parts = [body, taper([[0, 1.22, .83, .04, .034], [0, 1.15, .915, .034, .03], [0, .95, .955, .023, .021], [0, .74, .965, .017, .016], [0, .56, .962, .015, .015]], [1, 0, 0], sides)];
  for (const s of [-1, 1]) {
    parts.push(taper([[s * .068, 1.485, -1.05, .033, .031], [s * .12, 1.535, -1.058, .027, .026], [s * .163, 1.6, -1.072, .0215, .021], [s * .168, 1.675, -1.082, .0145, .0145], [s * .142, 1.74, -1.085, .003, .003]], [0, 0, 1], sides));
    parts.push(taper([[s * .095, 1.422, -1.02, .022, .02], [s * .15, 1.418, -1.015, .044, .012], [s * .215, 1.398, -1.01, .057, .008], [s * .285, 1.362, -1.008, .046, .006], [s * .345, 1.322, -1.01, .008, .003]], [0, 1, 0], fine ? 12 : 5, s * .34));
    for (const [x, z] of [[.16, .712], [.155, -.51]]) for (const c of [-1, 1]) parts.push(taper([[s * x + c * .016, .105, z + .004, .021, .027], [s * x + c * .021, .05, z - .016, .023, .04], [s * x + c * .023, 0, z - .03, .024, .05]], [1, 0, 0], sides));
  }
  for (let i = 0, n = fine ? 16 : 5; i < n; i++) { const a = i * 2.4, r = .012 + .02 * Math.sqrt(i / n), x = Math.cos(a) * r, z = Math.sin(a) * r, end = .25 + (i * 7 % 5) * .025; parts.push(taper([[x * .3, .6, .962 + z * .3, .008, .008], [x, .5, .964 + z, .013, .011], [x * 1.35, .38, .962 + z * 1.3, .011, .009], [x * .9, end, .958 + z, .0015, .0015]], [1, 0, 0], fine ? 4 : 3)); }
  const g = new THREE.BufferGeometry(), idx = []; let o = 0; for (const q of parts) { for (const v of q.index.array) idx.push(v + o); o += q.attributes.position.count; }
  for (const k of ['position', 'normal', 'color']) g.setAttribute(k, new THREE.Float32BufferAttribute(parts.flatMap(q => [...q.attributes[k].array]), 3)); g.setIndex(idx); return g;
};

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
  // the e-rickshaw, from a photo: painted front and tub, a bowed windscreen, a black tube frame and two seats that face each other
  const INK = '#17181a', CHROME = '#c9cdd0', two = f => [-1, 1].flatMap(f), bent = (hex, r, ...p) => p.slice(1).map((q, i) => tube(V(...p[i]), V(...q), r)(hex)), GLAZE = '#8fa6b0', PALE = '#e9e6df';
  const screen = [[-1.2, 1], [-1.17, 1.2], [-1.09, 1.42], [-.96, 1.62], [-.8, 1.76]];                                  // side view of the windscreen: [z, up]
  const seat = (z, dir) => [[shape([[z - .23, .46], [z - .23, .74], [z + .23, .74], [z + .23, .46]], .92, .03), T], [box(.9, .11, .46), INK, 0, .79, z], ...[-.3, .3].map(x => [box(.24, .015, .465), PALE, x, .85, z]), [box(.9, .4, .07), INK, 0, 1.08, z + dir * .24], ...[-.3, .3].map(x => [box(.24, .34, .02), PALE, x, 1.08, z + dir * .2])];
  const pane = screen.slice(1).map(([z, y], i) => { const [z0, y0] = screen[i], l = Math.hypot(z - z0, y - y0); return [box(.9, l + .004, .012), GLAZE, 0, (y + y0) / 2, (z + z0) / 2, one, [Math.atan2(z - z0, y - y0), 0, 0]]; });      // seen through on the moving ones
  const rick = join([...on(0, .25, -1.08, .25, .1), ...[-.44, .44].flatMap(x => on(x, .25, .86, .25, .1)),
    // the front: a rounded cowl in two halves with the fork between them
    ...two(s => [[ball(1, 18, 14), T, s * .3, .7, -.95, [.215, .35, .22]], [box(.36, .5, .14), T, s * .3, .66, -.86], [ball(.085, 10, 8), '#ef8a1a', s * .33, .84, -1.13, [1, 1, .6]], [new THREE.TorusGeometry(.085, .014, 5, 14), CHROME, s * .33, .84, -1.135],
      ...bent(INK, .02, [s * .5, .42, -.98], [s * .52, .8, -1.2], [s * .4, .99, -1.27], [0, 1, -1.29]), tube(V(s * .09, .27, -1.08), V(s * .08, .95, -.98), .022)(INK), ...[0, 1, 2, 3, 4].map(i => [new THREE.TorusGeometry(.04, .011, 4, 10), CHROME, s * .088, .5 + i * .045, -1.045 + i * .007, one, [PI / 2, 0, 0]])]),
    [box(.3, .56, .08), T, 0, .7, -.86], [ball(.12, 14, 10), CHROME, 0, .9, -1.13, [1, 1, .7]], [ball(.1, 12, 8), '#f4f8fa', 0, .9, -1.17, [1, 1, .6]], [box(.36, .09, .015), '#1f8a5b', 0, .7, -1.21], [shape([[-1.36, .4], [-1.27, .53], [-1.08, .58], [-.9, .53], [-.86, .46], [-1.08, .53], [-1.25, .48]], .15, .02), CHROME],
    // windscreen: a chrome apron, then glass between two bowed tubes
    [box(.92, .15, .03), CHROME, 0, .99, -1.2], ...(wheels ? pane : []), ...two(s => bent(INK, .02, ...screen.map(([z, y]) => [s * .46, y, z]))), tube(V(-.3, 1.08, -1.21), V(.12, 1.16, -1.2), .009)(INK),
    // floor, yellow sill, painted sides with a blue band
    [box(.98, .07, 1.95), '#2c2e31', 0, .4, .2], ...two(s => [[box(.03, .055, 1.25), '#f0b81c', s * .5, .38, -.1], [shape([[.56, .4], [.56, .78], [1.22, .82], [1.24, .5], [1.12, .4]], .05, .015), T, s * .49], [box(.012, .035, .64), '#2f7fc0', s * .522, .74, .89], [box(.05, .3, .42), T, s * .47, .57, .06], [box(.012, .035, .42), '#2f7fc0', s * .502, .68, .06],
      ...[-.2, .32, 1.18].map(z => tube(V(s * .48, .42, z), V(s * .48, 1.8, z), .019)(INK)), tube(V(s * .48, 1.77, -.78), V(s * .48, 1.8, 1.24), .019)(INK), tube(V(s * .48, 1.02, .66), V(s * .48, 1.02, 1.18), .014)(INK), tube(V(s * .48, 1.0, -.2), V(s * .48, 1.0, .32), .014)(INK), [box(.1, .09, .02), '#c3261d', s * .42, .72, 1.24], tube(V(s * .2, 1.13, -.74), V(s * .42, 1.2, -.72), .014)(INK), tube(V(s * .46, 1.4, -1.08), V(s * .6, 1.45, -1.06), .008)(INK), [ball(.06, 8, 6), INK, s * .63, 1.42, -1.06, [.8, 1.1, .3]]]),
    ...seat(.12, -1), ...seat(.94, 1), [box(.96, .4, .04), T, 0, .6, 1.23], [box(.36, .1, .012), '#1f8a5b', 0, .58, 1.255],
    [box(.42, .1, .3), INK, 0, .78, -.42], [box(.3, .32, .2), '#2c2e31', 0, .57, -.4], tube(V(0, .95, -.98), V(0, 1.13, -.74), .022)(INK), tube(V(-.22, 1.13, -.74), V(.22, 1.13, -.74), .016)(INK),
    // bars across the back and between the seats
    ...[1.42, 1.6].flatMap(y => [tube(V(-.48, y, 1.18), V(.48, y, 1.18), .012)(INK), tube(V(-.48, y, -.2), V(.48, y, -.2), .012)(INK)]), ...[-.24, 0, .24].map(x => tube(V(x, 1.3, 1.18), V(x, 1.79, 1.18), .01)(INK)),
    // roof: painted, dark underneath, a rolled rain curtain along each side
    [shape([[-1.12, 1.82], [-1.05, 1.86], [-.7, 1.9], [.4, 1.93], [1.28, 1.88], [1.34, 1.82], [.4, 1.85], [-.7, 1.84]], 1.12, .025, 2), T], [box(1.02, .03, 2.1), INK, 0, 1.815, .2], ...two(s => [[rod(.035, 1.4, 8), '#2b2c2e', s * .53, 1.77, .5, one, [PI / 2, 0, 0]], ...[0, .5, 1].map(z => [rod(.038, .03, 8), PALE, s * .53, 1.77, z, one, [PI / 2, 0, 0]])])]);
  return { scooter, rick, pane: join(pane), wheel, steel };
}
export function streetLife(city, { join, box, rod, ball, lathe, tube, scatter, Mesher, scene, far, walls, lite }) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), one = [1, 1, 1], AX = [0, 0, PI / 2];
  const gloss = tinted(.32, .1), cloth = tinted(.85, 0), kit = { join, box, rod, ball, tube }, { scooter, rick, wheel, steel } = rides(kit, true);
  const fruit = ['#e08a1e', '#c22f25', '#7fa23a', '#e3c23c', '#7a3b63'], heaps = [];
  for (let k = 0; k < 5; k++) for (let i = 0; i < 26; i++) { const t = Math.sqrt(rnd()), a = rnd() * 2 * PI, r = t * .24; heaps.push([new THREE.IcosahedronGeometry(.052, 1), fruit[k], -.4 + (k % 2) * .8 * .55 + (k === 4 ? .2 : 0), 1 + (1 - t) * .17 + .03, -.72 + Math.floor(k / 2) * .68 + (k === 4 ? .05 : 0), one]); const h = heaps.at(-1); h[2] += Math.cos(a) * r; h[4] += Math.sin(a) * r; }
  const cart = join([...[[-.58, -.62], [.58, -.62], [-.58, .62], [.58, .62]].flatMap(([x, z]) => wheel(x, .32, z, .32, .05, true)), [box(1.06, .06, 2), '#7d5a38', 0, .9, 0], ...[-1, 1].flatMap(s => [[box(.05, .16, 2.04), '#2f6f8f', s * .54, .96, 0], [box(1.06, .16, .05), '#2f6f8f', 0, .96, s * 1.01], [box(.06, .5, .06), '#5a3f27', s * .45, .62, -.62], [box(.06, .5, .06), '#5a3f27', s * .45, .62, .62], tube(V(s * .4, .92, 1), V(s * .4, 1.02, 1.42), .022)('#5a3f27')]), tube(V(-.58, .32, -.62), V(.58, .32, -.62), .02)(steel), tube(V(-.58, .32, .62), V(.58, .32, .62), .02)(steel),
    [box(.98, .02, 1.94), '#5d7f4c', 0, .94, 0], ...heaps, tube(V(0, .9, .1), V(0, 2.35, .1), .02)(steel), [lathe([[1.15, 0], [1.1, .08], [.6, .3], [0, .42]], 8), T, 0, 2, .1], [box(.24, .2, .2), '#8d9396', .34, 1.06, .72]]);

  // every parked kind (people and cows are in people.js): model, material, colours, how far it is drawn, and its footprint for bumping into
  const kinds = { scooter: [scooter, gloss, ['#b3202a', '#23344f', '#d9d9d6', '#2b2b2d', '#8a8f94', '#1f6f7a'], 120, .9, .35], rickshaw: [rick, gloss, ['#c4262c', '#1f7a4a', '#1f5fae', '#d9a51e'], 260, 1.3, .55], cart: [cart, cloth, ['#c8402f', '#2f6fae', '#e0b030', '#3f8a5a'], 220, 1.05, .6] };
  for (const [k, [geo, mat, hues, reach, l, w]] of Object.entries(kinds)) {
    const items = city.life[k].map(([x, y, a]) => { const X = x / 10, Y = y / 10, t = a * PI / 180, f = [-Math.sin(t), Math.cos(t)], s = [f[1], -f[0]], c = [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([p, q]) => [X + f[0] * p * l + s[0] * q * w, Y + f[1] * p * l + s[1] * q * w]); c.forEach((p, i) => walls.add(...p, ...c[(i + 1) % 4])); return [X, Y, 0, t, 1, pick(hues)]; });
    scatter(geo, items, 70, lite ? reach * .6 : reach, mat); scatter(footprint(w * 3.4, l * 2.5), items.map(i => i.slice(0, 5)), 70, lite ? 50 : 100, contact());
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
