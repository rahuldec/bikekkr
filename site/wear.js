// What use and weather leave on the banks of Brahma Sarovar: grime on the stone, splashed water by the steps, fallen leaves and petals, weeds at the foot of the walls.
import * as THREE from 'three';
import { lite } from './look.js';

const NOISE = `float wHash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float wNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(wHash(i), wHash(i + vec2(1., 0.)), f.x), mix(wHash(i + vec2(0., 1.)), wHash(i + 1.), f.x), f.y); }
  float wCloud(vec2 p) { return wNoise(p) * .55 + wNoise(p * 2.7 + 7.) * .3 + wNoise(p * 7.1 + 3.) * .15; }`;

export function worn(m) {                                      // for a flat photo() ground: dark, trodden and spotted here, washed pale there
  const before = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE).replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 g = vWP.xz; float far = clamp(1. - length(vViewPosition) / 60., 0., 1.), stain = smoothstep(.5, .74, wCloud(g * .31)), pale = smoothstep(.55, .8, wCloud(g * .17 + 40.));
        diffuseColor.rgb *= mix(vec3(1.), vec3(.6, .56, .52), stain * .62) * (1. + pale * .16);
        vec2 c = floor(g * 1.7), o = vec2(wHash(c + 5.), wHash(c + 9.)) * .7 + .15; float spot = step(.8, wHash(c)) * (1. - smoothstep(.02, .055, length(fract(g * 1.7) - o) * (.6 + wHash(c + 2.))));
        diffuseColor.rgb *= 1. - spot * .5 * far; }`);
  };
  m.customProgramCacheKey = () => key() + 'worn'; return m;
}

// for a photo() stone that stands upright and lies flat in one: floors laid in slabs, dirt splashed up at the foot, streaks where the rain runs down, small chips
export function aged(m, turn) {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m), n = v => v.toFixed(5), cloud = lite ? 'wNoise' : 'wCloud';
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE).replace('#include <color_fragment>', `#include <color_fragment>
      float aSheen = 0.; { vec3 aN = normalize(vWN); float up = smoothstep(.86, .96, aN.y), side = 1. - smoothstep(.3, .6, abs(aN.y)); vec2 g = mat2(${n(Math.cos(turn))}, ${n(Math.sin(turn))}, ${n(-Math.sin(turn))}, ${n(Math.cos(turn))}) * vWP.xz;
        if (up > 0.) { vec2 q = g / vec2(1.2, .6); float row = floor(q.y); q.x += mod(row, 2.) * .5; vec2 c = floor(q), e = min(fract(q), 1. - fract(q)) * vec2(1.2, .6); float d = min(e.x, e.y), w = max(fwidth(g.x) + fwidth(g.y), .002), see = 1. - smoothstep(.02, .09, w), luck = wHash(c + 3.);
          float joint = (1. - smoothstep(.004, .005 + w, d)) * see, rim = (1. - smoothstep(.0, .06, d)) * see, stain = smoothstep(.45, .75, ${cloud}(g * .4 + luck * 2.)); diffuseColor.rgb *= mix(1., (.88 + .22 * luck) * (1. - .55 * joint) * (1. - .1 * rim) * (1. - .28 * stain), up); aSheen = up * (.16 * luck + .1 - .3 * joint); }
        if (side > 0.) { float along = dot(vWP.xz, vec2(-aN.z, aN.x)), blot = ${cloud}(vec2(along * 1.3, vWP.y * 1.1)), foot = 1. - smoothstep(.0, .35 + .55 * blot, vWP.y), run = smoothstep(.52, .8, wNoise(vec2(along * 7., vWP.y * .22 + 3.))) * smoothstep(.35, .7, blot);
          float chip = smoothstep(.79, .84, wNoise(vec2(along, vWP.y) * 7.) * .6 + blot * .4) * step(.05, vWP.y); diffuseColor.rgb *= mix(vec3(1.), vec3(.55, .49, .42), side * clamp(foot * .7 + run * .42, 0., .85)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .75 + vec3(.1, .085, .07), side * chip * smoothstep(.02, .12, diffuseColor.r));      // the plaster under the paint
          diffuseColor.rgb *= 1. + side * (blot - .5) * .22; } }`)
      .replace('#include <metalnessmap_fragment>', 'roughnessFactor = clamp(roughnessFactor - aSheen, .05, 1.);\n#include <metalnessmap_fragment>');
  };
  m.customProgramCacheKey = () => key() + 'aged'; return m;
}
// painted things: the shine worn unevenly and dust low down. iron: also chipped to rust, for rails, lamp posts and grilles
export function coated(m, iron) {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCoat;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vCoat = position;
      #ifdef USE_INSTANCING
        vCoat += fract(instanceMatrix[3].zxy * .37) * 5. * vec3(1., 0., 1.);
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCoat;\n' + NOISE).replace('#include <color_fragment>', `#include <color_fragment>
      vec2 cAt = vec2(vCoat.x + vCoat.z * .83, vCoat.y + vCoat.z * .21); float cBlot = ${lite ? 'wNoise' : 'wCloud'}(cAt * 2.3), cNear = 1. - smoothstep(5., 22., length(vViewPosition)), cRust = 0.; diffuseColor.rgb *= .9 + .2 * cBlot;
      ${iron ? `cRust = smoothstep(.66, .7, wNoise(cAt * 23.) * .55 + cBlot * .5) * cNear; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.17, .075, .035) * (.7 + .6 * wNoise(cAt * 60.)), cRust * clamp(.12 + diffuseColor.r * 3., 0., .85));` : ''}
      float cDust = (1. - smoothstep(.0, .7, vCoat.y)) * (.3 + .5 * cBlot); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.36, .29, .21), cDust * .3);
      ${lite ? '' : `// close up: hairline scratches, and corners rubbed pale where hands and wheels catch them. Only a tight bend counts as a corner, so poles stay painted
      float cClose = 1. - smoothstep(3., 9., length(vViewPosition)), cScratch = smoothstep(.8, .86, wNoise(cAt * vec2(5., 170.)) * .7 + cBlot * .4) * cClose, cBend = length(fwidth(normalize(vNormal))) / max(length(fwidth(vViewPosition)), 1e-5), cEdge = smoothstep(28., 60., cBend) * smoothstep(.35, .65, cBlot) * cClose;
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .7 + vec3(.16, .145, .125), clamp(cEdge * .55 + cScratch * .3, 0., .6));`}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      ${lite ? '' : `if (cClose > 0.) { float h = (wNoise(cAt * 42.) + .5 * wNoise(cAt * 105.)) * .0007 * cClose; vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1) * faceDirection; normal = normalize(abs(det) * normal - sign(det) * (dFdx(h) * r1 + dFdy(h) * r2)); }      // brush marks and small dents`}`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - cRust;')
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + (cBlot - .5) * .5 + cRust * .5 + cDust * .3, .12, 1.);`);
  };
  m.customProgramCacheKey = () => key() + 'coat' + !!iron; return m;
}

