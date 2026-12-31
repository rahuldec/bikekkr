// How things look: photo surfaces, painted walls, trees, grass, water, sky light and the final image.
import * as THREE from 'three';
import { Water } from './vendor/Water.js';
import { Ripples } from './ripples.js';
import { HDRLoader } from './vendor/HDRLoader.js';

export const lite = matchMedia('(pointer: coarse)').matches;     // phones: no reflections, no corner shading, fewer leaves
let seed = 5;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const dark = { value: 0 };                               // 1 at night
export const wet = { value: 0 };                                // 1 when it rains
export const clock = { value: 0 }, sunDir = { value: V3(0, 1, 0) };
const art = {};

function level(img) {                                            // below the horizon the photo is smeared: fade it into the haze colour
  const c = document.createElement('canvas'), w = c.width = img.width, h = c.height = img.height, g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, h / 2 - 40, w, 24).data, a = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) a[k] += d[i + k] * 4 / d.length;
  a.forEach((v, k) => { a[k] = v * .45 + [222, 222, 214][k] * .55; });
  const f = g.createLinearGradient(0, h / 2 - 170, 0, h / 2 - 4); f.addColorStop(0, `rgba(${a.map(Math.round)},0)`); f.addColorStop(1, `rgb(${a.map(Math.round)})`); g.fillStyle = f; g.fillRect(0, h / 2 - 170, w, h / 2 + 170);
  return c;
}
export async function loadArt(renderer) {
  const load = async (name, srgb) => {
    const t = await new THREE.TextureLoader().loadAsync(`art/${lite && name !== 'sky' ? 'small/' : ''}${name}.jpg`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = lite ? 4 : 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  await Promise.all([...['road', 'earth', 'grass', 'paving', 'plaster'].flatMap(n => [load(n, true).then(t => { art[n] = t; }), load(n + '-n').then(t => { art[n + '-n'] = t; })]),
    load('sky', true).then(t => { art.sky = t; t.image = level(t.image); t.mapping = THREE.EquirectangularReflectionMapping; }),
    new HDRLoader().setDataType(THREE.FloatType).loadAsync('art/sky.hdr').then(t => { art.hdr = t; })]);
  // the sun is a separate light with shadows, so find it in the sky and take it out of the ambient light
  const { data, width: w, height: h } = art.hdr.image; let best = 0, at = 0;
  for (let i = 0; i < data.length; i += 4) { const l = data[i] + data[i + 1] + data[i + 2]; if (l > best) { best = l; at = i / 4; } for (let k = 0; k < 3; k++) data[i + k] = Math.min(data[i + k], 6); }
  const phi = ((at % w + .5) / w - .5) * 2 * Math.PI, up = (.5 - (Math.floor(at / w) + .5) / h) * Math.PI;
  sunDir.value.set(Math.cos(phi) * Math.cos(up), Math.sin(up), Math.sin(phi) * Math.cos(up));
  art.hdr.mapping = THREE.EquirectangularReflectionMapping; art.hdr.needsUpdate = true;
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromEquirectangular(art.hdr).texture;
  art.hdr.dispose(); pm.dispose();
  return { env, sky: art.sky, sun: sunDir.value };
}

// A standard material whose photo is laid on in world metres, so nothing needs texture coordinates.
// The photo is divided by its own average colour: vertex colours set the hue, the photo adds the detail.
export function photo(name, metres, { flat = false, bump = 1, strength = 1, patchy = .7, ...rest } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, ...rest });
  m.onBeforeCompile = s => {
    s.uniforms.wet = wet; s.uniforms.pMap = { value: art[name] }; s.uniforms.pNor = { value: art[name + '-n'] };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP, vWN;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wp4 = vec4(transformed, 1.); vec3 wn3 = objectNormal;
        #ifdef USE_INSTANCING
          wp4 = instanceMatrix * wp4; wn3 = mat3(instanceMatrix) * wn3;
        #endif
        vWP = (modelMatrix * wp4).xyz; vWN = mat3(modelMatrix) * wn3;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP, vWN; uniform sampler2D pMap, pNor; uniform float wet;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 pq = vWP * ${(1 / metres).toFixed(4)}, pw = pow(abs(normalize(vWN)), vec3(5.)); pw /= pw.x + pw.y + pw.z;
        vec3 pMean = texture2D(pMap, pq.xz, 14.).rgb, pc;
        ${flat ? `pc = mix(texture2D(pMap, pq.xz).rgb, texture2D(pMap, pq.zx * .37 + .3).rgb, .4) / pMean;
        pc *= mix(1., texture2D(pMap, pq.xz * .053, 2.).g / pMean.g, ${patchy.toFixed(2)});` : `pc = (texture2D(pMap, pq.zy).rgb * pw.x + texture2D(pMap, pq.xz).rgb * pw.y + texture2D(pMap, pq.xy).rgb * pw.z) / pMean;
        pc *= mix(1., texture2D(pMap, (pq.xz + pq.y) * .11, 1.).g / pMean.g, .5);`}
        ${lite ? '' : `// close by, the same photo again much smaller: grain where the big one goes soft
        float pNear = 1. - smoothstep(2.5, 11., length(vViewPosition)); if (pNear > 0.) { vec3 pf = ${flat ? 'texture2D(pMap, pq.xz * 5.3 + .2).rgb' : 'texture2D(pMap, pq.zy * 4.7).rgb * pw.x + texture2D(pMap, pq.xz * 4.7).rgb * pw.y + texture2D(pMap, pq.xy * 4.7).rgb * pw.z'}; pc *= mix(vec3(1.), pf / pMean, .55 * pNear); }`}
        float pTone = clamp(pc.g, .5, 1.5); diffuseColor.rgb *= mix(vec3(1.), pc, ${strength.toFixed(2)});
        ${flat ? 'vec2 pw2 = vWP.xz; float pool = wet * smoothstep(.05, .42, sin(pw2.x * .83 + sin(pw2.y * .71) * 1.4) * sin(pw2.y * .57 + sin(pw2.x * .39) * 1.9) + .22 * sin(pw2.x * 2.3 + pw2.y * 1.7)); diffuseColor.rgb *= 1. - .4 * wet - .2 * pool;' : 'diffuseColor.rgb *= 1. - .16 * wet;'}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor * (1.3 - .38 * pTone), .05, 1.);\n'
        // patches rubbed smooth beside dull ones; glass keeps its own polish
        + `float pWorn = smoothstep(${name === 'plaster' ? '.96, 1.04' : '.9, 1.1'}, texture2D(pMap, ${flat ? 'pq.xz' : '(pq.xz + pq.y)'} * .19 + .6, 2.).b / pMean.b); if (roughnessFactor > .3) roughnessFactor = clamp(roughnessFactor * mix(1.12, .55, pWorn), .3, 1.);\n` + (flat ? 'roughnessFactor = mix(roughnessFactor, mix(.42, .06, pool), wet);' : 'roughnessFactor *= 1. - .35 * wet;'))
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 N = normalize((vec4(normal, 0.) * viewMatrix).xyz);
        ${flat ? `vec3 t = texture2D(pNor, pq.xz).xyz * 2. - 1.; t.xy *= 1. - .9 * pool; N = normalize(vec3(t.x * ${bump.toFixed(2)} + N.x, N.y, t.y * ${bump.toFixed(2)} + N.z));` : `vec3 a = texture2D(pNor, pq.zy).xyz * 2. - 1., b = texture2D(pNor, pq.xz).xyz * 2. - 1., c = texture2D(pNor, pq.xy).xyz * 2. - 1.;
        a.xy *= ${bump.toFixed(2)}; b.xy *= ${bump.toFixed(2)}; c.xy *= ${bump.toFixed(2)};
        N = normalize(vec3(a.z * N.x, a.y + N.y, a.x + N.z) * pw.x + vec3(b.x + N.x, b.z * N.y, b.y + N.z) * pw.y + vec3(c.x + N.x, c.y + N.y, c.z * N.z) * pw.z);`}
        normal = normalize((viewMatrix * vec4(N, 0.)).xyz); }`);
  };
  m.customProgramCacheKey = () => [name, metres, flat, bump, strength, patchy].join();
  return m;
}

// ---------- walls: colour, depth and shine painted together ----------
function facade(w, h, draw) {
  const make = fill => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = fill; g.fillRect(0, 0, w, h); return g; };
  const col = make('#fff'), hi = make('#808080'), ro = make('#e6e6e6'), grey = v => `rgb(${v},${v},${v})`;
  const shape = (path, { c, z, r }) => { for (const [g, f] of [[col, c], [hi, z === undefined ? null : grey(z)], [ro, r === undefined ? null : grey(r)]]) if (f) { g.fillStyle = f; g.beginPath(); path(g); g.fill(); } };
  draw({ shape, rect: (x, y, a, b, o) => shape(g => g.rect(x, y, a, b), o), shade: (x, y, a, b, from, to) => { const l = col.createLinearGradient(0, y, 0, y + b); l.addColorStop(0, from); l.addColorStop(1, to); col.fillStyle = l; col.fillRect(x, y, a, b); } });
  const H = hi.getImageData(0, 0, w, h).data, N = hi.createImageData(w, h), at = (x, y) => H[(((y + h) % h) * w + (x + w) % w) * 4];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const nx = (at(x - 1, y) + at(x - 2, y) - at(x + 1, y) - at(x + 2, y)) / 60, ny = (at(x, y + 1) + at(x, y + 2) - at(x, y - 1) - at(x, y - 2)) / 60, l = Math.hypot(nx, ny, 1);
    N.data.set([128 + nx / l * 127, 128 + ny / l * 127, 128 + 127 / l, 255], (y * w + x) * 4);
  }
  hi.putImageData(N, 0, 0);
  const tex = (g, srgb) => { const t = new THREE.CanvasTexture(g.canvas); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map: tex(col, true), normalMap: tex(hi), roughnessMap: tex(ro) };
}
function windowAt(p, x, y, w, h, glass) {                       // frame, two glass leaves, grille, sunshade
  p.rect(x - 12, y - 12, w + 24, h + 24, { c: '#e9e4da', z: 150 }); p.rect(x, y, w, h, { c: '#4c3524', z: 70, r: 150 });
  for (const k of [0, 1]) p.rect(x + 8 + k * (w / 2 - 2), y + 8, w / 2 - 14, h - 16, { c: glass, z: 45, r: 22 });
  for (let k = 1; k < 7; k++) p.rect(x + k * w / 7 - 2, y, 4, h, { c: '#3a3a3a', z: 100, r: 120 });
  for (const k of [.3, .65]) p.rect(x, y + h * k, w, 4, { c: '#3a3a3a', z: 100, r: 120 });
  p.rect(x - 26, y - 40, w + 52, 22, { c: '#cfc8bb', z: 235 }); p.shade(x - 26, y - 18, w + 52, 44, '#0000006b', '#00000000');
  p.rect(x - 16, y + h + 12, w + 32, 12, { c: '#d9d2c4', z: 200 }); p.shade(x - 4, y + h + 24, w + 8, 80, '#4a3a2a30', '#4a3a2a00');   // sill and rain stain
}
const PANE = '.34 * (1. - smoothstep(.1, .22, roughnessFactor))';     // only the glass is painted this smooth
const occupied = m => {                                          // at night about half the rooms have a light on
  const before = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s, r) => { before.call(m, s, r); s.uniforms.dark = dark; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float dark;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    if (dark > 0.) { vec3 room = floor((cameraPosition + (vec4(-vViewPosition, 0.) * viewMatrix).xyz) / vec3(5., 3.2, 5.)); float lot = fract(sin(dot(room, vec3(12.9, 78.2, 37.7))) * 43758.5); totalEmissiveRadiance += dark * step(.5, lot) * (1. - smoothstep(.1, .22, roughnessFactor)) * mix(vec3(1., .62, .26), vec3(.75, .9, 1.), step(.86, lot)) * .55; }`); };
  m.customProgramCacheKey = () => key() + 'rooms'; return m;
};
export function wallMaterials() {
  const upper = facade(2048, 512, p => {
    p.shade(0, 0, 2048, 60, '#0000001c', '#00000000'); p.rect(0, 494, 2048, 18, { c: '#d8d2c6', z: 190 });
    for (let i = 0; i < 4; i++) {
      const x = i * 512;
      if (i === 2) {
        p.rect(x + 160, 96, 192, 398, { c: '#4c3524', z: 60, r: 150 }); for (const k of [0, 1]) for (const y of [116, 300]) p.rect(x + 176 + k * 84, y, 76, 160, { c: '#5f432d', z: 85, r: 130 });
        p.rect(x + 110, 52, 292, 24, { c: '#cfc8bb', z: 235 }); p.shade(x + 110, 76, 292, 60, '#00000070', '#00000000');
        p.rect(x + 40, 300, 432, 10, { c: '#6d7072', z: 240, r: 110 }); for (let k = 0; k < 19; k++) p.rect(x + 42 + k * 23.6, 306, 6, 186, { c: '#5c5f61', z: 225, r: 110 });
        p.rect(x + 28, 484, 456, 26, { c: '#c9c1b2', z: 250 });
      } else windowAt(p, x + 146, 140, 220, 220, i === 1 ? '#5c7480' : '#3d4d55');
      p.rect(x + 500, 0, 8, 494, { c: '#8f8a80', z: 175, r: 140 });                // drain pipe
    }
  });
  const street = facade(2048, 512, p => {
    p.shade(0, 330, 2048, 182, '#6b553c00', '#6b553c66'); p.rect(0, 420, 2048, 92, { c: '#b9a992', z: 150 }); p.shade(0, 440, 2048, 72, '#40302000', '#40302080');
    p.rect(50, 110, 420, 402, { c: '#2c3a42', z: 40, r: 120 }); for (let k = 0; k < 15; k++) p.rect(58 + k * 28.4, 112, 9, 400, { c: '#8296a0', z: 170, r: 90 }); for (const y of [130, 300, 470]) p.rect(50, y, 420, 14, { c: '#8296a0', z: 180, r: 90 });
    p.rect(30, 70, 460, 28, { c: '#cfc8bb', z: 235 }); p.shade(30, 98, 460, 50, '#00000070', '#00000000');
    windowAt(p, 660, 150, 216, 200, '#48606b');
    p.rect(1050, 110, 450, 402, { c: '#8d979b', z: 90, r: 95 }); for (let y = 112; y < 512; y += 15) { p.rect(1050, y, 450, 7, { c: '#9ba5a9', z: 130, r: 90 }); p.rect(1050, y + 7, 450, 2, { c: '#5e676b' }); }
    p.rect(1034, 24, 482, 78, { c: '#b4382a', z: 215, r: 110 }); p.rect(1046, 34, 458, 58, { c: '#c9503a', z: 205, r: 110 }); p.shade(1034, 102, 482, 40, '#00000080', '#00000000');
    p.rect(1690, 120, 200, 392, { c: '#4a2f1c', z: 70, r: 140 }); for (const k of [0, 1]) for (const y of [142, 324]) p.rect(1708 + k * 88, y, 76, 160, { c: '#6b4529', z: 100, r: 120 }); p.rect(1784, 310, 12, 26, { c: '#c9a24a', z: 200, r: 60 });
    p.rect(1650, 78, 280, 26, { c: '#cfc8bb', z: 235 }); p.shade(1650, 104, 280, 46, '#00000070', '#00000000');
  });
  const carved = facade(1024, 1024, p => {
    p.rect(0, 60, 1024, 26, { c: '#efe7dc', z: 230 }); p.rect(0, 92, 1024, 60, { z: 150 }); for (let k = 0; k < 16; k++) p.shape(g => g.arc(32 + k * 64, 122, 22, 0, 7), { c: '#e6dccd', z: 200 });
    p.rect(0, 158, 1024, 34, { c: '#f3ece2', z: 245 }); p.shade(0, 192, 1024, 60, '#00000055', '#00000000');
    for (const x of [30, 914]) { p.rect(x, 192, 80, 748, { c: '#f1e9dd', z: 190 }); p.rect(x - 14, 192, 108, 40, { z: 220 }); p.rect(x - 14, 890, 108, 50, { z: 220 }); p.rect(x + 26, 250, 28, 620, { c: '#e2d6c5', z: 160 }); }
    const arch = k => g => { const a = 512 - 270 * k, b = 512 + 270 * k, t = 940, s = 520, n = 250 + (1 - k) * 260; g.moveTo(a, t); g.lineTo(a, s); g.quadraticCurveTo(a + 20 * k, n + 90, 512, n); g.quadraticCurveTo(b - 20 * k, n + 90, b, s); g.lineTo(b, t); };
    p.shape(arch(1.1), { c: '#f3ece2', z: 215 }); p.shape(arch(1), { c: '#dccdb9', z: 150 }); p.shape(arch(.88), { c: '#a88a70', z: 100 }); p.shape(arch(.76), { c: '#34251d', z: 30, r: 235 });
    p.rect(0, 940, 1024, 84, { c: '#e6dccd', z: 220 }); p.shade(0, 960, 1024, 64, '#3a2a1c00', '#3a2a1c66');
  });
  return { upper: occupied(mirrored(photo('plaster', 2.6, { ...upper, roughness: 1 }), PANE)), street: occupied(mirrored(photo('plaster', 2.6, { ...street, roughness: 1 }), PANE)), carved: photo('plaster', 1.7, { ...carved, roughness: 1, bump: .7 }) };
}

