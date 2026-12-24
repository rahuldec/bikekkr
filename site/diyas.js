// What the Deep Daan mission puts in the scene: a column of golden light where to go, and little lamps that drift out over the water.
import * as THREE from 'three';
import { tinted } from './street.js';

export function diyas(scene, { join, ball, lathe }, level) {
  const MOST = 170, FLOWERS = ['#e8761e', '#f0b21e'], list = [], at = new THREE.Matrix4(), none = new THREE.Quaternion(), p = new THREE.Vector3(), size = new THREE.Vector3();
  const bowls = new THREE.InstancedMesh(join([[lathe([[0, 0], [.1, .01], [.15, .06]], 10), '#5d7a35'], [lathe([[0, .02], [.05, .03], [.065, .07]], 10), '#a5562c'], ...[...Array(6).keys()].map(i => [ball(.032, 6, 4), FLOWERS[i % 2], Math.cos(i * 1.047) * .095, .05, Math.sin(i * 1.047) * .095])]), tinted(.85, 0), MOST);
  const flames = new THREE.InstancedMesh(new THREE.SphereGeometry(.032, 8, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 3, .6) }), MOST);
  for (const m of [bowls, flames]) { m.count = 0; m.frustumCulled = false; scene.add(m); }
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 32, 1, true).translate(0, .5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying float h, edge; void main() { h = position.y; edge = abs(normalize(normalMatrix * normal).z); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying float h, edge; void main() { gl_FragColor = vec4(1.5, .95, .3, .5 * pow(1. - h, 2.) * edge * edge + .5 * smoothstep(.012, .0, h)); }' }));
  beam.renderOrder = 18; beam.visible = false; beam.frustumCulled = false; scene.add(beam);
  return {
    meshes: [beam], list, clear() { list.length = 0; },
    // out: the way the water lies; wait: seconds before it is there; life: seconds until it has burnt down
    float(x, y, out, wait = 0, life = 1e9) { if (list.length < MOST) list.push({ life, x, y, vx: out[0] * .55 + (Math.random() - .5) * .25, vy: out[1] * .55 + (Math.random() - .5) * .25, age: -wait }); },
    draw(dt, to, eye) {
      beam.visible = !!to; if (to) { const wide = Math.max(1.5, Math.hypot(to[0] - eye.x, to[1] + eye.z) / 70); beam.position.set(to[0], .03, -to[1]); beam.scale.set(wide, 34, wide); }      // wider when far, or it would be a hair
      for (let i = list.length; i--;) if (list[i].age > list[i].life) list.splice(i, 1); bowls.count = flames.count = list.length; if (!list.length) return;
      list.forEach((l, i) => {
        l.age += dt; const k = Math.max(1e-3, Math.min(1, l.age * 1.5, (l.life - l.age) / 3)); if (l.age > 0) { const slow = Math.exp(-dt * .09); l.vx *= slow; l.vy *= slow; l.x += l.vx * dt; l.y += l.vy * dt; }
        const h = level + .01 + Math.sin(l.age * 1.7 + i) * .012; bowls.setMatrixAt(i, at.compose(p.set(l.x, h, -l.y), none, size.setScalar(k))); flames.setMatrixAt(i, at.compose(p.set(l.x, h + .1, -l.y), none, size.set(k, k * (1.7 + Math.sin(l.age * 11 + i * 2) * .25), k)));
      });
      bowls.instanceMatrix.needsUpdate = flames.instanceMatrix.needsUpdate = true;
    }
  };
}
