// Day and evening, in clear air, fog or rain: their skies and light, and lamps that really light what is around them. Everything is switched by numbers the shaders already hold, so nothing is rebuilt.
import * as THREE from 'three';
import { lite, dark, sunDir, wet } from './look.js';
import { KINDS } from './drive.js';

const SLOTS = lite ? 12 : 28, lampAt = new Float32Array(SLOTS * 4), lampHue = new Float32Array(SLOTS * 4);      // the nearest lamps: place and reach, colour (its last number is 0 when the slot is empty)
export const beacons = [];
// a lamp at map metres x, y and height h. power lights the ground, 0 means only the bulb is seen; size is how wide it glows
export const shine = (x, y, h, hue = '#ffd9a0', power = 1.1, reach = 13, size = 1) => { beacons.push({ x, y, h, hue: new THREE.Color(hue).toArray(), power, reach, size }); };
// the same for models set down by scatter(): u to the side and w back from the model's middle
export const shineOn = (items, u, h, w, ...rest) => { for (const [x, y, up, turn] of items) shine(x + u * Math.cos(turn) + w * Math.sin(turn), y + u * Math.sin(turn) - w * Math.cos(turn), up + h, ...rest); };

// every ordinary material adds up the lamps in reach; typed arrays are shared by all of them, not copied
for (const kind of ['physical', 'standard']) Object.assign(THREE.ShaderLib[kind].uniforms, { lampAt: { value: lampAt }, lampHue: { value: lampHue } });
THREE.ShaderChunk.lights_pars_begin += `
#ifdef STANDARD
  uniform vec4 lampAt[${SLOTS}], lampHue[${SLOTS}];
#endif`;
THREE.ShaderChunk.lights_fragment_end += `
#ifdef STANDARD
  if (lampHue[0].w > 0.) { vec3 nAt = cameraPosition + (vec4(-vViewPosition, 0.) * viewMatrix).xyz, nUp = (vec4(normal, 0.) * viewMatrix).xyz, nSum = vec3(0.);
    for (int i = 0; i < ${SLOTS}; i++) { if (lampHue[i].w <= 0.) break; vec3 to = lampAt[i].xyz - nAt; float far2 = dot(to, to), k = 1. - far2 / (lampAt[i].w * lampAt[i].w); if (k > 0.) nSum += lampHue[i].rgb * k * k * max(0., dot(to, nUp) / sqrt(far2 + .01) * .85 + .15); }
    reflectedLight.directDiffuse += nSum * diffuseColor.rgb; }
#endif`;

