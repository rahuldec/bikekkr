// The promenade on the roof of the covered walk, and the ramps up to it from the bank. No graphics here, so test.mjs can run it in Node.
import { Lines } from './bike.js';

export const ROOF = 3.76, RAMP = 26, LANDING = 3.6, IN = 6.4, OUT = 9.6;      // roof height, how long a ramp climbs, its flat top, and how far its sides are behind the front of the arcade

export class Upper {
  // runs: { ax, ay, dx, dy, from, to, ramp } in metres along an edge of the tank; ramp is where it starts to climb, or null
  // links: bridges over the gaps between runs, the same fields plus inner, how far behind the front their near rail stands
  // corners: where the walk turns from one edge of the tank to the next: { x, y } the corner, dx, dy the way the first edge runs, back how far short of it that run stops, and the two runs
  constructor(runs, ground, links = [], corners = []) {
    this.runs = runs; this.links = links; this.corners = corners; this.walls = new Lines(20);
    for (const r of runs) {
      const line = (w, d, o, e, p) => w.add(...this.spot(r, d, o), ...this.spot(r, e, p)), up = this.walls, { from, to, ramp: s } = r; line(up, from, -.75, to, -.75); for (const d of [from, to]) { if (corners.some(c => d === to ? c.prev === r : c.next === r)) continue; const link = links.find(l => l.ax === r.ax && l.ay === r.ay && (l.from === d || l.to === d)); if (!link || link.inner > -.75) line(up, d, -.75, d, link ? link.inner : 5.1); }
      if (s === null) { line(up, from, 5.1, to, 5.1); continue; }
      const top = s + RAMP, end = top + LANDING; line(up, from, 5.1, top, 5.1); line(up, end, 5.1, to, 5.1); line(up, top, 5.1, top, IN);
      for (const w of [up, ground]) { line(w, s, OUT, end, OUT); line(w, s, IN, w === up ? top : end, IN); line(w, end, IN - 1.3, end, OUT); }
    }
    for (const l of links) for (const o of [l.inner, 5.1]) this.walls.add(...this.spot(l, l.from, o), ...this.spot(l, l.to, o));
    for (const c of corners) for (const [d, o, e, p] of [[-c.back, 5.1, 5.1, 5.1], [5.1, 5.1, 5.1, -c.next.from], ...(c.back > .75 ? [[-c.back, -.75, -.75, -.75]] : [])]) { const q = { ax: c.x, ay: c.y, dx: c.dx, dy: c.dy }; this.walls.add(...this.spot(q, d, o), ...this.spot(q, e, p)); }
  }
  spot({ ax, ay, dx, dy }, d, o) { return [ax + dx * d + dy * o, ay + dy * d - dx * o]; }      // d along the edge, o away from the water
  height(x, y, was) {                                         // was: how high the rider is now, which tells the roof from the walk below it
    for (const { ax, ay, dx, dy, from, to, ramp } of this.runs) {
      const d = (x - ax) * dx + (y - ay) * dy, o = (x - ax) * dy - (y - ay) * dx; if (d < from - 40 || d > to + 40 || o < -2 || o > 10) continue;
      if (ramp !== null && o > 5.9 && d > ramp && d < ramp + RAMP + LANDING + .5) { const h = ROOF * Math.min(1, (d - ramp) / RAMP); if (Math.abs(h - was) < 1) return h; }
      else if (o <= 6.4 && d > from - 1 && d < to + 1 && was > 1.9) return ROOF;
    }
    if (was > 1.9) for (const { ax, ay, dx, dy, from, to } of this.links) { const d = (x - ax) * dx + (y - ay) * dy, o = (x - ax) * dy - (y - ay) * dx; if (d > from - 1 && d < to + 1 && o > -2 && o < 6.4) return ROOF; }
    if (was > 1.9) for (const { x: ax, y: ay, dx, dy, back } of this.corners) { const d = (x - ax) * dx + (y - ay) * dy, o = (x - ax) * dy - (y - ay) * dx; if (d > -back - 1 && d < 6.4 && o > -2 && o < 6.4) return ROOF; }
    return 0;
  }
}
