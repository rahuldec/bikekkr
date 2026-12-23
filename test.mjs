import assert from 'node:assert';
import { Lines, newBike, step } from './site/bike.js';
const go = { throttle: 1, brake: 0, steer: 0, sprint: true };
const box = new Lines(20);
for (const [a, b, c, d] of [[-30, -30, 30, -30], [30, -30, 30, 30], [30, 30, -30, 30], [-30, 30, -30, -30]]) box.add(a, b, c, d);
for (let h = 0; h < 6.28; h += 0.1) {                      // never escapes a walled yard, from any angle, even at a poor frame rate
  const b = newBike(0, 0, h);
  for (let i = 0; i < 400; i++) step(b, { ...go, steer: Math.sin(i / 40) }, box, true, 0.1);
  assert(Math.abs(b.x) < 30 && Math.abs(b.y) < 30, `escaped at heading ${h}`);
}
const b = newBike(0, 0, Math.PI / 2), open = new Lines(20);
for (let i = 0; i < 1200; i++) step(b, go, open, true, 1 / 60);
assert(b.x > 250 && Math.abs(b.y) < 1 && b.speed > 18 && b.speed < 23);   // heading 90 degrees goes east at a believable speed
for (let i = 0; i < 300; i++) step(b, { ...go, throttle: 0, brake: 1 }, open, true, 1 / 60);
assert.equal(b.speed, 0);
console.log('ok');

// ---------- traffic, on the real map ----------
import { readFileSync } from 'node:fs';
import { Traffic, KINDS } from './site/drive.js';
const city = JSON.parse(readFileSync(new URL('./site/city.json', import.meta.url)));
let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (const [x, y] of [[1352, -160], [300, 1100], [1889, 450]]) {
  const t = new Traffic(city.roads, 64, rnd), me = { x: x + 9000, y, heading: 0, speed: 0 }, eye = { ...me, x }; t.fill(eye);
  const crowd = t.list.length; assert(crowd > 40, `only ${crowd} vehicles near ${x},${y}`);
  let hits = 0, looks = 0, left = 0, off = 0, moving = 0;
  for (let i = 0; i < 60 * 60; i++) {
    t.update(1 / 60, eye);
    if (i < 600 || i % 30) continue;
    for (const v of t.list) {
      looks++; if (v.speed > 1) moving++;
      const road = t.lines.nearest(v.x, v.y, 12); if (!road || road.d > road.line[4].w / 2 + .5) off++;
      if (road) { const [ax, ay, bx, by] = road.line, s = Math.sign((bx - ax) * v.hx + (by - ay) * v.hy); if (((bx - ax) * (v.y - ay) - (by - ay) * (v.x - ax)) * s > 0 || v.lat > .3) left++; }
      if (t.list.some(o => { if (o === v) return false; const rx = o.x - v.x, ry = o.y - v.y, k = KINDS[o.kind], K = KINDS[v.kind]; return Math.abs(rx * v.hx + ry * v.hy) < (K.L + k.L) / 2 - .4 && Math.abs(rx * v.hy - ry * v.hx) < (K.W + k.W) / 2 - .2 && Math.abs(o.hx * v.hx + o.hy * v.hy) > .8; })) hits++;
    }
  }
  const pc = n => +(n / looks * 100).toFixed(1); console.log(`traffic at ${x},${y}:`, { vehicles: crowd, 'moving %': pc(moving), 'on left %': pc(left), 'off road %': pc(off), 'overlapping %': pc(hits) });
  assert(pc(moving) > 60 && pc(left) > 90 && pc(off) < 2 && pc(hits) < 2);
}
{                                                             // someone parked in the lane is never driven into
  const t = new Traffic(city.roads, 1, rnd); let met = 0;
  for (let n = 0; n < 60; n++) {
    t.fill({ x: 300, y: 1100 }); const v = t.list[0]; if (!v) continue; const [x, y] = t.at(v, v.s + 32), me = { x, y, heading: 0, speed: 0 };
    for (let i = 0; i < 900 && t.list[0] === v; i++) { t.update(1 / 60, me); const rx = x - v.x, ry = y - v.y, f = Math.abs(rx * v.hx + ry * v.hy), s = Math.abs(rx * v.hy - ry * v.hx); if (f < 12) met = Math.max(met, 1); assert(!(f < KINDS[v.kind].L / 2 + .1 && s < KINDS[v.kind].W / 2 + .1 && v.speed > .5), `${v.kind} drove into the player`); }
  }
  assert(met);
}
console.log('traffic ok');
