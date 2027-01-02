import assert from 'node:assert';
import { bench, Lines, newBike, step, crash } from './site/bike.js';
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
assert(b.x > 300 && Math.abs(b.y) < 1 && b.speed > 27 && b.speed < 28.5);   // heading 90 degrees goes east at a believable speed
for (let i = 0; i < 300; i++) step(b, { ...go, throttle: 0, brake: 1 }, open, true, 1 / 60);
assert.equal(b.speed, 0);
{                                                             // suspension, skids and falls
  const run = (b, input, n, w = open, road = true, dt = 1 / 60) => { let least = 9, most = -9, knock = 0; for (let i = 0; i < n; i++) { knock = Math.max(knock, step(b, { throttle: 0, brake: 0, steer: 0, ...input }, w, road, dt)); least = Math.min(least, b.pitch); most = Math.max(most, b.pitch); } return { least, most, knock }; };
  const a = newBike(0, 0, 0); assert(run(a, { throttle: 1, sprint: true }, 300).most > .02); assert(run(a, { brake: 1 }, 40).least < -.04); run(a, { brake: 1 }, 400); assert(a.speed === 0 && Math.abs(a.pitch) < .004 && Math.abs(a.heave) < .004, 'settles when stopped');
  for (const dt of [.004, .03, .1]) { const r = newBike(0, 0, 0); run(r, { throttle: 1, sprint: true }, 400, open, false, dt); assert(Number.isFinite(r.heave) && Math.abs(r.heave) < .1 && Math.abs(r.pitch) <= .1, 'stays steady at any frame rate'); }
  const turned = skid => { const c = newBike(0, 0, 0); run(c, { throttle: 1 }, 400); run(c, { steer: 1, skid }, 60); return c.heading; }; assert(turned(true) > turned(false) * 1.5, 'a skid turns tighter');
  const wall = new Lines(20); wall.add(-50, 60, 50, 60);
  const fast = newBike(0, 0, 0); let fell = 0; for (let i = 0; i < 1400; i++) { const k = step(fast, { throttle: fell ? 0 : 1, brake: 0, steer: 0, sprint: true }, wall, true, 1 / 60); if (crash(fast, k)) fell++; } assert(fell === 1 && fast.fall === 0 && Math.abs(fast.lean) < .05 && fast.y < 60, 'falls once, then gets up');
  const slow = newBike(0, 50, 0); slow.speed = 5; let k = 0; for (let i = 0; i < 200; i++) k = Math.max(k, step(slow, { throttle: 0, brake: 0, steer: 0 }, wall, true, 1 / 60)); assert(k > 0 && !crash(slow, k), 'a gentle bump is not a fall');
}
{                                                             // a thrown rider: stays in one piece, above the ground, on his side of a wall, off the cars, and comes to rest
  const { Tumble } = await import('./site/tumble.js'), body = [[-.11, .87, .2], [.11, .87, .2], [-.19, 1.33, .05], [.19, 1.33, .05], [0, 1.65, 0], [-.3, 1.15, -.1], [.3, 1.15, -.1], [-.32, 1.05, -.3], [.32, 1.05, -.3], [-.2, .72, -.18], [.2, .72, -.18], [-.17, .36, .09], [.17, .36, .09]], wall = new Lines(20); wall.add(-40, 3, 40, 3); wall.add(4, -40, 4, 40);
  for (const dt of [1 / 120, 1 / 60, 1 / 25]) for (const v of [9, 17, 28]) for (const side of [-1, 1]) for (const [w, cars] of [[new Lines(20), []], [wall, []], [new Lines(20), [{ x: 0, y: 3.2, hx: 1, hy: 0, L: 3.45, W: 1.5, top: 1.45 }]]]) {
    const t = new Tumble(body, [v * .3, -v], [side, 0]); let i = 0, thud = 0; for (; i < 5 / dt && !t.rest; i++) { t.step(dt, () => 0, w, cars); thud = Math.max(thud, t.thud); const name = `${dt} ${v} ${side} ${w === wall} ${cars.length}`;
      assert(t.p.flat().every(Number.isFinite) && t.p.every(p => p[1] > -.04 && p[1] < 5), 'in the air or on the ground ' + name); if (w === wall) assert(t.p.every(p => -p[2] < 3.02 && p[0] < 4.02), 'behind the wall ' + name); }
    assert(thud > 1 && t.time < 3.3 && t.at[1] < (cars.length ? 1.7 : .45) && Math.hypot(t.at[0], t.at[2]) < 14, `lies down near by: ${t.at} after ${t.time}`); const shin = Math.hypot(...[0, 1, 2].map(k => t.p[9][k] - t.p[11][k])); assert(Math.abs(shin - .45) < .06, 'bones keep their length ' + shin);
  }
  console.log('fall ok');
}
{                                                             // the ride: quick off the line, firm brakes, leans before it turns, wheels that follow the ground
  const ride = (v, input, n, road = true) => { const b = Object.assign(newBike(0, 0, 0), { speed: v / 3.6, gear: v > 56 ? 3 : v > 36 ? 2 : v > 18 ? 1 : 0 }), log = []; for (let i = 0; i < n; i++) { step(b, { throttle: 0, brake: 0, steer: 0, ...input }, open, road, 1 / 60); log.push({ ...b }); } return log; };
  assert(ride(0, { throttle: 1 }, 270).at(-1).speed * 3.6 > 60, 'to 60 km/h in under 4.5 s'); const stop = ride(60, { brake: 1 }, 200).at(-1); assert(stop.speed === 0 && stop.y > 11 && stop.y < 16, 'stops from 60 km/h in 11 to 16 m');
  const bend = ride(40, { steer: 1, throttle: .5 }, 60), half = bend.findIndex(b => b.lean > .3); assert(half > 5 && bend[half].heading < .2 && bend.at(-1).lean > .55 && bend.every(b => b.lean < .75), 'leans first, then comes round');
  const rough = ride(30, { throttle: .4 }, 300, false), smooth = ride(30, { throttle: .4 }, 300), most = (l, k) => Math.max(...l.map(b => b[k])); assert(most(rough, 'front') > most(smooth, 'front') * 3 && most(rough, 'front') < .07 && rough.some(b => b.front - b.rear > .01), 'the wheels ride the bumps one after the other');
}
{                                                             // reverse: brake to a stop, keep holding, and the bike backs up at walking pace
  const s = { throttle: 0, brake: 1, back: true, steer: 0 }, r = newBike(0, 0, 0); r.speed = 5; let least = 9; for (let i = 0; i < 46; i++) { step(r, s, open, true, 1 / 60); least = Math.min(least, r.speed); } const top = r.y; assert(least === 0, 'stops first');
  for (let i = 0; i < 240; i++) step(r, s, open, true, 1 / 60); assert(r.speed < -1.5 && r.speed >= -2.8 && r.y < top - 4, 'then backs up');
  for (let i = 0; i < 60; i++) step(r, { throttle: 0, brake: 0, steer: 0 }, open, true, 1 / 60); assert.equal(r.speed, 0); for (let i = 0; i < 60; i++) step(r, { throttle: 1, brake: 0, steer: 0 }, open, true, 1 / 60); assert(r.speed > 1.5, 'and rides on');
  const c = newBike(0, 0, 0); for (let i = 0; i < 180; i++) step(c, { ...s, steer: 1 }, open, true, 1 / 60); assert(c.heading < -.1, 'steers the right way round');
  const w = new Lines(20); w.add(-50, -4, 50, -4); const h = newBike(0, 0, 0); for (let i = 0; i < 900; i++) step(h, s, w, true, 1 / 60); assert(h.y > -3.6, 'never backs through a wall');
}
console.log('ok');