// ---------- trees ----------
function leafTexture(heart) {                                   // a sprig of leaflets, or a spray of heart-shaped peepal leaves
  const c = document.createElement('canvas'), S = c.width = c.height = 512, g = c.getContext('2d');
  g.fillStyle = 'rgba(82,104,40,.012)'; g.fillRect(0, 0, S, S);
  const leaf = (x, y, a, l, w) => {
    g.save(); g.translate(x, y); g.rotate(a); const t = 22 + rnd() * 20, f = g.createLinearGradient(-w, 0, w, 0); f.addColorStop(0, `hsl(${74 + rnd() * 18},46%,${t - 8}%)`); f.addColorStop(.5, `hsl(${74 + rnd() * 14},44%,${t}%)`); f.addColorStop(1, `hsl(${76 + rnd() * 16},46%,${t - 4}%)`);
    g.fillStyle = f; g.beginPath(); g.moveTo(0, 0); if (heart) { g.bezierCurveTo(-w * 1.5, -l * .1, -w, -l * .62, 0, -l); g.bezierCurveTo(w, -l * .62, w * 1.5, -l * .1, 0, 0); } else { g.quadraticCurveTo(-w, -l * .4, w * .3, -l); g.quadraticCurveTo(w, -l * .45, 0, 0); } g.fill();
    g.strokeStyle = '#c9cf8a55'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -l * .85); g.stroke(); g.restore();
  };
  for (let s = 0; s < (heart ? 5 : 9); s++) {
    const a = (s / (heart ? 4 : 8) - .5) * 2.5, L = 230 + rnd() * 200, bend = (rnd() - .5) * .7; let x = S / 2, y = S - 14, d = a;
    for (let i = 0; i < (heart ? 7 : 15); i++) {
      const k = L / (heart ? 7 : 15), nx = x + Math.sin(d) * k, ny = y - Math.cos(d) * k; g.strokeStyle = '#5a5a2c'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); x = nx; y = ny; d += bend / 12;
      if (i > 1) for (const e of [-1, 1]) heart ? leaf(x, y, d + e * (.7 + rnd() * .5), 58 + rnd() * 26, 27) : leaf(x, y, d + e * (.95 + rnd() * .3), 46 + rnd() * 18, 10);
    }
    leaf(x, y, d, heart ? 80 : 52, heart ? 28 : 11);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function leafMaterial(map, sway) {
  const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, alphaTest: .4, side: THREE.DoubleSide, roughness: .62 });
  m.alphaToCoverage = true;
  m.onBeforeCompile = s => {
    s.uniforms.clock = clock; s.uniforms.toSun = sunDir; s.uniforms.dark = dark;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float clock;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          transformed.xz += sin(clock * 1.7 + instanceMatrix[3].xz * .4 + position.yx * 1.3) * ${sway.toFixed(3)} * position.y;
        #endif`);
    // leaves are lit like one soft crown, not as separate cards, and glow when the sun is behind them
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 toSun; uniform float dark;').replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(.95, 1., .45) * .5 * (1. - dark) * pow(max(0., dot(-normalize(vViewPosition), (viewMatrix * vec4(toSun, 0.)).xyz)), 3.);');
  };
  m.customProgramCacheKey = () => 'leaf' + sway;
  return m;
}
class Soup {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; }
  tri(...v) { for (const [p, n, u, c] of v) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(...u); this.c.push(...c); } }
  card(o, right, up, normal, shade) {
    const a = o.clone().addScaledVector(right, -.5), b = o.clone().addScaledVector(right, .5), c = b.clone().add(up), d = a.clone().add(up), q = [[a, normal(a), [0, 0], shade], [b, normal(b), [1, 0], shade], [c, normal(c), [1, 1], shade], [d, normal(d), [0, 1], shade]];
    this.tri(q[0], q[1], q[2]); this.tri(q[0], q[2], q[3]);
  }
  limb(a, b, r, s, sides, col) {
    const d = b.clone().sub(a).normalize(), x = V3(d.y, d.z, d.x).cross(d).normalize(), y = d.clone().cross(x), at = (o, k, i) => { const t = i / sides * Math.PI * 2, n = x.clone().multiplyScalar(Math.cos(t)).addScaledVector(y, Math.sin(t)); return [o.clone().addScaledVector(n, k), n, [0, 0], col]; };
    for (let i = 0; i < sides; i++) { this.tri(at(a, r, i), at(a, r, i + 1), at(b, s, i + 1)); this.tri(at(a, r, i), at(b, s, i + 1), at(b, s, i)); }
  }
  geometry() { const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); return g; }
}
function grow({ trunk, crown, top, leaves, size, bark, tint, column }) {   // one tree, in a detailed and a distant version
  const near = { wood: new Soup(), leaf: new Soup() }, away = { wood: new Soup(), leaf: new Soup() }, mid = V3(0, (trunk + top) / 2, 0), tips = [];
  const inside = p => Math.hypot(p.x / crown, (p.y - mid.y) / ((top - trunk) / 2), p.z / crown);
  const branch = (a, dir, len, r, depth) => {
    let p = a; const steps = depth === 0 ? 4 : 3;
    for (let i = 0; i < steps; i++) {
      dir = dir.clone().add(V3(rnd() - .5, (rnd() - .4) * .5, rnd() - .5).multiplyScalar(depth ? .45 : .16)).normalize();
      const q = p.clone().addScaledVector(dir, len / steps), s = r * .82; near.wood.limb(p, q, r, s, depth === 0 ? 9 : depth === 1 ? 6 : 4, bark); if (depth === 0) away.wood.limb(p, q, r, s, 5, bark);
      p = q; r = s; if (depth > 0) tips.push([p, dir]);
      if (depth < 2 && (depth || i > 1)) for (let k = 0; k < (depth ? 2 : 4); k++) { const t = rnd() * 6.28, e = column ? .2 : .35 + rnd() * .5; branch(p, V3(Math.cos(t), e, Math.sin(t)).normalize(), len * (depth ? .55 : crown / trunk * .8), r * .55, depth + 1); }
    }
  };
  if (column) { near.wood.limb(V3(0, 0, 0), V3(0, top * .9, 0), .15, .04, 7, bark); away.wood.limb(V3(0, 0, 0), V3(0, top * .5, 0), .15, .08, 4, bark); } else branch(V3(0, -.1, 0), V3(0, 1, 0), trunk + .8, crown * .075, 0);
  const normal = p => { const n = p.clone().sub(mid); n.y = n.y * 1.2 + crown * .35; return n.normalize(); };
  const count = lite ? leaves * .5 : leaves;
  for (let i = 0; i < count; i++) {
    let p, out;
    if (column) { const t = i / count, a = rnd() * 6.28, r = crown * (1 - t * .85) * (.35 + rnd() * .65); p = V3(Math.cos(a) * r, trunk + (top - trunk) * t, Math.sin(a) * r); out = V3(Math.cos(a), -1.1, Math.sin(a)); }
    else if (i % 3) { const [q, d] = tips[Math.floor(rnd() * tips.length)]; p = q.clone(); out = d.clone().add(V3(rnd() - .5, rnd() * .6 - .2, rnd() - .5)); }
    else { do p = V3((rnd() * 2 - 1) * crown, trunk + rnd() * (top - trunk), (rnd() * 2 - 1) * crown); while (Math.abs(inside(p) - .72) > .24); out = p.clone().sub(mid).add(V3(rnd() - .5, rnd() - .3, rnd() - .5).multiplyScalar(crown)); }
    out.normalize(); const k = size * (.75 + rnd() * .55), right = V3(rnd() - .5, rnd() - .5, rnd() - .5).cross(out).normalize(), e = Math.min(1, inside(p)), b = .42 + .62 * e * e, sh = tint.map(v => v * b * (.9 + rnd() * .2));
    p.addScaledVector(out, -k * .3); near.leaf.card(p, right.clone().multiplyScalar(k), out.clone().multiplyScalar(k), normal, sh);
    if (i % 4 === 0) away.leaf.card(p.clone().addScaledVector(out, -k * .4), right.multiplyScalar(k * 1.9), out.multiplyScalar(k * 1.9), normal, sh);
  }
  return [near, away].map(t => ({ wood: t.wood.geometry(), leaf: t.leaf.geometry() }));
}
let sprigs = null; export const foliage = () => ({ fine: sprigs ??= leafMaterial(leafTexture(false), .006), Soup, leafMaterial });
export function trees() {
  const { fine } = foliage(), broad = leafMaterial(leafTexture(true), .006), bark = photo('earth', 1.1, { bump: 1.2 });
  return [
    { leaf: fine, forms: grow({ trunk: 2.6, crown: 3.3, top: 8.6, leaves: 540, size: 1.45, bark: [.2, .15, .11], tint: [.95, 1, .85] }) },          // neem
    { leaf: broad, forms: grow({ trunk: 2.4, crown: 4.4, top: 10.5, leaves: 620, size: 1.7, bark: [.3, .27, .23], tint: [.85, 1, .8] }) },         // peepal
    { leaf: fine, forms: grow({ trunk: .9, crown: 1.15, top: 10, leaves: 380, size: 1.2, bark: [.24, .2, .16], tint: [.6, .78, .55], column: true }) }  // ashoka
  ].map(t => ({ ...t, bark }));
}

