// A thrown rider: thirteen points held together like a body, falling, bouncing, sliding and hitting things. No graphics here, so test.mjs can run it in Node.
// Places are [east, up, south] in metres. Points: hips, shoulders (left, right), head, elbows, wrists, knees, ankles
const BONES = [[0, 1], [2, 3], [0, 2], [1, 3], [0, 3], [1, 2], [2, 4], [3, 4], [2, 5], [3, 6], [5, 7], [6, 8], [0, 9], [1, 10], [9, 11], [10, 12]];
const APART = [[0, 4, .6], [1, 4, .6], [2, 9, .3], [3, 10, .3], [0, 11, .32], [1, 12, .32], [2, 7, .2], [3, 8, .2], [9, 10, .17], [11, 12, .16], [7, 0, .17], [8, 1, .17], [4, 5, .22], [4, 6, .22]];      // joints fold only so far
const THICK = [.12, .12, .1, .1, .15, .05, .05, .045, .045, .065, .065, .055, .055], LIGHT = [.5, .5, .5, .5, .8, 1.5, 1.5, 2, 2, 1, 1, 1.5, 1.5], ROOF = { bike: .9, scooter: .9, rick: 1.7, car: 1.45, jeep: 1.72, police: 1.66, bus: 3, tractor: 1.5 }, STEP = 1 / 120;