// ---------- traffic, on the real map ----------
import { readFileSync } from 'node:fs';
import { Traffic, KINDS, over } from './site/drive.js';
{ const me = { x: 0, y: 0 }, at = (kind, y, x = 0) => [{ kind, x, y, hx: 0, hy: 1 }]; assert(over(at('rick', -3.8), me, 0, -4.4) > 2.2); assert(over(at('bus', -7), me, 0, -4.4) > 3.4); for (const l of [[], at('rick', -9), at('car', 5), at('bus', -4, 2.4)]) assert.equal(over(l, me, 0, -4.4), 0, 'nothing in the way'); }
import { LIMIT, TILT, hold, deck, BRIDGE } from './site/plots.js';
const city = JSON.parse(readFileSync(new URL('./site/city.json', import.meta.url)));
const STREET = [[70, 13520, -5000, 13520, 2000]];             // one straight made-up road, for the tests of a single person or dog
{                                                             // the map is the sarovar and what is round it, and the player stops softly inside it
  const C = Math.cos(TILT), S = Math.sin(TILT), inside = (x, y) => !hold({ x: x / 10, y: y / 10, speed: 0 }, 1 / 60); for (const r of city.roads) for (let i = 1; i < r.length; i += 2) assert(inside(r[i], r[i + 1]), 'a road leaves the map');
  for (const [, x, y] of city.places) if (Math.hypot(x, y) < 450) assert(!hold({ x, y, speed: 9 }, 1 / 60), 'a sight is out of reach');
  const b = { x: (LIMIT[2] - 5) * C, y: (LIMIT[2] - 5) * S, speed: 28 }; let leant = 0; for (let i = 0; i < 120; i++) { b.x += b.speed / 60; if (hold(b, 1 / 60)) leant++; } assert(Math.abs(b.x * C + b.y * S - LIMIT[2]) < 1e-6 && leant > 90 && b.speed === 2.5);
  console.log('edge ok');
}
let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (const [x, y] of [[-160, 385], [580, -60], [100, -310]]) {
  const t = new Traffic(city.roads, 36, rnd), me = { x: x + 9000, y, heading: 0, speed: 0 }, eye = { ...me, x }; t.fill(eye);
  const crowd = t.list.length; assert(crowd > 22, `only ${crowd} vehicles near ${x},${y}`);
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
    t.fill({ x: -160, y: 385 }); const v = t.list[0]; if (!v) continue; const [x, y] = t.at(v, v.s + 32), me = { x, y, heading: 0, speed: 0 };
    for (let i = 0; i < 900 && t.list[0] === v; i++) { t.update(1 / 60, me); const rx = x - v.x, ry = y - v.y, f = Math.abs(rx * v.hx + ry * v.hy), s = Math.abs(rx * v.hy - ry * v.hx); if (f < 12) met = Math.max(met, 1); assert(!(f < KINDS[v.kind].L / 2 + .1 && s < KINDS[v.kind].W / 2 + .1 && v.speed > .5), `${v.kind} drove into the player`); }
  }
  assert(met);
}
{                                                             // the bridge to the temple: level at both ends, never steeper than a bike climbs, flat ground beside it
  const { from: [ax, ay], to: [bx, by], rise } = BRIDGE, at = t => deck(ax + (bx - ax) * t, ay + (by - ay) * t), l = Math.hypot(bx - ax, by - ay); let steep = 0;
  for (let t = 0; t < 1; t += .01) steep = Math.max(steep, Math.abs(at(t + .01) - at(t)) / l * 100);
  assert(at(0) === 0 && at(1) < 1e-9 && Math.abs(at(.5) - rise) < .01 && steep < .24 && deck(ax + 8, ay + 10) === 0 && deck(0, 0) === 0);
  console.log('bridge ok');
}
console.log('traffic ok');

// ---------- people and cows among the traffic ----------
import { Crowd } from './site/walk.js';
const walls = new Lines(20), poly = v => { for (let i = 0; i < v.length; i += 2) { const j = (i + 2) % v.length; walls.add(v[i] / 10, v[i + 1] / 10, v[j] / 10, v[j + 1] / 10); } }, houses = new Lines(20);
for (const [, , ...v] of city.buildings) { poly(v); houses.add(v[0] / 10, v[1] / 10, v[4] / 10, v[5] / 10, v); } for (const v of city.water) poly(v);
for (const [x, y, a] of city.life.scooter) { const t = a * Math.PI / 180, f = [-Math.sin(t), Math.cos(t)], c = [[-1, -1], [-1, 1], [1, 1], [1, -1]].flatMap(([p, q]) => [x + f[0] * p * 9 + f[1] * q * 3.5, y + f[1] * p * 9 - f[0] * q * 3.5]); poly(c); }
for (const r of city.poles) for (let i = 0; i < r.length; i += 2) walls.add(r[i] / 10 - .1, r[i + 1] / 10, r[i] / 10 + .1, r[i + 1] / 10);
const within = (x, y, v) => { let r = false; for (let i = 0, j = v.length - 2; i < v.length; j = i, i += 2) if (v[i + 1] > y !== v[j + 1] > y && x < (v[j] - v[i]) * (y - v[i + 1]) / (v[j + 1] - v[i + 1]) + v[i]) r = !r; return r; };
for (const [x, y] of [[-160, 385], [590, -60], [110, -310], [-10, 300]]) {
  const t = new Traffic(city.roads, 36, rnd), c = new Crowd(city.life, walls, t, 60, 1, rnd), me = { x, y, heading: 0, speed: 0 }; t.fill(me); c.fill(me);
  let looks = 0, going = 0, indoors = 0, onRoad = 0, crossed = new Set(), struck = 0, cars = 0, moving = 0;
  for (let i = 0; i < 60 * 60; i++) {
    c.update(1 / 60, me); t.update(1 / 60, me, c.onRoad); if (i < 300 || i % 6) continue;
    for (const v of t.list) { cars++; if (v.speed > 1) moving++; const K = KINDS[v.kind]; for (const a of c.onRoad) { const rx = a.x - v.x, ry = a.y - v.y; if (Math.abs(rx * v.hx + ry * v.hy) < K.L / 2 && Math.abs(rx * v.hy - ry * v.hx) < K.W / 2 && v.speed > .5) struck++; } }
    for (const a of c.onRoad) if (!a.home) crossed.add(a);
    if (i % 60 === 0) for (const a of c.walkers) { looks++; if (a.speed > .4) going++; if (a.road) onRoad++; const n = houses.nearest(a.x, a.y, 15); if (n && within(a.x * 10, a.y * 10, n.line[4])) indoors++; }
  }
  const pc = (n, of) => +(n / of * 100).toFixed(1); console.log(`people at ${x},${y}:`, { near: c.list.length, cows: c.list.filter(a => a.kind === 'cow').length, 'walking %': pc(going, looks), 'on road %': pc(onRoad, looks), 'indoors %': pc(indoors, looks), crossed: crossed.size, 'struck %': +(struck / cars * 100).toFixed(3), 'traffic moving %': pc(moving, cars) });
  assert(pc(going, looks) > 60 && pc(indoors, looks) < 1 && crossed.size > 5 && struck / cars < .001 && pc(moving, cars) > 60);
}
{                                                             // ride straight at someone: they jump clear
  let hit = 0, n = 0; const none = new Traffic(STREET, 0, rnd);
  for (let k = 0; k < 40; k++) for (const v of [6, 13, 21, 28]) { const c = new Crowd({ man: [[13520, -1600, k * 9]], woman: [], cow: [] }, new Lines(20), none, 0, 1, rnd), me = { x: 1352 + (k % 5 - 2) * .2, y: -190, heading: 0, speed: v }; n++; for (let i = 0; i < 60 * 60 / v; i++) { me.y += v / 60; me.speed = v; c.update(1 / 60, me); if (c.bump(me)) { hit++; break; } } }
  console.log('ridden at', n, 'people, touched', hit); assert(hit === 0);
}
{                                                             // a cow planted in the lane: traffic stops or goes round, and she moves on in the end
  let struck = 0, waited = 0, longest = 0;
  for (let n = 0; n < 25; n++) {
    const t = new Traffic(city.roads, 1, rnd), at = { x: -160, y: 385, heading: 0, speed: 0 }; t.fill(at); const v = t.list[0]; if (!v) continue;
    const [x, y] = t.at(v, v.s + 30), c = new Crowd({ man: [], woman: [], cow: [[x * 10, y * 10, rnd() * 360]] }, new Lines(20), t, 0, 1, rnd), me = { ...at, x: x + 60 }; c.update(1 / 60, me); const cow = c.list[0]; if (!cow) continue;
    Object.assign(cow, { x, y, sit: n % 2 ? 1e9 : 0, down: n % 2, goal: null }); cow.timer = 1e9; cow.home = [x + v.hy * 6, y - v.hx * 6, 1, 0]; let still = 0;
    for (let i = 0; i < 3600 && t.list[0] === v; i++) { c.update(1 / 60, me); cow.road = c.lane(cow.x, cow.y); c.onRoad = cow.road ? [cow] : []; t.update(1 / 60, me, c.onRoad); const rx = cow.x - v.x, ry = cow.y - v.y, K = KINDS[v.kind]; if (v.speed < .3) { still += 1 / 60; longest = Math.max(longest, still); } else still = 0; if (Math.abs(rx * v.hx + ry * v.hy) < K.L / 2 + .2 && Math.abs(rx * v.hy - ry * v.hx) < K.W / 2 + .2 && v.speed > .6) struck++; }
    if (longest > 0) waited++;
  }
  console.log('cow in the lane:', { waited, 'longest wait s': +longest.toFixed(1), struck }); assert(waited > 0 && struck === 0 && longest < 40);
}
{                                                             // cows lie down on the road, get up when honked at, and never put their heads through a railing
  const t = new Traffic([[70, 0, -2000, 0, 2000]], 0, rnd), rail = new Lines(20); rail.add(6, -200, 6, 200, 0);
  const c = new Crowd({ man: [], woman: [], cow: [[45, 0, 90], [45, 300, 270], [48, -300, 0]] }, rail, t, 0, 1, rnd), me = { x: 30, y: 0, heading: 0, speed: 0 }; let low = 0, n = 0, out = -9;
  for (let i = 0; i < 60 * 900; i++) { c.update(1 / 60, me); for (const a of c.list) { n++; if (a.down === 1 && a.road) low++; if (!a.down) out = Math.max(out, a.x + a.hx * 1.45 * a.size); } }
  console.log('cows: lying on the road %', Math.round(low / n * 100), 'nose at the rail, m', +(6 - out).toFixed(2)); assert(low / n > .2 && out < 6.02);
  const a = c.list[0]; c.lie(a, 1e9); for (let i = 0; i < 60; i++) c.update(1 / 60, me); assert(a.down === 1 && !a.speed); a.nag = 8; for (let i = 0; i < 300; i++) c.update(1 / 60, me); assert(a.down === 0 && Math.hypot(a.x - a.bed[0], a.y - a.bed[1]) > .5, 'she gets up and moves');
}
console.log('people ok');

