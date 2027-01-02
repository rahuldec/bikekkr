// Brahma Sarovar: the Krishna-Arjuna rath, the Sarveshwar temple, the arcade and the ghats, modelled by eye from the photos listed in credits.txt.
import * as THREE from 'three';
import { sculpt, tinted } from './street.js';
import { stay } from './folk.js';
import { AARTI, deck, onCauseway, onPier } from './plots.js';
import { shine, shineOn } from './night.js';
import { clock, dark } from './look.js';
import { railing, lamp, banners } from './causeway.js';
import { Upper, ROOF, RAMP, LANDING, IN, OUT, TAPER } from './upper.js';

const PI = Math.PI, B = '#97806c', D = '#655345', G = '#b79c82';     // bronze: body, shade, polished edges
const CREAM = '#e8cba6', PINK = '#d9aa90', MAROON = '#c48877', WHITE = '#f3efe6', OXIDE = '#8e3a30';
const path = (hex, ...p) => p.slice(1).map((b, i) => [hex, ...p[i], ...b]);
const both = list => list.flatMap(([c, x, y, z, r, a, b, d, e]) => [[c, x, y, z, r, a, b, d, e], [c, -x, y, z, r, -a, b, d, e]]);
const range = n => [...Array(n).keys()];

const horse = (cell, turn) => sculpt([                          // about 1.6 at the withers, one foreleg lifted; turn swings the head to a side
  ...path(B, [0, 1.24, -.5, .33], [0, 1.2, 0, .325], [0, 1.24, .5, .335], [0, 1.2, .74, .3]), [B, 0, 1.12, -.62, .27, 0, 1.36, -.5, .28],
  ...path(B, [0, 1.42, -.58, .27], [turn * .3, 1.78, -.82, .2], [turn * .8, 2.07, -.98, .145]), ...path(D, [0, 1.62, -.34, .1], [turn * .3, 1.98, -.62, .09], [turn * .75, 2.23, -.85, .07]),
  ...path(B, [turn * .85, 2.12, -1.04, .15], [turn * 1.25, 1.9, -1.2, .115], [turn * 1.55, 1.68, -1.32, .082], [turn * 1.6, 1.62, -1.33, .078]), [B, turn, 1.95, -1.06, .13, turn * 1.2, 1.86, -1.14, .1],
  ...[-1, 1].map(s => [B, turn * .8 + s * .075, 2.2, -.96, .045, turn * .8 + s * .1, 2.4, -.98, .012]),
  ...path(D, [0, 1.38, .98, .09], [0, 1.25, 1.18, .12], [0, .85, 1.26, .11], [0, .5, 1.2, .05]),
  ...path(B, [.2, 1.12, -.56, .17], [.2, .72, -.6, .095], [.2, .62, -.61, .085], [.2, .2, -.56, .055]), [D, .2, .13, -.58, .075, .2, .05, -.62, .1],
  ...path(B, [-.2, 1.1, -.6, .17], [-.2, .86, -.92, .1], [-.2, .8, -1.0, .085], [-.2, .42, -.88, .055]), [D, -.2, .37, -.86, .07, -.2, .29, -.84, .09],
  ...path(B, [.2, 1.12, .62, .25], [.2, .78, .82, .125], [.2, .62, .97, .08], [.2, .2, .88, .055]), [D, .2, .13, .86, .075, .2, .05, .81, .1],
  ...path(B, [-.2, 1.12, .58, .25], [-.2, .76, .52, .13], [-.2, .6, .66, .08], [-.2, .2, .5, .055]), [D, -.2, .13, .48, .075, -.2, .05, .43, .1],
], cell, .085);
const crown = y => [[G, 0, y + .06, .01, .115, 0, y + .16, .02, .085], [G, 0, y + .17, .02, .06, 0, y + .27, .03, .02]];
const face = y => [[B, 0, y - .17, .01, .05, 0, y - .1, 0, .055], [B, 0, y, 0, .1, 0, y - .06, -.02, .08], [B, 0, y - .02, -.1, .016, 0, y - .04, -.115, .02], [D, 0, y - .02, .08, .08, 0, y - .16, .1, .06], [G, -.09, y + .055, -.03, .022, .09, y + .055, -.03, .022], ...[-1, 1].flatMap(s => [['#7d6857', s * .036, y - .004, -.084, .014, s * .044, y - .004, -.082, .012], [G, s * .1, y - .05, .01, .024, s * .1, y - .08, .01, .018]]), ['#7d6857', -.02, y - .07, -.09, .009, .02, y - .07, -.09, .009]];
const arjuna = cell => sculpt([[G, -.1, 1.4, -.11, .025, .1, 1.4, -.11, .025], [G, -.14, 1.03, -.1, .04, .14, 1.03, -.1, .04], [G, 0, 1.0, -.15, .035, 0, .55, -.2, .05], ...face(1.62), ...crown(1.62), ...path(B, [0, 1.36, .01, .16], [0, 1.16, .01, .145], [0, 1.02, .01, .15]), [D, 0, 1.02, .01, .16, 0, .5, .04, .2], ...path(D, [0, 1.36, .14, .13], [.05, .9, .2, .13], [.1, .25, .24, .1]),
  ...both([[G, .2, 1.42, .01, .085, .22, 1.4, .01, .08], [B, .1, .7, 0, .11, .12, .12, -.02, .065], [D, .12, .05, 0, .05, .13, .04, -.13, .045]]),
  ...path(B, [.24, 1.38, .01, .07], [.36, 1.14, .02, .055], [.3, .98, -.16, .045]), ...path(B, [-.24, 1.38, .01, .07], [-.38, 1.13, -.02, .055], [-.36, 1.12, -.24, .045])], cell, .05);
const krishna = cell => sculpt([[G, -.1, .93, -.1, .025, .1, .93, -.1, .025], [G, -.12, .56, -.1, .035, .12, .56, -.1, .035], ...face(1.12), ...crown(1.12), [G, .04, 1.3, -.05, .02, .07, 1.4, -.05, .035], ...path(B, [0, .86, .01, .15], [0, .62, .01, .135], [0, .5, .02, .17]),
  ...path(D, [.12, .48, 0, .12], [.34, .46, -.24, .095], [.05, .38, -.4, .075]), ...path(D, [-.12, .48, 0, .12], [-.32, .5, -.26, .095], [-.3, .12, -.36, .06]),
  ...path(B, [.2, .92, 0, .068], [.36, .74, -.08, .052], [.3, .98, -.24, .042]), ...path(B, [-.2, .92, 0, .068], [-.34, .7, 0, .052], [-.24, .6, -.22, .042])], cell, .05);
const lion = cell => sculpt([[B, 0, .62, -.1, .23, 0, .5, .5, .24], [D, 0, .82, -.3, .3, 0, .62, -.2, .28], [B, 0, .9, -.5, .17, 0, .84, -.66, .11], [D, 0, 1.02, -.36, .2, 0, .72, -.46, .2], ...path(B, [0, .5, .72, .05], [0, .35, 1.0, .04], [.1, .6, 1.12, .05]),
  ...both([[B, .15, .55, -.28, .11, .16, .1, -.42, .075], [B, .16, .07, -.42, .07, .16, .06, -.55, .06], [B, .18, .4, .5, .16, .2, .1, .3, .08], [B, .09, 1.04, -.46, .05, .11, 1.1, -.45, .03]])], cell, .07);

const facets = quads => {                                       // flat four-cornered panels, corners counter-clockwise from the front
  const p = [], n = []; for (const [a, b, c, d] of quads) { const v = [a, b, c, a, c, d].map(q => new THREE.Vector3(...q)), k = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize(); for (const q of v) { p.push(q.x, q.y, q.z); n.push(k.x, k.y, k.z); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return g;
};
export const panel = (w, top, hole, depth) => {                        // a flat wall panel with an arch cut out of its lower edge
  const s = new THREE.Shape([[-w / 2, hole[0][1]], ...hole, [w / 2, hole[0][1]], [w / 2, top], [-w / 2, top]].map(a => new THREE.Vector2(...a)));
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2);
};
export const written = (w, h, back, draw) => {                         // lettering on a board
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const g = c.getContext('2d'); g.fillStyle = back; g.fillRect(0, 0, c.width, c.height); g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, c.width, c.height);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: .5 }));
};

