// What the eye sees of a fall: the thrown body, then the rider getting up, walking back, lifting the bike and climbing on.
import * as THREE from 'three';
import { Tumble } from './tumble.js';
import { RISE, MOUNT, off as clear } from './bike.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), HALF = new THREE.Quaternion().setFromAxisAngle(UP, Math.PI), ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const pair = (x, y, z, z2 = z, y2 = y) => [[-x, y, z], [x, y2, z2]];
// ways up, as hip, lean of the back, hands, feet: from the belly over hands and knees, from the back by sitting up
const STAND = { t: 1.25, hip: [0, .92, -.3], lean: .06, hands: pair(.25, .84, -.33), feet: pair(.11, .09, -.3) };
const BELLY = [{ t: 0, hip: [0, .3, .1], lean: 1.4, hands: pair(.24, .07, -.45), feet: pair(.12, .1, .62) }, { t: .5, hip: [0, .47, .05], lean: 1.25, hands: pair(.2, .07, -.42), feet: pair(.12, .1, .47) }, { t: .85, hip: [0, .55, -.04], lean: .65, hands: pair(.13, .45, -.33), feet: pair(.12, .1, .4, -.3) }, STAND];
const BACK = [{ t: 0, hip: [0, .15, 0], lean: -.6, hands: pair(.3, .07, .32), feet: pair(.13, .08, -.68) }, { t: .5, hip: [0, .15, 0], lean: .15, hands: pair(.28, .07, .2), feet: pair(.13, .08, -.5) }, { t: .85, hip: [0, .4, -.14], lean: .85, hands: pair(.2, .36, -.55), feet: pair(.13, .08, -.34) }, STAND];
const between = (list, t) => { let i = 0; while (i < list.length - 2 && list[i + 1].t < t) i++; const a = list[i], b = list[i + 1], k = ease((t - a.t) / (b.t - a.t)), m = (p, q) => V(...p.map((v, n) => v + (q[n] - v) * k)); return [m(a.hip, b.hip), a.lean + (b.lean - a.lean) * k, a.hands.map((h, n) => m(h, b.hands[n])), a.feet.map((h, n) => m(h, b.feet[n]))]; };

