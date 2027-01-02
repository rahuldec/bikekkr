// The promenade on the roof of the covered walk, and the ramps up to it from the bank. No graphics here, so test.mjs can run it in Node.
import { Lines } from './bike.js';

export const ROOF = 3.76, RAMP = 26, LANDING = 14.4, IN = 6.4, OUT = 11.4;      // roof height, how long a ramp climbs, its flat top, long enough for a car to swing onto the roof, and how far its sides are behind the front of the arcade

export const TAPER = 5;

export class Upper {
  // runs: { ax, ay, dx, dy, from, to, ramp } in metres along an edge of the tank; ramp is where it starts to climb, or null
  // links: bridges over the gaps between runs, the same fields plus inner, how far behind the front their near rail stands; where that leaves too little room for a car,
  // outer is how far back the walk widens, and wing how long before and after the gap it starts to
  // corners: where the walk turns from one edge of the tank to the next: { x, y } the corner, dx, dy the way the first edge runs, back how far short of it that run stops, and the two runs
  constructor(runs, ground, links = [], corners = []) {
    this.runs = runs; this.links = links; this.corners = corners; this.walls = new Lines(20);
    for (const r of runs) {
      const line = (w, d, o, e, p) => w.add(...this.spot(r, d, o), ...this.spot(r, e, p)), up = this.walls, { from, to, ramp: s } = r, wide = d => links.find(l => l.outer && l.ax === r.ax && l.ay === r.ay && (d === to ? l.from : l.to) === d)?.wing ?? 0, a = from + wide(from), b = to - wide(to); line(up, from, -.75, to, -.75); for (const d of [from, to]) { if (corners.some(c => d === to ? c.prev === r : c.next === r)) continue; const link = links.find(l => l.ax === r.ax && l.ay === r.ay && (l.from === d || l.to === d)); if (!link || link.inner > -.75) line(up, d, -.75, d, link ? link.inner : 5.1); }
      if (s === null) { line(up, a, 5.1, b, 5.1); continue; }
      const top = s + RAMP, end = top + LANDING; line(up, a, 5.1, top, 5.1); line(up, end, 5.1, b, 5.1); line(up, top, 5.1, top, IN);
      for (const w of [up, ground]) { line(w, s, OUT, end, OUT); line(w, s, IN, w === up ? top : end, IN); line(w, end, IN - 1.3, end, OUT); }
    }
    for (const l of links) {
      const A = l.from - (l.wing ?? 0), B = l.to + (l.wing ?? 0), T = l.outer ? TAPER : 0, out = l.outer ?? 5.1;
      for (const [d, o, e, p] of [[l.from, l.inner, l.to, l.inner], [A + T, out, B - T, out], ...(T ? [[A, 5.1, A + T, out], [B - T, out, B, 5.1]] : [])]) this.walls.add(...this.spot(l, d, o), ...this.spot(l, e, p));
    }
    for (const c of corners) for (const [d, o, e, p] of [[-c.back, 5.1, 5.1, 5.1], [5.1, 5.1, 5.1, -c.next.from], ...(c.back > .75 ? [[-c.back, -.75, -.75, -.75]] : [])]) { const q = { ax: c.x, ay: c.y, dx: c.dx, dy: c.dy }; this.walls.add(...this.spot(q, d, o), ...this.spot(q, e, p)); }
  }
  spot({ ax, ay, dx, dy }, d, o) { return [ax + dx * d + dy * o, ay + dy * d - dx * o]; }      // d along the edge, o away from the water
  height(x, y, was) {                                         // was: how high the rider is now, which tells the roof from the walk below it
    for (const { ax, ay, dx, dy, from, to, ramp } of this.runs) {
      const d = (x - ax) * dx + (y - ay) * dy, o = (x - ax) * dy - (y - ay) * dx; if (d < from - 40 || d > to + 40 || o < -2 || o > 10) continue;
      if (ramp !== null && o > 5.9 && d > ramp && d < ramp + RAMP + LANDING + .5) { const h = ROOF * Math.min(1, (d - ramp) / RAMP); if (Math.abs(h - was) < 1) return h; }
      else if (o <= 6.4 && d > from - 1 && d < to + 1 && was > 1.9) return ROOF;
    }
    if (was > 1.9) for (const { ax, ay, dx, dy, from, to, wing = 0, outer = 5.1 } of this.links) { const d = (x - ax) * dx + (y - ay) * dy, o = (x - ax) * dy - (y - ay) * dx; if (d > from - wing - 1 && d < to + wing + 1 && o > -2 && o < outer + 1.3) return ROOF; }
    if (was > 1.9) for (const { x: ax, y: ay, dx, dy, back } of this.corners) { const d = (x - ax) * dx + (y - ay) * dy, o = (x - ax) * dy - (y - ay) * dx; if (d > -back - 1 && d < 6.4 && o > -2 && o < 6.4) return ROOF; }
    return 0;
  }
  // the middle of the roof nearest to here, facing along it: where a car is put when it does not fit crosswise
  lane(x, y, heading) {
    let best = null; for (const r of this.runs) { const d = Math.max(r.from + 3, Math.min(r.to - 3, (x - r.ax) * r.dx + (y - r.ay) * r.dy)), [u, v] = this.spot(r, d, 2.2), far = Math.hypot(u - x, v - y); if (!best || far < best.far) best = { far, x: u, y: v, heading: Math.atan2(r.dx, r.dy) + (Math.sin(heading) * r.dx + Math.cos(heading) * r.dy < 0 ? Math.PI : 0), level: ROOF }; }
    return best;
  }
  roofed(x, y) { return this.links.some(l => { if (!l.hall) return false; const d = (x - l.ax) * l.dx + (y - l.ay) * l.dy, o = (x - l.ax) * l.dy - (y - l.ay) * l.dx; return d > l.from - 9 && d < l.to + 9 && o > -2 && o < 6.4; }); }      // in the gallery, or about to be: the view has to stay under its ceiling
}
