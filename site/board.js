// Getting in and out, step by step: walk round to the door, open it, sit down, shut it; or swing a leg over the bike. No graphics here, so test.mjs can run it in Node.
// Places are in the vehicle's own frame: metres to the right, metres forward, height.
export const SEAT = v => v.alto ? { stand: [1.3, .2], seat: [.35, -.12, .52], clip: 'bench', move: .75 } : v.car ? { stand: [1.5, .12], seat: [.36, -.2, .93], clip: 'bench', move: .75 } : { stand: [-.74, -.18], seat: [0, -.24, .8], clip: 'ride', move: .6 };
export const spot = (v, [r, f]) => { const s = Math.sin(v.heading), c = Math.cos(v.heading); return [v.x + c * r + s * f, v.y - s * r + c * f]; };
const near = a => Math.atan2(Math.sin(a), Math.cos(a)), ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

export class Boarding {
  // p: the player on foot; v: the vehicle; to: where to stand once out, or null when getting in
  constructor(p, v, to = null) {
    Object.assign(this, { p, v, to, t: 0, all: 0, stage: to ? v.car ? 'open' : 'move' : 'walk' }); const { seat, clip } = SEAT(v);
    if (to) { [p.x, p.y] = spot(v, seat); this.h0 = to.h ?? 0; p.h = this.h0 + seat[2]; p.heading = v.heading; p.clip = clip; p.speed = 0; if (v.car) v.open = 1; }
    if (this.stage === 'move') this.from = [p.x, p.y, p.h, p.heading];
  }
  next(stage) { const p = this.p; this.stage = stage; this.t = 0; this.from = [p.x, p.y, p.h, p.heading]; }
  // walker: a Foot; solid: the vehicles that are in the way; run: hurry. True when it is over
  step(dt, walker, solid, run) {
    const { p, v, to } = this, { stand, seat, clip, move } = SEAT(v); this.t += dt; this.all += dt;
    if (this.stage === 'walk') {
      const s = Math.sin(v.heading), c = Math.cos(v.heading), X = p.x - v.x, Y = p.y - v.y, side = Math.sign(stand[0]), over = (X * c - Y * s) * side, along = X * s + Y * c, end = (along < stand[1] ? -1 : 1) * (v.car ? 3 : 1.6), wide = Math.abs(stand[0]) * .7;
      const goal = spot(v, over > wide ? stand : Math.abs(along) < Math.abs(end) - .3 ? [Math.min(over, -Math.abs(stand[0])) * side, end] : [stand[0] * 1.15, end]);      // on the far side: round the nearer end
      const gx = goal[0] - p.x, gy = goal[1] - p.y, d = Math.hypot(gx, gy), [tx, ty] = spot(v, stand), left = Math.hypot(tx - p.x, ty - p.y);
      if (left < .22 || this.all > 5) { p.speed = 0; if (left > .6) [p.x, p.y] = [tx, ty]; this.next('open'); if (v.car) v.open = 1; return false; }
      const k = Math.min(1, .35 + d) / (d || 1); walker.step(p, [gx * k, gy * k], run && left > 1.6, solid, dt); return false;
    }
    if (this.stage === 'open') {
      if (!to) { p.clip = v.car ? 'reach' : null; const want = v.heading - (v.car ? 1.15 : 0); p.heading = this.from[3] + near(want - this.from[3]) * ease(this.t / .25); }
      if (this.t > (v.car ? .42 : .22)) this.next('move'); return false;
    }
    if (this.stage === 'move') {
      const k = ease(this.t / move), [x, y] = to ? [to.x, to.y] : spot(v, seat), h = to ? this.h0 : this.from[2] + seat[2], a = to ? to.heading : v.heading; p.clip = to && k > .25 ? null : clip;
      const low = v.car ? to ? ease(k * 2 - 1) : ease(k * 1.8) : k; p.x = this.from[0] + (x - this.from[0]) * k; p.y = this.from[1] + (y - this.from[1]) * k; p.h = this.from[2] + (h - this.from[2]) * low + (v.car ? 0 : .22 * Math.sin(Math.PI * k)); p.heading = this.from[3] + near(a - this.from[3]) * k;      // into a car the head goes down first
      if (this.t < move) return false; if (v.car) v.open = 0; if (to || !v.car) { p.clip = null; return true; } this.next('shut'); return false;
    }
    return this.t > .3;
  }
}
// the door swings by itself towards open or shut
export const swing = (v, dt) => { const to = v.open ?? 0, was = v.door ?? 0; v.door = was + Math.sign(to - was) * Math.min(Math.abs(to - was), dt * 3.2); return v.door !== was; };