// ---------- grass that follows the rider ----------
// grows(x, y): 0 for bare ground, 1 for a lawn, less for wild tufts
export function grass(grows) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.fillStyle = 'rgba(98,120,48,.012)'; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 70; i++) { const x = rnd() * 256, h = 40 + rnd() * 84, l = (rnd() - .5) * 46; g.fillStyle = `hsl(${68 + rnd() * 22},${38 + rnd() * 16}%,${28 + rnd() * 24}%)`; g.beginPath(); g.moveTo(x - 3, 128); g.quadraticCurveTo(x + l * .3, 128 - h * .6, x + l, 128 - h); g.quadraticCurveTo(x + l * .3 + 3, 128 - h * .5, x + 3, 128); g.fill(); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const s = new Soup(), up = () => V3(0, 1, 0); for (let i = 0; i < 3; i++) { const a = i * 1.05; s.card(V3(0, 0, 0), V3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(.62), V3(0, .2, 0), up, [1, 1, 1]); }
  const N = lite ? 3000 : 11000, R = lite ? 14 : 26, hue = new THREE.Color(), DRY = [[1.75, 1.2, .95], [1.25, 1, .7], [1.6, 1.08, .8], [.95, .9, .6]], mesh = new THREE.InstancedMesh(s.geometry(), leafMaterial(map, .16), N), m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = V3(0, 1, 0), k = Math.sqrt(Math.PI * R * R / N);
  mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.setColorAt(0, hue); let at = null;
  return { mesh, follow(x, y) {
    if (at && Math.hypot(at[0] - x, at[1] - y) < 2) return; at = [x, y]; let n = 0;
    for (let i = Math.floor((x - R) / k); i * k < x + R; i++) for (let j = Math.floor((y - R) / k); j * k < y + R && n < N; j++) {
      const h = Math.abs(Math.sin(i * 127.1 + j * 311.7) * 43758.5) % 1, h2 = h * 97 % 1, px = (i + h) * k, py = (j + h2) * k, d = Math.hypot(px - x, py - y);
      if (d > R) continue; const lush = grows(px, py); if (!lush || lush < 1 && h2 > lush) continue; mesh.setColorAt(n, lush < 1 ? hue.setRGB(...DRY[Math.floor(h * 4)]) : hue.setRGB(.86 + h * .2, .92 + h2 * .14, .8));
      mesh.setMatrixAt(n++, m.compose(V3(px, 0, -py), q.setFromAxisAngle(Y, h * 6.28), V3(1, 1, 1).multiplyScalar((lush < 1 ? .5 + h * 1.1 : .75 + h2 * .8) * Math.min(1, (R - d) / 7))));
    }
    mesh.count = n; mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
  } };
}

