// The player on foot: a skeleton worked out afresh for every picture, so any movement can melt into any other, with a head that looks where you look.
import * as THREE from 'three';
import { BREATH, posed, SLOW } from './folk.js';
import { seated, stepping } from './motion.js';
import { runs } from './people.js';
import { contact, footprint } from './ground.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, BONES = 21, SIZE = BONES * 12, HEAD = [4], NECK = [3, 4], CHEST = [2, 3, 4, 5, 6, 7, 8, 13, 14, 15, 16];
// single poses: hip, lean of the back, hands and feet as [left, right]; x right, y up, z back
const POSES = {
  leap: [[0, .95, 0], .1, [[-.42, 1.2, -.12], [.42, 1.2, -.12]], [[-.12, .34, .02], [.13, .28, .16]]],
  stride: [[0, .95, 0], .2, [[-.34, 1.02, .22], [.3, 1.24, -.36]], [[-.1, .4, -.46], [.11, .34, .5]]],
  drop: [[0, .93, .02], .12, [[-.46, 1.12, -.06], [.46, 1.12, -.06]], [[-.13, .12, -.1], [.14, .16, .1]]],
  land: [[0, .62, .12], .62, [[-.38, .62, -.12], [.38, .62, -.12]], [[-.15, .09, -.06], [.16, .09, .05]]],
  reach: [[0, .91, 0], .1, [[-.26, .84, -.02], [.2, 1.0, -.5]], [[-.12, .09, -.06], [.13, .09, .06]]],
  pet: [[0, .56, .16], .75, [[-.18, .52, -.2], [.14, .5, -.6]], [[-.13, .09, -.16], [.14, .11, .2]]],
};
const FADE = { leap: .1, stride: .12, drop: .22, land: .08, reach: .2, pet: .3, swim: .45, bench: .4, ride: .3, pray: .35, go: .24 };

