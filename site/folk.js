// The people: MakeHuman bodies dressed for Kurukshetra, moved by a recorded walk. The graphics card bends them, so a whole crowd costs a few draws.
import * as THREE from 'three';
import { finer } from './motion.js';
import { FINGER, grips, hands } from './hands.js';
import { fabric, WOVEN } from './fabric.js';
import { hair } from './hair.js';
import { DRESS, SHAPE, THINGS, wardrobe } from './wardrobe.js';

// people who stay where they are: the ghats and shops add them here, people.js draws them. turn is about the upright axis, as in scatter()
export const stills = [];
export const stay = (kind, clip, list) => { for (const [x, y, h, turn, size = 1, dye] of list) stills.push({ kind, clip, x, y, h, heading: -turn, size, dye, look: Math.abs(Math.sin(x * 12.9 + y * 78.2) * 43758.5) % 1 }); };

export const MEN = ['boy', 'clerk', 'kurta', 'farmer', 'elder'], WOMEN = ['girl', 'mother', 'granny'];
const BONES = 21, RUNS = 24, lite = matchMedia('(pointer: coarse)').matches || innerWidth < 800;
export const now = { value: 0 };                              // seconds, for blinking eyes; people.js keeps it going
// how each one's face is: hair colour, how much moustache and beard, how thick the brows; -1 leaves it to chance, so that no two men in a crowd need look alike
const SILK = { mother: 1, girl: .5, granny: .35 };      // how much of a shine the cloth has
const DARK = [.022, .015, .012], FACE = { police: [DARK, 1, .12, 1], hero: [DARK, .8, .5, 1], elder: [[.5, .48, .45], 1, .85, 1], farmer: [DARK, 1, .22, 1], girl: [DARK, 0, 0, .8], mother: [DARK, 0, 0, .8], granny: [[.32, .3, .29], 0, 0, .6] };

// a jog, built joint by joint, as degrees through one stride from when that foot lands: the thigh from hanging straight, the knee's bend, the ankle's lift
const THIGH = [[0, 36], [.14, 18], [.33, -22], [.42, -20], [.6, 22], [.76, 52], [.88, 49]], KNEE = [[0, 22], [.13, 42], [.31, 16], [.42, 48], [.58, 104], [.68, 108], [.8, 78], [.92, 28]], ANKLE = [[0, -4], [.16, 24], [.33, -24], [.45, -20], [.7, 0], [.88, 4]];
export const STRIDE = 2.8;                                    // metres that one round of it covers
const DOWN = .33;                                             // the part of a round each foot is on the ground
const curve = (keys, t) => {                                  // smooth and endless through the keys
  const n = keys.length, at = i => { const r = Math.floor(i / n); return [keys[i - r * n][0] + r, keys[i - r * n][1]]; }; t -= Math.floor(t); let i = n - 1; while (i > 0 && keys[i][0] > t) i--; if (keys[0][0] > t) i = -1;
  const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], w = c[0] - b[0], u = (t - b[0]) / w, m = (c[1] - a[1]) / (c[0] - a[0]) * w, k = (d[1] - b[1]) / (d[0] - b[0]) * w;
  return b[1] * (2 * u ** 3 - 3 * u * u + 1) + m * (u ** 3 - 2 * u * u + u) + c[1] * (3 * u * u - 2 * u ** 3) + k * (u ** 3 - u * u);
};
// it starts on the same foot as the walk, so the two blend. In the air the legs follow the angles above; on the ground the foot is held where it landed
function running(joints, all, clips) {
  const { fromHalfFloat, toHalfFloat } = THREE.DataUtils, D = Math.PI / 180, [at, n] = clips.walk, w = BONES * 12, body = poser({ joints }), { J, Q, X, joint, point, reach, cells } = body, e = new THREE.Euler(0, 0, 0, 'YXZ'), v = new THREE.Vector3(), foot = i => joints[11].reduce((s, q, j) => s + q * fromHalfFloat(all[(at + i) * w + 11 * 12 + 8 + j]), fromHalfFloat(all[(at + i) * w + 11 * 12 + 11]));
  const loose = poser({ joints }); let first = 0; for (let i = 1; i < n; i++) if (foot(i) > foot(first)) first = i;      // when the left foot is furthest forward
  const long = joints.sari ? 1.9 : STRIDE, leg = J[9].distanceTo(J[10]) + J[10].distanceTo(J[11]), near = u => { u -= Math.floor(u); return u > .7 ? u - 1 : u; }, ramp = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const ground = (b, u) => {                                  // the ankle of a foot on the ground: down almost flat, off from the toes
    const a = u < .05 ? -7 * D * (1 - u / .05) : 58 * D * ramp(.13, DOWN + .07, u), ankle = J[b], px = a < 0 ? -.055 : J[b + 1].z - ankle.z, py = -ankle.y + (a < 0 ? 0 : .012), c = Math.cos(a), s = Math.sin(a), off = Math.max(0, -u, u - DOWN), past = .07 * (1 - Math.exp(-off / .07)), at = u < 0 ? -past : u > DOWN ? DOWN + past : u;      // just off the ground it slows, or the leg would be pulled straight
    return { a, z: long * (DOWN * .44 - at) + px - (py * s + px * c), y: ankle.y + py - (py * c - px * s) + off * .9 };
  };
  const set = i => {                                          // the whole body at one moment
    const t = i / RUNS - first / n + .95, lead = Math.cos((t - .9) * 2 * Math.PI), turn = (b, x, y, z = 0) => Q[b].setFromEuler(e.set(x, y, z)), feet = [0, .5].map(o => { const u = near(t + o); return { ...ground(o ? 19 : 11, u), hold: ramp(-.2, 0, u) * (1 - ramp(DOWN, DOWN + .22, u)) }; });
    X[0].copy(J[0]); X[0].y -= .035 + .035 * Math.cos((t - DOWN / 2) * 4 * Math.PI); for (const f of feet) if (f.hold > .5) X[0].y = Math.min(X[0].y, f.y + Math.sqrt((leg * .97) ** 2 - f.z ** 2) - J[9].y + J[0].y); turn(0, .1, -.13 * lead, .035 * Math.sin((t - .1) * 2 * Math.PI)); joint(1); turn(1, .13, .04 * lead); joint(2); turn(2, .17, .2 * lead); joint(3); turn(3, .1, .06 * lead); joint(4); turn(4, .03, 0);
    for (const [c, s, o] of [[5, 1, 0], [13, -1, .5]]) {      // left, right
      const swing = -14 + 34 * -Math.cos((t + o - .93) * 2 * Math.PI), bend = 98 + swing * .35, yaw = .2 * lead, aim = (x, a) => v.set(x, -Math.cos(a * D), Math.sin(a * D)).normalize().applyAxisAngle(UP, yaw);
      joint(c); joint(c + 1); point(c + 1, aim(s * .24, swing)); joint(c + 2); point(c + 2, aim(s * (-.12 - Math.max(0, swing + 20) * .006), swing + bend)); joint(c + 3);
      const a = curve(THIGH, t + o), k = curve(KNEE, t + o), f = curve(ANKLE, t + o), leg = (x, a) => v.set(x, -Math.cos(a * D), Math.sin(a * D)).normalize();
      joint(c + 4); point(c + 4, leg(s * -.05, a)); joint(c + 5); point(c + 5, leg(s * -.035, a - k)); joint(c + 6); const on = feet[o ? 1 : 0], tip = (k - a - f) * D * (1 - on.hold) + on.a * on.hold;
      if (on.hold) { const to = X[c + 6].clone().lerp(new THREE.Vector3(J[c + 6].x * .6, on.y, on.z), on.hold); joint(c + 4); reach(c + 4, to, new THREE.Vector3(s * .05, .1, 1)); }
      turn(c + 6, tip, s * .06); joint(c + 7); turn(c + 7, tip > 0 ? tip * (1 - .8 * on.hold) : tip, s * .06);
    }
  };
  for (let i = 0; i <= RUNS; i++) {
    set(i); body.write();
    for (let c = 0; c < w; c++) all[(clips.run[0] + i) * w + c] = toHalfFloat(cells[c]);
  }
  standing(joints, loose, all, clips.idle); return { stride: walking(joints, loose, all, clips, first / n), still: first / n + .33 };      // still: when in the walk the feet pass each other
}
export const BREATH = 12;                                     // rows a second for idle and aarti
// standing at ease: the weight goes slowly from one leg to the other and the other knee gives, the chest fills twice, the head looks about a little
function standing(joints, body, all, [at, n]) {
  const { J, Q, X, joint, point, reach, cells, write } = body, D = Math.PI / 180, w = BONES * 12, v = (x, y, z) => new THREE.Vector3(x, y, z), e = new THREE.Euler(0, 0, 0, 'YXZ'), far = joints.sari ? .6 : 1;
  for (let i = 0; i <= n; i++) {
    const t = i / n * 2 * Math.PI, over = Math.tanh(2.4 * Math.sin(t) + .5) * far, air = Math.sin(2 * t - .6), turn = (b, x, y, z = 0) => Q[b].setFromEuler(e.set(x, y, z));      // over: 1 with all the weight on the left leg
    X[0].copy(J[0]); X[0].x += .042 * over; X[0].y -= .02 + .006 * over * over; X[0].z += .012; turn(0, -.02, .05 * over, .07 * over); joint(1); turn(1, .03, .03 * over, .015 * over); joint(2); turn(2, .065 - .016 * air, -.03 * over, -.045 * over); joint(3); turn(3, .07, .05 * Math.sin(t + 1), -.02 * over); joint(4); turn(4, .03 * Math.sin(t + 2), .11 * Math.sin(t + 1), .02 * over);
    for (const [c, s] of [[5, 1], [13, -1]]) {
      const loose = .5 - .5 * s * over, swing = 3 - 3 * loose + 1.6 * Math.sin(t + s) + .8 * air, bend = 15 + 9 * loose + 3 * Math.sin(t * 2 + s), aim = (x, a) => v(x, -Math.cos(a * D), Math.sin(a * D)).normalize();
      joint(c); turn(c, .03, s * -.06, s * (.02 * air - .05) - .03 * over); joint(c + 1); point(c + 1, aim(s * (.13 + .03 * loose) + .03 * over, swing)); joint(c + 2); point(c + 2, aim(s * -.02 + .03 * over, swing + bend)); joint(c + 3); Q[c + 3].setFromEuler(e.set(-.12, s * -.3, s * -.06)).premultiply(Q[c + 2]);
      joint(c + 4); reach(c + 4, v(J[c + 6].x * (s > 0 ? .62 : .7), J[c + 6].y, J[c + 6].z * .5 + s * .05 * far), v(s * .25, .1, 1)); turn(c + 6, 0, s * (s > 0 ? .3 : .16)); joint(c + 7); turn(c + 7, 0, s * (s > 0 ? .3 : .16));
    }
    write(); for (let c = 0; c < w; c++) all[(at + i) * w + c] = THREE.DataUtils.toHalfFloat(cells[c]);
  }
}
// the walk, in place of the recorded one, whose steps were half as long as they should be and dragged along the ground. A foot lands on its heel, stays where it is while the body passes over it, and leaves from the toes.
// It starts on the same foot as the jog. Returns how many metres one round covers
function walking(joints, body, all, clips, first) {
  const { J, Q, X, joint, point, reach, cells, write } = body, D = Math.PI / 180, w = BONES * 12, [at, n] = clips.walk, v = (x, y, z) => new THREE.Vector3(x, y, z), e = new THREE.Euler(0, 0, 0, 'YXZ'), leg = J[9].distanceTo(J[10]) + J[10].distanceTo(J[11]), long = (joints.sari ? 1.12 : 1.56) * leg, ON = .61, lift = joints.sari ? .05 : .1;
  const turned = (p, a) => v(p.x, p.y * Math.cos(a) - p.z * Math.sin(a), p.y * Math.sin(a) + p.z * Math.cos(a)), smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const sole = (b, u) => {                                     // the ankle while the foot is down, and how far the heel is up (minus: the toes)
    const a = u < .09 ? -17 * D * (1 - u / .09) : u > .36 ? 46 * D * smooth((u - .36) / (ON - .36 + .06)) : 0, z = long * (ON * .46 - u), ankle = J[b], ball = J[b + 1].clone().sub(ankle); ball.y = .012 - ankle.y; const pivot = a < 0 ? v(0, -ankle.y, -.055) : ball, p = v(0, ankle.y, z).add(pivot).sub(turned(pivot, a)); return { y: p.y, z: p.z, a };
  };
  const foot = (b, u) => {
    u -= Math.floor(u); if (u <= ON) return sole(b, u); const t = (u - ON) / (1 - ON), p = sole(b, ON), q = sole(b, 0), d = -long * (1 - ON) * .55, h = t * t * (3 - 2 * t), mid = Math.sin(Math.PI * t);
    return { z: p.z + (q.z - p.z) * h + d * (t ** 3 - 2 * t * t + t) + d * (t ** 3 - t * t), y: p.y + (q.y - p.y) * smooth(t * 1.25) + lift * mid * mid * .55, a: t < .55 ? p.a * (1 - smooth(t / .55)) : q.a * smooth((t - .55) / .45) };
  };
  const pair = i => [[9, 0], [17, .5]].map(([b, o]) => ({ b, ...foot(b + 2, i / n - first - .05 + o), x: J[b + 2].x * .72 }));
  const high = [...Array(n)].map((_, i) => Math.min(J[0].y - .008, ...pair(i).map(f => f.y + Math.sqrt(Math.max(.1, (leg * .997) ** 2 - f.z ** 2 - (f.x - J[f.b].x) ** 2)) - J[f.b].y + J[0].y))), near = (l, i, f) => f([-3, -2, -1, 0, 1, 2, 3].map(k => l[(i + k + n) % n])), low = high.map((_, i) => near(high, i, a => Math.min(...a.slice(2, 5))));
  for (let i = 0; i <= n; i++) {
    const feet = pair(i), t = i / n - first - .05, lead = Math.cos(t * 2 * Math.PI), turn = (b, x, y, z = 0) => Q[b].setFromEuler(e.set(x, y, z));      // lead: 1 as the left foot lands
    X[0].copy(J[0]); X[0].y = near(low, i % n, a => a.slice(1, 6).reduce((s, h) => s + h) / 5); X[0].x += .018 * Math.sin(t * 2 * Math.PI); turn(0, .02, -.11 * lead, -.045 * Math.sin(t * 2 * Math.PI)); joint(1); turn(1, .035, 0, -.01 * Math.sin(t * 2 * Math.PI)); joint(2); turn(2, .05, .12 * Math.cos((t - .03) * 2 * Math.PI), .022 * Math.sin(t * 2 * Math.PI)); joint(3); turn(3, .05, .03 * lead); joint(4); turn(4, 0, 0);
    for (const [c, s, o] of [[5, 1, 0], [13, -1, .5]]) {
      const swing = (joints.sari ? 13 : 23) * -Math.cos((t + o - .03) * 2 * Math.PI) + 2, bend = 22 + (joints.sari ? 6 : 11) * -Math.cos((t + o - .03 - .07) * 2 * Math.PI), aim = (x, a) => v(x, -Math.cos(a * D), Math.sin(a * D)).normalize(), f = feet[o ? 1 : 0];
      joint(c); joint(c + 1); point(c + 1, aim(s * .15, swing)); joint(c + 2); point(c + 2, aim(s * (.05 - .002 * Math.max(0, swing)), swing + bend)); joint(c + 3); Q[c + 3].setFromEuler(e.set(-.1 - .2 * Math.sin((t + o - .1) * 2 * Math.PI), s * -.25, 0)).premultiply(Q[c + 2]);
      joint(c + 4); reach(c + 4, v(f.x, f.y, f.z), v(s * .08, .1, 1)); turn(c + 6, f.a, s * .09); joint(c + 7); turn(c + 7, f.a > 0 ? f.a * .25 : f.a, s * .09);
    }
    write(); for (let c = 0; c < w; c++) all[(at + i) * w + c] = THREE.DataUtils.toHalfFloat(cells[c]);
  }
  return long;
}

