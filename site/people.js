// How people and cows look while they move. walk.js decides where they go; the graphics card swings the limbs.
import * as THREE from 'three';
import { man, woman, cow, tinted } from './street.js';
import { deck } from './plots.js';

const SHIRTS = ['#f3efe4', '#d9e4ee', '#c9744a', '#4f6f9a', '#e6cf9a', '#8b9a72', '#b8453a', '#5b6068'], SARIS = ['#c8324a', '#d9822b', '#2f7f78', '#7a3f8f', '#e0b52f', '#d4567f', '#3f6fb0'], HIDES = ['#efe8dc', '#d9cdbb', '#8f8a86', '#a8734a', '#f4f0e8'];
// gait: x step phase, y how big the steps are, z a slow clock for breathing and tails
const LEGS = `float s0 = clamp(position.x / .05, -1., 1.), y0 = position.y, sw = sin(gait.x) * s0, up = max(0., cos(gait.x) * s0);`;
const MOVE = {
  man: `${LEGS} float low = smoothstep(.92, .62, y0), arm = smoothstep(.19, .212, abs(position.x)) * step(.72, y0);
    transformed.z += -sw * gait.y * max(0., .92 - y0) * low * (1. - arm) + sw * gait.y * .8 * max(0., 1.38 - y0) * arm; transformed.y += up * gait.y * .2 * smoothstep(.5, 0., y0) + abs(cos(gait.x)) * gait.y * .05; transformed.x += sin(gait.z) * .012 * y0;`,
  woman: `${LEGS} float low = smoothstep(.95, .1, y0); transformed.z += -sw * gait.y * .34 * low; transformed.y += up * gait.y * .05 * smoothstep(.3, 0., y0) + abs(cos(gait.x)) * gait.y * .04; transformed.x += (sin(gait.x) * gait.y * .05 + sin(gait.z) * .012) * y0;`,
  cow: `float y0 = position.y, ph = gait.x + (position.x > 0. ? 0. : 3.1416) + (position.z > 0. ? 1.6 : 0.), leg = smoothstep(.86, .6, y0) * step(abs(position.z), .82) * step(.05, abs(position.x));
    transformed.z -= sin(ph) * gait.y * max(0., .86 - y0) * leg; transformed.y += max(0., cos(ph)) * gait.y * .16 * smoothstep(.45, 0., y0) * leg;
    transformed.y += (sin(gait.x) * gait.y * .1 + sin(gait.z * .6) * .02) * smoothstep(-.6, -1.2, position.z); transformed.x += sin(gait.z * 1.7) * .16 * smoothstep(1.15, .5, y0) * step(.84, position.z);`,
};
const moving = (m, code) => { const before = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { before?.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 gait;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + code); }; const key = m.customProgramCacheKey?.() ?? ''; m.customProgramCacheKey = () => key + code; return m; };

export function peopleLook(scene, crowd, most) {
  const kinds = {}, KIND = { man: [man, SHIRTS, .03, .054], woman: [woman, SARIS, .03, .054], cow: [cow, HIDES, .045, .075] };
  for (const [k, [model, hues, fine, rough]] of Object.entries(KIND)) {
    const skin = moving(tinted(.85, 0), MOVE[k]), shade = moving(new THREE.MeshDepthMaterial(), MOVE[k]);
    kinds[k] = { hues, lods: [[fine, 40], [rough, most]].map(([cell, n]) => {
      const g = model(cell), gait = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('gait', gait);
      const mesh = new THREE.InstancedMesh(g, skin, n); mesh.customDepthMaterial = shade; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.setColorAt(0, new THREE.Color()); mesh.count = 0; scene.add(mesh); return { mesh, gait, n };
    }) };
  }
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), size = new THREE.Vector3(), hue = new THREE.Color(), eye = new THREE.Vector3(), ahead = new THREE.Vector3();
  return { meshes: Object.values(kinds).flatMap(k => k.lods.map(l => l.mesh)), draw(camera) {
    camera.getWorldDirection(ahead); eye.copy(camera.position); for (const k of Object.values(kinds)) for (const l of k.lods) l.mesh.count = 0;
    for (const a of crowd.list) {
      const x = a.x - eye.x, z = -a.y - eye.z, d = Math.hypot(x, z); if (d > 22 && x * ahead.x + z * ahead.z < d * .35) continue;      // behind the camera
      const k = kinds[a.kind], near = d < 26 && k.lods[0].mesh.count < k.lods[0].n ? k.lods[0] : k.lods[1], i = near.mesh.count; if (i >= near.n) continue;
      near.mesh.count++; near.mesh.setMatrixAt(i, M.compose(p.set(a.x, deck(a.x, a.y), -a.y), q.setFromAxisAngle(Y, -Math.atan2(a.hx, a.hy)), size.setScalar(a.size)));
      near.mesh.setColorAt(i, hue.set(k.hues[Math.floor(a.look * k.hues.length)])); near.gait.setXYZ(i, a.phase, a.kind === 'cow' ? Math.min(.5, a.speed * .55) : Math.min(.75, a.speed * .33), crowd.clock + a.sway);
    }
    for (const k of Object.values(kinds)) for (const { mesh, gait } of k.lods) { mesh.visible = mesh.count > 0; mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = gait.needsUpdate = true; }
  }, tris: Object.fromEntries(Object.entries(kinds).map(([k, v]) => [k, v.lods.map(l => l.mesh.geometry.index.count / 3)])) };
}
