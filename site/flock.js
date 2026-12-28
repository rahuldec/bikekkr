// Birds that take off when someone comes too close, circle over the water and come back to their places: the geese on the float line, the pigeons on the ghat. And those that are always in the air: parakeets and kites.
import * as THREE from 'three';
import { clock } from './look.js';
import { sculpt, tinted } from './street.js';

const T = '#ffffff', NONE = new THREE.Matrix4().makeScale(0, 0, 0), both = l => l.flatMap(([c, x, y, z, r, a, b, d, e]) => [[c, x, y, z, r, a, b, d, e], [c, -x, y, z, r, -a, b, d, e]]);
const flapping = m => { const before = m.onBeforeCompile; m.onBeforeCompile = (s, r) => {
  before.call(m, s, r); s.uniforms.clock = clock; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float clock;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat span = max(0., abs(position.x) - .09), beat = clock * 21. + instanceMatrix[3].w + float(gl_InstanceID) * 1.7; transformed.y += span * (sin(beat) * .62 + .15) - span * span * cos(beat) * .4; transformed.x -= sign(position.x) * span * abs(sin(beat)) * .25;');
}; m.customProgramCacheKey = () => 'flapping'; return m; };

// how each takes fright: near gives the distance at which it does, 0 for not at all
const wings = (hue, tips, from = 1) => both([0, 1, 2, 3, 4].flatMap(k => { const z = -.12 + k * .065, tip = [.86, .84, .76, .66, .56][k]; return [[hue, .05, .055, z + .03, .045, .42, .065, z, .036], [k > from ? tips : hue, .42, .065, z, .036, tip, .07, z + .08 - k * .012, .024]]; }));
export const PIGEON = { most: 60, voice: 'wings', near: me => me.boat || me.speed < (me.foot ? .4 : 1) ? 0 : me.foot ? (me.speed > 3 ? 6 : 3.4) : 8.5,
  limbs: [[T, 0, 0, .2, .1, 0, .02, -.16, .14], ['#454d57', 0, .01, .24, .08, 0, 0, .5, .075], ['#3e6a5e', 0, .05, -.22, .1, 0, .09, -.32, .085], ['#5c6672', 0, .11, -.38, .08, 0, .11, -.4, .075], ['#2c2a2a', 0, .1, -.47, .022, 0, .09, -.52, .014], ...wings(T, '#4a525c', 2)] };
const GOOSE = { most: 36, voice: 'goose', near: me => me.speed > (me.boat ? 2 : 4.5) ? 13 : me.foot && me.h < -.3 && me.speed > .4 ? 5.5 : 0,
  limbs: [[T, 0, 0, .16, .11, 0, .02, -.14, .14], [T, 0, .02, .2, .07, 0, .03, .42, .02], [T, 0, .03, -.2, .07, 0, .09, -.5, .045], [T, 0, .09, -.5, .045, 0, .1, -.6, .055], ['#e08a2c', 0, .09, -.65, .028, 0, .08, -.73, .016],
    ...wings(T, '#8d8a84')] };

export function flock(scene, made, lite, { most: MOST, voice, near: scared, limbs } = GOOSE) {      // made: what scatter() returned for the standing birds
  const g = sculpt(limbs, lite ? .045 : .032, .05);
  const mesh = new THREE.InstancedMesh(g, flapping(tinted(.85, 0)), MOST); mesh.setColorAt(0, new THREE.Color()); mesh.count = 0; mesh.castShadow = true; mesh.frustumCulled = false; scene.add(mesh);
  const birds = made.flatMap(([m, list]) => list.map(([x, y, h, , size, hex, ox = 0, oy = 0, group], i) => ({ m, i, x, y, h, size, hex, ox, oy, group, t: -1, wait: 0, rest: 0, home: null }))), up = [], M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), at = new THREE.Vector3(), big = new THREE.Vector3(), hue = new THREE.Color(); let scan = 0;
  const put = (b, m) => { b.m.setMatrixAt(b.i, m); b.m.instanceMatrix.needsUpdate = true; };
  // where a bird is, s from 0 to 1 round its loop: out over the water, away from what frightened it
  const spot = (b, s) => { const a = s * s * (3 - 2 * s) * 2 * Math.PI, p = b.R * (1 - Math.cos(a)), r = b.R * Math.sin(a) * b.dir; return [b.x + b.ax * p + b.ay * r, b.y + b.ay * p - b.ax * r, b.h + .35 + b.top * Math.sin(Math.PI * s) ** .8]; };
  return { mesh, birds, get flying() { return up.length; },
    fright(me, reach, call) {
      let near = birds.filter(b => b.t < 0 && b.rest <= 0 && Math.hypot(b.x - me.x, b.y - me.y) < reach); if (near.length && up.length < MOST) call(near[0], voice);
      if (near[0]?.group) { const all = new Set(near.map(b => b.group)); near = birds.filter(b => b.t < 0 && b.rest <= 0 && all.has(b.group)); }      // pigeons go up all together
      for (const b of near) { if (up.length >= MOST) break; if (Math.random() < .15) continue; let dx = b.x - me.x, dy = b.y - me.y, d = Math.hypot(dx, dy) || 1; dx += b.ox * d * 1.6; dy += b.oy * d * 1.6; d = Math.hypot(dx, dy) || 1; Object.assign(b, { t: 0, wait: Math.random() * (b.group ? .35 : .8), ax: dx / d, ay: dy / d, dir: Math.sin(me.heading) * dy - Math.cos(me.heading) * dx < 0 ? 1 : -1, R: 11 + Math.random() * 9, top: 5 + Math.random() * 6, long: 9 + Math.random() * 5 }); up.push(b); }
    },
    update(dt, me, call) {
      if ((scan -= dt) < 0) { scan = .25; for (const b of birds) b.rest -= .25; const reach = scared(me); if (reach) this.fright(me, reach, call); }
      mesh.count = 0;
      for (let k = up.length - 1; k >= 0; k--) {
        const b = up[k]; if ((b.wait -= dt) > 0) continue; if (!b.home) { b.m.getMatrixAt(b.i, b.home = new THREE.Matrix4()); put(b, NONE); const r = Math.random(); if (r < (b.group ? .15 : .5)) call(b, r < .2 ? voice : 'wings'); }
        b.t += dt / b.long; if (b.t >= 1) { put(b, b.home); Object.assign(b, { t: -1, home: null, rest: 8 }); up.splice(k, 1); continue; }
        const [x, y, h] = spot(b, b.t), [u, v, w] = spot(b, Math.min(1, b.t + .01)), run = Math.hypot(u - x, v - y), i = mesh.count++;
        q.setFromEuler(e.set(Math.atan2(w - h, run + .02) * .7, -Math.atan2(u - x, v - y), b.dir * .45 * Math.sin(Math.PI * b.t))); mesh.setMatrixAt(i, M.compose(at.set(x, h, -y), q, big.setScalar(b.size))); mesh.setColorAt(i, hue.set(b.hex));
      }
      mesh.visible = mesh.count > 0; if (mesh.count) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    } };
}