// on a bench, all from the one recorded pose: sit is a long quiet loop (breath, weight from side to side, a foot put elsewhere, tapping toes), the others are what seated() in motion.js mixes in.
// back: how far the spine tips forward, turn: towards the neighbour (left is plus), hands and feet: how far from where they were recorded, as [left, right]
const SITS = { sit: 96, lean: 24, rest: 24, read: 24, chat: 60, tell: 60 };
export const SLOW = BREATH / 2;                               // rows a second for sit
function sitting(joints, all, clips) {
  const { fromHalfFloat, toHalfFloat } = THREE.DataUtils, body = poser({ joints }), { J, Q, X, joint, point, reach, cells, write } = body, w = BONES * 12, v = (x, y, z) => new THREE.Vector3(x, y, z), e = new THREE.Euler(0, 0, 0, 'YXZ'), R = new THREE.Quaternion(), size = J[4].y / 1.581, far = joints.sari ? .45 : 1, bump = (t, a, b) => { const k = Math.max(0, Math.min(1, (t - a) * 9, (b - t) * 9)); return k * k * (3 - 2 * k); };
  const rec = [...Array(w)].map((_, i) => fromHalfFloat(all[clips.bench[0] * w + i])), was = J.map((_, b) => { const c = rec.slice(b * 12, b * 12 + 12); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().set(...c, 0, 0, 0, 1)); }), at = J.map((j, b) => v(...[0, 1, 2].map(r => rec[b * 12 + r * 4] * j.x + rec[b * 12 + r * 4 + 1] * j.y + rec[b * 12 + r * 4 + 2] * j.z + rec[b * 12 + r * 4 + 3]))).map(p => p.add(v(0, 0, .1)));      // the recorded one sits too far back: its shins went through the edge of the seat
  for (const [clip, n] of Object.entries(SITS)) for (let i = 0; i <= n; i++) {
    const t = i / n, a = t * 2 * Math.PI, sit = clip === 'sit', says = clip === 'chat' ? -1 : clip === 'tell' ? 1 : 0, air = Math.sin(sit ? 4 * a : a), over = sit ? Math.tanh(2 * Math.sin(a + .6)) : 0, calm = .012 * Math.sin(a + 1);
    const back = { lean: .56, rest: -.17, read: .1, chat: .05, tell: .05 }[clip] ?? .02 * Math.sin(a), turn = says * (.2 + .03 * Math.sin(a)) + (sit ? .05 * Math.sin(a + 2) : 0);
    const shown = says && (s => s === says ? null : [-.04 + .05 * Math.sin(a), .13 + .05 * Math.sin(2 * a) + .03 * Math.sin(3 * a), .03 + .04 * Math.cos(2 * a)]);      // the hand away from the neighbour does the talking
    const hand = s => says ? shown(s) ?? [0, 0, 0] : clip === 'lean' ? [-.125, -.03, .115 + calm] : clip === 'rest' ? [-.11, .0, -.075] : clip === 'read' ? s < 0 ? [-.1, .12 + calm * .5, .0] : [-.03, 0, 0] : [-.03 * bump(t, s > 0 ? .1 : .55, s > 0 ? .5 : .9), .004 * air, -.05 * bump(t, s > 0 ? .1 : .55, s > 0 ? .5 : .9)];
    const foot = s => clip === 'rest' ? [s > 0 ? -.02 : .01, 0, s > 0 ? .085 : .03] : clip === 'lean' ? [.02, 0, s > 0 ? -.09 : -.02] : clip === 'read' ? [-.02, 0, s > 0 ? -.05 : .02] : sit ? (k => [-.03 * k, .035 * (bump(t, s > 0 ? .06 : .5, s > 0 ? .3 : .74) * 4 * k * (1 - k)), (s > 0 ? .07 : -.08) * k])(bump(t, s > 0 ? .12 : .56, s > 0 ? .5 : .96)) : [0, 0, s * says * .05];
    const spun = (b, x, y, z = 0) => Q[b].copy(was[b]).premultiply(R.setFromEuler(e.set(x, y, z)));
    X[0].copy(at[0]); X[0].x += .012 * over; spun(0, back * .35, turn * .15, -.03 * over); joint(1); spun(1, back * .75 - .008 * air, turn * .5, .01 * over); joint(2); spun(2, back - .016 * air, turn, .035 * over); joint(3); spun(3, back * .5, turn * 1.2, .015 * over); joint(4); spun(4, back * .1 + (sit ? .03 * Math.sin(a + 2) : says ? .05 * Math.sin(3 * a) : 0), turn * 1.3 + (sit ? .08 * Math.sin(a) : 0), says * .03);
    for (const [c, s] of [[5, 1], [13, -1]]) {
      const held = (b, to) => { const way = to.clone().sub(X[b]).normalize(); Q[b].copy(was[b]); const d = J[b + 1].clone().sub(J[b]).applyQuaternion(was[b]).normalize(); Q[b].premultiply(R.setFromUnitVectors(d, way)); }, put = ([x, y, z], b) => at[b].clone().add(v(x * s, y, z).multiplyScalar(size));      // bones keep the twist they were recorded with
      joint(c); spun(c, back * .8, turn, s * .014 * air); joint(c + 1); reach(c + 1, put(hand(s), c + 3), v(s * .8, -.7, clip === 'lean' ? .1 : -.5)); { const elbow = X[c + 2].clone(), wrist = X[c + 3].clone(); held(c + 1, elbow); held(c + 2, wrist); } Q[c + 3].copy(was[c + 2]).invert().multiply(was[c + 3]).premultiply(Q[c + 2]);
      const [fx, fy, fz] = foot(s), tap = sit ? .16 * Math.max(0, Math.sin(a * 24)) * bump(t, s > 0 ? .55 : .1, s > 0 ? .72 : .24) : 0; joint(c + 4); reach(c + 4, put([fx, fy, fz * far], c + 6), v(s * .25, .6, 1)); { const knee = X[c + 5].clone(), ankle = X[c + 6].clone(); held(c + 4, knee); held(c + 5, ankle); } spun(c + 6, -tap, 0); joint(c + 7); spun(c + 7, -tap, 0);
    }
    write(); for (let c = 0; c < w; c++) all[(clips[clip][0] + i) * w + c] = toHalfFloat(cells[c]);
  }
}

