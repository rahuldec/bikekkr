// Haryana Police: ride too fast and a jeep comes after you, siren on. Get far away and they give up; stop, fall or let them stay close and you are arrested. No graphics here, so test.mjs can run it in Node.
export const FAST = 80 / 3.6, FINE = 20;                     // metres a second that brings them out; coins
const TOPS = [0, 26, 28, 30], KEEP = 170, WIDE = .95, LOSE = 70, turned = a => Math.atan2(Math.sin(a), Math.cos(a));

export class Police {
  // walls: Lines; dry: can a jeep stand here? The jeeps follow the way the player went, so they never need to find one
  constructor(walls, dry) { Object.assign(this, { walls, dry, units: [], trail: [], stars: 0, heat: 0, hold: 0, lost: 0, time: 0, rest: 6, held: false }); }
  get on() { return this.stars > 0 && !this.held; }
  fits(x, y, hx, hy) { return this.dry(x, y) && [1.2, 0, -1.2].every(o => !this.walls.nearest(x + hx * o, y + hy * o, WIDE)); }
  at(s) { const p = this.trail; let i = 1; while (i < p.length - 1 && p[i].s < s) i++; const a = p[i - 1], b = p[i], k = Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s || 1))); return [a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k]; }
  pose(s) { const [fx, fy] = this.at(s + 1.6), [rx, ry] = this.at(s - 1.6), l = Math.hypot(fx - rx, fy - ry) || 1; return { x: (fx + rx) / 2, y: (fy + ry) / 2, hx: (fx - rx) / l, hy: (fy - ry) / l }; }
  send(back) {                                                // one more jeep, that far behind on the way the player came
    const s = Math.max(this.trail[0].s + 2, this.trail.at(-1).s - back), p = this.pose(s); for (const side of [0, .8, -.8, 1.6, -1.6]) if (this.fits(p.x + p.hy * side, p.y - p.hx * side, p.hx, p.hy)) { this.units.push({ kind: 'police', s, lat: side, speed: 14, roll: 0, quiet: 99, look: 0, siren: true, stuck: 0, ...p, x: p.x + p.hy * side, y: p.y - p.hx * side }); return true; }
    return false;
  }
  end(rest) { this.stars = this.heat = this.hold = this.lost = this.time = 0; this.rest = rest; this.held = false; for (const u of this.units) { u.siren = false; u.done = true; } }
  // me: { x, y, speed, away: in the boat, down: lying on the road }. Returns 'chase', 'star', 'caught' or 'lost' when that has just happened
  update(dt, me) {
    const last = this.trail.at(-1), gone = last ? Math.hypot(me.x - last.x, me.y - last.y) : 0;
    if (gone > 25) { this.trail = []; this.units = []; if (this.stars) this.end(20); }                                 // the player went somewhere else at once
    if (!this.trail.length) this.trail.push({ x: me.x, y: me.y, s: 0 }); else if (gone > 1.2) { this.trail.push({ x: me.x, y: me.y, s: last.s + gone }); while (this.trail.at(-1).s - this.trail[0].s > KEEP) this.trail.shift(); }
    for (const u of [...this.units]) if (u.done && Math.hypot(u.x - me.x, u.y - me.y) > 90) this.units.splice(this.units.indexOf(u), 1);
    if (this.held) { this.units.forEach((u, i) => this.drive(u, dt, { ...me, speed: 0 }, i)); return null; }
    if (!this.stars) {
      this.rest -= dt; this.heat = Math.max(0, this.heat + (me.speed > FAST && !me.away ? dt : -dt));
      if (this.heat < 2.5 || this.rest > 0 || last.s - this.trail[0].s < 50) return null;
      this.units = []; if (!this.send(48)) return null; this.stars = 1; return 'chase';
    }
    this.time += dt; this.units.forEach((u, i) => this.drive(u, dt, me, i)); const far = u => Math.hypot(u.x - me.x, u.y - me.y), near = Math.min(...this.units.map(far)), follows = this.units.some(u => u.stuck < 1.5 && far(u) < LOSE);
    this.lost = me.away ? this.lost + dt * 2 : follows ? Math.max(0, this.lost - dt * 2) : this.lost + dt; if (this.lost > 5) { this.end(30); return 'lost'; }
    // close behind you they need a while to box you in; standing still, a second
    const afoot = Math.abs(me.speed) < 3 && this.units.some(u => u.stuck > .8 && far(u) < 28); if (this.units.length < 2 && this.units[0].stuck > 2.5) this.send(65);      // a jeep that cannot get through: the officer runs over, or another jeep comes round
    this.hold = (near < 12 || afoot) && !me.away ? this.hold + (me.down ? 0 : dt / (Math.abs(me.speed) < 3 ? 1.1 : Math.abs(me.speed) < 12 ? 6 : 13)) : Math.max(0, this.hold - dt * .25);
    if (this.hold >= 1) { this.hold = 1; this.held = true; return 'caught'; }
    if (this.stars < 3 && this.time > this.stars * 22) { this.stars++; if (this.units.length < 2) this.send(70); return 'star'; }
    return null;
  }
  drive(u, dt, me, i) {
    if (u.s < this.trail[0].s + 2) { u.speed = 0; u.stuck += dt; return; }                                                // left so far behind that its way is forgotten: it stays there
    const end = this.trail.at(-1).s + Math.hypot(me.x - this.trail.at(-1).x, me.y - this.trail.at(-1).y), gap = Math.min(end - u.s, Math.hypot(me.x - u.x, me.y - u.y) * 1.3) - 7.5 - i * 6.5, ahead = this.pose(u.s + 3 + u.speed * .5), bend = Math.abs(turned(Math.atan2(ahead.hx, ahead.hy) - Math.atan2(u.hx, u.hy)));
    let want = u.done ? 0 : Math.max(0, Math.min(TOPS[this.stars] ?? 26, Math.sqrt(me.speed ** 2 + 18 * Math.max(0, gap)), 28 / (1 + bend * 1.9))); if (gap < .3) want = 0;
    // how far it can go on, that far to the side of the way; it brakes in time for whatever ends it, and swings to the side that goes furthest
    const reach = 4 + u.speed * u.speed / 20, free = k => { for (let d = .6; d < reach; d += 2) { const p = this.pose(Math.min(end, u.s + d)); if (!this.fits(p.x + p.hy * k, p.y - p.hx * k, p.hx, p.hy)) return d; } return reach; };
    let side = u.lat, room = free(side); if (room < reach || side) for (const k of [0, .8, -.8, 1.6, -1.6]) { const r = free(k); if (r > room + .5 || !k && r >= room) { side = k; room = r; if (r >= reach) break; } }
    if (room < reach) want = Math.min(want, Math.sqrt(Math.max(0, 20 * (room - 1.2)))); const here = this.pose(u.s), blocked = room < 2.7 && gap > 1; u.lat += Math.sign(side - u.lat) * Math.min(Math.abs(side - u.lat), dt * 2.5);
    u.stuck = blocked ? u.stuck + dt : 0; u.speed += Math.sign(want - u.speed) * Math.min(Math.abs(want - u.speed), dt * (want < u.speed ? 13 : 7.5)); { const k = this.pose(u.s + .6 + u.speed * dt); if (u.speed && !this.fits(k.x + k.hy * u.lat, k.y - k.hx * u.lat, k.hx, k.hy) && this.fits(u.x, u.y, u.hx, u.hy)) u.speed = 0; } u.s += u.speed * dt; u.roll += u.speed * dt; Object.assign(u, here, { x: here.x + here.hy * u.lat, y: here.y - here.hx * u.lat });
  }
}