// ---------- water with real reflections ----------
const SEA = /* glsl */`
  uniform sampler2D normalSampler, ripple; uniform vec4 spot;      // spot: where the rippled square is, its size
  vec2 wave(vec2 p, float size, float a, float speed) { float c = cos(a), s = sin(a); vec2 q = vec2(c * p.x + s * p.y, c * p.y - s * p.x) / size; q.x -= time * speed / size; vec2 g = texture2D(normalSampler, q).rg * 2.008 - 1.004; return vec2(c * g.x - s * g.y, s * g.x + c * g.y); }
  float lace(vec2 p) { return texture2D(normalSampler, p / 2.3).b * .62 + texture2D(normalSampler, vec2(.8 * p.x + .6 * p.y, .8 * p.y - .6 * p.x) / .87 + .3).b * .38; }
  // slope of the water east and north, and how much foam covers it: a light wind from four sides, in lanes, and the waves something pushed up
  vec3 sea(vec2 p, out float wind) {
    wind = mix(.4, 1.3, smoothstep(.36, .64, texture2D(normalSampler, p / 230. + time * .003).r)); vec2 g = wave(p, 19., .35, 1.5) * .10 + wave(p, 6.7, -.55, .9) * .15 * wind + wave(p, 2.9, 1.15, .6) * .17 * wind + wave(p, 1.13, -1.3, .42) * .15 * wind;
    vec3 r = texture2D(ripple, p / spot.z).rgb; float near = 1. - smoothstep(.34, .47, max(abs(p.x - spot.x), abs(p.y - spot.y)) / spot.z), f = r.b * near; g += (r.rg * 255. - 128.) / 255. * near;
    return vec3(g, smoothstep(1.02 - f, 1.55 - f, lace(p + g * .5)) * smoothstep(0., .12, f)); }`;