// a police officer is the clerk in khaki, with a cap and a belt that move with him. Ring by ring: height, middle z, half width, half depth, then the cell of colour (see police.webp)
const KIT = [[4, [[1.6, .046, .087, .112, 4], [1.632, .046, .088, .114, 4], [1.633, .046, .087, .113, 0], [1.672, .042, .099, .122, 0], [1.694, .044, .092, .114, 0], [1.704, .046, .03, .04, 0], [1.705, .046, .001, .001, 0]]], [0, [[.955, .032, .001, .001, 1], [.955, .032, .188, .143, 1], [.995, .035, .185, .145, 1], [.995, .035, .001, .001, 1]]]];
function uniform(g) {
  const at = [], uv = [], bone = [], ix = [], old = g.attributes.position.count, N = 20, corner = (p, cell, b) => { at.push(...p); uv.push(945 / 1024, (45 + cell * 60) / 1024); bone.push(b); return old + bone.length - 1; };
  for (const [b, rings] of KIT) { const first = old + bone.length; for (const [y, z, w, d, cell] of rings) for (let i = 0; i < N; i++) { const a = i / N * 2 * Math.PI; corner([Math.sin(a) * w, y, z + Math.cos(a) * d], cell, b); } for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < N; i++) { const p = first + r * N + i, q = first + r * N + (i + 1) % N; ix.push(p, q, p + N, q, q + N, p + N); } }
  const quad = (b, cell, ps) => { const [p, q, r, s] = ps.map(c => corner(c, cell, b)); ix.push(p, q, r, p, r, s); };
  for (let i = 0; i < 6; i++) { const e = k => { const a = (k / 6 - .5) * 2; return [[Math.sin(a) * .086, 1.612, .046 + Math.cos(a) * .111], [Math.sin(a) * .092, 1.597, .046 + Math.cos(a) * .165]]; }, [p, q] = e(i), [r, s] = e(i + 1); quad(4, 4, [p, q, s, r]); }      // the peak
  quad(4, 2, [[-.016, 1.636, .164], [.016, 1.636, .164], [.016, 1.668, .169], [-.016, 1.668, .169]]); quad(0, 2, [[-.024, .957, .182], [.024, .957, .182], [.024, .993, .185], [-.024, .993, .185]]);
  const shape = new THREE.BufferGeometry(); shape.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); shape.setIndex(ix.map(i => i - old)); shape.computeVertexNormals(); const nor = shape.attributes.normal.array, n = bone.length, h = new THREE.BufferGeometry();
  const grown = (name, size, more) => { const a = g.attributes[name], all = new a.array.constructor((old + n) * size); all.set(a.array); more(all, old * size); h.setAttribute(name, new THREE.BufferAttribute(all, size, a.normalized)); }, set = (all, from, size, i, vals) => vals.forEach((v, k) => { all[from + i * size + k] = v; });
  grown('position', 4, (all, from) => { for (let i = 0; i < n; i++) set(all, from, 4, i, [1, .2, 1].map((o, k) => Math.round((at[i * 3 + k] + o) / 2.4 * 65535))); }); grown('normal', 4, (all, from) => { for (let i = 0; i < n; i++) set(all, from, 4, i, [0, 1, 2].map(k => Math.round(nor[i * 3 + k] * 127))); });
  grown('uv', 2, (all, from) => uv.forEach((v, i) => { all[from + i] = Math.round(v * 65535); })); grown('boneAt', 4, (all, from) => bone.forEach((b, i) => { all[from + i * 4] = b; })); grown('boneBy', 4, (all, from) => bone.forEach((b, i) => { all[from + i * 4] = 255; })); if (g.attributes.digit) grown('digit', 4, () => {});
  const all = new Uint16Array(g.index.count + ix.length); all.set(g.index.array); all.set(ix, g.index.count); h.setIndex(new THREE.BufferAttribute(all, 1)); return h;
}

// clips are recorded a few poses a second; this fills in poses between them along a curve, so nobody moves in little jerks
const FINER = { walk: 2, idle: 8, aarti: 4 };

// the aarti, joint by joint: a lamp swung round in the right hand and a bell shaken in the left; clapping; both arms thrown up. Returns where the lamp hand is, in the person's own frame
const RITES = { arti: 48, clap: 12, jai: 1, talk: 60, phone: 24, hips: 24, back: 24 };
function rites(joints, all, clips) {
  const { toHalfFloat } = THREE.DataUtils, w = BONES * 12, track = [], v = (x, y, z) => new THREE.Vector3(x, y, z);
  for (const [clip, n] of Object.entries(RITES)) {
    const body = poser({ joints }), { J, Q, X, joint, cells } = body, size = J[4].y / 1.581;
    for (let i = 0; i <= n; i++) {
      const a = i / n * 2 * Math.PI, gap = .035 + .13 * (.5 + .5 * Math.cos(a)), hands = clip === 'arti' ? [v(-.24 + .03 * Math.sin(a * 10), 1.06 + .02 * Math.cos(a * 5), -.3), v(.1 - .25 * Math.sin(a), 1.42 - .24 * Math.cos(a), -.37)] : clip === 'clap' ? [v(-gap, 1.2, -.33), v(gap, 1.2, -.33)] : clip === 'talk' ? [v(-.25, .86 + .02 * Math.sin(a), -.1), v(.2 + .07 * Math.sin(a), 1.13 + .06 * Math.sin(2 * a), -.31 - .05 * Math.cos(3 * a))] : clip === 'phone' ? [v(-.25, .84, -.03), v(.11, 1.2 + .006 * Math.sin(a), -.27)] : clip === 'hips' ? [v(-.225, 1.0, .0), v(.225, 1.0, .0)] : clip === 'back' ? [v(-.05, .9, .17), v(.05, .93, .19)] : [v(-.3, 1.8, -.12), v(.3, 1.8, -.12)];
      for (const h of hands) h.multiplyScalar(size); body.pose(v(J[0].x, J[0].y - .012, -J[0].z), clip === 'arti' ? .03 + .03 * Math.cos(a) : .02, hands, [11, 19].map(b => v(-J[b].x * (n === 24 || n === 60 ? .78 : 1), J[b].y, -J[b].z)));
      for (const b of [11, 19]) { Q[b].identity(); joint(b + 1); } body.write(); if (clip === 'arti') { const grip = v(0, 0, 0).subVectors(J[16], J[15]).normalize().multiplyScalar(.07).applyQuaternion(Q[16]).add(X[16]); track.push(grip.x, grip.y, grip.z); }
      for (let c = 0; c < w; c++) all[(clips[clip][0] + i) * w + c] = toHalfFloat(cells[c]);
    }
  }
  return track;
}

