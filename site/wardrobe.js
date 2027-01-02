// What makes one body many people: things to wear and carry, built on to each body here and switched on person by person, and how builds, faces, colours and bearing differ. outfit() in motion.js picks.
import * as THREE from 'three';
import { grow } from './hands.js';
import { STRANDS } from './hair.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = THREE.MathUtils.lerp, ARMS = [6, 7, 8, 14, 15, 16], FIRST = 10;      // in the order of PARTS in motion.js
export function wardrobe(p, lods) {
  const g0 = lods[0], { position, boneAt, boneBy, digit, uv } = g0.attributes, J = p.joints, tall = J[4][1] / 1.581, body = [];
  for (let i = 0; i < position.count; i++) { if (digit.array[i * 4]) continue; let b = 0; for (let c = 1; c < 4; c++) if (boneBy.array[i * 4 + c] > boneBy.array[i * 4 + b]) b = c; const k = boneAt.array[i * 4 + b]; if (!ARMS.includes(k)) body.push([position.array[i * 4] / 65535 * 2.4 - 1, position.array[i * 4 + 1] / 65535 * 2.4 - .2, position.array[i * 4 + 2] / 65535 * 2.4 - 1]); }
  const ring = (y, d = .025) => { const near = body.filter(v => Math.abs(v[1] - y) < d); if (near.length < 6) return ring(y, d * 1.6); let X = 0, a = 9, b = -9; for (const v of near) { X = Math.max(X, Math.abs(v[0])); a = Math.min(a, v[2]); b = Math.max(b, v[2]); } return { X: Math.min(X, .215 * tall), mid: (a + b) / 2, D: (b - a) / 2 }; };
  const wrap = (a, y, out = .009) => { const r = ring(y * tall), f = x => Math.sign(x) * Math.abs(x) ** .75, s = f(Math.sin(a)), c = f(Math.cos(a)); return V((r.X + out) * s, y * tall, r.mid + (r.D + out) * c); }, front = (x, y, back = 1) => { const r = ring(y * tall), k = Math.min(1, Math.abs(x * tall) / r.X); return V(x * tall, y * tall, r.mid + back * (r.D * (1 - k ** 2.6) ** (1 / 2.6) + .019)); };
  const top = x => Math.max(...body.filter(v => Math.abs(Math.abs(v[0]) - x * tall) < .02 && Math.abs(v[2] - J[3][2]) < .05 && v[1] < J[4][1] - .03).map(v => v[1])), i0 = [...boneAt.array.keys()].find(i => i % 4 === 0 && boneAt.array[i] === 4) / 4, skin = [uv.array[i0 * 2], uv.array[i0 * 2 + 1]];
  for (const g of lods) {
    const list = [], tris = [], bones = { spine: q => { const k = Math.max(0, Math.min(1, (q.y / tall - .95) / .25)), w = Math.round(k * 255); return [[2, 0, 0, 0], [w, 255 - w, 0, 0]]; }, hip: () => [[0, 0, 0, 0], [255, 0, 0, 0]], back: () => [[2, 0, 0, 0], [255, 0, 0, 0]], head: () => [[4, 0, 0, 0], [255, 0, 0, 0]], hand: () => [[16, 0, 0, 0], [255, 0, 0, 0]] };
    const sheet = (id, hold, rows, closed) => {                // rows of points; u along, v across kept for the pattern
      const first = list.length, w = rows[0].length; rows.forEach((row, r) => row.forEach((q, c) => { const [b, by] = bones[hold](q); list.push({ p: q, n: V(0, 0, 0), b, by, uv: skin, d: [FIRST + id, Math.round(r / (rows.length - 1) * 255), Math.round(c / (w - 1) * 255), 0] }); }));
      for (let r = 0; r + 1 < rows.length; r++) for (let c = 0; c < w - !closed; c++) { const a = first + r * w + c, b = first + r * w + (c + 1) % w; for (const t of [[a, b, a + w], [b, b + w, a + w]]) { tris.push(t); const m = list[t[1]].p.clone().sub(list[t[0]].p).cross(list[t[2]].p.clone().sub(list[t[0]].p)); for (const i of t) list[i].n.add(m); } }
    };
    const ribbon = (id, hold, line, wide, across, n = 2) => sheet(id, hold, line.map((q, i) => { const way = across(i, q); return Array.from({ length: n }, (_, k) => q.clone().addScaledVector(way, wide * (k / (n - 1) - .5))); }));
    const block = (id, hold, o, [x, y, z], soft = .5) => sheet(id, hold, [[-1, .02], [-1, .8], [-.82, 1], [0, 1.04], [.82, 1], [1, .8], [1, .02]].map(([h, k]) => Array.from({ length: 12 }, (_, i) => { const a = -(i + .5) / 12 * 2 * Math.PI, f = t => Math.sign(t) * Math.abs(t) ** soft; return V(o.x + f(Math.cos(a)) * x / 2 * k, o.y + h * y / 2, o.z + f(Math.sin(a)) * z / 2 * k); })), true);
    // 0 spectacles
    const eye = p.eye, brow = Math.max(...body.filter(v => Math.abs(v[0]) < .012 && Math.abs(v[1] - eye) < .012).map(v => v[2])) + .003, temple = Math.max(...body.filter(v => Math.abs(v[1] - eye) < .012 && Math.abs(v[2] - brow + .075) < .02).map(v => Math.abs(v[0]))) + .003, wire = (line, r) => sheet(0, 'head', line.map((q, i) => { const d = (line[i + 1] ?? q).clone().sub(line[i - 1] ?? q).normalize(), u = V(0, 1, 0).cross(d).normalize(), w = d.clone().cross(u); if (u.lengthSq() < .1) u.set(1, 0, 0); return [0, 1, 2, 3].map(k => q.clone().addScaledVector(u, r * Math.cos(k * Math.PI / 2)).addScaledVector(w, r * Math.sin(k * Math.PI / 2))); }), true);
    for (const s of [-1, 1]) { sheet(0, 'head', Array.from({ length: 13 }, (_, i) => { const a = i / 12 * 2 * Math.PI, f = t => Math.sign(t) * Math.abs(t) ** .8; return [.0192, .0218].map(r => V(s * .031 + f(Math.cos(a)) * r, eye - .002 + f(Math.sin(a)) * r * .82, brow - .003 - Math.abs(s * .031 + f(Math.cos(a)) * r) * .12)); })); wire([V(s * .052, eye + .004, brow - .008), V(s * temple, eye + .004, brow - .03), V(s * temple, eye + .002, brow - .095)], .0015); }
    wire([V(-.011, eye + .003, brow - .001), V(0, eye + .006, brow + .001), V(.011, eye + .003, brow - .001)], .0015);
    // 1 a cloth bag on a long strap, from the right shoulder to the left hip
    const over = V(-.115 * tall, top(.115) + .008, J[3][2] - .01), half = (a0, a1) => Array.from({ length: 9 }, (_, i) => { const t = (i + 1) / 9; return wrap(lerp(a0, a1, t), lerp(1.4, .9, t ** .9), .017); }), strap = [...half(-2.6, -4.6).reverse(), over, ...half(-.55, 1.55)];
    ribbon(1, 'spine', strap, .034, i => { const d = (strap[i + 1] ?? strap[i]).clone().sub(strap[i - 1] ?? strap[i]).normalize(), out = strap[i].clone().setY(0).normalize(); if (i === 9) out.set(0, 1, 0); return d.cross(out).normalize(); }); block(1, 'hip', V(wrap(1.55, .86).x + .018, .79 * tall, wrap(1.55, .86).z - .05), [.07, .27 * tall, .25], .45);
    // 2 a gamcha: round the neck, its ends hanging in front
    const side = s => [1, 1.1, 1.2, 1.3, 1.38].map((y, i) => front(s * (.09 - .004 * i), y)).concat(V(s * .088 * tall, top(.088) + .012, J[3][2] + .02)), neck = ring(1.45 * tall), scarf = [...side(-1), ...[-.9, -.45, 0, .45, .9].map(a => V(Math.sin(a) * .092 * tall, top(.088) + .012 + .018 * Math.cos(a), Math.min(J[3][2] - .03, neck.mid) - Math.cos(a) * .062 * tall)), ...side(1).reverse()];
    ribbon(2, 'spine', scarf, .088 * tall, (i, q) => { const s = Math.sign(q.x) || 1; if (i < 5 || i > scarf.length - 6) return V(i < 5 ? 1 : -1, 0, -.25 * Math.abs(s)).normalize(); const o = V(q.x, 0, q.z - J[3][2]).normalize(); return V(-o.x * .55, .8, -o.z * .55).normalize(); }, 4);
    // 3 a topi
    const crown = Math.max(...body.map(v => v[1])), low = eye + .062 * tall, r = (() => { const l = body.filter(v => Math.abs(v[1] - low) < .02); return { X: Math.max(...l.map(v => Math.abs(v[0]))), a: Math.min(...l.map(v => v[2])), b: Math.max(...l.map(v => v[2])) }; })();
    sheet(3, 'head', [[low - .012, 1.04, 1.03], [low + .01, 1.06, 1.05], [crown - .012, 1, 1], [crown + .016, .55, .93], [crown + .022, .1, .86], [crown + .008, .02, .8]].map(([y, x, z]) => Array.from({ length: 16 }, (_, i) => { const a = -i / 16 * 2 * Math.PI; return V(Math.cos(a) * (r.X + .004) * x, y + .012 * Math.sin(a) * -1, (r.a + r.b) / 2 + Math.sin(a) * ((r.b - r.a) / 2 + .004) * z); })), true);
    // 4 a school or office bag on the back
    const rear = ring(1.2 * tall); block(4, 'back', V(0, 1.17 * tall, rear.mid - rear.D - .07), [.29 * tall, .4 * tall, .15]);
    for (const s of [-1, 1]) ribbon(4, 'spine', [front(s * .11, 1.36, -1), V(s * .112 * tall, top(.112) + .009, J[3][2] - .01), front(s * .115, 1.38), front(s * .12, 1.28), front(s * .13, 1.18), wrap(s * 1.3, 1.08), wrap(s * 1.9, 1.04)], .042, () => V(1, 0, 0));
    // 5 a telephone in the right hand
    const A = V(...J[16]).sub(V(...J[15])), N = V(-p.palm[0], p.palm[1], p.palm[2]); A.addScaledVector(N, -A.dot(N)).normalize(); const U = A.clone().cross(N), o = V(...J[16]).addScaledVector(A, .115 * tall).addScaledVector(N, .034), at = (a, u, n) => o.clone().addScaledVector(A, a).addScaledVector(U, u).addScaledVector(N, n);
    sheet(5, 'hand', [[-.075, 0], [-.075, 1], [.075, 1], [.075, 0]].map(([a, k]) => [[-.036, -.004], [.036, -.004], [.036, .004], [-.036, .004]].map(([u, n]) => at(a, u * k, n * (k || .2)))), true);
    for (const v of list) v.n.normalize(); grow(g, list, tris);
  }
  return tall;
}