export function waterSurface(polys, level) {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), d = g.createImageData(S, S), waves = Array.from({ length: 34 }, () => { const f = 3 + rnd() * 26, a = rnd() * 6.28; return [Math.round(Math.cos(a) * f), Math.round(Math.sin(a) * f), rnd() * 6.28, 1 / Math.sqrt(f)]; });
  const G = 14, dots = Array.from({ length: G * G }, () => [rnd(), rnd()]), film = (x, y) => { let a = 9, b = 9; const u = x / S * G, v = y / S * G, i = Math.floor(u), j = Math.floor(v); for (let n = -1; n < 2; n++) for (let m = -1; m < 2; m++) { const [p, q] = dots[(j + n + G) % G * G + (i + m + G) % G], r = Math.hypot(i + m + p - u, j + n + q - v); if (r < a) { b = a; a = r; } else if (r < b) b = r; } return Math.max(0, 1 - (b - a) * 1.7) ** 1.3; };      // the walls between bubbles
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let a = 0, b = 0; for (const [u, v, p, k] of waves) { const s = Math.cos((u * x + v * y) / S * 6.2832 + p) * k; a += s * u; b += s * v; } d.data.set([128 + a * 1.5, 128 + b * 1.5, film(x, y) * 255, 255], (y * S + x) * 4); }
  g.putImageData(d, 0, 0); const n = new THREE.CanvasTexture(c); n.wrapS = n.wrapT = THREE.RepeatWrapping; n.flipY = false; n.anisotropy = lite ? 4 : 8;
  const ripples = new Ripples(lite ? 128 : 256), stirred = new THREE.DataTexture(ripples.pixels, ripples.N, ripples.N); stirred.wrapS = stirred.wrapT = THREE.RepeatWrapping; stirred.minFilter = stirred.magFilter = THREE.LinearFilter;
  const extra = { ripple: { value: stirred }, spot: { value: new THREE.Vector4(0, 0, ripples.size, 0) }, foamColor: { value: new THREE.Color('#e9e9e2') } };
  const geo = new THREE.ShapeGeometry(polys.map(p => new THREE.Shape(p.map(a => new THREE.Vector2(...a)))));
  const w = new Water(geo, { textureWidth: 768, textureHeight: 768, waterNormals: n, sunDirection: sunDir.value, sunColor: '#fff0d8', waterColor: '#32553f' });
  Object.assign(w.material.uniforms, extra, { time: clock });
  w.material.fragmentShader = /* glsl */`
    uniform sampler2D mirrorSampler; uniform mat4 textureMatrix; uniform float alpha, time; uniform vec3 sunColor, sunDirection, eye, waterColor, foamColor; varying vec4 mirrorCoord, worldPosition;
    ${SEA}
    #include <common>
    #include <packing>
    #include <bsdfs>
    #include <fog_pars_fragment>
    #include <logdepthbuf_pars_fragment>
    #include <lights_pars_begin>
    #include <shadowmap_pars_fragment>
    #include <shadowmask_pars_fragment>
    void main() {
      #include <logdepthbuf_fragment>
      vec3 P = worldPosition.xyz, E = eye - P; float far = length(E), wind; E /= far; vec3 s = sea(vec2(P.x, -P.z), wind), N = normalize(vec3(-s.x, 1., s.y)); float blur = smoothstep(12., 140., far), rough = mix(.012, .075, blur) * wind;
      // follow the reflected ray to about where it lands, and look that point up in the mirror picture; far off, one pixel holds many ripples, so the picture is drawn out towards the eye
      vec2 to = normalize(E.xz + 1e-5); vec3 seen = vec3(0.); float D = clamp(far * .55, 1.2, 60.);
      for (int i = -1; i < 3; i++) { vec3 R = reflect(-E, normalize(N + vec3(to.x, 0., to.y) * (float(i) - .5) * rough)); R.y = abs(R.y) + .004; vec4 q = textureMatrix * vec4(P + R * D, 1.); seen += min(texture2D(mirrorSampler, clamp(q.xy / q.w, .002, .998)).rgb, vec3(6.)); } seen *= .25;
      float shade = getShadowMask(), face = max(dot(E, N), .015), F = .02 + .98 * pow(1. - face, 5. - 1.1 * blur) / (1. + .5 * blur), glint = pow(max(dot(E, reflect(-sunDirection, N)), 0.), mix(900., 130., blur)) * mix(14., 2.5, blur);
      vec3 body = waterColor * (.6 + .4 * shade) * (.75 + .5 * face) + sunColor * waterColor * max(dot(N, sunDirection), 0.) * .35 * shade;      // silt lit from inside
      vec3 c = mix(body, seen + sunColor * glint * shade, F); c = mix(c, foamColor * (.55 + .45 * shade), s.z * .88); gl_FragColor = vec4(c, alpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`;
  const plain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#3a7360', roughness: .08, metalness: .2 }));      // phones, and far away: the same waves under a sky that is not a mirror picture
  plain.material.onBeforeCompile = m => {
    Object.assign(m.uniforms, extra, { time: clock, normalSampler: { value: n } }); m.vertexShader = m.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 spotAt;').replace('#include <project_vertex>', '#include <project_vertex>\nspotAt = (modelMatrix * vec4(transformed, 1.)).xyz;');
    m.fragmentShader = m.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 spotAt; uniform float time;\n${SEA}`).replace('#include <map_fragment>', 'float wind; vec3 waves = sea(vec2(spotAt.x, -spotAt.z), wind); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8), waves.z * .88);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, .85, waves.z);').replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(-waves.x, 1., waves.y, 0.)).xyz);')
      .replace('#include <opaque_fragment>', `{ vec3 back = (vec4(reflect(-normalize(vViewPosition), normal), 0.) * viewMatrix).xyz; float side = atan(back.z, back.x), line = .045 + .03 * sin(side * 9. + 1.) + .022 * sin(side * 23.) + .014 * sin(side * 61.);      // the dark band of trees and houses round the tank, which the sky picture does not hold
        outgoingLight *= mix(vec3(1.), vec3(.5, .46, .42), smoothstep(line + .05, line - .02, back.y)); }
      #include <opaque_fragment>`);
  };
  const root = new THREE.Group(); root.add(w, plain); root.rotation.x = -Math.PI / 2; root.position.y = level; w.receiveShadow = true;
  // reflections show only the light far-away trees: ripples hide the difference and it saves a lot of drawing
  const turn = { now: true }, hidden = [], lighten = (list, fine, all) => { const draw = w.onBeforeRender, close = hidden, away = list.filter(m => m.userData.from > 0); hidden.push(...list.filter(m => m.userData.from < 0)); w.onBeforeRender = (...a) => { if (!turn.now) return; const was = close.map(m => m.visible), had = away.map(m => m.visible); const tiny = all.filter(m => m.visible && m.userData.seems < .025); tiny.forEach(m => { m.visible = false; }); const had2 = fine.map(m => m.count > 0 && m.visible); fine.forEach((m, i) => { if (had2[i]) { m.userData.full = m.geometry; m.geometry = m.geometry.userData.coarse(); } }); close.forEach(m => { m.visible = false; }); away.forEach(m => { m.visible = m.userData.inReach; }); draw(...a); close.forEach((m, i) => { m.visible = was[i]; }); away.forEach((m, i) => { m.visible = had[i]; }); fine.forEach((m, i) => { if (had2[i]) m.geometry = m.userData.full; }); tiny.forEach(m => { m.visible = true; }); }; };
  // once a frame, with the middle of the water that can be stirred up
  const stir = (dt, x, y) => { ripples.move(x, y); extra.spot.value.set(ripples.x, ripples.y, ripples.size, 0); if (ripples.update(dt)) stirred.needsUpdate = true; };
  return { root, ripples, stir, sky: t => { plain.material.envMap = t; plain.material.needsUpdate = true; }, lighten, hidden, turn, sea: w.material.uniforms, mirror: on => { w.visible = on && !lite; plain.visible = !w.visible; } };
}

