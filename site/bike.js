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

export const RADIUS = 0.5;
export const newBike = (x, y, heading) => ({ x, y, heading, speed: 0, steer: 0, lean: 0, height: 0, rise: 0, roll: 0 });

export function step(b, input, walls, onRoad, dt) {
  const top = input.sprint ? 27 : 16;                      // about 75 and 45 km/h once drag is counted, like a 97 cc Splendor
  let a = input.throttle * (input.sprint ? 4.4 : 3.4) * Math.max(0, 1 - b.speed / top) - input.brake * 6.5 - 0.12 - b.speed * (onRoad ? 0.03 : 0.16);
  b.speed = Math.max(0, b.speed + a * dt);
  const want = input.steer * Math.min(0.6, 4.2 / (b.speed * b.speed + 5));
  b.steer += (want - b.steer) * Math.min(1, dt * 7);
  const turn = b.speed * Math.tan(b.steer) / 1.05;
  b.heading += turn * dt;
  b.lean += (Math.atan(b.speed * turn / 9.81) - b.lean) * Math.min(1, dt * 8);
  if (input.hop && b.height === 0) b.rise = 3.2;
  b.rise -= 9.81 * dt;
  b.height = Math.max(0, b.height + b.rise * dt);
  if (b.height === 0) b.rise = 0;
  b.roll += b.speed * dt / 0.3;

  let knock = 0;
  const n = Math.max(1, Math.ceil(b.speed * dt / 0.2));   // short moves, so a wall is never jumped over
  for (let i = 0; i < n; i++) {
    b.x += Math.sin(b.heading) * b.speed * dt / n;
    b.y += Math.cos(b.heading) * b.speed * dt / n;
    for (let k = 0; k < 3; k++) {                          // corners need more than one push
      const hit = walls.nearest(b.x, b.y, RADIUS);
      if (!hit || hit.d >= RADIUS || hit.d === 0) break;
      const nx = (b.x - hit.x) / hit.d, ny = (b.y - hit.y) / hit.d;
      const into = -(Math.sin(b.heading) * nx + Math.cos(b.heading) * ny) * b.speed;
      b.x = hit.x + nx * RADIUS; b.y = hit.y + ny * RADIUS;
      if (into > 0) { knock = Math.max(knock, into); b.speed = Math.max(0, b.speed - into * 0.9); }
    }
  }
  return knock;
}
