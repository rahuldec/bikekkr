// Hands with five fingers, in place of the stiff ones the bodies came with. Each finger is a tube with three joints; the graphics card bends it, so a grip costs one number.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z), JOINTS = [0, .46, .73];
// in hand lengths from the wrist: where a finger begins (along, towards the thumb, towards the palm), where it points, its length and how thick it is. Index first, thumb last
const FINGERS = [[[.5, .16, -.01], [1, .07, 0], .4, .049], [[.525, .052, -.016], [1, .01, 0], .445, .051], [[.505, -.054, -.012], [1, -.05, 0], .41, .048], [[.455, -.15, -.002], [1, -.14, 0], .32, .041], [[.17, .12, .04], [.84, .44, .34], .38, .056]];
const PALM = [[.06, .165, .1], [.14, .19, .1], [.27, .212, .095], [.4, .218, .084], [.5, .208, .066], [.545, .19, .04], [.56, .15, .012]];      // along, half width, half depth

// more corners and triangles for a body. d: see finger() below and wardrobe.js
export function grow(g, list, tris) {
  const n = g.attributes.position.count, grown = (name, size, more) => { const a = g.attributes[name] ?? new THREE.BufferAttribute(new Uint8Array(n * size), size), all = new a.array.constructor((n + list.length) * size); all.set(a.array.subarray(0, n * size)); list.forEach((v, i) => all.set(more(v), (n + i) * size)); g.setAttribute(name, new THREE.BufferAttribute(all, size, a.normalized)); };
  grown('position', 4, ({ p }) => [(p.x + 1) / 2.4, (p.y + .2) / 2.4, (p.z + 1) / 2.4].map(x => Math.round(x * 65535)).concat(0)); grown('normal', 4, v => [v.n.x, v.n.y, v.n.z].map(x => Math.round(x * 127)).concat(0)); grown('uv', 2, v => v.uv); grown('boneAt', 4, v => v.b); grown('boneBy', 4, v => v.by); grown('digit', 4, v => v.d);
  g.setIndex(new THREE.BufferAttribute(new Uint16Array([...g.index.array, ...tris.flat().map(i => i + n)]), 1));
}

