// Brahma Sarovar: the Krishna-Arjuna rath, the Sarveshwar temple, the arcade and the ghats, modelled by eye from the photos listed in credits.txt.
import * as THREE from 'three';
import { sculpt, man, woman, tinted } from './street.js';
import { deck } from './plots.js';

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
const panel = (w, top, hole, depth) => {                        // a flat wall panel with an arch cut out of its lower edge
  const s = new THREE.Shape([[-w / 2, hole[0][1]], ...hole, [w / 2, hole[0][1]], [w / 2, top], [-w / 2, top]].map(a => new THREE.Vector2(...a)));
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2);
};
const written = (w, h, back, draw) => {                         // lettering on a board
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const g = c.getContext('2d'); g.fillStyle = back; g.fillRect(0, 0, c.width, c.height); g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, c.width, c.height);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: .5 }));
};

export function rath({ join, box, rod, ball, lathe, tube, scatter, scene, photo, walls, lite }, [X, Y], turn) {
  const P = (x, y, z) => new THREE.Vector3(x, y, z), root = new THREE.Group(); root.position.set(X, 0, -Y); root.rotation.y = turn; scene.add(root);
  const bronze = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .7, side: THREE.DoubleSide });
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
  const gear = s => join([...tack, ring(.13, .014, s * 1.32, 1.86, -1.225, [1, 1, 1], [.62, 0, 0]), ring(.1, .014, s * 1.52, 1.71, -1.31, [1, 1, 1], [.55, 0, 0]), ring(.185, .013, s * .5, 1.9, -.9, [1, 1.05, 1], [1.05, 0, 0]),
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
  const scroll = (x, z, r, face) => {                           // a carved curl: smooth ridges on both sides of a rounded core
    const y = TOP + r * .8, w = .3 + r * .42; add([rod(r * .97, w, 28), B, x, y, z, [1, 1, 1], [0, 0, PI / 2]]);
    const line = new THREE.CatmullRomCurve3(range(34).map(i => { const t = i / 33, a = face * (t * PI * 4.2 + 2.6), q = r * (1 - t * .9); return P(0, Math.sin(a) * q, Math.cos(a) * q); }));
    for (const s of [-1, 1]) add([new THREE.TubeGeometry(line, 60, r * .085, 6), G, x + s * w / 2, y, z], [ball(r * .16, 10, 8), G, x + s * w / 2, y, z]);
  };
  for (const s of [-1, 1]) for (const [x, z, r, f] of [[4, -9.7, .95, 1], [2.3, -10.2, .6, -1], [4.15, -4.9, .45, 1], [4, -1.6, .7, -1], [2.9, .7, .85, 1], [2.3, 3.1, .6, -1], [2.6, 4.7, .5, 1], [2.6, 9.7, .5, -1]]) scroll(s * x, z, r, f);
  scroll(0, -10.1, .75, 1);
  put(join(parts));
  put(arjuna(cell * .5), 0, DECK + .2, 5.9, 2.15); put(krishna(cell * .5), 0, DECK + .02, 3.65, 2.05, PI * .8); put(krishna(.04), 0, UY + .14, UZ - 1.05, .48, 0);   // the small figure on the umbrella is Hanuman

  // black railing with arrow heads
  const c = Math.cos(turn), s = Math.sin(turn), out = (a, b) => [X + a * c - b * s, Y + a * s + b * c], FX = 8.4, FY = 15, posts = [], corners = [[-FX, -FY], [FX, -FY], [FX, FY], [-FX, FY]].map(p => out(...p));
  corners.forEach(([ax, ay], i) => { const [bx, by] = corners[(i + 1) % 4], l = Math.hypot(bx - ax, by - ay), n = Math.round(l / 1.6); walls.add(ax, ay, bx, by); for (let k = 0; k < n; k++) posts.push([ax + (bx - ax) * (k + .5) / n, ay + (by - ay) * (k + .5) / n, 0, Math.atan2(by - ay, bx - ax), 1]); });
  const I = '#1f2023'; scatter(join([[box(1.64, .05, .035), I, 0, .3], [box(1.64, .05, .035), I, 0, .95], [box(.08, 1.3, .08), I, -.8, .65], [ball(.08, 8, 6), '#3a3a3e', -.8, 1.36], ...[-.6, -.4, -.2, 0, .2, .4, .6].flatMap(x => [[box(.026, 1.15, .026), I, x, .6], [rod(.075, .16, 4, 0), I, x, 1.24, 0, [1, 1, .35]]])]), posts, 60, 160);
  return { corners, inside: (x, y) => { const dx = x - X, dy = y - Y; return Math.abs(dx * c + dy * s) < FX && Math.abs(-dx * s + dy * c) < FY; } };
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
  const bay = join([[rod(.15, 2.4, 10, .13), CREAM, -BAY / 2, 1.25], [box(.42, .22, .42), PINK, -BAY / 2, .11], [box(.4, .16, .4), PINK, -BAY / 2, 2.42], [panel(BAY, H - .25, cusps, .24), CREAM], [box(BAY, .16, 1), PINK, 0, H - .18, .18], [box(BAY, .2, .5), CREAM, 0, H + .02], ...range(9).map(i => [ball(.055, 6, 4), PINK, -1.5 + i * .375, H - .32, .55]),
    [box(BAY, .09, .16), CREAM, 0, H + .52], [box(BAY, .1, .18), CREAM, 0, H + 1.46], [box(.2, 1.35, .2), CREAM, -BAY / 2, H + .75], [ball(.13, 8, 6), PINK, -BAY / 2, H + 1.55], ...jali]);
  const bays = []; for (const [n, L, off, ry] of [[0, len, wide / 2, 0], [1, len, -wide / 2, PI], [2, wide, len / 2, PI / 2], [3, wide, -len / 2, -PI / 2]]) { const k = Math.round(L / BAY), w = L / k; for (const i of range(k)) { const u = -L / 2 + w * (i + .5), [x, y] = n < 2 ? at(u, off) : at(off, u); bays.push([x, y, 0, turn + ry, w / BAY]); } }
  scatter(bay, bays, 1000, 420, stone);
  const IN = 3.4; put([[box(len - .4, .22, wide - .4), PINK, 0, H - .06], [box(len - .2, .1, wide - .2), '#cfc6ba', 0, .05], [box(len - IN * 2, H, wide - IN * 2), '#d8ae95', 0, H / 2], [box(len - IN * 2 + .1, .5, wide - IN * 2 + .1), MAROON, 0, .3], ...range(4).map(i => [box(i % 2 ? .12 : 1.5, 2.6, i % 2 ? 1.5 : .12), '#3d2a22', [0, len / 2 - IN, 0, IN - len / 2][i], 1.4, [wide / 2 - IN, 0, IN - wide / 2, 0][i]])], 0, 0, 0);
  put([[box(len * .6, 1.5, wide * .55), CREAM, 0, .75], [box(len * .6 + .3, .18, wide * .55 + .3), PINK, 0, 1.55]], 0, 0, H);
  const raise = (x, z, w, drum, h) => put(spire(w, drum, h, lathe, ball), x, z, H + .1);
  raise(0, 0, 10.5, 4.6, 20.5); raise(-len * .28, wide * .24, 9, 2.6, 16.4); raise(-len * .28, -wide * .24, 9, 2.6, 16.4); raise(len * .3, wide * .02, 7.6, 3.8, 13.6);
  for (const s of [-1, 1]) { raise(len * .22, s * wide * .27, 4.6, 2.8, 10.8); raise(len * .36, s * wide * .24, 3.6, 2.2, 8.6); }
  for (const ry of [0, PI]) { const m = written(5.4, 1.15, '#b8322a', (g, w, h) => { g.fillStyle = '#fff4d0'; g.font = '700 118px Mukta, sans-serif'; g.fillText('श्री सर्वेश्वर महादेव मंदिर', w / 2, h * .54); }), [x, y] = at(0, (ry ? -1 : 1) * (wide / 2 + .3)); m.position.set(x, H + .98, -y); m.rotation.y = turn + ry; scene.add(m); }
}

export function banks({ join, box, rod, ball, scatter, walls, roads, stone, photo, lite }, ponds, outer, island, home) {
  // the arcade: white arches on dark red pillars, with a red back wall that is open now and then
  const bays = [], open = [], hall = [], HALL = [190, -278.7]; let n = 0;   // the two-storey building stands between two bathing platforms, as in the photo; which side of the tank is a guess
  for (const [ax, ay, bx, by] of outer) {
    const l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l, dy = (by - ay) / l;
    for (let d = 2; d < l - 2; d += 4) {
      const x = ax + dx * d, y = ay + dy * d, r = roads.nearest(x, y, 9); if (r && r.d < r.line[4] / 2 + 3.2) continue;
      const gap = n++ % 7 === 3, it = [x, y, 0, Math.atan2(dy, dx), 1]; (Math.hypot(x - HALL[0], y - HALL[1]) < 48 ? hall : gap ? open : bays).push(it); walls.add(x - dx * 2, y - dy * 2, x - dx * 2 + .05, y - dy * 2);
      if (!gap) walls.add(x - dx * 2 + dy * 1.4, y - dy * 2 - dx * 1.4, x + dx * 2 + dy * 1.4, y + dy * 2 - dx * 1.4);
    }
  }
  const curve = range(17).map(i => { const a = PI * (1 - i / 16); return [Math.cos(a) * 1.72, 2.05 + Math.sin(a) * .82]; });
  const pillar = z => [...range(4).map(i => [box(.62, .5, .62), ['#a4695a', '#9a6152', '#ab7060', '#a06656'][i], -2, .26 + i * .51, z]), [box(.6, 2, .6), '#5f3a31', -2, 1.03, z], [box(.7, .07, .7), '#8a564a', -2, 2.07, z]];   // sandstone blocks with dark joints
  const frame = [...pillar(-1.3), ...pillar(1.25), [panel(4, 3.3, curve, 3.1), WHITE, 0, 0, -.02], [rod(.17, .05, 14), '#e9dfc8', 0, 2.85], [box(4.02, .16, 3.2), '#e4ddd0', 0, 3.32], [box(4.02, .55, .16), WHITE, 0, 3.62, -1.6], [box(4.02, .1, .28), '#d8d0c2', 0, 3.92, -1.6], [box(4.02, .5, .14), WHITE, 0, 3.6, 1.55]];
  scatter(join(frame), open, 400, 900, stone); scatter(join([...frame, [box(4, 3.2, .14), '#6e2f2c', 0, 1.6, 1.42], [box(3.2, .42, .5), '#b9afa2', 0, .22, 1.1]]), bays, 400, 900, stone);

  // the building: the same walk below, an open red and white gallery above, and a small spire at each end
  const upper = range(17).map(i => { const a = PI * (1 - i / 16); return [Math.cos(a) * 1.6, 5.75 + Math.sin(a) * .7]; }), R = '#a83a30';
  scatter(join([...frame, ...[-1.3, 1.25].flatMap(z => [[box(.42, 2.4, .42), R, -2, 4.7, z], [panel(4, 6.75, upper, .24), WHITE, 0, 0, z], [box(4.02, .12, .3), R, 0, 6.6, z]]), [box(4.02, .16, 3.3), '#e4ddd0', 0, 6.82], [box(4.02, .4, .16), R, 0, 7.05, -1.6], [box(4.02, .08, .24), WHITE, 0, 7.28, -1.6], [box(4.02, .07, .08), R, 0, 4.5, -1.3], ...range(6).map(i => [box(.06, .85, .06), R, -1.67 + i * .67, 4.05, -1.3])]), hall, 400, 900, stone);
  scatter(join([[box(4.6, 8, 3.9), R, 0, 4], ...[-2.31, 2.31].map(x => [box(.1, 7.2, 3.2), WHITE, x, 3.8]), ...[1.7, 5.6].flatMap(y => [[box(3, 2.7, .12), WHITE, 0, y, -1.95], [box(1.7, 2.1, .14), '#4a2d27', 0, y - .1, -1.98]]), [box(5, .22, 4.3), WHITE, 0, 8.05], [box(3.4, .7, 3), WHITE, 0, 8.5], [new THREE.ConeGeometry(1.9, 3.6, 4), '#c98f78', 0, 10.6, 0, [1, 1, 1], [0, PI / 4, 0]], [ball(.22), '#d9a62e', 0, 12.4], [rod(.05, .8, 6, 0), '#d9a62e', 0, 12.9]]), [hall[0], hall.at(-1)], 400, 900, stone);

  // along the water: white rails on the middle island, posts and a chain off the bathing steps, tall lights, pilgrims
  const rails = [], shores = [], masts = [], men = [], women = []; let k = 0, seed = 77; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const near = (x, y) => Math.min(...outer.map(([ax, ay, bx, by]) => Math.abs((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / Math.hypot(bx - ax, by - ay)));
  for (const pond of ponds) pond.forEach(([ax, ay], i) => {
    const [bx, by] = pond[(i + 1) % pond.length], l = Math.hypot(bx - ax, by - ay); if (l < 1.5) return; const dx = (bx - ax) / l, dy = (by - ay) / l, nx = -dy, ny = dx, mx = (ax + bx) / 2, my = (ay + by) / 2, a = Math.atan2(dy, dx), bathing = near(mx, my) < 40 && !island(mx, my);
    if (deck(mx + nx * -.6, my + ny * -.6) > 0) return; if (!bathing) { const c = Math.max(1, Math.round(l / 2)); for (let q = 0; q < c; q++) { const t = (q + .5) / c; rails.push([ax + (bx - ax) * t - nx * .35, ay + (by - ay) * t - ny * .35, 0, a, l / c / 2]); } return; }
    shores.push([ax, ay, bx, by]);
    for (let d = 6; d < l; d += 1) { if (k++ % 64 === 20) masts.push([ax + dx * d - nx * 5, ay + dy * d - ny * 5, 0, a, 1]); if (rnd() < (lite ? .03 : .075)) { const s = Math.floor(rnd() * 5), o = s * .75 - .35, u = ax + dx * d + nx * o, v = ay + dy * d + ny * o, it = [u, v, s * -.2, rnd() * 6.28, .95 + rnd() * .12]; rnd() < .55 ? men.push([...it, ['#f4f0e6', '#e8e2d2', '#e9862a', '#f0c22e', '#b9c7d6'][Math.floor(rnd() * 5)]]) : women.push([...it, ['#c4283a', '#e9862a', '#d8a11e', '#2f7d5b', '#b03a86', '#3a5fa8'][Math.floor(rnd() * 6)]]); } }
  });
  scatter(join([[box(.16, 1.1, .16), WHITE, -1, .55], [rod(.075, .12, 8, .02), '#b8322a', -1, 1.16], ...[.28, .6, .92].map(y => [box(2.02, .13, .09), WHITE, 0, y])]), rails, 120, 260, stone);
  scatter(join([[rod(.14, 13, 8, .07), '#8b9094', 0, 6.5], [box(1.8, .08, .1), '#8b9094', 0, 12.9], ...[-.8, 0, .8].map(x => [box(.42, .3, .2), '#e9ecee', x, 13.1, 0, [1, 1, 1], [.5, 0, 0]])]), masts, 400, 700);
  for (const [make, list] of [[man, men], [woman, women]]) scatter(make(lite ? .07 : .05), list, 80, 130, tinted(.85, 0));
  return shores;
}