// each person bent a little out of the common shape, before the bones move it. self: luck, build (-1 thin to 1 stout), what is worn, grey hair; mood: how far the head is turned and bowed, stoop, swagger
export const SHAPE = (walk, steps) => `attribute vec4 self, mood; uniform float tall, eyeY, capped;
  void person(inout vec3 p, inout vec3 n, vec3 out0) {
    if (digit.x > 15.5) { if (capped > .5 || (int(self.z) >> 3) % 2 == 1) { p = vec3(0., 1., 0.); return; } } else if (digit.x > 9.5 && (int(self.z) >> int(digit.x - 9.5)) % 2 == 0) { p = vec3(0., 1., 0.); return; }
    float y = p.y / tall, ax = abs(p.x) / tall, limb = digit.x > .5 && digit.x < 9. ? 1. : smoothstep(.19, .25, ax) * smoothstep(.95, 1.05, y), trunk = smoothstep(.78, .98, y) * (1. - smoothstep(1.28, 1.42, y)) * (1. - limb), dy = p.y - eyeY, b = self.y; vec3 f = fract(self.x * vec3(41.3, 73.1, 19.7)) * 2. - 1.;
    p += out0 * (b * .02 * trunk + b * .008 * smoothstep(.2, .4, y) * (1. - smoothstep(.7, .9, y)) * (1. - limb)); p.z += max(b, 0.) * .05 * trunk * smoothstep(.92, 1.03, y) * (1. - smoothstep(1.1, 1.26, y)) * smoothstep(-.04, .08, p.z) + .0035 * trunk * sin(beat * 1.45 + self.x * 50.) * smoothstep(-.02, .08, p.z);      // a paunch, and breath
    if (self.x > 0. && ax < .13 && dy > -.16) { float chin = smoothstep(-.03, -.1, dy) * smoothstep(-.155, -.12, dy) * smoothstep(-.02, .04, p.z); p.x *= 1. + f.x * .07 * smoothstep(-.015, -.06, dy) * smoothstep(-.155, -.11, dy); p.y -= f.y * .006 * chin; p.z += f.z * .005 * smoothstep(.02, .0, abs(dy + .04) - .008) * smoothstep(.022, .006, abs(p.x)) * step(.08, p.z); }
    float turn = mood.x, nod = mood.y, head = smoothstep(J3, J4, p.y) * (1. - limb); { float c = cos(nod * head), s = sin(nod * head), oy = J4 - .01; vec2 q = vec2(p.y - oy, p.z); p.yz = vec2(oy + q.x * c - q.y * s, q.x * s + q.y * c); n.yz = vec2(n.y * c - n.z * s, n.y * s + n.z * c); c = cos(turn * head); s = sin(turn * head); p.xz = vec2(p.x * c + p.z * s, p.z * c - p.x * s); n.xz = vec2(n.x * c + n.z * s, n.z * c - n.x * s); }
    { float h = limb > 0. ? mix(y, 1.38, limb) : y, a = mood.z * smoothstep(.85, 1.25, h), up = (h - .95) * tall; p.z += sin(a) * up; p.y -= (1. - cos(a)) * up; }      // the arms still hang straight down
    if (act.x >= ${walk}. && act.x <= ${walk + steps}.) { float t = (act.x - ${walk}.) / ${steps}. * 6.2832, k = mood.w * (1. - act.z), w = .1 * k * sin(t) * max(limb, smoothstep(.95, 1.3, y)) * (1. - head), c = cos(w), s = sin(w); p.xz = vec2(p.x * c + p.z * s, p.z * c - p.x * s); p.x += .014 * k * cos(t) * smoothstep(.1, .9, y); }      // rolling the shoulders, swaying the hips
  }`;

