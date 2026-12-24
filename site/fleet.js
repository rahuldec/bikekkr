// What moving traffic looks like and how it sounds. drive.js decides where everything goes. Models face -z.
import * as THREE from 'three';
import { shape, tinted, rides } from './street.js';
import { mirrored } from './look.js';
import { loft } from './splendor.js';

const T = '#ffffff', INK = '#17181a', GLASS = '#1d2a31', CHROME = '#c9cdd0', both = f => [-1, 1].flatMap(f);

// takes the box out of a box-shaped body: splits its big flat faces, bends every corner with warp(), then shades all but sharp edges smoothly
function curvy(geo, warp, most = .17) {
  const P0 = geo.attributes.position, C0 = geo.attributes.color, ix = geo.index.array, at = i => [P0.getX(i), P0.getY(i), P0.getZ(i), C0.getX(i), C0.getY(i), C0.getZ(i)], mid = (a, b) => a.map((v, i) => (v + b[i]) / 2), long = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > most;
  const pos = [], col = [], split = (a, b, c, deep) => {
    const [x, y, z] = [long(a, b), long(b, c), long(c, a)], n = x + y + z; if (!n || !deep) { for (const v of [a, b, c]) { pos.push(...warp(v[0], v[1], v[2])); col.push(v[3], v[4], v[5]); } return; }
    if (!x && n < 3 || n === 1 && !x) return split(b, c, a, deep); const m = mid(a, b);                   // turn the triangle until its first edge is one to cut
    if (n === 1) { split(a, m, c, deep - 1); split(m, b, c, deep - 1); } else if (n === 3) { const p = mid(b, c), q = mid(c, a); split(a, m, q, deep - 1); split(m, b, p, deep - 1); split(q, p, c, deep - 1); split(m, p, q, deep - 1); }
    else if (y) { const p = mid(b, c); split(m, b, p, deep - 1); split(a, m, p, deep - 1); split(a, p, c, deep - 1); } else { const q = mid(c, a); split(a, m, q, deep - 1); split(m, b, q, deep - 1); split(b, c, q, deep - 1); }
  };
  for (let i = 0; i < ix.length; i += 3) split(at(ix[i]), at(ix[i + 1]), at(ix[i + 2]), 5);
  const flat = [], meet = new Map(), key = i => pos.slice(i * 3, i * 3 + 3).map(v => Math.round(v * 2000)).join(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), N = pos.length / 3;
  for (let i = 0; i < N; i += 3) { a.fromArray(pos, i * 3); b.fromArray(pos, i * 3 + 3).sub(a); c.fromArray(pos, i * 3 + 6).sub(a); const n = b.clone().cross(c); for (let k = 0; k < 3; k++) { flat.push(n); const at = key(i + k); meet.has(at) ? meet.get(at).push(n) : meet.set(at, [n]); } }
  const nor = []; for (let i = 0; i < N; i++) { const own = flat[i], l = own.length(); a.set(0, 1e-9, 0); for (const n of meet.get(key(i))) if (n.dot(own) > .74 * l * n.length()) a.add(n); a.normalize(); nor.push(a.x, a.y, a.z); }
  const g = new THREE.BufferGeometry(); for (const [name, list] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, 3)); return g;
}

