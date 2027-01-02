// Riding rules: no graphics here, so test.mjs can run it in Node. x is east, y is north, heading 0 faces north, metres and seconds.
export class Lines {
  constructor(size) { this.size = size; this.map = new Map(); }
  add(ax, ay, bx, by, tag) {
    const s = this.size, line = [ax, ay, bx, by, tag];
    for (let i = Math.floor(Math.min(ax, bx) / s); i <= Math.floor(Math.max(ax, bx) / s); i++)
      for (let j = Math.floor(Math.min(ay, by) / s); j <= Math.floor(Math.max(ay, by) / s); j++) {
        const k = i * 100003 + j, list = this.map.get(k);
        list ? list.push(line) : this.map.set(k, [line]);
      }
  }
  // closest point on any line within reach: {x, y, d, line} or null
  nearest(x, y, reach) {
    const s = this.size; let best = null;
    for (let i = Math.floor((x - reach) / s); i <= Math.floor((x + reach) / s); i++)
      for (let j = Math.floor((y - reach) / s); j <= Math.floor((y + reach) / s); j++)
        for (const line of this.map.get(i * 100003 + j) ?? []) {
          const [ax, ay, bx, by] = line, dx = bx - ax, dy = by - ay;
          const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
          const px = ax + dx * t, py = ay + dy * t, d = Math.hypot(x - px, y - py);
          if (d <= reach && (!best || d < best.d)) best = { x: px, y: py, d, line };
        }
    return best;
  }
}

// a bench is solid all round, from the front of its seat to the top of its back
const BENCH = { w: .86, back: -.18, front: .44 };
export function bench(walls, x, y, turn) {
  const c = Math.cos(turn), s = Math.sin(turn), { w, back, front } = BENCH, at = (u, f) => [x + c * u - s * f, y + s * u + c * f], P = [at(-w, back), at(w, back), at(w, front), at(-w, front)];
  P.forEach((p, i) => walls.add(...p, ...P[(i + 1) % 4], { bench: [x, y, c, s] }));
}
// where somebody r wide has to be instead of x, y: off the nearest wall, and out of a bench if inside one; null if all is well
export function off(walls, x, y, r) {
  const h = walls.nearest(x, y, Math.max(r, .36)); if (!h || !h.d) return null;
  const b = h.line[4]?.bench, u = b && (x - b[0]) * b[2] + (y - b[1]) * b[3], f = b && (y - b[1]) * b[2] - (x - b[0]) * b[3], inside = b && Math.abs(u) < BENCH.w && f > BENCH.back && f < BENCH.front; if (!inside && h.d >= r) return null;
  const k = (inside ? -r : r) / h.d; return [h.x + (x - h.x) * k, h.y + (y - h.y) * k];
}

export const RADIUS = 0.5, GEARS = [5, 10, 15.5, 28];            // the speed at which each of the four gears has given all it has
const PULL = [.98, 1.06, 1.06, 1], SHIFT = .14, GRIP = 7.8;      // GRIP: the hardest it will corner, in m/s²; on a dry road that leans it about 38 degrees
export const newBike = (x, y, heading) => ({ x, y, heading, speed: 0, steer: 0, lean: 0, height: 0, rise: 0, roll: 0, pitch: 0, pitchV: 0, heave: 0, heaveV: 0, slide: 0, skidding: false, hand: 0, gas: 0, grab: 0, tilt: 0, front: 0, rear: 0, fall: 0, tip: 0, spin: 0, whirl: 0, side: 1, nx: 0, ny: 0, still: 0, gear: 0, shift: 0, tiltV: 0, shaken: 0, rpm: 1400, back: 0, locked: false });

export const FALL = 3.6, RISE = 1.25, MOUNT = .5;            // seconds left when the fall begins, when the bike is lifted, and when the rider swings back on
export function crash(b, knock) {                             // a hard enough hit throws the rider off, away from what was hit
  if (b.car || knock < 2.5 || b.fall > 0) return false;
  const right = b.nx * Math.cos(b.heading) - b.ny * Math.sin(b.heading); b.side = Math.abs(right) > .15 ? Math.sign(right) : b.lean < 0 ? -1 : 1;
  if (knock < 8.5) { if (!b.shaken) { b.shaken = .6; b.tiltV += b.side * Math.min(7, (knock - 1.5) * 1.6); } return false; }      // not hard enough to fall: it is thrown off balance and the rider catches it
  b.fall = FALL; b.speed = Math.min(6, b.speed * .5); b.heaveV -= .8; b.tip = b.side * (1.6 + knock * .05); b.whirl = b.side * Math.min(2.6, .8 + knock * .1); b.spin = 0; return true;
}

