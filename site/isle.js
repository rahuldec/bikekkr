// The middle island as an aerial photo shows it: flat railed decks standing over the water, a red stage like a little fort, open lawns with the trees in groves, palms by the road, a round floor for the flag.
import * as THREE from 'three';
import { AARTI, DECKS, DECK, deck, onCauseway } from './plots.js';
import { atKoop } from './koop.js';

const PINK = '#a3776c', RED = '#a83532', WHITE = '#e9e6e1', range = n => [...Array(n).keys()], TURN = -.152;
export const onIsle = (x, y) => { const c = Math.cos(TURN), s = Math.sin(TURN), a = (x + 53) * c + (y - 37) * s, b = (y - 37) * c - (x + 53) * s; return Math.abs(a) < 112 && Math.abs(b) < 103; };
const STAGE = [-41, -36], MAST = [-24, 24];

// where the trees stand: middle, spread east and north, how many, size, kind (two broad ones and a slim one)
const GROVES = [[-76, 88, 17, 17, 15, 1.4, 0], [-102, 104, 14, 9, 8, 1.15, 1], [-120, 74, 8, 16, 6, 1, 0], [-139, 22, 4, 30, 8, .8, 1], [-136, -16, 9, 7, 5, .95, 0], [-104, -24, 18, 5, 6, .8, 1], [-62, 10, 3, 20, 4, .8, 1],
  [-22, 98, 11, 7, 7, 1.25, 0], [22, 90, 12, 8, 7, 1.15, 0], [-30, 78, 6, 9, 4, 1.2, 1], [28, 52, 4, 9, 4, .95, 1], [22, 8, 3, 20, 6, .85, 0], [6, -44, 9, 4, 6, .85, 1], [-16, -44, 7, 3, 4, .75, 0], [-52, 40, 3, 24, 5, .9, 1]];
export function grove(stands, open) {                          // open(x, y): nothing else stands there
  let seed = 61; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, all = [];
  for (const [cx, cy, w, h, n, size, kind] of GROVES) for (let i = 0, tries = 0; i < n && tries < 60; tries++) {
    const a = rnd() * 6.28, r = Math.sqrt(rnd()), x = cx + Math.cos(a) * r * w, y = cy + Math.sin(a) * r * h; if (!open(x, y) || !free(x, y, 3.2) || all.some(([u, v]) => Math.hypot(u - x, v - y) < 3.4 * size)) continue;
    all.push([x, y]); stands[rnd() < .8 ? kind : rnd() < .6 ? 1 - kind : 2].push([x, y, 0, rnd() * 6, size * (.8 + rnd() * .4)]); i++;
  }
}
const free = (x, y, gap) => !onCauseway(x, y) && !atKoop(x, y, gap) && !deck(x, y) && Math.hypot(x - AARTI[0] + 6, y - AARTI[1]) > 15 && Math.hypot(x - STAGE[0] - 7, y - STAGE[1] - 1) > 15 && Math.hypot(x - MAST[0], y - MAST[1]) > 3;

const palm = join => {                                          // a royal palm: pale trunk, green neck, drooping leaves
  const leaves = range(11).map(i => {
    const g = new THREE.PlaneGeometry(.62, 2.9, 2, 6).translate(0, 1.45, 0), p = g.attributes.position, up = i % 3 * .28;
    for (let k = 0; k < p.count; k++) { const t = p.getY(k) / 2.9, x = p.getX(k) * Math.sin(Math.PI * Math.min(1, t * .85 + .12)); p.setXYZ(k, x, 6.3 + up + t * 1.25 - t * t * (2.6 - up), t * 2.5 - Math.abs(x) * .3); }
    g.rotateY(i * 2.4); g.computeVertexNormals(); return [g, ['#4d7434', '#5d8439', '#44682f'][i % 3]];
  });
  const trunk = new THREE.CylinderGeometry(.13, .24, 5.6, 9, 4).translate(0, 2.8, 0), neck = new THREE.CylinderGeometry(.1, .15, 1, 8).translate(0, 6, 0); return join([[trunk, '#b3aa98'], [neck, '#6f8f45'], ...leaves]);
};