// p: joints and the way the palm faces; lods: the bodies, changed in place. Returns what the shader needs to bend the fingers of the left hand; the right one is its mirror image
export function hands(p, lods) {
  const J = p.joints.map(j => V(...j)), N = V(...p.palm), F = J[8].clone().sub(J[7]).normalize(), A = F.clone(), { fromBufferAttribute } = THREE.Vector3.prototype; A.addScaledVector(N, -A.dot(N)).normalize(); const U = N.clone().cross(A), side = U.clone().addScaledVector(F, -U.dot(F)).normalize(), deep = F.clone().cross(side);      // across the wrist, square to the arm
  let long = 0, turn;
  for (const [k, g] of lods.entries()) {
    const { position, uv, boneAt, boneBy, index } = { ...g.attributes, index: g.index }, n = position.count, q = V(), part = new Int8Array(n), near = [], tuck = [];      // part: 1 or -1 on the old hands
    for (let i = 0; i < n; i++) {
      let best = 0; for (let c = 1; c < 4; c++) if (boneBy.array[i * 4 + c] > boneBy.array[i * 4 + best]) best = c; const b = boneAt.array[i * 4 + best], s = b === 8 || b === 7 ? 1 : b === 16 || b === 15 ? -1 : 0; if (!s) continue;
      fromBufferAttribute.call(q, position, i).multiplyScalar(2.4).sub(V(1, .2, 1)); q.x *= s; q.sub(J[8]); const a = q.dot(A); if (b === 8 || b === 16) { if (!k) long = Math.max(long, a * 1.09); if (a > .012) part[i] = s; }
      const e = q.dot(F), u = q.dot(side), v = q.dot(deep); if (s === 1 && b === 8) near.push([e, u, v, i]);
      const x = uv.array[i * 2] * p.map.image.width / 65535, y = uv.array[i * 2 + 1] * p.map.image.height / 65535; if (e > -.09 && (p.name === 'hero' || x < 401 && y < 765 || x > 180 && x < 719 && y > 655 && y < 857)) tuck.push([i, s, e, u, v]);      // skin, not a sleeve
    }
    const L = long, first = Math.min(...near.map(r => r[0])), rim = near.filter(r => r[0] < first + .008), mid = c => { const l = rim.map(r => r[c]), a = Math.min(...l), b = Math.max(...l); return [(a + b) / 2, (b - a) / 2]; }, [cu, wu] = mid(1), [cn, wn] = mid(2), skin = rim[0][3], uvs = [uv.array[skin * 2], uv.array[skin * 2 + 1]];
    for (const [i, s, e, u, v] of tuck) {                        // the arm narrows to the new wrist, and what is left of the old hand goes inside it
      for (let c = i * 4; c < i * 4 + 4; c++) if (boneBy.array[c] && (boneAt.array[c] === 8 || boneAt.array[c] === 16)) boneAt.array[c]--;      // it stays with the arm when the wrist bends
      const far = Math.hypot((u - cu) / wu, (v - cn) / wn), k = Math.min(1, (e > 0 ? .6 : .93 + Math.max(0, -.012 - e) * 14) / far), o = J[8].clone().addScaledVector(F, Math.min(e, 0)).addScaledVector(side, cu + (u - cu) * k).addScaledVector(deep, cn + (v - cn) * k); [o.x * s + 1, o.y + .2, o.z + 1].forEach((x, c) => { position.array[i * 4 + c] = Math.round(x / 2.4 * 65535); });
    }
    const P = [], R = [], B = [], W = [], D = [], ix = [], fine = k === 0, place = (o, s, u, m) => o.addScaledVector(A, s * L).addScaledVector(U, u * L + cu).addScaledVector(N, m * L + cn);
    const tube = (rings, sides, id, ends) => {                   // rings: [middle, side, up, half width, half depth, how far along, weight on the forearm, squareness]
      const first = P.length; for (const [o, c, d, w, h, a, arm, e = 1] of rings) for (let i = 0; i < sides; i++) { const t = (i + .5) / sides * 2 * Math.PI, x = Math.cos(t), y = Math.sin(t), f = z => Math.sign(z) * Math.abs(z) ** e; P.push(o.clone().addScaledVector(c, f(x) * w).addScaledVector(d, f(y) * h)); R.push(V(0, 0, 0)); B.push(arm); D.push([id, Math.round((a + .2) / 1.2 * 255), Math.round(y * 127 + 128), Math.round(x * 127 + 128)]); }
      for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < sides; i++) { const a = first + r * sides + i, b = first + r * sides + (i + 1) % sides; ix.push([a, b, a + sides], [b, b + sides, a + sides]); }
      if (ends) { const last = first + (rings.length - 1) * sides; for (let i = 1; i + 1 < sides; i++) ix.push([last, last + i, last + i + 1]); }
    };
    const palm = fine ? PALM : PALM.filter((_, i) => i % 2 === 0), lerp = THREE.MathUtils.lerp; 
    tube([[-.17, .8, 1], [-.1, .96, 1], [-.03, 1, .7], [.01, 1, .3]].map(([s, f, arm]) => [J[8].clone().addScaledVector(F, s * L).addScaledVector(side, cu).addScaledVector(deep, cn), side, deep, wu * f, wn * f, -.2, arm]).concat(palm.map(([s, w, h], i) => [place(J[8].clone(), s, i ? .005 : 0, 0), U, N, w * L * (i ? 1 : .96), h * L, Math.min(0, s - .27), 0, i ? .78 : .9])), fine ? 16 : 8, 1, true);
    turn = FINGERS.map(([from, way, far, r], f) => {
      const o = place(J[8].clone(), ...from), d = V(0, 0, 0).addScaledVector(A, way[0]).addScaledVector(U, way[1]).addScaledVector(N, way[2]).normalize(), up = (f === 4 ? N.clone().multiplyScalar(.75).addScaledVector(U, -.66) : N.clone()); up.addScaledVector(d, -up.dot(d)).normalize(); const c = up.clone().cross(d), long = far * L;
      const shape = fine ? [[-.17, 1.1], [0, 1.1], [.16, .98], [.36, .93], [.43, 1], [.49, 1], [.56, .88], [.68, .85], [.73, .9], [.79, .84], [.89, .76], [.955, .56], [.99, .26]] : [[-.15, 1.1], [.05, 1.05], [.46, .97], [.73, .86], [.92, .7], [.99, .3]];
      tube(shape.map(([a, w]) => { const fat = f === 4 && a < .4 ? lerp(1.5, 1, (a + .17) / .57) : 1; return [o.clone().addScaledVector(d, a * long).addScaledVector(up, a > .8 ? .004 * L * (a - .8) / .2 : 0), c, up, w * r * L * fat, w * r * L * .94 * fat, a, 0]; }), fine ? 8 : 4, f + 2, true);
      return { at: [...o.toArray(), long], ahead: d, curl: up };
    });
    for (const [a, b, c] of ix) { const m = P[b].clone().sub(P[a]).cross(P[c].clone().sub(P[a])); for (const i of [a, b, c]) R[i].add(m); } for (const r of R) r.normalize();
    const old = index.array, kept = []; for (let i = 0; i < old.length; i += 3) if (!part[old[i]] || !part[old[i + 1]] || !part[old[i + 2]]) kept.push(old[i], old[i + 1], old[i + 2]); g.setIndex(new THREE.BufferAttribute(new Uint16Array(kept), 1)); g.userData.hands = [kept.length, ix.length * 6];
    const m = P.length, list = [1, -1].flatMap(s => P.map((p, i) => { const arm = Math.round(B[i] * 255); return { p: V(p.x * s, p.y, p.z), n: V(R[i].x * s, R[i].y, R[i].z), uv: uvs, b: s > 0 ? [8, 7, 0, 0] : [16, 15, 0, 0], by: [255 - arm, arm, 0, 0], d: D[i] }; })); grow(g, list, [...ix, ...ix.map(([a, b, c]) => [a + m, c + m, b + m])]);
  }
  for (const s of [1, -1]) { const m = new THREE.Matrix4().makeBasis(...[A, U, N].map(a => V(a.x * s, a.y, a.z))).setPosition(J[8].x * s, J[8].y, J[8].z).invert(); (p.palms ??= {})[s > 0 ? 8 : 16] = new THREE.Matrix4().makeBasis(V(0, 0, -1), V(s, 0, 0), V(0, -1, 0)).multiply(m); }      // from the body to a hand of its own: wrist at the middle, fingers to -z, palm down
  return turn;
}

