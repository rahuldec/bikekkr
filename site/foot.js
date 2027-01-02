// Walking rules for the player off the bike: no graphics here, so test.mjs can run it in Node.
import { Lines, off } from './bike.js';
import { BRIDGE, deck, offBridge, onCauseway, onDeck, onPier, PIER } from './plots.js';
import { ROOF } from './upper.js';

const TREAD = .75, DIP = 3.7, R = .3;                         // the bathing steps, as game.js builds them, and how far down them one may wade
export const AFLOAT = -1.29;                                 // h of a swimmer: the water (-.74) is at his shoulders
export const WALK = 1.7, RUN = 4.8, SWIM = [1.1, 1.9], LEAP = 3.5;                // metres a second; LEAP is how fast a jump leaves the ground
const key = l => l.slice(0, 4).join();

export class Foot {
  // steps: the edges of the tanks with bathing steps, water on the left; the bike stops at them, a walker does not
  // ponds: outlines of the water, which a swimmer leaves only by the steps
  constructor(walls, upper, steps, ponds = null) {
    this.upper = upper; this.ponds = ponds; this.shore = new Lines(20); this.walls = new Lines(20); const open = new Set(steps.map(key));
    for (const e of steps) this.shore.add(...e);
    for (const l of new Set([...walls.map.values()].flat())) if (!open.has(key(l))) this.walls.add(...l);
  }
  wade(x, y, reach = 12) {                                    // how far out past the edge, and that edge; negative on the bank
    if (onCauseway(x, y, 8.6, -4)) return null;               // the road over the water is dry, however near the steps are
    const n = this.shore.nearest(x, y, reach); if (!n) return null; const [ax, ay, bx, by] = n.line, l = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / l, ny = (bx - ax) / l;
    return { ...n, nx, ny, o: (x - n.x) * nx + (y - n.y) * ny < 0 ? -n.d : n.d };
  }
  wet(x, y) { return !this.ponds || this.ponds.some(p => { let odd = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [c, d] = p[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) odd = !odd; } return odd; }); }
  ground(x, y, level) {
    if (level) return level; const bridge = Math.abs(offBridge(x, y) ?? 0) > BRIDGE.half ? onDeck(x, y) : deck(x, y); if (bridge) return bridge; if (onPier(x, y)) return .13;
    const w = this.wade(x, y, DIP + 1); return !w || w.o <= 0 ? 0 : -.2 * Math.min(5, Math.floor(w.o / TREAD) + 1);
  }
  // where the player stands after getting off: beside the bike, on whichever side is free
  off(b) {
    const s = Math.sin(b.heading), c = Math.cos(b.heading), walls = b.level > 1.9 ? this.upper.walls : this.walls, free = k => ![.4, .7, 1].some(t => walls.nearest(b.x + c * k * t, b.y - s * k * t, R)), side = (b.car ? [1.5, -1.5] : [-.85, .85]).find(free) ?? 0;      // a rider gets down on the left, an Indian driver on the right
    return { x: b.x + c * side, y: b.y - s * side, heading: b.heading, speed: 0, level: b.level ?? 0, h: null, lean: 0, fall: 0, height: 0, cycle: 0, sit: null, foot: true, air: false, rise: 0, land: 0, thud: 0 };
  }
  jump(p) { if (p.air || p.swim || p.sit || p.boat || p.h === null || p.h < -.5) return false; p.air = true; p.rise = LEAP + Math.min(.5, p.speed * .1); return true; }
  // go: which way to walk on the map, up to 1 long; bike: the parked vehicle, or a list of them, which are solid
  step(p, go, run, bike, dt) {
    if (p.sit?.clip === 'bench' && !p.level && !p.boat) p.up = p.sit;
    else if (p.up) {                                          // off a bench by the front, before walking anywhere
      const s = p.up, fx = Math.sin(s.heading), fy = Math.cos(s.heading), out = (p.x - s.x) * fx + (p.y - s.y) * fy; if (out < .76 && Math.hypot(p.x - s.x, p.y - s.y) < 1) { const k = Math.min(.77 - out, dt * 2.4); p.x += fx * k; p.y += fy * k; p.h += (this.ground(p.x, p.y, p.level) - p.h) * Math.min(1, dt * 8); p.speed = 0; return; } p.up = null;
    }
    const push = Math.min(1, Math.hypot(...go)); if (p.sit) { if (push < .3) { const k = 1 - Math.exp(-dt * 6), s = p.sit; for (const c of ['x', 'y', 'h']) p[c] += (s[c] - p[c]) * k; p.heading += Math.atan2(Math.sin(s.heading - p.heading), Math.cos(s.heading - p.heading)) * k; return; } p.sit = null; }
    if (push > .1) { const want = Math.atan2(go[0], go[1]), turn = Math.atan2(Math.sin(want - p.heading), Math.cos(want - p.heading)); p.heading += Math.sign(turn) * Math.min(Math.abs(turn) * (1 - Math.exp(-dt * 11)), dt * (p.air ? 1.5 : 9)); }
    p.speed += ((push > .1 ? push * (p.swim ? SWIM[+!!run] : (run ? RUN : WALK) * (p.h < -.8 ? .55 : 1)) : 0) - p.speed) * Math.min(1, dt * (p.swim ? 2.2 : p.air ? .8 : run ? 4.5 : 6.5)); if (p.speed < .03) p.speed = 0;
    const n = Math.max(1, Math.ceil(p.speed * dt / .15)), up = p.level > 1.9, walls = up ? this.upper.walls : this.walls;
    const clear = (x, y, gap) => { const d = Math.hypot(p.x - x, p.y - y); if (d < gap && d) { p.x = x + (p.x - x) / d * gap; p.y = y + (p.y - y) / d * gap; } };
    for (let i = 0; i < n; i++) {
      const was = [p.x, p.y]; p.x += Math.sin(p.heading) * p.speed * dt / n; p.y += Math.cos(p.heading) * p.speed * dt / n;
      for (const v of [].concat(bike ?? [])) if (Math.abs((v.level ?? 0) - p.level) < 1) for (const k of v.car ? [-1.4, -.5, .5, 1.4] : [-.55, 0, .55]) clear(v.x + Math.sin(v.heading) * k, v.y + Math.cos(v.heading) * k, v.car ? 1.1 : .5);
      for (let k = 0; k < 3; k++) { const q = off(walls, p.x, p.y, R); if (!q) break; [p.x, p.y] = q; }
      const side = up ? null : offBridge(p.x, p.y), KEEP = BRIDGE.half + .85; if (side !== null && !onDeck(p.x, p.y) && Math.abs(side) > BRIDGE.half && Math.abs(side) < KEEP) { const { from: [u, v], to: [w, z] } = BRIDGE, l = Math.hypot(w - u, z - v), more = Math.sign(side) * Math.min(KEEP - Math.abs(side), dt * 5); p.x += (z - v) / l * more; p.y -= (w - u) / l * more; }      // on the steps beside the bridge: clear of its wall, never up on the outside of the rail
      const { at: [ax, ay], out: [ox, oy], long, half } = PIER, o = (p.x - ax) * ox + (p.y - ay) * oy, t = (p.x - ax) * oy - (p.y - ay) * ox;
      if (p.swim) { if (o < long + .4 && o > -1 && Math.abs(t) < half + .4) { if (long + .4 - o < half + .4 - Math.abs(t)) { const more = long + .4 - o; p.x += ox * more; p.y += oy * more; } else { const more = Math.sign(t || 1) * (half + .4) - t; p.x += oy * more; p.y -= ox * more; } } }      // the jetty is above a swimmer: he goes round it
      else if (!up && o > 1 && o < long + 1 && Math.abs(t) < half + .3) { const s = Math.max(-half + .25, Math.min(half - .25, t)), l = Math.min(long - .3, o); p.x = ax + ox * l + oy * s; p.y = ay + oy * l - ox * s; }      // along the jetty, held by its rails
      if (!up && !p.air && !(side !== null && Math.abs(side) <= BRIDGE.half)) { const w = this.wade(p.x, p.y, DIP + 1.5); const off = w && w.o > DIP && !onPier(p.x, p.y); if (w && !off) p.swim = false; else if ((off || p.swim) && !this.wet(p.x, p.y)) { if (p.swim) [p.x, p.y] = was; else { p.x = w.x + w.nx * DIP; p.y = w.y + w.ny * DIP; } } else if (off) p.swim = true; }      // off the last step it is deep; out of reach of any steps nothing changes: still swimming, or still on the bridge or the island
    }
    p.level = this.upper.height(p.x, p.y, p.level); const h = p.swim ? AFLOAT : this.ground(p.x, p.y, p.level); p.land = Math.max(0, (p.land ?? 0) - dt);
    if (p.air) { p.rise -= 9.8 * dt; p.h += p.rise * dt; if (p.h <= h && p.rise < 0) { p.thud = Math.min(1, -p.rise / 5); Object.assign(p, { air: false, h, land: .3, rise: 0 }); } } else p.h = p.h === null ? h : p.h + (h - p.h) * Math.min(1, dt * 12);
  }
  // the nearest place to sit: a bench, the long seat on the roof, the top step, or else the floor. taken: people sitting already
  seat(p, benches, taken) {
    const free = (x, y) => !taken.some(a => Math.hypot(a.x - x, a.y - y) < .5);
    if (p.level > ROOF - .1) for (const r of this.upper.runs) { const d = (p.x - r.ax) * r.dx + (p.y - r.ay) * r.dy, o = (p.x - r.ax) * r.dy - (p.y - r.ay) * r.dx; if (d > r.from && d < r.to && o > -1 && o < 1.2) { const [x, y] = this.upper.spot(r, d, -.75); return { clip: 'bench', x, y, h: ROOF + .44, heading: Math.atan2(r.dy, -r.dx) }; } }
    let best = null; if (!p.level) for (const [x, y, h, turn] of benches) { if (Math.hypot(x - p.x, y - p.y) > 2.6) continue; for (const s of [-.45, .45]) { const u = x + Math.cos(turn) * s, v = y + Math.sin(turn) * s, d = Math.hypot(u - p.x, v - p.y); if (free(u, v) && (!best || d < best.d)) best = { d, clip: 'bench', x: u, y: v, h: h + .455, heading: -turn }; } }
    if (best) return best;
    const w = !p.level && !deck(p.x, p.y) && this.wade(p.x, p.y, DIP + 1); if (w && w.o < TREAD * 2 && w.o > -2.2) for (const s of [0, .6, -.6, 1.2, -1.2]) { const x = w.x - w.nx * .18 - w.ny * s, y = w.y - w.ny * .18 + w.nx * s; if (free(x, y)) return { clip: 'step', x, y, h: 0, heading: Math.atan2(w.nx, w.ny) }; }
    return { clip: w && w.o > 0 || p.h < -.1 ? 'pray' : 'floor', x: p.x, y: p.y, h: this.ground(p.x, p.y, p.level), heading: p.heading };      // in the water one stands and folds the hands
  }
}
