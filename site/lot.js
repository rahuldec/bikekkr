// Where bikes and cars stand waiting to be taken: beside the road nearest to each place, clear of walls, water and the lane. No graphics here, so test.mjs can run it in Node.
import { room } from './thar.js';
const PLACES = [                                               // near where, a car's colour or null for a bike, and whether it is the Alto instead of the Thar
  [-27, 72, '#c80f16', true], [-34, 86, null], [-60, -20, '#a3161c'], [-76, 60, null], [-10, 262, '#1b4f9c', true], [60, 262, null], [150, 262, '#e6e5df'], [-154, 380, null], [310, 262, '#b9bdc0', true], [-90, -240, '#25282b'], [-110, -236, null], [560, 60, '#eceef0', true]];
export function parkings(traffic, walls, dry, places = PLACES, taken = []) {
  const out = [];
  for (const [x, y, hue, alto = false] of places) {
    const n = traffic.lines.nearest(x, y, 150); if (!n) continue; const [ax, ay, bx, by, { w }] = n.line, l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l, dy = (by - ay) / l, car = !!hue; let best = null;
    for (let along = 0; along < 60 && !best; along = along > 0 ? -along : 4 - along) for (const side of [-1, 1]) for (const more of hue === 'jeep' ? [3.6, 4.4, 2.6, 1.9] : car ? [2.6, 1.9, 3.4, 4.4] : [2.2, 1.4, 3]) {
      const o = side * (w / 2 + more), px = n.x + dx * along - dy * o, py = n.y + dy * along + dx * o, heading = side > 0 ? Math.atan2(-dx, -dy) : Math.atan2(dx, dy), s = Math.sin(heading), c = Math.cos(heading), lane = traffic.lines.nearest(px, py, 12);      // as the traffic goes, on the left
      if (best || lane && lane.d < lane.line[4].w / 2 + (car ? 1.2 : .7) || !dry(px, py) || [...out, ...taken].some(q => Math.hypot(q.x - px, q.y - py) < 6)) continue;
      if (!room(walls, px, py, heading) || (car ? [1.5, 2] : [-.75]).some(r => walls.nearest(px + c * r, py - s * r, .35)) || car && walls.nearest(px, py, 1.1)) continue; best = { x: px, y: py, heading, car, hue, alto };
    }
    if (best) out.push(best);
  }
  return out;
}
