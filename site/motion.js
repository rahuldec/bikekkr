// Timing and in-between poses: no graphics here, so test.mjs can run it in Node.
export const ROUND = 65, HUSH = 5, LAP = 5;                    // seconds: a round, the conch at its start, one circle of the lamp
// one person's looks and bearing, always the same for the same look (0 to 1): luck decides colours, build runs from -1 thin to 1 stout, worn is a sum of PARTS
export const PARTS = { glasses: 1, bag: 2, gamcha: 4, topi: 8, backpack: 16, phone: 32 };
const WEARS = { boy: { glasses: .15, backpack: .35, bag: .1 }, clerk: { glasses: .35, bag: .22, topi: .08 }, kurta: { glasses: .28, topi: .28, bag: .22, gamcha: .15 }, farmer: { gamcha: .5, bag: .12 }, elder: { glasses: .4, gamcha: .35 }, girl: { glasses: .2, bag: .35 }, mother: { glasses: .12, bag: .25 }, granny: { glasses: .4 } }, STOOP = { elder: [.1, .16], granny: [.14, .18], farmer: [.02, .08] }, GREY = { clerk: .35, kurta: .45, mother: .3 };
export function outfit(name, look) {
  const r = k => { const x = Math.sin((look + .137) * 9173.7 + k * 78.233) * 43758.5453; return x - Math.floor(x); }, wears = WEARS[name] ?? {}; let worn = 0, full = false;
  Object.entries(wears).forEach(([part, odds], i) => { const big = part !== 'glasses' && part !== 'topi'; if (r(i + 3) < odds && !(big && full)) { worn += PARTS[part]; full ||= big; } });
  const [a, b] = STOOP[name] ?? [-.03, .06], grey = r(11) < (GREY[name] ?? 0) ? .25 + .6 * r(12) : 0; return { luck: .001 + .998 * r(1), build: name === 'police' ? r(2) * .9 : Math.max(-1, Math.min(1, (r(2) + r(13) - 1) * 1.5 + grey * .4)), worn, grey, stoop: a + b * r(9), swagger: r(10) * 1.6 - .4, habit: r(14) };
}
// what someone standing about does now and then: [which, how much of it], at clock seconds
export const habit = (name, h, clock) => {
  const round = 13 + h * 11, t = clock + h * 97, turn = Math.floor(t / round), at = t - turn * round, pick = Math.abs(Math.sin(turn * 12.9898 + h * 311.7) * 43758.5453) % 1, all = name === 'police' ? ['back', 'hips', 'back', 'talk'] : name === 'elder' || name === 'farmer' ? ['back', 'talk', 'back', 'hips'] : name === 'granny' ? ['talk', 'hips'] : name === 'mother' || name === 'girl' ? ['talk', 'phone', 'phone', 'hips'] : ['phone', 'talk', 'hips', 'phone', 'back'], long = round * .55;
  return [all[Math.floor(pick * all.length)], ease(Math.max(0, Math.min(1, at / .9, (long - at) / .9)))];
};
// the same for someone on a bench: [which, how much of it, how much they attend to the neighbour]. mate: { side: 1 right, -1 left; seed, the same for both; first }. Two on a bench talk in turns, and now and then do something of their own
export const seated = (name, h, clock, mate) => {
  const s = mate ? mate.seed : h, round = 11 + s * 6, t = clock + s * 97, turn = Math.floor(t / round), at = t - turn * round, talk = !!mate && ((turn % 5) + 5) % 5 < 4, mine = talk && (turn % 2 === 0) === mate.first, pick = Math.abs(Math.sin(turn * 12.9898 + h * 311.7) * 43758.5453) % 1;
  const own = name === 'elder' || name === 'farmer' || name === 'hero' ? ['lean', 'rest', ''] : name === 'granny' ? ['rest', ''] : name === 'mother' ? ['rest', 'read', ''] : name === 'girl' ? ['read', 'read', 'rest', ''] : ['lean', 'read', 'rest', 'lean', ''], what = talk ? mine ? mate.side > 0 ? 'chat' : 'tell' : '' : own[Math.floor(pick * own.length)], k = ease(Math.max(0, Math.min(1, at / 1.4, (round - at) / 1.4)));
  return [what || 'rest', what ? k : 0, talk ? k : 0];
};
// how much of a whole step is taken at a speed: slow steps are short ones. game.js counts the steps with it too
export const stepping = v => { const t = Math.min(1, v / .35); return t * t * (3 - 2 * t) * Math.min(1, .5 + .5 * v / 1.15); };
const PI = Math.PI, ease = t => t * t * (3 - 2 * t);
// where the priests are in a round: the lamp's circle from 0 to 1, how far they have turned (once to each side of the world), and the crowd's raised arms
export const moment = t => { t %= ROUND; const s = Math.max(0, t - HUSH), q = Math.min(3.9999, s / 15), k = Math.max(0, (q % 1) * 15 - 13.6) / 1.4; return { lap: s % LAP / LAP, turn: (Math.floor(q) + ease(k)) * PI / 2, hail: ease(Math.max(0, Math.min(1, t / .5, (3.4 - t) / .8))) }; };

// poses between the recorded ones, along a curve through them; f reads a stored number. The last row is the first again
export function finer(from, w, n, times, f, put) {
  const at = (i, c) => f(from[(i + n) % n * w + c]);
  for (let i = 0; i <= n * times; i++) { const k = Math.floor(i / times), u = i / times - k; for (let c = 0; c < w; c++) { const [p, q, r, s] = [at(k - 1, c), at(k, c), at(k + 1, c), at(k + 2, c)]; put(i, c, (q + u * .5 * (r - p + u * (2 * p - 5 * q + 4 * r - s + u * (3 * (q - r) + s - p))))); } }
}