export function hero(folk, scene) {
  const who = posed(folk, 'hero', '#ffffff'), root = new THREE.Group(), { clips } = folk, person = folk.people.hero, all = person.bones.image.data, read = THREE.DataUtils.fromHalfFloat, J = person.joints, out = who.cells; root.add(who.mesh); root.rotation.order = 'YXZ'; scene.add(root); const blob = new THREE.Mesh(footprint(.95, .95), contact()); root.add(blob);      // the dark patch where the shoes meet the ground, or he seems to hover in the shade
  const one = {}; for (const [k, [hip, lean, hands, feet]] of Object.entries(POSES)) { who.pose(V(...hip), lean, hands.map(p => V(...p)), feet.map(p => V(...p))); one[k] = out.slice(); }
  const row = r => { const i = Math.floor(r), f = r - i, a = new Float32Array(SIZE); for (let c = 0; c < SIZE; c++) { const x = read(all[i * SIZE + c]); a[c] = f ? x + (read(all[(i + 1) * SIZE + c]) - x) * f : x; } return a; };
  const still = {}, held = k => still[k] ??= row(clips[k][0]), mix = (a, b, k) => { if (k <= 0) return a; if (k >= 1) return b; const c = new Float32Array(SIZE); for (let i = 0; i < SIZE; i++) c[i] = a[i] + (b[i] - a[i]) * k; return c; };
  // in the water, still upright here: lying is done by tipping the whole body. c: rounds of the arms; treading water when not moving
  const swims = (c, go) => {
    const a = i => 2 * Math.PI * (c + i / 2), both = f => [-1, 1].map((s, i) => V(...f(s, a(i)))), kick = (i, t) => Math.sin(2 * Math.PI * (t * c + i / 2));
    who.pose(V(0, .93, 0), .1, both((s, t) => [s * (.5 + .12 * Math.cos(2 * t)), 1.2 + .04 * Math.sin(t), -.3 + .12 * Math.sin(2 * t)]), [-1, 1].map((s, i) => V(s * .17, .24 + .1 * kick(i, 2), .1 + .2 * kick(i, 2)))); const tread = out.slice(); if (go <= 0) return tread;
    who.pose(V(0, .93, 0), .02, both((s, t) => [s * (.2 + .14 * Math.abs(Math.sin(t))), 1.24 + .74 * Math.cos(t), -Math.sin(t) * (Math.sin(t) > 0 ? .44 : .26)]), [-1, 1].map((s, i) => V(s * .1, .1, .03 + .13 * kick(i, 3)))); return mix(tread, out.slice(), go);
  };
  const R = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), twist = (bones, joint, x, y) => {      // turn some bones about where one joint is now
    const o = joint * 12, at = [0, 1, 2].map(r => out[o + r * 4] * J[joint][0] + out[o + r * 4 + 1] * J[joint][1] + out[o + r * 4 + 2] * J[joint][2] + out[o + r * 4 + 3]), m = R.makeRotationFromQuaternion(q.setFromEuler(e.set(x, y, 0))).elements;
    for (const b of bones) for (let c = 0; c < 4; c++) { const p = [0, 1, 2].map(r => out[b * 12 + r * 4 + c] - (c === 3 ? at[r] : 0)); for (let r = 0; r < 3; r++) out[b * 12 + r * 4 + c] = m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + (c === 3 ? at[r] : 0); }
  };
  const GRIP = { swim: .06, pray: 0, leap: .5, stride: .6, reach: .15, pet: .18, bench: .25, ride: .9 }; let shut = .3;
  let key = 'go', from = null, k = 1, span = .2, clock = 0, last = null, tip = 0, roll = 0, drag = 0, dragV = 0, shuffle = 0, turning = 0, was = [0, 0], yaw = 0, pitch = 0, sink = 0, flat = 0;
  return { root, cells: out, get key() { return key; },
    // p: the player (see foot.js); dt; look: map heading the eyes should turn to
    draw(p, dt, look) {
      clock += dt; const pace = p.pace = (p.pace ?? 0) + (runs(p.speed) - (p.pace ?? 0)) * (1 - Math.exp(-dt * 9)); if (!p.speed && !p.swim) p.cycle = person.still; const stand = () => row(clips.idle[0] + clock * BREATH % clips.idle[1]), step = () => row(clips.walk[0] + p.cycle % 1 * clips.walk[1]);
      const sits = () => { const [what, much] = seated('hero', .3, clock), [b, m] = clips[what]; return mix(row(clips.sit[0] + clock * SLOW % clips.sit[1]), much && row(b + clock * BREATH % m), much); };
      const now = p.swim ? 'swim' : p.air ? p.rise > 0 ? p.speed > 2.4 ? 'stride' : 'leap' : 'drop' : p.clip ?? p.sit?.clip ?? (p.land > 0 ? 'land' : 'go');
      if (now !== key) { from = last; k = 0; span = FADE[now] ?? .3; key = now; }
      const go = Math.min(1, p.speed / .8), part = stepping(p.speed), goal = now === 'swim' ? swims(p.cycle, go) : one[now] ? now === 'land' ? mix(p.speed > .55 ? mix(step(), row(clips.run[0] + p.cycle % 1 * clips.run[1]), pace) : stand(), one.land, p.thud * Math.min(1, p.land / .2)) : one[now] : now === 'go' ? p.speed > .03 ? mix(stand(), mix(step(), pace && row(clips.run[0] + p.cycle % 1 * clips.run[1]), pace), part) : mix(stand(), row(clips.walk[0] + (person.still + shuffle) % 1 * clips.walk[1]), turning * .4) : now === 'bench' && !p.clip ? sits() : held(now);
      k = Math.min(1, k + dt / span); last = from ? mix(from, goal, ease(k)) : goal; if (k === 1) from = null; out.set(last);
      const turn = Math.atan2(Math.sin(p.heading - was[0]), Math.cos(p.heading - was[0])) / Math.max(dt, .004), push = (p.speed - was[1]) / Math.max(dt, .004), soft = 1 - Math.exp(-dt * 8), free = now === 'go'; was = [p.heading, p.speed];
      const spin = free && p.speed < .3 ? Math.min(1, Math.abs(turn) / 2.5) : 0; turning += (spin - turning) * (1 - Math.exp(-dt * 7)); shuffle = turning < .02 ? 0 : shuffle + Math.min(Math.abs(turn), 6) * dt * .3;      // small steps to turn on the spot
      for (let left = Math.min(dt, .1); left > 0; left -= .016) { const h = Math.min(left, .016); dragV += (-drag * 90 - dragV * 9 - (free ? Math.max(-9, Math.min(9, push)) * 2.2 : 0)) * h; drag += dragV * h; }      // the arms lag when he sets off, swing on when he stops

      roll += ((free ? Math.max(-.2, Math.min(.2, turn * p.speed * .018)) : 0) - roll) * soft; tip += ((free ? Math.max(-.14, Math.min(.12, push * .02)) : 0) - tip) * soft;      // into the bend, forward to set off, back to stop
      const side = Math.atan2(Math.sin(look - p.heading), Math.cos(look - p.heading)), sees = Math.abs(side) < 1.9 && now !== 'pray' && now !== 'pet'; yaw += ((sees ? Math.max(-.95, Math.min(.95, side)) : 0) - yaw) * (1 - Math.exp(-dt * 5)); pitch = Math.sin(clock * .7) * .02 - flat * .55;
      twist(CHEST, 2, Math.sin(clock * 1.9) * (.012 + .012 * pace), -yaw * .14); twist(NECK, 3, 0, -yaw * .3); twist(HEAD, 4, pitch, -yaw * .5);
      if (free && Math.abs(drag) > .002) { twist([6, 7, 8], 6, drag, 0); twist([14, 15, 16], 14, drag, 0); twist([7, 8], 7, Math.min(0, drag * .6), 0); twist([15, 16], 15, Math.min(0, drag * .6), 0); }
      shut += ((GRIP[now] ?? .3 + .38 * pace) - shut) * (1 - Math.exp(-dt * 7)); who.grip(shut); who.fresh(); root.position.set(p.x, p.h ?? 0, -p.y); root.rotation.set(-tip, -p.heading, -roll); blob.visible = !p.swim && !p.air && !p.sit && !p.board && !p.boat;
      sink += ((p.swim ? 1 : 0) - sink) * (1 - Math.exp(-dt * 6)); flat += ((p.swim ? go : 0) - flat) * (1 - Math.exp(-dt * 3.5));
      if (sink > .01) { root.rotation.x -= flat * 1.36; root.rotateY(-Math.sin(p.cycle * 2 * Math.PI) * .3 * flat); const chest = V(0, 1.3, 0).applyQuaternion(root.quaternion); root.position.x -= chest.x * sink; root.position.z -= chest.z * sink; root.position.y += (.43 + .15 * flat + .02 * Math.sin(clock * 2) - chest.y) * sink; }      // held at the chest, just under the surface
    } };
}
