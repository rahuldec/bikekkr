// What pilgrims bring to the bathing steps and what lives there: folded clothes and brass pots, puja plates, saris drying, loose flowers on the water, and pigeons fed with grain.
// Everything here is invented. It has its own chain of random numbers, so changing it never moves the people and sellers of ghat.js.
import * as THREE from 'three';
import { sculpt, tinted } from './street.js';
import { stay, stills } from './folk.js';
import { clock } from './look.js';
import { onCauseway, onPier, BRIDGE, DAAN } from './plots.js';

const PI = Math.PI, T = '#ffffff', BRASS = '#c8963a', HEM = '#a87c2c', range = n => [...Array(n).keys()], both = l => l.flatMap(([c, x, y, z, r, a, b, d, e]) => [[c, x, y, z, r, a, b, d, e], [c, -x, y, z, r, -a, b, d, e]]);
const SARIS = ['#94222f', '#b5651f', '#a8821f', '#2a634a', '#863058', '#30487a', '#5a2c56', '#1f6464'], GREYS = ['#98a1ac', '#8a939e', '#a5adb6', '#7d8691', '#cfd2d4', '#9a7d6c'];
const moving = (m, name, code) => { const before = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { before.call(m, s, r); s.uniforms.clock = clock; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float clock;').replace('#include <begin_vertex>', `#include <begin_vertex>\n${code}`); }; m.customProgramCacheKey = () => name; return m; };

// drawn 2.6 times too large, like the geese, and put down small
const pigeon = (peck, cell) => sculpt([[T, 0, .36, .1, .14, 0, .43, -.14, .17], ['#454d57', 0, .33, .22, .085, 0, .25, .5, .05], ...both([[T, .12, .43, -.1, .07, .1, .35, .24, .045], ['#3c434c', .125, .38, .1, .035, .1, .34, .3, .03]]),
  ...(peck ? [['#3e6a5e', 0, .42, -.22, .11, 0, .25, -.38, .08], ['#5c6672', 0, .17, -.42, .08, 0, .16, -.43, .075], ['#2c2a2a', 0, .1, -.46, .025, 0, .04, -.48, .014]] : [['#3e6a5e', 0, .5, -.2, .12, 0, .66, -.25, .085], ['#5c6672', 0, .73, -.27, .08, 0, .74, -.29, .075], ['#2c2a2a', 0, .72, -.35, .025, 0, .7, -.42, .014]]),
  ...both([['#b4493d', .07, .27, -.02, .026, .08, .03, -.03, .02], ['#b4493d', .08, .02, .02, .018, .09, .015, -.12, .018]])], cell, .05);

// a length of cloth with a gold border, w along x; bend gives each point its place from (along, across)
function cloth(w, l, nx, ny, bend) {
  const g = new THREE.PlaneGeometry(w, l, nx, ny), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...bend(p.getX(i), p.getY(i))); g.computeVertexNormals();
  const flat = g.toNonIndexed(), uv = flat.attributes.uv, hue = [], c = new THREE.Color(); flat.deleteAttribute('uv');
  for (let i = 0; i < uv.count; i += 6) {                       // square by square, so the border has a straight edge
    let u = 0, v = 0; for (let k = 0; k < 6; k++) { u += uv.getX(i + k) / 6; v += uv.getY(i + k) / 6; }
    c.set(v < 1.2 / ny || v > 1 - 1.2 / ny || w > 2 && (u < 2.2 / nx || u > 3 / nx && u < 4.2 / nx) ? HEM : T); for (let k = 0; k < 6; k++) hue.push(c.r, c.g, c.b); }
  flat.setAttribute('color', new THREE.Float32BufferAttribute(hue, 3)); return flat;
}

export function alive({ join, box, rod, ball, lathe, tube, scatter, walls, roads, lite }, shores, WATER, shine) {
  let seed = 90210; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, pick = l => l[Math.floor(rnd() * l.length)], turn = () => rnd() * PI * 2;
  const people = stills.filter(p => p.h > -.5 && p.h < 1), dry = (x, y) => { const r = roads.nearest(x, y, 8); return !(r && r.d < r.line[4] / 2 + 2.5); }, free = (x, y, r) => dry(x, y) && !walls.nearest(x, y, r) && !onPier(x, y, 3) && !onCauseway(x, y, 12, -9) && Math.hypot(x - BRIDGE.to[0], y - BRIDGE.to[1]) > 13 && Math.hypot(x - DAAN[0], y - DAAN[1]) > 5 && !people.some(p => Math.hypot(p.x - x, p.y - y) < r);
  const kit = [], plates = [], hung = [], posts = [], spread = [], loose = [], grain = [], birds = [[], []]; let group = 0;
  for (const [ax, ay, bx, by, bare] of shores) {
    const l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l, dy = (by - ay) / l, nx = -dy, ny = dx, a = Math.atan2(dy, dx), at = (d, o) => [ax + dx * d + nx * o, ay + dy * d + ny * o]; if (bare || l < 14) continue;      // d runs along the shore, o out over the water
    const along = (from, to, step, put) => { for (let d = from; d < to;) d += put(d) ? step() : 3; };      // no room here: try a little further on
    along(3 + rnd() * 5, l - 3, () => 5 + rnd() * 9, d => { const p = at(d, -.75 - rnd() * .5); if (!free(...p, .7)) return false; if (rnd() < .68) kit.push([...p, .02, a + (rnd() - .5) * .9, .9 + rnd() * .2, pick(SARIS)]); else { plates.push([...p, .045, turn(), 1]); shine(...p, .14, '#ff9a38', 0, 0, .1); } return true; });
    along(2 + rnd() * 4, l - 2, () => 2.2 + rnd() * 3.5, d => loose.push([...at(d, 3.9 + rnd() ** 2 * 5), WATER + .012, turn(), .8 + rnd() * .6]));
    if (l < 34) continue;
    along(20 + rnd() * 30, l - 14, () => 70 + rnd() * 50, d => {      // a line of washing between two bamboo poles
      if (![-2.3, 0, 2.3].every(s => free(...at(d + s, -2.7), 1.7))) return false; posts.push([...at(d, -2.7), 0, a, 1]); for (const s of [-2.3, 2.3]) walls.add(...at(d + s, -2.7), ...at(d + s + .05, -2.7)); for (const i of range(4)) if (rnd() < .88) hung.push([...at(d - 1.62 + i * 1.08, -2.7), 1.86, a, .94 + rnd() * .1, rnd() < .25 ? '#efe9dc' : pick(SARIS)]); return true;
    });
    along(12 + rnd() * 20, l - 12, () => 38 + rnd() * 40, d => { if (!free(...at(d, -5.4), 2.3)) return false; for (const i of range(1 + Math.floor(rnd() * 3))) spread.push([...at(d + (rnd() - .5) * .7, -4.2 - i * 1.25), .045, a + (rnd() - .5) * .12, 1, pick(SARIS)]); return true; });
    along(15 + rnd() * 25, l - 12, () => 36 + rnd() * 34, d => {      // pigeons round a handful of grain, and often whoever threw it
      const [x, y] = at(d, -8.6 - rnd() * 2.5); if (!free(x, y, 2.4)) return false; grain.push([x, y, .012, turn(), 1]); group++;
      for (const i of range(lite ? 13 : 24)) { const b = turn(), r = .25 + Math.sqrt(rnd()) * 2, u = x + Math.cos(b) * r, v = y + Math.sin(b) * r, peck = rnd() < .6; birds[+peck].push([u, v, .01, peck ? PI - Math.atan2(x - u, v - y) + (rnd() - .5) : turn(), .36 + rnd() * .05, pick(GREYS), nx, ny, group]); }
      if (rnd() < .7) { const b = turn(), u = x + Math.cos(b) * 3, v = y + Math.sin(b) * 3; if (free(u, v, .8)) stay(rnd() < .5 ? 'man' : 'woman', 'idle', [[u, v, 0, -Math.atan2(x - u, y - v), 1, null]]); } return true;
    });
  }
  // folded clothes, a brass lota, a bag
  scatter(join([[box(.34, .07, .26), T, 0, .035], [box(.32, .05, .25), '#efe6d2', .01, .095, .005], [box(.3, .045, .23), T, -.01, .142], [lathe([[0, 0], [.05, .005], [.085, .05], [.08, .1], [.045, .135], [.065, .165], [.055, .165], [.04, .14]], 12), BRASS, .33, 0, .05], [box(.2, .2, .1), '#8f2f2a', -.34, .1, .06, [1, 1, 1], [-.12, .3, 0]], ...[-.05, .05].map(x => tube(new THREE.Vector3(-.34 + x, .19, .06), new THREE.Vector3(-.34 + x * .4, .29, .08), .006)('#d8a11e'))]), kit, 60, 55);
  // a plate for puja: lamp, flowers, coconut, incense
  scatter(join([[box(.5, .012, .4), '#a3281f', 0, .006], [lathe([[0, .012], [.15, .014], [.175, .04], [.165, .04], [.14, .022]], 18), BRASS, 0, 0], [lathe([[0, .02], [.03, .022], [.042, .045], [.034, .045], [0, .034]], 10), '#a4552c', -.06, .004, .03], [ball(.011, 6, 5), '#ffd98a', -.06, .064, .03, [1, 2, 1]], [ball(.045, 8, 6), '#6b4a22', .07, .062, -.03, [1, 1.15, 1]], ...range(7).map(i => [ball(.018, 6, 4), i % 2 ? '#f0951e' : '#c23a4a', Math.cos(i * .7 + 1) * .11, .034, Math.sin(i * .7 + 1) * .11]), ...[-.02, 0, .02].map(x => tube(new THREE.Vector3(.2 + x * .3, .01, .12), new THREE.Vector3(.2 + x, .26, .13), .0025)('#5a3a26'))]), plates, 60, 45);
  const poles = [-2.3, 2.3].flatMap(x => [[rod(.03, 2.1, 7), '#b59a5c', x, 1.05], [lathe([[.16, 0], [.17, .1], [.08, .16], [0, .17]], 10), '#8a7a6c', x, 0]]), sag = i => 1.9 - .06 * (1 - (i / 4) ** 2);
  scatter(join([...poles, ...range(8).map(i => tube(new THREE.Vector3((i - 4) * .575, sag(i - 4), 0), new THREE.Vector3((i - 3) * .575, sag(i - 3), 0), .008)('#d8cdb0'))]), posts, 90, 130);
  const draped = moving(tinted(.9, 0), 'draped', 'float hang = -min(0., position.y), when = clock * 1.7 + instanceMatrix[3].x * .8; transformed.z += hang * hang * (.1 * sin(when + position.x * 2.4) + .05 * sin(when * 2.3 + position.x * 5.) + .05); transformed.x += hang * .02 * sin(when * 1.3);'); draped.side = THREE.DoubleSide;
  scatter(cloth(.98, 1.35, 14, 14, (x, y) => { const down = y - .675; return [x * (1 + down * .07), down, Math.sin(x * 19) * .035 * Math.min(1, -down * 3 + .15)]; }), hung, 90, 130, draped);
  const lying = tinted(.92, 0); lying.side = THREE.DoubleSide;
  scatter(cloth(4.3, 1.05, 34, lite ? 10 : 16, (x, y) => [x, .012 + .022 * Math.max(0, Math.sin(x * 5 + y * 3) + Math.sin(x * 2.3 - y * 6)), -y + Math.sin(x * 1.3) * .05]), spread, 90, 110, lying);
  scatter(join(range(9).map(i => { const r = .1 + (i * .37 % 1) * .75, b = i * 2.4; return [ball(i % 3 ? .02 : .032, 6, 4), ['#f0951e', '#e9b21e', '#c23a4a'][i % 3], Math.cos(b) * r, 0, Math.sin(b) * r, [1, .45, 1]]; })), loose, 60, 45);
  scatter(join(range(46).map(i => { const r = 1.25 * Math.sqrt(i / 46), b = i * 2.4; return [box(.022, .012, .014), ['#e0b548', '#c99a35', '#efd58a'][i % 3], Math.cos(b) * r, 0, Math.sin(b) * r, [1, 1, 1], [0, i, 0]]; })), grain, 60, 35);
  const pecking = moving(tinted(.7, 0), 'pecking', 'float self = instanceMatrix[3].x * 7.3 + instanceMatrix[3].z * 3.1, nod = max(0., sin(clock * 9. + self)) * step(-.2, sin(clock * .9 + self * 1.7)), neck = smoothstep(-.16, -.4, position.z); transformed.y -= neck * nod * .07; transformed.z -= neck * nod * .05;');
  return { things: { kit, plates, posts, spread }, pigeons: birds.flatMap((list, peck) => scatter(pigeon(peck === 1, lite ? .05 : .036), list, 80, 75, pecking)) };
}
