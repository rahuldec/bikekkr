// Traffic rules: no graphics here, so test.mjs can run it in Node. Keep left, follow, take turns at junctions, stop for the player.
import { Lines } from './bike.js';

// length, width, wheelbase, narrowest road, share of traffic, eagerness, pull-away
export const KINDS = {                                       // L, W, T: length, width, and height with whoever is on it
  bike: { L: 2, W: .75, T: 1.65, base: 1.25, road: 4.5, share: 38, pace: 1.1, a: 2.4 }, scooter: { L: 1.9, W: .75, T: 1.65, base: 1.15, road: 4.5, share: 20, pace: 1, a: 2.2 },
  rick: { L: 2.9, W: 1.15, T: 1.9, base: 1.9, road: 4.5, share: 15, pace: .62, a: 1.2 }, car: { L: 3.45, W: 1.5, T: 1.6, base: 2.36, road: 4.5, share: 15, pace: 1, a: 2 },
  jeep: { L: 4.2, W: 1.75, T: 1.9, base: 2.6, road: 5.5, share: 7, pace: 1, a: 1.8 }, bus: { L: 9.6, W: 2.4, T: 3.1, base: 5.2, road: 7, share: 3, pace: .8, a: 1 }, tractor: { L: 7.4, W: 1.8, T: 2.5, base: 1.8, road: 5.5, share: 3, pace: .5, a: .9 },
  police: { L: 4.4, W: 1.74, T: 2, base: 2.74, road: 99, share: 0, pace: 1, a: 7 },      // never in the traffic: police.js drives it
};
// where the lamps are on each: [out from the middle, height, how far forward, half its width, half its height], front then back
export const LAMPS = { bike: [[0, .9, .765, .075, .045], [0, .79, -.915, .065, .032]], scooter: [[0, 1.02, .6, .08, .06], [0, .72, -.945, .055, .024]], rick: [[0, .9, 1.225, .07, .07], [.4, .62, -1.262, .05, .035]], jeep: [[.5, .87, 2.015, .12, .06], [.575, .9, -1.955, .06, .1]], bus: [[.8, .85, 4.665, .17, .08], [.945, 1, -4.625, .08, .16]], tractor: [[.19, 1.06, 1.6, .055, .055], [.6, .9, -.98, .04, .04]], police: [[.595, .81, 2.0, .05, .045], [.62, 1.0, -2.05, .05, .08]], car: [[.51, .68, 1.545, .045, .045], [.525, .85, -1.56, .075, .032]] };
const PACE = w => w < 5 ? 6.5 : w < 7 ? 8.5 : w < 8 ? 11 : 13.5, LANE = w => w / 4;

// how high above the road the camera at x, y has to be to look over the vehicles between it and the player, whose chest is at me; 0 when nothing is in the way
export const over = (list, me, x, y, chest = 1) => {
  let high = 0; for (const v of list) {
    const K = KINDS[v.kind]; if (!K || Math.abs(v.x - me.x) > 11 || Math.abs(v.y - me.y) > 11) continue;
    for (let t = .25; t <= 1.11; t += .05) { const rx = me.x + (x - me.x) * t - v.x, ry = me.y + (y - me.y) * t - v.y; if (Math.abs(rx * v.hx + ry * v.hy) < K.L / 2 + .3 && Math.abs(rx * v.hy - ry * v.hx) < K.W / 2 + .3) { high = Math.max(high, K.T + .4, chest + (K.T + .25 - chest) / Math.min(1, t)); break; } }      // the nearest part of it needs the steepest look
  }
  return Math.min(high, 7);
};

