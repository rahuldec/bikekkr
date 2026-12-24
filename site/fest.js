// The Gita Mahotsav: a stage with dancers, a crowd before it, a lane of stalls, a big wheel, and fireworks over the water in the evening. Stalls, stage and people are invented.
import * as THREE from 'three';
import { clock, dark } from './look.js';
import { shine } from './night.js';
import { fair, FEST } from './plots.js';
import { stills } from './folk.js';
import { tinted } from './street.js';
import { written } from './sarovar.js';

const PI = Math.PI, T = '#ffffff', range = n => [...Array(n).keys()], WOOD = '#7a5232', STEEL = '#8d9397';
const HUES = ['#d8432f', '#e88a1a', '#2f7f78', '#7a3f8f', '#2f62b0', '#d4a01c'], WARES = ['मिठाई', 'हस्तशिल्प', 'गीता पुस्तकें', 'खिलौने', 'चूड़ियाँ', 'गरम जलेबी'];
const RISE = 1.15, STAGE = { u: -64, h: 1.2, deep: 8, wide: 13 }, WHEEL = { u: 61, v: 4.5, r: 7.2, hub: 8.6, cabins: 12 };

export function fest(scene, { join, box, rod, ball, tube, scatter, place, walls, lite }) {
  let seed = 23; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, A = FEST.turn, facing = PI / 2 - A;      // facing: the way someone looks who faces east along the lane
  const lit = [], glowing = (mesh, much) => { mesh.material.emissive = new THREE.Color('#ffffff'); mesh.material.emissiveMap = mesh.material.map; lit.push([mesh.material, much]); return mesh; };
  const block = (u0, v0, u1, v1) => { const c = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(p => fair(...p)); c.forEach((p, i) => walls.add(...p, ...c[(i + 1) % 4])); };
  const board = (mesh, u, v, h, turn) => { const [x, y] = fair(u, v); mesh.position.set(x, h, -y); mesh.rotation.y = turn; scene.add(mesh); return mesh; };

  // the stage: its front faces east, down the lane (-z of the model)
  const { u: SU, h: SH, deep, wide } = STAGE, [sx, sy] = fair(SU, 0), post = (x, z) => [box(.35, 7.4, .35), STEEL, x, 3.7, z];
  place(join([[box(wide, SH, deep), '#7c1f2a', 0, SH / 2], [box(wide + .1, .1, deep + .1), '#b98a3a', 0, SH - .02], [box(wide - .3, .04, deep - .3), '#a32a24', 0, SH + .02], ...range(3).map(i => [box(2.4, .4 * (3 - i) - .02, .4), '#5d4030', wide / 2 - 2, .2 * (3 - i), -deep / 2 - .2 - i * .4]),
    ...[-1, 1].flatMap(s => [post(s * wide / 2, deep / 2 - .3), post(s * wide / 2, -deep / 2 + .3), [box(.3, .3, deep), STEEL, s * wide / 2, 7.3], [box(1.1, 2.2, 1), '#17181b', s * (wide / 2 + 1), 1.1, -deep / 2 + .6], [box(1, 1.8, .9), '#17181b', s * (wide / 2 + 1), 3.2, -deep / 2 + .6]]), [box(wide, .35, .35), STEEL, 0, 7.3, -deep / 2 + .3], [box(wide, .35, .35), STEEL, 0, 7.3, deep / 2 - .3],
    ...range(9).map(i => [rod(.13, .3, 10), i % 2 ? '#ffd27a' : '#ff8a5c', -wide / 2 + .9 + i * (wide - 1.8) / 8, 7, -deep / 2 + .2]), ...range(40).map(i => [ball(.09, 6, 4), i % 2 ? '#f0b21e' : '#e8701e', -wide / 2 + .15 + i * (wide - .3) / 39, SH - .16 - Math.abs(Math.sin(i * PI / 6)) * .2, -deep / 2 - .1])]), sx, sy, 0, A - PI / 2);
  const screen = glowing(written(wide - 1, 5.2, '#2a0f3a', (g, w, h) => {
    const f = g.createRadialGradient(w / 2, h * .55, 20, w / 2, h * .55, w * .6); f.addColorStop(0, '#f39a2c'); f.addColorStop(.5, '#a02a4e'); f.addColorStop(1, '#2a0f3a'); g.fillStyle = f; g.fillRect(0, 0, w, h);
    g.save(); g.translate(w / 2, h * .5); g.strokeStyle = '#ffd98a55'; g.lineWidth = 16; g.beginPath(); g.arc(0, 0, h * .43, 0, 7); g.stroke(); g.lineWidth = 8; for (const i of range(24)) { g.rotate(PI / 12); g.beginPath(); g.moveTo(0, h * .1); g.lineTo(0, h * .42); g.stroke(); } g.restore();      // a chariot wheel
    g.shadowColor = '#000a'; g.shadowBlur = 12; for (const [s, y, px, hex] of [['अन्तर्राष्ट्रीय', .2, 62, '#fff3d6'], ['गीता महोत्सव', .48, 158, '#ffe14d'], ['कुरुक्षेत्र', .76, 78, '#ffffff']]) { g.fillStyle = hex; g.font = `700 ${px}px Mukta, "Kohinoor Devanagari", sans-serif`; g.fillText(s, w / 2, h * y, w * .94); } }), .85); board(screen, SU - deep / 2 + .5, 0, SH + 3.1, A + PI / 2);
  block(SU - deep / 2, -wide / 2 - 1.6, SU + deep / 2, wide / 2 + 1.6); for (const v of [-5, 0, 5]) shine(...fair(SU + 1, v), 5.6, ['#ff7ad0', '#ffc060', '#7ab8ff'][(v + 5) / 5], 2.4, 11, .7);

  const mine = [], person = (kind, clip, u, v, more = {}) => { const [x, y] = fair(u, v), a = { kind, clip, x, y, h: 0, heading: facing, size: .95 + rnd() * .1, look: rnd(), ...more }; stills.push(a); mine.push(a); return a; };
  const dancers = range(8).map(i => person('woman', 'clap', SU, 0, { h: SH + .04, look: .02 + (i % 2) * .34, dye: HUES[i % 6], beat: 0, turn: i / 8 * 2 * PI })), drummers = [-1, 1].map(s => person('man', 'clap', SU - 1.5, s * 5, { h: SH + .04, dye: '#e07f22', beat: 0 })), crowd = [];
  for (let r = 0; r < 11; r++) for (let v = -9.5; v <= 9.5; v += r < 5 ? 1.05 : .9) {
    if (Math.abs(v) < 1.1 || rnd() < (lite ? .72 : .34)) continue; const floor = r < 5, u = SU + 9.5 + r * 1.15 + (rnd() - .5) * .4, a = person(rnd() < .55 ? 'man' : 'woman', floor ? 'floor' : rnd() < .7 ? 'clap' : 'idle', u, v + (rnd() - .5) * .35, { heading: facing + PI + Math.atan2(v * .7, u - SU) + (rnd() - .5) * .2 }); if (a.clip === 'clap') { a.off = rnd() * .2; crowd.push(a); }      // the way in is down the middle
  }

  // the stalls: two rows facing each other, a gap in the north one for the gate
  const spots = []; for (let i = 0; i < 13; i++) { const u = -34 + i * 6.6; if (u > 51) break; spots.push([u, -10.5, A]); if (Math.abs(u - 19) > 5) spots.push([u, 10.2, A + PI]); }
  const items = spots.map(([u, v, turn], i) => [...fair(u, v), 0, turn, 1, HUES[(i * 5) % 6]]), top = new THREE.ConeGeometry(2.75, 1.15, 4, 1).rotateY(PI / 4), frame = [[top, T, 0, 3.15, 0, [1, 1, .82]], [box(3.9, .34, .04), T, 0, 2.5, -1.6], ...[-1.8, 1.8].flatMap(x => [-1.5, 1.5].map(z => [rod(.04, 2.7, 6), STEEL, x, 1.35, z])), [box(3.7, 1.9, .04), '#d9c9a8', 0, 1.7, 1.5], [box(3.5, .08, .95), WOOD, 0, .9, -1.05], [box(3.5, .85, .04), T, 0, .46, -1.5]];
  const goods = [range(18).map(i => [ball(.13, 7, 5), ['#e8a02a', '#f3e6cf', '#c8682a'][Math.floor(i / 6)], -1.35 + (i % 6) * .2 + Math.floor(i / 6) * .95, 1.02 + (i % 2) * .1, -1.05 + (i % 3) * .12]),
    range(12).map(i => [box(.24, .3 + (i % 3) * .1, .2), HUES[i % 6], -1.4 + i * .255, 1.1, -1.05]), range(16).map(i => [box(.3, .05, .22), ['#c5281c', '#e8b23c', '#1f5fa8', '#efe6d2'][i % 4], -1.3 + Math.floor(i / 4) * .85, .97 + (i % 4) * .055, -1.05, [1, 1, 1], [0, i * .5, 0]]),
    range(14).map(i => [new THREE.TorusGeometry(.11, .028, 5, 12), HUES[i % 6], -1.4 + i * .215, 1.07, -1.1, [1, 1, 1], [0, .5, 0]])];
  goods.forEach((g, k) => scatter(join([...frame, ...g]), items.filter((_, i) => i % 4 === k), 90, 330, tinted(.8, 0)));
  WARES.forEach((text, k) => { const list = spots.filter((_, i) => i % 6 === k); if (!list.length) return; const sign = glowing(written(3, .62, HUES[(k * 5 + 2) % 6], (g, w, h) => { g.fillStyle = '#fff'; g.font = '700 140px Mukta, "Kohinoor Devanagari", sans-serif'; g.fillText(text, w / 2, h * .54, w * .9); }), .5); sign.geometry.rotateY(PI); scatter(sign.geometry, list.map(([u, v, turn]) => [...fair(u, v + (v < 0 ? 1.68 : -1.68)), 2.95, turn, 1]), 90, 200, sign.material); });
  spots.forEach(([u, v], i) => { const s = Math.sign(v); block(u - 1.9, v - 1.6, u + 1.9, v + 1.6); person(i % 3 ? 'man' : 'woman', 'idle', u, v + s * .3, { heading: s > 0 ? PI - A : -A }); if (!lite || i % 2) shine(...fair(u, v - s * 1.2), 2.3, '#ffcf8a', 1.25, 7, .35); });
  // strings of bulbs across the lane
  for (let u = -36; u <= 50; u += lite ? 12 : 6) for (let k = 0; k <= 12; k++) { const t = k / 12; shine(...fair(u + t * 3, -8.6 + t * 17), 4.7 - Math.sin(t * PI) * .9, ['#ffd27a', '#ff7a5c', '#8fd0ff'][k % 3], 0, 1, .2); }
  scatter(join([[rod(.05, 4.8, 6), STEEL, 0, 2.4]]), range(15).flatMap(i => [[...fair(-36 + i * 6, -8.6), 0, 0, 1], [...fair(-33 + i * 6, 8.4), 0, 0, 1]]), 90, 200);

  { const [x, y] = fair(4, 0), [u, v] = fair(19, 7); const mat = join([[box(118, .03, 3), '#9c2a24', 0, .02], ...[-1.42, 1.42].map(z => [box(118, .034, .12), '#d9a53a', 0, .02, z])]); place(mat, x, y, 0, A); place(join([[box(5, .028, 11), '#9c2a24', 0, .02]]), u, v, 0, A); }      // red matting down the lane and in from the gate
  // the gate, on the road side
  const [gx, gy] = fair(19, 12), half = 3.6; place(join([...[-1, 1].flatMap(s => [[box(.9, 5, .9), '#e07f22', s * half, 2.5], [box(1.1, .3, 1.1), '#f3e2b8', s * half, 5.1], [ball(.4, 12, 8), '#e8b23c', s * half, 5.6]]), [box(half * 2 + .9, 1.3, .3), '#7c1f2a', 0, 5]]), gx, gy, 0, A);
  for (const s of [-1, 1]) { block(19 + s * half - .5, 11.5, 19 + s * half + .5, 12.5); const m = glowing(written(half * 2, 1.05, '#7c1f2a', (g, w, h) => { g.fillStyle = '#ffe14d'; g.font = '700 128px Mukta, "Kohinoor Devanagari", sans-serif'; g.fillText('गीता महोत्सव', w / 2, h * .54); }), .6); board(m, 19, 12 + s * .17, 5, A + (s > 0 ? PI : 0)); }

  // the big wheel: turns all day
  const { u: WU, v: WV, r: WR, hub, cabins } = WHEEL, [wx, wy] = fair(WU, WV), wheel = new THREE.Group(), ring = r => new THREE.TorusGeometry(r, .06, 5, 40); wheel.position.set(wx, hub, -wy); wheel.rotation.y = A; scene.add(wheel);
  const spokes = range(cabins).map(i => i / cabins * 2 * PI), turning = new THREE.Mesh(join([-.75, .75].flatMap(z => [[ring(WR), '#d8432f', 0, 0, z], [ring(WR * .55), '#e8b23c', 0, 0, z], ...spokes.map(a => [box(WR, .06, .06), '#e9e6da', Math.cos(a) * WR / 2, Math.sin(a) * WR / 2, z, [1, 1, 1], [0, 0, a]])]).concat([[rod(.22, 2.2, 12), STEEL, 0, 0, 0, [1, 1, 1], [PI / 2, 0, 0]]])), tinted(.6, .1)); turning.castShadow = true; wheel.add(turning);
  const lights = new THREE.InstancedMesh(new THREE.SphereGeometry(.09, 6, 5), new THREE.MeshBasicMaterial(), cabins * 6), M = new THREE.Matrix4(), hue = new THREE.Color(); for (let i = 0; i < cabins * 6; i++) { const a = i / cabins / 6 * 2 * PI, s = i % 2 ? .82 : -.82; lights.setMatrixAt(i, M.makeTranslation(Math.cos(a) * WR, Math.sin(a) * WR, s)); lights.setColorAt(i, hue.set(['#ffb03a', '#ff4a5c', '#5ab4ff'][i % 3]).multiplyScalar(3)); } turning.add(lights);
  const cars = new THREE.InstancedMesh(join([[box(1.1, .5, 1), T, 0, -1.25], [box(1.2, .06, 1.1), T, 0, -.1], ...[-.5, .5].flatMap(x => [-.45, .45].map(z => [rod(.025, 1.1, 5), STEEL, x, -.65, z]))]), tinted(.6, .1), cabins); range(cabins).forEach(i => cars.setColorAt(i, hue.set(HUES[i % 6]))); cars.castShadow = true; cars.frustumCulled = lights.frustumCulled = false; wheel.add(cars);
  place(join([-1.2, 1.2].flatMap(z => [-1, 1].map(s => tube(new THREE.Vector3(s * 3.6, 0, z), new THREE.Vector3(0, hub, z), .13)(STEEL)))), wx, wy, 0, A); for (const s of [-1, 1]) block(WU + s * 3.6 - .3, WV - 1.6, WU + s * 3.6 + .3, WV + 1.6);

  // fireworks: every spark is worked out by the graphics card from when and where its shell went up
  const SHELLS = 12, EACH = lite ? 110 : 260, N = SHELLS * EACH, dirs = [], ids = []; for (let i = 0; i < N; i++) { const z = rnd() * 2 - 1, a = rnd() * 2 * PI, r = Math.sqrt(1 - z * z), k = .72 + rnd() * .28; dirs.push(r * Math.cos(a) * k, z * k, r * Math.sin(a) * k); ids.push(Math.floor(i / EACH), i % EACH / EACH); }
  const sky = new THREE.BufferGeometry(); sky.setAttribute('position', new THREE.Float32BufferAttribute(dirs, 3)); sky.setAttribute('id', new THREE.Float32BufferAttribute(ids, 2));
  const at = range(SHELLS).map(() => new THREE.Vector4(0, 0, 0, -99)), paint = range(SHELLS).map(() => new THREE.Vector4()), tall = { value: 900 };
  const sparks = new THREE.Points(sky, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { clock, at: { value: at }, paint: { value: paint }, tall }, vertexShader: `attribute vec2 id; uniform float clock, tall; uniform vec4 at[${SHELLS}], paint[${SHELLS}]; varying vec4 c; void main() {
      vec4 s = at[int(id.x + .5)], h = paint[int(id.x + .5)]; float t = clock - s.w, b = t - ${RISE.toFixed(2)}; vec3 p; float a, size;
      if (b < 0.) { float k = clamp(t / ${RISE.toFixed(2)} - id.y * .12, 0., 1.); p = vec3(s.x, s.y * (1. - (1. - k) * (1. - k)), s.z); a = step(0., t) * step(id.y, .3) * (1. - id.y * 3.) * .8; size = .5; c = vec4(1.6, 1.1, .5, a); }
      else { p = s.xyz + position * h.w * (1. - exp(-b * 1.9)); p.y -= b * b * 1.5; a = step(b, 3.4) * pow(max(0., 1. - b / 3.4), 1.3); a *= mix(1., step(.45, fract(sin(id.y * 913. + floor(clock * 14.)) * 437.)), smoothstep(1.2, 2., b)); size = 1.5; c = vec4(mix(vec3(3.2), h.rgb * 2.4, smoothstep(0., .35, b)), a); }
      vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = a > 0. ? clamp(size * tall / max(1., -v.z), 2., 34.) : 0.; }`, fragmentShader: 'varying vec4 c; void main() { float r = length(gl_PointCoord - .5) * 2.; if (c.a < .01 || r > 1.) discard; float k = c.a * (1. - r) * (1. - r); gl_FragColor = vec4(c.rgb * k * 1.8, min(1., k * 1.5)); }' }));
  sparks.frustumCulled = false; sparks.renderOrder = 21; scene.add(sparks);
  const queue = [], bangs = [], GLOW = ['#ff5a3c', '#ffc23c', '#5ad0ff', '#ff6ad0', '#8aff7a', '#fff0c8']; let next = 0, wait = 4, t = 0;
  const show = (n, x, y, spread) => { for (let i = 0; i < n; i++) queue.push([t + i * .75 + Math.random() * .5, x + (Math.random() - .5) * spread, y + (Math.random() - .5) * spread * .4]); };
  const [ox, oy] = fair(-5, 0), over = fair(-140, -20);      // behind the stage, so the crowd has them in front
  return {
    place: fair(-34, 0), heading: facing + PI, middle: [ox, oy], fireworks: show, get flying() { return queue.length > 0 || clock.value - Math.max(...at.map(a => a.w)) < 4; },
    // evening: lamps, dancing and fireworks; me: the player; bang(x, y): a shell has just been heard
    update(dt, evening, me, height, bang) {
      t += dt; tall.value = height; const d = Math.hypot(me.x - ox, me.y - oy), near = d < 260;
      if (near) { const a = t * .22; turning.rotation.z = a; spokes.forEach((s, i) => cars.setMatrixAt(i, M.makeTranslation(Math.cos(s + a) * WR, Math.sin(s + a) * WR, 0))); cars.instanceMatrix.needsUpdate = true; }
      if (lights.visible !== evening) { lights.visible = evening; } for (const [m, much] of lit) m.emissiveIntensity = evening ? much : much * .15;
      for (const a of [...dancers, ...drummers, ...crowd]) a.away = !evening;
      if (near && evening) {
        for (const a of dancers) { const w = a.turn + t * .45, r = 2.5 + Math.sin(t * .8) * .35; [a.x, a.y] = fair(SU - .4 + Math.cos(w) * r * .95, Math.sin(w) * r); a.heading = facing - w + Math.sin(t * 1.6 + a.turn) * .9 + (t * .45 % (2 * PI) < 1.2 ? t * 5 : 0); a.beat = t / 1.08 % 1; a.h = SH + .04 + Math.abs(Math.sin(t * 5.8)) * .05; }
        for (const a of drummers) a.beat = t / .54 % 1; for (const a of crowd) { a.beat = (t / 1.08 + a.off) % 1; a.mix = ['jai', Math.max(0, Math.sin(t * .35 + a.off * 9)) ** 6]; }
        if ((wait -= dt) < 0) { wait = 42; show(lite ? 9 : 16, ...over, 90); }
      }
      while (queue.length && queue[0][0] <= t) { const [, x, y] = queue.shift(), i = next++ % SHELLS; at[i].set(x, 34 + Math.random() * 30, -y, clock.value); const c = hue.set(GLOW[Math.floor(Math.random() * 6)]); paint[i].set(c.r, c.g, c.b, 15 + Math.random() * 13); bangs.push([t + RISE + Math.hypot(x - me.x, y - me.y) / 340, x, y]); }      // sound comes after the light
      for (let i = bangs.length; i--;) if (bangs[i][0] <= t) { bang(bangs[i][1], bangs[i][2]); bangs.splice(i, 1); }
      sparks.visible = this.flying;
    } };
}