export function litter({ scene, scatter, lite }, shores, runs, clear) {
  let seed = 4242; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, turn = () => rnd() * Math.PI * 2;
  // a strip along the top step where dripping bathers and buckets keep the stone wet; edge is 0 at the water and 1 where it is dry
  const pos = [], edge = [], W = 3.4;
  for (const [ax, ay, bx, by] of shores) { const l = Math.hypot(bx - ax, by - ay), ox = (by - ay) / l * W, oy = -(bx - ax) / l * W, p = [[ax, ay, 0], [bx, by, 0], [bx + ox, by + oy, 1], [ax + ox, ay + oy, 1]]; for (const i of [0, 2, 1, 0, 3, 2]) { pos.push(p[i][0], .022, -p[i][1]); edge.push(p[i][2]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('edge', new THREE.Float32BufferAttribute(edge, 1)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => +(i % 3 === 1)), 3));
  const wet = new THREE.MeshStandardMaterial({ color: '#33241b', roughness: .16, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -32, side: THREE.DoubleSide });
  wet.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float edge; varying vec3 vWet;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWet = vec3(position.xz, edge);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWet;\n' + NOISE).replace('#include <color_fragment>', '{ float w = wCloud(vWet.xy * .8) + .38 - vWet.z * .85; diffuseColor.a = smoothstep(.42, .56, w) * .6; }');
  };
  const strip = new THREE.Mesh(g, wet); strip.receiveShadow = true; strip.renderOrder = -3; scene.add(strip);

  // little heaps the wind makes: folded leaves, and marigold petals nearer the water
  const heap = (n, wide, hues, size) => { const p = [], c = [], h = new THREE.Color(); for (let i = 0; i < n; i++) { const a = turn(), d = rnd() ** 1.6 * wide, x = Math.cos(a) * d, z = Math.sin(a) * d, t = turn(), s = size * (.6 + rnd() * .8), u = [Math.cos(t) * s, Math.sin(t) * s], v = [-u[1] * .42, u[0] * .42], y = .03, up = y + s * .35 * rnd(); h.set(hues[Math.floor(rnd() * hues.length)]);
    p.push(x - u[0], y, z - u[1], x + v[0], up, z + v[1], x + u[0], y, z + u[1], x - u[0], y, z - u[1], x + u[0], y, z + u[1], x - v[0], up, z - v[1]); for (let k = 0; k < 6; k++) c.push(h.r, h.g, h.b); }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => +(i % 3 === 1)), 3)); return b; };
  const dry = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide }), leaves = [[], []], petals = [], weeds = [];
  for (const [ax, ay, bx, by] of shores) { const l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l, dy = (by - ay) / l; for (let d = rnd() * 6; d < l; d += (lite ? 5 : 1.4) + rnd() * 2.6) { const o = 2 + rnd() * 19, at = q => [ax + dx * d + dy * q, ay + dy * d - dx * q]; if (clear(...at(o))) leaves[rnd() < .5 ? 0 : 1].push([...at(o), 0, turn(), .8 + rnd() * .7]); if (rnd() < .45) petals.push([...at(.3 + rnd() * 2.5), .01, turn(), .7 + rnd() * .6]); } }
  // o is how far behind the front pillars: against their feet, and along the outside of the back wall
  for (const r of runs) for (let d = r.from; d < r.to; d += (lite ? 5 : 1) + rnd() * 1.8) { const at = q => [r.ax + r.dx * d + r.dy * q, r.ay + r.dy * d - r.dx * q]; leaves[rnd() < .5 ? 0 : 1].push([...at(-2.1 - rnd() * .5), 0, turn(), .7 + rnd() * .8]); if (r.ramp === null || Math.abs(d - r.ramp - 13) > 14.5) weeds.push([...at(6.35 + rnd() * .5), 0, turn(), .6 + rnd() * .9]); }
  const FALL = ['#6b5230', '#7d6436', '#54442a', '#5f5f34', '#463322']; scatter(heap(26, .9, FALL, .06), leaves[0], 40, 50, dry); scatter(heap(44, 1.7, FALL, .055), leaves[1], 40, 50, dry);
  scatter(heap(22, .5, ['#f0951e', '#e9b21e', '#d8611a', '#c43a4a'], .024), petals, 40, 40, dry);
  const p = [], c = [], h = new THREE.Color(); for (let i = 0; i < 46; i++) { const a = turn(), d = rnd() * .3, x = Math.cos(a) * d, z = Math.sin(a) * d, t = turn(), w = .012 + rnd() * .012, y = .12 + rnd() * .34, lean = .1 + rnd() * .16; h.set(['#6f7f38', '#839046', '#9a8f4e', '#55692e'][i % 4]);
    p.push(x - Math.sin(t) * w, 0, z + Math.cos(t) * w, x + Math.sin(t) * w, 0, z - Math.cos(t) * w, x + Math.cos(a) * lean, y, z + Math.sin(a) * lean); for (let k = 0; k < 3; k++) { const f = k === 2 ? 1.1 : .55; c.push(h.r * f, h.g * f, h.b * f); } }
  const tuft = new THREE.BufferGeometry(); tuft.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); tuft.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); tuft.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => +(i % 3 === 1)), 3)); scatter(tuft, weeds, 40, 70, dry);
}
