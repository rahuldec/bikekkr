// Hair as many small cards standing a little off the scalp, each showing a few strands that taper to a point; the painted cap underneath closes the gaps.
import * as THREE from 'three';
import { grow } from './hands.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const LOCK = 16;                                       // digit.x of a card
export function hair(p, g, most) {
  const { position, uv, digit } = g.attributes, ix = g.index.array, { width, height } = p.map.image, at = (a, i, k) => V(...[0, 1, 2].map(c => a.array[i * 4 + c] * k)), tris = []; let sum = 0, seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < ix.length; i += 3) {
    const t = [ix[i], ix[i + 1], ix[i + 2]]; if (t.some(j => digit.array[j * 4]) || !t.every(j => { const x = uv.array[j * 2] * width / 65535, y = uv.array[j * 2 + 1] * height / 65535; return x > 728 && x < 1024 && y > 640 && y < 957; })) continue;
    const P = t.map(j => at(position, j, 2.4 / 65535).sub(V(1, .2, 1))); if (P.some(q => q.y < p.eye - .035 || q.y < p.eye + .045 && q.z > p.joints[4][2] + .055)) continue;      // nor lashes
    sum += P[1].clone().sub(P[0]).cross(P[2].clone().sub(P[0])).length(); tris.push([P, sum, t.map(j => [uv.array[j * 2] * width / 65535 - 728, uv.array[j * 2 + 1] * height / 65535 - 640])]);
  }
  if (!tris.length) return;
  const c2 = Object.assign(document.createElement('canvas'), { width: 296, height: 317 }).getContext('2d', { willReadFrequently: true }); c2.drawImage(p.map.image, -728, -640); const dots = c2.getImageData(0, 0, 296, 317).data;      // where the painted hair is, and where the picture is clear
  const woman = ['girl', 'mother', 'granny'].includes(p.name), all = tris.flatMap(t => t[0]), lo = V(Infinity, Infinity, Infinity), hi = V(-Infinity, -Infinity, -Infinity); for (const q of all) { lo.min(q); hi.max(q); }
  const mid = V(0, p.eye + .035, (lo.z + hi.z) / 2), whorl = V(.012, hi.y, mid.z - .035), knot = V(0, p.eye, lo.z), list = [], out = [], clear = (T, u, v) => { const [x, y] = [0, 1].map(c => Math.floor(T[0][c] * (1 - u - v) + T[1][c] * u + T[2][c] * v)); return dots[(y * 296 + x) * 4 + 3] < 150; }, on = (T, u, v) => T[0].clone().multiplyScalar(1 - u - v).addScaledVector(T[1], u).addScaledVector(T[2], v);
  // how far out the hair reaches, looked up by direction
  const A = 72, H = 36, far = new Float32Array(A * H), cell = d => [(Math.atan2(d.x, d.z) / (2 * Math.PI) + .5) * A, Math.acos(Math.max(-1, Math.min(1, d.y))) / Math.PI * H]; for (const [P, , T] of tris) for (let a = 0; a <= 8; a++) for (let b = 0; a + b <= 8; b++) { const u = a / 8, v = b / 8; if (clear(T, u, v)) continue; const d = on(P, u, v).sub(mid), r = d.length(), [x, y] = cell(d.divideScalar(r)).map(Math.floor), k = Math.min(H - 1, y) * A + x % A; far[k] = Math.max(far[k], r); }
  const shell = d => { const [x, y] = cell(d), i = Math.floor(x - .5), j = Math.floor(y - .5); let sum = 0, w = 0; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const r = far[Math.max(0, Math.min(H - 1, j + b)) * A + (i + a + A) % A], k = (1 - Math.abs(x - .5 - i - a)) * (1 - Math.abs(y - .5 - j - b)) + .001; if (r) { sum += r * k; w += k; } } return w && sum / w; }, room = Math.min(most, Math.floor((65000 - position.count) / 6));
  for (let n = 0; n < room; n++) {
    const pick = rnd() * sum; let a = 0, b = tris.length - 1; while (a < b) { const m = a + b >> 1; if (tris[m][1] < pick) a = m + 1; else b = m; }
    const [P, , T] = tris[a]; let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; } if (clear(T, u, v)) continue; const q = on(P, u, v), N = V(); N.copy(q).sub(mid).normalize();
    const F = woman ? knot.clone().sub(q).add(V(Math.sign(q.x) * .05, 0, 0)) : q.clone().sub(whorl).add(V(.01, 0, .02)); F.add(V((rnd() - .5) * .03, (rnd() - .5) * .03, (rnd() - .5) * .03)).addScaledVector(N, -F.dot(N)); if (F.lengthSq() < 1e-7) continue; F.normalize();
    const S = N.clone().cross(F), long = (woman ? .045 : .024) * (.7 + .6 * rnd()), wide = .006 + .005 * rnd(), lift = (woman ? .0012 : .0032) * (.3 + rnd()), first = list.length, one = Math.round(rnd() * 255);
    for (const t of [0, .5, 1]) for (const s of [-1, 1]) { const d = long * t, c = q.clone().addScaledVector(F, d).addScaledVector(N, -d * d / .18), W = c.clone().sub(mid).normalize(), over = shell(W); if (over) c.copy(mid).addScaledVector(W, over); c.addScaledVector(W, -.0012 + lift * Math.sin(t * 2)).addScaledVector(S, s * wide * (1 - .35 * t)); list.push({ p: c, n: W.addScaledVector(S, s * .35).addScaledVector(F, t * .3).normalize(), uv: [0, 0], b: [4, 0, 0, 0], by: [255, 0, 0, 0], d: [LOCK, Math.round(t * 255), s > 0 ? 255 : 0, one] }); }
    for (const k of [0, 2]) out.push([first + k, first + k + 1, first + k + 2], [first + k + 1, first + k + 3, first + k + 2]);
  }
  grow(g, list, out);
}
// what a card looks like: u from root to tip, v across
export const STRANDS = `{ float one = hand.w / 255., n = v * 6. + one * 9., cell = floor(n), r1 = fract(sin(cell * 91.7 + one * 311.) * 437.5), r2 = fract(sin(cell * 37.1 + one * 173.) * 853.3), thick = (.56 - .46 * u * u) * step(u, .55 + .45 * r1), off = abs(fract(n) - .5);
      diffuseColor.a = smoothstep(0., 1., (thick - off) / max(fwidth(n), .05) + .5) * smoothstep(0., .06, v) * smoothstep(1., .94, v); diffuseColor.rgb = max(locks, vec3(.012, .009, .007)) * (.5 + .5 * r2 + .7 * one) * (.55 + .6 * u); combed = 1.; strand = .35 * r2 + .4 * one; cloth = 0.; crease = 0.; }`;