export class Traffic {
  constructor(roads, count, rnd = Math.random) {
    this.rnd = rnd; this.count = count; this.list = []; this.honks = []; this.X = []; this.Y = []; this.next = []; this.lines = new Lines(40); this.locks = new Map();
    const ids = new Map(), id = (x, y) => { const k = x + ',' + y; if (!ids.has(k)) { ids.set(k, this.X.length); this.X.push(x / 10); this.Y.push(y / 10); this.next.push([]); } return ids.get(k); };
    for (const [w10, ...p] of roads) if (w10 >= 45) for (let i = 0; i + 3 < p.length; i += 2) {
      const a = id(p[i], p[i + 1]), b = id(p[i + 2], p[i + 3]); if (a === b || this.next[a].some(e => e.to === b)) continue;
      this.next[a].push({ to: b, w: w10 / 10 }); this.next[b].push({ to: a, w: w10 / 10 }); this.lines.add(this.X[a], this.Y[a], this.X[b], this.Y[b], { a, b, w: w10 / 10 });
    }
  }
  dir(a, b) { const x = this.X[b] - this.X[a], y = this.Y[b] - this.Y[a], l = Math.hypot(x, y); return [x / l, y / l, l]; }
  push(v, x, y, node, w) { const q = v.path.at(-1); v.path.push({ x, y, s: q ? q.s + Math.hypot(x - q.x, y - q.y) : 0, node, w }); }
  extend(v) {                                                 // choose the next road and add its lane points
    const [dx, dy] = this.dir(v.from, v.to), ways = this.next[v.to].filter(e => e.to !== v.from && e.w >= KINDS[v.kind].road);
    let way = null, sum = 0;
    for (const e of ways) { const [ex, ey] = this.dir(v.to, e.to), share = (1.15 + dx * ex + dy * ey) ** 2 * e.w; sum += share; if (this.rnd() * sum < share) way = e; }
    way ??= { to: v.from, w: v.w };                           // dead end: turn round
    const [ex, ey] = this.dir(v.to, way.to), x = this.X[v.to], y = this.Y[v.to], cos = dx * ex + dy * ey, l1 = LANE(v.w), l2 = LANE(way.w);
    if (cos < -.4) { this.push(v, x - dy * l1, y + dx * l1, v.to, v.w); this.push(v, x - ey * l2, y + ex * l2, -1, way.w); }
    else { const l = (l1 + l2) / 2, k = Math.min(1.4, 1 / (1 + cos) * 1) * l; this.push(v, x - (dy + ey) * k, y + (dx + ex) * k, v.to, way.w); }
    v.from = v.to; v.to = way.to; v.w = way.w;
  }
  at(v, s) {
    const p = v.path; let i = 1; while (i < p.length - 1 && p[i].s < s) i++;
    const a = p[i - 1], b = p[i], t = (s - a.s) / (b.s - a.s || 1); return [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, b.w];
  }
  // where a stretch of the vehicle sits: s is its middle, base the distance between its wheels
  pose(v, off, base) {
    const [fx, fy, w] = this.at(v, v.s + off + base / 2), [rx, ry] = this.at(v, v.s + off - base / 2), l = Math.hypot(fx - rx, fy - ry) || 1, hx = (fx - rx) / l, hy = (fy - ry) / l;
    return { x: (fx + rx) / 2 + hy * v.lat, y: (fy + ry) / 2 - hx * v.lat, hx, hy, w };
  }
  spawn(me, lo, hi) {
    for (let n = 0; n < 30; n++) {
      const a = this.rnd() * 6.283, r = lo + (hi - lo) * Math.sqrt(this.rnd()), hit = this.lines.nearest(me.x + Math.sin(a) * r, me.y + Math.cos(a) * r, 45); if (!hit) continue;
      const { a: p, b: q, w } = hit.line[4], d = Math.hypot(hit.x - me.x, hit.y - me.y); if (d < lo || w < 5 && this.rnd() < .8 || this.list.some(o => Math.hypot(o.x - hit.x, o.y - hit.y) < 11)) continue;
      const fit = Object.entries(KINDS).filter(([, k]) => k.road <= w); let left = this.rnd() * fit.reduce((s, [, k]) => s + k.share, 0); const kind = (fit.find(([, k]) => (left -= k.share) <= 0) ?? fit[0])[0];
      const [from, to] = this.rnd() < .5 ? [p, q] : [q, p], [dx, dy, len] = this.dir(from, to), l = LANE(w), v = { kind, from, to, w, path: [], lat: 0, goal: 0, speed: 0, wait: 0, ghost: 0, stun: 0, quiet: 1 + this.rnd() * 3, roll: 0, lean: 0, pace: KINDS[kind].pace * (.85 + this.rnd() * .3), look: this.rnd(), shirt: this.rnd(), pass: null };
      this.push(v, this.X[from] - dy * l, this.Y[from] + dx * l, -1, w); v.s = Math.hypot(hit.x - this.X[from], hit.y - this.Y[from]);
      while (v.path.length < 2 || v.path.at(-1).s < v.s + 45) this.extend(v);
      v.speed = PACE(w) * v.pace * .6; Object.assign(v, this.pose(v, 0, KINDS[kind].base)); this.list.push(v); return true;
    }
    return false;
  }
  drop(v) { this.list.splice(this.list.indexOf(v), 1); for (const [k, l] of this.locks) { l.delete(v); if (!l.size) this.locks.delete(k); } }
  fill(me) { this.list.length = 0; this.locks.clear(); for (let i = 0; i < this.count; i++) this.spawn(me, 14, 240); }
  update(dt, me, walking = []) {
    this.honks.length = 0;
    for (const v of [...this.list]) if (Math.hypot(v.x - me.x, v.y - me.y) > 285) this.drop(v);
    if (this.list.length < this.count) this.spawn(me, 190, 270);
    const mine = { x: me.x, y: me.y, hx: Math.sin(me.heading), hy: Math.cos(me.heading), speed: me.speed, L: me.car ? 3.45 : 2, W: me.car ? 1.5 : .8, me: true, solid: true }, all = [...this.list, mine, ...walking];
    for (const v of this.list) {
      const K = KINDS[v.kind], reach = 7 + v.speed * 2.4; let gap = 1e9, block = null, lead = 0;
      v.ghost -= dt; v.stun -= dt; v.quiet -= dt;
      for (const o of all) {
        if (o === v) continue;
        const rx = o.x - v.x, ry = o.y - v.y; if (Math.abs(rx) > 45 || Math.abs(ry) > 45) continue;
        const k = KINDS[o.kind] ?? o, f = rx * v.hx + ry * v.hy, side = rx * v.hy - ry * v.hx, along = o.hx * v.hx + o.hy * v.hy, turned = Math.sqrt(Math.max(0, 1 - along * along));
        const long = Math.abs(along) * k.L / 2 + turned * k.W / 2, wide = Math.abs(along) * k.W / 2 + turned * k.L / 2, g = f - K.L / 2 - long;
        if (f <= 0 || g > reach || Math.abs(side) > K.W / 2 + wide + (along < -.5 && !o.solid ? -.05 : .28)) continue;
        if (!o.solid && (v.ghost > 0 || along < -.5 && g < -.5)) continue;
        if (g < gap) { gap = g; block = o; lead = Math.max(0, o.speed * along); }
      }
      // junctions: whoever claims it first goes, unless both are passing straight along the same road
      for (const p of v.path) {
        const d = p.s - v.s; if (p.node < 0 || this.next[p.node].length < 3) continue;
        const lock = this.locks.get(p.node); if (d < -K.L / 2 - 3) { if (lock?.delete(v) && !lock.size) this.locks.delete(p.node); continue; }
        if (d > v.speed * v.speed / 4 + 7 + K.L / 2) break;
        if (lock?.has(v)) continue;
        const [ax, ay] = this.at(v, p.s - 4), [bx, by] = this.at(v, p.s + 4), l = Math.hypot(p.x - ax, p.y - ay) || 1, m = Math.hypot(bx - p.x, by - p.y) || 1, way = [(p.x - ax) / l, (p.y - ay) / l], straight = (way[0] * (bx - p.x) + way[1] * (by - p.y)) / m > .85;
        if (!lock || v.ghost > 0 || [...lock.values()].every(o => way[0] * o.way[0] + way[1] * o.way[1] > .9 || straight && o.straight && way[0] * o.way[0] + way[1] * o.way[1] < -.9)) { if (lock) lock.set(v, { way, straight }); else this.locks.set(p.node, new Map([[v, { way, straight }]])); continue; }
        const g = d - K.L / 2 - 4.5; if (g > -2 && g < gap) { gap = g; block = null; lead = 0; } break;
      }
      const ahead = this.pose(v, 3 + v.speed * 1.3, 2.4), bend = Math.acos(Math.max(-1, Math.min(1, ahead.hx * v.hx + ahead.hy * v.hy)));
      let want = Math.max(2, PACE(v.w0 ?? v.w) * v.pace * (1 - .78 * Math.min(1, bend / 1.3)));
      // go round something slow when the other side is clear
      if (block && gap < 9 && lead < want * .5) v.held = (v.held ?? 0) + dt; else v.held = Math.max(0, (v.held ?? 0) - dt);
      if (!v.pass && block && v.held > (block.me ? 1.6 : 2.2) && v.kind !== 'bus' && v.kind !== 'tractor' && bend < .3) {
        const k = KINDS[block.kind] ?? block, side = (block.x - v.x) * v.hy - (block.y - v.y) * v.hx, goal = v.lat + side + (K.W + k.W) / 2 + .5, room = LANE(v.w0 ?? v.w) + (v.w0 ?? v.w) / 2 - K.W / 2 + .1;
        const clear = goal <= room && all.every(o => { if (o === v || o === block) return true; const rx = o.x - v.x, ry = o.y - v.y, f = rx * v.hx + ry * v.hy, s = rx * v.hy - ry * v.hx; return f < -5 || f > 34 || Math.abs(s - (goal - v.lat)) > (K.W + (KINDS[o.kind] ?? o).W) / 2 + .3; });
        if (clear) { v.pass = block; v.goal = goal; v.passing = 0; }
      }
      if (v.pass) {
        const o = v.pass, f = (o.me ? me.x : o.x) * v.hx + (o.me ? me.y : o.y) * v.hy - v.x * v.hx - v.y * v.hy; v.passing += dt;
        if (f < -(K.L / 2 + 2.2) || f > 25 || v.passing > 9) { v.pass = null; v.goal = 0; }
        else if ((block === o || block?.me && o.me) && gap > .25) { gap = 1e9; want = Math.min(want, 2.6); block = null; }
      }
      const step = Math.max(.15, Math.min(1.5, v.speed * .45)) * dt; v.lat += Math.max(-step, Math.min(step, v.goal - v.lat));
      const space = Math.max(.05, gap), close = 1.1 + v.speed * .9 + Math.max(0, v.speed * (v.speed - lead) / (2 * Math.sqrt(K.a * 3)));
      let acc = K.a * (1 - (v.speed / want) ** 4 - (gap < 1e8 ? (close / space) ** 2 : 0)); if (v.stun > 0) acc = -7;
      v.speed = Math.max(0, v.speed + Math.max(-8, acc) * dt); if (gap < .3) v.speed = 0;
      if (block?.solid && gap < 6) block.nag = (block.nag ?? 0) + dt; v.queue = !!(block?.solid || block?.queue); v.wait = v.speed < .3 && !v.queue ? v.wait + dt : 0;   // a queue behind the player is not a jam
       if (v.wait > 6) { v.ghost = 2.5; v.wait = 0; }   // untangle a jam
      if (v.quiet < 0 && (block?.solid && gap < 7 && v.speed < 3 || v.wait > 2.5 && this.rnd() < dt * .3 || this.rnd() < dt * .012)) { this.honks.push(v); v.quiet = 2 + this.rnd() * 3.5; }
      v.s += v.speed * dt; v.roll += v.speed * dt;
      while (v.path.at(-1).s < v.s + 45) this.extend(v);
      while (v.path.length > 3 && v.path[1].s < v.s - 14) { const p = v.path.shift(); if (p.node >= 0) { const l = this.locks.get(p.node); if (l?.delete(v) && !l.size) this.locks.delete(p.node); } }
      const p = this.pose(v, 0, K.base), swing = Math.asin(Math.max(-1, Math.min(1, v.hx * p.hy - v.hy * p.hx))) / Math.max(dt, .001);
      v.lean += (Math.atan(v.speed * swing / 9.8) - v.lean) * Math.min(1, dt * 5); v.w0 = p.w; v.x = p.x; v.y = p.y; v.hx = p.hx; v.hy = p.hy;
    }
  }
  bump(b, list = this.list) {                                 // keep the player out of vehicles; returns how hard they hit
    let knock = 0; const more = b.car ? .35 : 0;
    for (const v of list) {
      const K = KINDS[v.kind], rx = b.x - v.x, ry = b.y - v.y; if (Math.abs(rx) > 7 || Math.abs(ry) > 7) continue;
      const f = rx * v.hx + ry * v.hy, s = rx * v.hy - ry * v.hx, pf = K.L / 2 + .45 + more - Math.abs(f), ps = K.W / 2 + .4 + more - Math.abs(s); if (pf <= 0 || ps <= 0) continue;
      const [nx, ny, depth] = pf < ps ? [v.hx * Math.sign(f || 1), v.hy * Math.sign(f || 1), pf] : [v.hy * Math.sign(s || 1), -v.hx * Math.sign(s || 1), ps];
      const mine = -(Math.sin(b.heading) * nx + Math.cos(b.heading) * ny) * b.speed, theirs = (v.hx * nx + v.hy * ny) * v.speed;
      b.x += nx * depth; b.y += ny * depth; if (mine > 0) b.speed = Math.max(0, b.speed - mine * .9);
      if (mine + theirs > knock) { b.nx = nx; b.ny = ny; } if (mine + theirs > .8) { knock = Math.max(knock, mine + theirs); v.stun = 1.6; if (v.quiet < 1.5) { this.honks.push(v); v.quiet = 3; } }
    }
    return knock;
  }
}