// long edges get a corner in the middle, pushed out the way the normals say, so that shoulders and sleeves are round. Corners at the same place move together: no cracks
function rounder(g) {
  const A = Object.entries(g.attributes).map(([k, a]) => [k, a, a.itemSize]), P = g.attributes.position.array, N = g.attributes.normal.array, ix = g.index.array, n = g.attributes.position.count, U = 65535 / 2.4, at = new Map(), same = new Uint32Array(n), nor = [];
  for (let i = 0; i < n; i++) { const k = P[i * 4] + ',' + P[i * 4 + 1] + ',' + P[i * 4 + 2]; let j = at.get(k); if (j === undefined) { at.set(k, j = nor.length); nor.push([0, 0, 0]); } same[i] = j; for (let c = 0; c < 3; c++) nor[j][c] += N[i * 4 + c]; }
  for (const v of nor) { const l = Math.hypot(...v) || 1; for (let c = 0; c < 3; c++) v[c] /= l; }
  const mids = new Map(), born = [], out = [], mid = (a, b) => {
    const d = [0, 1, 2].map(c => P[b * 4 + c] - P[a * 4 + c]), l = Math.hypot(...d); if (l < .02 * U) return -1; const k = a < b ? a * 65536 + b : b * 65536 + a; let m = mids.get(k);
    if (m === undefined && n + born.length < 62000) { const u = nor[same[a]], v = nor[same[b]], e = d[0] * u[0] + d[1] * u[1] + d[2] * u[2], f = d[0] * v[0] + d[1] * v[1] + d[2] * v[2], q = [0, 1, 2].map(c => -(e * u[c] - f * v[c]) / 8), far = Math.min(1, .09 * l / (Math.hypot(...q) || 1)); mids.set(k, m = n + born.length); born.push([a, b, q.map(c => c * far)]); } return m ?? -1; };
  for (let i = 0; i < ix.length; i += 3) {
    let [a, b, c] = [ix[i], ix[i + 1], ix[i + 2]], [x, y, z] = [mid(a, b), mid(b, c), mid(c, a)]; const k = (x >= 0) + (y >= 0) + (z >= 0);
    if (k === 3) out.push(a, x, z, x, b, y, z, y, c, x, y, z); else if (!k) out.push(a, b, c); else {
      while (k === 1 ? x < 0 : z >= 0) [a, b, c, x, y, z] = [b, c, a, y, z, x];      // the split edges first
      if (k === 1) out.push(a, x, c, x, b, c); else out.push(a, x, c, x, y, c, x, b, y);
    }
  }
  const h = new THREE.BufferGeometry(); for (const [k, a, w] of A) {
    const all = new a.array.constructor((n + born.length) * w); all.set(a.array); born.forEach(([i, j, q], m) => { const near = k.startsWith('bone') ? i : -1; for (let c = 0; c < w; c++) all[(n + m) * w + c] = near >= 0 ? a.array[i * w + c] : Math.round((a.array[i * w + c] + a.array[j * w + c]) / 2 + (k === 'position' ? q[c] ?? 0 : 0)); }); h.setAttribute(k, new THREE.BufferAttribute(all, w, a.normalized));
  }
  const B = h.attributes.boneAt.array, W = h.attributes.boneBy.array; born.forEach(([i, j], m) => {      // held by the bones of both ends
    const by = {}, curl = [i, j].every(e => !W[e * 4 + 3]) ? Math.round((B[i * 4 + 3] + B[j * 4 + 3]) / 2) : 0; for (const e of [i, j]) for (let c = 0; c < 4; c++) if (W[e * 4 + c]) by[B[e * 4 + c]] = (by[B[e * 4 + c]] ?? 0) + W[e * 4 + c]; const top = Object.entries(by).sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 4), sum = top.reduce((t, e) => t + e[1], 0); let left = 255;
    for (let c = 3; c >= 0; c--) { const w = c ? Math.round((top[c]?.[1] ?? 0) / sum * 255) : left; left -= w; B[(n + m) * 4 + c] = top[c]?.[0] ?? 0; W[(n + m) * 4 + c] = w; }
    if (!W[(n + m) * 4 + 3]) B[(n + m) * 4 + 3] = curl;
  });
  h.setIndex(new THREE.BufferAttribute(new Uint16Array(out), 1)); return h;
}

export async function loadFolk(base = './people/') {
  const got = async (f, as) => { const r = await fetch(base + f); if (!r.ok) throw Error(f + ' ' + r.status); return r[as](); };
  const [info, bin] = await Promise.all([got('people.json', 'json'), fetch(base + 'people.bin.gz').then(r => { if (!r.ok) throw Error('people.bin.gz ' + r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); })]), pics = new THREE.TextureLoader().setPath(base), clips = {}, people = {}, faces = await pics.loadAsync('faces.webp'); faces.flipY = false; faces.anisotropy = 8;
  let row = 0; for (const [k, [, n]] of Object.entries(info.clips)) { const m = n * (FINER[k] ?? 1); clips[k] = [row, m]; row += m + 1; } clips.run = [row, RUNS]; row += RUNS + 1; for (const [k, n] of [...Object.entries(RITES), ...Object.entries(SITS)]) { clips[k] = [row, n]; row += n + 1; }            // one extra row: the first frame again, so clips loop smoothly
  await Promise.all(Object.entries(info.people).map(async ([name, p]) => {
    const map = await pics.loadAsync(name + '.webp'); map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = 4;
    const from = new Uint16Array(bin, p.anim, p.frames * BONES * 12), w = BONES * 12, all = new Uint16Array(row * w);
    for (const [k, [at, n]] of Object.entries(info.clips)) if (FINER[k]) finer(from.subarray(at * w), w, n, FINER[k], THREE.DataUtils.fromHalfFloat, (i, c, x) => { all[(clips[k][0] + i) * w + c] = THREE.DataUtils.toHalfFloat(x); }); else for (let i = 0; i <= n; i++) all.set(from.subarray((at + i % n) * w, (at + i % n + 1) * w), (clips[k][0] + i) * w);
    const gait = running(Object.assign(p.joints, { sari: name === 'mother' || name === 'granny' }), all, clips), lamp = rites(p.joints, all, clips); sitting(p.joints, all, clips);
    const bones = new THREE.DataTexture(all, BONES * 3, row, THREE.RGBAFormat, THREE.HalfFloatType); bones.minFilter = bones.magFilter = THREE.LinearFilter; bones.needsUpdate = true;
    people[name] = { ...gait, lamp, joints: p.joints, map, faces, name, tone: p.tone, eye: p.eye, palm: p.palm, prays: [clips.pray[0], clips.floorpray[0], clips.clap[0], clips.clap[0] + clips.clap[1]], where: info.faces, bones, rows: row, lods: p.lods.map(l => {
      const g = new THREE.BufferGeometry(), put = (k, A, at, size, norm) => g.setAttribute(k, new THREE.BufferAttribute(new A(bin, at, l.n * size), size, norm));
      put('position', Uint16Array, l.pos, 4, true); put('normal', Int8Array, l.nor, 4, true); put('uv', Uint16Array, l.uv, 2, true); put('boneAt', Uint8Array, l.si, 4, false); put('boneBy', Uint8Array, l.sw, 4, true);
      g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, l.ix, l.t * 3), 1)); return l === p.lods[0] ? rounder(g) : g;
    }) };
  }));
  for (const p of Object.values(people)) { p.fingers = hands(p, p.lods.slice(0, 2)); p.tall = wardrobe(p, p.lods.slice(0, 2)); if (!['farmer', 'elder'].includes(p.name)) { hair(p, p.lods[0], p.name === 'hero' ? 1500 : lite ? 350 : 750); hair(p, p.lods[1], lite ? 0 : 160); } p.walk = clips.walk; p.grips = grips(clips); }
  const khaki = await pics.loadAsync('police.webp'); khaki.colorSpace = THREE.SRGBColorSpace; khaki.flipY = false; khaki.anisotropy = 4; people.police = { ...people.clerk, name: 'police', map: khaki, lods: people.clerk.lods.map(uniform) };
  return { clips, people };
}