export function rath({ join, box, rod, ball, lathe, tube, scatter, scene, photo, iron, walls, lite }, [X, Y], turn) {
  const P = (x, y, z) => new THREE.Vector3(x, y, z), root = new THREE.Group(); root.position.set(X, 0, -Y); root.rotation.y = turn; scene.add(root);
  const bronze = photo('plaster', .9, { strength: .5, bump: 1.6, roughness: .46, metalness: .72, side: THREE.DoubleSide });
  const put = (geo, x = 0, y = 0, z = 0, s = 1, ry = 0, mat = bronze) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.setScalar(s); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; root.add(m); return m; };
  const TOP = 2.6, W = 9.8, L = 22.8, rnd = (i => () => (i = i * 16807 % 2147483647) / 2147483647)(41);

  // the plinth: courses of buff stone under a dark slab
  const base = [[box(W - .1, 2.2, L - .1), '#a08a68', 0, 1.1], [box(W + .3, .22, L + .3), '#e2cda4', 0, .11], [box(W + .24, .14, L + .24), '#e8d5ae', 0, 2.27], [box(W + .5, .22, L + .5), '#5d5a55', 0, 2.47]];
  for (const [len, off, ry] of [[W, L / 2, 0], [W, -L / 2, 0], [L, W / 2, PI / 2], [L, -W / 2, PI / 2]]) for (let c = 0; c < 4; c++) for (let a = -len / 2 + (c % 2 ? .01 : -.6), w; a < len / 2 - .05; a += w) {
    w = 1 + rnd() * .5; const from = Math.max(a, -len / 2), to = Math.min(a + w, len / 2); if (to - from < .06) continue;
    const m = (from + to) / 2, col = new THREE.Color('#dcc294').multiplyScalar(.86 + rnd() * .26); base.push([box(to - from - .018, .475, .1), col, ry ? off : m, .47 + c * .49, ry ? m : off, [1, 1, 1], [0, ry, 0]]);
  }
  put(join(base), 0, 0, 0, 1, 0, photo('plaster', 1.6, { strength: .8 }));
  for (const s of [-1, 1]) {
    const slab = put(join([[facets([[[-1.25, 0, .9], [1.25, 0, .9], [1.1, 2.5, .25], [-1.1, 2.5, .25]], [[1.25, 0, .9], [1.25, 0, 0], [1.1, 2.5, 0], [1.1, 2.5, .25]], [[-1.25, 0, 0], [-1.25, 0, .9], [-1.1, 2.5, .25], [-1.1, 2.5, 0]], [[-1.1, 2.5, .25], [1.1, 2.5, .25], [1.1, 2.5, 0], [-1.1, 2.5, 0]]]), '#dfc79c']]), s * (W / 2 + .05), 0, 1, 1, s * PI / 2, photo('plaster', 1.6));
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.55), new THREE.MeshStandardMaterial({ color: '#8d3a34', roughness: .6 })); plate.position.set(0, 1.5, .535); plate.rotation.x = -.254; slab.add(plate);
    const verse = written(3.6, .72, '#17171a', (g, w, h) => { g.fillStyle = '#e8c85a'; g.font = '700 74px Mukta, sans-serif'; g.fillText('॥ कर्मण्येवाधिकारस्ते', w / 2, h * .32); g.fillText('मा फलेषु कदाचन ॥', w / 2, h * .74); }); verse.position.set(s * (W / 2 + .11), 1.5, 1 + s * 3.6); verse.rotation.y = s * PI / 2; root.add(verse);
  }

  // four horses, heads fanned outwards
  const cell = lite ? .06 : .04, SC = 2.35, team = [[-3.35, -6.1, .1], [-1.15, -6.75, .03], [1.15, -6.75, -.03], [3.35, -6.1, -.1]], horses = [horse(cell, -.05), horse(cell, .05)];
  const tack = [];
  const ring = (r, t, x, y, z, s, rot) => [new THREE.TorusGeometry(r, t, 5, 26), G, x, y, z, s, rot];
  tack.push([new THREE.CylinderGeometry(.366, .366, .8, 22, 1, true, -PI * .62, PI * 1.24), '#84705f', 0, 1.215, .22, [1, 1, 1], [PI / 2, PI, 0]]);
  for (const z of [-.18, .62]) tack.push([new THREE.TorusGeometry(.37, .016, 5, 22, PI * 1.24), G, 0, 1.215, z, [1, 1, 1], [0, 0, -PI * .12]]);
  tack.push(ring(.375, .026, 0, 1.36, -.56, [1, 1.1, 1.3], [-.95, 0, 0]), ring(.385, .014, 0, 1.31, -.53, [1, 1.1, 1.3], [-.95, 0, 0]));
  for (const i of range(22)) { const a = i / 22 * 2 * PI, q = P(Math.cos(a) * .39, Math.sin(a) * .425, 0).applyEuler(new THREE.Euler(-.95, 0, 0)); tack.push([rod(.014, .07, 4, .004), D, q.x, 1.29 + q.y, -.52 + q.z]); }
  for (const i of range(15)) { const t = i / 14, y = 1.5 + t * .78, z = -.3 - t * .56 + Math.sin(t * PI) * .05; for (const s of [-1, 1]) tack.push([ball(.075, 7, 5), i % 2 ? D : B, s * (.05 + .035 * Math.sin(t * PI)), y - .05, z + .05, [.55, 1.75, .95], [.75 - t * .5, 0, s * .4]]); }      // the mane, in locks
  tack.push([new THREE.CylinderGeometry(.352, .362, .86, 26, 1, true, -PI * .62, PI * 1.24), '#857060', 0, 1.225, .24, [1, 1, 1], [PI / 2, PI, 0]]);                                                                // the blanket and its studded edge
  for (const z of [-.2, .68]) for (const i of range(17)) { const a = (i / 16 - .5) * PI * 1.2; tack.push([ball(.02, 6, 4), G, Math.sin(a) * .372, 1.225 + Math.cos(a) * .372, z]); }
  for (const s of [-1, 1]) tack.push([box(.02, .05, .86), G, s * .345, 1.09, .24, [1, 1, 1], [0, 0, s * .35]]);
  const gear = s => join([...tack, [ball(.07, 7, 5), D, s * .95, 2.23, -1.08, [.7, 1.5, .6], [.7, 0, 0]], [ball(.035, 8, 6), G, s * 1.03, 2.05, -1.2, [1, 1, .5]], ...[-1, 1].map(k => [ball(.034, 8, 6), G, s * 1.0 + k * .135, 2.12, -1.03, [.5, 1, 1]]), ring(.13, .014, s * 1.32, 1.86, -1.225, [1, 1, 1], [.62, 0, 0]), ring(.1, .014, s * 1.52, 1.71, -1.31, [1, 1, 1], [.55, 0, 0]), ring(.185, .013, s * .5, 1.9, -.9, [1, 1.05, 1], [1.05, 0, 0]),
    ...[-1, 1].flatMap(k => [tube(P(s * 1.3 + k * .125, 1.95, -1.17), P(s * 1.5 + k * .1, 1.72, -1.31), .011)(G), tube(P(s * .95 + k * .13, 2.14, -1.0), P(s * 1.3 + k * .125, 1.95, -1.17), .011)(G), [ball(.024, 8, 6), '#2a211b', s * 1.02 + k * .118, 2.05, -1.11], [ball(.014, 6, 5), '#2a211b', s * 1.6 + k * .05, 1.64, -1.4]])]);
  const gears = [gear(-.05), gear(.05)];
  team.forEach(([x, z, ry], i) => { const k = i < 2 ? 0 : 1; put(horses[k], x, TOP, z, SC, ry); put(gears[k], x, TOP, z, SC, ry); });

  // the chariot
  const parts = [], DECK = TOP + 1.95, add = (...a) => parts.push(...a);
  add([box(3.3, .28, 6.4), B, 0, DECK, 5.6], [box(3.5, .1, 6.6), G, 0, DECK + .18, 5.6], [box(3.42, .1, 6.5), G, 0, DECK - .18, 5.6], [box(2.2, .5, 5.4), D, 0, DECK - .4, 5.6]);
  for (const s of [-1, 1]) {
    for (const i of range(16)) add([new THREE.TorusGeometry(.12, .028, 5, 10), G, s * 1.68, DECK, 2.7 + i * .39, [1, 1, 1], [0, PI / 2, 0]]);
    add([facets([[[0, 0, 0], [0, 0, 2.6], [0, .55, 2.6], [0, 1.05, 0]].map(([, y, z]) => [s * 1.55, DECK + .2 + y, 2.45 + z])]), B]);                        // side panel, higher towards the front
    add([facets([[[0, 0, 0], [0, 0, 2.6], [0, .55, 2.6], [0, 1.05, 0]].map(([, y, z]) => [s * 1.42, DECK + .2 + y, 2.45 + z])]), D], tube(P(s * 1.5, DECK + 1.27, 2.4), P(s * 1.5, DECK + .77, 5.05), .09)(G));
    for (const i of range(3)) add([new THREE.TorusGeometry(.27 - i * .04, .045, 5, 14), G, s * 1.57, DECK + .62 - i * .06, 2.95 + i * .68, [1, 1, 1], [0, PI / 2, 0]], [ball(.09, 8, 6), G, s * 1.58, DECK + .62 - i * .06, 2.95 + i * .68]);
    add([rod(.62, 1, 18), B, s * 1.05, DECK + .65, 5.55], [rod(.68, .1, 18), G, s * 1.05, DECK + 1.18, 5.55], [rod(.66, .08, 18), G, s * 1.05, DECK + .28, 5.55]);
    // wheel with eight leaf-shaped spokes
    const wx = s * 2.15, wy = TOP + 1.45, wz = 7.1; add([new THREE.TorusGeometry(1.3, .15, 8, 40), B, wx, wy, wz, [1, 1, 1.5], [0, PI / 2, 0]], [new THREE.TorusGeometry(1.17, .035, 5, 36), G, wx + s * .2, wy, wz, [1, 1, 1], [0, PI / 2, 0]], [rod(.3, .5, 16), B, wx, wy, wz, [1, 1, 1], [0, 0, PI / 2]], [ball(.17), G, wx + s * .28, wy, wz]);
    for (const i of range(8)) { const a = i * PI / 4; add([new THREE.OctahedronGeometry(.5), G, wx, wy + Math.cos(a) * .72, wz + Math.sin(a) * .72, [.16, .98, .32], [a, 0, 0]]); }
    add(tube(P(s * 1.5, DECK - .1, 3), P(s * 4.35, TOP + 2.75, -5.6), .075)(B));                                                                            // the shaft outside the team
    for (const i of range(3)) add([new THREE.TorusGeometry(.3 - i * .06, .085, 6, 16, PI * 1.6), B, s * 1.5, DECK - .05 - i * .1, 9 + i * .42, [1, 1, 1], [i * .5, PI / 2, 0]]);
    put(lion(cell * 1.2), s * 1.35, DECK + .2, 6.9, 1.35, s * -.12);
  }
  add([rod(.09, 9.6), D, 0, TOP + 1.9, -1.6, [1, 1, 1], [PI / 2, 0, 0]], [box(8, .16, .2), B, 0, TOP + 2.05, -3.2], [box(6.4, .14, .18), B, 0, TOP + 1.9, .3], [box(4.4, .16, .2), D, 0, TOP + 1.45, 7.1]);
  add([new THREE.CylinderGeometry(1.5, 1.35, 1.05, 24, 1, true, PI / 2, PI), B, 0, DECK + .72, 2.45, [1, 1, .55]], [new THREE.TorusGeometry(1.5, .09, 6, 24, PI), G, 0, DECK + 1.27, 2.45, [1, .55, 1], [-PI / 2, 0, 0]], [new THREE.TorusGeometry(1.42, .05, 6, 24, PI), G, 0, DECK + .3, 2.45, [1, .55, 1], [-PI / 2, 0, 0]]);
  add([box(1.9, .5, 1.1), B, 0, DECK + .42, 3.6], [box(2.05, .1, 1.25), G, 0, DECK + .7, 3.6]);                                                             // the driver's seat
  add([box(1.5, 2.3, .8), B, 0, DECK + 1.3, 8.35], [box(1.2, 1.5, .06), D, 0, DECK + 1.3, 7.93], [box(1.7, .16, 1), G, 0, DECK + 2.48, 8.35], [box(1.9, .14, 1.15), B, 0, DECK + 2.62, 8.35], [box(1.7, .2, 1), G, 0, DECK + .28, 8.35]);
  // the curved post, the umbrella with its tassels, and the flag
  const curve = new THREE.CatmullRomCurve3([P(0, DECK + 2.6, 8.35), P(0, DECK + 3.4, 8.75), P(0, DECK + 4.5, 8.6), P(0, DECK + 5.35, 7.6), P(0, DECK + 5.5, 6.5), P(0, DECK + 5.45, 5.9)]), pts = curve.getPoints(18);
  pts.slice(1).forEach((q, i) => add(tube(pts[i], q.clone().addScaledVector(q.clone().sub(pts[i]), .15), .42 - i * .016)(i % 3 ? B : G)));
  const UY = DECK + 5.05, UZ = 5.8;
  add([lathe([[0, .52], [.35, .5], [.9, .38], [1.45, .12], [1.75, -.14], [1.78, -.24], [1.7, -.22], [1.4, .02], [.85, .26], [0, .38]], 36), B, 0, UY, UZ], [new THREE.TorusGeometry(1.77, .045, 6, 40), G, 0, UY - .2, UZ, [1, 1, 1], [PI / 2, 0, 0]], [rod(.3, .16, 16), G, 0, UY + .56, UZ], [rod(.2, .16, 14), B, 0, UY + .7, UZ]);
  for (const i of range(44)) { const a = i / 44 * 2 * PI; add([rod(.012, .26, 5, .035), G, Math.sin(a) * 1.75, UY - .36, UZ + Math.cos(a) * 1.75]); }
  for (const i of range(16)) { const a = i / 16 * 2 * PI, at = (r, y) => P(Math.sin(a) * r, UY + y, UZ + Math.cos(a) * r); add(tube(at(.35, .51), at(.95, .38), .018)(G), tube(at(.95, .38), at(1.72, -.1), .018)(G)); }
  add([rod(.05, 1.9, 8, .03), G, 0, UY + 1.6, UZ + .1]);
  const cloth = new THREE.PlaneGeometry(2.2, 1.15, 16, 6), cp = cloth.attributes.position; for (let i = 0; i < cp.count; i++) { const u = cp.getX(i) / 2.2 + .5, v = cp.getY(i); cp.setXYZ(i, Math.sin(u * 7 + v) * .17 * u, v * (1 - u * .45) - u * .5 + Math.sin(u * 5) * .08, u * 2.2 * (1 - .22 * Math.cos(v * 2.7) * u)); } cloth.computeVertexNormals(); add([cloth, B, 0, UY + 1.95, UZ + .12]);
  for (const s of [-1, 1]) for (const [x, z] of team.filter(t => Math.sign(t[0]) === s)) add(tube(P(x + s * -.05, TOP + 1.7 * SC, z - 1.3 * SC), P(x * .55, TOP + 1.55 * SC, z + .6 * SC), .028)(D), tube(P(x * .55, TOP + 1.55 * SC, z + .6 * SC), P(s * .35, DECK + 1.85, 3.4), .028)(D));
  add([new THREE.TorusGeometry(1.15, .035, 5, 22, PI * .86), G, -1.15, DECK + 1.7, 5.25, [.42, 1, 1], [0, .5, PI * 1.57]]);                                        // Arjuna's bow

  // clouds of dust as carved scrolls
  const scroll = (x, z, r, face, sink = .8) => {                           // a carved curl: smooth ridges on both sides of a rounded core
    const y = TOP + r * sink, w = .3 + r * .42; add([rod(r * .97, w, 28), B, x, y, z, [1, 1, 1], [0, 0, PI / 2]]);
    const line = new THREE.CatmullRomCurve3(range(34).map(i => { const t = i / 33, a = face * (t * PI * 4.2 + 2.6), q = r * (1 - t * .9); return P(0, Math.sin(a) * q, Math.cos(a) * q); }));
    for (const s of [-1, 1]) add([new THREE.TubeGeometry(line, 60, r * .085, 6), G, x + s * w / 2, y, z], [ball(r * .16, 10, 8), G, x + s * w / 2, y, z]);
  };
  for (const s of [-1, 1]) for (const [x, z, r, f] of [[4, -9.7, .95, 1], [2.3, -10.2, .6, -1], [4.15, -4.9, .45, 1], [4, -1.6, .7, -1], [2.9, .7, .85, 1], [2.3, 3.1, .6, -1], [2.6, 4.7, .5, 1], [2.6, 9.7, .5, -1]]) scroll(s * x, z, r, f);
  scroll(0, -10.1, .75, 1);
  for (const s of [-1, 1]) for (const [x, z, r, f] of [[4.35, -10.6, .5, -1], [3.6, -8.6, .8, -1], [4.4, -8.1, .55, 1], [4.3, -6.4, .5, -1], [3.7, -3.6, .75, 1], [4.4, -2.8, .4, -1], [3.5, -.4, .7, 1], [3.9, .6, .45, -1], [3.2, 2, .75, -1], [3.6, 3, .4, 1], [3, 3.9, .55, 1], [1.4, -9.4, .7, 1], [1.2, -4.2, .6, -1], [1.7, 8.8, .6, 1]]) scroll(s * x, z, r, f, .3);      // bunched low between them
  put(join(parts));
  put(arjuna(cell * .5), 0, DECK + .2, 5.9, 2.15); put(krishna(cell * .5), 0, DECK + .02, 3.65, 2.05, PI * .8); put(krishna(.04), 0, UY + .14, UZ - 1.05, .48, 0);   // the small figure on the umbrella is Hanuman

  // black railing with arrow heads
  const c = Math.cos(turn), s = Math.sin(turn), out = (a, b) => [X + a * c - b * s, Y + a * s + b * c], FX = 8.4, FY = 15, posts = [], corners = [[-FX, -FY], [FX, -FY], [FX, FY], [-FX, FY]].map(p => out(...p));
  corners.forEach(([ax, ay], i) => { const [bx, by] = corners[(i + 1) % 4], l = Math.hypot(bx - ax, by - ay), n = Math.round(l / 1.6); walls.add(ax, ay, bx, by); for (let k = 0; k < n; k++) posts.push([ax + (bx - ax) * (k + .5) / n, ay + (by - ay) * (k + .5) / n, 0, Math.atan2(by - ay, bx - ax), 1]); });
  const I = '#4b3128'; scatter(join([[box(1.64, .05, .035), I, 0, .3], [box(1.64, .05, .035), I, 0, .95], [box(.08, 1.3, .08), I, -.8, .65], [ball(.08, 8, 6), '#5a3c30', -.8, 1.36], ...[-.6, -.4, -.2, 0, .2, .4, .6].flatMap(x => [[box(.026, 1.15, .026), I, x, .6], [box(.016, .1, .02), I, x - .032, 1.185, 0, [1, 1, 1], [0, 0, -.8]], [box(.016, .1, .02), I, x + .032, 1.185, 0, [1, 1, 1], [0, 0, .8]]])]), posts, 60, 160, iron);
  const AP = 7; return { corners: [[-FX - AP, -FY - AP], [FX + AP, -FY - AP], [FX + AP, FY + AP], [-FX - AP, FY + AP]].map(p => out(...p)), inside: (x, y) => { const dx = x - X, dy = y - Y; return Math.abs(dx * c + dy * s) < FX + AP && Math.abs(-dx * s + dy * c) < FY + AP; } };      // the paved floor reaches past the railing
}

