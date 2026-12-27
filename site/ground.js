// What lies on the ground: worn asphalt with cracks, repairs and paint, the dark patch under things that stand on it, and the plants beside it.
import * as THREE from 'three';
import { lite, clock, foliage } from './look.js';

let seed = 77; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, PI = Math.PI;
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };

// ---------- asphalt ----------
let detail = null;                                              // red: cracks, green: blotches, both tile
function wearMap() {
  if (detail) return detail; const S = lite ? 512 : 1024, wrap = (g, draw) => { for (const x of [-S, 0, S]) for (const y of [-S, 0, S]) { g.save(); g.translate(x, y); draw(); g.restore(); } };
  const cracks = canvas(S, S, g => {
    g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.strokeStyle = '#fff'; g.lineCap = 'round';
    const crack = (x, y, a, l, w) => { const p = [[x, y]]; for (let d = 0; d < l; d += S / 90) { a += (rnd() - .5) * .95; x += Math.cos(a) * S / 90; y += Math.sin(a) * S / 90; p.push([x, y]); if (w > .8 && rnd() < .13) crack(x, y, a + (rnd() < .5 ? 1 : -1) * (.6 + rnd() * .8), l * .3, w * .6); } wrap(g, () => { for (let i = 1; i < p.length; i++) { g.lineWidth = w * S / 512 * (.6 + .8 * Math.abs(Math.sin(i * 1.7))); g.beginPath(); g.moveTo(...p[i - 1]); g.lineTo(...p[i]); g.stroke(); } }); };
    for (let i = 0; i < 4; i++) crack(rnd() * S, rnd() * S, rnd() * 6.3, S * (.3 + rnd() * .4), .95);
    for (let n = 0; n < 1; n++) { const cx = rnd() * S, cy = rnd() * S; for (let i = 0; i < 20; i++) { const a = rnd() * 6.3, d = Math.sqrt(rnd()) * S * .08; crack(cx + Math.cos(a) * d, cy + Math.sin(a) * d, rnd() * 6.3, S * .05, .6); } }      // where the ground gave way, a net of small ones
  });
  const spots = canvas(S, S, g => { g.fillStyle = '#808080'; g.fillRect(0, 0, S, S); for (let i = 0; i < 420; i++) { const r = S * (.012 + rnd() ** 2 * .16), x = rnd() * S, y = rnd() * S, v = rnd() < .5 ? 0 : 255; wrap(g, () => { const f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, `rgba(${v},${v},${v},.16)`); f.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2); }); } });
  const both = canvas(S, S, g => { const a = cracks.getContext('2d').getImageData(0, 0, S, S), b = spots.getContext('2d').getImageData(0, 0, S, S).data; for (let i = 0; i < b.length; i += 4) { a.data[i + 1] = b[i]; a.data[i + 2] = 0; } g.putImageData(a, 0, 0); });
  detail = new THREE.CanvasTexture(both); detail.wrapS = detail.wrapT = THREE.RepeatWrapping; detail.anisotropy = lite ? 4 : 8; return detail;
}
// m: a flat photo() material laid on a ribbon that knows lane = [metres right of the middle, metres along, half its width]. chalk: road paint, which only chips and fades
export function asphalt(m, chalk = false) {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m), map = { value: null };
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r); map.value = wearMap(); s.uniforms.wearMap = map;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 lane; varying vec3 vLane;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLane = lane;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLane; uniform sampler2D wearMap; float rHash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 rAt = vWP.xz; float rBlot = texture2D(wearMap, rAt / 7.3).g, rWide = texture2D(wearMap, rAt / 47.).g, rCrack = 0., rTrack = 0., rTar = 0.;
        ${chalk ? `float rChip = texture2D(wearMap, rAt / 1.9 + .37).g; if (rChip * .6 + rBlot * .4 + (rWide - .5) * .5 > .635) discard; diffuseColor.rgb *= .72 + .5 * (1. - rBlot);
          diffuseColor.rgb *= 1. - .6 * texture2D(wearMap, rAt / 5.1).r;` : `
        float rSide = abs(vLane.x), rEdge = vLane.z - rSide, rLane = abs(rSide - vLane.z * .5);
        if (rEdge < .02 + .34 * smoothstep(.38, .66, texture2D(wearMap, rAt / 1.7).g * .6 + rBlot * .4)) discard;                          // the edge has crumbled away in places
        // now and then a square was dug up and filled in with fresh tar
        vec2 rCell = vec2(step(0., vLane.x), floor(vLane.y / 13.)); float rLuck = rHash(rCell + floor(vLane.z * 7.)), rSeam = 0.;
        if (rLuck > .7) { vec2 q = vec2(rSide - vLane.z * (.3 + .4 * rHash(rCell + 3.)), fract(vLane.y / 13.) * 13. - 6.5) , size = vec2(.45 + rHash(rCell + 5.) * .7, .7 + rHash(rCell + 8.) * 3.4) + (rBlot - .5) * .16; vec2 d = size - abs(q); float in1 = min(d.x, d.y); rTar = smoothstep(0., .03, in1); rSeam = smoothstep(.07, .0, abs(in1)); }
        rCrack = max(texture2D(wearMap, rAt / 6.1).r, .8 * texture2D(wearMap, rAt.yx / 11.7 + .5).r) * smoothstep(.52, .76, rWide + rBlot * .25) * (1. - rTar);
        rTrack = smoothstep(.42, .08, abs(rLane - min(.72, vLane.z * .3)));       // polished by wheels
        float rOil = smoothstep(.45, .0, rLane) * smoothstep(.35, .7, rBlot);
        diffuseColor.rgb *= (.8 + .42 * rWide) * (.86 + .28 * rBlot) * (1. + .15 * rTrack) * (1. - .22 * rOil);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .56, rTar * .85); diffuseColor.rgb *= (1. - .52 * rCrack) * (1. - .4 * rSeam);
        float rDust = smoothstep(1.15, .0, rEdge + (rBlot - .5) * 2.2) * .62 + .16 * smoothstep(.55, .75, rWide) * (1. - rTrack);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.44, .35, .24) * (.7 + .5 * rBlot), rDust * (1. - .5 * rTar));`}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (chalk ? '' : 'roughnessFactor = clamp(roughnessFactor - .16 * rTrack - .12 * rTar + .2 * rCrack, .06, 1.);'));
  };
  m.customProgramCacheKey = () => key() + (chalk ? 'chalk' : 'asphalt'); return m;
}
// bare earth: greener where water stays, straw-coloured elsewhere, so it is not one brown sheet
export function wild(m) {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m), map = { value: null };
  m.onBeforeCompile = (s, r) => { before.call(m, s, r); map.value = wearMap(); s.uniforms.wearMap = map; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D wearMap;').replace('#include <color_fragment>', `#include <color_fragment>
    { float a = texture2D(wearMap, vWP.xz / 61.).g, b = texture2D(wearMap, vWP.zx / 9.7).g, far = smoothstep(18., 120., length(vViewPosition)); float green = smoothstep(.47, .62, a * .65 + b * .35); diffuseColor.rgb *= mix(vec3(1.02, .95, .84), vec3(.62, .78, .42), green * mix(.55, .8, far)) * (.86 + .3 * b); }`); };
  m.customProgramCacheKey = () => key() + 'wild'; return m;
}

// stone that stands in the tank: soaked and dark up to a line that rises and falls with the water, with a thread of froth on it
export function lapping(m, level) {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m), map = { value: null };
  m.onBeforeCompile = (s, r) => { before.call(m, s, r); map.value = wearMap(); Object.assign(s.uniforms, { wearMap: map, lapse: clock });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D wearMap; uniform float lapse;').replace('#include <color_fragment>', `#include <color_fragment>
      float lBlot = texture2D(wearMap, vWP.xz / 3.1 + lapse * .006).g, lAt = ${level.toFixed(3)} + .022 * sin(lapse * 1.1 + vWP.x * .7 + sin(vWP.z * .5) * 2.) + .018 * sin(lapse * 1.9 - vWP.z * .9), lOver = vWP.y - lAt, lWet = smoothstep(.17 + lBlot * .16, .0, lOver);
      diffuseColor.rgb *= mix(vec3(1.), vec3(.52, .5, .44), lWet); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.16, .2, .1), .4 * smoothstep(.1, -.06, lOver) * lBlot * 1.4); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8, .78, .7), smoothstep(.02, .004, abs(lOver - .008)) * smoothstep(.42, .62, lBlot) * .75);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .14, lWet * .85);'); };
  m.customProgramCacheKey = () => key() + 'lap'; return m;
}