// One pixel that is not a number, in the picture that shiny things reflect, spreads through its smaller copies and turns the whole bike white. So every surface is kept between 0 and 30; max comes first, as it turns such a value into 0.
const WIDE = 2040;
// long shadows of houses, walls and trees beyond the reach of the sharp map. It holds only what stands still: things that move would leave their shadow behind until the next redraw
export function distant(renderer, scene, sun, splits, movers) {
  const light = new THREE.DirectionalLight('#000', 0), at = new THREE.Vector3(1e9, 0, 0), dir = new THREE.Vector3(), now = new THREE.Vector3(); light.castShadow = true; light.shadow.mapSize.setScalar(WIDE); light.shadow.bias = -.0008; light.shadow.normalBias = .35; light.shadow.autoUpdate = false;
  Object.assign(light.shadow.camera, { left: -300, right: 300, top: 300, bottom: -300, near: 10, far: 1100 }); scene.add(light, light.target);
  const nowhere = new THREE.PerspectiveCamera(1, 1, .1, 1), dot = new THREE.WebGLRenderTarget(1, 1); nowhere.position.y = 9e4; nowhere.lookAt(0, 1e5, 0);      // the map is drawn as part of a picture, so one of a single empty dot is taken
  return () => {
    now.subVectors(sun.position, sun.target.position).normalize(); if (at.distanceTo(sun.target.position) < 110 && dir.distanceTo(now) < .001 && light.shadow.map) return;
    at.copy(sun.target.position); dir.copy(now); light.target.position.copy(at); light.position.copy(at).addScaledVector(dir, 550); light.updateMatrixWorld(); light.target.updateMatrixWorld();
    const still = new Set(splits.flatMap(l => [l.near, l.away])), off = []; const visit = o => { if (movers.includes(o)) { if (o.visible) { off.push([o, 'visible']); o.visible = false; } return; } if (o.isInstancedMesh && o.castShadow && !still.has(o) && !o.frustumCulled) { off.push([o, 'castShadow']); o.castShadow = false; } o.children.forEach(visit); }; visit(scene);
    const extra = splits.map(l => l.away).filter(o => !o.castShadow); for (const o of extra) o.castShadow = true;      // far trees cast none in the sharp map
    light.shadow.needsUpdate = true; sun.shadow.autoUpdate = false; renderer.setRenderTarget(dot); renderer.render(scene, nowhere); renderer.setRenderTarget(null); sun.shadow.autoUpdate = true; for (const o of extra) o.castShadow = false; for (const [o, k] of off) o[k] = true;
  };
}
// shadows of the sun: sharp where a thing touches the ground, softer the further away it is, and fading out before the shadow map ends (150 m wide, 390 m deep; see game.js). Only the edges pay for it: all lit or all dark is settled in five looks
{
  const chunk = THREE.ShaderChunk.shadowmap_pars_fragment, from = chunk.indexOf('vec2 texelSize'), to = chunk.indexOf('* 0.2;', from) + 6; if (from < 0 || to < 6) throw new Error('three.js has changed its shadows');
  const fade = 'vec2 rim = abs(shadowCoord.xy - .5); shadow = mix(shadow, 1., smoothstep(.43, .495, max(rim.x, rim.y)));';
  // computers have a second map, 600 m wide and rarely redrawn, that takes over there (distant, below); it is told apart by its size
  THREE.ShaderChunk.shadowmap_pars_fragment = chunk.slice(0, from) + (lite ? chunk.slice(from, to) + fade : `
    float phi = interleavedGradientNoise(gl_FragCoord.xy) * PI2, dark = 0., tall = 0.; const float M = 1. / 150., D = 1. / 390.;
    #define LOOK(o, up) texture(shadowMap, vec3(shadowCoord.xy + (o), shadowCoord.z + dot(o, lean) - (up) * D))
    for (int i = 0; i < 5; i++) { vec2 o = i == 0 ? vec2(0.) : vogelDiskSample(i - 1, 4, phi) * .36 * M; dark += 1. - LOOK(o, 0.); }
    if (dark < .01 || dark > 4.99) shadow = dark < .01 ? 1. : 0.; else {
      for (int i = 0; i < 4; i++) { vec2 o = vogelDiskSample(i, 4, phi) * .36 * M; tall += (1. - LOOK(o, 1.5)) * 3. + (1. - LOOK(o, 6.)) * 7.; }      // how many metres off is what blocks the sun
      float r = clamp(.04 + tall / max(dark, 1.) * .036, .04, .42) * M; shadow = 0.; for (int i = 0; i < 10; i++) { vec2 o = vogelDiskSample(i, 10, phi) * r; shadow += LOOK(o, 0.) * .1; }
    }
    `) + chunk.slice(to);
  // the ground leans away from the light, so its own depth changes across the area looked at
  if (!lite) THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace('float getShadow( sampler2DShadow', `
    #if NUM_DIR_LIGHT_SHADOWS > 1
      float wideShadow() { vec3 q = vDirectionalShadowCoord[1].xyz / vDirectionalShadowCoord[1].w; q.z += directionalLightShadows[1].shadowBias; vec2 rim = abs(q.xy - .5); float edge = max(rim.x, rim.y); if (edge > .5 || q.z > 1.) return 1.;
        float phi = interleavedGradientNoise(gl_FragCoord.xy) * PI2, s = 0.; for (int i = 0; i < 4; i++) s += texture(directionalShadowMap[1], vec3(q.xy + vogelDiskSample(i, 4, phi) * 1.3 / FARSIZE, q.z)) * .25; return mix(s, 1., smoothstep(.42, .5, edge)); }
    #endif
    float getShadow( sampler2DShadow`.replace('FARSIZE', WIDE.toFixed(1))).replace('float shadow = 1.0;', `if (shadowMapSize.x == ${WIDE.toFixed(1)}) return 1.;\n      float shadow = 1.0;`).replace('return mix( 1.0, shadow, shadowIntensity );', `
      vec2 rim = abs(shadowCoord.xy - .5); float gone = smoothstep(.43, .495, max(rim.x, rim.y));
      #if NUM_DIR_LIGHT_SHADOWS > 1
        if (gone > 0.) shadow = mix(shadow, wideShadow(), gone);
      #else
        shadow = mix(shadow, 1., gone);
      #endif
      return mix( 1.0, shadow, shadowIntensity );`).replace('bool inFrustum', `vec3 sx = dFdx(shadowCoord.xyz), sy = dFdy(shadowCoord.xyz); float area = sx.x * sy.y - sx.y * sy.x; vec2 lean = abs(area) < 1e-14 ? vec2(0.) : vec2(sy.y * sx.z - sx.y * sy.z, sx.x * sy.z - sy.x * sx.z) / area; lean *= min(1., 3. / max(length(lean), 1e-4));
      bool inFrustum`);
}
THREE.ShaderChunk.opaque_fragment = 'outgoingLight = min(max(outgoingLight, vec3(0.)), vec3(30.));\n' + THREE.ShaderChunk.opaque_fragment;

// ---------- reflections: a small picture of the street around the rider, taken one side at a time ----------
const seen = { mTex: { value: null }, mAt: { value: V3(0, 1.8, 0) } };
// base: how mirror-like the surface is seen straight on (GLSL); metal: tints what it reflects with its own colour
export function mirrored(m, base, { metal = false, helpers = '' } = {}) {
  if (lite) return m;
  const before = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = (s, r) => {
    before?.call(m, s, r); Object.assign(s.uniforms, seen);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform samplerCube mTex; uniform vec3 mAt;').replace('#include <opaque_fragment>', `{
      ${helpers} vec3 mV = (vec4(-vViewPosition, 0.) * viewMatrix).xyz, mN = normalize((vec4(mix(nonPerturbedNormal, normal, .06), 0.) * viewMatrix).xyz), mR = reflect(normalize(mV), mN), mO = cameraPosition + mV - mAt;
      float mB = dot(mO, mR), mL = max(14., length(mO) * 1.3), mF = clamp(${base}, 0., 1.); vec3 mD = mO + mR * (sqrt(mB * mB - dot(mO, mO) + mL * mL) - mB);
      mF += (1. - mF) * pow(1. - clamp(dot(-normalize(mV), mN), 0., 1.), 5.) * step(.001, mF); outgoingLight = mix(outgoingLight, textureCube(mTex, mD${metal ? ', 1.' : ''}).rgb${metal ? ' * diffuseColor.rgb * 1.1' : ''}, mF); }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => (key?.() ?? '') + base + metal + helpers; return m;
}
export function surroundings(renderer, scene, hidden) {
  if (lite) return { look() {}, all() {} };
  const pair = [0, 1].map(() => new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })), eyes = new THREE.CubeCamera(.3, 170, pair[0]), at = V3(0, 1.8, 0); let face = 0, into = 0;
  eyes.coordinateSystem = renderer.coordinateSystem; eyes.updateCoordinateSystem(); seen.mTex.value = pair[1].texture;
  const side = (x, z) => {                                       // drawn into one cube while the other is on show
    if (!face) { at.set(x, 1.8, z); eyes.position.copy(at); eyes.updateMatrixWorld(true); }
    const was = hidden.map(o => o.visible); hidden.forEach(o => { o.visible = false; }); const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
    pair[into].texture.generateMipmaps = face === 5;            // smaller copies, once all six sides are in, keep thin chrome from glittering
    renderer.setRenderTarget(pair[into], face); renderer.render(scene, eyes.children[face]); renderer.setRenderTarget(null);
    renderer.shadowMap.autoUpdate = auto; hidden.forEach((o, i) => { o.visible = was[i]; });
    if (++face === 6) { face = 0; seen.mTex.value = pair[into].texture; seen.mAt.value.copy(at); into = 1 - into; }
  };
  return { look: side, all(x, z) { face = 0; for (let i = 0; i < 6; i++) side(x, z); } };
}

