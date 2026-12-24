// How the boat moves: no graphics here, so test.mjs can run it in Node. x is east, y is north, heading 0 faces north and grows clockwise; metres, seconds, newtons.
import { PIER } from './plots.js';

const MASS = 520, AHEAD = MASS * 1.1, ASIDE = MASS * 1.7, SPIN = 2500, STERN = 2.8, THRUST = 1000;      // with people aboard; the water a hull drags along makes it heavier, most of all sideways
const HULL = [[3.2, 0], [2, .7], [2, -.7], [0, .85], [0, -.85], [-2.2, .8], [-2.2, -.8], [-2.9, 0]];      // points round the hull that can touch something: ahead, to the right
export const wave = (x, y, t) => .022 * Math.sin(.9 * x + .35 * y + 1.7 * t) + .016 * Math.sin(-.5 * x + 1.1 * y + 2.1 * t) + .01 * Math.sin(1.7 * x - .8 * y + 2.9 * t);
const along = (o, t = 0) => [PIER.at[0] + PIER.out[0] * o - PIER.out[1] * t, PIER.at[1] + PIER.out[1] * o + PIER.out[0] * t];
export const DOCK = { x: along(10.6)[0], y: along(10.6)[1], heading: Math.atan2(PIER.out[1], -PIER.out[0]) }, BERTHS = [-9, 9].map(t => [...along(10.6, t), DOCK.heading]);

// once round the eastern tank, and what there is to see
export const TOUR = [[106, 216], [92, 190, 'Leaving the north ghat. The aarti platform is on your right.'], [84, 160, 'Sarveshwar Mahadev temple, on its own island, joined to the ghat by the arched bridge.'], [84, 100], [81, 40, 'On your right, the great bronze rath of Krishna and Arjuna, on the middle island.'], [76, -30], [60, -80], [30, -106, 'Rounding the middle island. The road between the two tanks is ahead.'], [-20, -125], [-34, -160], [0, -196, 'The south ghat, with the long arcade behind it.'], [90, -212], [200, -226], [330, -246, 'Geese rest all along the float line here.'], [425, -255], [455, -205, 'The far south-east corner. The whole sarovar opens up on your left.'], [476, -60], [496, 60], [494, 112], [462, 136, 'Back along the north ghat, past the flower and lamp sellers.'], [380, 149], [250, 171], [178, 191, 'The jetty is just ahead.'], [150, 209]];