// ---------- the dark patch where something meets the ground ----------
const soft = () => { const t = new THREE.CanvasTexture(canvas(64, 64, (g, w) => { const d = g.createImageData(w, w); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const u = Math.abs(x / 31.5 - 1), v = Math.abs(y / 31.5 - 1), k = Math.max(0, 1 - (u ** 3.2 + v ** 3.2) ** (1 / 3.2)); d.data.set([0, 0, 0, 255 * Math.min(1, k * 2.1) ** 1.35], (y * w + x) * 4); } g.putImageData(d, 0, 0); })); return t; };
let gloom = null; export const contact = () => gloom ??= Object.assign(new THREE.MeshBasicMaterial({ map: soft(), transparent: true, opacity: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -9, polygonOffsetUnits: -40 }), { userData: { decal: true } });
export const footprint = (w, l) => new THREE.PlaneGeometry(w, l).rotateX(-PI / 2).translate(0, .045, 0);

// ---------- bushes and flowers ----------
function blossom(hues, centre) {
  const t = new THREE.CanvasTexture(canvas(256, 256, g => { g.fillStyle = 'rgba(120,120,60,.012)'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 34; i++) { const x = 34 + rnd() * 188, y = 30 + rnd() * 196, r = 13 + rnd() * 13; if (i % 3 === 0) { g.fillStyle = `hsl(${80 + rnd() * 20},42%,${20 + rnd() * 14}%)`; g.beginPath(); g.ellipse(x, y, r * .5, r * 1.3, rnd() * 6, 0, 7); g.fill(); continue; }
    for (let k = 0; k < 6; k++) { const a = k * 1.05 + rnd() * .3; g.fillStyle = hues[Math.floor(rnd() * hues.length)]; g.beginPath(); g.ellipse(x + Math.cos(a) * r * .45, y + Math.sin(a) * r * .45, r * .55, r * .4, a, 0, 7); g.fill(); } g.fillStyle = centre; g.beginPath(); g.arc(x, y, r * .2, 0, 7); g.fill(); } }));
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// spots: lists of [x, y, up, turn, scale] for each kind of plant
export function plants(scatter, { hedge, pink, bed }) {
  const { fine, Soup, leafMaterial } = foliage(), V3 = (...a) => new THREE.Vector3(...a), far = lite ? 55 : 105, CELL = lite ? 120 : 60;
  const clump = (n, wide, tall, size, tint, only = () => true) => { const s = new Soup(), mid = V3(0, tall * .35, 0), normal = p => p.clone().sub(mid).setY(p.y - mid.y + .3).normalize(); for (let i = 0; i < (lite ? n * .6 : n); i++) { const a = rnd() * 6.28, e = Math.acos(1 - rnd() * 1.05), r = .55 + rnd() * .45, p = V3(Math.sin(e) * Math.cos(a) * wide * r, Math.max(.02, Math.cos(e) * tall * r), Math.sin(e) * Math.sin(a) * wide * r); if (!only(p)) continue; const out = p.clone().sub(V3(0, tall * .2, 0)).add(V3(rnd() - .5, rnd() * .5, rnd() - .5).multiplyScalar(.6)).normalize(), k = size * (.7 + rnd() * .6), right = V3(rnd() - .5, rnd() - .5, rnd() - .5).cross(out).normalize(), sh = .45 + .6 * r * Math.min(1, .5 + p.y / tall); s.card(p.addScaledVector(out, -k * .45), right.multiplyScalar(k), out.clone().multiplyScalar(k), normal, tint.map(v => v * sh)); } return s.geometry(); };
  const magenta = leafMaterial(blossom(['#d81b78', '#e8378f', '#b8125f', '#f06aa8'], '#f7e9b0'), .02), gold = leafMaterial(blossom(['#f08a12', '#f5a81c', '#e2670c', '#f7c02a'], '#8a3c08'), .02);
  const plant = (...a) => { for (const [m] of scatter(...a)) m.castShadow = !lite; };      // on a phone the dark patch below is shadow enough
  plant(clump(64, .85, 1.05, .7, [.8, 1, .7]), hedge, CELL, far, fine);
  plant(clump(60, 1.05, 1.7, .8, [.8, 1, .7]), pink, CELL, far, fine); plant(clump(52, 1.15, 1.85, .5, [1, 1, 1], p => p.y > .5), pink, CELL, far, magenta);
  plant(clump(34, .42, .3, .3, [.75, 1, .6]), bed, CELL, far * .7, fine); plant(clump(30, .42, .4, .22, [1.1, 1.05, 1]), bed, CELL, far * .7, gold);
  scatter(footprint(2.2, 2.2), [...hedge, ...pink], CELL, far * .7, contact());
}
