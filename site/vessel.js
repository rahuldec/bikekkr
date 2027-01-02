// The painted wooden boat, the jetty it lies at, and the spray and waves it makes. boat.js decides how it moves. Faces -z, the waterline is y = 0.
import * as THREE from 'three';
import { tinted } from './street.js';
import { clock } from './look.js';
import { PIER } from './plots.js';
import { afloat } from './ghat.js';
import { BERTHS } from './boat.js';

const P = (x, y, z) => new THREE.Vector3(x, y, z), range = n => [...Array(n).keys()], one = [1, 1, 1], WOOD = '#7a4e2e', DARK = '#4c3020', TEAL = '#1d7a86', YELLOW = '#e9b02c', RED = '#a3271f', INK = '#1b1c1e', two = f => [-1, 1].flatMap(f);
const mix = (a, b, t) => a + (b - a) * t;
// half the width, the height of the rim and the depth of the keel, from bow (0) to stern (1)
const wide = t => .86 * Math.min(1, Math.sin(Math.min(1, t * 1.75) * Math.PI / 2) ** .8) * (1 - .16 * Math.max(0, t - .6) / .4), rim = t => .5 + .42 * (1 - t) ** 3 + .06 * t * t, keel = t => -.24 + .5 * Math.max(0, 1 - t * 6) ** 2, long = t => -3.3 + 6.2 * t;