// A copper relief: a height picture of pilgrims, water, hills and a tree, coloured by height and lit as if raised
function copper(k) {
  const W = 512, H = 320, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); let seed = 91 + k * 37; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const oval = (x, y, a, b, v) => { g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); }, stroke = (v, w, ...p) => { g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
  const figure = (x, y, s, v) => { oval(x, y - s * .86, s * .09, s * .11, v); oval(x, y - s * .97, s * .07, s * .06, v - 20); stroke(v, s * .2, [x, y - s * .68], [x, y - s * .42]); stroke(v - 25, s * .24, [x, y - s * .38], [x, y - s * .08]); stroke(v + 15, s * .07, [x - s * .13, y - s * .68], [x - s * .2, y - s * .5], [x, y - s * .56]); stroke(v + 15, s * .07, [x + s * .13, y - s * .68], [x + s * .2, y - s * .5], [x, y - s * .56]); };
  g.fillStyle = '#5a5a5a'; g.fillRect(0, 0, W, H); for (let i = 0; i < 26; i++) { const y = 170 + i * 5.6 + rnd() * 3, p = []; for (let x = 0; x <= W; x += 16) p.push([x, y + Math.sin(x * .03 + i * 1.7 + k) * 5]); stroke(i % 2 ? 112 : 74, 3, ...p); }
  for (let i = 0; i < 9; i++) oval(rnd() * W, 312, 40 + rnd() * 40, 14 + rnd() * 18, 105 + rnd() * 30); const tx = [70, 440, 250, 400][k]; stroke(125, 13, [tx, 190], [tx + 6, 70]); for (let i = 0; i < 26; i++) oval(tx + (rnd() - .5) * 130, 58 + (rnd() - .5) * 74, 17, 10, 95 + rnd() * 70);
  const lead = [360, 150, 120, 200][k]; figure(lead, 292, 190, 175); if (k === 0) { oval(lead, 98, 62, 24, 165); oval(lead, 106, 52, 16, 110); stroke(170, 5, [lead + 40, 110], [lead + 40, 230]); } for (let i = 0; i < 5; i++) figure(k % 2 ? 300 + i * 40 : 30 + i * 44 + (k === 2) * 190, 200 + (i % 2) * 14, 92, 150);
  g.strokeStyle = '#d0d0d0'; g.lineWidth = 12; g.strokeRect(6, 6, W - 12, H - 12); g.filter = 'blur(1.5px)'; g.drawImage(c, 0, 0); g.filter = 'none';
  const high = document.createElement('canvas'); high.width = W; high.height = H; high.getContext('2d').drawImage(c, 0, 0); const d = g.getImageData(0, 0, W, H), lo = [82, 38, 20], hi = [222, 134, 78]; for (let i = 0; i < d.data.length; i += 4) { const v = Math.min(1, d.data[i] / 200); for (let q = 0; q < 3; q++) d.data[i + q] = lo[q] + (hi[q] - lo[q]) * v; } g.putImageData(d, 0, 0);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return new THREE.MeshStandardMaterial({ map, bumpMap: new THREE.CanvasTexture(high), bumpScale: 5, roughness: .5, metalness: .25 });
}

