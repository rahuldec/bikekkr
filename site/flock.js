// Geese that take off from the float line when a bike rushes past, circle over the water and come back to their places.
import * as THREE from 'three';
import { clock } from './look.js';
import { sculpt, tinted } from './street.js';

const T = '#ffffff', MOST = 36, NONE = new THREE.Matrix4().makeScale(0, 0, 0), both = l => l.flatMap(([c, x, y, z, r, a, b, d, e]) => [[c, x, y, z, r, a, b, d, e], [c, -x, y, z, r, -a, b, d, e]]);
const flapping = m => { const before = m.onBeforeCompile; m.onBeforeCompile = (s, r) => {
  before.call(m, s, r); s.uniforms.clock = clock; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float clock;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat span = max(0., abs(position.x) - .09), beat = clock * 21. + instanceMatrix[3].w + float(gl_InstanceID) * 1.7; transformed.y += span * (sin(beat) * .62 + .15) - span * span * cos(beat) * .4; transformed.x -= sign(position.x) * span * abs(sin(beat)) * .25;');
}; m.customProgramCacheKey = () => 'flapping'; return m; };

export function flock(scene, made, lite) {                    // made: what scatter() returned for the standing geese
  const g = sculpt([[T, 0, 0, .16, .11, 0, .02, -.14, .14], [T, 0, .02, .2, .07, 0, .03, .42, .02], [T, 0, .03, -.2, .07, 0, .09, -.5, .045], [T, 0, .09, -.5, .045, 0, .1, -.6, .055], ['#e08a2c', 0, .09, -.65, .028, 0, .08, -.73, .016],
    ...both([0, 1, 2, 3, 4].flatMap(k => { const z = -.12 + k * .065, tip = [.86, .84, .76, .66, .56][k]; return [[T, .05, .055, z + .03, .045, .42, .065, z, .036], [k > 1 ? '#8d8a84' : T, .42, .065, z, .036, tip, .07, z + .08 - k * .012, .024]]; }))], lite ? .045 : .032, .05);
  const mesh = new THREE.InstancedMesh(g, flapping(tinted(.85, 0)), MOST); mesh.setColorAt(0, new THREE.Color()); mesh.count = 0; mesh.castShadow = true; mesh.frustumCulled = false; scene.add(mesh);
  const birds = made.flatMap(([m, list]) => list.map(([x, y, h, , size, hex], i) => ({ m, i, x, y, h, size, hex, t: -1, wait: 0, rest: 0, home: null }))), up = [], M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), at = new THREE.Vector3(), big = new THREE.Vector3(), hue = new THREE.Color(); let scan = 0;
  const put = (b, m) => { b.m.setMatrixAt(b.i, m); b.m.instanceMatrix.needsUpdate = true; };
  // where a bird is, s from 0 to 1 round its loop: out over the water, away from what frightened it
  const spot = (b, s) => { const a = s * s * (3 - 2 * s) * 2 * Math.PI, p = b.R * (1 - Math.cos(a)), r = b.R * Math.sin(a) * b.dir; return [b.x + b.ax * p + b.ay * r, b.y + b.ay * p - b.ax * r, b.h + .35 + b.top * Math.sin(Math.PI * s) ** .8]; };
  return { mesh, birds, get flying() { return up.length; },
    fright(me, reach, call) {
      const near = birds.filter(b => b.t < 0 && b.rest <= 0 && Math.hypot(b.x - me.x, b.y - me.y) < reach); if (near.length && up.length < MOST) call(near[0], 'goose');
      for (const b of near) { if (up.length >= MOST) break; if (Math.random() < .15) continue; const dx = b.x - me.x, dy = b.y - me.y, d = Math.hypot(dx, dy) || 1; Object.assign(b, { t: 0, wait: Math.random() * .8, ax: dx / d, ay: dy / d, dir: Math.sin(me.heading) * dy - Math.cos(me.heading) * dx < 0 ? 1 : -1, R: 11 + Math.random() * 9, top: 5 + Math.random() * 6, long: 9 + Math.random() * 5 }); up.push(b); }
    },
    update(dt, me, call) {
      if ((scan -= dt) < 0) { scan = .25; for (const b of birds) b.rest -= .25; if (me.speed > (me.boat ? 2 : 4.5)) this.fright(me, 13, call); else if (me.foot && me.h < -.3 && me.speed > .4) this.fright(me, 5.5, call); }
      mesh.count = 0;
      for (let k = up.length - 1; k >= 0; k--) {
        const b = up[k]; if ((b.wait -= dt) > 0) continue; if (!b.home) { b.m.getMatrixAt(b.i, b.home = new THREE.Matrix4()); put(b, NONE); const r = Math.random(); if (r < .5) call(b, r < .2 ? 'goose' : 'wings'); }
        b.t += dt / b.long; if (b.t >= 1) { put(b, b.home); Object.assign(b, { t: -1, home: null, rest: 8 }); up.splice(k, 1); continue; }
        const [x, y, h] = spot(b, b.t), [u, v, w] = spot(b, Math.min(1, b.t + .01)), run = Math.hypot(u - x, v - y), i = mesh.count++;
        q.setFromEuler(e.set(Math.atan2(w - h, run + .02) * .7, -Math.atan2(u - x, v - y), b.dir * .45 * Math.sin(Math.PI * b.t))); mesh.setMatrixAt(i, M.compose(at.set(x, h, -y), q, big.setScalar(b.size))); mesh.setColorAt(i, hue.set(b.hex));
      }
      mesh.visible = mesh.count > 0; if (mesh.count) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    } };
}