export function fallen(who, rider, root, bars, body) {
  const M = new THREE.Matrix4(), G = new THREE.Matrix4(), Gq = new THREE.Quaternion(), T = new THREE.Vector3(), one = V(1, 1, 1), turn = new THREE.Quaternion(), was = { Q: Array.from({ length: 21 }, () => new THREE.Quaternion()), at: V() }; let now = null;
  const model = () => { rider.updateWorldMatrix(true, false); G.copy(rider.matrixWorld).multiply(M.makeRotationY(Math.PI)); G.decompose(T, Gq, V()); };      // from the body's own frame to the world
  const snap = () => { model(); was.Q.forEach((q, i) => q.copy(Gq).multiply(who.rig.Q[i])); was.at.copy(who.rig.X[0]).applyMatrix4(G); }, save = () => { snap(); now.since = 0; };
  const blend = (k, hop = 0) => { if (k >= 1 && !hop) return; model(); who.rig.mix(was.Q, was.at.clone().applyMatrix4(G.clone().invert()), Gq.clone().invert(), k, hop); };
  const stand = (x, h, z, face) => { root.updateWorldMatrix(true, false); M.compose(T.set(x, h, z), turn.setFromAxisAngle(UP, -face), one).premultiply(root.matrixWorld.clone().invert()); M.decompose(rider.position, rider.quaternion, V()); };      // face: a map heading
  const local = v => v.clone().applyMatrix4(rider.matrixWorld.clone().invert());
  return {
    get now() { return now; }, forget() { if (now) { now = null; } },
    // the body as it sat, thrown at v = [east, north] metres a second
    start(b, v) {
      model(); const c = Math.cos(b.heading), s = Math.sin(b.heading), points = who.rig.points().map(p => p.applyMatrix4(G).toArray()); now = { stage: 'fly', since: 0, tumble: new Tumble(points, [v[0], -v[1]], [c * b.side * .9, s * b.side * .9]), thud: 0 }; save(); [now.x, , now.z] = now.tumble.at;
    },
    // after the bike is posed for this frame. world: { dt, floor(east, north), walls, cars, hurry }
    update(b, { dt, floor, walls, cars, hurry }) {
      if (!now) return; now.thud = 0; dt *= hurry && now.stage !== 'fly' ? 1.35 : 1; now.since += dt; const face = b.heading + b.spin, fx = Math.sin(face), fy = Math.cos(face), side = b.side;
      if (now.stage === 'fly') {
        const t = now.tumble; t.step(dt, floor, walls, now.since > .35 ? [...cars, { x: b.x + fy * side * .35, y: b.y - fx * side * .35, hx: fx, hy: fy, L: 1.9, W: .9, top: .5 }] : cars); now.thud = t.thud; const at = t.at; [now.x, , now.z] = at; stand(at[0], at[1], at[2], 0); model(); const inv = G.clone().invert(); who.rig.fit(t.p.map(p => V(...p).applyMatrix4(inv))); blend(ease(now.since / .16));
        if (t.rest) {
          const [l, r, a, c] = t.p, up = [a[0] + c[0] - l[0] - r[0], a[2] + c[2] - l[2] - r[2]], rx = [r[0] - l[0], r[2] - l[2]], belly = up[1] * rx[0] - up[0] * rx[1] < 0;      // which way the chest points: up or down
          save(); const q = clear(walls, now.x, -now.z, .4); if (q) [now.x, now.z] = [q[0], -q[1]]; now.stage = 'up'; now.ways = belly ? BELLY : BACK; now.face = Math.atan2(up[0], -up[1]) + (belly ? 0 : Math.PI);
        }
      } else if (now.stage === 'up') {
        stand(now.x, floor(now.x, -now.z), now.z, now.face); who.pose(...between(now.ways, now.since)); blend(ease(now.since / .5));
        if (now.since > STAND.t) { now.x += Math.sin(now.face) * .3; now.z -= Math.cos(now.face) * .3; now.stage = 'walk'; now.round = 0; now.since = 0; now.speed = 0; }
      } else if (now.stage === 'walk') {
        const X = now.x - b.x, Y = -now.z - b.y, along = X * fx + Y * fy, over = (X * fy - Y * fx) * side, end = along < 0 ? -1.5 : 1.5, behind = over < .5 && Math.abs(along) < 1.3;      // a lying bike is in the way: round its nearer end
        const [ta, to] = behind ? [end * 1.05, Math.min(over, 0)] : over < .5 ? [end, .8] : [0, 1.16], gx = b.x + fx * ta + fy * side * to - now.x, gy = b.y + fy * ta - fx * side * to + now.z, d = Math.hypot(gx, gy);
        now.speed += ((d > .2 ? 2.7 : 0) - now.speed) * Math.min(1, dt * 7); const go = Math.min(d, now.speed * dt); if (d > .01) { now.x += gx / d * go; now.z -= gy / d * go; const w = Math.atan2(gx, gy) - now.face; now.face += Math.atan2(Math.sin(w), Math.cos(w)) * (1 - Math.exp(-dt * 9)); }
        for (let i = 0; i < 2; i++) { const q = clear(walls, now.x, -now.z, .25); if (!q) break; const nx = q[0] - now.x, ny = q[1] + now.z, l = Math.hypot(nx, ny) || 1; [now.x, now.z] = [q[0], -q[1]]; if (!i && d > .3) { now.way ??= Math.sign(gy * nx - gx * ny) || 1; now.x -= ny / l * now.way * go; now.z -= nx / l * now.way * go; } }      // round what is in the way, keeping to one side
        now.round += go / .72 * Math.PI; const A = .36 * Math.min(1, now.speed / 2), step = [0, 1].map(i => now.round + i * Math.PI), foot = step.map((a, i) => V(i ? .1 : -.1, .09 + .15 * Math.max(0, Math.sin(a)) * Math.min(1, now.speed), A * Math.cos(a)));
        stand(now.x, floor(now.x, -now.z), now.z, now.face); who.pose(V(0, .9 - .025 * Math.abs(Math.cos(now.round)), 0), .06 + now.speed * .04, step.map((a, i) => V(i ? .25 : -.25, .9, -.05 - A * .75 * Math.cos(a))), foot);
        if (!behind && over >= .5 && d < .25 || now.since > 4) { save(); now.stage = 'lift'; }
      } else if (b.fall > MOUNT) {                            // hands on the near grip and the seat, legs do the lifting
        const lie = Math.abs(b.lean) / 1.32, off = .42 + .74 * Math.sin(Math.abs(b.lean)), x = b.x + fy * side * off, y = b.y - fx * side * off; now.x = x; now.z = -y; stand(x, floor(x, y), -y, face - side * Math.PI / 2); rider.updateWorldMatrix(true, false);
        bars.updateWorldMatrix(true, false); body.updateWorldMatrix(true, false); const grip = local(V(side * .3, .18, .1).applyMatrix4(bars.matrixWorld)), seat = local(V(side * .1, .8, .5).applyMatrix4(body.matrixWorld)), up = 1 - lie * .42;
        who.pose(V(0, .92 * up, .05 + lie * .12), .12 + lie * .95, side > 0 ? [seat, grip] : [grip, seat], [V(-.17, .09, .05), V(.17, .09, .05)]); blend(ease(now.since / .3)); if (b.fall < MOUNT + .12) snap();
      } else {                                                 // back in the saddle: game.js has already posed the ride
        now.stage = 'on'; blend(ease(1 - b.fall / MOUNT), .16 * Math.sin(Math.PI * (1 - b.fall / MOUNT)));
      }
    },
    // the world's say in how long he stays down: the bike is lifted only once he stands beside it
    get ready() { return !now || now.stage === 'lift' || now.stage === 'on'; },
  };
}