// how tightly the hands are shut in each movement: 0 flat, 1 a fist
const GRIPS = { idle: .3, sit: .25, lean: .35, rest: .3, read: .42, chat: .16, tell: .16, walk: .34, run: .68, bench: .25, talk: .16, phone: .42, hips: .35, back: .5, pray: 0, floorpray: 0, clap: 0, arti: .95, jai: .1, aarti: .8, ride: .8, drive: .8 };
export const grips = clips => `float grip(float r) { ${Object.entries(GRIPS).map(([k, g]) => `if (r >= ${clips[k][0]}. && r <= ${clips[k][0] + clips[k][1]}.) return ${g.toFixed(2)};`).join(' ')} return .3; }`;
// g: the grip. Loose hands are never quite still
export const FINGER = `attribute vec4 digit; uniform vec4 knuckle[5]; uniform vec3 ahead[5], curl[5]; uniform float shut, beat;
  void finger(inout vec3 p, inout vec3 n, float g) { if (digit.x < .5 || digit.x > 9.) return; float s = p.x < 0. ? -1. : 1., a = digit.y / 255. * 1.2 - .2; p -= curl[0] * vec3(s, 1., 1.) * .017 * (1. - smoothstep(0., .05, g)) * smoothstep(-.2, 0., a);      // flat hands are laid together: room for both
    if (digit.x < 1.5) return; int f = int(digit.x - 1.5); float id = float(f); p.x *= s; n.x *= s; vec4 k = knuckle[f]; vec3 d = ahead[f], x = cross(d, curl[f]);
    float still = smoothstep(.06, .25, g) * (1. - smoothstep(.45, .7, g)); g += still * .07 * sin(beat * 1.1 + id * .8 + s * 1.7 + instanceMatrix[3].x + sin(beat * .37 + id) * 2.); vec3 most = f == 4 ? vec3(.45, .65, .85) : vec3(1.3, 1.65, .95); if (f < 4) g *= 1. + still * (id - 1.5) * .22;
    for (int j = 2; j >= 0; j--) { float at = j == 2 ? ${JOINTS[2]} : j == 1 ? ${JOINTS[1]} : 0., t = most[j] * g * smoothstep(at - .07, at + .07, a), c = cos(t), w = sin(t); vec3 o = k.xyz + d * k.w * at, q = p - o; p = o + q * c + cross(x, q) * w + x * dot(x, q) * (1. - c); n = n * c + cross(x, n) * w + x * dot(x, n) * (1. - c); }
    p.x *= s; n.x *= s; }`;