export function fleet(kit, scene, traffic, badge) {
  const { join, box, rod, ball, tube } = kit, P = (x, y, z) => new THREE.Vector3(x, y, z), one = [1, 1, 1], AX = [0, 0, Math.PI / 2];
  const { scooter, rick, pane } = rides(kit, false), clear = Object.assign(tinted(.06, 0), { transparent: true, opacity: .26, depthWrite: false }), gloss = mirrored(tinted(.3, .15), 'mix(.05, .42, 1. - step(.004, distance(vColor.rgb, vec3(' + new THREE.Color(GLASS).toArray().map(v => v.toFixed(5)) + '))))'), cloth = tinted(.85, 0);
  const wire = join([[new THREE.TorusGeometry(.87, .13, 6, 20), '#17171a', 0, 0, 0, one, [0, Math.PI / 2, 0]], [new THREE.TorusGeometry(.74, .04, 5, 20), CHROME, 0, 0, 0, one, [0, Math.PI / 2, 0]], [rod(.17, .4, 10), '#a3a7a9', 0, 0, 0, one, AX], ...[...Array(8).keys()].map(i => [rod(.012, 1.5, 3), CHROME, 0, 0, 0, one, [i * Math.PI / 8, 0, 0]])]);
  const disc = join([[rod(1, 1, 20), '#19191b', 0, 0, 0, one, AX], [rod(.62, 1.04, 14), '#a9adb0', 0, 0, 0, one, AX], ...[...Array(5).keys()].map(i => [box(1.08, .16, .2), '#3a3c3f', 0, Math.cos(i * 1.2566) * .42, Math.sin(i * 1.2566) * .42, one, [i * 1.2566, 0, 0]]), [rod(.17, 1.12, 8), '#5b5e61', 0, 0, 0, one, AX]]);
  const skin = (secs, o) => loft(secs, { round: 3, around: 14, steps: 2, ...o });
  const bike = join([[skin([[-.34, .76, .81, .05], [-.29, .68, .885, .115], [-.09, .655, .925, .147], [.11, .668, .862, .125], [.24, .71, .765, .06]], { lean: .2 }), T], [skin([[.03, .6, .68, .09], [.12, .51, .73, .125], [.28, .5, .74, .13], [.41, .61, .69, .1]]), T],
    [skin([[.02, .8, .84, .08], [.1, .785, .85, .125], [.45, .79, .86, .13], [.72, .825, .89, .115], [.8, .855, .88, .07]]), INK], [skin([[.42, .715, .79, .1], [.62, .72, .825, .11], [.84, .765, .825, .09], [.92, .79, .815, .05]]), T],
    [box(.17, .2, .36), '#8d9193', 0, .36, -.06], [rod(.1, .26, 14), '#a3a7a9', 0, .34, .05, one, AX], tube(P(.05, .37, -.3), P(.14, .2, .0), .018)(CHROME), tube(P(.14, .2, 0), P(.17, .28, .84), .038)(CHROME),
    tube(P(0, .8, -.36), P(0, .3, -.18), .02)(INK), ...both(s => [tube(P(s * .075, .98, -.42), P(s * .075, .3, -.66), .02)(CHROME), tube(P(s * .08, .31, .12), P(s * .08, .3, .62), .018)(INK), tube(P(s * .12, .31, .6), P(s * .12, .7, .47), .022)(CHROME), tube(P(0, 1.02, -.43), P(s * .36, 1.06, -.3), .014)(INK), tube(P(s * .26, 1.06, -.36), P(s * .33, 1.25, -.4), .006)(INK), [ball(.06, 8, 6), INK, s * .34, 1.27, -.4, [1.1, .75, .25]]]),
    [skin([[-.74, .87, .95, .05], [-.71, .82, 1, .095], [-.61, .8, 1.05, .12], [-.52, .85, 1.02, .1], [-.48, .9, .98, .05]], { round: 2.4 }), T], [box(.18, .1, .02), '#f5f8f6', 0, .9, -.76], [box(.13, .025, .34), INK, 0, .64, -.68], [box(.13, .025, .4), INK, 0, .66, .68], [box(.15, .07, .03), '#c3202b', 0, .79, .9], [box(.17, .1, .012), '#f2f2ec', 0, .62, .93]]);

  const arch = (z, r, y) => [...Array(9).keys()].map(i => { const a = i / 8 * Math.PI; return [z + Math.cos(a) * r, Math.max(y, .02 + r * .8 + Math.sin(a) * r)]; });
  const taper = (g, from, by) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 - Math.max(0, p.getY(i) - from) * by)); g.computeVertexNormals(); return g; };
  // body side, wheel places and size, cabin side, windows; belt is the height of the window sills
  const car = ({ w, top, axles, r, floor, cabin, windows, belt, lean, lamps, tail, trim }) => join([[shape([...top, ...axles.slice().reverse().flatMap(z => arch(z, r + .07, floor))], w, .06, 2), T], [taper(shape(cabin, w - .14, .05, 2), belt, lean), T], ...windows.map(q => [taper(shape(q, w - .115, .008), belt, lean), GLASS]),
    ...[[cabin[0], cabin[1]], [cabin.at(-1), cabin.at(-2)]].map(([[az, ay], [bz, by]]) => { const l = Math.hypot(bz - az, by - ay), s = Math.sign(az - bz), nz = (by - ay) / l * s, ny = Math.abs(bz - az) / l, q = (t, o) => [az + (bz - az) * t + nz * o, ay + (by - ay) * t + ny * o]; return [taper(shape([q(.1, .03), q(.9, .03), q(.9, .056), q(.1, .056)], w - .36, .004), belt, lean), GLASS]; }),
    ...both(s => [[box(.32, .14, .16), '#eef3f5', s * (w / 2 - .24), lamps[0] + .01, lamps[1] + .0], [box(.15, .24, .05), '#b3201a', s * (w / 2 - .14), tail[0], tail[1]], [box(.17, .1, .08), trim ?? INK, s * (w / 2 + .05), belt + .1, cabin[0][0] + .32], [box(.025, .05, 1.9), INK, s * (w / 2 + .005), floor + .22, 0], ...[-.28, .55].map(z => [box(.02, .03, .14), CHROME, s * (w / 2 + .004), belt - .13, z])]),
    [box(w - .3, .12, .05), INK, 0, lamps[0] - .02, lamps[1] - .005], [box(w - .06, .16, .1), INK, 0, floor + .12, lamps[1] + .0], [box(w - .06, .16, .1), INK, 0, floor + .12, tail[1] - .0], [box(.42, .1, .02), '#f2f2ec', 0, floor + .14, lamps[1] - .06], [box(.42, .1, .02), '#f2f2ec', 0, tail[0] - .16, tail[1] + .045], [box(w - .25, .08, 2.6), INK, 0, floor + .02, 0]]);
  const round = (w, end, belt) => (x, y, z) => { const t = Math.max(0, (Math.abs(z) - end * .45) / (end * .55)), s = x / w, low = Math.max(0, belt - .28 - y), up = Math.max(0, y - belt); return [x * (1 - .17 * t * t - .22 * low * low) , y + (up ? .05 : .03) * Math.min(1, up ? up * 3 : t) * (1 - s * s), z - Math.sign(z) * s * s * t * .2]; };      // seen from above the nose and tail are bowed, the sills tuck in, bonnet and roof are crowned
  const hatch = curvy(car({ w: 1.56, floor: .24, r: .28, axles: [-1.15, 1.15], belt: .92, lean: .3, top: [[-1.76, .3], [-1.78, .58], [-1.66, .74], [-.95, .88], [1.6, .93], [1.74, .7], [1.74, .3]], cabin: [[-1, .9], [-.3, 1.42], [1.15, 1.44], [1.6, .92]], windows: [[[-.7, .98], [-.25, 1.35], [.3, 1.36], [.3, .98]], [[.38, .98], [.38, 1.36], [1.06, 1.36], [1.36, .98]]], lamps: [.66, -1.82], tail: [.82, 1.8] }), round(.78, 1.78, .92), .34);
  const jeep = curvy(car({ w: 1.72, floor: .36, r: .36, axles: [-1.3, 1.3], belt: 1.08, lean: .12, top: [[-1.98, .42], [-2, .95], [-1.9, 1.03], [-.85, 1.08], [1.98, 1.1], [2.02, .9], [2.02, .42]], cabin: [[-.88, 1.06], [-.52, 1.72], [1.93, 1.74], [2, 1.08]], windows: [[[-.6, 1.14], [-.36, 1.64], [.12, 1.65], [.12, 1.14]], [[.2, 1.14], [.2, 1.65], [.92, 1.65], [.92, 1.14]], [[1, 1.14], [1, 1.65], [1.74, 1.65], [1.76, 1.14]]], lamps: [.86, -2.06], tail: [.9, 2.08] }), round(.86, 2, 1.08), .36);
  const bus = curvy(join([[shape([[-4.62, .45], [-4.68, 1.5], [-4.55, 2.9], [-4.3, 3.02], [4.5, 3.02], [4.66, 2.85], [4.66, .45], ...arch(2.5, .58, .42), ...arch(-2.7, .58, .42)], 2.4, .06, 2), T], ...both(s => [...[...Array(7).keys()].map(i => [box(.03, .82, 1.02), GLASS, s * 1.2, 2.13, -2.75 + i * 1.14]), [box(.03, .34, 9.1), '#1f5fae', s * 1.196, 1.42, 0], [box(.03, .1, 9.1), '#e8a21c', s * 1.198, 1.17, 0], [box(.42, .2, .05), '#eef3f5', s * .85, .85, -4.72], [box(.18, .36, .05), '#b3201a', s * 1, 1, 4.71], tube(P(s * 1.15, 2.4, -4.6), P(s * 1.42, 2.25, -4.8), .02)(INK), [box(.2, .34, .06), INK, s * 1.42, 2.05, -4.8], ...[...Array(5).keys()].map(i => tube(P(s * 1, 3.05, -2 + i * 1.3), P(s * 1, 3.25, -2 + i * 1.3), .02)(CHROME)), tube(P(s, 3.25, -2), P(s, 3.25, 3.2), .02)(CHROME)]),
    [box(2.1, 1.05, .04), GLASS, 0, 2.02, -4.68, one, [-.07, 0, 0]], [box(1.8, .8, .04), GLASS, 0, 2.1, 4.72], [box(.04, 1.9, .85), '#2a3338', -1.2, 1.5, -3.72], [box(1.3, .3, .05), INK, 0, .95, -4.73], [box(2.36, .24, .12), INK, 0, .52, -4.7], [box(2.36, .24, .12), INK, 0, .52, 4.7], [box(.6, .14, .02), '#f0c419', 0, .55, -4.78], [box(.6, .14, .02), '#f0c419', 0, .8, 4.75]]), (x, y, z) => { const t = Math.max(0, (Math.abs(z) - 3.9) / .8), s = x / 1.2; return [x * (1 - .05 * t * t), y + (y > 2.9 ? .09 * (1 - s * s) : 0), z - Math.sign(z) * s * s * t * .16]; }, .9);
  const tractor = join([[shape([[-1.5, .62], [-1.52, 1.12], [-1.4, 1.22], [-.3, 1.3], [-.25, .62]], .56, .05, 2), T], [box(.44, .42, .03), INK, 0, .92, -1.56], ...both(s => [[ball(.075), '#eef3f5', s * .19, 1.06, -1.56, [1, 1, .4]], [shape([[.0, 1.2], [.12, 1.46], [.95, 1.5], [1.25, 1.2], [1.25, 1.14], [.93, 1.42], [.16, 1.4], [.05, 1.17]], .36, .02), T, s * .68]]), [box(.5, .5, 1.3), '#3b3e41', 0, .66, .35], [box(1, .06, .5), '#3b3e41', 0, .62, -.02], [box(.46, .1, .4), INK, 0, 1.12, .62], [box(.46, .36, .08), INK, 0, 1.3, .84], tube(P(0, 1.1, -.25), P(0, 1.42, .1), .02)(INK), [new THREE.TorusGeometry(.19, .018, 6, 18), INK, 0, 1.43, .11, one, [-.95, 0, 0]], tube(P(.2, 1.2, -1), P(.2, 2, -1), .035)(INK), tube(P(-.6, .36, -1.1), P(.6, .36, -1.1), .05)('#3b3e41'), tube(P(0, .5, 1), P(0, .55, 1.75), .04)('#3b3e41')]);
  const cane = []; let k = 7; const rnd = () => (k = (k * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 90; i++) cane.push([rod(.03, 3.3 + rnd() * .5, 4), ['#8f9a45', '#7c8a3c', '#a69a52', '#6f7d38'][i % 4], (rnd() - .5) * 1.5, 1.35 + rnd() * .85, (rnd() - .5) * .3, one, [Math.PI / 2 + (rnd() - .5) * .06, 0, (rnd() - .5) * .06]]);
  const trolley = join([[box(1.75, .08, 3.3), '#4a3a2c', 0, .92, 0], ...both(s => [[box(.05, .55, 3.3), '#2f6f8f', s * .87, 1.2, 0], [box(1.75, .55, .05), '#2f6f8f', 0, 1.2, s * 1.64], ...[-1.1, 0, 1.1].map(z => [box(.06, .6, .07), '#d9a51e', s * .9, 1.2, z])]), [box(.12, .12, 3.4), '#33363a', 0, .8, -.2], ...cane]);

  const PAINTS = { car: ['#f1f1ee', '#c9ccce', '#7d8388', '#a31f24', '#274b7a', '#e9e6df', '#2a2c2f'], jeep: ['#f1f1ee', '#e9e6df', '#2a2c2f', '#7d8388'], bus: ['#f0ede4'], tractor: ['#c1272d', '#1f5fae', '#c1272d'], bike: ['#16171a', '#16171a', '#7a1a20', '#1c2f55'], scooter: ['#d9d9d6', '#b3202a', '#23344f', '#8a8f94', '#1f6f7a'], rick: ['#b5121b', '#b5121b', '#b5121b', '#1f7a4a', '#1f5fae'] };
  // each piece: model, material, how far ahead of the vehicle's middle, wheelbase, colour list, wheels [disc?, x, z, radius, width]
  const four = (x, a, b, r, w) => both(s => [[1, s * x, a, r, w], [1, s * x, b, r, w]]);
  // who sits where: pose, height of the seat, how far behind the middle
  const SEATS = { bike: [['ride', .8, .24]], scooter: [['drive', .78, .3]], rick: [['drive', .83, -.38], ['bench', .855, .92]], tractor: [['drive', 1.16, .66, 2.1, 1.8]] }, riders = [];
  const LOOK = {
    bike: [{ g: bike, m: gloss, off: 0, base: 1.25, hues: PAINTS.bike, wheels: [[0, 0, -.66, .3, .3], [0, 0, .6, .3, .3]] }],
    scooter: [{ g: scooter, m: gloss, off: 0, base: 1.15, hues: PAINTS.scooter, wheels: [[1, 0, -.62, .24, .1], [1, 0, .52, .24, .1]] }],
    rick: [{ g: rick, m: gloss, off: 0, base: 1.9, hues: PAINTS.rick, wheels: [[1, 0, -1.08, .25, .1], [1, -.44, .86, .25, .1], [1, .44, .86, .25, .1]] }, { g: pane, m: clear, off: 0, base: 1.9, hues: [T] }],
    car: [{ g: hatch, m: gloss, off: 0, base: 2.3, hues: PAINTS.car, wheels: four(.68, -1.15, 1.15, .28, .18) }], jeep: [{ g: jeep, m: gloss, off: 0, base: 2.6, hues: PAINTS.jeep, wheels: four(.74, -1.3, 1.3, .36, .22) }], bus: [{ g: bus, m: gloss, off: 0, base: 5.2, hues: PAINTS.bus, wheels: four(1.02, -2.7, 2.5, .48, .28) }],
    tractor: [{ g: tractor, m: gloss, off: 2.1, base: 1.8, hues: PAINTS.tractor, wheels: [...both(s => [[1, s * .68, .62, .68, .34], [1, s * .6, -1.1, .36, .18]])] }, { g: trolley, m: cloth, off: -1.9, base: 1.2, hues: [T], wheels: [[1, -.72, .1, .42, .2], [1, .72, .1, .42, .2]] }],
  };
  const make = (g, m, n) => { const mesh = new THREE.InstancedMesh(g, m, n); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.count = 0; mesh.setColorAt(0, new THREE.Color()); scene.add(mesh); return mesh; };
  for (const list of Object.values(LOOK)) for (const p of list) p.mesh = make(p.g, p.m, traffic.count);
  const wheels = [make(wire, gloss, traffic.count * 2), make(disc, gloss, traffic.count * 6)];
  const board = badge('कुरुक्षेत्र - पिहोवा'); board.material.side = THREE.DoubleSide; const boards = make(board.geometry, board.material, traffic.count); boards.castShadow = false;

  const base = new THREE.Matrix4(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), pos = new THREE.Vector3(), size = new THREE.Vector3(1, 1, 1), ahead = new THREE.Vector3(), hue = new THREE.Color(), from = (l, t) => l[Math.floor(t * l.length)];
  return { tris: Object.fromEntries(Object.entries(LOOK).map(([k, l]) => [k, Math.round(l.reduce((s, p) => s + (p.g.index?.count ?? p.g.attributes.position.count) / 3, 0))])), riders, meshes: [...Object.values(LOOK).flat().map(p => p.mesh), ...wheels, boards], draw(camera) {
    camera.getWorldDirection(ahead);
    for (const l of Object.values(LOOK)) for (const p of l) p.mesh.count = 0; for (const w of [...wheels, boards]) w.count = 0; riders.length = 0;
    for (const v of traffic.list) for (const [i, [clip, h, back, off, base]] of (SEATS[v.kind] ?? []).entries()) {
      const o = off ? traffic.pose(v, off, base) : v, lean = v.kind === 'bike' || v.kind === 'scooter' ? v.lean : 0, side = Math.sin(lean) * h;
      riders.push({ clip, lean, h: h * Math.cos(lean), x: o.x - o.hx * back + o.hy * side, y: o.y - o.hy * back - o.hx * side, heading: Math.atan2(o.hx, o.hy), look: (v.shirt * 7.3 + i * .37) % 1 });
    }
    for (const v of traffic.list) for (const p of LOOK[v.kind]) {
      const ax = v.x - camera.position.x, az = -v.y - camera.position.z, d = Math.hypot(ax, az); if (d > 30 && ax * ahead.x + az * ahead.z < d * .35) continue;   // behind the camera
      const o = p.off ? traffic.pose(v, p.off, p.base) : v, two = v.kind === 'bike' || v.kind === 'scooter';
      base.compose(pos.set(o.x, 0, -o.y), q.setFromEuler(e.set(0, -Math.atan2(o.hx, o.hy), two ? -v.lean : 0)), size.set(1, 1, 1));
      const n = p.mesh.count++; p.mesh.setMatrixAt(n, base); p.mesh.setColorAt(n, hue.set(from(p.hues, v.look)));
      for (const [kind, x, z, r, w] of p.wheels ?? []) { const m = wheels[kind]; M.compose(pos.set(x, r, z), q.setFromEuler(e.set(-v.roll / r, 0, 0)), size.set(w, r, r)).premultiply(base); m.setMatrixAt(m.count, M); m.setColorAt(m.count++, hue.set(T)); }
      if (v.kind === 'bus') boards.setMatrixAt(boards.count++, M.makeTranslation(0, 2.76, -4.75).premultiply(base));
    }
    for (const m of [...Object.values(LOOK).flat().map(p => p.mesh), ...wheels, boards]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.visible = m.count > 0; }
  } };
}