// act: x row in the bones picture, y row of a second pose, z how much of the second
const HEAD = `#include <common>
  ${FINGER}
  attribute vec4 boneAt, boneBy; attribute vec3 act; uniform sampler2D bones; uniform float rows; uniform vec4 prays; uniform vec3 palm;
  mat4 bent(float r) { float y = (r + .5) / rows; mat4 m = mat4(0.); for (int i = 0; i < 4; i++) { float x = boneAt[i] * 3. + .5, w = boneBy[i]; if (w < .004) continue;
    m += w * mat4(texture2D(bones, vec2(x / ${BONES * 3}., y)), texture2D(bones, vec2((x + 1.) / ${BONES * 3}., y)), texture2D(bones, vec2((x + 2.) / ${BONES * 3}., y)), vec4(0.)); } return m; }`;
const BEND = 'mat4 bend = act.z < .01 ? bent(act.x) : act.z > .99 ? bent(act.y) : bent(act.x) * (1. - act.z) + bent(act.y) * act.z; vec3 rest = position * 2.4 - vec3(1., .2, 1.); { float r = act.z > .5 ? act.y : act.x; if (boneBy.w < .002 && (abs(r - prays.x) < .5 || abs(r - prays.y) < .5 || (r >= prays.z && r <= prays.w))) rest -= boneAt.w * (.06 / 255.) * palm * vec3(rest.x < 0. ? -1. : 1., 1., 1.); }';
// faces, drawn dot by dot: pores, brows, lashes, moustache and beard from the shared picture; eyes from circles, so that they stay sharp, with a glint and a lid that blinks
const LOOKS = `#include <common>
  flat varying float luck, grey; varying vec3 stood; varying vec4 hand; vec3 locks; float vest = 0.; uniform float garb, turban, tallF; uniform sampler2D faces; uniform vec2 sheet; uniform vec3 hairs, grown, tone; uniform float now, bare, wear, eyes; float flesh, eyed, pore, furry, combed, strand = .5, crease = 0., silk = 0., gold = 0., nail = 0., oil = 0., grit = 0., weave = 0., close = 0., lip = 0., vein = 0.; uniform float sheen, gilt; uniform vec4 leg; uniform vec3 limb[3];
  ${WOVEN}
  float grain3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float cloud(vec3 q) { vec3 k = floor(q), w = fract(q); w = w * w * (3. - 2. * w); vec2 o = vec2(0., 1.); return mix(mix(mix(grain3(k), grain3(k + o.yxx), w.x), mix(grain3(k + o.xyx), grain3(k + o.yyx), w.x), w.y), mix(mix(grain3(k + o.xxy), grain3(k + o.yxy), w.x), mix(grain3(k + o.xyy), grain3(k + o.yyy), w.x), w.y), w.z); }
  // folds in cloth, 0 deep to 1 high: hanging folds low down, pulled ones round the waist, rings on the sleeves
  float folds(vec3 p) { float arm = smoothstep(.17, .23, abs(p.x)) * step(.85, p.y), low = smoothstep(1.2, .85, p.y), each = garb < 1.5 ? smoothstep(.86, .7, p.y / tallF) : 0., a = atan(p.x, p.z - .02); vec3 c = p.y > limb[1].y ? mix(limb[1], limb[0], min(1., (p.y - limb[1].y) / (limb[0].y - limb[1].y))) : mix(limb[2], limb[1], (p.y - limb[2].y) / (limb[1].y - limb[2].y)); vec2 round2 = normalize(vec2(abs(p.x) - c.x, p.z - c.z) + 1e-5); vec3 seed = vec3(luck * 31. + each * step(0., p.x) * 9.);      // trousers fall round each leg, a skirt round both
    float hang = mix(cloud(vec3(a * 5., p.y * 1.7, 3.) + seed) * .65 + cloud(vec3(a * 11., p.y * 3., 7.) + seed) * .35, cloud(vec3(round2 * 2.6, p.y * 3.) + seed) * .65 + cloud(vec3(round2 * 5., p.y * 7.) + seed) * .35, each), pull = cloud(vec3(p.x * 9. + p.y * 5., p.y * 24. - abs(p.x) * 16., p.z * 9.) + seed) * .6 + cloud(vec3(p.x * 15. - p.y * 9., p.y * 27., p.z * 13.) + seed) * .4, along = abs(p.x) * .72 - p.y * .7, ring = cloud(vec3(along * 24., p.y * 6., p.z * 14.) + seed) * .6 + cloud(vec3(along * 45., p.x * 9., p.z * 20.) + seed) * .4;
    return mix(mix(pull, mix(hang, .55 + .5 * (pull - .5), each * .6), low), ring, arm); }`;