// garb: 1 shirt and trousers, 2 kurta, 3 kurta and turban, 4 girl, 5 sari. Run on the undyed cloth
export const DRESS = `
  float lot1 = fract(luck * 91.7), lot3 = fract(luck * 33.1), high = stood.y / tallF, grade = dot(diffuseColor.rgb, vec3(.3333)); bool dyed = diffuseColor.a > .84; vest = 0.;
  if (garb > .5 && cloth > .5 && gold < .5 && !dyed) {
    if (garb < 1.5) { if (high > .07 && high < 1.) diffuseColor.rgb = (lot1 < .3 ? vec3(.045, .075, .15) : lot1 < .5 ? vec3(.016) : lot1 < .68 ? vec3(.24, .17, .095) : lot1 < .85 ? vec3(.12, .125, .13) : vec3(.075, .046, .03)) * clamp(grade / .041, .4, 1.9); }
    else if (garb < 3.5) { if (high > .1 && high < 1.) diffuseColor.rgb *= lot1 < .5 ? vec3(1.) : lot1 < .8 ? vec3(.96, .85, .66) : vec3(.3, .29, .28); else if (stood.y > eyes + .006 && garb > 2.5) diffuseColor.rgb = clamp(grade / turban, .25, 1.35) * (lot3 < .34 ? vec3(.66, .64, .58) : lot3 < .5 ? vec3(.62, .2, .03) : lot3 < .62 ? vec3(.42, .025, .025) : lot3 < .76 ? vec3(.62, .4, .06) : lot3 < .88 ? vec3(.55, .1, .2) : vec3(.06, .2, .1)); }
    else if (garb > 4.5 && high < 1.44 && high > .8) diffuseColor.rgb = clamp(grade / turban, .3, 2.) * (lot1 < .22 ? vec3(.11, .01, .02) : lot1 < .4 ? vec3(.015, .024, .1) : lot1 < .58 ? vec3(.012, .08, .045) : lot1 < .72 ? vec3(.016) : lot1 < .86 ? vec3(.3, .15, .02) : vec3(.3, .03, .1));
  }
  if (cloth > .5 && dyed) {
    float fine = 1. - smoothstep(.004, .012, length(fwidth(stood))), arm = smoothstep(.18, .2, abs(stood.x) / tallF), along = mix(stood.x, abs(stood.x) * .75 - stood.y * .66, arm), down = mix(stood.y, abs(stood.x) * .66 + stood.y * .75, arm);
    if (garb > .5 && garb < 1.5 && lot2 > .62) { vec2 q = abs(fract(vec2(along, down) * (lot2 > .8 ? 26. : 15.)) - .5); diffuseColor.rgb = vec3(.8) * (1. - fine * .42 * (smoothstep(.17, .13, q.x) + smoothstep(.17, .13, q.y)) * (lot2 > .8 ? .8 : 1.)); }      // checks
    if (garb > 1.5 && garb < 2.5 && lot2 < .38) { float x = abs(stood.x) / tallF, open = stood.z > 0. ? (high - 1.24) * .42 : -1.; if (x < .175 && high > .9 && high < 1.43 && x > open) { vest = 1.; diffuseColor.rgb = clamp(grade / .7, .5, 1.1) * (lot3 < .3 ? vec3(.024, .03, .05) : lot3 < .55 ? vec3(.075, .03, .022) : lot3 < .8 ? vec3(.05, .055, .04) : vec3(.2, .15, .095)); if (stood.z > 0.) { diffuseColor.rgb *= 1. - .6 * smoothstep(.004, .002, x); diffuseColor.rgb += .25 * smoothstep(.0055, .0045, length(vec2(stood.x - .012, (fract(high * 11.) - .5) * tallF / 11.))) * step(high, 1.24); } } }      // a waistcoat with buttons
    if (garb > 4.5 && lot2 > .55) diffuseColor.rgb *= high < .3 ? .42 : lot2 > .8 ? 1. - .35 * fine * smoothstep(.34, .3, abs(fract(stood.y * 9.) - .5)) * step(high, 1.) : 1.;      // a deep border, woven bands
  }`;