// ---------- the walk on the arcade's roof ----------
import { Upper, ROOF } from './site/upper.js';
{
  const ground = new Lines(20), up = new Upper([{ ax: 0, ay: 0, dx: 1, dy: 0, from: 0, to: 100, ramp: 20 }], ground), ride = (b, n, steer = 0) => { let top = 0, jump = 0; for (let i = 0; i < n; i++) { step(b, { throttle: 1, brake: 0, steer: 0 }, b.level > 1.9 ? up.walls : ground, true, 1 / 60); const h = up.height(b.x, b.y, b.level); jump = Math.max(jump, Math.abs(h - b.level)); b.level = h; top = Math.max(top, h); } return { top, jump }; };
  const at = (d, o, h, level = 0) => Object.assign(newBike(...up.spot(up.runs[0], d, o), h), { level });
  let b = at(10, 8, Math.PI / 2), r = ride(b, 900); assert(r.top === ROOF && r.jump < .2, 'the ramp climbs smoothly'); assert(b.level === ROOF && b.x < 61, 'and its end is closed');
  b = at(47.8, 8, 0, ROOF); ride(b, 400); assert(b.level === ROOF && b.y > -5.2 && b.y < .8, 'from the top one turns onto the roof, and its rail holds');
  b = at(47.8, 8, -Math.PI / 2, ROOF); r = ride(b, 500); assert(b.level === 0 && r.jump < .3, 'and rides down again');
  b = at(60, 2, Math.PI / 2, ROOF); ride(b, 1200); assert(b.level === ROOF && b.x < 100, 'the roof ends in a wall');
  b = at(10, 2, Math.PI / 2); assert.equal(ride(b, 600).top, 0, 'the walk below stays below');
  const line = { ax: 0, ay: 0, dx: 1, dy: 0, ramp: null }, two = new Upper([{ ...line, from: 0, to: 50 }, { ...line, from: 64, to: 120 }], new Lines(20), [{ ...line, from: 50, to: 64, inner: 2.2 }]);
  const cross = (o, level) => { const b = Object.assign(newBike(40, -o, Math.PI / 2), { level }); for (let i = 0; i < 700; i++) { step(b, { throttle: 1, brake: 0, steer: 0 }, two.walls, true, 1 / 60); b.level = two.height(b.x, b.y, b.level); } return b; };
  b = cross(3.6, ROOF); assert(b.x > 110 && b.level === ROOF, 'the bridge joins the two walks'); b = cross(.5, ROOF); assert(b.x < 50 && b.level === ROOF, 'beside the bridge the edge is closed'); assert.equal(two.height(57, -3.6, 0), 0, 'and the road runs under it');
  {                                                           // round a whole square tank, corners and all
    const S = 120, P = [[0, 0], [S, 0], [S, S], [0, S]], sides = P.map(([ax, ay], i) => { const [bx, by] = P[(i + 1) % 4]; return { ax, ay, dx: (bx - ax) / S, dy: (by - ay) / S, from: .2, to: S - (i % 2 ? 3.7 : .5), ramp: null }; });
    const all = new Upper(sides, new Lines(20), [], sides.map((r, i) => ({ x: P[(i + 1) % 4][0], y: P[(i + 1) % 4][1], dx: r.dx, dy: r.dy, back: S - r.to, prev: r, next: sides[(i + 1) % 4] }))), b = Object.assign(newBike(60, -2.5, Math.PI / 2), { level: ROOF }), goals = [[S + 2.5, -2.5], [S + 2.5, S + 2.5], [-2.5, S + 2.5], [-2.5, -2.5], [60, -2.5]]; let k = 0;
    for (let i = 0; i < 60 * 200 && k < 5; i++) { const [gx, gy] = goals[k]; if (Math.hypot(gx - b.x, gy - b.y) < 1.6) { k++; continue; } const turn = Math.atan2(gx - b.x, gy - b.y) - b.heading, e = Math.atan2(Math.sin(turn), Math.cos(turn)), near = Math.hypot(gx - b.x, gy - b.y) < 14; step(b, { throttle: b.speed < (near ? 2 : 8) ? .6 : 0, brake: b.speed > (near ? 2.6 : 9) ? .6 : 0, steer: Math.max(-1, Math.min(1, e * 3)) }, all.walls, true, 1 / 60); b.level = all.height(b.x, b.y, b.level); assert(b.level === ROOF, 'nobody falls off a corner'); }
    assert.equal(k, 5, 'the walk goes all the way round');
  }
  b = at(35, 14, 0); ride(b, 300); assert(b.level === 0 && b.y < -9, 'nobody rides into the side of the ramp');
}
{                                                             // the people file: every pose and level of detail is where the index says
  const { gunzipSync } = await import('node:zlib'), dir = new URL('./site/people/', import.meta.url), info = JSON.parse(readFileSync(new URL('people.json', dir))), bin = gunzipSync(readFileSync(new URL('people.bin.gz', dir))), frames = Object.values(info.clips).reduce((n, c) => n + c[1], 0);
  for (const [name, p] of Object.entries(info.people)) { assert(p.frames === frames && p.joints.length === 21 && p.anim + frames * 21 * 24 <= bin.length, name); for (const l of p.lods) { const ix = new Uint16Array(bin.buffer.slice(bin.byteOffset + l.ix, bin.byteOffset + l.ix + l.t * 6)); assert(ix.length === l.t * 3 && ix.every(i => i < l.n), name); } }
}
console.log('upper walk and people file ok');