const FEATURES = (x, y, w, h) => `locks = mix(hairs, vec3(.36, .34, .32), grey); vec2 dot2 = vMapUv * sheet; flesh = (1. - step(.84, diffuseColor.a)) * smoothstep(.02, .07, diffuseColor.r - diffuseColor.b); if (wear > .5) { float ours = float(dot2.x < 401. && dot2.y < 765. || dot2.x > 180. && dot2.x < 719. && dot2.y > 655. && dot2.y < 857.); gold = gilt * (1. - ours) * (1. - step(.84, diffuseColor.a)) * smoothstep(2., 3., diffuseColor.r / (diffuseColor.b + .01)) * step(dot2.x, 728.); flesh *= ours; } eyed = 0.; furry = 0.; float grows = dot2.x < 400. && dot2.y < 762. ? clamp((.8 - diffuseColor.a) / .36, 0., 1.) : 0.; if (grows > 0.) diffuseColor.a = .8;
  vec2 onFace = (dot2 - vec2(${x}., ${y}.)) / vec2(${w}., ${h}.); vec3 mark = texture2D(faces, onFace).rgb; pore = .5; mark.g *= 1. - step(stood.y, eyes - .003) * step(eyes - .02, stood.y) * step(abs(onFace.y - .502), .2);      // hardly any lashes below the eye
 
  if (onFace.x > .02 && onFace.x < .98 && onFace.y > .02 && onFace.y < .98) {
    vec2 rim = min(onFace, 1. - onFace); pore = mix(.5, mark.r, smoothstep(.02, .07, min(rim.x, rim.y))); diffuseColor.rgb *= .88 + .24 * mark.r; float t = grown.x < 0. ? step(.3, luck) : grown.x, b = grown.y < 0. ? (luck < .3 ? .16 : luck < .62 ? .24 : luck < .84 ? .6 : 1.) : grown.y, upper = 1. - smoothstep(.36, .39, onFace.x);
    float side = abs(onFace.y - .502), lid = upper * step(.33, onFace.x); if (side > .2) lid = 0.; float cover = mix(clamp(mark.g * (b < .3 ? 1. : 1.15), 0., 1.) * b, mark.g * mix(grown.z, 1., lid), upper);
    furry = max(cover, mark.b * t); diffuseColor.rgb = mix(diffuseColor.rgb, locks, clamp(furry * 1.15, 0., .97));
  }
  if (dot2.x > 729. && dot2.x < 796. && dot2.y > 956. && dot2.y < 1023.) {
    vec2 mid = distance(dot2, vec2(747.8, 1004.6)) < distance(dot2, vec2(775.7, 976.6)) ? vec2(747.8, 1004.6) : vec2(775.7, 976.6), off = dot2 - mid; float r = length(off), soft1 = max(fwidth(r), .3);
    vec3 white = mix(vec3(.4, .37, .34), vec3(.26, .13, .1), smoothstep(8., 14.5, r)), iris = mix(vec3(.05, .02, .01), vec3(.16, .068, .026), smoothstep(3., 6.5, r) * (.75 + .25 * sin(atan(off.y, off.x) * 23.)));
    iris = mix(iris, vec3(.012), smoothstep(6.4, 7.6, r)); iris = mix(vec3(.004), iris, smoothstep(2.9 - soft1, 2.9 + soft1, r)); diffuseColor.rgb = mix(iris, white, smoothstep(7.5 - soft1, 7.5 + soft1, r)) * (1. - .5 * smoothstep(-3., -11., off.y)); diffuseColor.rgb += .55 * smoothstep(1.5, .7, distance(off, vec2(-2.2, -3.4))) ; eyed = 1.;
    float beat = fract(now * .21 + luck * 7.), shut = smoothstep(0., .012, beat) * (1. - smoothstep(.02, .04, beat)) + smoothstep(.55, .56, beat) * (1. - smoothstep(.57, .59, beat)) * step(.5, luck), edge = mix(-13., 10., shut);
    if (off.y > 7.) { diffuseColor.rgb = tone * .8; eyed = 0.; }
    if (off.y < edge) { diffuseColor.rgb = mix(locks, tone * .8, smoothstep(0., 1.6, edge - off.y)); eyed = 0.; }
  }
  // hair: strands running down from the crown, lighter and darker, shorter and longer at the edge
  combed = bare * step(728., dot2.x) * step(dot2.x, 1024.) * step(640., dot2.y) * step(dot2.y, 957.) * (1. - step(.84, diffuseColor.a)) * step(1.2, stood.y);
  if (combed > .5) { float turn = atan(stood.x, stood.z - .02) * 34. + stood.y * 9., thin = turn * 4.3, a = mix(fract(sin(floor(turn) * 91.7) * 437.5), fract(sin(floor(turn + 1.) * 91.7) * 437.5), smoothstep(0., 1., fract(turn))), c = mix(fract(sin(floor(thin) * 37.1) * 853.3), fract(sin(floor(thin + 1.) * 37.1) * 853.3), smoothstep(0., 1., fract(thin))); strand = a * .5 + c * .5;
    diffuseColor.rgb = mix(diffuseColor.rgb, max(locks, diffuseColor.rgb), .7) * (.55 + 1.3 * strand); }
  // the hairline: single locks, thinning out over the skin
  if (grows > .01) { float turn = atan(stood.x, stood.z - .02) * 90. + stood.y * 60., thin = turn * 2.3, a = mix(fract(sin(floor(turn) * 91.7) * 437.5), fract(sin(floor(turn + 1.) * 91.7) * 437.5), fract(turn)) * .5 + mix(fract(sin(floor(thin) * 37.1) * 853.3), fract(sin(floor(thin + 1.) * 37.1) * 853.3), fract(thin)) * .5, there = smoothstep(.3, .75, grows + (a - .5) * .8); diffuseColor.rgb = mix(diffuseColor.rgb, locks * (.4 + .8 * a), there * .96); furry = max(furry, there); }
  float lot2 = fract(luck * 57.3), cloth = (1. - step(.5, flesh + eyed + combed + grows)) * step(.05, stood.y);
  if (wear > .5 && diffuseColor.a > .84) { float kind = fract(luck * 7.31); diffuseColor.rgb = wear > 1.5 ? mix(diffuseColor.rgb, vec3(.86), .6) : kind < .4 || lot2 > .62 ? mix(diffuseColor.rgb, vec3(.78), .92) : mix(vec3(.45), vec3(.92), smoothstep(.38, .9, diffuseColor.r)); }      // plain shirts and sharp stripes
  if (flesh > .5 && eyed < .5) diffuseColor.rgb *= mix(vec3(.7, .67, .66), vec3(.98, .99, 1.03), wear > 0. ? fract(luck * 13.7) : .8);      // no two people are the same colour
  close = 1. - smoothstep(.0005, .0016, length(fwidth(stood)));      // 1 from an arm's length, 0 from across the road: what is finer than a dot only flickers
  if (flesh > .5 && eyed < .5) {                              // blotches, blood under the skin, an oily brow and nose; paler palms, creased knuckles, nails
    float blot = cloud(stood * 34. + luck * 17.), spot = cloud(stood * 150. + luck * 9.), dy = stood.y - eyes, ax = abs(stood.x), head = step(-.14, dy); grit = close > 0. ? cloud(stood * 620.) * close : 0.;
    float cheek = exp(-(pow(ax - .042, 2.) + pow(dy + .042, 2.)) / .0005) * step(.04, stood.z), nose = exp(-(ax * ax / .0002 + pow(dy + .045, 2.) / .0005)) * step(.05, stood.z), ear = smoothstep(.068, .078, ax) * smoothstep(-.07, -.04, dy), brow = exp(-(ax * ax / .0016 + pow(dy - .05, 2.) / .0006));
    float blood = head * (cheek * .5 + nose * .55 + ear * .6) + (spot - .5) * .35; float ex = ax - .0315, socket = head * exp(-(ex * ex / .00042 + pow(dy - .004, 2.) / .00016)), fold = head * close * exp(-pow((dy - .0125 + ex * ex * 9.) / .0011, 2.)) * smoothstep(.019, .012, abs(ex)), lips = head * smoothstep(1.28, 1.5, diffuseColor.r / (diffuseColor.g + .01) / (tone.r / tone.g)) * smoothstep(-.045, -.055, dy) * smoothstep(-.1, -.088, dy) * smoothstep(.034, .026, ax);
    diffuseColor.rgb *= mix(vec3(1.), vec3(.72, .64, .62), socket * .55) * (1. - .3 * fold); diffuseColor.rgb *= 1. - .22 * lips * close * smoothstep(.55, .9, cloud(vec3(stood.x * 900., stood.y * 120., 3.))); lip = lips; oil = head * max(nose, brow * .8) + .25 * blot + lips * .9; diffuseColor.rgb *= (.88 + .24 * blot) * mix(vec3(1.), vec3(1.07, .84, .8), blood);
    if (hand.x > .5 && hand.x < 9.) { float a = hand.y / 255. * 1.2 - .2, face = hand.z / 127.5 - 1., back = smoothstep(.1, -.5, face), id = floor(hand.x + .5); vec2 k = (vec2(a) - vec2(.46, .73)) / .05; float knuckle = id > 1.5 ? exp(-k.x * k.x) + exp(-k.y * k.y) : 0., line = id > 1.5 ? exp(-k.x * k.x * 14.) + exp(-k.y * k.y * 14.) : 0.;
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.16, 1.2, 1.2) + vec3(.05, .024, .018), smoothstep(.0, .6, face) * .8); diffuseColor.rgb *= mix(vec3(1.), vec3(.9, .78, .74), knuckle * back) * (1. - .13 * line * (.4 + .6 * abs(face)));
      float ridge = 1. - abs(2. * cloud(vec3(stood.x * 42. + stood.z * 30., stood.y * 26., stood.z * 48.) + luck * 5.) - 1.), tendon = id < 1.5 ? back * smoothstep(.0, .25, a + .1) : 0.; vein = back * (id < 1.5 ? smoothstep(.72, .96, ridge) * (wear == 0. || garb < 3.5 ? 1. : .35) : 0.); diffuseColor.rgb *= mix(vec3(1.), vec3(.9, .95, .97), vein); vein = vein * .0009 + .0005 * tendon * smoothstep(.3, 1., cos(hand.w / 255. * 25.)) - .00028 * line * back;
      nail = id > 1.5 ? smoothstep(.85, .87, a) * smoothstep(-.5, -.62, face) * (1. - smoothstep(.66, .76, abs(hand.w / 127.5 - 1.))) : 0.; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .55 + vec3(.3, .17, .14) * (.6 + .4 * smoothstep(1., .96, a)), nail); }
  }
  if (cloth > .5 && gold < .5) { silk = sheen; float u = (stood.x + stood.z) * 4200., v = stood.y * 4200.; weave = sin(u) * sin(v) * close * (1. - silk); diffuseColor.rgb *= 1. + .16 * weave + (1. - silk) * .16 * (cloud(stood * vec3(60., 420., 60.)) - .5) * (1. - smoothstep(.001, .004, length(fwidth(stood)))); }      // cotton: threads, some thicker than others
`;
// which weave lies where, its shade and wear. jean: 1 on denim
const SURFACE = `
  { bool tee = wear < .2, legs = tee ? dot2.x < 870. && dot2.y < 401. && dot2.x > 401. : garb > .5 && garb < 1.5 && diffuseColor.a < .84 && stood.y < tallF; if (wear > .3 && wear < .5) legs = stood.y < .97 * tallF; float jean = legs && (tee || fract(luck * 91.7) < .3 && wear > .9) ? 1. : 0., shoe = step(stood.y, .07 * tallF), worn2 = hand.x > 9.5 && hand.x < 15.5 ? 1. : 0., kind = flesh > .5 ? 3. : legs ? 1. : tee ? 2. : 0.;
    float much = eyed > .5 || combed > .5 ? 0. : flesh > .5 ? (hand.x > .5 ? 1.5 : 1.) * (1. - nail) : cloth < .5 ? 0. : shoe > .5 ? .25 : silk > .9 ? .35 : legs && jean < .5 ? .7 : 1.25; woven(stood, kind, much); much = min(much, 1.);
    diffuseColor.rgb *= 1. + (yarn.a - .5) * (flesh > .5 ? .1 : tee && !legs ? .7 : .34) * much; 
    if (jean > .5 && shoe < .5) { diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.34, .4, .5), smoothstep(.45, .1, yarn.a) * .4);      // the white thread shows between the blue ones
      float y = stood.y, z = y > leg.z ? mix(leg.w, leg.y, (y - leg.z) / (leg.x - leg.z)) : leg.w, front = smoothstep(.0, .07, stood.z - z), fade = front * (exp(-pow((y - mix(leg.z, leg.x, .55)) / .13, 2.)) * .5 + exp(-pow((y - leg.z) / .06, 2.)) * .4) * (tee ? .35 : 1.), crinkle = front * smoothstep(.07, .0, abs(y - leg.x + .03)) * smoothstep(.55, .8, cloud(vec3(stood.x * 9., y * 70. + abs(stood.x) * 60., 2.))); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.7 + .03, clamp(fade + crinkle * .5, 0., 1.)); rub += fade;
      float line = abs(stood.z - z), fine = 1. - smoothstep(.0006, .002, length(fwidth(stood))), outer = step(.1, abs(stood.x)); diffuseColor.rgb *= 1. - .3 * outer * smoothstep(.0035, .0, line); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.5, .22, .05), outer * fine * step(y, leg.x + .06) * smoothstep(.0013, .0007, abs(line - .005)) * step(.3, fract(y * 260.))); }
  }
`;
const GLOSS = `#include <roughnessmap_fragment>
  roughnessFactor = mix(roughnessFactor, .56 - .17 * oil + (yarn.b - .4) * .22 + .5 * (.5 - pore) + .25 * furry, flesh); roughnessFactor = mix(roughnessFactor, .28, nail); roughnessFactor = mix(roughnessFactor, clamp(mix(.9, .4, silk) + (yarn.b - .5) * .35 * min(rub, 1.) - .1 * max(rub - 1.25, 0.), .2, 1.), step(.5, cloth)); roughnessFactor = mix(roughnessFactor, .36, gold); roughnessFactor = mix(roughnessFactor, .16, eyed); roughnessFactor = mix(roughnessFactor, .42 + .4 * strand, combed);`;