export class Tumble {
  // points: where the body is now; v: how fast it was going, [east, south]; side: which way it is tipped, [east, south]
  constructor(points, v, side) {
    this.p = points.map(a => [...a]); this.len = BONES.map(([a, b]) => Math.hypot(...[0, 1, 2].map(k => points[a][k] - points[b][k]))); this.left = 0; this.time = 0; this.thud = 0; this.still = 0;
    const low = Math.min(...points.map(a => a[1])), speed = Math.hypot(...v), cut = Math.min(1, 7.2 / (speed || 1)), up = 1 + Math.min(1.5, speed * .1);
    this.q = points.map(a => { const k = (.5 + .5 * Math.min(1.1, (a[1] - low) / 1.1)) * cut; return [a[0] - (v[0] * k + side[0]) * STEP, a[1] - up * STEP, a[2] - (v[1] * k + side[1]) * STEP]; });      // the bike stops the legs first, so the body pitches over
  }
  get rest() { return this.still > .3 || this.time > 3.2; }
  get at() { return [0, 1, 2].map(k => (this.p[0][k] + this.p[1][k]) / 2); }
  // floor(east, north): height of the ground; walls: Lines; cars: what is on the road nearby
  step(dt, floor, walls, cars = []) {
    this.left = Math.min(.1, this.left + dt); this.time += dt; this.thud = 0; while (this.left >= STEP) { this.left -= STEP; this.once(floor, walls, cars); }
  }
  once(floor, walls, cars) {
    const { p, q } = this; let moving = 0;
    for (const [a, b] of BONES) for (let k = 0; k < 3; k++) { const d = ((p[b][k] - q[b][k]) - (p[a][k] - q[a][k])) * .012; q[b][k] += d; q[a][k] -= d; }      // stiff joints: limbs do not flail for ever
    for (let i = 0; i < 13; i++) { const a = p[i], b = q[i]; for (let k = 0; k < 3; k++) { const v = Math.max(-.13, Math.min(.13, a[k] - b[k])) * .9995; b[k] = a[k]; a[k] += v - (k === 1 ? 9.81 * STEP * STEP : 0); } }
    for (let n = 0; n < 8; n++) {
      BONES.forEach(([a, b], i) => this.pull(a, b, this.len[i], 1)); for (const [a, b, d] of APART) this.pull(a, b, d, .5, true);
      // knees bend only backwards, elbows only forwards
      const r = [0, 1, 2].map(k => p[1][k] - p[0][k]), u = [0, 1, 2].map(k => p[2][k] + p[3][k] - p[0][k] - p[1][k]), f = [u[1] * r[2] - u[2] * r[1], u[2] * r[0] - u[0] * r[2], u[0] * r[1] - u[1] * r[0]], l = Math.hypot(...f) || 1;
      for (const [a, m, b, way] of [[0, 9, 11, 1], [1, 10, 12, 1], [2, 5, 7, -1], [3, 6, 8, -1]]) { let d = 0; for (let k = 0; k < 3; k++) d += (p[m][k] - (p[a][k] + p[b][k]) / 2) * f[k] / l; d = d * way; if (d < 0) for (let k = 0; k < 3; k++) { const e = -d * way * f[k] / l * .25; p[m][k] += e; p[a][k] -= e / 2; p[b][k] -= e / 2; } }
    }
    for (let i = 0; i < 13; i++) {
      const a = p[i], b = q[i], r = THICK[i], wall = walls.nearest(a[0], -a[2], .2);
      if (wall && wall.d) { let nx = (a[0] - wall.x) / wall.d, nz = (a[2] + wall.y) / wall.d, out = .2 - wall.d; if ((b[0] - wall.x) * nx + (b[2] + wall.y) * nz < 0) { nx = -nx; nz = -nz; out = .2 + wall.d; } this.push(i, nx, 0, nz, out, .35); }      // it was on the other side a moment ago: back it goes
      for (const c of cars) {
        const x = a[0] - c.x, y = -a[2] - c.y, along = x * c.hx + y * c.hy, across = x * c.hy - y * c.hx, dl = c.L / 2 + .06 - Math.abs(along), dw = c.W / 2 + .06 - Math.abs(across), dh = c.top + r - a[1]; if (dl <= 0 || dw <= 0 || dh <= 0) continue;
        if (dh < dl && dh < dw) { this.push(i, 0, 1, 0, dh, .1); const o = (Math.sign(across) || 1) * .02; a[0] += c.hy * o; a[2] += c.hx * o; } else if (dw < dl) this.push(i, Math.sign(across) * c.hy, 0, Math.sign(across) * c.hx, Math.min(dw, .12), .4); else this.push(i, Math.sign(along) * c.hx, 0, -Math.sign(along) * c.hy, Math.min(dl, .12), .4);
      }
      const deep = floor(a[0], -a[2]) + r - a[1]; if (deep > 0) { if (i < 5) this.thud = Math.max(this.thud, (b[1] - a[1]) / STEP); this.push(i, 0, 1, 0, deep, .8); }
      moving += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / STEP / 13;
    }
    this.still = moving < .45 ? this.still + STEP : 0;
  }
  pull(a, b, want, share, only = false) {                     // brings two points to a distance; only: just when they are closer than it
    const A = this.p[a], B = this.p[b], x = B[0] - A[0], y = B[1] - A[1], z = B[2] - A[2], d = Math.hypot(x, y, z) || 1e-6; if (only && d >= want) return;
    const k = (d - want) / d * share / (LIGHT[a] + LIGHT[b]), ka = k * LIGHT[a], kb = k * LIGHT[b]; A[0] += x * ka; A[1] += y * ka; A[2] += z * ka; B[0] -= x * kb; B[1] -= y * kb; B[2] -= z * kb;
  }
  push(i, nx, ny, nz, out, rub) {                             // out of something solid: a small bounce, and drag along its face
    const a = this.p[i], b = this.q[i], v = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], into = v[0] * nx + v[1] * ny + v[2] * nz, t = [v[0] - into * nx, v[1] - into * ny, v[2] - into * nz], l = Math.hypot(...t), keep = l ? Math.max(0, 1 - rub * out / l) : 0, back = into < 0 ? -into * .22 : into;
    a[0] += nx * out; a[1] += ny * out; a[2] += nz * out; b[0] = a[0] - t[0] * keep - nx * back; b[1] = a[1] - t[1] * keep - ny * back; b[2] = a[2] - t[2] * keep - nz * back;
  }
}
export const solidCars = (list, kinds, x, y) => list.filter(v => Math.hypot(v.x - x, v.y - y) < 14).map(v => ({ x: v.x, y: v.y, hx: v.hx, hy: v.hy, L: kinds[v.kind].L, W: kinds[v.kind].W, top: ROOF[v.kind] }));