// worn and carried things, by number
export const THINGS = `
  if (hand.x > 9.5) { int id = int(hand.x - 9.5); float lot = fract(luck * 77.7), u = hand.y / 255., v = hand.z / 255.; flesh = eyed = combed = furry = gold = silk = nail = oil = vest = 0.; diffuseColor.a = 1.; cloth = id == 0 || id == 5 ? 0. : 1.; crease = cloud(stood * vec3(30., 14., 30.));
    if (id == 0) { diffuseColor.rgb = lot < .6 ? vec3(.012) : vec3(.2, .12, .05); nail = .6; }
    else if (id == 1) diffuseColor.rgb = (lot < .3 ? vec3(.5, .4, .25) : lot < .55 ? vec3(.3, .05, .04) : lot < .8 ? vec3(.06, .1, .2) : vec3(.1, .16, .07)) * (abs(stood.y / tallF - .77) < .012 ? 2. : 1.);
    else if (id == 2) { vec2 q = abs(fract(vec2(v * 5., u * 46.)) - .5); float l = max(smoothstep(.24, .2, q.x), smoothstep(.24, .2, q.y)) * (1. - smoothstep(.004, .012, length(fwidth(stood)))); diffuseColor.rgb = mix(lot < .7 ? vec3(.72, .69, .62) : vec3(.62, .25, .05), lot < .5 ? vec3(.45, .03, .03) : vec3(.05, .09, .25), .15 + .7 * l); }
    else if (id == 3) diffuseColor.rgb = lot < .6 ? vec3(.76, .74, .68) : lot < .8 ? vec3(.02) : vec3(.1, .05, .03);
    else if (id == 4) { diffuseColor.rgb = (lot < .3 ? vec3(.02, .022, .028) : lot < .55 ? vec3(.035, .06, .2) : lot < .8 ? vec3(.34, .03, .03) : vec3(.05, .1, .07)) * (abs(stood.y / tallF - 1.12) < .008 ? .3 : 1.); }
    else if (id == 6) ${STRANDS}
    else { float face = step(.55, v) * step(v, .8) * step(.2, u) * step(u, .8); diffuseColor.rgb = vec3(.012); nail = 1.; }
  }`;