const PORES = `#include <normal_fragment_maps>
  if (hand.x > 15.5) normal *= faceDirection;      // a lock is lit the same from both sides
  if (eyed < .5) { float bump = flesh > .5 ? pore * .00028 + furry * .0005 + grit * .00016 + vein : cloth > .5 ? crease * mix(.013, .009, silk) + weave * .00009 : 0.; vec3 px1 = dFdx(-vViewPosition), py1 = dFdy(-vViewPosition), r1 = cross(py1, normal), r2 = cross(normal, px1); float dt = dot(px1, r1); vec3 tip = (dFdx(bump) + ply.x) * r1 + (dFdy(bump) + ply.y) * r2; if (abs(dt) > 1e-12) normal = normalize(abs(dt) * normal - sign(dt) * tip * (1. - smoothstep(.45, 1.1, length(tip) / abs(dt)))); }`;
// light goes a little way into skin: a red edge where the sun fades out, and softer shade
const FLESH = `#include <lights_fragment_end>
  if (flesh > .5) {
    #if NUM_DIR_LIGHTS > 0
      float facing = dot(normal, directionalLights[0].direction); reflectedLight.directDiffuse += (1. - eyed) * exp(-pow((facing - .02) / .24, 2.)) * vec3(.04, .012, .006) * directionalLights[0].color * diffuseColor.rgb;
      reflectedLight.directSpecular *= mix(.55 * smoothstep(.05, .5, facing), 1., eyed);      // skin does not shine where the sun only grazes it
    #endif
    reflectedLight.indirectSpecular *= mix(.25, 1., eyed); reflectedLight.indirectDiffuse *= 1.22 - .2 * eyed;
  }`;
const SHEEN = `
  if (combed > .5) { reflectedLight.indirectSpecular *= .35; reflectedLight.directSpecular *= .2 + .9 * strand * strand; }`;
const METAL = `#include <metalnessmap_fragment>
  metalnessFactor = max(silk * .38, gold * .8);`;
// cotton has a soft pale edge of loose fibres, silk a bright one in its own colour
const FIBRE = `
  if (cloth > .5) { float rim = pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.); reflectedLight.indirectDiffuse *= 1. + rim * mix(.7, 2.6, silk); reflectedLight.directDiffuse *= 1. + rim * silk * .9; }`;
const moved = (m, p, tint) => {
  m.onBeforeCompile = s => {
    s.uniforms.bones = { value: p.bones }; s.uniforms.rows = { value: p.rows }; s.uniforms.prays = { value: new THREE.Vector4(...p.prays) }; s.uniforms.palm = { value: new THREE.Vector3(...p.palm) };
    Object.assign(s.uniforms, { knuckle: { value: p.fingers.map(f => new THREE.Vector4(...f.at)) }, ahead: { value: p.fingers.map(f => f.ahead) }, curl: { value: p.fingers.map(f => f.curl) }, fabrics: { value: fabric() }, limb: { value: [9, 10, 11].map(b => new THREE.Vector3(...p.joints[b])) }, leg: { value: new THREE.Vector4(p.joints[9][1], p.joints[9][2], p.joints[10][1], p.joints[10][2]) }, capped: p.capped ?? { value: +(p.name === 'police') }, tall: { value: p.tall }, eyeY: { value: p.eye }, shut: p.shut ?? { value: -1 }, beat: now }); const close = 'person(rest, facing, normal); finger(rest, facing, shut < 0. ? mix(grip(act.x), grip(act.y), act.z) : shut);';
    s.vertexShader = s.vertexShader.replace('#include <common>', HEAD + p.grips + SHAPE(...p.walk).replaceAll('J3', p.joints[3][1].toFixed(4)).replaceAll('J4', p.joints[4][1].toFixed(4))).replace('#include <begin_vertex>', (tint ? '' : BEND + 'vec3 facing = vec3(0.); ' + close) + 'vec3 transformed = (vec4(rest, 1.) * bend).xyz;');
    if (!tint) return; const [hair, tash, beard, brows] = FACE[p.name] ?? [DARK, -1, -1, 1], [fx, fy, fw, fh] = p.where;
    Object.assign(s.uniforms, { bare: { value: +!['farmer', 'elder'].includes(p.name) }, eyes: { value: p.eye }, sheen: { value: SILK[p.name] ?? 0 }, tallF: { value: p.tall }, garb: { value: { boy: 1, clerk: 1, kurta: 2, farmer: 3, elder: 3, girl: 4, mother: 5, granny: 5 }[p.name] ?? 0 }, turban: { value: { farmer: .49, elder: .15, mother: .055, granny: .032 }[p.name] ?? 1 }, gilt: { value: +['mother', 'granny'].includes(p.name) }, wear: { value: p.name === 'hero' ? 0 : p.name === 'police' ? .4 : ['clerk', 'boy'].includes(p.name) ? 1 : 2 },      // no turban
      faces: { value: p.faces }, sheet: { value: new THREE.Vector2(p.map.image.width, p.map.image.height) }, hairs: { value: new THREE.Vector3(...hair) }, grown: { value: new THREE.Vector3(tash, beard, brows) }, tone: { value: new THREE.Color().setRGB(...p.tone.map(c => c / 255), THREE.SRGBColorSpace) }, now });
    // the 1e-4: some corners of the far models have no normal, and normalize(0) is NaN, which reflections then spread over everything shiny
    s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', BEND + 'stood = rest; hand = digit; vec3 facing = normal; ' + close + ' vec3 objectNormal = normalize((vec4(facing, 0.) * bend).xyz + vec3(0., 1e-4, 0.));');
    s.vertexShader = s.vertexShader.replace('#include <common>', 'flat varying float luck, grey; varying vec3 stood; varying vec4 hand;\n#include <common>').replace('#include <begin_vertex>', '#include <begin_vertex>\n'); s.vertexShader = s.vertexShader.replace('void main() {', 'void main() {\n luck = self.x; grey = self.w;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', LOOKS).replace('#include <roughnessmap_fragment>', GLOSS).replace('#include <normal_fragment_maps>', PORES).replace('#include <lights_fragment_end>', FLESH + FIBRE + SHEEN).replace('#include <metalnessmap_fragment>', METAL).replace('#include <color_fragment>', FEATURES(fx, fy, fw, fh) + DRESS + 'diffuseColor.rgb *= mix(vec3(1.), vColor.rgb, clamp((diffuseColor.a - .84) * 7., 0., 1.) * (1. - vest));\nif (cloth > .5) { crease = folds(stood); diffuseColor.rgb *= .68 + .5 * smoothstep(.2, .75, crease); }' + THINGS + SURFACE);      // only cloth takes the dye
  };
  m.customProgramCacheKey = () => 'folk' + tint; return m;
};

const NOBODY = { luck: .5, build: 0, worn: 0, grey: 0, stoop: 0, swagger: 0 };
export function troupe(scene, { people }, most) {              // most: how many of each person at each level of detail
  const ghost = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false }), cast = Object.fromEntries(Object.entries(people).map(([name, p]) => {
    const skin = moved(new THREE.MeshStandardMaterial({ map: p.map, roughness: .82, alphaTest: .42, alphaToCoverage: true, side: THREE.DoubleSide }), p, true), shade = moved(new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }), p, false);
    return [name, p.lods.map((g, k) => {
      const n = most[k], act = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage), mesh = new THREE.InstancedMesh(g, skin, n), [self, mood] = [4, 4].map(w => new THREE.InstancedBufferAttribute(new Float32Array(n * w), w).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('act', act); g.setAttribute('self', self); g.setAttribute('mood', mood);
      mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.setColorAt(0, new THREE.Color()); mesh.count = 0; scene.add(mesh);
      // the shadow is that of the next simpler body: it looks the same on the ground for a third of the work. The stand-in itself leaves no mark on the picture
      const h = new THREE.BufferGeometry(), low = p.lods[Math.min(k + 1, 2)]; for (const a of ['position', 'normal', 'uv', 'boneAt', 'boneBy', 'digit']) if (low.attributes[a]) h.setAttribute(a, low.attributes[a]); h.setIndex(low.index); h.setAttribute('act', act); h.setAttribute('self', self); h.setAttribute('mood', mood);
      const cast = new THREE.InstancedMesh(h, ghost, n); cast.instanceMatrix = mesh.instanceMatrix; cast.customDepthMaterial = shade; cast.castShadow = true; cast.frustumCulled = false; cast.count = 0; scene.add(cast); return { mesh, cast, act, self, mood, n };
    })];
  })), all = Object.values(cast).flat(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), at = new THREE.Vector3(), big = new THREE.Vector3(), hue = new THREE.Color(), turn = new THREE.Euler(0, 0, 0, 'YXZ');
  return {
    meshes: all.flatMap(l => [l.mesh, l.cast]), clear() { for (const l of all) l.mesh.count = 0; },
    add(name, level, x, h, y, heading, size, dye, a, b = 0, mix = 0, lean = 0, o = NOBODY, worn = o.worn, yaw = 0, nod = 0) {       // map metres; heading 0 is north, clockwise
      const lods = cast[name]; let l = lods[level]; while (l && l.mesh.count >= l.n) l = lods[++level]; if (!l) return;
      const i = l.mesh.count++; l.mesh.setMatrixAt(i, M.compose(at.set(x, h, -y), lean ? q.setFromEuler(turn.set(0, Math.PI - heading, lean)) : q.setFromAxisAngle(Y, Math.PI - heading), big.setScalar(size))); l.mesh.setColorAt(i, hue.set(dye)); l.act.setXYZ(i, a, b, mix); l.self.setXYZW(i, o.luck, o.build, worn, o.grey); l.mood.setXYZW(i, yaw, nod - o.stoop * .6, o.stoop, o.swagger);
    },
    done() { for (const { mesh, cast, act, self, mood } of all) { cast.count = mesh.count; cast.visible = mesh.visible = mesh.count > 0; if (mesh.visible) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = act.needsUpdate = self.needsUpdate = mood.needsUpdate = true; } },
  };
}

