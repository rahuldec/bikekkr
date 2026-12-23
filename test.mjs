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