{                                                             // how the ride feels: a tap is a nudge, both ways of holding settle, and a rail guides the bike
  const b = newBike(0, 0, 0), open = new Lines(20); b.speed = 10; const go = (n, steer) => { for (let i = 0; i < n; i++) step(b, { throttle: .3, brake: 0, steer }, open, true, 1 / 60); };
  go(6, 1); go(60, 0); const tap = b.heading; assert(tap > .01 && tap < .1 && Math.abs(b.steer) < .001, 'a tap turns a little'); go(60, 1); assert(b.heading - tap > .2);
  const rail = new Lines(20); rail.add(2, -50, 2, 500); const r = newBike(0, 0, .2); r.speed = 8; for (let i = 0; i < 180; i++) step(r, { throttle: .5, brake: 0, steer: 0 }, rail, true, 1 / 60); assert(r.speed > 6 && Math.abs(r.heading) < .06, 'a rail is followed, not ground against');
  const h = newBike(0, 0, 0); let top = 0; for (let i = 0; i < 90; i++) { step(h, { throttle: 0, brake: 0, steer: 0, hop: i === 0 }, open, true, 1 / 60); top = Math.max(top, h.height); } assert(top > .4 && h.height === 0, 'a hop leaves the ground and lands');
}
{                                                             // four gears: each change up lets the power go for a moment, and a closed throttle slows the bike
  const b = newBike(0, 0, 0), open = new Lines(20); let ups = 0, was = 0, cut = 0; for (let i = 0; i < 1500; i++) { const v = b.speed; step(b, { throttle: 1, brake: 0, steer: 0, sprint: true }, open, true, 1 / 60); if (b.gear > was) { ups++; was = b.gear; } if (b.shift > .02 && b.shift < .18 && b.speed - v < .05) cut++; } assert(ups === 3 && b.gear === 3 && cut > 9);
  const v = b.speed; for (let i = 0; i < 60; i++) step(b, { throttle: 0, brake: 0, steer: 0 }, open, true, 1 / 60); assert(v - b.speed > 1.2 && v - b.speed < 2.4, 'engine braking'); for (let i = 0; i < 400; i++) step(b, { throttle: 0, brake: 1, steer: 0 }, open, true, 1 / 60); assert(b.gear === 0 && b.speed === 0);
  const lean = brake => { const c = newBike(0, 0, 0); c.speed = 15; for (let i = 0; i < 40; i++) step(c, { throttle: 0, brake, steer: 1 }, open, true, 1 / 60); return c.lean; }; assert(lean(0) > .4 && lean(0) < .7 && lean(1) < lean(0), 'leans into a bend');
}
{ const b = newBike(0, 0, 0); for (let i = 0; i < 1800; i++) step(b, { throttle: 1, brake: 0, steer: 0 }, new Lines(20), true, 1 / 60); assert(b.speed > 26 && b.speed < 30, 'the bike reaches 100 without Shift'); }
{                                                             // the bike's own behaviour: power comes in gradually, two brakes, balance, a wheel that locks, revs
  const open = new Lines(20), at = v => Object.assign(newBike(0, 0, 0), { speed: v, gear: v > 15 ? 3 : v > 10 ? 2 : v > 5 ? 1 : 0 }), run = (b, input, n) => { const log = []; for (let i = 0; i < n; i++) { step(b, { throttle: 0, brake: 0, steer: 0, ...input }, open, true, 1 / 60); log.push({ ...b }); } return log; };
  const off = run(at(0), { throttle: 1 }, 60); assert(off[9].speed < off[59].speed / 10 && off[59].speed > 3, 'it gathers speed');
  const stop = run(at(16), { brake: 1 }, 40), first = 16 - stop[2].speed, later = stop[30].speed - stop[33].speed; assert(first > .1 && later > first * 1.7, 'the back brake bites first, the front does the work'); assert(stop[35].locked && stop[35].back < stop[35].roll - 1, 'the back wheel stops turning'); assert(stop[35].pitch < -.05, 'the fork dives');
  const hit = at(10); hit.nx = 1; assert(!crash(hit, 5)); const shaken = run(hit, { throttle: .3 }, 150), most = Math.max(...shaken.map(b => Math.abs(b.lean))); assert(most > .08 && most < .4 && Math.abs(shaken.at(-1).lean) < .01, `thrown off balance and caught: ${most}`);
  const pull = run(at(0), { throttle: 1 }, 500), up = pull.findIndex(b => b.gear === 1); assert(pull[up].rpm > 5500 && Math.min(...pull.slice(up, up + 30).map(b => b.rpm)) < pull[up].rpm - 1500 && pull.every(b => b.rpm < 7500), 'revs climb, and drop at each change up');
}
console.log('ride ok');

// ---------- off the bike ----------
import { AFLOAT, Foot, WALK, RUN } from './site/foot.js';
{                                                             // water to the north of a stepped edge from (0,0) to (60,0): ground at y < 0
  const edge = [0, 0, 60, 0], walls = new Lines(20); walls.add(...edge); walls.add(0, -20, 60, -20); const up = new Upper([], walls), f = new Foot(walls, up, [edge]), b = { ...newBike(30, -6, 0), level: 0 };
  const go = (p, way, run, n) => { for (let i = 0; i < n; i++) f.step(p, way, run, b, 1 / 60); return p; }, stand = (x, y) => ({ ...f.off(b), x, y });
  { const g = new Foot(walls, up, [edge], [[[0, 0], [60, 0], [60, 12], [0, 12]]]), s = { ...g.off(b), x: 20, y: 6, h: AFLOAT, swim: true }; for (let i = 0; i < 1500; i++) g.step(s, [0, 1], true, null, 1 / 60); assert(s.swim && s.y > 11 && s.y <= 12, 'a swimmer stays in the water'); }
  let p = f.off(b); assert(Math.abs(p.x - 29.15) < .01 && p.y === -6, 'gets off on the left');
  p = go(stand(20, -6), [0, 1], false, 60); assert(Math.abs(p.y + 6 - WALK) < .35, 'walks'); p = go(stand(20, -6), [0, 1], true, 900); assert(p.swim && p.y > 15 && Math.abs(p.h - AFLOAT) < .01 && !f.jump(p), 'down the steps, and swims off the last one'); p.y = 6;
  assert(Math.abs(go(p, [0, -1], false, 900).h) < .001 && !p.swim && p.y > -19.8 && p.y < -8, 'and out again'); go(p, [0, -1], true, 600); assert(p.y > -19.72, 'other walls still hold');
  p = go(stand(30, -10), [0, 1], true, 90); assert(Math.hypot(p.x - 30, p.y + 6) > .9, 'nobody walks through the parked bike'); assert(p.speed > 3 && RUN > WALK);
  let s = f.seat(stand(10, -.9), [], []); assert(s.clip === 'step' && s.y < 0 && Math.abs(s.heading) < 1e-9, 'sits on the top step, facing the water'); assert(f.seat(stand(10, -.9), [], [s]).x !== s.x, 'beside someone, not in their lap');
  s = f.seat(stand(10, -8), [[10, -9, 0, 0]], []); assert(s.clip === 'bench'); assert.equal(f.seat(stand(10, -12), [], []).clip, 'floor'); assert.equal(f.seat({ ...stand(10, 3), h: -1 }, [], []).clip, 'pray');
  p = stand(10, -8); p.sit = s; go(p, [0, 0], false, 60); assert(p.sit); go(p, [0, -1], false, 5); assert(!p.sit, 'a step stands you up');
  { // a bench is solid from every side, and a seat on it is left by the front
    const w = new Lines(20); w.add(0, -20, 60, -20); bench(w, 30, -12, .6); const g = new Foot(w, up, [edge]), c = Math.cos(.6), d = Math.sin(.6), deep = p => Math.min(.86 - Math.abs((p.x - 30) * c + (p.y + 12) * d), .44 - ((p.y + 12) * c - (p.x - 30) * d), (p.y + 12) * c - (p.x - 30) * d + .18);
    for (let k = 0; k < 24; k++) { const a = k / 24 * 2 * Math.PI, q = { ...g.off(b), x: 30 + Math.sin(a) * 2, y: -12 + Math.cos(a) * 2 }; for (let i = 0; i < 120; i++) { g.step(q, [-Math.sin(a), -Math.cos(a)], k % 2, null, 1 / 60); assert(deep(q) < -.2, 'into a bench'); } }
    const q = { ...g.off(b), x: 31, y: -10.6 }; q.sit = g.seat(q, [[30, -12, 0, .6]], []); for (let i = 0; i < 60; i++) g.step(q, [0, 0], false, null, 1 / 60); assert(q.sit.clip === 'bench' && deep(q) > 0); q.sit = null; for (let i = 0; i < 60; i++) g.step(q, [0, 0], false, null, 1 / 60); assert(deep(q) < -.25 && (q.y + 12) * c - (q.x - 30) * d > .7, 'stands up in front of it');
  }
}
{                                                             // people: they look round at the horn, shout after a near miss, and greet someone on foot
  const none = new Traffic(STREET, 0, rnd), one = (dx, dy) => new Crowd({ man: [[13520 + dx * 10, -1600 + dy * 10, 0]], woman: [], cow: [] }, new Lines(20), none, 0, 1, rnd), me = { x: 1352, y: -160, heading: 0, speed: 0 };
  let c = one(6, 5); c.update(1 / 60, me); c.honked(me); for (let i = 0; i < 60; i++) c.update(1 / 60, me); const a = c.list[0], d = Math.hypot(me.x - a.x, me.y - a.y); assert((a.hx * (me.x - a.x) + a.hy * (me.y - a.y)) / d > .95, 'turns to look');
  c = one(0, 9); const run = { ...me, speed: 12 }; for (let i = 0; i < 150; i++) { run.y += .2; c.update(1 / 60, run); } assert(c.cries.some(x => x.why === 'near'), 'shouts after jumping aside');
  let met = 0; for (let k = 0; k < 40; k++) { c = one(1, 2); for (let i = 0; i < 400; i++) c.update(1 / 60, { ...me, foot: true }); met += c.cries.filter(x => x.why === 'ram').length; } assert(met > 8 && met < 36, 'some say Ram Ram');
}
{                                                             // dogs: some run barking beside a passing bike, never under it, do not give up while you ride or stop, and go home once you get off
  const none = new Traffic(STREET, 0, rnd); let chases = 0, barks = 0, near = 9;
  for (let k = 0; k < 40; k++) { const c = new Crowd({ man: [], woman: [], cow: [], dog: [[13520 + 45, -1600, k * 20]] }, new Lines(20), none, 0, 1, rnd), me = { x: 1352, y: -185, heading: 0, speed: 8 }; let ran = false; for (let i = 0; i < 2700; i++) { c.update(1 / 60, me); if (i < 420) me.y += me.speed / 60; else me.speed = 0; const a = c.list[0]; if (!a) break; if (ran && i < 900) assert(a.chase > 0, 'keeps chasing'); if (i === 899 && ran) assert(Math.hypot(a.x - me.x, a.y - me.y) < 4, 'waits beside you'); if (i === 900) me.foot = true; a.rest = Math.min(a.rest, ran ? 99 : 0); if (a.chase > 0) { ran = true; near = Math.min(near, Math.hypot(a.x - me.x, a.y - me.y)); } } if (ran) { chases++; const [a] = [...c.cells.values()].flat(); assert(Math.hypot(a.x - a.home[0], a.y - a.home[1]) < 12, 'goes home'); } barks += c.cries.filter(x => x.why === 'bark').length; }
  console.log('dogs:', { chases, barks, near: +near.toFixed(2) }); assert(chases > 5 && barks > chases && near > .9);
}
{                                                             // walking the road over the water, past a bank with steps, never throws anyone back to the bank
  const { CAUSEWAY } = await import('./site/plots.js'), [[ax, ay], [bx, by]] = CAUSEWAY[0], walls = new Lines(20), f = new Foot(walls, new Upper([], walls), [[-70, 121, -10, 121]]), p = { x: ax, y: ay, h: 0, level: 0, heading: 0, speed: 0, cycle: 0, sit: null }, l = Math.hypot(bx - ax, by - ay), go = [(bx - ax) / l, (by - ay) / l];
  for (let i = 0; i < 2600 && p.y > by; i++) { const x = p.x, y = p.y; f.step(p, go, true, null, 1 / 60); assert(Math.hypot(p.x - x, p.y - y) < .2, `thrown at ${x}, ${y}`); } assert(p.y <= by, 'walked across');
}
console.log('on foot ok');

