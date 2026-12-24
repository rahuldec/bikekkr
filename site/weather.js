// Rain: streaks in a box of air that moves with the camera, and rings where drops hit the ground. The graphics card moves them all.
import * as THREE from 'three';
import { clock, lite } from './look.js';

export function rain(scene) {
  const N = lite ? 900 : 2600, BOX = [26, 15, 26], a = [], end = [], roof = { value: 0 }, dim = { value: 1 };
  for (let i = 0; i < N; i++) { const p = BOX.map(v => Math.random() * v); a.push(...p, ...p); end.push(0, 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.setAttribute('end', new THREE.Float32BufferAttribute(end, 1));
  const streaks = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { clock, roof, dim }, vertexShader: `attribute float end; uniform float clock, roof; varying float k; void main() {
      vec3 box = vec3(${BOX.map(v => v.toFixed(1))}), p = position - vec3(clock * 1.3, clock * 11.5, clock * .5), c = cameraPosition; p = mod(p - c, box) - box * .5 + c; p += vec3(.05, .42, .02) * end;
      vec4 v = viewMatrix * vec4(p, 1.); float d = length(v.xyz); k = smoothstep(max(1.1, roof), max(2.4, roof + 3.), d) * smoothstep(13., 7., d) * (.35 + .65 * end); gl_Position = projectionMatrix * v; }`, fragmentShader: 'varying float k; uniform float dim; void main() { gl_FragColor = vec4(vec3(.78, .82, .86) * dim, k * .34); }' }));
  const M = lite ? 120 : 420, spots = new THREE.BufferGeometry(), tall = { value: 900 }; spots.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: M * 3 }, Math.random), 3));
  const rings = new THREE.Points(spots, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { clock, tall, at: { value: new THREE.Vector3() }, dim }, vertexShader: `uniform float clock, tall; uniform vec3 at; varying float age; void main() {
      float t = clock * 2.6 + position.z * 9., n = floor(t); age = fract(t); vec2 q = fract(sin(vec2(n * 12.9 + position.x * 311., n * 78.2 + position.y * 173.)) * 43758.5) - .5; vec4 v = viewMatrix * vec4(at.x + q.x * 17., at.y + .05, at.z + q.y * 17., 1.);
      gl_Position = projectionMatrix * v; gl_PointSize = min(60., .2 * tall / max(.5, -v.z)); }`, fragmentShader: 'varying float age; uniform float dim; void main() { vec2 q = (gl_PointCoord - .5) * vec2(2., 4.6); float r = length(q), R = .15 + age * .75; float a = smoothstep(.2, .0, abs(r - R)) * (1. - age); if (a < .02) discard; gl_FragColor = vec4(vec3(.85, .88, .92) * dim, a * .4); }' }));
  for (const m of [streaks, rings]) { m.frustumCulled = m.visible = false; m.renderOrder = 22; scene.add(m); }
  return { meshes: [streaks, rings],
    // covered: under a roof, so it falls only further off; open: the ground round the player is dry land
    update(on, me, covered, open, evening, height) { streaks.visible = on; rings.visible = on && open && !covered; if (!on) return; roof.value = covered ? 7 : 0; dim.value = evening ? .6 : 1; tall.value = height; rings.material.uniforms.at.value.set(me.x, me.up, -me.y); } };
}
