// How people, cows and dogs look while they move. walk.js decides where they go; the graphics card swings the limbs.
import * as THREE from 'three';
import { cow, dog, tinted } from './street.js';
import { MEN, STRIDE, WOMEN, stills, troupe } from './folk.js';
import { deck } from './plots.js';

const COATS = ['#b98a55', '#c79a63', '#a06a3c', '#2c2622', '#e0d2b8', '#8a6a4a'], HIDES = ['#efe8dc', '#d9cdbb', '#8f8a86', '#a8734a', '#f4f0e8'], PLAIN = ['#f3efe4', '#d9e4ee', '#e6cf9a', '#c9b79a', '#b9c7d6', '#c9744a', '#8b9a72'], SARIS = ['#c8324a', '#d9822b', '#2f7f78', '#7a3f8f', '#e0b52f', '#d4567f', '#3f6fb0'];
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
const moving = (m, code) => { const before = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { before?.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 gait;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + code); }; const key = m.customProgramCacheKey?.() ?? ''; m.customProgramCacheKey = () => key + code; return m; };

export const runs = speed => Math.max(0, Math.min(1, (speed - 2.2) / .9));      // walking 0, running 1
const RIDERS = ['clerk', 'boy', 'clerk', 'farmer', 'boy', 'kurta'];
export function peopleLook(scene, crowd, folk, lite, riders = []) {
  const { clips } = folk, look = troupe(scene, folk, lite ? [2, 10, 40] : [8, 26, 80]), NEAR = lite ? [4, 13] : [8, 26];
  const herd = (model, code, levels) => { const skin = moving(tinted(.85, 0), code), shade = moving(new THREE.MeshDepthMaterial(), code); return levels.map(([cell, n]) => {
    const g = model(cell), gait = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('gait', gait);
    const mesh = new THREE.InstancedMesh(g, skin, n); mesh.customDepthMaterial = shade; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.setColorAt(0, new THREE.Color()); mesh.count = 0; scene.add(mesh); return { mesh, gait, n };
  }); }, cows = herd(cow, MOVE, [[.045, 40], [.075, 130]]), dogs = herd(dog, TROT, [[lite ? .026 : .017, 16], [.036, 60]]), beasts = [...cows, ...dogs], beast = a => a.kind === 'cow' || a.kind === 'dog';
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), size = new THREE.Vector3(), hue = new THREE.Color(), eye = new THREE.Vector3(), ahead = new THREE.Vector3();
  const who = a => { const all = a.kind === 'man' ? MEN : a.kind === 'woman' ? WOMEN : [a.kind], k = a.look * all.length, name = all[Math.floor(k)], hues = DYES[name]; return [name, a.dye ?? hues[Math.floor(k % 1 * hues.length)]]; };
  const [WALK, STEPS] = clips.walk, REACH = lite ? 70 : 140;
  return { meshes: [...look.meshes, ...beasts.map(l => l.mesh)], draw(camera, me) {                          // me: the player on foot, when to be seen
    camera.getWorldDirection(ahead); eye.copy(camera.position); look.clear(); for (const l of beasts) l.mesh.count = 0; const seen = [];
    if (me) { const pace = runs(me.speed); if (me.sit) look.add('boy', 0, me.x, me.h, me.y, me.heading, 1, '#f08a24', clips[me.sit.clip][0]); else if (me.speed > .55) look.add('boy', 0, me.x, me.h, me.y, me.heading, 1, '#f08a24', WALK + me.cycle % 1 * STEPS, clips.run[0] + me.cycle % 1 * clips.run[1], pace); else look.add('boy', 0, me.x, me.h, me.y, me.heading, 1, '#f08a24', WALK + me.cycle % 1 * STEPS, clips.idle[0] + crowd.clock * 3 % clips.idle[1], 1 - me.speed / .55); }
    for (const list of [crowd.list, stills]) for (const a of list) {
      const x = a.x - eye.x, z = -a.y - eye.z, d = Math.hypot(x, z); if (d > (a.kind === 'cow' ? 1e9 : a.kind === 'dog' ? 90 : REACH) || d > 12 && x * ahead.x + z * ahead.z < d * .35) continue;      // too far, or behind the camera
      if (!beast(a)) { seen.push([d, a]); continue; }
      const pack = a.kind === 'dog', [fine, plain] = pack ? dogs : cows, coats = pack ? COATS : HIDES, near = d < (pack ? 14 : 26) && fine.mesh.count < fine.n ? fine : plain, i = near.mesh.count; if (i >= near.n) continue;
      near.mesh.count++; near.mesh.setMatrixAt(i, M.compose(p.set(a.x, deck(a.x, a.y), -a.y), q.setFromAxisAngle(Y, -Math.atan2(a.hx, a.hy)), size.setScalar(a.size)));
      near.mesh.setColorAt(i, hue.set(coats[Math.floor(a.look * coats.length)])); near.gait.setXYZ(i, a.phase, pack ? a.speed > .05 ? Math.min(.8, a.speed * .55) : -a.down : Math.min(.5, a.speed * .55), crowd.clock + a.sway);
    }
    for (const a of riders) {                                 // on motorbikes, scooters, rickshaws and tractors
      const x = a.x - eye.x, z = -a.y - eye.z, d = Math.hypot(x, z); if (d > 12 && x * ahead.x + z * ahead.z < d * .35) continue;
      const k = a.look * RIDERS.length, name = RIDERS[Math.floor(k)], dyes = DYES[name]; look.add(name, d < NEAR[0] ? 0 : d < NEAR[1] ? 1 : 2, a.x, a.h, a.y, a.heading, 1, dyes[Math.floor(k % 1 * dyes.length)], clips[a.clip][0], 0, 0, a.lean);
    }
    for (const [d, a] of seen.sort((a, b) => a[0] - b[0])) {                                          // the nearest get the most detail
      const [name, dye] = who(a), level = d < NEAR[0] ? 0 : d < NEAR[1] ? 1 : 2, sway = a.sway ?? a.look * 50;
      if (a.clip) { const [at, n] = clips[a.clip]; look.add(name, level, a.x, a.h, a.y, a.heading, a.size, dye, at + (n > 1 ? (crowd.clock * 3 + sway) % n : 0)); continue; }
      const stride = folk.people[name].stride * a.size, [at, n] = clips.idle;                         // walk.js counts 1.366 m a cycle; the feet must not slide
      // a sari allows only short, quick steps
      const up = deck(a.x, a.y) + Math.sin(Math.PI * (a.leap ?? 0) / .36) * .2, sari = name === 'mother' || name === 'granny', fast = runs(a.speed) * (sari ? .45 : 1), long = sari ? 1.9 : STRIDE; if (fast) { look.add(name, level, a.x, up, a.y, Math.atan2(a.hx, a.hy), a.size, dye, WALK + a.phase / 6.2832 * 1.366 / long % 1 * STEPS, clips.run[0] + a.phase / 6.2832 * 1.366 / long % 1 * clips.run[1], fast); continue; }
      look.add(name, level, a.x, up, a.y, Math.atan2(a.hx, a.hy), a.size, dye, WALK + a.phase / 6.2832 * 1.366 * a.size / stride % 1 * STEPS, at + (crowd.clock * 3 + sway) % n, 1 - Math.min(1, a.speed / .55));
    }
    look.done(); for (const { mesh, gait } of beasts) { mesh.visible = mesh.count > 0; mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = gait.needsUpdate = true; }
  } };
}