export function isle({ join, box, rod, ball, scatter, place, walls, stone, lite }, roads, shine) {
  // decks
  const rails = [], { wide: RW, long: RL, up: H, into: IN, at: SIDE } = DECK;
  const rail = (ax, ay, bx, by, h) => { const l = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(l / 2)), a = Math.atan2(by - ay, bx - ax); walls.add(ax, ay, bx, by); for (const i of range(n)) { const t = (i + .5) / n; rails.push([ax + (bx - ax) * t, ay + (by - ay) * t, typeof h === 'number' ? h : h[0] + (h[1] - h[0]) * t, a, l / n / 2]); } };
  for (const { x, y, dx, dy, w, d } of DECKS) {
    const D = d + IN, at = (u, s) => [x + dx * u - dy * s, y + dy * u + dx * s], turn = Math.atan2(dy, dx), r0 = w * SIDE, r1 = r0 + RW, mid = at(w / 2, D / 2);      // u runs along the outer edge, s from it towards the land
    const legs = [[w - .9, H + 1.2, .3, 0, D / 2 - .5], [.3, H + 1.2, D - .9, -w / 2 + .5, 0], [.3, H + 1.2, D - .9, w / 2 - .5, 0], [w - .9, H, .3, 0, -D / 2 + .3, .55]].map(([a, b, c, u, v, low]) => [box(a, b, c), WHITE, u, low ? H / 2 - .1 : (H - 1.3) / 2 - .05, v]);
    const ramp = new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [RL, 0], [0, H]].map(p => new THREE.Vector2(...p))), { depth: RW, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-w / 2 + r0, .012, -D / 2);
    place(join([[box(w, .24, D), PINK, 0, H - .12, 0], [box(w + .16, .13, .3), WHITE, 0, H - .2, D / 2], ...legs, ...range(Math.floor(w / 4.6)).map(i => [box(2.4, 1.05, .1), '#5b3a36', -w / 2 + 3 + i * 4.6, -.02, D / 2 - .37]), [ramp, PINK]]), ...mid, 0, turn, stone);
    const e = .22, top = [[e, e], [w - e, e], [w - e, D - e], [r1, D - e]]; top.slice(1).forEach((p, i) => rail(...at(...top[i]), ...at(...p), H)); rail(...at(r0, D - e), ...at(e, D - e), H); rail(...at(e, D - e), ...at(e, e), H);
    for (const u of [r0, r1]) rail(...at(u, D - e), ...at(u, D + RL - .3), [H, .06]);
  }
  scatter(join([[box(.09, .92, .09), WHITE, -1, .46], [box(2, .08, .1), WHITE, 0, .9], ...[.3, .6].map(h => [box(2, .045, .045), WHITE, 0, h]), ...[-.33, .33].map(h => [box(.05, .88, .05), WHITE, h, .44])]), rails, 120, 280, stone);

  // the stage at the south end of the lawn: a red room with a notched top, and a many-sided floor with steps before it
  const [sx, sy] = STAGE, notch = (a, b, l, n) => range(n).filter(i => i % 2 === 0).map(i => { const t = -l / 2 + (i + .5) * l / n; return [box(...(a ? [l / n, .5, .35] : [.35, .5, l / n])), RED, a ? t : b, 5.05, a ? b : t]; }), floor = new THREE.CylinderGeometry(7.4, 7.6, 1, 8).rotateY(Math.PI / 8);
  place(join([[box(6.5, 4.8, 8), RED, 0, 2.4], [box(6.7, .2, 8.2), '#8f2522', 0, 4.4], ...notch(true, 3.85, 6.5, 9), ...notch(true, -3.85, 6.5, 9), ...notch(false, 3.1, 8, 11), ...notch(false, -3.1, 8, 11), ...[-1, 1].flatMap(s => [-1, 1].map(t => [rod(.55, 5.7, 8), '#a52b27', s * 3.1, 2.85, t * 3.85])), ...[-2.2, 2.2].map(z => [box(.1, 2.3, 1.3), '#4a1a18', 3.24, 2.15, z]), ...[-2, 0, 2].map(z => [box(.1, 1, .8), '#4a1a18', -3.24, 2.9, z]),
    [floor, PINK, 10, .5], [floor.clone(), RED, 10, .47, 0, [1.012, .96, 1.012]], ...range(4).map(i => [box(.5, .2 * (4 - i), 5), i % 2 ? '#a94f45' : PINK, 17.2 + i * .45, .1 * (4 - i)]), [box(1.2, 1, 9), RED, 3.6, .5]]), sx, sy, 0, TURN, stone);
  const c = Math.cos(TURN), s = Math.sin(TURN), spot = (u, v) => [sx + u * c - v * s, sy + u * s + v * c], ring = [[-3.3, -4.1], [3.3, -4.1], [7, -7], [13, -7], [18.8, -2.7], [18.8, 2.7], [13, 7], [7, 7], [3.3, 4.1], [-3.3, 4.1]].map(p => spot(...p)); ring.forEach((p, i) => walls.add(...p, ...ring[(i + 1) % ring.length]));

  // floodlight mast on the lawn, three flag poles at the corner, palms down both sides of the road
  place(join([[rod(.24, 26, 10, .1), '#aab0b3', 0, 13], [box(2.6, 1.3, .25), '#3b4043', 0, 26.2], ...range(8).map(i => [box(.5, .45, .2), '#dfe5e8', -.95 + i % 4 * .63, 25.9 + (i >> 2) * .6, .2, [1, 1, 1], [.4, 0, 0]])]), ...MAST, 0, .6, stone); walls.add(...MAST, MAST[0] + .1, MAST[1]); shine(...MAST, 26, '#fff0d0', 1, 45, 3);
  for (const i of range(3)) { const p = [15 - i * 2.4, -50.5 + i * .4]; place(join([[rod(.07, 9, 8, .045), '#c9cdcf', 0, 4.5], [box(.7, .3, .7), PINK, 0, .15]]), ...p, 0, 0, stone); walls.add(...p, p[0] + .1, p[1]); }
  const palms = [], [[ax, ay], [bx, by]] = [[-66.5, -46], [-54, 48]], l = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / l, ny = (bx - ax) / l;
  for (let d = 4; d < l; d += 9.5) for (const side of [-1, 1]) { const x = ax + (bx - ax) * d / l + nx * side * 8.6, y = ay + (by - ay) * d / l + ny * side * 8.6, r = roads.nearest(x, y, 8); if (r && r.d < r.line[4] / 2 + 1.2 || walls.nearest(x, y, 1) || !free(x, y, 1)) continue; palms.push([x, y, 0, d * 1.7 + side, .95 + d * 7 % 1 * .35]); walls.add(x, y, x + .1, y); }
  scatter(palm(join), palms, 120, lite ? 260 : 480, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .8 }));
}