// One spire: a drum, a flared lip and a straight taper with a maroon band inlaid on each face
function spire(w, drum, h, lathe, ball) {
  const oct = (a, y) => { const c = a * .72; return [[c, y, a], [a, y, c], [a, y, -c], [c, y, -a], [-c, y, -a], [-a, y, -c], [-a, y, c], [-c, y, a]]; };
  const skin = (a, b) => range(8).map(i => [a[i], a[(i + 1) % 8], b[(i + 1) % 8], b[i]]), A = w / 2, at = t => A * (1.05 - .8 * t ** 1.06), up = t => drum + .45 + t * (h - drum - .45);
  const cream = [...skin(oct(A * .92, 0), oct(A * .92, drum)), ...skin(oct(A * .92, drum), oct(A * 1.05, drum + .45))]; for (const i of range(8)) cream.push(...skin(oct(at(i / 8), up(i / 8)), oct(at((i + 1) / 8), up((i + 1) / 8))));
  const crownRing = oct(at(1), h); cream.push([crownRing[7], crownRing[0], crownRing[1], crownRing[6]], [crownRing[6], crownRing[1], crownRing[2], crownRing[5]], [crownRing[5], crownRing[2], crownRing[3], crownRing[4]]);
  const spin = (q, k) => q.map(([x, y, z]) => k === 0 ? [x, y, z] : k === 1 ? [z, y, -x] : k === 2 ? [-x, y, -z] : [-z, y, x]);
  const inlay = (from, to, half, lift) => range(4).flatMap(k => range(4).map(i => { const a = from + (to - from) * i / 4, b = from + (to - from) * (i + 1) / 4, u = half(a) * at(a), v = half(b) * at(b); return spin([[-u, up(a), at(a) + lift], [u, up(a), at(a) + lift], [v, up(b), at(b) + lift], [-v, up(b), at(b) + lift]], k); }));
  const s = w / 9;
  return [[facets(cream), CREAM], [facets(inlay(.01, .84, t => .66 - .12 * t, .05)), MAROON], [facets(inlay(.01, .56, t => .38 - .2 * t, .1)), CREAM], [facets(range(4).map(k => spin([[-A * .3, 0, A * .97], [A * .3, 0, A * .97], [A * .3, drum, A * .97], [-A * .3, drum, A * .97]], k))), MAROON],
    [lathe([[0, 0], [1.15, .02], [1.3, .3], [1.05, .62], [.5, .74]].map(([x, y]) => [x * s, y * s]), 16), MAROON, 0, h], [lathe([[.45, 0], [.7, .3], [.6, .62], [.25, .8], [.4, 1], [.3, 1.25], [.1, 1.45], [.16, 1.62], [0, 2.1]].map(([x, y]) => [x * s, y * s]), 14), '#d9a62e', 0, h + .7 * s]];
}

export function temple({ join, box, rod, ball, lathe, scatter, place, scene, photo, stone }, outline) {   // Sarveshwar Mahadev, on its own arm of land in the water
  const [a, b, c] = outline, mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2, len = Math.hypot(b[0] - a[0], b[1] - a[1]), wide = Math.hypot(c[0] - b[0], c[1] - b[1]), turn = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const c0 = Math.cos(turn), s0 = Math.sin(turn), at = (x, z) => [mx + x * c0 + z * s0, my + x * s0 - z * c0], put = (parts, x, z, h, mat = stone, ry = 0) => place(join(parts), ...at(x, z), h, turn + ry, mat);
  const H = 4.1, BAY = 3.4, cusps = []; for (const i of range(41)) { const t = i / 40, q = PI * (1 - t), lobe = Math.abs(Math.sin(t * PI * 5)); cusps.push([Math.cos(q) * (1.36 - .13 * (1 - lobe)), 2.45 + Math.sin(q) * (1.05 - .15 * (1 - lobe)) ** 1]); }
  const jali = range(9).flatMap(i => [-1, 1].map(k => [box(.035, 1.05, .035), PINK, -1.44 + i * .36, H + 1.02, 0, [1, 1, 1], [0, 0, k * .72]]));
  const bay = join([[rod(.15, 2.4, 10, .13), CREAM, -BAY / 2, 1.25], [box(.42, .22, .42), PINK, -BAY / 2, .11], [box(.4, .16, .4), PINK, -BAY / 2, 2.42], [panel(BAY, H - .25, cusps, .24), CREAM], [box(BAY, .16, 1, true), PINK, 0, H - .18, .18], [box(BAY, .2, .5, true), CREAM, 0, H + .02], ...range(9).map(i => [ball(.055, 6, 4), PINK, -1.5 + i * .375, H - .32, .55]),
    [box(BAY, .09, .16, true), CREAM, 0, H + .52], [box(BAY, .1, .18, true), CREAM, 0, H + 1.46], [box(.2, 1.35, .2), CREAM, -BAY / 2, H + .75], [ball(.13, 8, 6), PINK, -BAY / 2, H + 1.55], ...jali]);
  const bays = []; for (const [n, L, off, ry] of [[0, len, wide / 2, 0], [1, len, -wide / 2, PI], [2, wide, len / 2, PI / 2], [3, wide, -len / 2, -PI / 2]]) { const k = Math.round(L / BAY), w = L / k; for (const i of range(k)) { const u = -L / 2 + w * (i + .5), [x, y] = n < 2 ? at(u, off) : at(off, u); bays.push([x, y, 0, turn + ry, w / BAY]); } }
  scatter(bay, bays, 1000, 420, stone);
  const IN = 3.4; put([[box(len - .4, .22, wide - .4), PINK, 0, H - .06], [box(len - .2, .1, wide - .2), '#cfc6ba', 0, .05], [box(len - IN * 2, H, wide - IN * 2), '#d8ae95', 0, H / 2], [box(len - IN * 2 + .1, .5, wide - IN * 2 + .1), MAROON, 0, .3], ...range(4).map(i => [box(i % 2 ? .12 : 1.5, 2.6, i % 2 ? 1.5 : .12), '#3d2a22', [0, len / 2 - IN, 0, IN - len / 2][i], 1.4, [wide / 2 - IN, 0, IN - wide / 2, 0][i]])], 0, 0, 0);
  put([[box(len * .6, 1, wide * .55), CREAM, 0, .5], [box(len * .6 + .3, .15, wide * .55 + .3), PINK, 0, 1.05]], 0, 0, H);
  for (const [L, W, s] of [[len, wide, 1], [wide, len, 0]]) for (const e of [-1, 1]) for (const i of range(2)) { const u = (i - .5) * L * .6, v = e * (W / 2 + 4.5), [x, y] = s ? at(u, v) : at(v, u); shine(x, y, 1.2, '#ffc67a', 1.26, 21, .9); }      // floodlights on the platform, and more on the roof turned up at the spires
  for (const [i, j] of [[-.42, 0], [.42, 0], [0, .42], [0, -.42]]) shine(...at(len * i, wide * j), H + 3, '#ffcc88', 1.26, 24, 0);
  bays.forEach(([x, y], i) => shine(x, y, H + 1, i % 3 ? '#ff4a26' : '#ffb45a', 0, 1, .8));
  const K = len / 40, raise = (x, z, w, drum, h) => put(spire(w * K, drum * K, h * K, lathe, ball), x, z, H + .1);
  raise(0, 0, 10.5, 4.6, 20.5); raise(-len * .28, wide * .24, 9, 2.6, 16.4); raise(-len * .28, -wide * .24, 9, 2.6, 16.4); raise(len * .3, wide * .02, 7.6, 3.8, 13.6);
  for (const s of [-1, 1]) { raise(len * .22, s * wide * .27, 4.6, 2.8, 10.8); raise(len * .36, s * wide * .24, 3.6, 2.2, 8.6); }
  for (const ry of [0, PI]) { const m = written(5.4, 1.15, '#b8322a', (g, w, h) => { g.fillStyle = '#fff4d0'; g.font = '700 118px Mukta, sans-serif'; g.fillText('श्री सर्वेश्वर महादेव मंदिर', w / 2, h * .54); }), [x, y] = at(0, (ry ? -1 : 1) * (wide / 2 + .3)); m.position.set(x, H + .98, -y); m.rotation.y = turn + ry; scene.add(m); }
}

