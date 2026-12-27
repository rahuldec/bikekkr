// The road across Brahma Sarovar, between its two tanks: kerbs, coloured railings, lamps, benches and the gate at its north end.
// Modelled by eye from 360-degree photos taken by the makers of this game.
import * as THREE from 'three';
import { CAUSEWAY } from './plots.js';
import { tinted } from './street.js';
import { dark } from './look.js';
import { shineOn } from './night.js';
import { panel, written } from './sarovar.js';

const PI = Math.PI, T = '#ffffff', IRON = '#26302f', STONE = '#a3604a', DARK = '#864a3a', SAND = '#d9b08e';
const range = n => [...Array(n).keys()], P = (x, y, z) => new THREE.Vector3(x, y, z), rgb = hex => new THREE.Color(hex).toArray();

// a green-black post, with one or two arms ending in bell-shaped lanterns (the first arm points to -z), and loudspeakers on some
export const lamp = ({ rod, ball, lathe, tube }, arms, horns) => {
  const parts = [[lathe([[.24, 0], [.24, .12], [.17, .2], [.17, .62], [.21, .68], [.12, .8], [.07, 1], [.06, 2.5], [.1, 2.56], [.1, 2.66], [.055, 2.75], [.045, 4.7]], 12), IRON, 0, 0], [ball(.075, 8, 6), '#b99a52', 0, 4.75], [rod(.02, .5, 6, 0), IRON, 0, 5.05]];
  for (const s of arms === 2 ? [-1, 1] : [-1]) {
    const p = range(13).map(i => { const a = PI * i / 12; return P(0, 4.15 + Math.sin(a) * .42, s * (.42 - Math.cos(a) * .42)); }); p.slice(1).forEach((q, i) => parts.push(tube(p[i], q, .02)(IRON)));
    parts.push([new THREE.TorusGeometry(.12, .014, 5, 14, PI * 1.6), IRON, 0, 4.05, s * .36, [1, 1, 1], [0, PI / 2, 0]], tube(P(0, 3.75, 0), P(0, 4.0, s * .3), .014)(IRON),
      [lathe([[.07, .3], [.09, .2], [.12, .16], [.2, .04], [.27, 0], [.26, -.02], [.1, .02]], 14), IRON, 0, 3.85, s * .84], [ball(.12, 10, 8), '#f4efe0', 0, 3.8, s * .84, [1, 1.25, 1]]);
  }
  if (horns) for (const [x, y, ry] of [[.3, 3.2, .5], [-.3, 2.95, -.7]]) parts.push([lathe([[.03, 0], [.05, .1], [.1, .2], [.21, .3], [.24, .32], [.22, .3], [.02, .16]], 14), '#d4d2ca', x * .4, y, 0, [1, 1, 1], [PI / 2 - .1, 0, -ry]]);
  return parts;
};