export function step(b, input, walls, onRoad, dt) {
  const before = b.speed, down = b.fall > 0; if (down) { b.fall = Math.max(0, b.fall - dt); input = { throttle: 0, brake: .6, steer: 0 }; if (b.fall < RISE) { b.heading += b.spin; b.spin = b.whirl = 0; } }
  const skid = !!input.skid && b.speed > 1.5 && b.height === 0;
  const top = input.sprint ? 31.4 : 32.1;                  // both reach about 100 km/h once drag is counted; sprint gets there sooner
  // changing up lets go of the power for a moment; low gears pull harder, and a closed throttle holds the bike back
  b.shift = Math.max(0, b.shift - dt); if (b.gear < 3 && b.speed > GEARS[b.gear]) { b.gear++; b.shift = SHIFT; } else if (b.gear && b.speed < GEARS[b.gear - 1] - 1.5) b.gear--;
  // the wrist opens the throttle over half a second, so the bike gathers speed instead of leaping; letting go is instant.
  // The back brake bites at once but is weak; the front does most of the work and builds up as the weight moves onto it
  b.shaken = Math.max(0, b.shaken - dt); b.gas = Math.min(input.throttle, Math.max(.25 * input.throttle, b.gas + dt * 1.8)); b.grab = Math.min(input.brake, b.grab + dt * 3); const hold = onRoad ? 1 : .72;
  let a = b.gas * (input.sprint ? 8.6 : 7) * hold * PULL[b.gear] * (b.shift > 0 ? .3 : 1) * Math.max(0, 1 - b.speed / top) * (skid ? .3 : 1) - (input.throttle || b.height ? 0 : .7 * Math.min(1, b.speed / 5)) - Math.max((b.grab * 7.8 + input.brake * 3 * (1 - .6 * b.grab)) * hold, skid ? 3.6 : 0) - 0.12 - b.speed * (onRoad ? 0.03 : 0.16);
  // brake still held after stopping: the rider walks the bike backwards, slowly
  const back = !!input.back && !down && !input.throttle && !skid && b.speed <= 0 && b.height === 0; b.still = back ? b.still + dt : 0;
  if (b.speed < 0 || b.still > .3) b.speed = back ? Math.max(-2.8, b.speed - 4 * dt) : Math.min(0, b.speed + 6 * dt); else b.speed = Math.max(0, b.speed + a * dt);
  const turnTo = input.steer - b.hand; b.hand += Math.sign(turnTo) * Math.min(Math.abs(turnTo), dt * (input.steer * b.hand < 0 || !input.steer ? 8 : 4.4));      // a tap nudges the bars, holding the key turns them all the way
  const want = b.hand * Math.min(.6, GRIP * 1.05 * hold / (b.speed * b.speed + 5)) * (1 - .3 * b.grab * Math.min(1, b.speed / 8));      // braking takes grip from the turn
  b.steer += (want - b.steer) * (1 - Math.exp(-dt * 14));
  // at walking pace the bars turn it; from there on it has to lean first, and comes round as far as it is leaning
  const bars = b.speed * Math.tan(b.steer) / 1.05, quick = Math.max(0, Math.min(1, (b.speed - 3) / 5)); const w = 13 - 3 * Math.min(1, b.speed / 28); b.tiltV = down ? 0 : (b.tiltV + w * w * (Math.atan(b.speed * bars / 9.81) - b.tilt) * dt) / (1 + 1.7 * w * dt + w * w * dt * dt); b.tilt += b.tiltV * dt;      // it has weight: slow to start leaning, slower still at speed
  const turn = bars + (9.81 * Math.tan(b.tilt) / Math.max(3, b.speed) - bars) * quick;
  // rear wheel locked: the back steps out and the bike comes round faster than it could by leaning
  b.slide += ((skid ? input.steer * .7 * Math.min(1, b.speed / 7) : 0) - b.slide) * Math.min(1, dt * (skid ? 4 : 6)); if (Math.abs(b.slide) < .002) b.slide = 0;
  b.skidding = b.height === 0 && b.speed > 1.5 && (skid || down && b.fall > RISE || input.brake > .9 && b.speed > 7);
  b.heading += (turn + b.slide * 1.7 * Math.min(1, b.speed / 5)) * dt;
  if (!down) b.lean += (b.tilt + b.slide * .3 - b.lean) * Math.min(1, dt * 22);
  else if (b.fall > RISE) {                                  // it topples, bounces once or twice on its side, and spins round as it slides
    b.tip += b.side * 13 * Math.sin(Math.min(1.4, Math.abs(b.lean) + .05)) * dt; b.lean += b.tip * dt; if (b.lean * b.side > 1.32) { b.lean = b.side * 1.32; if (b.tip * b.side > 1.5) b.heaveV += .25; b.tip *= Math.abs(b.tip) > .6 ? -.27 : 0; }
    b.spin += b.whirl * dt; b.whirl *= Math.exp(-dt * 2.3);
  } else { const k = Math.max(0, Math.min(1, (b.fall - MOUNT) / (RISE - MOUNT - .1))); b.lean = b.side * 1.32 * k * k * (3 - 2 * k); b.tilt = 0; }
  if (input.hop && b.height === 0) b.rise = 3.2;
  b.rise -= 9.81 * dt;
  b.height = Math.max(0, b.height + b.rise * dt);
  if (b.height === 0) { if (b.rise < -1) b.heaveV += b.rise * .35; b.rise = 0; }
  b.locked = b.height === 0 && b.speed > 1 && (skid || b.grab > .9 && b.speed > 7);      // with the weight on the front wheel, hard braking stops the back one turning
  b.roll += b.speed * dt / 0.3; if (!b.locked) b.back += b.speed * dt / 0.3;
  // pulling away the clutch slips and the engine runs ahead of the wheel; after that the gear ties them together
  const revs = Math.max(1400 + b.gas * 2300, (b.locked ? 0 : Math.max(0, b.speed)) / GEARS[b.gear] * 6700); b.rpm += (revs - b.rpm) * (1 - Math.exp(-dt * (revs > b.rpm ? 9 : 13)));

  let knock = 0;
  const n = Math.max(1, Math.ceil(Math.abs(b.speed) * dt / 0.2));   // short moves, so a wall is never jumped over
  for (let i = 0; i < n; i++) {
    b.x += Math.sin(b.heading) * b.speed * dt / n;
    b.y += Math.cos(b.heading) * b.speed * dt / n;
    for (let k = 0; k < 3; k++) {                          // corners need more than one push
      const hit = walls.nearest(b.x, b.y, RADIUS);
      if (!hit || hit.d >= RADIUS || hit.d === 0) break;
      const nx = (b.x - hit.x) / hit.d, ny = (b.y - hit.y) / hit.d;
      const into = -(Math.sin(b.heading) * nx + Math.cos(b.heading) * ny) * b.speed;
      b.x = hit.x + nx * RADIUS; b.y = hit.y + ny * RADIUS;
      if (into > knock) { b.nx = nx; b.ny = ny; } if (into > 0) { knock = Math.max(knock, into); b.speed = b.speed < 0 ? 0 : Math.max(0, b.speed - into * 0.9); }
    }
  }
  if (knock > 0 && b.speed > 1 && knock < b.speed) {          // brushing along a wall or a rail turns the bike to follow it
    const right = b.nx * Math.cos(b.heading) - b.ny * Math.sin(b.heading); b.heading += Math.sign(right) * Math.min(2.2 * dt, Math.asin(Math.min(1, knock / (b.speed + knock))));
  }
  springs(b, before, onRoad, dt); return knock;
}
export function springs(b, before, onRoad, dt) {
  // the nose dives under braking, the back squats under power, bad ground shakes both
  const push = Math.max(-9, Math.min(8, (b.speed - before) / Math.max(dt, .001))), rough = (onRoad ? .007 : .032) * Math.min(1, Math.abs(b.speed) / 6) * (b.height ? 0 : 1), sink = (1 / Math.cos(Math.min(.8, Math.abs(b.tilt))) - 1) * .07, n2 = Math.max(1, Math.ceil(dt * 120)), h = dt / n2;
  // what lies under each wheel: the back one meets it a wheelbase later. The wheels follow it, and the springs pass on only part of it
  const lump = d => Math.max(0, (Math.sin(d * 1.7) + Math.sin(d * 2.9 + 1) + Math.sin(d * 4.7 + 2)) / 2.2) * rough, d = b.roll * .3; b.front = lump(d); b.rear = lump(d - 1.26);
  for (let i = 0; i < n2; i++) {
    // the long soft fork and the two short stiff shocks each work by themselves; half the wheelbase is .63 m
    const f = b.heave + .63 * b.pitch, r = b.heave - .63 * b.pitch, fv = b.heaveV + .63 * b.pitchV, rv = b.heaveV - .63 * b.pitchV;
    const fv2 = fv + ((b.front * .78 - sink + push * .0072 - f) * 170 - fv * 11) * h, rv2 = rv + ((b.rear * .78 - sink - push * .0056 - r) * 270 - rv * 17) * h, f2 = Math.max(-.1, Math.min(.05, f + fv2 * h)), r2 = Math.max(-.08, Math.min(.05, r + rv2 * h));
    b.heaveV = (fv2 + rv2) / 2; b.pitchV = (fv2 - rv2) / 1.26; b.heave = Math.max(-.09, (f2 + r2) / 2); b.pitch = Math.max(-.1, Math.min(.08, (f2 - r2) / 1.26));
  }
}