export function banks({ join, box, rod, ball, lathe, scatter, place, walls, roads, scene, tube, stone, iron, photo, lite }, ponds, outer, island, clear) {
  // the covered walk: two matching rows of pillars, stone for a stretch and then red, white vaults, and a copper relief above every second pillar. Its roof is a second walk.
  const B = 3.6, BACK = 6, MID = 2.2, DEEP = 7.7, S = 2.7, HALL = [-212, 299.2], HOUSE = [36, 260], bays = {}, hall = [[], []], ends = [], cots = [], bins = [], art = [[], [], [], []], floor = [], roof = [], rear = [], lamps = [], ramps = [], runs = []; let n = 0, house = null;
  for (const [ax, ay, bx, by] of outer) {
    const l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l, dy = (by - ay) / l, a = Math.atan2(dy, dx), at = (d, o) => [ax + dx * d + dy * o, ay + dy * d - dx * o]; let run = null;      // o runs away from the water
    for (let d = 2; d < l - 2; d += B) {
      const [x, y] = at(d, 0), r = roads.nearest(x, y, 9), it = [x, y, 0, a, 1], off = (u, o) => at(d + u, o), big = Math.hypot(x - HALL[0], y - HALL[1]) < 48; if (run && run.big !== big) run = null;
      if (r && r.d < r.line[4] / 2 + 3.2 || Math.hypot(x + 20.8, y - 269) < 7.4) { run = null; continue; } if (Math.hypot(x - HOUSE[0], y - HOUSE[1]) < 5.6) { house ??= [HOUSE[0], HOUSE[1], 0, a, 1]; run = null; continue; }
      if (!run) runs.push(run = { ax, ay, dx, dy, a, big, from: d - B / 2, to: d, ramp: null, bays: [] }); run.to = d + B / 2; run.bays.push(d);
      const i = n++, cream = Math.floor(i / 11) % 2 === 0, shut = !cream && i % 11 !== 5; floor.push(it);
      if (big) hall[i % 2].push(it); else { (bays[`${+cream}${+shut}${i % 2}`] ??= []).push(it); roof.push(it); if (i % 2) art[(i >> 1) % 4].push([...off(-B / 2, -1.99), 4.22, a + PI, 1]); }
      for (const [p, q] of [[-1.5, -.6], [3.6, 4.6]]) walls.add(...off(-B / 2, p), ...off(-B / 2, q)); if (shut || big) walls.add(...off(-B / 2, BACK), ...off(B / 2, BACK));
      if (i % 3 === 1) shine(...off(0, 1.5), 2.5, '#ffc680', .75, 8, .3); if (big && i % 3 === 0) shine(...off(0, 1.5), 6, '#ffc680', .8, 8, .4);
      if (shut && !big && i % 3 === 1) { cots.push([...off(.1, 5.2), .05, a, 1]); if (i % 2) stay(i % 4 === 1 ? 'man' : 'woman', 'bench', [[...off(-.2, 4.85), .55, a, 1]]); } if (i % 13 === 5) { bins.push([...off(-B / 2, -2.3), 0, a, 1]); walls.add(...off(-B / 2 - .5, -2.3), ...off(-B / 2 + .5, -2.3)); }
      if (i % 9 === 4 && !big) { const w = (i * 7) % 5; stay(w % 2 ? 'woman' : 'man', w > 2 ? 'bench' : 'idle', [w > 2 ? [...off(0, -.75), ROOF + .44, a + PI, 1] : [...off(.3, .6 + w), ROOF, a + w * 1.3, 1]]); }
    }
  }
  for (const r of runs) {                                      // one ramp up from the bank for every long stretch, where nothing stands in its way
    if (r.big) ends.push(...[r.bays[0], r.bays.at(-1)].map(d => [r.ax + r.dx * d, r.ay + r.dy * d, 0, r.a, 1])); else if (r.to - r.from > 75) r.ramp = r.bays.map(d => d - B / 2 - RAMP).find(s => s > r.from + 3 && s + RAMP + LANDING < r.to - 3 && range(24).every(k => [9, 11.5].every(o => { const d = s - 4 + k * 2; return clear(r.ax + r.dx * d + r.dy * o, r.ay + r.dy * d - r.dx * o); }))) ?? null;
    for (const d of r.bays) if (!r.big && !(r.ramp !== null && d > r.ramp + RAMP && d < r.ramp + RAMP + LANDING)) rear.push([r.ax + r.dx * d, r.ay + r.dy * d, 0, r.a, 1]); if (r.ramp !== null) ramps.push([r.ax + r.dx * r.ramp, r.ay + r.dy * r.ramp, 0, r.a, 1]);
  }
  // the upper walk goes all the way round the tank: through the gallery of the long building, over a square platform at each corner, and
  // short breaks in it are bridged: behind the gate's towers, behind the pavilion's pillars, or right across
  const roofs = runs.filter(r => !r.big), links = roofs.flatMap((r, i) => { const s = roofs[i + 1]; if (!s || s.ax !== r.ax || s.ay !== r.ay) return []; if (s.from - r.to > 16) return runs.some(h => h.big && h.ax === r.ax && h.ay === r.ay && Math.abs(h.from - r.to) < .1 && Math.abs(h.to - s.from) < .1) ? [{ ...r, from: r.to, to: s.from, inner: -.65, hall: true }] : []; const m = (r.to + s.from) / 2, near = ([x, y], by) => Math.hypot(r.ax + r.dx * m - x, r.ay + r.dy * m - y) < by; return [{ ...r, from: r.to, to: s.from, inner: near([-20.8, 269], 8) ? 2.2 : near(HOUSE, 8) ? 3.5 : -.75, ...(near(HOUSE, 8) ? { outer: 8.2, wing: 14.4 } : {}) }]; });
  for (const l of links) if (l.outer) for (let i = rear.length; i--;) { const [x, y] = rear[i], d = (x - l.ax) * l.dx + (y - l.ay) * l.dy; if (Math.hypot(l.ax + l.dx * d - x, l.ay + l.dy * d - y) < .5 && d > l.from - l.wing && d < l.to + l.wing) rear.splice(i, 1); }
  const corners = outer.flatMap(([ax, ay, bx, by]) => { const l = Math.hypot(bx - ax, by - ay), prev = roofs.find(r => r.ax === ax && r.ay === ay && l - r.to < 5), next = roofs.find(r => r.ax === bx && r.ay === by && r.from < 5); return prev && next ? [{ x: bx, y: by, dx: prev.dx, dy: prev.dy, a: prev.a, back: l - prev.to, prev, next }] : []; });
  const upper = new Upper(roofs, walls, links, corners);
  const BRICK = '#963a32', COPPER = '#9a5c38', SAND = '#d2b798', CEIL = '#e6d3c0', TILE = '#c79c82', LINE = '#8b6f5d', BENDS = lite ? 8 : 16, arch = (w, y, h) => range(BENDS + 1).map(i => { const a = PI * (1 - i / BENDS); return [Math.cos(a) * w, y + Math.sin(a) * h]; }), curve = arch(1.45, S, .66), h2 = -B / 2;
  const pillar = (z, cream) => [[box(.7, S, 1.15), cream ? SAND : BRICK, h2, S / 2, z], ...(cream ? [.68, 1.36, 2.04].map(y => [box(.712, .014, 1.162), '#a08a70', h2, y, z]) : []), [box(.8, .07, 1.25), cream ? '#c4a886' : '#7f2f29', h2, S - .02, z]];
  const slope = new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [.42, 0], [0, S]].map(p => new THREE.Vector2(...p))), { depth: .7, bevelEnabled: false }).rotateY(PI / 2).translate(-.35, 0, 0);      // the pillars lean out towards the water
  const vault = (cream, z = MID) => [...pillar(-.98, cream), ...pillar(4.1, cream), [slope, cream ? SAND : BRICK, h2, 0, -1.55], [panel(B, 3.7, curve, DEEP), CEIL, 0, 0, z], [rod(.16, .05, 12), '#e9dfc8', 0, S + .64, 1.3],
    [box(B, .012, .012, true), '#5a4632', 0, S - .06, 1.5], ...[-1.2, 0, 1.2].map(x => [ball(.035, 6, 5), '#2b2a26', x, S - .1, 1.5, [.8, 1.3, .8]])];                                              // festival bulbs on a string
  const front = hex => [panel(B, 3.68, curve.map(([x, y]) => [x * 1.06, y + (y > S + .01 ? .09 : 0)]), .05), hex, 0, 0, -1.68];
  const coping = [[box(B, .1, .2, true), COPPER, 0, 3.72, -1.66], [box(B, .12, .2, true), COPPER, 0, 4.2, -1.62], ...[-.8, .8].map(x => [box(.3, .5, .4), WHITE, x, 3.96, -1.45]), [rod(.31, B, 16).rotateZ(PI / 2), '#eef1f2', 0, 4.44, -1.42], [rod(.314, .025, 16).rotateZ(PI / 2), '#aeb3b3', h2 + .02, 4.44, -1.42]];                    // the fat round rail of the upper walk
  const pennant = ['#b85a78', '#4a3f8f', '#58a05a'].flatMap((c, i) => [[box(.13, .5 + (i === 1) * .14, .02), c, h2 - .14 + i * .14, 3.38 - (i === 1) * .07, -1.72]]);
  const mount = [[box(2.36, 1.5, .24), '#e9e3d8', h2, 4.22, -1.78], ...[-.8, 0, .8].map(x => [rod(.44, .22, 18).rotateX(PI / 2), WHITE, h2 + x, 4.7, -1.76]), [box(.1, 1.75, .3), WHITE, h2 - 1.2, 4.32, -1.78], [box(.1, 1.75, .3), WHITE, h2 + 1.2, 4.32, -1.78], ...[-1, 1].map(s => [ball(.2, 8, 6), COPPER, h2 + s * .2, 3.38, -1.72, [1.5, .7, .3], [0, 0, s * .5]]), [ball(.13, 8, 6), COPPER, h2, 3.15, -1.72, [.8, 1.5, .4]], ...[-.35, 0, .35].map((x, i) => [new THREE.TorusGeometry(i === 1 ? .15 : .11, .045, 5, 12), COPPER, h2 + x, 5.02, -1.9]), ...[-1, 1].map(s => [box(.5, .16, .14), COPPER, h2 + s * .95, 5.02, -1.9, [1, 1, 1], [0, 0, s * .4]])];
  const back = [[box(B, 3.6, .14, true), '#e2d6c6', 0, 1.85, BACK], [box(B, .3, .16, true), BRICK, 0, .2, BACK - .07]], tiles = (y, z0, z1, hex) => [[box(B, .1, z1 - z0, true), hex, 0, y - .05, (z0 + z1) / 2], ...[-1.2, 0, 1.2].map(x => [box(.022, .006, z1 - z0), LINE, x, y, (z0 + z1) / 2]), ...range(Math.floor((z1 - z0) / 1.2)).map(k => [box(B, .006, .022, true), LINE, 0, y, z0 + .6 + k * 1.2])];
  for (const [k, list] of Object.entries(bays)) scatter(join([...vault(+k[0]), front(+k[0] ? '#efe9de' : '#bd5a44'), ...coping, ...(+k[2] ? mount : pennant), ...(+k[1] ? back : [])]), list, 300, lite ? 560 : 900, stone);
  scatter(join(tiles(.05, -1.75, 6.1, TILE)), floor, 200, 420, stone);
  scatter(join([...tiles(ROOF, -1.35, 6.05, '#b98a74'), [box(B, .1, .46, true), '#e9ebea', 0, ROOF + .4, -.95], ...[-.9, .9].map(x => [box(.3, .36, .36), '#dfe2e2', x, ROOF + .18, -.95])]), roof, 200, 500, stone);                             // red stone underfoot and a long white seat
  scatter(join([[box(B, .72, .2, true), WHITE, 0, ROOF + .36, 5.75], [box(B, .1, .5, true), '#e9ebea', 0, ROOF + .4, 5.42], ...[-.9, .9].map(x => [box(.3, .36, .4), '#dfe2e2', x, ROOF + .18, 5.42])]), rear, 200, 500, stone);
  for (const { ax, ay, dx, dy, a, from, to, inner, hall, outer, wing } of links) {
    if (hall) continue;
    const L = to - from, rail = inner - .4, w = 5.95 - rail, z = rail + w / 2, n = Math.round(L / 1.8), post = (x, y, z) => [box(.3, .5, .34), WHITE, x, y, z];
    const parts = [[box(L + .1, .3, w + .2), '#b98a74', 0, ROOF - .16, z], ...[rail - .06, ...(outer ? [] : [5.9])].flatMap(q => [[box(L, .44, .16, true), WHITE, 0, ROOF - .12, q], [box(L, .1, .2, true), COPPER, 0, ROOF - .02, q]]), ...range(n + 1).map(i => [box(.022, .006, w), LINE, -L / 2 + i * L / n, ROOF - .008, z]),
      ...(outer ? [] : [[box(L, .72, .2, true), WHITE, 0, ROOF + .36, 5.75]]), [rod(.2, L, 14).rotateZ(PI / 2), '#eef1f2', 0, ROOF + .62, rail], ...range(n + 1).map(i => post(-L / 2 + i * L / n, ROOF + .24, rail))];
    if (inner > 0) for (const s of [-1, 1]) { const l = rail + 1.42; parts.push([rod(.2, l, 14).rotateX(PI / 2), '#eef1f2', s * (L / 2 + .1), ROOF + .62, rail - l / 2], ...[.2, .5, .8].map(t => post(s * (L / 2 + .1), ROOF + .24, rail - l * t))); }
    if (outer) {                                                // a balcony behind it, its ends cut at a slant
      const h = L / 2 + wing, e = outer + .8, q = h - TAPER, len = Math.hypot(TAPER, outer - 5.1), turn = Math.atan2(outer - 5.1, TAPER), deck = new THREE.ExtrudeGeometry(new THREE.Shape([[-h, -6], [-q, -e], [q, -e], [h, -6]].map(p => new THREE.Vector2(...p))), { depth: .3, bevelEnabled: false }).rotateX(-PI / 2);
      parts.push([deck, '#b98a74', 0, ROOF - .3, 0], ...range(Math.floor(2 * q / 1.8)).map(i => [box(.022, .006, e - 6), LINE, -q + .9 + i * 1.8, ROOF, (6 + e) / 2]), ...[[0, outer + .65, 2 * q + .2, 0], ...[-1, 1].map(s => [s * (h - TAPER / 2), (5.1 + outer) / 2 + .65, len + .2, s * turn])].flatMap(([x, z, l, ry]) => [[box(l, .72, .2), WHITE, x, ROOF + .36, z, [1, 1, 1], [0, ry, 0]], [box(l, .44, .16), WHITE, x, ROOF - .12, z + .16, [1, 1, 1], [0, ry, 0]]]));
      for (const x of range(5).map(i => -q + 1 + i * (2 * q - 2) / 4)) { parts.push([box(.8, 3.5, .8), SAND, x, 1.75, outer], [box(.94, .12, .94), '#c4a886', x, 3.4, outer]); for (const s of [-.4, .4]) { const at = (d, o) => upper.spot({ ax, ay, dx, dy }, (from + to) / 2 + d, o); walls.add(...at(x - .4, outer + s), ...at(x + .4, outer - s)); } }
    }
    const m = (from + to) / 2; place(join(parts), ax + dx * m, ay + dy * m, 0, a, stone);
  }
  for (const c of corners) {                                    // x runs on along the first edge, z away from the water
    const { back: b } = c, slab = (x0, x1, z0, z1) => [[box(x1 - x0, .3, z1 - z0), '#b98a74', (x0 + x1) / 2, ROOF - .15, (z0 + z1) / 2], ...range(Math.round((x1 - x0) / 1.2)).map(i => [box(.022, .006, z1 - z0), LINE, x0 + .6 + i * 1.2, ROOF, (z0 + z1) / 2]), ...range(Math.round((z1 - z0) / 1.2)).map(i => [box(x1 - x0, .006, .022), LINE, (x0 + x1) / 2, ROOF, z0 + .6 + i * 1.2])], L = 5.85 + b, m = (5.85 - b) / 2, feet = [[5.4, 5.4], [5.4, .9], [.9, 5.4]];
    place(join([...slab(-b, 5.95, -c.next.from, 6.05), ...(b > 1.4 ? [...slab(-b, -1.35, -1.35, -c.next.from), [box(b - 1.3, 1, .2), WHITE, -(b + 1.3) / 2, 3.76, -1.6], [rod(.31, b - 1.1, 16).rotateZ(PI / 2), '#eef1f2', -(b + 1.1) / 2, 4.44, -1.42], ...[-b + .6, -1.5].map(x => [box(.3, .5, .4), WHITE, x, 3.96, -1.45]), [box(.7, 3.6, 1.15), SAND, -1.2, 1.8, -.98]] : []),
      [box(L, .72, .2), WHITE, m, ROOF + .36, 5.75], [box(.2, .72, 5.85 + c.next.from), WHITE, 5.75, ROOF + .36, (5.85 - c.next.from) / 2], [box(L, .44, .16), WHITE, m, ROOF - .12, 6], [box(.16, .44, 6), WHITE, 5.95, ROOF - .12, 3], [box(L, .1, .2), COPPER, m, ROOF - .02, 6.02], [box(.2, .1, 6), COPPER, 5.97, ROOF - .02, 3],
      ...feet.flatMap(([x, z]) => [[box(.9, 3.5, .9), SAND, x, 1.75, z], [box(1.02, .12, 1.02), '#c4a886', x, 3.4, z], [box(1, .3, 1), '#c4a886', x, .15, z]])]), c.x, c.y, 0, c.a, stone);
    for (const [x, z] of feet) for (const s of [-.4, .4]) walls.add(...upper.spot({ ax: c.x, ay: c.y, dx: c.dx, dy: c.dy }, x - .4, z + s), ...upper.spot({ ax: c.x, ay: c.y, dx: c.dx, dy: c.dy }, x + .4, z - s));
  }
  const wedge = (up, depth) => new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [RAMP + LANDING, 0], [RAMP + LANDING, ROOF + up], [RAMP, ROOF + up], [0, .02 + up]].map(p => new THREE.Vector2(...p))), { depth, bevelEnabled: false });
  scatter(join([[wedge(0, OUT - IN), '#b98a74', 0, 0, IN], [wedge(.8, .2), WHITE, 0, 0, OUT], [box(.2, ROOF + .8, OUT - 5.9), WHITE, RAMP + LANDING, (ROOF + .8) / 2, (OUT + 5.9) / 2], [box(LANDING, .1, .7), '#b98a74', RAMP + LANDING / 2, ROOF - .05, 6.2], [box(.2, .8, .7), WHITE, RAMP, ROOF + .4, 6.1],
    ...range(13).map(i => [box(2.02, .3, .18), WHITE, 1 + i * 2, ROOF * (1 + i * 2) / RAMP + .62, IN - .05, [1, 1, 1], [0, 0, Math.atan(ROOF / RAMP)]])]), ramps, 300, 900, stone);
  for (const [x, y, , a] of ramps) { const m = written(1.7, .62, '#16603a', (g, w, h) => { g.fillStyle = '#fff'; g.font = '700 170px Mukta, sans-serif'; g.fillText('ऊपर का रास्ता', w / 2, h * .36); g.font = '600 110px Mukta, sans-serif'; g.fillText('Upper walkway', w / 2, h * .76); }), o = OUT + .3; m.position.set(x + Math.sin(a) * o, 1.5, -(y - Math.cos(a) * o)); m.rotation.y = a - PI / 2; scene.add(m); }
  art.forEach((list, k) => scatter(new THREE.PlaneGeometry(2.3, 1.44), list, 300, 420, copper(k)));
  scatter(join([[box(1.9, .07, .85), '#8a5f3a', 0, .42], ...[-.85, .85].flatMap(x => [-.36, .36].map(z => [box(.07, .42, .07), '#7a5232', x, .21, z])), [box(1.5, .08, .8), '#a33a36', .15, .49], [box(.32, .12, .7), '#e2d9c6', -.75, .52]]), cots, 100, 110);
  scatter(join([...[-.24, .24].flatMap((x, i) => [[box(.4, .7, .4), '#27357d', x, .55], [box(.44, .26, .44), i ? '#2a9a45' : '#2f3f8f', x, 1.02], [box(.3, .12, .02), '#101318', x, 1.02, -.23]]), ...[-.49, 0, .49].map(x => [box(.04, 1, .04), '#1d1e20', x, .5]), [box(1, .04, .3), '#1d1e20', 0, .16]]), bins, 100, 120);
  if (house) {                                                  // the open stone pavilion opposite the bridge
    const S = '#d3b48c', M = '#a8604a', parts = [], [hx, hy, , a] = house, at = (x, z) => [hx + x * Math.cos(a) + z * Math.sin(a), hy + x * Math.sin(a) - z * Math.cos(a)], taper = w => new THREE.CylinderGeometry(w * .5, w * .78, 5.2, 4).rotateY(PI / 4);
    for (const x of [-4.4, 0, 4.4]) for (const z of [-2.2, 2.6]) { parts.push([taper(1), S, x, 2.6, z]); const [u, v] = at(x, z); for (const [p, q] of [[-.4, -.4], [.4, .4], [-.4, .4], [.4, -.4]]) walls.add(u + p, v + q, u + p + .05, v + q); }
    const arch = range(13).map(i => { const q = PI * (1 - i / 12); return [Math.cos(q) * 1.75, 5.2 + Math.sin(q) * .6]; });
    for (const x of [-2.2, 2.2]) for (const z of [-2.2, 2.6]) parts.push([panel(4.4, 6.9, arch, .7), S, x, 0, z], ...[-1.3, 1.3].map(k => [box(1.5, .62, .76), M, x + k * .8, 6.35, z]));
    parts.push(...[-4.4, 4.4].flatMap(x => [[box(.7, 1.7, 4.8), S, x, 6.05, .2], [box(.76, .62, 3), M, x, 6.35, .2]]), [box(10.2, .25, 6.4), S, 0, 7, .2], [box(9, .06, 5), '#5d4a3c', 0, 5.25, .2], ...spire(4.6, .5, 4.6, lathe, ball).map(([g, c, x = 0, y = 0, z = 0, ...rest]) => [g, c, x, y + 7.1, z + .2, ...rest]));
    scatter(join(parts), [house], 300, 900, stone);
  }

  // the building: the same walk below and an arched gallery above, its panels red and white in turn, with a small spire at each end
  const high = arch(1.45, 6.2, .75), R = '#94393a', floors = (low, top) => join([...vault(false), front(low), ...[-1.1, 5.5].flatMap(z => [[box(.62, 2.5, .8), R, h2, 4.95, z]]), [panel(B, 7.35, high, DEEP), CEIL, 0, 0, MID], [panel(B, 7.33, high.map(([x, y]) => [x * 1.05, y + (y > 6.21 ? .08 : 0)]), .05), top, 0, 0, -1.68],
    [box(B, .95, .22, true), low, 0, 4.12, -1.6], [box(B, .16, DEEP + .1, true), WHITE, 0, 3.67, MID], ...tiles(ROOF, -1.35, 5.95, '#b98a74'), [box(B, .72, .2, true), WHITE, 0, ROOF + .36, 5.5], [box(B, .14, DEEP + .3, true), WHITE, 0, 7.42, MID], [box(B, .4, .16, true), R, 0, 7.65, -1.6], [box(B, .08, .24, true), WHITE, 0, 7.88, -1.6], [box(.74, 4.6, .1), R, h2, 5.4, -1.7], [box(B, 3.6, .14, true), '#e2d6c6', 0, 1.85, BACK]]);
  hall.forEach((list, i) => scatter(i ? floors(R, '#eef0ec') : floors('#eef0ec', R), list, 400, 900, stone));
  scatter(join([...[-1.25, 5.65].map(z => [box(4.6, 8.6, 1), R, 0, 4.3, z]), [box(4.6, 2, DEEP + .2), R, 0, 7.6, MID], [box(4.6, .5, DEEP + .2), R, 0, 3.44, MID], [box(4.6, .1, 6), '#b98a74', 0, ROOF - .04, MID], ...[-2.31, 2.31].map(x => [box(.1, 1.3, 7), WHITE, x, 7.5, MID]),      // both walks go through
     ...[1.7, 6].flatMap(y => [[box(3, 2.7, .12), WHITE, 0, y, -1.95], [box(1.7, 2.1, .14), '#4a2d27', 0, y - .1, -1.98]]), [box(5, .22, DEEP + .6), WHITE, 0, 8.65, MID], [box(3.4, .7, 3), WHITE, 0, 9.1, .6], ...spire(3.6, 1.1, 5, lathe, ball).map(([g, c, x = 0, y = 0, z = 0, ...rest]) => [g, c, x, y + 9.4, z + .6, ...rest])]), ends, 400, 900, stone);

  // along the water: white rails on the middle island, posts and a chain off the bathing steps, tall lights, pilgrims
  const rails = [], lattice = [], HUES = ['#d5dcdf', '#8a5a44', '#a86a55', '#2f7fd0', '#9c3a35', '#b5605c'], shores = [], masts = [], men = [], women = []; let k = 0, seed = 77; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const near = (x, y) => Math.min(...outer.map(([ax, ay, bx, by]) => Math.abs((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / Math.hypot(bx - ax, by - ay)));
  for (const pond of ponds) pond.forEach(([ax, ay], i) => {
    const [bx, by] = pond[(i + 1) % pond.length], l = Math.hypot(bx - ax, by - ay); if (l < 1.5) return; const dx = (bx - ax) / l, dy = (by - ay) / l, nx = -dy, ny = dx, mx = (ax + bx) / 2, my = (ay + by) / 2, a = Math.atan2(dy, dx), bathing = near(mx, my) < 40 && !island(mx, my);
    if (deck(mx + nx * -.6, my + ny * -.6) > 0) return; if (onCauseway(mx, my)) { const c = Math.round(l / 2.4); for (let q = 0; q < c; q++) { const t = (q + .5) / c; lattice.push([ax + (bx - ax) * t - nx * .25, ay + (by - ay) * t - ny * .25, 0, a, l / c / 2.4, HUES[Math.floor(q / 3 + i) % 6]]); } return; } if (Math.hypot(mx - AARTI[0], my - AARTI[1]) < 3) return; if (!bathing && !island(mx, my)) { shores.push([ax, ay, bx, by, true]); return; } if (!bathing) { const c = Math.max(1, Math.round(l / 2)); for (let q = 0; q < c; q++) { const t = (q + .5) / c; rails.push([ax + (bx - ax) * t - nx * .35, ay + (by - ay) * t - ny * .35, 0, a, l / c / 2]); } return; }
    shores.push([ax, ay, bx, by]);
    for (let d = 6; d < l; d += 1) { if (k++ % 64 === 20) masts.push([ax + dx * d - nx * 5, ay + dy * d - ny * 5, 0, a, 1]); else if (k % 32 === 5) { const p = [ax + dx * d - nx * 1.5, ay + dy * d - ny * 1.5]; lamps.push([...p, 0, a + PI, 1]); walls.add(...p, p[0] + .05, p[1]); } if (rnd() < (lite ? .03 : .075)) { const s = Math.floor(rnd() * 5), o = s * .75 - .35, u = ax + dx * d + nx * o, v = ay + dy * d + ny * o, it = [u, v, s * -.2, rnd() * 6.28, .95 + rnd() * .12]; rnd() < .55 ? men.push([...it, ['#f4f0e6', '#e8e2d2', '#e9862a', '#f0c22e', '#b9c7d6'][Math.floor(rnd() * 5)]]) : women.push([...it, ['#c4283a', '#e9862a', '#d8a11e', '#2f7d5b', '#b03a86', '#3a5fa8'][Math.floor(rnd() * 6)]]); } }
  });
  scatter(join([[box(.36, .62, .34), WHITE, -.9, .31], [rod(.2, 2.02, 12).rotateZ(PI / 2), '#eef1f2', 0, .74], [box(2.02, .12, .36), '#cfd2d0', 0, .06]]), rails, 120, 260, stone);
  shineOn(lamps, 0, 3.8, -.84, '#ffe2b0', 1.2, 15); shineOn(masts, 0, 13.1, .3, '#e6efff', .9, 30, 2.2);
  scatter(join(lamp({ rod, ball, lathe, tube }, 1, false)), lamps, 200, 420, iron); banners({ join, box, scatter }, lamps);
  scatter(railing({ join, box, rod }), lattice, 120, 300, iron);
  scatter(join([[rod(.14, 13, 8, .07), '#8b9094', 0, 6.5], [box(1.8, .08, .1), '#8b9094', 0, 12.9], ...[-.8, 0, .8].map(x => [box(.42, .3, .2), '#e9ecee', x, 13.1, 0, [1, 1, 1], [.5, 0, 0]])]), masts, 400, 700);
  men.forEach((m, i) => onPier(m[0], m[1], 2) || stay('man', i % 3 ? 'idle' : 'pray', [m])); women.forEach((w, i) => onPier(w[0], w[1], 2) || stay('woman', i % 3 ? 'idle' : 'pray', [w]));
  return { shores, upper };
}

export function tower({ join, box, rod, ball, lathe, place, stone, walls }, x, y) {      // the tall round tower seen past the end of the north walk; its place and size are read off photos
  const N = 17, H = 4.2, R = i => i < 11 ? 16 + i * .12 : 17.3 - (i - 11) ** 1.35 * .62, slab = '#968f85', wall = '#6f665c', dark = '#3a3632', parts = [[box(46, .5, 46), '#a59a8a', 0, .2]];
  for (const i of range(N)) {
    const r = R(i), y0 = i * H; parts.push([lathe([[r - 1.5, 0], [r - 1.5, H]], 32), wall, 0, y0], [lathe([[r - 1.4, 1.5], [r - 1.4, 2.9]], 32), i > 13 ? dark : '#5b534b', 0, y0], [lathe([[r - 1.6, H - 1.15], [r, H - 1.05], [r, H - .05], [r - .25, H], [r - .25, H - .7], [r - 1.6, H - .7]], 32), slab, 0, y0]);
    for (const k of range(16)) { const a = (k + .5) * PI / 8, c = Math.cos(a), s = Math.sin(a); parts.push([box(.5, 2.4, .5), slab, c * (r - 1.35), y0 + 1.6, s * (r - 1.35), [1, 1, 1], [0, -a, 0]]); if (k % 2) parts.push([box(1.7, 1.5, 2.6), slab, c * (r + .2), y0 + H - .6, s * (r + .2), [1, 1, 1], [0, -a, 0]]); }
  }
  const top = N * H; parts.push([lathe([[11, 0], [0, .1]], 32), slab, 0, top], ...range(10).map(k => [box(.35, 2 + k % 3, .35), '#6d655c', Math.cos(k * .628) * 9.6, top + 1, Math.sin(k * .628) * 9.6]), [lathe([[6.2, 0], [7, .8], [7.1, 2], [6.3, 3.6], [4.2, 5], [1.6, 5.7], [0, 5.8]], 40), '#d9d7d2', 0, top + .6],
    ...range(20).map(k => [new THREE.TorusGeometry(6.6, .16, 4, 10, PI / 2.1), '#c4c1ba', 0, top + .7, 0, [1, .86, 1], [0, k * PI / 10, 0]]), [ball(1.1, 12, 8), '#b98d78', 0, top + 7.1], [ball(.5, 8, 6), '#b98d78', 0, top + 8.3], [rod(.08, 6, 6), '#5a5a5a', -7.6, top + 4], [box(1.7, 1.1, .05), '#e9862a', -8.5, top + 6.4]);
  place(join(parts), x, y, 0, 0, stone); for (const k of range(12)) { const a = k * PI / 6, b = a + PI / 6; walls.add(x + Math.cos(a) * 16, y + Math.sin(a) * 16, x + Math.cos(b) * 16, y + Math.sin(b) * 16); }
}

export function tricolour({ join, box, rod, ball, place, scene, stone, walls }, x, y) {      // the great national flag and the floodlight mast beside it, placed from a photo
  const c = document.createElement('canvas'), W = 768, H = 512; c.width = W; c.height = H; const g = c.getContext('2d'); ['#ff9933', '#ffffff', '#138808'].forEach((hex, i) => { g.fillStyle = hex; g.fillRect(0, i * H / 3, W, H / 3 + 1); });
  g.strokeStyle = g.fillStyle = '#000080'; g.lineWidth = 7; g.translate(W / 2, H / 2); g.beginPath(); g.arc(0, 0, 73, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, 13, 0, 7); g.fill(); g.lineWidth = 3; for (const i of range(24)) { const a = i * PI / 12; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 72, Math.sin(a) * 72); g.stroke(); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const cloth = new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: .8 });
  cloth.onBeforeCompile = s => { s.uniforms.clock = clock; s.uniforms.dark = dark; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float dark;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * dark * .3;');      // floodlit from below at night
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float clock; float wave(float x, float y) { return x * .16 * (sin(x * .62 - clock * 2.4 + y * .12) + .4 * sin(x * 1.3 - clock * 3.7 - y * .3)); }')
    .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(vec3(wave(position.x, position.y) - wave(position.x + .1, position.y), 0., .1));').replace('#include <begin_vertex>', 'vec3 transformed = position; transformed.z += wave(position.x, position.y); transformed.y -= position.x * position.x * .016;'); };
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(15, 10, 48, 12).translate(7.5, 0, 0), cloth); flag.position.set(x + .3, 49, -y); flag.rotation.y = 2.6; flag.frustumCulled = false; scene.add(flag);
  shine(x - 12, y - 6, 32.4, '#ffb45c', 1, 45, 4);
  place(join([[rod(8, .1, 40), '#a3776c', 0, .05], [rod(5.2, .12, 32), '#b08a7e', 0, .06], [rod(2.6, .06, 28), '#a9604f', 0, .12], [rod(1.3, .6, 20), '#e2dcd4', 0, .3], [rod(.42, 54, 16, .2), '#dfe2e4', 0, 27.5], [ball(.38, 12, 8), '#d9a62e', 0, 54.8]]), x, y, 0, 0, stone);
  place(join([[rod(.32, 32, 12, .14), '#9aa0a4', 0, 16], [rod(1.1, .14, 16), '#70767a', 0, 31.4], [rod(.8, .14, 16), '#70767a', 0, 32.6], ...range(16).map(i => { const a = i * PI / 4, r = i < 8 ? 1.25 : .95; return [box(.55, .5, .28), '#33383b', Math.cos(a) * r, i < 8 ? 31.5 : 32.7, Math.sin(a) * r, [1, 1, 1], [.5, PI / 2 - a, 0]]; })]), x - 12, y - 6, 0, 0, stone);
  for (const [a, b] of [[-1.2, -1.2], [1.2, -1.2], [1.2, 1.2], [-1.2, 1.2]]) walls.add(x + a, y + b, x - b, y + a); walls.add(x - 12, y - 6, x - 11.9, y - 6);
}
