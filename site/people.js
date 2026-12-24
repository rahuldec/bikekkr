// How people, cows and dogs look while they move. walk.js decides where they go; the graphics card swings the limbs.
import * as THREE from 'three';
import { cow, dog, tinted } from './street.js';
import { BREATH, MEN, STRIDE, WOMEN, stills, troupe } from './folk.js';
import { deck } from './plots.js';

const COATS = ['#a67a4c', '#ac845a', '#96693f', '#b08d66', '#855d39', '#2e2724', '#a67a4c', '#c4b194'], HIDES = ['#efe8dc', '#d9cdbb', '#8f8a86', '#a8734a', '#f4f0e8'], PLAIN = ['#f3efe4', '#d9e4ee', '#e6cf9a', '#c9b79a', '#b9c7d6', '#c9744a', '#8b9a72'], SARIS = ['#c8324a', '#d9822b', '#2f7f78', '#7a3f8f', '#e0b52f', '#d4567f', '#3f6fb0'];
const DYES = { boy: ['#d9e4ee', '#7f9cc4', '#e8dcc0', '#b8574a', '#7a9a86', '#8d92a0'], clerk: ['#e4e4dc', '#b9c7d6', '#c9d2c0', '#d8b89a'], kurta: PLAIN, farmer: ['#f3efe4', '#ece4d2', '#dfe3e2'], elder: PLAIN, bather: ['#e9862a', '#f4f0e6', '#c4283a'], girl: SARIS, mother: SARIS, granny: ['#f0ebe0', '#d8d3e0', '#c9b79a', '#b9c7c0', '#d7a07a'] };
// gait: x step phase, y how big the steps are, z a slow clock for the tail
const MOVE = `float y0 = position.y, ph = gait.x + (position.x > 0. ? 0. : 3.1416) + (position.z > 0. ? 1.6 : 0.), leg = smoothstep(.86, .6, y0) * step(abs(position.z), .82) * step(.05, abs(position.x));
    transformed.z -= sin(ph) * gait.y * max(0., .86 - y0) * leg; transformed.y += max(0., cos(ph)) * gait.y * .16 * smoothstep(.45, 0., y0) * leg;
    transformed.y += (sin(gait.x) * gait.y * .1 + sin(gait.z * .6) * .02) * smoothstep(-.6, -1.2, position.z); transformed.x += sin(gait.z * 1.7) * .16 * smoothstep(1.15, .5, y0) * step(.84, position.z);`;
// the same for a dog, which trots; y below 0 is how far it has lain down
const TROT = `float y0 = position.y, ph = gait.x + (position.x * position.z > 0. ? 0. : 3.1416), leg = smoothstep(.44, .3, y0) * step(.035, abs(position.x)), go = max(0., gait.y), down = max(0., -gait.y);
    transformed.z -= sin(ph) * go * max(0., .44 - y0) * leg; transformed.y += max(0., cos(ph)) * go * .14 * smoothstep(.22, 0., y0) * leg + abs(sin(gait.x)) * go * .03 * (1. - leg);
    transformed.y = mix(transformed.y, y0 < .4 ? y0 * .1 : y0 - .36, down); transformed.z -= down * leg * (.42 - y0) * (position.z < 0. ? .55 : .2);
    transformed.x += sin(gait.z * 9.) * .045 * smoothstep(.58, .76, y0) * step(.2, position.z);`;
// short hair lying back along the body, darker on the back than underneath; too fine to be seen from far away
const FUR = `float hush = smoothstep(11., 2.5, length(vViewPosition)); vec3 f = vFur * vec3(150., 130., 34.), k = floor(f), w = fract(f); w = w * w * (3. - 2. * w);
    #define H(o) fract(sin(dot(k + o, vec3(12.9898, 78.233, 37.719))) * 43758.5453)
    float hair = mix(mix(mix(H(vec3(0.)), H(vec3(1., 0., 0.)), w.x), mix(H(vec3(0., 1., 0.)), H(vec3(1., 1., 0.)), w.x), w.y), mix(mix(H(vec3(0., 0., 1.)), H(vec3(1., 0., 1.)), w.x), mix(H(vec3(0., 1., 1.)), H(vec3(1.)), w.x), w.y), w.z);
    float ax = abs(vFur.x), y = vFur.y + (hair - .5) * .035, z = vFur.z + (hair - .5) * .025;
    float pale = max(smoothstep(.13, .075, y), max(smoothstep(.055, .025, z + .325 + (y - .43) * .42) * smoothstep(.075, .045, ax) * smoothstep(.72, .68, y) * smoothstep(.34, .39, y), max(smoothstep(.73, .718, vFur.y) * smoothstep(-.42, -.46, z) * step(.6, y), smoothstep(.31, .27, z) * step(.78, y) * step(0., z))));
    diffuseColor.rgb = mix(diffuseColor.rgb * mix(1.18, .84, smoothstep(.36, .62, vFur.y)), vec3(.74, .66, .54), pale * .92) * (1. + (hair - .5) * .55 * hush);
    float eye = length(vec2((vFur.y - .777) * 1.25, vFur.z + .461)), nose = smoothstep(-.553, -.561, vFur.z) * smoothstep(.722, .73, vFur.y), lip = smoothstep(.0035, .001, abs(vFur.y - .7235 - (vFur.z + .56) * -.03)) * smoothstep(-.455, -.475, vFur.z);
    diffuseColor.rgb *= 1. - .72 * smoothstep(.019, .011, eye) * step(.022, ax); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.008), vec3(.09, .04, .015), smoothstep(.004, .008, eye)), smoothstep(.0105, .009, eye) * step(.022, ax)); diffuseColor.rgb += .7 * smoothstep(.0028, .0015, length(vec2(vFur.y - .7815, vFur.z + .4635))) * step(.022, ax) * step(-.5, vFur.z);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012), max(nose, lip * .8));`;