// ---------- the final image: corner shading, haze that matches the sky, film colour ----------
const KEEP = 3, SHUTTER = 1 / 120;                           // motion blur: looks along the smear; things that travel with the view and stay sharp
export function pipeline(renderer, scene, camera) {
  const main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const half = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }), ao = half(), soft = half(), shafts = half(), beams = half(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), page = new THREE.Scene(); quad.frustumCulled = false; page.add(quad);
  const u = { tCol: { value: main.texture }, tDep: { value: main.depthTexture }, tIn: { value: null }, tSoft: { value: soft.texture }, tBeams: { value: beams.texture }, tSun: { value: null }, sunAt: { value: new THREE.Matrix4() }, focus: { value: 10 }, blurry: { value: 0 }, tSky: { value: art.sky }, proj: { value: camera.projectionMatrix }, world: { value: camera.matrixWorld }, px: { value: new THREE.Vector2() }, haze: { value: 900 }, dark, mist: { value: 0 }, sun: { value: sunDir.value }, tGlow: { value: null }, tWide: { value: null }, low: { value: V3(1, 1, 1) }, high: { value: V3(1, 1, 1) }, rich: { value: 1 }, step1: { value: new THREE.Vector2() }, move: { value: new THREE.Vector3() }, keep: { value: Array.from({ length: KEEP }, () => new THREE.Vector4(0, -99, 0, 0)) } }, was = new THREE.Vector3(NaN), went = new THREE.Vector3(), turned = new THREE.Quaternion(); let then = 0;
  const small = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }), glow = [small(), small()], wide = lite ? glow : [small(), small()];      // the glow at two sizes: a tight one round each light and a broad soft one; phones make do with one
  const vert = 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const head = 'varying vec2 v; uniform sampler2D tCol, tDep, tIn, tSoft, tBeams, tSky; uniform mat4 proj, world; uniform vec2 px; uniform float haze; vec3 at(vec2 p) { float z = proj[3][2] / (texture2D(tDep, p).r * 2. - 1. + proj[2][2]); return vec3((p * 2. - 1.) * z / vec2(proj[0][0], proj[1][1]), -z); }\n';
  const shade = new THREE.ShaderMaterial({ defines: lite ? { NEAR: 7 } : { NEAR: 11, BOUNCE: 1 }, uniforms: u, vertexShader: vert, depthTest: false, depthWrite: false, fragmentShader: head + `void main() {
    vec3 p = at(v); if (p.z < -110.) { gl_FragColor = vec4(0., 0., 0., 1.); return; }
    vec3 r = at(v + vec2(px.x, 0.)) - p, l = p - at(v - vec2(px.x, 0.)), t = at(v + vec2(0., px.y)) - p, b = p - at(v - vec2(0., px.y));
    vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(b.z) ? t : b));
    float spin = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832, sum = 0.;
    for (int i = 0; i < NEAR; i++) {      // from the crack under a tyre to the shade under a balcony
      float k = (float(i) + .5) / float(NEAR), R = mix(.12, 2.8, k * k), a = spin + float(i) * 2.4;
      vec2 o = vec2(cos(a), sin(a)) * R * proj[1][1] * .5 / -p.z; o.x *= px.x / px.y; o = clamp(o, -.12, .12);
      vec3 d = at(v + o) - p; float L = length(d);
      sum += max(0., dot(d / max(L, 1e-4), n) - .06 - .0012 * -p.z) * smoothstep(R * 2.2, R * .4, L);
    }
    vec3 near = vec3(0.);
    #ifdef BOUNCE      // light bounced once off what stands close by: a red wall warms the floor beside it
    for (int i = 0; i < 7; i++) {
      float R = mix(.5, 4.5, (float(i) + .5) / 7.), a = spin + 1.2 + float(i) * 2.4; vec2 o = vec2(cos(a), sin(a)) * R * proj[1][1] * .5 / -p.z; o.x *= px.x / px.y; o = clamp(o, -.25, .25); vec2 q = v + o; if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) continue;
      vec3 d = at(q) - p; float L = length(d); near += min(texture2D(tCol, q).rgb, vec3(3.)) * max(0., dot(d / max(L, 1e-4), n) - .08) * smoothstep(7., 1.5, L); }
    #endif
    gl_FragColor = vec4(near / 7., clamp(1. - sum / float(NEAR) * 3., 0., 1.)); }` });
  const blur = new THREE.ShaderMaterial({ uniforms: u, vertexShader: vert, depthTest: false, depthWrite: false, fragmentShader: head + `void main() {
    float z = at(v).z, w = 0.; vec4 s = vec4(0.);
    for (int i = -2; i <= 1; i++) for (int j = -2; j <= 1; j++) { vec2 q = v + (vec2(i, j) + .5) * px; float k = 1. / (.05 + abs(at(q).z - z)); s += texture2D(tIn, q) * k; w += k; }
    gl_FragColor = s / w; }` });
  // sunlight hanging in the air: walk from the eye towards what is seen and ask the shadow map how much of the way is lit. r: light gathered close by, g: how much of the way is lit
  const march = new THREE.ShaderMaterial({ uniforms: u, vertexShader: vert, depthTest: false, depthWrite: false, fragmentShader: head + `uniform sampler2DShadow tSun; uniform mat4 sunAt; void main() {
    vec3 p = at(v), eye = world[3].xyz, d = mat3(world) * normalize(p); float L = min(length(p), 70.), spin = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), lit = 0., sum = 0.;
    for (int i = 0; i < 14; i++) { vec3 w = eye + d * L * (float(i) + spin) / 14.; vec4 s = sunAt * vec4(w, 1.); vec3 e = abs(s.xyz - .5); float l = max(e.x, max(e.y, e.z)) < .5 ? texture(tSun, s.xyz) : 1.; lit += l; sum += l * exp(-max(0., w.y) * .09); }
    gl_FragColor = vec4(sum / 14. * (1. - exp(-L * .022)), lit / 14., 0., 1.); }` });
  const bright = new THREE.ShaderMaterial({ uniforms: u, vertexShader: vert, depthTest: false, depthWrite: false, fragmentShader: head + `void main() {
    vec3 s = vec3(0.); for (int i = 0; i < 4; i++) { vec2 q = v + (vec2(i & 1, i >> 1) - .5) * px * ${lite ? 4 : 2}.; vec3 c = min(texture2D(tCol, q).rgb, vec3(9.)); float l = max(c.r, max(c.g, c.b)); s += c * smoothstep(1.3, 3.2, l) * step(texture2D(tDep, q).r, .99999); }
    gl_FragColor = vec4(s * .25, 1.); }` });
  const spread = new THREE.ShaderMaterial({ uniforms: u, vertexShader: vert, depthTest: false, depthWrite: false, fragmentShader: `varying vec2 v; uniform sampler2D tGlow; uniform vec2 step1; void main() { vec3 s = vec3(0.); float w = 0.; for (int i = -6; i <= 6; i++) { float k = exp(-float(i * i) / 14.); s += texture2D(tGlow, v + step1 * float(i)).rgb * k; w += k; } gl_FragColor = vec4(s / w, 1.); }` });
  const finish = new THREE.ShaderMaterial({ uniforms: u, vertexShader: vert, depthTest: false, depthWrite: false, defines: lite ? { TAPS: 5 } : { TAPS: 12, BEAMS: 1 }, fragmentShader: head + `uniform sampler2D tGlow, tWide; uniform vec3 sun, move, low, high; uniform float rich; uniform vec4 keep[${KEEP}]; uniform float dark, mist, focus, blurry;
    float soft(float z) { return blurry * clamp(abs(1. - focus / max(z, .1)) - .3, 0., .7); }      // how far out of focus something z metres away is, as a share of the picture's height
    bool rides(vec3 p) { vec3 w = (world * vec4(p, 1.)).xyz; for (int i = 0; i < ${KEEP}; i++) if (w.y > keep[i].y - .7 && distance(w, keep[i].xyz) < keep[i].w) return true; return false; }
    // edges a little stronger, never past what is already around them, so nothing gets a halo
    vec3 crisp(vec3 c) { vec2 e = px * .5; vec3 a = texture2D(tCol, v + vec2(e.x, 0.)).rgb, b = texture2D(tCol, v - vec2(e.x, 0.)).rgb, f = texture2D(tCol, v + vec2(0., e.y)).rgb, g = texture2D(tCol, v - vec2(0., e.y)).rgb; return clamp(c + (c - (a + b + f + g) * .25) * .55, min(c, min(min(a, b), min(f, g))), max(c, max(max(a, b), max(f, g)))); }
    // what the bike rushes past smears along its way across the picture; only the camera's travel counts, so looking around stays clear
    vec3 seen(vec3 p) {
      vec3 c = texture2D(tCol, v).rgb, o = p + move; vec2 go = (o.xy / -min(o.z, -.3) - p.xy / -p.z) * vec2(proj[0][0], proj[1][1]) * .5; float l = length(go); go *= min(1., .04 / max(l, 1e-5)) * smoothstep(.16, .5, length(v - .5)); l = length(go);      // only the edges of the view streak; where one is riding to stays clear
      float wide = soft(-p.z), many = ${lite ? 5 : 9}.; if (l < .0012 || rides(p)) { if (wide < .0006 || wide < .0025 && texture2D(tDep, v).r == 1.) return crisp(c); go = vec2(0.); many = wide < .0025 ? 5. : 12.; }      // the slight softness of riding needs few samples, and none in the smooth sky
      float spin = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), n = 1.;
      for (int i = 0; i < TAPS; i++) { if (float(i) >= many) break; float k = (float(i) + spin) / many, a = float(i) * 2.4 + spin * 6.28; vec2 q = v + go * (k - .5) + vec2(cos(a) * proj[0][0] / proj[1][1], sin(a)) * sqrt(k) * wide; if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) continue;
        vec3 s = at(q); if (rides(s) || s.z > p.z && soft(-s.z) < wide * .5) continue; c += min(texture2D(tCol, q).rgb, vec3(9.)); n += 1.; }      // sharp things in front do not smear into what is behind them
      return c / n; }
    vec3 film(vec3 x) { x = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777) * x; x = (x * (x + .0245786) - .000090537) / (x * (.983729 * x + .432951) + .238081); return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * x, 0., 1.); }
    vec3 srgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
    void main() {
      vec3 p = at(v), c = seen(p), d = normalize(mat3(world) * p); float z = texture2D(tDep, v).r, toSun = max(0., dot(d, sun)), dusk = pow(toSun, 5.) * .24 + pow(toSun, 40.) * .3; dusk *= (1. - dark) * (1. - mist);
      #ifdef BEAMS
        vec2 air = mix(texture2D(tBeams, v).rg, vec2(0., 1.), mist); dusk *= mix(.35, 1., air.g);
      #endif
      if (z < 1.) {
          vec4 g = texture2D(tSoft, v); float a = mix(1., g.a, smoothstep(.9, 2.6, length(p))); vec3 own = c / (max(c.r, max(c.g, c.b)) + .12); c *= mix(vec3(a), vec3(1.), .35 * vec3(1., .82, .7) * a); c += own * g.rgb * .9;
        c += (texture2D(tGlow, v).rgb * .6 + texture2D(tWide, v).rgb * .8) * mix(.3, .6, dark);
        c = film(c * vec3(1.16, 1.1, 1.02)); d.y = max(d.y, .015);
        vec3 far = texture2D(tSky, vec2(atan(d.z, d.x) / 6.28318 + .5, asin(d.y) / 3.14159 + .5), 5.).rgb;
        float f = 1. - exp(-pow(length(p) / haze, 1.6) * 2.2); far = mix(far, mix(vec3(.86, .78, .66), vec3(.03, .03, .05), dark), .22);         c = mix(c, far, clamp(f + .05 * smoothstep(10., 140., length(p)), 0., 1.)); c += (1. - c) * vec3(1., .74, .42) * dusk * smoothstep(25., 330., length(p));      // dust in the air lights up towards the sun
      } else c += (1. - c) * vec3(1., .78, .5) * (dusk * .8 + (1. - dark) * (1. - mist) * .16 * smoothstep(.22, 0., d.y)) + (texture2D(tGlow, v).rgb * .5 + texture2D(tWide, v).rgb) * mix(.1, .5, dark);
      #ifdef BEAMS
        c += (1. - clamp(c, 0., 1.)) * mix(vec3(1., .86, .66), vec3(1., .66, .36), step(.01, dark)) * air.r * (.03 + .26 * pow(toSun, 4.));
      #endif
      c = srgb(clamp(c, 0., 1.)); c = mix(c, c * c * (3. - 2. * c), .22); float tone = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(tone), c, rich) * mix(low, high, smoothstep(.05, .8, tone));      // the grade: one tint for shadows, another for highlights
      c *= 1. - .22 * pow(length(v - .5) * 1.25, 3.); gl_FragColor = vec4(c + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255., 1.); }` });
  return {
    sky(t, mist, [low, high, rich]) { u.tSky.value = t; u.mist.value = mist; u.low.value.set(...low); u.high.value.set(...high); u.rich.value = rich; },
    size() { const s = renderer.getDrawingBufferSize(new THREE.Vector2()); main.setSize(s.x, s.y); for (const t of [ao, soft, shafts, beams]) t.setSize(s.x >> 1, s.y >> 1); u.px.value.set(2 / s.x, 2 / s.y); for (const t of glow) t.setSize(s.x >> (lite ? 3 : 2), s.y >> (lite ? 3 : 2)); if (!lite) for (const t of wide) t.setSize(s.x >> 4, s.y >> 4); },
    render(time, haze, movers = [], sun, focus = 10, blurry = 0) {                         // movers: [x, height, z, radius] of the player's vehicle and those keeping up with it; none: no motion blur
      const dt = time - then; clock.value = then = time; u.haze.value = haze;
      went.subVectors(camera.position, was); was.copy(camera.position); const jump = !(went.length() < 3 && dt > .001 && dt < .1);      // a cut to another place is not speed
      if (jump || !movers.length) u.move.value.set(0, 0, 0); else u.move.value.lerp(went.multiplyScalar(SHUTTER / dt * Math.min(1, Math.max(0, went.length() / dt - 7) / 14)).applyQuaternion(turned.copy(camera.quaternion).invert()), .35);
      u.keep.value.forEach((k, i) => movers[i] ? k.set(...movers[i]) : k.set(0, -99, 0, 0));
      u.focus.value = focus; u.blurry.value += ((lite ? 0 : blurry) - u.blurry.value) * .08;      // the lens eases from one setting to the next
      renderer.setRenderTarget(main); renderer.render(scene, camera);
      const pass = (m, to, from) => { quad.material = m; u.tIn.value = from?.texture ?? null; renderer.setRenderTarget(to); renderer.render(page, flat); }; pass(shade, ao); pass(blur, soft, ao);
      if (!lite && u.mist.value < 1 && sun.shadow.map) { u.tSun.value = sun.shadow.map.depthTexture; u.sunAt.value.copy(sun.shadow.matrix); pass(march, shafts); pass(blur, beams, shafts); }
      quad.material = bright; renderer.setRenderTarget(glow[0]); renderer.render(page, flat); quad.material = spread;
      const smear = (from, [a, b]) => { for (const [src, to, x, y] of [[from, b, 1.5, 0], [b, a, 0, 1.5]]) { u.tGlow.value = src.texture; u.step1.value.set(x / a.width, y / a.height); renderer.setRenderTarget(to); renderer.render(page, flat); } };
      smear(glow[0], glow); if (!lite) smear(glow[0], wide); u.tGlow.value = glow[0].texture; u.tWide.value = wide[0].texture;
      quad.material = finish; renderer.setRenderTarget(null); renderer.render(page, flat);
    }
  };
}
