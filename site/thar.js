// How the player's Mahindra Thar and Alto K10 drive: no graphics here, so test.mjs can run it in Node. It keeps the same numbers as the bike in bike.js, so cameras, dust and maps work for both.
import { springs } from './bike.js';
import { ALTO as PETROL, THAR as DIESEL } from './engine.js';
export const RATIOS = [6.5, 12, 18, 25, 40], ENDS = [1.14, 0, -1.14], WIDE = .84;      // where each gear ends; the car touches things with three circles along its length
const PULL = [1, .92, .84, .8, .78];
const THAR = { base: 2.45, wide: WIDE, tyre: .39, roll: .0085, settle: 4.5, rough: .06 }, ALTO = { base: 2.38, wide: .7, tyre: .281, roll: .0045, settle: 7, rough: .1 };      // the Alto is narrow and sits flat, but rough ground holds it back

export function drive(b, input, walls, onRoad, dt) {
  const { base: BASE, wide: WIDE, tyre, roll, settle, rough } = b.alto ? ALTO : THAR;
  const before = b.speed, v = Math.abs(b.speed), locked = !!input.skid && v > 1.5, drag = .12 + v * (onRoad ? .028 : rough);
  b.shift = Math.max(0, b.shift - dt); if (b.gear < 4 && b.speed > RATIOS[b.gear]) { b.gear++; b.shift = .16; } else if (b.gear && b.speed < RATIOS[b.gear - 1] - 2) b.gear--;
  const back = input.brake > 0 && !!input.back && !input.throttle && b.speed <= 0; b.still = back ? b.still + dt : 0;      // brake still held after stopping: reverse
  if (b.speed < 0 || b.still > .25) b.speed = back ? Math.max(-5.5, b.speed - 3 * dt) : Math.min(0, b.speed + (input.throttle ? 8 : 2.5) * dt);
  else b.speed = Math.max(0, b.speed + (input.throttle * (input.sprint ? 5 : 3.9) * PULL[b.gear] * (b.shift > 0 ? .2 : 1) * Math.max(0, 1 - v / 37) * (locked ? 0 : 1) - (input.throttle ? 0 : .6 * Math.min(1, v / 5)) - Math.max(input.brake * 7.5, locked ? 4.5 : 0) - drag) * dt);
  const { idle, top } = b.alto ? PETROL : DIESEL, geared = top * Math.abs(b.speed) / RATIOS[b.gear], revs = Math.max(idle, geared, b.shift > 0 ? 0 : idle + (input.throttle || back * .5) * top * .3 * Math.max(0, 1 - v / 5)); b.rpm += (revs - b.rpm) * (1 - Math.exp(-dt * (revs > b.rpm ? 8 : 10)));      // the clutch slips as it moves off
  const turnTo = input.steer - b.hand; b.hand += Math.sign(turnTo) * Math.min(Math.abs(turnTo), dt * (input.steer * b.hand < 0 || !input.steer ? 5.5 : 3));
  b.steer += (b.hand * Math.min(.58, Math.atan(BASE * 6.8 / (v * v + 4))) - b.steer) * (1 - Math.exp(-dt * 9));      // never more lock than the tyres can hold at this speed
  const turn = b.speed * Math.tan(b.steer) / BASE;
  b.slide += ((locked ? input.steer * .55 * Math.min(1, v / 8) : 0) - b.slide) * Math.min(1, dt * 4); if (Math.abs(b.slide) < .002) b.slide = 0;      // the handbrake lets the tail out
  b.skidding = v > 1.5 && (locked || b.speed > 9 && input.brake > .9);
  b.heading += (turn + b.slide * 1.5 * Math.min(1, v / 6)) * dt;
  b.lean += (-b.speed * turn * roll - b.lean) * Math.min(1, dt * settle);      // a car rolls outwards
  b.roll += b.speed * dt / tyre;

  let knock = 0; const n = Math.max(1, Math.ceil(v * dt / .25));
  for (let i = 0; i < n; i++) {
    b.x += Math.sin(b.heading) * b.speed * dt / n; b.y += Math.cos(b.heading) * b.speed * dt / n;
    for (let k = 0; k < 3; k++) for (const o of ENDS) {
      const s = Math.sin(b.heading), c = Math.cos(b.heading), x = b.x + s * o, y = b.y + c * o, hit = walls.nearest(x, y, WIDE); if (!hit || !hit.d) continue;
      const nx = (x - hit.x) / hit.d, ny = (y - hit.y) / hit.d, deep = WIDE - hit.d, into = -(s * nx + c * ny) * b.speed;
      b.x += nx * deep; b.y += ny * deep; b.heading += (nx * c - ny * s) * o * deep * .6;      // a corner that touches is pushed aside, so the car follows a wall
      if (into > 0) { if (into > knock) { b.nx = nx; b.ny = ny; } knock = Math.max(knock, into); const sin = Math.min(1, into / Math.abs(b.speed)); b.speed *= Math.sqrt(1 - sin * sin) * (1 - sin * .04); if (o * b.speed > 0 && sin < .9) b.heading += Math.sign((nx * c - ny * s) * o) * Math.min(2.6 * dt / n, Math.asin(sin)); }      // what pointed into the wall is lost, the rest slides on
    }
  }
  springs(b, before, onRoad, dt); return knock;
}
export const room = (walls, x, y, heading) => ENDS.every(o => !walls.nearest(x + Math.sin(heading) * o, y + Math.cos(heading) * o, WIDE + .05));      // does the car fit here?