export class Boat {
  // banks: [ax, ay, bx, by, room], where room is how close to that edge the hull may come; posts: other boats
  constructor(banks, posts = []) { this.banks = banks; this.posts = posts; this.t = 0; Object.assign(this, DOCK); this.still(); this.moored = true; this.leg = -1; }
  still() { Object.assign(this, { u: 0, v: 0, r: 0, power: 0, helm: 0, heave: 0, pitch: 0, roll: 0, heaveV: 0, pitchV: 0, rollV: 0 }); }
  moor() { Object.assign(this, DOCK); this.still(); this.moored = true; this.leg = -1; }
  get speed() { return Math.hypot(this.u, this.v); }
  get home() { return Math.hypot(this.x - DOCK.x, this.y - DOCK.y); }
  // a place on the boat (ahead, to the right, up from the water) on the map
  at(a, b, h = 0) { const s = Math.sin(this.heading), c = Math.cos(this.heading); b += h * this.roll; return [this.x + s * a + c * b, this.y + c * a - s * b, this.heave + h + a * this.pitch - b * this.roll]; }
  // the boatman's hand on the tiller during the tour; null when it is over
  guide() {
    const last = this.leg >= TOUR.length, [x, y] = last ? [DOCK.x, DOCK.y] : TOUR[this.leg], dx = x - this.x, dy = y - this.y, d = Math.hypot(dx, dy); if (d < (last ? 7 : 15)) { if (last) { this.leg = -1; return null; } this.leg++; return this.guide(); }
    const off = Math.atan2(dx, dy) - this.heading, turn = Math.atan2(Math.sin(off), Math.cos(off)); return { throttle: last ? Math.max(.12, Math.min(.4, d / 40)) : .85 - Math.min(.45, Math.abs(turn) * .5), steer: Math.max(-1, Math.min(1, turn * 1.7 - this.r * 1.3)), full: false };
  }
  step({ throttle, steer, full }, dt) {
    let knock = 0; const n = Math.max(1, Math.ceil(dt / .02)), h = dt / n; if (throttle || steer) this.moored = false;
    for (let i = 0; i < n; i++) knock = Math.max(knock, this.tick(throttle * (throttle < 0 ? .4 : full ? 1 : .6), steer, h)); return knock;
  }
  tick(throttle, steer, dt) {
    this.t += dt; this.power += (throttle - this.power) * Math.min(1, dt * 2.2); this.helm += (steer * .55 - this.helm) * Math.min(1, dt * 4);      // the motor takes a moment to spin up, the tiller to swing over
    const { u, v, r } = this, T = this.power * THRUST, blade = 18 * u * Math.abs(u) * this.helm, slip = 55 * Math.abs(u) * (v - STERN * r);
    // at the stern: the turned motor pushes it round, the skeg wants to follow the bow; on the hull: drag, far greater sideways
    const push = -T * Math.sin(this.helm) - blade - slip, X = T * Math.cos(this.helm) - 30 * u - 24 * u * Math.abs(u), Y = push - 90 * v - 420 * v * Math.abs(v), N = -STERN * push - 900 * r - 2600 * r * Math.abs(r);
    const du = X / AHEAD + v * r * ASIDE / AHEAD; if (!this.moored) { this.u += du * dt; this.v += (Y / ASIDE - u * r * AHEAD / ASIDE) * dt; this.r += N / SPIN * dt; }      // turning swings the way it was going out to the side
    const s = Math.sin(this.heading), c = Math.cos(this.heading); this.x += (s * this.u + c * this.v) * dt; this.y += (c * this.u - s * this.v) * dt; this.heading += this.r * dt;
    // it floats: springs towards the water under bow, stern and sides, and leans out of a bend
    const lift = (a, b) => { const [x, y] = this.at(a, b); return wave(x, y, this.t); }, bow = lift(2.6, 0), stern = lift(-2.6, 0), right = lift(0, .8), left = lift(0, -.8);
    this.heaveV += (((bow + stern + right + left) / 4 - this.heave) * 14 - this.heaveV * 2.6) * dt; this.heave += this.heaveV * dt;
    this.pitchV += (((bow - stern) / 5.2 + this.power * .03 + Math.max(0, u) * .006 + du * .02 - this.pitch) * 9 - this.pitchV * 2.2) * dt; this.pitch += this.pitchV * dt;
    this.rollV += (((left - right) / 1.6 * .9 - u * r * .075 - this.roll) * 8 - this.rollV * 1.1) * dt; this.roll = Math.max(-.35, Math.min(.35, this.roll + this.rollV * dt));
    return this.moored ? 0 : this.touch();
  }
  // the hull against banks and other boats: pushed out, and knocked round by where it was hit
  touch() {
    let knock = 0; const s = Math.sin(this.heading), c = Math.cos(this.heading);
    for (const [a, b] of HULL) {
      const x = this.x + s * a + c * b, y = this.y + c * a - s * b;
      const hit = (px, py, room) => {
        const d = Math.hypot(x - px, y - py); if (d >= room || !d) return; const nx = (x - px) / d, ny = (y - py) / d, nf = nx * s + ny * c, ng = nx * c - ny * s; this.x += nx * (room - d); this.y += ny * (room - d);
        const into = -((this.u - b * this.r) * nf + (this.v + a * this.r) * ng); if (into <= 0) return; const k = a * ng - b * nf, J = 1.25 * into / (1 / MASS + k * k / SPIN);
        this.u += J * nf / MASS; this.v += J * ng / MASS; this.r += J * k / SPIN; this.rollV += ng * into * .25; this.pitchV += nf * into * .1; knock = Math.max(knock, into);
      };
      for (const [ax, ay, bx, by, room] of this.banks) { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); hit(ax + dx * t, ay + dy * t, room); }
      for (const [px, py] of this.posts) hit(px, py, 1);
    }
    return knock;
  }
}
export const berthed = BERTHS.flatMap(([x, y, h]) => [-2, 0, 2].map(k => [x + Math.sin(h) * k, y + Math.cos(h) * k]));
