// The evening aarti on the island's east ghat: priests swinging lamps in step, the people who came, and lamps sent out over the water. It runs in rounds of 65 seconds.
import * as THREE from 'three';
import { clock } from './look.js';
import { stills } from './folk.js';
import { shine } from './night.js';
import { ROUND, moment } from './motion.js';
import { tinted } from './street.js';

const PI = Math.PI, range = n => [...Array(n).keys()], BRASS = '#c9932e', DARK = '#8a5f1c', MARIGOLD = ['#f0a21e', '#e8701e'];

export function aarti(scene, { join, box, rod, ball, lathe, scatter, walls, lite }, { here, along }) {
  let seed = 41; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, STAGE = [-6.9, -4.2, 4.2, 6.9], Z = 1.15, HIGH = .4, mine = [], facing = -along;
  const inside = a => { const [ox, oy] = here(0, 0), [ux, uy] = here(1, 0), [vx, vy] = here(0, 1), dx = a.x - ox, dy = a.y - oy, x = dx * (ux - ox) + dy * (uy - oy), z = dx * (vx - ox) + dy * (vy - oy); return Math.abs(x) < 10.5 && z > -1 && z < 9; };
  for (let i = stills.length; i--;) if (inside(stills[i])) stills.splice(i, 1);      // whoever sat here before makes room
  const person = (kind, clip, x, z, more = {}) => { const [px, py] = here(x, z), a = { kind, clip, x: px, y: py, h: 0, heading: facing, size: .95 + rnd() * .1, look: rnd(), ...more }; stills.push(a); mine.push(a); return a; };
  const priests = STAGE.map(x => person('kurta', 'arti', x, Z, { h: HIGH + .03, size: 1.02, dye: '#e07f22', beat: 0 })), standing = [];
  for (const [z, clip] of [[3.9, 'floorpray'], [4.8, 'floor'], [6.1, 'clap'], [7.1, 'clap']]) for (let x = -8.8; x <= 8.8; x += clip === 'clap' ? .85 : 1.05) {
    if (Math.abs(x) < 1.4 || rnd() < (lite ? .6 : .3)) continue; const kind = rnd() < .5 ? 'man' : 'woman', u = x + (rnd() - .5) * .35, a = person(kind, clip === 'clap' && rnd() < .22 ? 'pray' : clip, u, z + (rnd() - .5) * .35, { heading: facing - Math.atan2(u * .5, 9) + (rnd() - .5) * .2, off: rnd() * .12 }); if (clip === 'clap') standing.push(a);
  }
  // low stages under saffron cloth with marigold strings, a pot and a plate on each, and two lamp towers
  const cloth = join([[box(2.3, HIGH, 1.9), '#c8541a', 0, HIGH / 2], [box(2.34, .07, 1.94), '#e0a527', 0, HIGH - .035], [box(2.2, .02, 1.8), '#a3281f', 0, HIGH + .01], ...[-.98, .98].flatMap(z => range(27).map(i => [ball(.045, 6, 4), MARIGOLD[i % 2], -1.12 + i * .086, HIGH - .1 - Math.abs(Math.sin(i * PI / 6.5)) * .11, z])),
    [lathe([[0, 0], [.09, .02], [.12, .1], [.06, .18], [.09, .22], [0, .22]], 12), BRASS, .85, HIGH, -.6], [ball(.075, 8, 6), '#6b4a22', .85, HIGH + .27, -.6], [lathe([[0, 0], [.17, .01], [.19, .04]], 14), BRASS, -.8, HIGH + .01, -.6], ...range(7).map(i => [ball(.03, 6, 4), MARIGOLD[i % 2], -.8 + Math.cos(i) * .1, HIGH + .05, -.6 + Math.sin(i) * .1])]);
  scatter(cloth, STAGE.map(x => [...here(x, Z), 0, along, 1]), 60, 260, tinted(.75, .08));
  const TOWERS = [-8.9, 8.9], RINGS = range(7).map(i => [.62 + i * .3, .34 - i * .035, 10 - i]), tower = join([[lathe([[.34, 0], [.36, .08], [.2, .16], [.1, .34], [.05, .5]], 16), BRASS], [rod(.035, 2.5, 8), DARK, 0, 1.45], ...RINGS.map(([y, r]) => [lathe([[.03, -.05], [r, 0], [r + .02, .04], [r - .02, .02], [.03, 0]], 18), BRASS, 0, y]), [lathe([[.05, 0], [.09, .1], [0, .3]], 10), BRASS, 0, 2.65]]);
  scatter(tower, TOWERS.map(x => [...here(x, 1.6), 0, 0, 1]), 60, 260, tinted(.35, .7));
  for (const [x, w, z, d] of [...STAGE.map(x => [x, 1.15, Z, .95]), ...TOWERS.map(x => [x, .3, 1.6, .3])]) for (const s of [-1, 1]) { walls.add(...here(x - w, z + s * d), ...here(x + w, z + s * d)); walls.add(...here(x + s * w, z - d), ...here(x + s * w, z + d)); }
  for (const s of [-1, 1]) { walls.add(...here(s * 1.5, 7.9), ...here(s * 9.3, 7.9)); walls.add(...here(s * 9.3, 3.3), ...here(s * 9.3, 7.9)); }      // the way in is down the middle
  for (const x of [...STAGE, 0]) shine(...here(x, x ? .6 : -3.2), 2.3, '#ff9038', 1.05, 9, 0); for (const x of TOWERS) shine(...here(x, 1.6), 1.8, '#ff9038', 1.2, 8, 0);

  // the lamp in a priest's hand: five brass dishes, smaller towards the top, a flame at every wick
  const TIERS = [[.13, .175, lite ? 5 : 9], [.215, .145, lite ? 4 : 7], [.295, .115, lite ? 3 : 6], [.37, .08, 3], [.45, .03, 1]], wicks = TIERS.flatMap(([y, r, n]) => range(n).map(i => [Math.cos(i / n * 2 * PI + y * 9) * (r - .012) * (n > 1), y + .035, Math.sin(i / n * 2 * PI + y * 9) * (r - .012) * (n > 1)]));
  const brass = new THREE.InstancedMesh(join([[rod(.017, .5, 8), DARK, 0, .2], [ball(.032, 8, 6), BRASS, 0, -.06], ...TIERS.map(([y, r]) => [lathe([[.018, -.03], [r * .6, -.012], [r, .012], [r + .008, .028], [r - .01, .016], [.018, 0]], 16), BRASS, 0, y])]), tinted(.3, .75), STAGE.length); brass.castShadow = true; brass.frustumCulled = false; scene.add(brass);
  const still = TOWERS.flatMap(x => RINGS.flatMap(([y, r, n]) => range(n).map(i => { const [px, py] = here(x, 1.6), a = i / n * 2 * PI + y; return [px + Math.cos(a) * r, y + .08, -py + Math.sin(a) * r]; }))), N = STAGE.length * wicks.length + still.length;
  const quad = new THREE.InstancedBufferGeometry(), at = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage), blow = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2).setUsage(THREE.DynamicDrawUsage); quad.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)); quad.setIndex([0, 1, 2, 2, 1, 3]); quad.setAttribute('at', at); quad.setAttribute('blow', blow); quad.instanceCount = N;
  still.forEach((p, i) => at.setXYZW(STAGE.length * wicks.length + i, ...p, .085));
  const flames = new THREE.Mesh(quad, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { clock }, vertexShader: `attribute vec4 at; attribute vec2 blow; uniform float clock; varying vec2 q; varying float s; void main() {
      s = fract(sin(dot(at.xz, vec2(3.1, 7.7)) * .001 + float(gl_InstanceID) * 1.71) * 437.5); q = position.xy; float tall = at.w * (1. + .22 * sin(clock * (9. + s * 5.) + s * 40.) + .12 * sin(clock * 23. + s * 90.)), y = position.y; vec3 p = at.xyz, side = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0]));
      p += side * position.x * at.w * .36; p.y += y * tall * 1.35 - at.w * .1; p.xz -= blow * y * y * .055; p.x += sin(clock * 6. + s * 30.) * y * y * at.w * .12; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: 'varying vec2 q; varying float s; void main() { float y = q.y, w = sqrt(max(0., y * 1.02)) * (1. - y) * 1.75 + .02, d = abs(q.x) / w, a = smoothstep(1., .35, d) * smoothstep(0., .1, y) * smoothstep(1., .72, y); if (a < .01) discard; vec3 c = mix(vec3(3.6, 1.05, .12), vec3(5.2, 3.3, 1.1), smoothstep(.8, .1, d) * smoothstep(.85, .2, y)); gl_FragColor = vec4(c * a, 1.); }' }));
  flames.frustumCulled = false; flames.renderOrder = 8; scene.add(flames);
  // incense: worked out by the graphics card alone, puffs that rise, spread and thin out
  const M = lite ? 0 : 54, puffs = new THREE.BufferGeometry(), from = range(M).flatMap(i => { const [x, y] = here(STAGE[i % STAGE.length] + (rnd() - .5) * .8, Z - .3); return [x, HIGH + 1.3, -y]; }); puffs.setAttribute('position', new THREE.Float32BufferAttribute(from, 3)); puffs.setAttribute('seed', new THREE.Float32BufferAttribute(range(M).map(i => i / M * 6 % 1 + rnd() * .1), 1));
  const tall = { value: 900 }, smoke = new THREE.Points(puffs, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { clock, tall, hue: { value: new THREE.Color('#d9a87c') } }, vertexShader: 'attribute float seed; uniform float clock, tall; varying float a; void main() { float t = fract(clock / 8. + seed); vec3 p = position; p.y += t * 3.6; p.x += sin(t * 5. + seed * 30.) * .35 * t + t * t * .9; p.z += cos(t * 4. + seed * 50.) * .3 * t; a = smoothstep(0., .15, t) * (1. - t) * (1. - t); vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; float d = -v.z; a *= smoothstep(1., 4., d); gl_PointSize = min(420., (.35 + t * 1.5) * tall / max(.5, d)); }', fragmentShader: 'varying float a; uniform vec3 hue; void main() { float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(hue, a * .2 * pow(max(0., 1. - r), 1.6)); }' }));
  smoke.frustumCulled = false; smoke.renderOrder = 9; scene.add(smoke);

  let t = 0, on = null, send = 0; const q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), was = STAGE.map(() => new THREE.Vector3()), one = new THREE.Vector3(1, 1, 1), m = new THREE.Matrix4(), [ox, oy] = here(0, 0), out = here(0, -1).map((v, i) => v - [ox, oy][i]);
  const float = (lamps, z, wait) => { const x = (rnd() < .5 ? -1 : 1) * (3.2 + rnd() * 17); lamps.float(...here(x, z), out, wait, 70 + rnd() * 50); };
  return {
    meshes: [smoke], place: here(0, 5.4), heading: facing, get on() { return !!on; }, get time() { return t; },
    // lit: evening or night; me: the player; track: where the hand of a priest is through one circle; lamps: the ones on the water; call: a sound, at a place
    update(dt, lit, me, track, lamps, height, dark, call) {
      const d = Math.hypot(me.x - ox, me.y - oy);
      if (lit !== on) { on = lit; for (const a of mine) a.away = !on; brass.visible = flames.visible = smoke.visible = on; if (on) for (const i of range(lite ? 24 : 46)) float(lamps, -4.5 - rnd() * 18, 0); else for (const l of lamps.list) l.life = Math.min(l.life, l.age + 4); }
      if (!on) return; const before = t % ROUND; t += dt; const now = t % ROUND, { lap, turn, hail } = moment(t);
      if (now < before || !before) call('jai', ox, oy); if (before < 2 && now >= 2) call('shankh', ox, oy);
      if (d < 140 && (send -= dt) < 0) { send = 2.4; float(lamps, -4.2 - rnd() * 1.5, 0); }
      for (const a of standing) { a.beat = (t / 1.25 + a.off) % 1; a.mix = ['jai', hail]; }
      if (d > 260) return; const n = track.length / 3 - 1, f = lap * n, i = Math.floor(f), k = f - i;
      priests.forEach((a, j) => {
        a.beat = lap; a.heading = facing + turn; const [x, y, z] = [0, 1, 2].map(c => (track[i * 3 + c] * (1 - k) + track[i * 3 + 3 + c] * k) * a.size); q.setFromAxisAngle(Y, PI - a.heading); p.set(x, y, z).applyQuaternion(q); p.x += a.x; p.y += a.h; p.z -= a.y; brass.setMatrixAt(j, m.compose(p, q, one));
        const u = dt ? Math.max(-3, Math.min(3, (p.x - was[j].x) / dt)) : 0, v = dt ? Math.max(-3, Math.min(3, (p.z - was[j].z) / dt)) : 0; was[j].copy(p); wicks.forEach(([wx, wy, wz], w) => { const o = j * wicks.length + w; at.setXYZW(o, p.x + wx, p.y + wy, p.z + wz, .1); blow.setXY(o, u, v); });
      });
      brass.instanceMatrix.needsUpdate = at.needsUpdate = blow.needsUpdate = true; tall.value = height; smoke.material.uniforms.hue.value.set(dark ? '#5a3a24' : '#d9a87c');
    } };
}