{                                                             // the Thar and the Alto: pulls to about 100, brakes, reverses, grips in bends, follows walls and never goes through one
  const { drive, room, RATIOS } = await import('./site/thar.js'), open = new Lines(20); for (const alto of [false, true]) { const car = (x = 0, y = 0, h = 0, speed = 0) => Object.assign(newBike(x, y, h), { car: true, alto, speed }), go = (b, n, input, walls = open) => { let knock = 0; for (let i = 0; i < n; i++) knock = Math.max(knock, drive(b, { throttle: 0, brake: 0, steer: 0, back: input.brake > 0, ...input }, walls, true, 1 / 60)); return knock; };
  let b = car(); go(b, 360, { throttle: 1 }); assert(b.speed > 13 && b.speed < 22, 'sixty in about six seconds'); go(b, 3000, { throttle: 1 }); assert(b.speed > 24 && b.speed < 29 && b.gear === 4); go(b, 400, { brake: 1 }); assert(b.speed < 0 && b.speed >= -5.5, 'then reverses'); go(b, 120, { throttle: 1 }); assert(b.speed > 0, 'and drives off again');
  for (const v of [5, 12, 25]) { b = car(0, 0, 0, v); let most = 0; for (let i = 0; i < 90; i++) { const h = b.heading, sp = b.speed; go(b, 1, { throttle: .4, steer: 1 }); most = Math.max(most, (b.heading - h) * 60 * sp); } assert(b.heading > .15 && most < 7.6, `grip at ${v}`); }
  const wall = new Lines(20); wall.add(-60, 30, 60, 30); for (const h of [0, .4, -.8, 1.3]) for (const v of [6, 27]) { b = car(0, 20, h, v); const knock = go(b, 240, { throttle: 1 }, wall); assert(knock > 0 && [1.7, 0, -1.7].every(o => b.y + Math.cos(b.heading) * o < 30.1), `held by the wall at ${h}, ${v}`); }
  b = car(0, 28, 1.35, 10); go(b, 90, { throttle: .5 }, wall); assert(b.speed > 6 && b.x > 10, 'slides along it'); assert(room(wall, 0, 10, 0) && !room(wall, 0, 28.5, 0)); assert(RATIOS.length === 5);
  const back = car(0, 25, Math.PI, 0); go(back, 300, { brake: 1 }, wall); assert(back.y < 28.4 && Math.abs(back.speed) < 1, 'backing into it stops too'); }
}
{                                                             // jumping, the outside of the bridge rail, getting in and out, and where vehicles are parked
  const { offBridge, onDeck } = await import('./site/plots.js'), { Boarding, SEAT, spot } = await import('./site/board.js'), { parkings } = await import('./site/lot.js'), none = new Lines(20), f = new Foot(none, new Upper([], none), []), man = (x, y, heading = 0) => ({ x, y, h: null, level: 0, heading, speed: 0, cycle: 0, sit: null });
  let p = man(500, 0); f.step(p, [0, 0], false, null, 1 / 60); assert(f.jump(p) && !f.jump(p), 'no second jump in the air'); let top = 0, n = 0; while (p.air && n < 200) { f.step(p, [0, 0], false, null, 1 / 60); top = Math.max(top, p.h); n++; } assert(top > .5 && top < .8 && n > 30 && n < 55 && Math.abs(p.h) < .01 && p.land > 0, `jump ${top} m, ${n} frames`);
  const { from: [ax, ay], to: [bx, by], half } = BRIDGE, l = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / l, uy = (by - ay) / l, at = (u, o) => [ax + ux * u + uy * o, ay + uy * u - ux * o], rails = new Lines(20); for (const s of [-1, 1]) rails.add(...at(0, s * half), ...at(l, s * half)); const g = new Foot(rails, new Upper([], rails), []); let high = 0, over = 0;
  for (const o of [-6, -4.6, -4, -3.5, 0, 2, 3.5, 4, 4.6, 6]) for (const a of [-.7, -.3, 0, .3, .7]) for (const u of [-3, 6, l + 3]) { p = man(...at(u, u === 6 && Math.abs(o) < 4 ? Math.sign(o || 1) * 4.6 : o)); const dir = u > l ? -1 : 1, c = Math.cos(a), s = Math.sin(a), go = [dir * (ux * c + uy * s), dir * (uy * c - ux * s)]; for (let i = 0; i < 500; i++) { g.step(p, go, true, null, 1 / 60); if (i % 90 === 30) g.jump(p); const side = offBridge(p.x, p.y); if (side !== null && !p.air && !onDeck(p.x, p.y)) { if (Math.abs(side) > half) high = Math.max(high, p.h); else over = Math.max(over, p.h); } } }
  assert(high < .35 && over > 1.3, `beside the bridge ${high}, on it ${over}`);
  for (const [car, alto] of [[true, false], [true, true], [false, false]]) for (const turn of [0, 1.9]) for (const [r, u] of [[-1.9, 0], [1.9, 0], [0, 2.9], [0, -2.9], [-1.6, -2.2]]) {
    const v = { x: 500, y: 0, heading: turn, level: 0, car, alto }, q = man(...spot(v, [r, u])); f.step(q, [0, 0], false, null, 1 / 60); const m = new Boarding(q, v), stages = new Set(); let done = false, i = 0; for (; i < 600 && !done; i++) { done = m.step(1 / 60, f, [v], false); stages.add(m.stage); }
    const [sx, sy] = spot(v, SEAT(v).seat), jumpy = m.all; assert(done && jumpy < 8 && Math.hypot(q.x - sx, q.y - sy) < .02 && Math.abs(q.h - SEAT(v).seat[2]) < .02 && stages.has('open') && (!car || v.open === 0), `in from ${r},${u}: ${done} ${jumpy}`);
    const to = f.off(v), end = { x: to.x, y: to.y, h: 0, heading: 0 }, out = new Boarding(to, v, end); done = false; for (i = 0; i < 200 && !done; i++) done = out.step(1 / 60, f, [v], false); assert(done && Math.hypot(to.x - end.x, to.y - end.y) < .01 && to.h < .01 && !to.clip, 'and out again');
  }
  const lots = parkings(new Traffic(city.roads, 0), walls, () => true); assert(lots.filter(v => v.car).length >= 5 && lots.filter(v => !v.car).length >= 4 && lots.filter(v => v.alto).length >= 2, `${lots.length} parked`);
}
{                                                             // the bridge to the temple can be walked from end to end over the bathing steps, both ways
  const { from: [ax, ay], to: [bx, by] } = BRIDGE, l = Math.hypot(bx - ax, by - ay), none = new Lines(20), f = new Foot(none, new Upper([], none), [[37, 239, -15, 248], [218, 211, 44, 239]]);
  for (const [x, y, k] of [[ax, ay, 1], [bx, by, -1]]) { const p = { x, y, h: null, level: 0, heading: 0, speed: 0, cycle: 0, sit: null }, go = [k * (bx - ax) / l, k * (by - ay) / l]; p.heading = Math.atan2(...go); let hop = 0; for (let i = 0; i < 360; i++) { const X = p.x, Y = p.y; f.step(p, go, true, null, 1 / 60); hop = Math.max(hop, Math.hypot(p.x - X, p.y - Y)); } assert(hop < .1 && (p.x - x) * go[0] + (p.y - y) * go[1] > 25, `over the bridge: ${hop}`); }
}
{                                                             // car engines: loops repeat without a click and stay in range, neighbours blend evenly, and the revs climb, drop at a change and settle
  const { render, blend, ALTO, THAR, RATE } = await import('./site/engine.js'), { drive } = await import('./site/thar.js'), open = new Lines(20);
  for (const car of [ALTO, THAR]) { for (const load of [0, 1]) for (const rpm of [car.steps[0], car.steps.at(-1)]) { const { data: d, rpm: real } = render(car, rpm, load, RATE); let most = 0, step = 0; for (let i = 1; i < d.length; i++) { most = Math.max(most, Math.abs(d[i])); step = Math.max(step, Math.abs(d[i] - d[i - 1])); } assert(most > .2 && most < 1 && Math.abs(d[0] - d.at(-1)) <= step && Math.abs(real / rpm - 1) < .01, `loop ${rpm}: ${most}`); }
    for (const r of [0, 900, 2000, 9999]) assert(Math.abs(blend(car.steps, r).reduce((s, v) => s + v * v, 0) - 1) < 1e-6); }
  for (const alto of [false, true]) { const car = alto ? ALTO : THAR, b = Object.assign(newBike(0, 0, 0), { car: true, alto }), go = (n, throttle, brake = 0) => [...Array(n)].map(() => { drive(b, { throttle, brake, steer: 0 }, open, true, 1 / 60); return [b.rpm, b.gear]; }); go(90, 0); assert(Math.abs(b.rpm - car.idle) < 20, 'idles');
    const pull = go(600, 1), up = pull.findIndex(p => p[1] === 1); assert(pull[up][0] > car.top * .8 && pull[up + 15][0] < pull[up][0] * .75 && pull.every(p => p[0] <= car.top * 1.03), 'changes up'); go(600, 0, 1); assert(Math.abs(b.rpm - car.idle) < 20, 'back to idling'); }
}
console.log('car engines ok');
console.log('thar, alto, jump, bridge rail, boarding and parking ok');
import { Mission, TIME, LAMPS } from './site/mission.js';
{                                                             // the mission: two stops, then five lamps in the water, before time runs out
  const m = new Mission([0, 0], [100, 0], [50, 50]), at = (x, y, more) => ({ x, y, speed: 0, level: 0, ...more }), foot = at(52, 50, { h: -.8 });
  assert(!m.on && m.update(1, at(0, 0)) === null); m.start(); m.update(TIME * 2, at(30, 0)); assert(m.on && m.left === TIME, 'the clock waits for the first stop');
  assert(!m.update(.1, at(0, 0, { speed: 9 })) && !m.update(.1, at(0, 0, { level: 3 }))); assert.equal(m.update(.1, at(1, 1)), 'got'); assert(!m.ready(foot)); assert.equal(m.update(.1, at(100, 1)), 'got');
  assert(!m.ready(null) && !m.ready({ ...foot, h: 0 }) && !m.ready({ ...foot, x: 90 }) && m.ready(foot)); for (let i = 1; i < LAMPS; i++) assert.equal(m.float(), 'lit'); assert.equal(m.float(), 'won'); assert(!m.on && m.won && !m.ready(foot));
  m.start(); assert(m.lit === 0 && !m.won); m.update(.1, at(0, 0)); assert.equal(m.update(TIME, at(9, 9)), 'late'); assert(!m.on && !m.won && m.note > 0);
}
console.log('mission ok');
{                                                             // runs from place to place: stops need a stop, gates do not, lifts need a vehicle, the clock starts at the first place
  const { Run } = await import('./site/mission.js'), at = (x, speed = 0, more) => ({ x, y: 0, speed, level: 0, ...more }), who = { x: 0, y: 0 };
  const lap = new Run('lap', 'Lap', '', [{ at: [0, 0], pass: true }, { at: [100, 0], pass: true }], 10, 50); lap.start(); assert(!lap.update(5, at(50, 20)) && lap.left === 10); assert.equal(lap.update(.1, at(5, 20)), 'got'); assert.equal(lap.update(2, at(95, 25)), 'won'); assert(Math.abs(lap.time - 2) < 1e-9 && !lap.on);
  lap.start(); lap.update(.1, at(0, 9)); assert.equal(lap.update(11, at(50, 9)), 'late'); assert(!lap.on && !lap.won);
  const lift = new Run('lift', 'Lift', '', [{ pick: true, who }, { at: [90, 0], drop: true }], 0, 20); lift.start(); assert(!lift.update(.1, at(1, 0, { foot: true })) && !lift.update(.1, at(1, 5))); who.x = 7; assert(!lift.update(.1, at(1)), 'they moved'); assert.equal(lift.update(.1, at(6)), 'got'); assert(!lift.update(500, at(90, 9)), 'no hurry'); assert.equal(lift.update(.1, at(88)), 'won');
}
{                                                             // coins and best times last, and a spoilt or missing save does no harm
  const { Purse, SHOP } = await import('./site/save.js'), box = {}, store = { getItem: k => box[k] ?? null, setItem: (k, v) => { box[k] = v; } }, p = new Purse(store);
  assert(p.coins === 0 && !p.take('flag')); p.earn(130); assert(p.beat('lap', 200.2) && !p.beat('lap', 240) && p.beat('lap', 150)); assert(p.take('flag') && p.flag && p.coins === 30 && p.take('flag') && !p.flag && p.coins === 30, 'paid for once');
  const q = new Purse(store); assert(q.coins === 30 && q.best.lap === 150 && q.owned.has('flag') && !q.flag); for (const bad of ['{', 'null', '7', '{"coins":-4,"owned":"x","paint":"flag","best":{"<b>":3,"lap":"a"}}', '{"coins":1e999,"owned":["gold2"]}']) { box.bikekkr = bad; const r = new Purse(store); assert(r.coins === 0 && !Object.keys(r.best).length && r.owned.size === 0, bad); }
  box.bikekkr = '{"coins":5,"owned":["red","white","gold","flag"],"flag":true}'; for (let i = 0; i < 2; i++) { const r = new Purse(store); assert(r.coins === 215 && r.flag && r.owned.size === 1, 'car paints are paid back once'); } assert(new Purse(null).earn(5) === 5); assert(SHOP.length === 1);
}
{                                                             // who can be spoken to, a lift follows you, and the mela stands on open ground
  const { nearest, say, LINES, ASK, THANKS } = await import('./site/talk.js'), man = { kind: 'man', x: 1, y: 0, run: 0 }; assert(nearest([{ kind: 'cow', x: .5, y: 0 }, man, { kind: 'woman', x: 2, y: 0 }], { x: 0, y: 0 }, 2.6) === man && !nearest([man], { x: 9, y: 0 }, 2.6)); for (const g of [LINES, ASK, THANKS]) for (const k of ['man', 'woman']) for (const r of [0, .5, .999]) assert(say(g, k, () => r).hindi);
  const { fair, atFair, FEST } = await import('./site/plots.js'), t = new Traffic(city.roads, 0); for (let u = FEST.long[0]; u <= FEST.long[1]; u += 4) for (const v of [FEST.wide[0], 0, FEST.wide[1]]) { const [x, y] = fair(u, v), n = t.lines.nearest(x, y, 40); assert(atFair(x, y, .1) && !(n && n.d < n.line[4].w / 2 + 1), `the mela is on the road at ${u}, ${v}`); }
  const c = new Crowd({}, new Lines(20), t, 0), a = c.settle({ kind: 'man', x: 300, y: 240, heading: 0 }), me = { x: 312, y: 240, heading: 0, speed: 0, foot: true, level: 0 }; a.follow = true; for (let i = 0; i < 900; i++) c.update(1 / 60, me); assert(Math.hypot(a.x - me.x, a.y - me.y) < 2.6, 'comes along'); c.leave(a); for (let i = 0; i < 60; i++) c.update(1 / 60, me); assert(!c.list.includes(a));
  console.log('runs, purse, talk and mela ok');
}

