// Life on the ghats of Brahma Sarovar: the arched bridge to the temple, the float line with geese, benches, bathers, puja sellers and the aarti.
// Modelled by eye from photos. Where each person, goose and stall stands is invented.
import * as THREE from 'three';
import { sculpt, head, tinted } from './street.js';
import { BRIDGE, deck } from './plots.js';
import { clock } from './look.js';
import { causeway, lamp } from './causeway.js';

const PI = Math.PI, T = '#ffffff', SKIN = '#8a5c3e', HAIR = '#1a1411', GOLD = '#d9a62e', IRON = '#1d1e20', BRASS = '#c8963a', WOOD = '#6d4128', RED = '#a5352c', WHITE = '#efe9dc', ORANGE = '#e8761e';
const range = n => [...Array(n).keys()], P = (x, y, z) => new THREE.Vector3(x, y, z);
const both = list => list.flatMap(([c, x, y, z, r, a, b, d, e]) => [[c, x, y, z, r, a, b, d, e], [c, -x, y, z, r, -a, b, d, e]]);
const path = (hex, ...p) => p.slice(1).map((b, i) => [hex, ...p[i], ...b]);

// ---------- people who stay put, facing -z ----------
const LEGS = {                                                  // hip, knee, ankle: on the steps, on a bench, cross-legged on the ground
  step: [.12, [.1, .12, -.02, .09], [.13, .44, -.36, .075], [.12, -.1, -.42, .05]], bench: [.5, [.1, .5, -.02, .09], [.12, .5, -.42, .075], [.12, .1, -.44, .05]], floor: [.12, [.1, .1, 0, .1], [.33, .1, -.26, .08], [-.04, .07, -.4, .055]],
};
const sitting = (pose, sari, cell) => {
  const [H, hip, knee, foot] = LEGS[pose], fat = sari ? 1.25 : 1, cloth = sari ? T : '#e9e2d2', wide = p => [...p.slice(0, 3), p[3] * fat];
  return sculpt([...head(H + .75), ...(sari ? [[HAIR, 0, H + .77, .05, .09, 0, H + .7, .07, .08], [T, 0, H + .81, .03, .108, 0, H + .64, .08, .1], [T, 0, H + .62, .08, .1, .04, H + .2, .12, .1]] : [[HAIR, 0, H + .79, .02, .1, 0, H + .75, .035, .095]]),
    [T, 0, H + .05, .02, .17, 0, H + .47, .02, .145], ...both([[T, .1, H + .52, .02, .08, .16, H + .5, .02, .07], [sari ? '#7a2438' : T, .19, H + .47, .02, .06, .25, H + .24, -.06, .05], [SKIN, .25, H + .23, -.07, .042, .12, H + .2, -.3, .034],
      [cloth, ...wide(hip), ...wide(knee)], [cloth, ...wide(knee), ...wide(foot)], [SKIN, foot[0], foot[1] - .06, foot[2], .04, foot[0], foot[1] - .07, foot[2] - .13, .036]])], cell, .045);
};
const bather = cell => sculpt([...head(1.62), [HAIR, 0, 1.66, .02, .1, 0, 1.62, .035, .095], [SKIN, 0, 1.33, .01, .15, 0, 1.02, .01, .13], [T, 0, .98, .01, .15, 0, .7, .01, .17],   // waist-deep, palms together
  ...both([[SKIN, .1, 1.39, .01, .08, .17, 1.38, .01, .065], [SKIN, .2, 1.35, .01, .055, .24, 1.12, -.08, .045], [SKIN, .24, 1.12, -.09, .042, .03, 1.27, -.26, .034], [SKIN, .02, 1.27, -.27, .026, .015, 1.4, -.29, .018]])], cell, .045);