function overcast(high, low) {                                    // one grey sheet, a little lumpy, paler towards the ground
  const c = document.createElement('canvas'), w = c.width = 1024, h = c.height = 512, g = c.getContext('2d'), f = g.createLinearGradient(0, 0, 0, h / 2); let seed = 3; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  f.addColorStop(0, high); f.addColorStop(1, low); g.fillStyle = f; g.fillRect(0, 0, w, h); g.filter = 'blur(14px)';
  for (let i = 0; i < 90; i++) { const x = rnd() * w, y = rnd() * h * .42, l = 30 + rnd() * 90; g.fillStyle = i % 2 ? '#ffffff14' : '#00000012'; for (const wrap of [-w, 0, w]) { g.beginPath(); g.ellipse(x + wrap, y, l, 6 + rnd() * 12, 0, 0, 7); g.fill(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; t.wrapS = THREE.RepeatWrapping; return t;
}

function sunsetSky() {                                           // a hazy winter sky, orange low down
  const c = document.createElement('canvas'), w = c.width = 2048, h = c.height = 1024, g = c.getContext('2d'), f = g.createLinearGradient(0, 0, 0, h / 2); let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  [[0, '#5f6784'], [.45, '#8d8088'], [.72, '#c79a7c'], [.9, '#e8a765'], [1, '#e3a26c']].forEach(([k, hex]) => f.addColorStop(k, hex)); g.fillStyle = f; g.fillRect(0, 0, w, h);
  const d = sunDir.value, x = (Math.atan2(d.z, d.x) / 2 / Math.PI + .5) * w, y = (.5 - Math.asin(d.y) / Math.PI) * h;
  g.filter = 'blur(5px)'; for (let i = 0; i < 46; i++) { const cx = rnd() * w, cy = h * (.24 + rnd() * .19), l = 60 + rnd() * 190; g.fillStyle = i % 3 ? '#ffc79a30' : '#7a636e30'; for (const wrap of [-w, 0, w]) { g.beginPath(); g.ellipse(cx + wrap, cy, l, 3 + rnd() * 5, 0, 0, 7); g.fill(); } } g.filter = 'none';
  for (const [r, hex] of [[420, '#ffb45c66'], [130, '#ffd48a88'], [34, '#fff0c0cc']]) for (const wrap of [-w, 0, w]) { const s = g.createRadialGradient(x + wrap, y, 0, x + wrap, y, r); s.addColorStop(0, hex); s.addColorStop(1, hex.slice(0, 7) + '00'); g.fillStyle = s; g.fillRect(x + wrap - r, y - r, r * 2, r * 2); }
  g.fillStyle = '#fffbe6'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; t.wrapS = THREE.RepeatWrapping; return t;
}

// how strong the sky light is, the sun, light from above and from the ground, glitter and body of the water; haze: metres until things fade; mist: how much the sky hides the sun
const CLEAR = [{ ambient: 1.4, sun: '#ffd9a6', power: 4.6, above: '#dbe6f5', below: '#d9a873', glint: '#fff0d8', water: '#505f49', foam: '#e6e8e2', haze: 850, mist: 0 },
  { ambient: .62, sun: '#ff9a52', power: 3.4, above: '#e6bd9f', below: '#8a5a44', glint: '#ffae62', water: '#59604a', foam: '#c9a78c', haze: 850, mist: 0, paint: sunsetSky }];
const LOOKS = [CLEAR,                                          // by weather (clear, fog, rain), then by time (day, evening)
  [{ ...CLEAR[0], ambient: 1.05, sun: '#fff1dc', power: 1.1, glint: '#8c8a84', water: '#6a7166', haze: 105, mist: 1, paint: () => overcast('#c3c7c6', '#d9d8d1') }, { ...CLEAR[1], ambient: .52, sun: '#ffbd8c', power: .8, glint: '#6b5747', water: '#5a5a52', haze: 105, mist: 1, paint: () => overcast('#80828d', '#c4a593') }],
  [{ ...CLEAR[0], ambient: .8, sun: '#e8eef2', power: .5, above: '#c3ced8', below: '#8d8578', glint: '#4c5054', water: '#4a544a', haze: 400, mist: 1, paint: () => overcast('#66707a', '#a5abac') }, { ...CLEAR[1], ambient: .42, sun: '#d9b9a4', power: .45, above: '#a7a2ad', below: '#5c4f4a', glint: '#3d3632', water: '#40443c', haze: 340, mist: 1, paint: () => overcast('#454b5b', '#8a7d7c') }]];
const AZ = 243 * Math.PI / 180, UP = 8 * Math.PI / 180, LOW = [Math.sin(AZ) * Math.cos(UP), Math.sin(UP), -Math.cos(AZ) * Math.cos(UP)];      // where the winter sun goes down here: west-south-west

// cars: how many vehicles there can be
export function evening(scene, { sun, hemi, sea, pond, film, day }, cars) {
  const N = beacons.length, all = N + cars * 2 + 1, at = new Float32Array(all * 3), hue = new Float32Array(all * 4), g = new THREE.BufferGeometry(), tall = { value: 900 }; const skies = { '0,0': day }, high = sunDir.value.clone(); let now = 0, air = 0, count = 0;
  beacons.forEach((b, i) => { at.set([b.x, b.h, -b.y], i * 3); hue.set([...b.hue, b.size], i * 4); });
  g.setAttribute('position', new THREE.BufferAttribute(at, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('hue', new THREE.BufferAttribute(hue, 4).setUsage(THREE.DynamicDrawUsage));
  const bulbs = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { tall },
    vertexShader: 'attribute vec4 hue; varying vec4 l; varying float far; uniform float tall; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); float d = length(p.xyz); p.xyz *= max(.2, 1. - .45 / d); gl_Position = projectionMatrix * p; float s = hue.w * tall * 1.9 / max(.3, d); gl_PointSize = clamp(s, 5., 300.); far = smoothstep(40., 6., s); l = vec4(hue.rgb, hue.w > 0. ? clamp(s / 3., .25, 1.) * exp(-d / 900.) : 0.); }',
    fragmentShader: 'varying vec4 l; varying float far; void main() { float r = length(gl_PointCoord - .5) * 2.; if (r > 1. || l.w < .02) discard; float core = smoothstep(mix(.16, .75, far), mix(.07, .1, far), r), halo = (1. - r) * (1. - r) * .32; gl_FragColor = vec4((l.rgb * halo + mix(l.rgb, vec3(1.), .55 * l.g) * core * 4.) * l.w, 1.); }' }));
  bulbs.frustumCulled = bulbs.visible = false; bulbs.renderOrder = 19; scene.add(bulbs);
  return {
    get lit() { return now > 0; }, get next() { return now ? 'Day' : 'Evening'; }, get weather() { return air; }, get haze() { return LOOKS[air][now].haze; }, bulbs, turn() { this.set(1 - now, air); },
    set(which, weather = air) {                                // which: 0 day, 1 evening; weather: 0 clear, 1 fog, 2 rain
      now = which; air = weather; const l = LOOKS[air][now]; if (now) sunDir.value.set(...LOW); else sunDir.value.copy(high);
      const sky = skies[[air, now]] ??= l.paint(); dark.value = now * .22; wet.value = +(air === 2); bulbs.visible = this.lit; count = 0; lampHue.fill(0); scene.background = sky; film.sky(sky, l.mist); pond(sky); scene.environmentIntensity = l.ambient;
      sun.color.set(l.sun); sun.intensity = l.power; hemi.color.set(l.above); hemi.groundColor.set(l.below); sea.sunColor.value.set(l.glint); sea.waterColor.value.set(l.water); sea.foamColor.value.set(l.foam);
    },
    draw(camera, bike, list, height) {                         // bike: { x, y, heading, up }
      if (!now) return; const dim = .55; tall.value = height; const eye = camera.position, fx = Math.sin(bike.heading), fy = Math.cos(bike.heading);
      list.forEach((v, k) => { if (k >= cars) return; const { L, W } = KINDS[v.kind], s = v.hx, c = v.hy, front = s * (eye.x - v.x) + c * (-eye.z - v.y) > 0, i = N + k * 2, a = L * (front ? .47 : -.47), o = W > 1.3 ? W * .33 : 0, x = v.x + s * a, z = -v.y - c * a, h = front ? .72 : .84, one = front ? [1, .93, .75, .75] : [1, .06, .03, .32];      // the pair at the end that shows; narrow ones have a single lamp
        at.set([x + c * o, h, z + s * o, x - c * o, h, z - s * o], i * 3); hue.set([...one, ...one.slice(0, 3), o ? one[3] : 0], i * 4); });
      g.attributes.position.needsUpdate = g.attributes.hue.needsUpdate = true;
      if (count++ % 3 === 0) {                                  // which lamps are nearest to what the rider sees
        const cx = bike.x + fx * 9, cy = bike.y + fy * 9, near = []; for (const b of beacons) if (b.power) {      // the great landmarks count as nearer, so they stay lit across the water
          const d = (Math.hypot(b.x - cx, b.y - cy) - b.reach) * (b.power > 1.25 ? .4 : 1); if (d < 90) near.push([d, b]); }
        near.sort((p, q) => p[0] - q[0]); const last = near[SLOTS - 1]?.[0] ?? 90; lampHue.fill(0);
        near.slice(0, SLOTS - 1).forEach(([d, b], i) => { const k = dim * b.power * 1.35 * Math.min(1, Math.max(.001, (last - d) / Math.max(2, (last + 14) * .2))); lampAt.set([b.x, b.h, -b.y, b.reach], (i + 1) * 4); lampHue.set([b.hue[0] * k, b.hue[1] * k, b.hue[2] * k, 1], (i + 1) * 4); });
      }
      lampAt.set([bike.x + fx * 5, bike.up + 1.9, -bike.y - fy * 5, 14], 0); lampHue.set([2.3 * dim, 2 * dim, 1.45 * dim, 1], 0);      // the bike's own headlamp. shortcut: a pool of light ahead of it, not a beam; use a spotlight if it must throw shadows
    }
  };
}