import { Boat, DOCK, TOUR, berthed } from './site/boat.js';
{                                                             // the boat: gathers way slowly, glides on, slides outwards in a bend, bounces off the bank, and the tour gets round without touching anything
  const none = { throttle: 0, steer: 0 }, go = (b, input, seconds) => { let knock = 0; for (let i = 0; i < seconds * 60; i++) knock = Math.max(knock, b.step(input, 1 / 60)); return knock; }, ahead = { throttle: 1, steer: 0 };
  let b = new Boat([]); go(b, none, 5); assert(b.moored && b.home === 0 && Math.abs(b.roll) < .1, 'lies still at the jetty, rocking'); go(b, ahead, 1); assert(b.u > .3 && b.u < 1.6); go(b, ahead, 25); const cruise = b.u; assert(cruise > 5.4 && cruise < 6.6); go(b, { ...ahead, full: true }, 20); assert(b.u > 7.3 && b.u < 8.5);
  go(b, none, 2); assert(b.u > 2.2, 'glides on without power'); go(b, none, 40); assert(b.u < .3); go(b, { throttle: -1, steer: 0 }, 10); assert(b.u < -1 && b.u > -5);
  b = new Boat([]); go(b, ahead, 15); const h = b.heading; go(b, { throttle: 1, steer: 1 }, 5); assert(b.heading - h > .9 && b.v < -.15 && b.roll < -.02, 'turns right, slides and leans out to the left'); for (const dt of [.004, .05, .1]) { const q = new Boat([]); for (let i = 0; i < 20 / dt; i++) q.step({ throttle: 1, steer: Math.sin(i * dt), full: true }, dt); assert(Number.isFinite(q.x) && q.speed < 9 && Math.abs(q.roll) < .3 && Math.abs(q.pitch) < .3); }
  b = new Boat([[-1000, 150, 1000, 150, 1.2]]); Object.assign(b, { x: 0, y: 190, heading: Math.PI - .5 }); let least = 1e9; for (let i = 0; i < 3000; i++) { b.step({ ...ahead, full: true }, 1 / 60); least = Math.min(least, b.y); } assert(least > 150.5, 'the bank holds');
  const flat = city.water.map(w => w.reduce((p, v, i) => (i % 2 ? p.at(-1).push(v / 10) : p.push([v / 10]), p), [])).find(p => p.length > 50), banks = flat.map((p, i) => [...p, ...flat[(i + 1) % flat.length], 9.3]);
  b = new Boat(banks.map(e => Math.hypot((e[0] + e[2]) / 2 - 36, (e[1] + e[3]) / 2 - 199) < 42 ? [...e.slice(0, 4), 1.2] : e), berthed); go(b, ahead, 12); assert(b.home > 30, 'nothing in the way straight out'); b.moor(); b.leg = 0; let t = 0, hits = 0, top = 0; while (b.leg >= 0 && t < 900) { const input = b.guide(); if (!input) break; hits += b.step(input, 1 / 60) > 0; top = Math.max(top, b.speed); t += 1 / 60; }
  console.log('boat tour:', { minutes: +(t / 60).toFixed(1), hits, top: +top.toFixed(1), 'from the jetty': +b.home.toFixed(1) }); assert(hits === 0 && b.home < 9 && t < 600 && t > 200);
}
import { Ripples } from './site/ripples.js';
{                                                             // a boat at 5 m/s: waves trail it in a V, none run ahead, nothing blows up, and the water settles once it has gone
  const r = new Ripples(), at = (x, y) => Math.abs(r.h[(Math.floor(y / r.cell) & 255) * 256 + (Math.floor(x / r.cell) & 255)]), most = () => r.h.reduce((m, h) => Math.max(m, Math.abs(h)), 0); let y = 0;
  for (let i = 0; i < 600; i++) { y += 5 / 60; r.move(0, y); r.push('boat', [[0, y, .8, .3], [0, y + 1.5, .6, .25]]); r.froth(0, y - 2, .5, .3); r.update(1 / 60); }
  let wake = 0, wide = 0; for (let x = 1.5; x < 5; x += .2) wake = Math.max(wake, at(x, y - 8)); for (let x = 7; x < 15; x += .2) wide = Math.max(wide, at(x, y - 8), at(x - 7, y + 6)); assert(wake > .015 && wake < .3 && wide < wake / 5, 'a V behind, calm outside it'); assert(r.foam[(Math.floor((y - 5) / r.cell) & 255) * 256] > .2);
  r.push('boat', []); for (let i = 0; i < 1000; i++) { r.quiet = 0; r.update(1 / 60); } assert(most() < .01, 'settles'); r.move(500, 500); assert(most() === 0); r.push('far', [[0, 0, 1, 1]]); assert(most() === 0, 'nothing outside the square');
}
assert(!city.places.some(([n]) => /san+ihit|gurd?u?d?wara/i.test(n)) && !city.buildings.some(b => b[0] === 2) && city.water.length === 2);
console.log('boat ok');
{ // the crowd: one look always gives one person, few are dressed alike, nobody carries two big things, and every habit fades in and out
  const { outfit, habit, PARTS } = await import('./site/motion.js'), all = ['boy', 'clerk', 'kurta', 'farmer', 'elder', 'girl', 'mother', 'granny'].flatMap(n => [...Array(200)].map((_, i) => [n, outfit(n, i / 200)]));
  assert.deepEqual(outfit('clerk', .37), outfit('clerk', .37)); assert(new Set(all.map(([n, o]) => [n, o.luck.toFixed(2), o.worn, o.build.toFixed(1)].join())).size > 1200, 'people look alike'); assert(all.every(([, o]) => [PARTS.bag, PARTS.backpack, PARTS.gamcha].filter(p => o.worn & p).length < 2 && o.luck > 0 && o.luck < 1 && Math.abs(o.build) <= 1), 'one big thing each'); assert(outfit('police', .2).worn === 0, 'police carry no bags');
  for (const h of [0, .3, .99]) { let last = habit('clerk', h, 0)[1]; for (let t = 0; t < 120; t += 1 / 30) { const [, k] = habit('clerk', h, t); assert(k >= 0 && k <= 1 && Math.abs(k - last) < .08, 'a habit jumps'); last = k; } }
  { const { stepping } = await import('./site/motion.js'); let last = 0; for (let v = 0; v < 2; v += .01) { const s = stepping(v); assert(s >= last - 1e-9 && s - last < .04 && s <= 1, 'steps grow smoothly with speed'); last = s; } assert(stepping(0) === 0 && last === 1); }
  console.log('crowd variety ok');
}
{                                                             // clips filled in between their poses: the old poses stay, the loop closes, no jump is larger than before
  const { finer, moment, ROUND } = await import('./site/motion.js'), out = []; finer([0, 1, 0, -1], 1, 4, 4, x => x, (i, c, x) => { out[i] = x; });
  assert(out.length === 17 && [0, 1, 0, -1, 0].every((v, i) => Math.abs(out[i * 4] - v) < .01)); assert(Math.max(...out.slice(1).map((v, i) => Math.abs(v - out[i]))) < .35);
  let was = moment(0); for (let t = .02; t < ROUND - .02; t += .02) { const m = moment(t); assert(m.lap >= 0 && m.lap < 1 && m.hail >= 0 && m.hail <= 1 && m.turn >= was.turn - 1e-9 && m.turn - was.turn < .06); was = m; } assert(Math.abs(was.turn - 2 * Math.PI) < .01);      // the priests turn once round to all four sides, smoothly
  console.log('aarti and smooth clips ok');
}
{                                                             // the police: slow riders are left alone; a fast one is chased, caught when he stops, and lost when he gets far enough away; the jeep never goes through a wall
  const { Police, FAST } = await import('./site/police.js'), { COPS, say } = await import('./site/talk.js'), all = () => true, run = (p, me, speed, seconds, each = () => {}) => { const news = []; for (let i = 0; i < seconds * 60; i++) { me.speed = speed; me.y += speed / 60; const n = p.update(1 / 60, me); if (n) news.push(n); each(); } return news; };
  assert(run(new Police(new Lines(20), all), { x: 0, y: 0 }, FAST - 1, 90).length === 0, 'inside the limit nobody comes');
  let p = new Police(new Lines(20), all), me = { x: 0, y: 0 }; assert(run(p, me, FAST + 2, 12)[0] === 'chase' && p.units[0].siren); let least = 99; const got = run(p, me, 0, 9, () => { least = Math.min(least, me.y - p.units[0].y); }); assert(got.at(-1) === 'caught' && least > 5 && least < 11, `stops behind him: ${got} ${least}`); assert(!p.on, 'a warning, and it is over');
  assert(!p.stars && !p.units[0].siren && run(p, me, FAST + 3, 15).length === 0, 'left alone for a while'); 
  p = new Police(new Lines(20), all); me = { x: 0, y: 0 }; assert(run(p, me, 28, 60).includes('lost'), 'flat out he gets away');
  p = new Police(new Lines(20), all); me = { x: 0, y: 0 }; assert(run(p, me, FAST + .3, 60).includes('caught'), 'at 80 they box him in');
  const gap = new Lines(20); gap.add(-9, 600, -.7, 600); gap.add(.7, 600, 9, 600); p = new Police(gap, all); me = { x: 0, y: 0 }; let through = 0; const news = run(p, me, FAST + 2, 45, () => { if (p.stars) for (const u of p.units) if (Math.abs(u.y - 600) < .5) through++; }); assert(news[0] === 'chase' && !through && p.units[0].y < 599, `a gap for a bike stops a jeep: ${news} ${through}`);
  p = new Police(new Lines(20), all); me = { x: 0, y: 0 }; run(p, me, FAST + 2, 12); me.x += 400; run(p, me, 0, 1); assert(!p.stars && !p.units.length, 'gone when the player lands elsewhere'); for (const k of Object.keys(COPS)) assert(say(COPS, k).hindi);
  console.log('police ok');
}
{                                                             // every sound the game asks for is there
  const names = readFileSync('site/ambience.js', 'utf8').split('\n').slice(1, 3).join().match(/(?<=')\w+(?=')/g); assert(names.length > 35); for (const k of names) assert(readFileSync(`site/sounds/${k}.mp3`).length > 500, k);
  const { LINES, COPS } = await import('./site/talk.js'); for (const k of Object.values({ ...LINES, ...COPS }).flatMap(Object.keys)) assert(readFileSync(`site/sounds/${k}.mp3`).length > 5000, k);
  console.log('sounds ok');
}
{                                                             // Hindi: every line the guide speaks has a sound and matches the screen; a friend's challenge survives the link and nothing else does
  const { HI, t, speak } = await import('./site/lang.js'), { GUIDE } = await import('./site/talk.js'), { Mission, Run, dare, link } = await import('./site/mission.js'), { existsSync } = await import('node:fs');
  for (const k of Object.keys(GUIDE)) assert(existsSync(`site/sounds/${k}.mp3`), k); for (const [, , words] of TOUR) assert(!words || Object.values(GUIDE).some(l => l[2] === words), words);
  for (const [en, hi] of Object.entries(HI)) assert.deepEqual((en.match(/\{\d\}/g) ?? []).sort(), (hi.match(/\{\d\}/g) ?? []).sort(), en); for (const [n] of city.places) assert(HI[n], n);
  const jobs = [new Mission([0, 0], [1, 1], [2, 2]), new Run('lap', 'Parikrama', '', [{ at: [0, 0], name: 'the roundabout', pass: true }], 420, 80)], sent = link('https://x/', jobs[1], 389); assert.deepEqual(dare(new URL(sent).search, jobs), { job: jobs[1], seconds: 389 });
  for (const bad of ['', '?c=', '?c=lap', '?c=lap-0', '?c=lap-421', '?c=nope-50', '?c=lap-38.9', '?c=<b>-3', '?c=__proto__-3']) assert.equal(dare(bad, jobs), null, bad);
  speak(true, { createTreeWalker: () => ({ nextNode: () => false }), documentElement: {} }); jobs[1].start(); assert.equal(jobs[1].say({ x: 90, y: 0 }), 'यहाँ से शुरू करें: गोल चक्कर'); assert.equal(t('{0}, {1} m', 'Vyas Gaudiya Math', 20), 'व्यास गौड़ीय मठ, 20 मी'); assert.equal(t('no such line'), 'no such line');
}
console.log('hindi ok');