const priest = (up, cell) => sculpt([...head(1.62), [HAIR, 0, 1.66, .02, .1, 0, 1.62, .035, .095], ['#7d1f2b', 0, 1.33, .01, .15, 0, .95, .01, .17], ['#e6b325', 0, .92, .01, .17, 0, .3, .01, .19], ['#e6b325', .1, .3, 0, .12, .1, .16, .02, .09], ['#e6b325', -.1, .3, 0, .12, -.1, .16, .02, .09], ['#d8432e', .1, 1.4, -.12, .03, -.13, .95, -.16, .03],
  ['#7d1f2b', -.19, 1.35, .01, .062, -.26, 1.12, -.08, .05], [SKIN, -.26, 1.12, -.09, .04, -.12, 1.14, -.34, .034], ...(up ? [['#7d1f2b', .19, 1.38, 0, .062, .33, 1.56, -.12, .05], [SKIN, .33, 1.56, -.12, .04, .3, 1.84, -.2, .034]] : [['#7d1f2b', .19, 1.35, .01, .062, .26, 1.12, -.08, .05], [SKIN, .26, 1.12, -.09, .04, .12, 1.14, -.34, .034]]),
  ...both([[SKIN, .1, .04, .02, .042, .1, .035, -.12, .038]])], cell, .045);

// ---------- geese ----------
const goose = (neck, legs, cell) => sculpt([[T, 0, .36, .14, .13, 0, .38, -.12, .15], [T, 0, .42, .22, .07, 0, .46, .38, .018], ...both([[T, .11, .4, -.06, .07, .07, .43, .24, .035]]),
  ...(neck === 'up' ? [...path(T, [0, .44, -.22, .075], [0, .62, -.27, .05], [0, .8, -.23, .043], [0, .86, -.27, .055]), ['#e08a2c', 0, .845, -.33, .028, 0, .825, -.41, .016]]
    : [...path(T, [0, .44, -.22, .075], [.03, .6, -.2, .055], [.06, .58, -.02, .05]), ['#e08a2c', .07, .55, .04, .022, .07, .52, .09, .014]]),   // asleep, beak tucked under the wing
  ...(legs ? both([['#d9772a', .06, .24, 0, .02, .06, .03, 0, .016], ['#d9772a', .06, .015, 0, .02, .07, .012, -.09, .026]]) : [])], cell, .05);
const swimming = m => { const before = m.onBeforeCompile; m.onBeforeCompile = (s, r) => {   // the graphics card leads them round in slow circles
  before.call(m, s, r); s.uniforms.clock = clock; const spin = v => `${v}.xz = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * ${v}.xz;`;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float clock;').replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\nfloat turn = clock * .07 + instanceMatrix[3].x; ${spin('objectNormal')}`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed.x += 3.2 + sin(instanceMatrix[3].z) * 1.6; ${spin('transformed')} transformed.y += sin(clock * 2. + instanceMatrix[3].z) * .012;`);
}; m.customProgramCacheKey = () => 'swimming'; return m; };

