// Timing and in-between poses: no graphics here, so test.mjs can run it in Node.
export const ROUND = 65, HUSH = 5, LAP = 5;                    // seconds: a round, the conch at its start, one circle of the lamp
const PI = Math.PI, ease = t => t * t * (3 - 2 * t);
// where the priests are in a round: the lamp's circle from 0 to 1, how far they have turned (once to each side of the world), and the crowd's raised arms
export const moment = t => { t %= ROUND; const s = Math.max(0, t - HUSH), q = Math.min(3.9999, s / 15), k = Math.max(0, (q % 1) * 15 - 13.6) / 1.4; return { lap: s % LAP / LAP, turn: (Math.floor(q) + ease(k)) * PI / 2, hail: ease(Math.max(0, Math.min(1, t / .5, (3.4 - t) / .8))) }; };

// poses between the recorded ones, along a curve through them; f reads a stored number. The last row is the first again
export function finer(from, w, n, times, f, put) {
  const at = (i, c) => f(from[(i + n) % n * w + c]);
  for (let i = 0; i <= n * times; i++) { const k = Math.floor(i / times), u = i / times - k; for (let c = 0; c < w; c++) { const [p, q, r, s] = [at(k - 1, c), at(k, c), at(k + 1, c), at(k + 2, c)]; put(i, c, (q + u * .5 * (r - p + u * (2 * p - 5 * q + 4 * r - s + u * (3 * (q - r) + s - p))))); } }
}