{ // bevelled boxes: closed all round, facing outward, the same size and the same 24 corners
  const { BoxGeometry } = await import('./site/vendor/three.module.js'), { bevel } = await import('./site/bevel.js');
  for (const [s, runs] of [[[1, 2, 3]], [[.05, .5, 4]], [[1, 2, 3], true]]) {
    const g = bevel(new BoxGeometry(...s), ...s, runs), p = g.attributes.position.array, ix = g.index.array, key = v => [...p.slice(v * 3, v * 3 + 3)].map(n => n.toFixed(5)).join(), seen = new Set(); let volume = 0;
    for (let i = 0; i < ix.length; i += 3) { const t = [ix[i], ix[i + 1], ix[i + 2]], [a, b, c] = t.map(v => p.slice(v * 3, v * 3 + 3)); volume += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6; t.forEach((v, k) => { const e = key(v) + '>' + key(t[(k + 1) % 3]); assert(!seen.has(e), 'no edge used twice the same way'); seen.add(e); }); }
    for (const e of seen) assert(seen.has(e.split('>').reverse().join('>')), 'no gaps'); const full = s[0] * s[1] * s[2]; assert(volume > full * .9 && volume < full, 'faces point outward');
    g.computeBoundingBox(); assert(Math.abs(g.boundingBox.max.x * 2 - s[0]) < 1e-6 && p.length === 72);
  }
  assert(bevel(new BoxGeometry(1, 1, .006), 1, 1, .006).index.count === 36, 'thin things stay plain'); console.log('bevels ok');
}
{                                                             // the houses: the same each time, different from one another, nothing hangs low or stands in a neighbour's way, and phones get fewer parts
  const { house } = await import('./site/house.js'), p = [[0, 0], [12.8, 0], [12.8, 10], [0, 10]], all = { free: () => true, signed: () => false, few: false }, make = (n, o = {}) => house(p, 3, 3.2, n % 4, n, { ...all, ...o }), many = [...Array(60).keys()].map(n => make(n));
  assert.deepEqual(make(5), make(5)); assert(new Set(many.map(m => JSON.stringify(m))).size > 40, 'they differ');
  for (const b of many.flat()) assert(b.hi > b.lo && b.w > 0 && b.d > 0 && b.lo > 3 && b.hi < 12.2 && b.x > -1.1 && b.x < 13.9 && b.y > -1.1 && b.y < 11.1, JSON.stringify(b));
  const deep = b => b.d === .5 && b.tone === 'trim'; assert(many.flat().some(deep)); assert(![...Array(60).keys()].some(n => make(n, { free: () => false }).some(deep)), 'no balcony into a neighbour'); assert(![...Array(60).keys()].some(n => make(n, { signed: () => true }).some(b => deep(b) && b.lo < 4)), 'nor through a shop board');
  assert([...Array(60).keys()].reduce((n, i) => n + make(i, { few: true }).length, 0) < many.flat().length * .7); console.log('houses ok');
}
{ // on a bench: every movement fades in and out, two neighbours never talk at once, and both do talk
  const { seated } = await import('./site/motion.js'), two = [{ side: 1, seed: .37, first: true }, { side: -1, seed: .37, first: false }], spoke = [0, 0], did = new Set(); let last = null;
  for (let t = 0; t < 400; t += 1 / 30) { const now = two.map((m, i) => seated('clerk', .2 + i * .5, t, m)), one = seated('boy', .6, t, null), all = [...now, one]; all.forEach(([, k, heed], i) => { assert(k >= 0 && k <= 1 && (!last || Math.abs(k - last[i][1]) < .05 && Math.abs(heed - last[i][2]) < .05), 'a sitter jumps'); if (last && k > .01 && last[i][1] > .01) assert(all[i][0] === last[i][0], 'changed halfway'); }); last = all; did.add(one[0]);
    const talks = now.map(([w, k]) => (w === 'chat' || w === 'tell') && k > 0); assert(!(talks[0] && talks[1]), 'both talk at once'); talks.forEach((y, i) => { spoke[i] += y; }); }
  assert(spoke[0] > 1000 && spoke[1] > 1000 && did.size > 1); console.log('sitting ok');
}