export function ghatLife({ join, box, rod, ball, lathe, tube, scatter, place, scene, photo, stone, walls, Mesher, lay, lite }, shores, WATER) {
  let seed = 137; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, pick = l => l[Math.floor(rnd() * l.length)], body = tinted(.85, 0), fine = lite ? .07 : .045;
  const SARIS = ['#c4283a', '#e9862a', '#d8a11e', '#2f7d5b', '#b03a86', '#3a5fa8'], SHIRTS = ['#f4f0e6', '#e8e2d2', '#b9c7d6', '#e9862a', '#8b9a72'];
  const fence = [], boxes = [], line = [], awake = [], asleep = [], swim = [], bench = [], stalls = [], sellers = [], bathers = [], bowls = [], shoes = [], sit = { stepman: [], stepwoman: [], benchman: [], benchwoman: [], floorman: [], floorwoman: [] };
  let last = 0; const busy = ([x, y], r = 4) => Math.hypot(x - AARTI[0], y - AARTI[1]) < r || Math.hypot(x - BRIDGE.to[0], y - BRIDGE.to[1]) < r * 3;      // room for the aarti and the way onto the bridge
  for (const [ax, ay, bx, by] of shores) {
    const l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l, dy = (by - ay) / l, nx = -dy, ny = dx, a = Math.atan2(dy, dx), face = Math.atan2(-nx, ny), at = (d, o) => [ax + dx * d + nx * o, ay + dy * d + ny * o];
    if (l < 14) continue;                                       // n points at the water; d runs along the shore, o out over the water
    const near = Math.hypot((ax + bx) / 2 - 11, (ay + by) / 2 - 243) < 25;                     // beside the bridge the line is a fence with a rail
    if (l > 30) for (let d = 9.5; d < l - (near ? 6 : 9.5); d += 3) (near ? fence : line).push([...at(d, 8), WATER, a, 1]);
    if (l > 34) for (let d = 9; d < l - 8; d += 46) boxes.push([...at(d, -1.3), 0, a, 1]);
    for (let d = 10; !near && l > 30 && d < l - 10; d += .7 + rnd() * .8) { if (Math.sin(d * .11 + ax) < .35) continue; (rnd() < .4 ? awake : asleep).push([...at(d, 8), WATER + .07, rnd() * 6.28, .85 + rnd() * .25, rnd() < .16 ? '#a48a6a' : '#f1ede2']); }
    if (l > 30) for (let d = 20; d < l - 12; d += 26 + rnd() * 30) for (const i of range(1 + Math.floor(rnd() * 4))) swim.push([...at(d + i * .8, 15 + rnd() * 5), WATER - .22, 0, .9 + rnd() * .2, rnd() < .15 ? '#a48a6a' : '#f1ede2']);
    for (let d = 3; d < l - 3; d += 1) {
      const r = rnd(); if (busy(at(d, 0))) continue;
      if (r < .17) { const n = 1 + Math.floor(rnd() * 3); for (const i of range(n)) sit[rnd() < .5 ? 'stepman' : 'stepwoman'].push([...at(d + i * .75, -.18), 0, face + (rnd() - .5) * .5, .94 + rnd() * .1, null]); if (rnd() < .5) shoes.push([...at(d + .4, -1.1), 0, rnd() * 6.28, 1]); d += n; }
      else if (r < .24) bathers.push([...at(d, 3.4 + rnd() * 2.4), WATER - .98, face + (rnd() - .5) * 1.6, .95 + rnd() * .08, pick(['#e9862a', '#f4f0e6', '#c4283a'])]);
      if (rnd() < .3) bowls.push([...at(d, 2.7 + rnd() * 4.6), WATER, rnd() * 6.28, .8 + rnd() * .5]);
    }
    if (l > 34) for (let d = 16; d < l - 14; d += 15) {
      const n = last++ % 5; if (busy(at(d, 0), 5)) continue;
      if (n === 2 || n === 4) {                                 // someone selling flowers and lamps, or a priest at his seat, under a big umbrella
        const spot = at(d, -6.4); stalls.push([...spot, 0, face + PI, 1, pick(['#e8761e', '#d8a11e', '#b8322a', '#f0e6cf'])]); sit[n === 2 ? 'floorman' : 'floorwoman'].push([...at(d, -6.75), .36, face + PI, 1, n === 2 ? '#e9862a' : null]);
        for (const [p, q] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) walls.add(...at(d + p * .9, -6.4 + q * .7), ...at(d + p * .9 + .05, -6.4 + q * .7));
      } else { bench.push([...at(d, -2.6), 0, face, 1]); walls.add(...at(d - .9, -2.6), ...at(d + .9, -2.6)); for (const s of [-.5, .4]) if (rnd() < .45) sit[rnd() < .55 ? 'benchman' : 'benchwoman'].push([...at(d + s, -2.62), 0, face + (rnd() - .5) * .3, 1, null]); }
    }
  }
  scatter(join([[box(3.02, .14, .2), '#8d8676', 0, 0], [rod(.1, .5, 10), '#7d7568', 0, .02], [rod(.105, .17, 10, .09), '#c4512a', 0, .2]]), line, 200, 420);
  scatter(join([[box(.2, 1.1, .2), '#5d5040', -1.5, .1], [box(3, .13, .1), '#6d5f4c', 0, .5], [box(3, .08, .08), '#5d5040', 0, .12]]), fence, 200, 420);
  scatter(join([[box(.16, .95, .16), RED, 0, .47], [box(.62, .4, .4), '#b04a30', 0, 1.1]]), boxes, 150, 200);
  causeway({ join, box, rod, ball, lathe, tube, scatter, place, scene, stone, walls, lay, Mesher }, bench, sit, rnd);
  for (const [list, neck] of [[awake, 'up'], [asleep, 'down']]) scatter(goose(neck, true, lite ? .045 : .03), list, 80, 125, body);
  scatter(goose('up', false, lite ? .045 : .03), swim, 120, 125, swimming(tinted(.85, 0)));
  for (const [k, list] of Object.entries(sit)) { const sari = k.endsWith('woman'); for (const it of list) it[5] ??= pick(sari ? SARIS : SHIRTS); scatter(sitting(k.replace(/(wo)?man$/, ''), sari, fine), list, 80, 125, body); }
  scatter(bather(fine), bathers, 80, 125, body);
  scatter(join([[lathe([[0, .0], [.09, .01], [.13, .05]], 8), '#5d7a35', 0, .01], ...range(5).map(i => [ball(.036, 6, 4), i % 2 ? '#f0b21e' : ORANGE, Math.cos(i * 1.26) * .06, .06, Math.sin(i * 1.26) * .06]), [ball(.02, 5, 4), '#b5304a', .24, .012, .1, [1, .3, 1]], [ball(.02, 5, 4), ORANGE, -.2, .012, .2, [1, .3, 1]]]), bowls, 60, 60);
  scatter(join(range(6).map(i => [box(.09, .05, .25), ['#3b2a20', '#22242a', '#8a5a34'][i >> 1], (i >> 1) * .32 + (i % 2) * .12, .03, Math.sin(i * 2) * .06])), shoes, 60, 60);
  const slat = (y, z, tilt) => [box(1.8, .03, .085), WOOD, 0, y, z, [1, 1, 1], [tilt, 0, 0]];
  scatter(join([...range(4).map(i => slat(.44, -.4 + i * .105, 0)), ...range(5).map(i => slat(.56 + i * .1, .06 + i * .022, PI / 2 - .2)), ...[-.82, .82].flatMap(x => [tube(P(x, 0, -.42), P(x, .42, -.38), .022)(IRON), tube(P(x, 0, .2), P(x, .44, .02), .022)(IRON), tube(P(x, .42, -.44), P(x, .42, .04), .02)(IRON), tube(P(x, .42, .04), P(x, 1.02, .17), .02)(IRON), tube(P(x, .62, .06), P(x, .62, -.34), .018)(IRON), tube(P(x, .62, -.34), P(x, .42, -.4), .018)(IRON)])]), bench, 150, 160);
  const heap = (x, z, hex) => [[lathe([[.1, 0], [.2, .12]], 10), '#a07a48', x, .37, z], [ball(.18, 10, 6), hex, x, .48, z, [1, .5, 1]]];
  scatter(join([[box(1.9, .3, 1.5), '#8a6a45', 0, .18], [box(1.98, .04, 1.58), RED, 0, .345], [rod(.03, 2.5, 8), '#c9b48a', .75, 1.25, .5], [lathe([[1.55, 0], [1.2, .22], [.6, .46], [0, .58]], 16), T, .55, 2.05, .2], [lathe([[1.55, -.12], [1.56, .01]], 16), GOLD, .55, 2.05, .2],
    ...heap(-.65, -.5, ORANGE), ...heap(-.2, -.55, '#f0b21e'), ...heap(.25, -.5, '#c4405a'), [lathe([[.05, 0], [.1, .06], [.07, .13], [.09, .17]], 10), BRASS, .65, .37, -.5], [rod(.12, .02, 12), BRASS, .62, .38, -.2], ...range(7).map(i => [new THREE.TorusGeometry(.14, .025, 5, 12), i % 2 ? '#f0b21e' : ORANGE, -.75 + i * .1, 1.62 - (i % 2) * .04, .5, [1, 1.5, 1]]), tube(P(-.95, 1.8, .5), P(.75, 1.8, .5), .012)('#c9b48a'), [rod(.02, 1.5, 6), '#c9b48a', -.95, 1.05, .5]]), stalls, 150, 200, tinted(.8, 0));

  // ---------- the arched bridge from the ghat to the temple ----------
  const [[sx, sy], [ex, ey]] = [BRIDGE.from, BRIDGE.to], L = Math.hypot(ex - sx, ey - sy), ux = (ex - sx) / L, uy = (ey - sy) / L, turn = Math.atan2(uy, ux), spot = (u, o) => [sx + ux * u - uy * o, sy + uy * u + ux * o], lift = u => deck(...spot(u, 0)), N = 32;
  const arches = [[5.4, 2.9], [13.2, 3.5]];                       // two wide arches: middle, half width
  const face = holes => { const s = new THREE.Shape([[0, -1.5], [L, -1.5], ...range(N + 1).map(i => [L * (1 - i / N), lift(L * (1 - i / N)) + .1])].map(a => new THREE.Vector2(...a)));
    if (holes) for (const [c, w] of arches) { const top = lift(c - w * .35) - .2, foot = WATER + .1, p = range(21).map(k => { const t = PI * (1 - k / 20); return new THREE.Vector2(c + Math.cos(t) * w, foot + Math.sin(t) ** .8 * (top - foot)); }); s.holes.push(new THREE.Path([new THREE.Vector2(c - w, -1.4), ...p, new THREE.Vector2(c + w, -1.4)])); } return s; };
  const HALF = BRIDGE.half + .25, parts = [], M = 26, seg = L / M, tilt = u => Math.atan((lift(u + .3) - lift(u - .3)) / .6), slab = (u, h, z, len, tall, deep, hex) => parts.push([box(len / Math.cos(tilt(u)), tall, deep), hex, u, lift(u) + h, z, [1, 1, 1], [0, 0, tilt(u)]]);
  for (const s of [-1, 1]) {
    const z = -s * HALF; parts.push([new THREE.ExtrudeGeometry(face(true), { depth: .3, bevelEnabled: false }), WHITE, 0, 0, z - .15], [new THREE.ExtrudeGeometry(face(false), { depth: .06, bevelEnabled: false }), '#241d19', 0, 0, z * .955 - .03]);
    for (const i of range(M)) { const u = seg * (i + .5); slab(u, .17, -s * (HALF - .12), seg + .02, .26, .42, '#8c4335'); slab(u, .88, z, seg - .02, .46, .16, WHITE); if (i % 2) slab(u, .46, z, .3, .4, .15, WHITE); parts.push([box(.025, Math.max(.1, lift(u) + .7), .02), '#c9c1b2', u, (lift(u) - .7) / 2, z - s * .16]); }   // white slabs on short feet above a red kerb
    walls.add(...spot(0, s * BRIDGE.half), ...spot(L, s * BRIDGE.half));
  }
  for (const i of range(M - 2)) slab(seg * (i + 1.5), .19, 0, seg + .02, .34, .46, i % 2 ? '#8f4537' : '#874033');
  for (const u of [.9, L - .9]) { parts.push([box(.75, .62, .75), RED, u, lift(u) + .3], ...lamp({ rod, ball, lathe, tube }, 2, false).map(([g, c, x = 0, y = 0, z = 0, ...rest]) => [g, c, x + u, y + lift(u) + .6, z, ...rest])); }
  walls.add(...spot(.6, 0), ...spot(L - .6, 0));
  place(join(parts), ...spot(0, 0), 0, turn, stone);
  const top = new Mesher(), col = [.62, .4, .3]; for (const i of range(N)) { const u = L * i / N, v = L * (i + 1) / N, h = q => lift(q) + .05, q = [[u, -HALF], [v, -HALF], [v, HALF], [u, HALF]].map(([a, o]) => { const [x, y] = spot(a, o); return [x, h(a), -y]; }); top.quad(...q, [0, 1, 0], [0, 0, 1, 0, 1, 1, 0, 1], col); }
  const road = top.mesh(photo('paving', 2.4, { flat: true, roughness: .95 })); road.receiveShadow = true; scene.add(road);

  // ---------- the aarti: an iron gateway, a railed platform over the water, two priests and a brass lamp ----------
  const [gx, gy, bx, by] = shores.reduce((best, e) => { const d = Math.hypot((e[0] + e[2]) / 2 - AARTI[0], (e[1] + e[3]) / 2 - AARTI[1]); return !best || d < best[4] ? [...e.slice(0, 4), d] : best; }, null), t = ((AARTI[0] - gx) * (bx - gx) + (AARTI[1] - gy) * (by - gy)) / ((bx - gx) ** 2 + (by - gy) ** 2), ox = gx + (bx - gx) * t, oy = gy + (by - gy) * t, along = Math.atan2(by - gy, bx - gx), c = Math.cos(along), s = Math.sin(along), here = (x, z) => [ox + x * c + z * s, oy + x * s - z * c], W = 1.75;   // -z is over the water
  const curl = (x, y, r, dir) => [new THREE.TorusGeometry(r, .016, 5, 16, PI * 1.6), IRON, x, y, 0, [dir, 1, 1]], bow = u => 2.95 + Math.sin(PI * (u / W + 1) / 2) * .55;
  const gate = [[box(5, .16, 4.4), RED, 0, .04, -2.3], [box(4.9, .02, 4.3), '#b9604e', 0, .13, -2.3], ...[-W, W].flatMap(x => [[box(.3, .3, .3), '#4b4a48', x, .15, 0], ...[-.09, .09].map(k => [box(.035, 2.9, .035), IRON, x + k, 1.6, 0]), ...range(6).map(i => [new THREE.TorusGeometry(.075, .012, 5, 12), IRON, x, .55 + i * .42, 0]), [box(.3, .05, .1), IRON, x, 3.05, 0], [lathe([[.05, 0], [.12, .08], [.1, .28], [0, .42]], 8), IRON, x, 3.08, 0]]),
    ...range(20).flatMap(i => { const a = -W + i * W / 10, b = a + W / 10; return [0, .34].map(k => tube(P(a, bow(a) + k * .8, 0), P(b, bow(b) + k * .8, 0), .02)(IRON)); }), ...range(9).map(i => { const x = -1.4 + i * .35; return curl(x, bow(x) + .14, .1, i % 2 ? 1 : -1); }), ...[-1, 1].flatMap(k => [curl(k * .22, 3.98, .17, k), curl(k * .5, 3.86, .12, k)]), [lathe([[.06, 0], [.02, .3], [.09, .42], [0, .66]], 8), GOLD, 0, 3.8, 0],
    ...[-2.4, 2.4].flatMap(x => [...range(4).map(i => [rod(.035, 1, 8), RED, x, .6, -.4 - i * 1.35]), ...[.55, 1.08].map(y => tube(P(x, y, -.4), P(x, y, -4.45), .03)(RED))]), ...[.55, 1.08].map(y => tube(P(-2.4, y, -4.45), P(2.4, y, -4.45), .03)(RED)),
    [box(.7, .7, .5), '#8e3a30', .15, .5, -3.4], [box(.8, .05, .6), GOLD, .15, .87, -3.4], [lathe([[.16, 0], [.05, .06], [.035, .34], [.2, .42], [.22, .47], [.04, .5], [.03, .68], [.13, .74], [.14, .78], [0, .78]], 12), BRASS, .15, .9, -3.4], ...range(9).map(i => [ball(.045, 6, 4), i % 2 ? '#f0b21e' : ORANGE, -.2 + i * .088, .9, -3.12]),
    tube(P(1.14, 2.0, -2.5), P(1.0, 2.35, -2.65), .015)(BRASS), [ball(.1, 8, 6), WHITE, .93, 2.5, -2.74, [1, 1.9, 1], [.2, 0, .35]]];
  place(join(gate), ox, oy, 0, along, stone);
  place(priest(true, lite ? .05 : .03), ...here(.8, -2.3), .14, along, body); place(priest(false, lite ? .05 : .03), ...here(-1.1, -2.5), .14, along - .5, body);
  for (const x of [-W, W]) walls.add(...here(x, 0), ...here(x + .05, 0)); walls.add(...here(-2.4, .3), ...here(-W, .3)); walls.add(...here(W, .3), ...here(2.4, .3)); walls.add(...here(-W, -.05), ...here(W, -.05));   // the platform is for the priests
  const flame = new THREE.InstancedMesh(new THREE.SphereGeometry(.045, 8, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 3, .6) }), 9); range(9).forEach(i => { const a = i / 8 * 2 * PI, big = i === 8, [x, y] = here(.15 + (big ? 0 : Math.cos(a) * .19), -3.4 + (big ? 0 : Math.sin(a) * .19)); flame.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(x, big ? 1.8 : 1.43, -y), new THREE.Quaternion(), new THREE.Vector3(1, big ? 3 : 1.7, 1))); });
  flame.onBeforeRender = () => { flame.material.color.setRGB(7, 3, .6).multiplyScalar(.8 + Math.sin(clock.value * 13) * .12 + Math.sin(clock.value * 8.3) * .1); }; scene.add(flame);
}
export const AARTI = [88, 232];                                 // on the north ghat, with the temple across the water
