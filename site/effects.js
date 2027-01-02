// Dust, tyre smoke and skid marks behind the motorbike.
import * as THREE from 'three';

export function effects(scene) {
  const N = 220, pos = new Float32Array(N * 3), look = new Float32Array(N * 4), born = Array.from({ length: N }, () => ({ life: 0 })); let next = 0, owed = 0;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('look', new THREE.BufferAttribute(look, 4).setUsage(THREE.DynamicDrawUsage));   // look: size, opacity, dust (0) or smoke (1), turn
  const cloud = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { tall: { value: 900 } },
    vertexShader: 'attribute vec4 look; varying vec4 l; uniform float tall; void main() { l = look; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = min(420., look.x * tall / max(.3, -p.z)); }',
    fragmentShader: `varying vec4 l; float h(vec2 p) { return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() { vec2 q = gl_PointCoord - .5; float a = smoothstep(.5, .05, length(q)) * (.35 + .9 * n(q * 5. + l.w)) * l.y; if (a < .004) discard; gl_FragColor = vec4(mix(vec3(.62, .47, .3), vec3(.55), l.z) * (.85 - q.y * .5), a); }` }));
  cloud.frustumCulled = false; cloud.renderOrder = 20; scene.add(cloud);
  const M = 500, mp = new Float32Array(M * 12), mi = []; for (let i = 0; i < M; i++) mi.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3).setUsage(THREE.DynamicDrawUsage)); mg.setIndex(mi);
  const marks = new THREE.Mesh(mg, new THREE.MeshBasicMaterial({ color: '#0c0c0d', transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -12, polygonOffsetUnits: -48 })); marks.frustumCulled = false; marks.renderOrder = 5; scene.add(marks);
  let mark = 0, last = [];
  const puff = (x, y, up, vx, vy, size, life, smoke, strength) => { const i = next++ % N, r = () => Math.random() - .5; born[i] = { life, full: life, x: x + r() * .2, y: y + r() * .2, up, vx: vx + r() * 2, vy: vy + r() * 2, vu: .5 + Math.random() * .7, size, smoke, strength }; look[i * 4 + 3] = Math.random() * 40; };
  return { meshes: [cloud], size(h) { cloud.material.uniforms.tall.value = h; }, burst(b, n = 16) { for (let i = 0; i < n; i++) puff(b.x, b.y, .2, (Math.random() - .5) * 3, (Math.random() - .5) * 3, .5, 1.3, 0, .5); },
    update(dt, b, dusty) {
      const face = b.heading + b.slide, hx = Math.sin(face), hy = Math.cos(face), rear = b.car ? 1.2 : .6, x = b.x - hx * rear, y = b.y - hy * rear, grounded = b.height < .05;
      const rate = !grounded ? 0 : b.skidding ? 46 : dusty && b.speed > 2.5 ? Math.min(34, b.speed * 2.6) : 0; owed = Math.min(6, owed + rate * dt);
      while (owed > 1) { owed--; const back = b.speed * .25, smoke = b.skidding && !dusty ? 1 : 0; puff(x, y, .08, Math.sin(b.heading) * back, Math.cos(b.heading) * back, smoke ? .4 : .5, smoke ? 1 : 1.7, smoke, smoke ? .34 : Math.min(.6, .2 + b.speed * .03)); }
      if (b.skidding && grounded) {
        for (const [k, o] of (b.car ? b.alto ? [-.65, .65] : [-.77, .77] : [0]).entries()) {      // one line for a bike, two for a car
          const w = b.car ? .1 : .045, u = x + hy * o, v = y - hx * o, a = [u - hy * w, v + hx * w, u + hy * w, v - hx * w], was = last[k];
          if (was && Math.hypot(was[0] - a[0], was[1] - a[1]) > .12) { const i = mark++ % M; mp.set([was[0], .012, -was[1], was[2], .012, -was[3], a[0], .012, -a[1], a[2], .012, -a[3]], i * 12); mg.attributes.position.needsUpdate = true; last[k] = a; } else last[k] ??= a;
        }
      } else last.length = 0;
      for (let i = 0; i < N; i++) { const p = born[i]; if (p.life <= 0) { look[i * 4 + 1] = 0; continue; } p.life -= dt; const t = 1 - p.life / p.full, slow = Math.exp(-dt * 2.2); p.vx *= slow; p.vy *= slow; p.x += p.vx * dt; p.y += p.vy * dt; p.up += p.vu * dt; pos.set([p.x, p.up, -p.y], i * 3); look[i * 4] = p.size * (1 + t * 4.2); look[i * 4 + 1] = Math.max(0, p.strength * Math.min(1, t * 9) * Math.max(0, 1 - t) ** 1.4); look[i * 4 + 2] = p.smoke; }
      g.attributes.position.needsUpdate = g.attributes.look.needsUpdate = true;
    } };
}