function hull() {                                             // overlapping planks, each its own strip, and the same again on the inside
  const pos = [], col = [], idx = [], HUES = [RED, RED, WOOD, WOOD, TEAL, YELLOW].map(h => new THREE.Color(h)), N = 26, rows = HUES.length, inner = new THREE.Color('#8f6138');
  const spot = (t, k, out) => { const a = k * Math.PI / 2, w = wide(t); return [(w + out) * Math.sin(a) ** .62, mix(keel(t), rim(t), 1 - Math.cos(a) ** .9), long(t)]; };
  for (const s of [-1, 1]) for (const inside of [0, 1]) for (const r of range(rows)) {
    const base = pos.length / 3; for (const i of range(N + 1)) for (const e of [0, 1]) { const [x, y, z] = spot(i / N, (r + e) / rows, inside ? -.035 : e ? 0 : .016), c = inside ? inner : HUES[r]; pos.push(s * Math.max(0, x), y + (inside ? .02 : 0), z); const d = e ? 1 : .82; col.push(c.r * d, c.g * d, c.b * d); }
    for (const i of range(N)) { const a = base + i * 2; idx.push(...(s > 0 !== !!inside ? [a, a + 1, a + 2, a + 2, a + 1, a + 3] : [a, a + 2, a + 1, a + 2, a + 3, a + 1])); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export function vessel(scene, { join, box, rod, ball, lathe, tube }, level, sea) {
  const paint = tinted(.5, .02), line = (hex, r, f, a, b, n = 14) => range(n).map(i => tube(P(...f(mix(a, b, i / n))), P(...f(mix(a, b, (i + 1) / n))), r)(hex)), bench = z => { const t = (z + 3.3) / 6.2, w = wide(t) * 2 - .06; return [[box(w, .045, .34), '#a8713f', 0, .4, z], [box(.05, .34, .2), DARK, 0, .22, z]]; };
  const shell = hull(), fittings = join([
    ...two(s => [...line(DARK, .03, t => [s * wide(t), rim(t) + .01, long(t)], 0, 1, 22), ...range(9).map(i => { const t = .14 + i * .095, w = wide(t); return tube(P(s * w * .55, .06, long(t)), P(s * (w - .05), rim(t) - .04, long(t)), .018)(DARK); }), [new THREE.TorusGeometry(.2, .055, 8, 20), '#e8641e', s * .845, .42, 1.62, one, [0, Math.PI / 2, 0]]]),
    ...range(7).map(i => [box(.17, .02, i % 6 ? 4.4 : 3.4), i % 2 ? '#8a5c36' : '#7d5230', (i - 3) * .18, .1, .3]), ...[-1.35, .45, 2.2].flatMap(bench), [box(wide(1) * 2, .62, .06), TEAL, 0, .22, 2.9], [box(wide(1) * 2, .07, .09), DARK, 0, .55, 2.9],
    tube(P(0, .1, -3.05), P(0, 1.12, -3.42), .05)(DARK), [ball(.075, 10, 8), YELLOW, 0, 1.16, -3.43], tube(P(0, .85, -3.25), P(0, 1.95, -3.2), .012)(DARK), [box(.55, .035, .012), '#f07818', 0, 1.9, -3.2],
    ...two(s => range(12).map(i => { const t = .015 + i * .021; return [ball(.042, 7, 5), i % 2 ? '#f0b21e' : '#e8761e', s * (wide(t) + .025), rim(t) - .07 - Math.sin(i / 11 * Math.PI) * .13, long(t)]; })),
    [new THREE.TorusGeometry(.17, .025, 6, 20), '#c9b48a', .1, .13, -2.1, one, [Math.PI / 2, 0, 0]], [new THREE.TorusGeometry(.12, .025, 6, 18), '#c9b48a', .1, .16, -2.1, one, [Math.PI / 2, 0, 0]]]);
  const flagShape = new THREE.Shape([[0, 0], [.62, .13], [0, .3]].map(a => new THREE.Vector2(...a))), flag = new THREE.ShapeGeometry(flagShape).rotateY(-Math.PI / 2), saffron = new THREE.MeshStandardMaterial({ color: '#f07818', roughness: .85, side: THREE.DoubleSide });
  const motor = join([[box(.24, .3, .4), INK, 0, .72, .12], [ball(.17, 12, 8), INK, 0, .87, .12, [.8, .5, 1.25]], [box(.245, .05, .405), '#d9dcdd', 0, .7, .12], [rod(.045, .75, 10), '#3b3e41', 0, .25, .14], [box(.05, .24, .2), '#3b3e41', 0, -.2, .16], [box(.16, .02, .26), '#3b3e41', 0, -.06, .16], tube(P(0, .7, -.05), P(0, .78, -.68), .017)(INK), [rod(.024, .14, 8), '#2b2c2e', 0, .775, -.62, one, [Math.PI / 2 - .12, 0, 0]]]), blades = join(range(3).map(i => [box(.05, .13, .015), '#a9adb0', Math.sin(i * 2.094) * .08, Math.cos(i * 2.094) * .08, 0, one, [0, .5, -i * 2.094]]));
  const make = () => { const root = new THREE.Group(), add = (to, g, m = paint) => { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; to.add(q); return q; }; root.rotation.order = 'YXZ'; const f = add(root, flag, saffron); f.position.set(0, 1.6, -3.2); add(root, shell); add(root, fittings); const engine = add(root, motor), prop = add(engine, blades); engine.position.set(0, 0, 2.93); prop.position.set(0, -.2, .28); scene.add(root); return { root, engine, prop, flag: f }; };
  const mine = make(), others = BERTHS.map(([x, y, h], i) => { const o = make(); o.root.position.set(x, level, -y); o.root.rotation.y = -h; o.seat = i * 2.3; o.turn = -h; return o; });

  // the jetty: planks on posts, from the edge of the ghat out past the geese
  const { at: [px, py], out: [ox, oy], long: L, half } = PIER, planks = range(Math.floor((L + .8) / .24)).map(i => [box(half * 2 + (i * 7 % 5) * .02, .05, .225), ['#8b6a48', '#7d5d3f', '#977552', '#86633f'][i * 5 % 4], (i * 3 % 4 - 1.5) * .012, .1, -(i * .24 - .7)]);
  const dock = new THREE.Mesh(join([...planks, ...two(s => [[box(.1, .14, L + .8), DARK, s * (half - .15), .01, -(L - .8) / 2], ...range(5).map(i => [rod(.075, 2.6, 8), DARK, s * half, -.55, -(.9 + i * (L - 1.2) / 4)]), ...range(3).map(i => [rod(.06, .8, 8), '#e9dfca', s * half, .5, -(L - .3 - i * 3.8)]), ...range(2).map(i => tube(P(s * half, .78, -(L - .3 - i * 3.8)), P(s * half, .78, -(L - 4.1 - i * 3.8)), .018)('#c9b48a'))]), [box(1.5, .62, .05), '#0b6b3a', half + .9, 1.55, .5], ...[.35, 1.45].map(k => [rod(.035, 1.9, 6), '#8b9094', half + k, .9, .52])]), tinted(.85, 0));
  dock.position.set(px, 0, -py); dock.rotation.y = -Math.atan2(ox, oy); dock.castShadow = dock.receiveShadow = true; scene.add(dock);
  const c = document.createElement('canvas'); c.width = 512; c.height = 212; const g = c.getContext('2d'); g.fillStyle = '#0b6b3a'; g.fillRect(0, 0, 512, 212); g.strokeStyle = '#fff'; g.lineWidth = 7; g.strokeRect(9, 9, 494, 194); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '700 84px Mukta, "Kohinoor Devanagari", sans-serif'; g.fillText('नौका विहार', 256, 104); g.font = '700 50px Mukta, sans-serif'; g.fillText('Boat ride', 256, 172);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const board = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .62), new THREE.MeshStandardMaterial({ map, roughness: .6 })); board.position.set(half + .9, 1.55, .527); const back = board.clone(); back.position.z = .473; back.rotation.y = Math.PI; dock.add(board, back);

  // spray: drops thrown up where the bow cuts the water
  const N = 220, at = new Float32Array(N * 4), drops = range(N).map(() => ({ life: 0 })), geo = new THREE.BufferGeometry(); let next = 0, owed = 0; for (const k of ['position', 'drop']) geo.setAttribute(k, geo.attributes.position ?? new THREE.BufferAttribute(at, 4).setUsage(THREE.DynamicDrawUsage));
  const spray = new THREE.Points(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { hue: sea.foamColor }, vertexShader: 'attribute vec4 drop; varying float a; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; a = drop.w; gl_PointSize = a > 0. ? clamp(46. / -p.z, 1.5, 9.) : 0.; }', fragmentShader: 'varying float a; uniform vec3 hue; void main() { float r = length(gl_PointCoord - .5) * 2.; if (r > 1. || a <= 0.) discard; gl_FragColor = vec4(hue * 1.15, a * (1. - r * r) * .8); }' }));
  spray.frustumCulled = false; spray.renderOrder = 6; scene.add(spray); const HULL = [[2.5, .34, .16], [1.7, .62, .26], [.8, .8, .3], [-.2, .84, .3], [-1.2, .82, .28], [-2.2, .74, .22]];
  return { hidden: [spray], draw(b, dt, ripples) {
    const pose = (o, x, y, h, turn, pitch, roll) => { o.root.position.set(x, level + h, -y); o.root.rotation.set(pitch, turn, -roll); o.flag.rotation.y = Math.sin(clock.value * 3.1 + o.root.position.x) * .3; };
    afloat.value.x = b.x; afloat.value.y = -b.y; pose(mine, b.x, b.y, b.heave, -b.heading, b.pitch, b.roll); mine.engine.rotation.y = b.helm; mine.prop.rotation.z += b.power * dt * 60; others.forEach((o, i) => { const t = clock.value + o.seat; pose(o, BERTHS[i][0], BERTHS[i][1], Math.sin(t * 1.7) * .02, o.turn, Math.sin(t * 1.3) * .008, Math.sin(t * 1.9) * .025); });
    if (b.moored) { ripples.push('boat', []); spray.visible = false; return; }
    const u = Math.max(0, b.u), lift = Math.min(1, u / 7), turn = Math.abs(b.r) * u * .12, wash = Math.min(1, Math.abs(b.power)); ripples.push('boat', HULL.map(([a, r, deep]) => { const [x, y, h] = b.at(a, 0); return [x, y, r, Math.max(0, (deep - h) * (.75 + lift * .3))]; }));
    if (dt) { const churn = dt * 60; for (const side of [-1, 1]) if (u > 1.2) { const [x, y] = b.at(1.5 - lift * .7, side * .82); ripples.froth(x, y, .42, .1 * churn * lift * (1 + side * Math.sign(b.r) * turn)); } const [x, y] = b.at(-3.25, -b.helm * .5); ripples.froth(x + (Math.random() - .5) * .8, y + (Math.random() - .5) * .8, .72, .3 * wash * churn); }
    owed = Math.min(12, owed + Math.max(0, u - 2.8) ** 1.5 * 15 * dt);
    while (owed > 1) { owed--; const side = Math.random() < .5 ? -1 : 1, a = 2.1 - Math.random() * .9, [x, y] = b.at(a, side * (.5 + Math.random() * .25)), c = Math.cos(b.heading), n = Math.sin(b.heading), out = side * (.5 + Math.random() * .28 * u), on = u * (.35 + Math.random() * .3); drops[next++ % N] = { x, y, h: .05, vx: c * out + n * on, vy: c * on - n * out, vh: .7 + Math.random() * .3 * u, life: 1 }; }
    drops.forEach((p, i) => { if (p.life > 0) { p.vh -= 9.8 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.h += p.vh * dt; p.life -= dt * .9; if (p.h < 0) p.life = 0; at.set([p.x, level + p.h, -p.y, p.life], i * 4); } else at[i * 4 + 3] = 0; }); geo.attributes.position.needsUpdate = true; spray.visible = true;
  } };
}
