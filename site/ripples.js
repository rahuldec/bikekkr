// Waves pushed up by whatever moves through the water: a square of water, N cells a side, that follows the boat or the walker. No graphics here; look.js draws `pixels`.
export class Ripples {
  constructor(N = 256, cell = .2) {
    const n = N * N; Object.assign(this, { N, cell, h: new Float32Array(n), v: new Float32Array(n), foam: new Float32Array(n), pixels: new Uint8Array(n * 4).fill(128), fade: [new Float32Array(N), new Float32Array(N)], x: 1e9, y: 1e9, last: {}, owed: 0, quiet: 99, fresh: true });
    for (let i = 0; i < n; i++) { this.pixels[i * 4 + 2] = 0; }
  }
  get size() { return this.N * this.cell; }
  // the square moves with (x, y); a cell belongs to one spot on the map until the far edge takes it over, by when the rim has flattened it
  move(x, y) {
    const { N, cell, fade } = this; if (Math.hypot(x - this.x, y - this.y) > this.size * .3) { this.h.fill(0); this.v.fill(0); this.foam.fill(0); this.last = {}; } if (Math.hypot(x - this.x, y - this.y) < cell) return; this.x = x; this.y = y;
    [x, y].forEach((c, k) => { const mid = Math.floor(c / cell); for (let i = -N / 2; i < N / 2; i++) { const r = Math.max(0, Math.abs(i) / (N / 2) - .74) / .26; fade[k][(mid + i) & (N - 1)] = r > .97 ? 0 : 1 - .22 * r * r; } });
  }
  around(x, y, r, f) {                                       // every cell within r of (x, y), with 1 in the middle and 0 at the rim
    const { N, cell } = this, M = N - 1; if (Math.max(Math.abs(x - this.x), Math.abs(y - this.y)) > this.size * .36) return;
    for (let j = Math.floor((y - r) / cell); j * cell < y + r; j++) for (let i = Math.floor((x - r) / cell); i * cell < x + r; i++) { const d = ((i + .5) * cell - x) ** 2 + ((j + .5) * cell - y) ** 2, k = 1 - d / (r * r); if (k > 0) f((j & M) * N + (i & M), k * k); }
  }
  // the water something takes up, as [x, y, radius, depth]: what it leaves flows back, what it enters is pushed away
  push(who, spots) { const old = this.last[who]; if (old && old.length === spots.length && old.every((o, i) => o[0] === spots[i][0] && o[1] === spots[i][1] && o[3] === spots[i][3])) return; for (const [list, s] of [[old ?? [], 1], [spots, -1]]) for (const [x, y, r, d] of list) this.around(x, y, r, (i, k) => { this.h[i] += s * k * d; }); this.last[who] = spots; this.quiet = 0; }
  froth(x, y, r, much) { this.around(x, y, r, (i, k) => { this.foam[i] = Math.min(1, this.foam[i] + k * much); }); this.quiet = 0; }
  update(dt) { this.quiet += dt; if (this.quiet > 16) return false; this.owed = Math.min(.05, this.owed + dt); let ran = false; while (this.owed >= 1 / 60) { this.owed -= 1 / 60; this.step(); ran = true; } if (ran) this.draw(); return ran; }
  step() {
    const { N, h, v, foam, fade } = this, M = N - 1, K = (1.6 / 60 / this.cell) ** 2;      // waves run at 1.6 m/s, so a boat faster than that trails a V
    for (let j = 0; j < N; j++) { const a = j * N, up = ((j + 1) & M) * N, down = ((j - 1) & M) * N; for (let i = 0; i < N; i++) v[a + i] = (v[a + i] + (h[a + ((i + 1) & M)] + h[a + ((i - 1) & M)] + h[up + i] + h[down + i] - 4 * h[a + i]) * K) * .9955; }
    for (let j = 0; j < N; j++) for (let i = 0, a = j * N; i < N; i++, a++) { const k = fade[0][i] * fade[1][j]; v[a] *= k; h[a] = (h[a] + v[a]) * k * .9995; foam[a] *= k * (foam[a] > .5 ? .993 : .9972); }      // thick foam breaks up fast, thin lace lingers
  }
  draw() {
    const { N, h, foam, pixels: p } = this, M = N - 1, k = 255 / (2 * this.cell), byte = v => v < 1 ? 1 : v > 255 ? 255 : v; this.fresh = true;      // slopes east and north, ±.5 around 128
    for (let j = 0; j < N; j++) { const a = j * N, up = ((j + 1) & M) * N, down = ((j - 1) & M) * N; for (let i = 0; i < N; i++) { const q = (a + i) * 4; p[q] = byte(128.5 + (h[a + ((i + 1) & M)] - h[a + ((i - 1) & M)]) * k); p[q + 1] = byte(128.5 + (h[up + i] - h[down + i]) * k); p[q + 2] = foam[a + i] * 255; } }
  }
}