// a pair of Gita Mahotsav banners on each lamp post, one either side, readable from both ways
let cloth = null;
export function banners({ join, box, scatter }, lamps) {
  const W = .33, TOP = 3.4, LOW = 2.2, TIP = 1.88;
  cloth ??= written(W * 2, TOP - TIP, '#13204a', (g, w, h) => {
    const text = (s, y, px, hex) => { g.fillStyle = hex; g.font = `700 ${px}px Mukta, "Kohinoor Devanagari", sans-serif`; g.fillText(s, w / 2, y, w * .92); };
    for (let i = 0; i < 700; i++) { g.fillStyle = i % 3 ? '#2b478a55' : '#4f8fc455'; g.fillRect((i * 397) % w, (i * 911) % h, 7, 7); }
    g.save(); g.translate(w / 2, h * .13); g.strokeStyle = '#ffd23c'; g.lineWidth = 24; g.beginPath(); g.arc(0, 0, 135, 0, 7); g.stroke(); g.lineWidth = 10; for (const i of range(16)) { g.rotate(PI / 8); g.beginPath(); g.moveTo(0, 34); g.lineTo(0, 124); g.stroke(); } g.restore();      // a chariot wheel
    text('अन्तर्राष्ट्रीय', h * .27, 150, '#ffffff'); text('गीता', h * .385, 300, '#d8f02c'); text('महोत्सव', h * .51, 270, '#d8f02c'); g.fillStyle = '#1fa3b8'; g.fillRect(0, h * .6, w, h * .085); text('कुरुक्षेत्र', h * .645, 140, '#ffffff');
    const low = h * (TOP - LOW) / (TOP - TIP); ['#e2571e', '#f2a51d', '#c5281c'].forEach((hex, i) => { const y = low - 150 + i * 62; g.fillStyle = hex; g.beginPath(); g.moveTo(0, y); g.lineTo(w / 2, y + h - low); g.lineTo(w, y); g.lineTo(w, h); g.lineTo(0, h); g.fill(); });
  }).material;
  cloth.onBeforeCompile = s => { s.uniforms.dark = dark; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float dark;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * dark * .4;'); };      // the lamp above shines through the cloth at night
  const at = [], uv = [], nor = [], pts = [[-W, TOP], [-W, LOW], [0, TIP], [W, LOW], [W, TOP]];
  for (const c of [-.47, .47]) for (const f of [-1, 1]) for (const k of [0, 1, 2, 0, 2, 3, 0, 3, 4]) { const [u, y] = pts[k]; at.push(f * .006, y, c - f * u); uv.push(u / W / 2 + .5, (y - TIP) / (TOP - TIP)); nor.push(f, 0, 0); }
  const g = new THREE.BufferGeometry(); for (const [name, list, n] of [['position', at, 3], ['uv', uv, 2], ['normal', nor, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
  scatter(g, lamps, 200, 220, cloth); scatter(join([TOP, LOW].map(y => [box(.03, .03, 1.62), '#c9b36a', 0, y])), lamps, 200, 220);
}

export function causeway({ join, box, rod, ball, lathe, tube, scatter, place, scene, stone, iron, walls, lay, Mesher }, bench, sit, rnd) {
  const kerbs = [], lamps = [[], []], tar = new Mesher(), walk = new Mesher(), lines = new Mesher();
  CAUSEWAY.forEach(([[ax, ay], [bx, by], half], n) => {
    const L = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / L, dy = (by - ay) / L, turn = Math.atan2(dy, dx), at = (u, o) => [ax + dx * u + dy * o, ay + dy * u - dx * o];   // o to the right when looking from A to B
    const strip = (m, a, b, u, v, h, hex) => m.flat([at(u, b), at(v, b), at(v, a), at(u, a)], h, rgb(hex));
    strip(tar, -3.6, 3.6, -14, L + 4, .03, '#6b675f'); for (const s of [-1, 1]) { strip(walk, Math.min(s * 3.6, s * half), Math.max(s * 3.6, s * half), 0, L, .02, '#b3a992'); strip(lines, s * 3.25 - .07, s * 3.25 + .07, -14, L + 4, .04, '#d9d6c8'); }
    for (let u = -12; u < L; u += 8) strip(lines, -.06, .06, u, u + 3, .04, '#d9d6c8');
    for (const s of [-1, 1]) {
      for (let u = .5, i = 0; u < L; u++, i++) kerbs.push([...at(u, s * 3.7), 0, turn, 1, i % 2 ? '#d9a420' : '#26282a']);
      for (let u = s < 0 ? 9 : 22, i = 0; u < L - 4; u += 27, i++) { lamps[i % 2].push([...at(u, s * (half - 1)), 0, turn + (s > 0 ? 0 : PI), 1]); walls.add(...at(u, s * (half - 1)), ...at(u + .05, s * (half - 1))); }
      for (let u = s < 0 ? 15 : 28; u < L - 8; u += 13.5) for (const k of [-1, 1]) {      // benches in pairs, face to face
        const [x, y] = at(u + k * 1.1, s * (half - 1.7)), t = Math.atan2(k * dx, -k * dy); bench.push([x, y, 0, t, 1]); walls.add(...at(u + k * 1.1, s * (half - 2.6)), ...at(u + k * 1.1, s * (half - .8)));
        if (rnd() < .3) sit[rnd() < .5 ? 'benchman' : 'benchwoman'].push([x, y, 0, t, 1, null]);
      }
    }
    if (n) return;
    // wires on concrete poles, the painted finish line, and the gate
    const wire = [], poles = [12, 50, 88, L - 4]; poles.forEach((u, i) => { wire.push([box(.2, 7.4, .24), '#a9a49a', u, 3.7, half - .5], [box(.06, .06, 1), '#7c776e', u, 6.9, half - .5]); walls.add(...at(u, half - .5), ...at(u + .05, half - .5)); if (i) for (const z of [-.35, .35]) for (const k of range(8)) { const from = poles[i - 1], q = t => P(from + (u - from) * t, 7 - Math.sin(PI * t) * .8, half - .5 + z); wire.push(tube(q(k / 8), q((k + 1) / 8), .012)('#2a2a2c')); } });
    place(join(wire), ax, ay, 0, turn);
    const paint = written(6.4, 2, 'rgba(0,0,0,0)', (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(235,232,220,.85)'; g.fillRect(0, 0, w, 22); g.font = '700 118px Mukta, sans-serif'; g.fillText('FINISH   LINE', w / 2, h * .58); }), group = new THREE.Group(), [fx, fy] = at(L * .62, 0);
    Object.assign(paint.material, { transparent: true, roughness: .9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -32 }); paint.rotation.x = -PI / 2; group.rotation.y = turn + PI / 2 + PI; group.position.set(fx, .045, -fy); group.add(paint); scene.add(group);

    const hole = range(17).map(i => { const a = PI * (1 - i / 16); return [Math.cos(a) * 4.45, 4.1 + Math.sin(a) * .8]; }), gate = [];
    for (const s of [-1, 1]) gate.push([box(1.5, 5.6, 2.2), STONE, s * 5.2, 2.8], [box(1.75, .6, 2.45), DARK, s * 5.2, .3], [box(1.7, .22, 2.4), SAND, s * 5.2, 4.05], ...range(3).map(i => [box(.9, .9, 2.26), DARK, s * 5.2, 1.3 + i * 1.05]), [box(2.1, .3, 2.7), SAND, s * 5.2, 6.35], [box(1.3, .8, 1.5), STONE, s * 5.2, 6.9], [lathe([[.9, 0], [.95, .25], [.6, .75], [.15, 1.1], [0, 1.4]], 14), SAND, s * 5.2, 7.3]);
    gate.push([panel(10.4, 5.7, hole, 1.9), STONE, 0, 0], [box(12.6, .35, 2.6), SAND, 0, 5.85], [box(8.4, 1.1, 1.7), STONE, 0, 6.55], [box(8.8, .2, 2.1), SAND, 0, 7.15], ...range(9).map(i => [box(.5, .3, 1.8), DARK, -3.8 + i * .95, 7.38]));
    const [gx, gy] = at(-19.3, 0); place(join(gate), gx, gy, 0, turn + PI / 2, stone);
    for (const f of [0, PI]) { const m = written(5, .85, '#7a2f24', (g, w, h) => { g.fillStyle = '#f6e2b0'; g.font = '700 120px Mukta, sans-serif'; g.fillText('ब्रह्म सरोवर', w / 2, h * .56); }), g = new THREE.Group(); m.position.set(0, 6.55, .87); g.rotation.y = turn + PI / 2 + f; g.position.set(gx, 0, -gy); g.add(m); scene.add(g); }
    for (const s of [-1, 1]) for (const [p, q, r, t] of [[4.45, -1.1, 5.95, -1.1], [4.45, 1.1, 5.95, 1.1], [4.45, -1.1, 4.45, 1.1], [5.95, -1.1, 5.95, 1.1]]) walls.add(...at(-19.3 + q, s * p), ...at(-19.3 + t, s * r));
  });
  lay(walk, 4, 'paving', 1.7); lay(tar, 5, 'road', 3.2, { roughness: .82, patchy: .15, strength: .8 }); lay(lines, 6, 'road', 3.2);
  scatter(join([[box(.98, .24, .22), T, 0, .02]]), kerbs, 120, 260, tinted(.85, 0));
  banners({ join, box, scatter }, lamps[0]);      // the other posts carry loudspeakers
  lamps.forEach(l => shineOn(l, 0, 3.8, -.84, '#ffe2b0', 1.2, 15)); lamps.forEach((l, i) => scatter(join(lamp({ rod, ball, lathe, tube }, 1, i)), l, 200, 420, iron));
}

// one stretch of railing: white posts and top rail, with a woven lattice whose colour changes along the road
export const railing = ({ join, box, rod }) => join([[box(2.4, .3, .32), '#b7b0a2', 0, .15], [rod(.05, 1.05, 8), '#ecebe6', -1.2, .75], [box(2.42, .07, .09), '#ecebe6', 0, 1.27], ...[.36, 1.16].map(y => [box(2.36, .03, .04), T, 0, y]), [box(.04, .8, .04), T, 0, .76],
  ...range(3).flatMap(c => [-.36, -.12, .12, .36].map(d => { const s = c % 2 ? 1 : -1; return [box(.8 * 1.414 - 2 * Math.abs(d), .075, .025), T, -.8 + c * .8 + d * .707, .76 - s * d * .707, 0, [1, 1, 1], [0, 0, s * PI / 4]]; }))]);
