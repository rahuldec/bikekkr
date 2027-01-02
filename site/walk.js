// People, cows and dogs: no graphics here, so test.mjs can run it in Node. They keep off walls, look before crossing and get out of the way.
const PEOPLE = 150, COWS = 200;

export const COW = 1.25;                                      // metres a cow covers in one cycle of four steps
export class Crowd {
  constructor(life, walls, traffic, count, reach = 1, rnd = Math.random) {
    Object.assign(this, { walls, traffic, count, reach, rnd, list: [], walkers: [], onRoad: [], cries: [], cells: new Map(), strays: new Set(), clock: 0, scan: 0 });      // cries: who called out and why; the sound takes them away
    for (const kind of ['man', 'woman', 'cow', 'dog']) for (const [x, y, a] of life[kind] ?? []) {
      const t = a * Math.PI / 180, o = this.make(kind, x / 10, y / 10, -Math.sin(t), Math.cos(t)); o.home = [o.x, o.y, o.hx, o.hy]; o.timer = rnd() * 12;
      this.keep(o);
    }
  }
  // where a cow likes to lie: near the edge of the road by her home, along it, so that one lane stays open; never at a junction
  bed(a) {
    const t = this.traffic, n = t.lines.nearest(a.home[0], a.home[1], 12); a.bed = a.home; if (!n || n.line[4].w < 5) return;
    const { a: p, b: q, w } = n.line[4], [dx, dy] = t.dir(p, q), side = Math.sign((a.home[0] - n.x) * -dy + (a.home[1] - n.y) * dx) || 1, o = side * (w / 2 - .95), way = a.look < .5 ? 1 : -1, slant = (a.look * 7 % 1 - .5) * .7;
    for (const k of [-12, 12, -18, 18, -5, 5]) {
      const x = n.x + dx * k - dy * o, y = n.y + dy * k + dx * o, r = t.lines.nearest(x, y, 7); if (!r || r.d > r.line[4].w / 2 - .8 || this.walls.nearest(x, y, 1.3)) continue;
      if (t.next.some((e, i) => e.length > 2 && Math.hypot(t.X[i] - x, t.Y[i] - y) < 11) || [...this.cells.values()].some(l => l.some(c => c.bed && c !== a && Math.hypot(c.bed[0] - x, c.bed[1] - y) < 3.2))) continue;
      const hx = way * dx, hy = way * dy; a.bed = [x, y, hx * Math.cos(slant) - hy * Math.sin(slant), hx * Math.sin(slant) + hy * Math.cos(slant)]; return;
    }
  }
  lie(a, time) { [a.x, a.y, a.hx, a.hy] = a.bed; a.fx = a.hx; a.fy = a.hy; a.goal = null; a.sit = a.timer = time; a.down = 1; a.speed = 0; a.road = this.lane(a.x, a.y); }
  keep(o) { if (o.kind === 'cow') { this.bed(o); if (this.rnd() < .75) this.lie(o, 20 + this.rnd() * 90); } const k = Math.floor(o.x / 100) + ',' + Math.floor(o.y / 100); (this.cells.get(k) ?? this.cells.set(k, []).get(k)).push(o); }
  settle({ kind, x, y, heading, ...more }) { const o = this.make(kind, x, y, Math.sin(heading), Math.cos(heading)); Object.assign(o, more, { home: [x, y, o.hx, o.hy] }); this.keep(o); this.scan = 0; return o; }
  leave(a) { for (const list of [this.walkers, this.list, ...this.cells.values()]) { const i = list.indexOf(a); if (i >= 0) list.splice(i, 1); } }      // got on, or went home
  make(kind, x, y, hx, hy) {
    const cow = kind === 'cow', dog = kind === 'dog', r = this.rnd;
    return { kind, sit: 0, chase: 0, rest: r() * 12, yap: 0, down: 0, x, y, hx, hy, fx: hx, fy: hy, solid: true, L: cow ? 2.2 : dog ? .9 : .5, W: cow ? .7 : dog ? .3 : .5, r: cow ? .6 : .3, speed: 0, pace: cow ? .55 + r() * .3 : 1.05 + r() * .5, size: cow || dog ? .85 + r() * .2 : r() < .1 ? .74 : .93 + r() * .13, look: r(), phase: r() * 6, sway: r() * 9, timer: r() * 9, goal: null, run: 0, nag: 0, wait: 0, turn: r() < .5 ? 1 : -1, stuck: 0, tick: Math.floor(r() * 8), road: false, mx: x, my: y, moved: 0, stare: 0, met: r() * 6, scare: false };
  }
  lane(x, y) { const n = this.traffic.lines.nearest(x, y, 7); return !!n && n.d < n.line[4].w / 2 - .1; }      // on the carriageway?
  spot(a) { const t = this.traffic, [dx, dy] = t.dir(a.from, a.to), o = a.side * (a.w / 2 + 1); return [t.X[a.to] - dy * o, t.Y[a.to] + dx * o]; }
  spawn(me, lo, hi) {
    const t = this.traffic;
    for (let n = 0; n < 12; n++) {
      const g = this.rnd() * 6.283, r = lo + (hi - lo) * Math.sqrt(this.rnd()), hit = t.lines.nearest(me.x + Math.sin(g) * r, me.y + Math.cos(g) * r, 40); if (!hit || Math.hypot(hit.x - me.x, hit.y - me.y) < lo) continue;
      const { a: p, b: q, w } = hit.line[4], [from, to] = this.rnd() < .5 ? [p, q] : [q, p], [dx, dy] = t.dir(from, to), side = this.rnd() < .5 ? 1 : -1, o = side * (w / 2 + 1), x = hit.x - dy * o, y = hit.y + dx * o;
      if (this.lane(x, y) || [.15, .3, .45, .6, .75, .9, 1].some(k => this.walls.nearest(hit.x + (x - hit.x) * k, hit.y + (y - hit.y) * k, .4))) continue;
      const a = this.make(this.rnd() < .62 ? 'man' : 'woman', x, y, dx, dy); Object.assign(a, { from, to, w, side, timer: 8 + this.rnd() * 40 }); a.goal = this.spot(a); this.walkers.push(a); return true;
    }
    return false;
  }
  fill(me) { this.walkers.length = 0; for (let i = 0; i < this.count; i++) this.spawn(me, 8, 130 * this.reach); this.scan = 0; }
  next(a) {                                                   // at a corner: mostly straight on, never straight back unless the road ends
    const t = this.traffic, [dx, dy] = t.dir(a.from, a.to), ways = t.next[a.to].filter(e => e.to !== a.from); let way = null, sum = 0;
    for (const e of ways) { const [ex, ey] = t.dir(a.to, e.to), s = (1.2 + dx * ex + dy * ey) ** 2; sum += s; if (this.rnd() * sum < s) way = e; }
    if (way) { a.from = a.to; a.to = way.to; a.w = way.w; } else { [a.from, a.to] = [a.to, a.from]; a.side *= -1; }
    a.goal = this.spot(a);
  }
  clear(a, seconds, me) {                                     // is it safe to step out here?
    return [...this.traffic.list, me].every(v => { if (v.speed < .8) return true; const hx = v.hx ?? Math.sin(v.heading), hy = v.hy ?? Math.cos(v.heading), rx = a.x - v.x, ry = a.y - v.y, f = rx * hx + ry * hy; return f < -2 || f > v.speed * seconds + 3 || Math.abs(rx * hy - ry * hx) > 6; });
  }
  flee(a, hx, hy, x, y, time = .9) { if (a.run <= 0) a.leap = .36; const s = Math.sign((a.x - x) * hy - (a.y - y) * hx) || 1; a.run = time; a.rx = hy * s + hx * .25; a.ry = -hx * s + hy * .25; }
  honked(b) {                                                 // the horn clears people ahead; cows think about it first
    const hx = Math.sin(b.heading), hy = Math.cos(b.heading);
    for (const a of this.list) { const rx = a.x - b.x, ry = a.y - b.y, f = rx * hx + ry * hy, s = Math.abs(rx * hy - ry * hx); if (f < 0 || f > 16 || s > 2.2) { if (a.kind !== 'cow' && Math.hypot(rx, ry) < 18) { a.stare = 1.6 + this.rnd() * 1.6; if (this.rnd() < .12) this.cries.push({ a, why: a.kind === 'dog' ? 'bark' : 'horn' }); } continue; } if (a.kind === 'cow') a.nag += 2.6; else this.flee(a, hx, hy, b.x, b.y, .7); }
  }
  update(dt, me) {
    this.clock += dt;
    if ((this.scan -= dt) <= 0) {                             // who is close enough to matter
      this.scan = .5; this.walkers = this.walkers.filter(a => Math.hypot(a.x - me.x, a.y - me.y) < 175 * this.reach); this.list = [...this.walkers];
      const R = COWS * this.reach, c = Math.floor;
      for (let i = c((me.x - R) / 100); i <= c((me.x + R) / 100); i++) for (let j = c((me.y - R) / 100); j <= c((me.y + R) / 100); j++) for (const a of this.cells.get(i + ',' + j) ?? []) if (Math.hypot(a.x - me.x, a.y - me.y) < (a.kind === 'cow' ? COWS : PEOPLE) * this.reach) this.list.push(a);
      for (const a of this.strays) if (!this.list.includes(a)) this.list.push(a);      // dogs that ran far from where they live
    }
    if (this.walkers.length < this.count) this.spawn(me, 95 * this.reach, 160 * this.reach);
    const mx = Math.sin(me.heading), my = Math.cos(me.heading);
    for (const a of this.list) {
      const cow = a.kind === 'cow', dog = a.kind === 'dog'; a.timer -= dt; a.run -= dt; a.stare -= dt; a.met -= dt; a.leap = Math.max(0, (a.leap ?? 0) - dt); a.nag = Math.max(0, a.nag - dt * .4); if (++a.tick % 8 === 0) a.road = this.lane(a.x, a.y);
      // about to be run into? jump aside
      if (!cow && a.run <= 0) for (const v of [me, ...(a.road ? this.traffic.list : [])]) {
        if (v.speed < 2.2) continue; const hx = v === me ? mx : v.hx, hy = v === me ? my : v.hy, rx = a.x - v.x, ry = a.y - v.y, f = rx * hx + ry * hy, s = Math.abs(rx * hy - ry * hx);
        if (f > -.5 && f < v.speed * (v === me ? 1.3 : .75) + 1.5 && s < (v === me && !me.car ? 1.15 : v === me ? 1.6 : 1.3)) { this.flee(a, hx, hy, v.x, v.y); a.scare = v === me; break; }
      }
      if (!cow && a.scare && a.run <= 0) { a.scare = false; a.stare = 2.2; this.cries.push({ a, why: dog ? 'bark' : 'near' }); }      // safe again: a hard look, and a word about it
      if (!cow && me.foot && a.met < 0 && Math.abs(a.x - me.x) < 3.2 && Math.abs(a.y - me.y) < 3.2) { a.met = 45; a.stare = 2.4; if (!dog && this.rnd() < .5) this.cries.push({ a, why: 'ram' }); }
      if (dog) this.after(a, me, dt);
      let gx = 0, gy = 0, want = 0;
      if (a.run > 0) { gx = a.rx; gy = a.ry; want = 3.6; }
      else if (a.chase > 0) { const s = (a.x - me.x) * my - (a.y - me.y) * mx < 0 ? -2.1 : 2.1; const o = a.look * 3 - 2; gx = me.x + my * s + mx * o - a.x; gy = me.y - mx * s + my * o - a.y; const d = Math.hypot(gx, gy) || 1; want = Math.min(13, Math.abs(me.speed) + d); gx /= d; gy /= d; if (Math.abs(me.speed) < .5 && d < .8) { want = 0; a.fx = me.x - a.x; a.fy = me.y - a.y; } }      // beside the bike, never under it
      else if (a.follow && !me.boat && Math.hypot(a.x - me.x, a.y - me.y) < 40) { gx = me.x - a.x; gy = me.y - a.y; const d = Math.hypot(gx, gy) || 1; if (d > (me.car ? 2.2 : 1.7)) { want = Math.min(3.2, 1 + d * .35); gx /= d; gy /= d; } else { a.fx = gx; a.fy = gy; gx = gy = 0; } }      // coming along for a lift
      else if (a.stare > 0 && !cow && !a.road) { a.fx = me.x - a.x; a.fy = me.y - a.y; }
      else {
        if (cow) {
          a.sit -= dt; if (a.nag > (a.down > .5 ? 7 : 5)) { a.sit = 0; a.tired = false; a.goal = [a.home[0], a.home[1]]; a.timer = 14; a.nag = 0; a.hurry = 1.7; if (Math.hypot(a.x - a.home[0], a.y - a.home[1]) < 2) a.goal = [a.x + (a.y - me.y) * .6 + a.turn * 3, a.y - (a.x - me.x) * .6]; }
          else if (a.timer < 0 && !a.goal && this.rnd() < .5) { a.goal = [a.bed[0], a.bed[1]]; a.tired = true; a.timer = 45; a.hurry = 1; }      // time to lie down
          else if (a.timer < 0) { a.tired = false; const go = !a.goal && this.rnd() < .6, t = this.rnd() * 6.283, r = 3 + this.rnd() * 11; a.goal = go ? [a.home[0] + Math.sin(t) * r, a.home[1] + Math.cos(t) * r] : null; a.timer = go ? 16 : 6 + this.rnd() * 16; a.hurry = 1; }
        } else if (dog) {
          if (a.timer < 0) { const go = !a.goal && this.rnd() < .5, t = this.rnd() * 6.283, r = 2 + this.rnd() * 9; a.goal = go ? [a.home[0] + Math.sin(t) * r, a.home[1] + Math.cos(t) * r] : null; a.timer = go ? 14 : 8 + this.rnd() * 20; a.hurry = 1; }
        } else if (a.home) {
          const away = Math.hypot(a.x - a.home[0], a.y - a.home[1]);
          if (!a.goal && away > 3) a.goal = [a.home[0], a.home[1]];
          else if (a.timer < 0) { a.timer = 6 + this.rnd() * 16; const t = this.rnd() * 6.283; if (this.rnd() < .4) a.goal = [a.home[0] + Math.sin(t) * 1.8, a.home[1] + Math.cos(t) * 1.8]; else { const back = this.rnd() < .5; a.fx = back ? a.home[2] : Math.sin(t); a.fy = back ? a.home[3] : Math.cos(t); } }
        } else if (a.timer < 0 && !a.road) {                  // cross to the other side now and then
          a.timer = 18 + this.rnd() * 45; const n = this.traffic.lines.nearest(a.x, a.y, 9), [dx, dy] = this.traffic.dir(a.from, a.to);
          if (n && [n.line[4].a, n.line[4].b].includes(a.to) && [n.line[4].a, n.line[4].b].includes(a.from)) { a.side *= -1; const o = a.side * (a.w / 2 + 1); a.goal = [n.x - dy * o + dx * 1.5, n.y + dx * o + dy * 1.5]; a.via = true; }
        }
        if (a.goal) {
          gx = a.goal[0] - a.x; gy = a.goal[1] - a.y; const d = Math.hypot(gx, gy); want = a.pace * (cow || dog ? a.hurry ?? 1 : a.road ? 1.35 : 1);
          if (d < (a.home ? .35 : .9)) { if (a.home) { a.goal = null; want = 0; if (a.tired) { a.tired = false; a.sit = a.timer = 40 + this.rnd() * 80; a.fx = a.bed[2]; a.fy = a.bed[3]; } } else if (a.via) { a.via = false; a.goal = this.spot(a); } else this.next(a); }
          else { gx /= d; gy /= d; }
          if (want && !cow && !a.road && a.tick % 4 === 0) { a.edge = this.lane(a.x + gx * .8, a.y + gy * .8); }
          if (want && !cow && !a.road && a.edge) { if (a.wait < 7 ? !this.clear(a, 3.4, me) : !this.clear(a, 1.9, me)) { a.wait += dt; want = 0; a.fx = gx; a.fy = gy; } else a.wait = 0; }
        }
      }
      if (cow) { const low = a.sit > 0 && !a.speed && a.hx * a.fx + a.hy * a.fy > .9; a.down = Math.max(0, Math.min(1, a.down + (low ? dt : -dt) / 2.4)); a.W = a.down > .5 ? 1 : .7; if (a.down) want = 0; }      // down on her knees first; she has to be up again before she can walk
      if (want) {                                             // slide round walls, poles and parked things
        const o = cow ? .95 * a.size : 0, px = a.x + a.hx * o, py = a.y + a.hy * o, hit = this.walls.nearest(px, py, a.r + .45);      // a cow leads with her head
        if (hit && hit.d > 0) { const nx = (px - hit.x) / hit.d, ny = (py - hit.y) / hit.d, into = -(gx * nx + gy * ny); if (into > 0) { const along = -gx * ny + gy * nx; if (Math.abs(along) > .35 && a.stuck < 1) a.turn = Math.sign(along); gx += nx * into * 1.15 - ny * a.turn * into; gy += ny * into * 1.15 + nx * a.turn * into; const l = Math.hypot(gx, gy) || 1; gx /= l; gy /= l; } }
        a.fx = gx; a.fy = gy; a.moved += dt;
        if (a.moved > 1.6) { if (Math.hypot(a.x - a.mx, a.y - a.my) < .4 * want) { a.stuck++; a.turn *= -1; if (a.stuck > 3) { a.stuck = 0; if (a.home) a.goal = null; else { [a.from, a.to] = [a.to, a.from]; a.side *= -1; a.via = false; a.goal = this.spot(a); } } } else a.stuck = 0; a.mx = a.x; a.my = a.y; a.moved = 0; }
      }
      const cross = a.hx * a.fy - a.hy * a.fx, dot = a.hx * a.fx + a.hy * a.fy, swing = Math.max(-1, Math.min(1, Math.atan2(cross, dot) * Math.min(a.run > 0 ? 25 : 6, 1 / Math.max(dt, .001)) / (cow ? 1.1 : a.run > 0 ? 14 : 5))) * (cow ? 1.1 : a.run > 0 ? 14 : 5) * dt, c = Math.cos(swing), s = Math.sin(swing), was = [a.x, a.y, a.hx, a.hy];
      if ((a.fx || a.fy) && !(cow && a.down)) [a.hx, a.hy] = [a.hx * c - a.hy * s, a.hx * s + a.hy * c];
      a.speed += (want * Math.max(.15, Math.min(1, dot + .3)) - a.speed) * Math.min(1, dt * (a.run > 0 ? 14 : 5)); if (a.speed < .02) a.speed = 0;
      a.x += a.hx * a.speed * dt; a.y += a.hy * a.speed * dt; a.phase += a.speed * dt * (cow ? 6.2832 / COW : dog ? 7.5 / (1 + a.speed * .2) : 4.6 / a.size);
      if (a.speed) this.unstick(a); if (cow && !a.down) this.fit(a, was, dt); if (dog) a.down += ((a.speed || a.goal || a.stare > 0 || a.look % .1 > .07 ? 0 : 1) - a.down) * Math.min(1, dt * 3);      // most lie down when there is nothing to do
    }
    for (let i = 0; i < this.list.length; i++) for (let j = i + 1; j < this.list.length; j++) {     // nobody stands inside anybody
      const a = this.list[i], b = this.list[j], x = b.x - a.x, y = b.y - a.y, gap = a.r + b.r; if (Math.abs(x) > gap || Math.abs(y) > gap) continue; const d = Math.hypot(x, y); if (d >= gap || !d) continue;
      const k = (gap - d) / d / 2; if (a.speed) { a.x -= x * k; a.y -= y * k; this.unstick(a); } if (b.speed) { b.x += x * k; b.y += y * k; this.unstick(b); }
    }
    this.onRoad = this.list.filter(a => a.road);
  }
  // a dog runs barking beside a passing bike, three at most, and keeps at it, waiting when you wait, until you get off or leave it far behind; then it trots home
  after(a, me, dt) {
    a.rest -= dt; const d = Math.hypot(a.x - me.x, a.y - me.y);
    if (a.chase > 0) {
      a.chase += dt; a.stare = .5; if ((a.yap -= dt) < 0) { a.yap = (.35 + this.rnd() * .55) * (a.chase > 8 ? 4 : 1); this.cries.push({ a, why: 'bark' }); }
      if (me.foot || me.level || d > 60) { a.chase = 0; a.rest = 14; a.goal = [a.home[0], a.home[1]]; a.timer = 40; a.hurry = 2.2; }
    } else if (a.rest < 0 && !me.foot && !me.level && me.speed > 3 && me.speed < 18 && d < 18 && this.rnd() < dt * 1.3 && this.list.filter(o => o.chase > 0).length < 3) { a.chase = dt; a.yap = 0; this.strays.add(a); }
    else if (this.strays.has(a)) { const far = Math.hypot(a.x - a.home[0], a.y - a.home[1]); if (far > 3 && d > 90) [a.x, a.y] = a.home; if (far < 3 || d > 90) this.strays.delete(a); else a.goal ??= [a.home[0], a.home[1]]; }      // out of sight, it is simply home
  }
  // a cow is long: nose, shoulders and rump all stay on her side of a railing
  fit(a, was, dt) {
    for (const [o, r] of [[1.2, .42], [.5, .45], [-.6, .5], [1.2, .42]]) {
      const x = a.x + a.hx * o * a.size, y = a.y + a.hy * o * a.size, h = this.walls.nearest(x, y, 1.3); if (!h || !h.d) continue;
      const through = (x - h.x) * (a.x - h.x) + (y - h.y) * (a.y - h.y) < 0, push = through ? -(h.d + r) : r - h.d; if (!through && push <= 0) continue;
      a.x += (x - h.x) / h.d * push; a.y += (y - h.y) / h.d * push;
    }
    const x = a.x + a.hx * 1.45 * a.size, y = a.y + a.hy * 1.45 * a.size, h = this.walls.nearest(x, y, 1.3);      // wedged between two: back out the way she came
    if (h && (x - h.x) * (a.x - h.x) + (y - h.y) * (a.y - h.y) < 0) { [a.x, a.y, a.hx, a.hy] = was; a.x -= a.hx * dt * .5; a.y -= a.hy * dt * .5; a.goal = null; a.fx = a.hx; a.fy = a.hy; }
  }
  unstick(a) { for (let k = 0; k < 2; k++) { const h = this.walls.nearest(a.x, a.y, a.r); if (!h || !h.d) return; a.x = h.x + (a.x - h.x) / h.d * a.r; a.y = h.y + (a.y - h.y) / h.d * a.r; } }
  bump(b) {                                                   // the player is stopped by a cow and slowed by a person, who steps back
    let knock = 0; const hx = Math.sin(b.heading), hy = Math.cos(b.heading);
    for (const a of this.list) {
      const cow = a.kind === 'cow'; if (Math.abs(a.x - b.x) > 2.4 || Math.abs(a.y - b.y) > 2.4) continue;
      for (const o of cow ? [.65, 0, -.65] : [0]) {
        const x = b.x - a.x - a.hx * o, y = b.y - a.y - a.hy * o, d = Math.hypot(x, y) || .01, gap = (cow ? .85 : .6) + (b.car ? .35 : 0); if (d >= gap) continue;
        const nx = x / d, ny = y / d, into = -(hx * nx + hy * ny) * b.speed; b.x += nx * (gap - d); b.y += ny * (gap - d); if (into * .7 > knock) { b.nx = nx; b.ny = ny; } if (into > 0) { b.speed = Math.max(0, b.speed - into * .9); knock = Math.max(knock, into * .7); }
        if (cow) a.nag += .8; else { this.flee(a, hx, hy, b.x, b.y, .6); a.scare = b.speed > 1; }
      }
    }
    return knock;
  }
}