const furry = m => { const before = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { before.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFur;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFur = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFur;').replace('#include <color_fragment>', '#include <color_fragment>\n{' + FUR + '}'); }; m.customProgramCacheKey = () => key + 'fur'; return m; };
const moving = (m, code) => { const before = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { before?.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 gait;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + code); }; const key = m.customProgramCacheKey?.() ?? ''; m.customProgramCacheKey = () => key + code; return m; };

export const runs = speed => Math.max(0, Math.min(1, (speed - 2.2) / .9));      // walking 0, running 1
const RIDERS = ['clerk', 'boy', 'clerk', 'farmer', 'boy', 'kurta'];
export function peopleLook(scene, crowd, folk, lite, riders = []) {
  const { clips } = folk, look = troupe(scene, folk, lite ? [2, 10, 40] : [8, 26, 80]), NEAR = lite ? [4, 13] : [8, 26];
  const herd = (model, code, levels, coat = m => m) => { const skin = coat(moving(tinted(.85, 0), code)), shade = moving(new THREE.MeshDepthMaterial(), code); return levels.map(([cell, n]) => {
    const g = model(cell), gait = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('gait', gait);
    const mesh = new THREE.InstancedMesh(g, skin, n); mesh.customDepthMaterial = shade; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.setColorAt(0, new THREE.Color()); mesh.count = 0; scene.add(mesh); return { mesh, gait, n };
  }); }, cows = herd(cow, MOVE, [[.045, 40], [.075, 130]]), dogs = herd(dog, TROT, [[lite ? .022 : .0135, 16], [.03, 60]], furry), beasts = [...cows, ...dogs], beast = a => a.kind === 'cow' || a.kind === 'dog';
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), size = new THREE.Vector3(), hue = new THREE.Color(), eye = new THREE.Vector3(), ahead = new THREE.Vector3();
  const who = a => { const all = a.kind === 'man' ? MEN : a.kind === 'woman' ? WOMEN : [a.kind], k = a.look * all.length, name = all[Math.floor(k)], hues = DYES[name]; return [name, a.dye ?? hues[Math.floor(k % 1 * hues.length)]]; };
  const seat = { k: 0, row: 0, at: 0 }, smooth = k => k * k * (3 - 2 * k);      // the player settling down or getting up
  const [WALK, STEPS] = clips.walk, REACH = lite ? 70 : 140;
  return { meshes: [...look.meshes, ...beasts.map(l => l.mesh)], draw(camera, me) {                          // me: the player on foot, when to be seen
    camera.getWorldDirection(ahead); eye.copy(camera.position); look.clear(); for (const l of beasts) l.mesh.count = 0; const seen = [];
    if (me) { const pace = runs(me.speed); const gone = Math.min(.1, crowd.clock - seat.at); seat.at = crowd.clock; if (me.sit) seat.row = clips[me.sit.clip][0]; seat.k = Math.max(0, Math.min(1, seat.k + gone / (me.sit ? .7 : -.45)));
      if (seat.k) look.add('hero', 0, me.x, me.h, me.y, me.heading, 1, '#ffffff', me.speed > .3 ? WALK + me.cycle % 1 * STEPS : clips.idle[0] + crowd.clock * BREATH % clips.idle[1], seat.row, smooth(seat.k)); else if (me.speed > .55) look.add('hero', 0, me.x, me.h, me.y, me.heading, 1, '#ffffff', WALK + me.cycle % 1 * STEPS, clips.run[0] + me.cycle % 1 * clips.run[1], pace); else look.add('hero', 0, me.x, me.h, me.y, me.heading, 1, '#ffffff', WALK + me.cycle % 1 * STEPS, clips.idle[0] + crowd.clock * BREATH % clips.idle[1], 1 - me.speed / .55); }
    for (const list of [crowd.list, stills]) for (const a of list) {
      if (a.away) continue;
      const x = a.x - eye.x, z = -a.y - eye.z, d = Math.hypot(x, z); if (d > (a.kind === 'cow' ? 1e9 : a.kind === 'dog' ? 90 : REACH) || d > 12 && x * ahead.x + z * ahead.z < d * .35) continue;      // too far, or behind the camera
      if (!beast(a)) { seen.push([d, a]); continue; }
      const pack = a.kind === 'dog', [fine, plain] = pack ? dogs : cows, coats = pack ? COATS : HIDES, near = d < (pack ? 14 : 26) && fine.mesh.count < fine.n ? fine : plain, i = near.mesh.count; if (i >= near.n) continue;
      near.mesh.count++; near.mesh.setMatrixAt(i, M.compose(p.set(a.x, deck(a.x, a.y), -a.y), q.setFromAxisAngle(Y, -Math.atan2(a.hx, a.hy)), size.setScalar(a.size)));
      near.mesh.setColorAt(i, hue.set(coats[Math.floor(a.look * coats.length)])); near.gait.setXYZ(i, a.phase, pack ? a.speed > .05 ? Math.min(.8, a.speed * .55) : -a.down : Math.min(.5, a.speed * .55), crowd.clock + a.sway);
    }
    for (const a of riders) {                                 // on motorbikes, scooters, rickshaws and tractors
      const x = a.x - eye.x, z = -a.y - eye.z, d = Math.hypot(x, z); if (d > 12 && x * ahead.x + z * ahead.z < d * .35) continue;
      const k = a.look * RIDERS.length, dyes = DYES[RIDERS[Math.floor(k)]], [name, dye] = a.kind ? who(a) : [RIDERS[Math.floor(k)], dyes[Math.floor(k % 1 * dyes.length)]]; look.add(name, d < NEAR[0] ? 0 : d < NEAR[1] ? 1 : 2, a.x, a.h, a.y, a.heading, 1, dye, clips[a.clip][0], 0, 0, a.lean);
    }
    for (const [d, a] of seen.sort((a, b) => a[0] - b[0])) {                                          // the nearest get the most detail
      const [name, dye] = who(a), level = d < NEAR[0] ? 0 : d < NEAR[1] ? 1 : 2, sway = a.sway ?? a.look * 50;
      if (a.clip) { const [at, n] = clips[a.clip], to = a.mix?.[1] ? a.mix : null; look.add(name, level, a.x, a.h, a.y, a.heading, a.size, dye, at + (n > 1 ? a.beat !== undefined ? a.beat * n : (crowd.clock * BREATH + sway) % n : 0), to ? clips[to[0]][0] : 0, to ? to[1] : 0); continue; }
      const stride = folk.people[name].stride * a.size, [at, n] = clips.idle;                         // walk.js counts 1.366 m a cycle; the feet must not slide
      // a sari allows only short, quick steps
      const up = deck(a.x, a.y) + Math.sin(Math.PI * (a.leap ?? 0) / .36) * .2, sari = name === 'mother' || name === 'granny', fast = runs(a.speed) * (sari ? .45 : 1), long = sari ? 1.9 : STRIDE; if (fast) { look.add(name, level, a.x, up, a.y, Math.atan2(a.hx, a.hy), a.size, dye, WALK + a.phase / 6.2832 * 1.366 / long % 1 * STEPS, clips.run[0] + a.phase / 6.2832 * 1.366 / long % 1 * clips.run[1], fast); continue; }
      if (a.hail && a.speed < .1) { look.add(name, level, a.x, up, a.y, Math.atan2(a.hx, a.hy), a.size, dye, at + (crowd.clock * BREATH + sway) % n, clips.jai[0], .55 + .45 * Math.sin(crowd.clock * 5)); continue; }      // waving for a lift
      look.add(name, level, a.x, up, a.y, Math.atan2(a.hx, a.hy), a.size, dye, WALK + a.phase / 6.2832 * 1.366 * a.size / stride % 1 * STEPS, at + (crowd.clock * BREATH + sway) % n, 1 - Math.min(1, a.speed / .55));
    }
    look.done(); for (const { mesh, gait } of beasts) { mesh.visible = mesh.count > 0; mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = gait.needsUpdate = true; }
  } };
}