// Always in the air: parakeets crossing over the ghats in fast little parties, and kites turning slowly high over the water.
export function aloft(scene, lite) {
  const GREEN = '#5fa23a', cell = lite ? .045 : .034, make = (limbs, m, n) => { const mesh = new THREE.InstancedMesh(sculpt(limbs, cell, .05), m, n); mesh.frustumCulled = false; scene.add(mesh); return mesh; };
  const parrots = make([[GREEN, 0, 0, .16, .09, 0, .02, -.14, .12], [GREEN, 0, 0, .2, .055, 0, -.01, .8, .02], [GREEN, 0, .03, -.2, .1, 0, .04, -.27, .095], ['#c23a2c', 0, .03, -.36, .035, 0, 0, -.4, .02], ...wings(GREEN, '#3f7a2c')], flapping(tinted(.8, 0)), 24);
  const kites = make([['#4a3524', 0, 0, .2, .09, 0, .02, -.2, .11], ['#5a422c', 0, 0, .26, .06, .09, 0, .6, .05], ['#5a422c', 0, 0, .26, .06, -.09, 0, .6, .05], ['#6a5238', 0, .03, -.26, .08, 0, .03, -.32, .07], ...both([0, 1, 2, 3].flatMap(k => { const z = -.12 + k * .08; return [['#4a3524', .05, .04, z, .05, .55, .13, z - .03, .045], [k ? '#2c2018' : '#4a3524', .55, .13, z - .03, .045, 1.12 - k * .06, .17, z + .1 + k * .03, .025]]; }))], tinted(.9, 0), 5);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), at = new THREE.Vector3(), big = new THREE.Vector3(), set = (m, i, x, y, h, head, roll, size) => m.setMatrixAt(i, M.compose(at.set(x, h, -y), q.setFromEuler(e.set(0, -head, roll)), big.setScalar(size)));
  return { meshes: [parrots, kites], update(t) {
    for (let i = 0; i < 24; i++) { const party = i >> 3, k = i & 7, a = t * .042 + party * 2.1 + Math.sin(party * 9) * .4 - k * .006, way = a + Math.sin(t * .3 + party) * .04, wide = 1 + ((k * 37) % 8 - 4) * .006 + Math.sin(t * .9 + k * 2) * .004; set(parrots, i, 15 + Math.cos(way) * 480 * wide, 25 + Math.sin(way) * 235 * wide, 15 + party * 3 + Math.sin(t * .5 + k * 1.7) * .9 + (k * 13) % 5 * .4, Math.atan2(-Math.sin(way) * 480, Math.cos(way) * 235), .06 * Math.sin(t + k), .42); }
    for (let i = 0; i < 5; i++) { const a = t * (.3 + i * .03) + i * 2.3; set(kites, i, [130, -160, 40, 330, -330][i] + Math.cos(a) * (22 + i * 3), [150, 120, 270, 60, 160][i] + Math.sin(a) * (22 + i * 3), 34 + i * 5 + Math.sin(t * .2 + i) * 4, Math.atan2(-Math.sin(a), Math.cos(a)), .32, .85); }
    parrots.instanceMatrix.needsUpdate = kites.instanceMatrix.needsUpdate = true;
  } };
}