// one person posed limb by limb: the player's rider. Places are in the bike's frame (x right, y up, z back); the person faces -z.
const PARENT = [-1, 0, 1, 2, 3, 2, 5, 6, 7, 0, 9, 10, 11, 2, 13, 14, 15, 0, 17, 18, 19], UP = new THREE.Vector3(0, 1, 0);
export function posed({ people }, name, dye) {
  const p = people[name], { cells, head, pose, rig } = poser(p), bones = new THREE.DataTexture(cells, BONES * 3, 1, THREE.RGBAFormat, THREE.FloatType), own = { ...p, bones, rows: 1, prays: [-9, -9, -9, -9], shut: { value: .3 }, capped: { value: 0 } };
  const g = p.lods[0].clone(); g.setAttribute('act', new THREE.InstancedBufferAttribute(new Float32Array(3), 3)); g.setAttribute('self', new THREE.InstancedBufferAttribute(new Float32Array([0, 0, 0, 0]), 4)); g.setAttribute('mood', new THREE.InstancedBufferAttribute(new Float32Array(4), 4)); const mesh = new THREE.InstancedMesh(g, moved(new THREE.MeshStandardMaterial({ map: p.map, roughness: .82, alphaTest: .42, alphaToCoverage: true, side: THREE.DoubleSide }), own, true), 1);
  mesh.customDepthMaterial = moved(new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }), own, false); mesh.setMatrixAt(0, new THREE.Matrix4().makeRotationY(Math.PI)); mesh.setColorAt(0, new THREE.Color(dye)); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  return { mesh, head, rig, cells, capped: own.capped, grip(g) { own.shut.value = g; },
    // one hand (8 left, 16 right) put where at says, in the frame the body stands in; elbow: where its arm comes from, if the body is not posed. only: show nothing but the hands
    place(b, at, elbow) {
      const turn = new THREE.Matrix4().makeRotationY(Math.PI), put = (k, m) => { const e = m.elements; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) cells[k * 12 + r * 4 + c] = e[c * 4 + r]; }, m = turn.clone().multiply(at).multiply(p.palms[b]); put(b, m);
      if (elbow) { const v = a => new THREE.Vector3(...a), J = v(p.joints[b]), arm = J.clone().sub(v(p.joints[b - 1])).transformDirection(m), w = J.clone().applyMatrix4(m), to = w.clone().sub(elbow.clone().applyMatrix4(turn)).normalize(); put(b - 1, new THREE.Matrix4().makeTranslation(w.x, w.y, w.z).multiply(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(arm, to))).multiply(new THREE.Matrix4().makeTranslation(-w.x, -w.y, -w.z)).multiply(m)); } bones.needsUpdate = true;
    },
    only(hands) { g.setDrawRange(...(hands ? g.userData.hands : [0, Infinity])); }, fresh() { bones.needsUpdate = true; }, pose(...a) { pose(...a); bones.needsUpdate = true; } };
}
function poser(p) {
  const v = (x, y, z) => new THREE.Vector3(x, y, z), J = p.joints.map(j => v(...j)), cells = new Float32Array(BONES * 12), Q = J.map(() => new THREE.Quaternion()), X = J.map(() => v()), turn = new THREE.Quaternion(), flip = a => v(-a.x, a.y, -a.z), d = v(), m = new THREE.Matrix4(), one = v(1, 1, 1), o = v();
  const joint = b => { const q = PARENT[b]; Q[b].copy(Q[q]); X[b].subVectors(J[b], J[q]).applyQuaternion(Q[q]).add(X[q]); }, point = (b, dir) => { d.subVectors(J[b + 1], J[b]).applyQuaternion(Q[b]).normalize(); Q[b].premultiply(turn.setFromUnitVectors(d, dir)); };
  const reach = (b, to, pole) => {                            // two bones from joint b to a place, the middle joint pushed towards pole
    const l1 = J[b].distanceTo(J[b + 1]), l2 = J[b + 1].distanceTo(J[b + 2]), way = to.clone().sub(X[b]), D = Math.min(way.length(), (l1 + l2) * .999), k = (l1 * l1 - l2 * l2 + D * D) / (2 * D); way.normalize();
    const out = pole.clone().addScaledVector(way, -pole.dot(way)).normalize(), mid = X[b].clone().addScaledVector(way, k).addScaledVector(out, Math.sqrt(Math.max(0, l1 * l1 - k * k))), end = X[b].clone().addScaledVector(way, D);
    point(b, mid.sub(X[b]).normalize()); joint(b + 1); point(b + 1, end.sub(X[b + 1]).normalize()); joint(b + 2);
  };
  const head = v(), write = () => {
    for (let b = 0; b < BONES; b++) {
      m.compose(o.set(0, 0, 0), Q[b], one); const e = m.elements, j = J[b], x = X[b];
      for (let r = 0; r < 3; r++) { const at = b * 12 + r * 4; cells[at] = e[r]; cells[at + 1] = e[4 + r]; cells[at + 2] = e[8 + r]; cells[at + 3] = x.getComponent(r) - (e[r] * j.x + e[4 + r] * j.y + e[8 + r] * j.z); }
    }
  };
  // for a body that is thrown about: its thirteen points (see tumble.js), a pose made from them, and a mix of the present pose with one kept from before
  const ENDS = [9, 17, 6, 14, 4, 7, 15, 8, 16, 10, 18, 11, 19], TOP = v(0, .1, .02), frame = (l, r, up) => { const x = l.clone().sub(r).normalize(), z = x.clone().cross(up).normalize(); return new THREE.Quaternion().setFromRotationMatrix(m.makeBasis(x, z.clone().cross(x), z)); }, mid = (a, b) => a.clone().add(b).multiplyScalar(.5);
  const spine = mid(J[6], J[14]).sub(mid(J[9], J[17])), low0 = frame(J[9], J[17], spine).invert(), high0 = frame(J[6], J[14], spine).invert(), sunk = mid(J[9], J[17]).sub(J[0]), done = () => { write(); head.copy(flip(X[4])); };
  const rig = { Q, X, points: () => ENDS.map(b => b === 4 ? X[4].clone().add(TOP.clone().applyQuaternion(Q[4])) : X[b].clone()),
    fit(P) {
      const [hl, hr, sl, sr, top] = P, up = mid(sl, sr).sub(mid(hl, hr)); Q[0].copy(frame(hl, hr, up)).multiply(low0); X[0].copy(mid(hl, hr)).sub(sunk.clone().applyQuaternion(Q[0])); const chest = frame(sl, sr, up).multiply(high0);
      joint(1); Q[1].slerp(chest, .5); joint(2); Q[2].copy(chest); joint(3); point(3, top.clone().sub(X[3]).normalize()); joint(4);
      for (const [c, a, b, e] of [[6, 2, 5, 7], [14, 3, 6, 8], [9, 0, 9, 11], [17, 1, 10, 12]]) { if (c === 6 || c === 14) joint(c - 1); joint(c); point(c, P[b].clone().sub(P[a]).normalize()); joint(c + 1); point(c + 1, P[e].clone().sub(P[b]).normalize()); joint(c + 2); if (c === 9 || c === 17) joint(c + 3); }
      done();
    },
    mix(old, at, to, k, hop = 0) {                             // old: how each joint was turned in the world; to: the world's turn into this body's frame; k: 0 all old, 1 all new
      for (let b = 0; b < BONES; b++) { const now = turn.copy(Q[b]); Q[b].copy(to).multiply(old[b]).slerp(now, k); } X[0].lerpVectors(at, d.copy(X[0]), k); X[0].y += hop;
      for (let b = 1; b < BONES; b++) { const q = PARENT[b]; X[b].subVectors(J[b], J[q]).applyQuaternion(Q[q]).add(X[q]); } done();
    } };
  return { cells, head, rig, J, Q, X, joint, point, reach, write, pose(hip, lean, hands, feet) {        // hands and feet: [left, right]
    X[0].copy(flip(hip)); const back = v(0, Math.cos(lean), Math.sin(lean)); Q[0].setFromUnitVectors(UP, v(0, Math.cos(lean * .4), Math.sin(lean * .4)));
    for (const b of [1, 2]) { joint(b); Q[b].setFromUnitVectors(UP, back); } joint(3); Q[3].setFromUnitVectors(UP, v(0, Math.cos(lean * .5), Math.sin(lean * .5))); joint(4); Q[4].identity();
    for (const [i, s] of [[0, 1], [1, -1]]) {                 // the left of someone facing +z is at +x
      const c = i ? 13 : 5; joint(c); joint(c + 1); reach(c + 1, flip(hands[i]), v(s * .75, -.8, -.25)); joint(c + 4); reach(c + 4, flip(feet[i]), v(s * .35, .6, 1)); Q[c + 6].setFromEuler(new THREE.Euler(.12, s * .12, 0)); joint(c + 7);
    }
    write(); head.copy(flip(X[4]));
  } };
}
