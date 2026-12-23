// Evening: a night sky, and lamps that really light what is around them. Everything is switched by numbers the shaders already hold, so nothing is rebuilt.
import * as THREE from 'three';
import { lite, dark, sunDir } from './look.js';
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

function nightSky() {
  const c = document.createElement('canvas'), w = c.width = 2048, h = c.height = 1024, g = c.getContext('2d'), f = g.createLinearGradient(0, 0, 0, h / 2); let seed = 9; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  f.addColorStop(0, '#05070f'); f.addColorStop(.7, '#0b0f1e'); f.addColorStop(1, '#262433'); g.fillStyle = f; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 330; i++) { g.fillStyle = `rgba(225,232,255,${.15 + rnd() ** 3 * .8})`; g.fillRect(rnd() * w, rnd() * h * .44, 1, 1); }
  const d = sunDir.value, x = (Math.atan2(d.z, d.x) / 2 / Math.PI + .5) * w, y = (.5 - Math.asin(d.y) / Math.PI) * h, halo = g.createRadialGradient(x, y, 4, x, y, 90); halo.addColorStop(0, '#aab8dd55'); halo.addColorStop(1, '#aab8dd00'); g.fillStyle = halo; g.fillRect(x - 90, y - 90, 180, 180);
  g.fillStyle = '#fdfaf0'; g.beginPath(); g.arc(x, y, 7, -.9, 2.24); g.ellipse(x, y, 7, 1.5, 2.24, 0, Math.PI, false); g.fill();      // a little more than half a moon
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; t.wrapS = THREE.RepeatWrapping; return t;
}

// cars: how many vehicles there can be
export function evening(scene, { sun, hemi, sea, film, day }, cars) {
  const N = beacons.length, all = N + cars * 2 + 1, at = new Float32Array(all * 3), hue = new Float32Array(all * 4), g = new THREE.BufferGeometry(), tall = { value: 900 }; let on = false, sky = null, count = 0;
  beacons.forEach((b, i) => { at.set([b.x, b.h, -b.y], i * 3); hue.set([...b.hue, b.size], i * 4); });
  g.setAttribute('position', new THREE.BufferAttribute(at, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('hue', new THREE.BufferAttribute(hue, 4).setUsage(THREE.DynamicDrawUsage));
  const bulbs = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { tall },
    vertexShader: 'attribute vec4 hue; varying vec4 l; varying float far; uniform float tall; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); float d = length(p.xyz); p.xyz *= max(.2, 1. - .45 / d); gl_Position = projectionMatrix * p; float s = hue.w * tall * 1.9 / max(.3, d); gl_PointSize = clamp(s, 5., 300.); far = smoothstep(40., 6., s); l = vec4(hue.rgb, hue.w > 0. ? clamp(s / 3., .25, 1.) * exp(-d / 900.) : 0.); }',
    fragmentShader: 'varying vec4 l; varying float far; void main() { float r = length(gl_PointCoord - .5) * 2.; if (r > 1. || l.w < .02) discard; float core = smoothstep(mix(.16, .75, far), mix(.07, .1, far), r), halo = (1. - r) * (1. - r) * .32; gl_FragColor = vec4((l.rgb * halo + mix(l.rgb, vec3(1.), .55 * l.g) * core * 4.) * l.w, 1.); }' }));
  bulbs.frustumCulled = bulbs.visible = false; bulbs.renderOrder = 19; scene.add(bulbs);
  return {
    get on() { return on; }, bulbs,
    set(yes) {
      on = yes; sky ??= nightSky(); dark.value = +on; bulbs.visible = on; count = 0; lampHue.fill(0); scene.background = on ? sky : day; film.sky(scene.background); scene.environmentIntensity = on ? .085 : 1.4;
      sun.color.set(on ? '#8ea4d6' : '#ffd9a6'); sun.intensity = on ? .3 : 4.6; hemi.color.set(on ? '#33446e' : '#dbe6f5'); hemi.groundColor.set(on ? '#2a2028' : '#d9a873'); sea.sunColor.value.set(on ? '#141a28' : '#fff0d8'); sea.waterColor.value.set(on ? '#04090c' : '#32553f');
    },
    draw(camera, bike, list, height) {                         // bike: { x, y, heading, up }
      if (!on) return; tall.value = height; const eye = camera.position, fx = Math.sin(bike.heading), fy = Math.cos(bike.heading);
      list.forEach((v, k) => { if (k >= cars) return; const long = KINDS[v.kind].L * .47, s = v.hx, c = v.hy, front = s * (eye.x - v.x) + c * (-eye.z - v.y) > 0, i = N + k * 2;
        at.set([v.x + s * long, .85, -v.y - c * long, v.x - s * long, .8, -v.y + c * long], i * 3); hue.set([1, .93, .75, front ? .75 : 0, 1, .06, .03, front ? 0 : .32], i * 4); });
      g.attributes.position.needsUpdate = g.attributes.hue.needsUpdate = true;
      if (count++ % 3 === 0) {                                  // which lamps are nearest to what the rider sees
        const cx = bike.x + fx * 9, cy = bike.y + fy * 9, near = []; for (const b of beacons) if (b.power) {      // the great landmarks count as nearer, so they stay lit across the water
          const d = (Math.hypot(b.x - cx, b.y - cy) - b.reach) * (b.power > 1.25 ? .4 : 1); if (d < 90) near.push([d, b]); }
        near.sort((p, q) => p[0] - q[0]); const last = near[SLOTS - 1]?.[0] ?? 90; lampHue.fill(0);
        near.slice(0, SLOTS - 1).forEach(([d, b], i) => { const k = b.power * 1.35 * Math.min(1, Math.max(.001, (last - d) / Math.max(2, (last + 14) * .2))); lampAt.set([b.x, b.h, -b.y, b.reach], (i + 1) * 4); lampHue.set([b.hue[0] * k, b.hue[1] * k, b.hue[2] * k, 1], (i + 1) * 4); });
      }
      lampAt.set([bike.x + fx * 5, bike.up + 1.9, -bike.y - fy * 5, 14], 0); lampHue.set([2.3, 2, 1.45, 1], 0);      // the bike's own headlamp. shortcut: a pool of light ahead of it, not a beam; use a spotlight if it must throw shadows
    }
  };
}
