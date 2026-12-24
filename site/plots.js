// Where each shop of the old bazaar stands: no graphics here, so test.mjs can run it in Node.
export const FRONT = 6.7, DEPTH = 9, STEP = .9;                // metres from the middle of the road to the shopfront, how deep a shop is, how far its raised floor sticks out
const KINDS = ['kirana', 'cloth', 'sweets', 'cloth', 'steel', 'medical', 'kirana', 'pooja', 'books', 'shoes', 'tea', 'cloth', 'bangles', 'mobile', 'kirana', 'sweets', 'tools'];

// The arched bridge from the north ghat to the Sarveshwar temple: the only ground in the game that is not flat.
export const BRIDGE = { from: [37.95, 221.2], to: [42.05, 247.2], half: 3.3, rise: 1.7 };
// The boat jetty on the north ghat: where it leaves the edge, the way it points, how long it is and half its width.
export const PIER = { at: [130, 225.42], out: [-.1574, -.9875], long: 9.4, half: .95 };
export const onPier = (x, y, wide = PIER.half) => { const { at: [a, b], out: [u, v], long } = PIER, o = (x - a) * u + (y - b) * v; return o > -1.6 && o < long && Math.abs((x - a) * v - (y - b) * u) < wide; };
export const AARTI = [52.5, 56], DAAN = [88, 232];             // the aarti sthal, on the ghat of the middle island that faces east, in line with the Rath; where the mission floats its lamps, on the north ghat
// The road between the two tanks, north of the middle island and south of it: from, to, half its width.
export const CAUSEWAY = [[[-23.3, 250], [-42.8, 125.2], 8.1], [[-65.95, -51.7], [-90.9, -211.4], 8.7]];
export const onCauseway = (x, y) => CAUSEWAY.some(([[ax, ay], [bx, by]]) => { const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy), t = ((x - ax) * dx + (y - ay) * dy) / l; return t > 5 && t < l - 5 && Math.abs((x - ax) * dy - (y - ay) * dx) / l < 11; });
export const deck = (x, y) => {                                 // how high the ground is here
  const { from: [ax, ay], to: [bx, by], half, rise } = BRIDGE, dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy), t = ((x - ax) * dx + (y - ay) * dy) / l / l;
  return t <= 0 || t >= 1 || Math.abs((x - ax) * dy - (y - ay) * dx) / l > half + .5 ? 0 : rise * Math.sin(Math.PI * t) ** 2;
};

const pairs = (f, from) => { const p = []; for (let i = from; i < f.length; i += 2) p.push([f[i] / 10, f[i + 1] / 10]); return p; };
const gap = (x, y, [ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - ax - dx * t, y - ay - dy * t); };

// Clears invented houses and street things out of the way, and returns the shops. It changes `city`.
export function plan(city) {
  let seed = 41; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = l => l[Math.floor(rnd() * l.length)];
  const me = 3, road = city.roads[me], W = road[0] / 10, path = pairs(road, 1).filter(([, y]) => y > 1250 && y < 1515);   // beside Sheikh Chilli's tomb
  const run = [0]; for (let i = 1; i < path.length; i++) run.push(run[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const length = run.at(-1), on = s => { const i = Math.max(1, run.findIndex(r => r >= Math.min(s, length))), t = (s - run[i - 1]) / (run[i] - run[i - 1]); return [0, 1].map(k => path[i - 1][k] + (path[i][k] - path[i - 1][k]) * t); };
  const at = s => { const [x, y] = on(s), a = on(Math.max(0, s - 4)), b = on(Math.min(length, s + 4)), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [x, y, (b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const off = (x, y) => { let d = 1e9; for (let i = 1; i < path.length; i++) d = Math.min(d, gap(x, y, path[i - 1], path[i])); return d; };
  const lanes = city.roads.flatMap((r, n) => { if (n === me) return []; const p = pairs(r, 1); return p.slice(1).map((b, i) => [p[i], b, r[0] / 20]).filter(([a, b]) => Math.min(off(...a), off(...b)) < 60); });

  const plots = [];
  for (const side of [1, -1]) for (let s = 1; s < length - 4;) {
    const w = 3.3 + rnd() * 1.9, [x, y, dx, dy] = at(s + w / 2), nx = dy * side, ny = -dx * side;   // n points out of the shop, at the road
    const spot = (a, o) => [x - nx * (FRONT - o) - ny * a, y - ny * (FRONT - o) + nx * a];          // a along the shopfront, o out towards the road
    const outline = [spot(-w / 2, STEP), spot(w / 2, STEP), spot(w / 2, -DEPTH), spot(-w / 2, -DEPTH)];
    let free = true; for (let a = 0; a <= 4; a++) for (let o = 0; o <= 8; o++) { const [u, v] = spot((a / 4 - .5) * w, STEP - (DEPTH + STEP) * o / 8); if (lanes.some(([p, q, r]) => gap(u, v, p, q) < r + .9)) free = false; }
    if (!free) { s += 1; continue; }
    const [fx, fy] = spot(0, 0), kind = KINDS[plots.length % KINDS.length];
    plots.push({ s: s + w / 2, side, x: fx, y: fy, nx, ny, w, spot, outline, kind, floors: pick([1, 2, 2, 2, 3, 3]), shut: rnd() < .14, old: rnd() < .13, rise: .3 + rnd() * .28 });
    s += w;
  }

  const far = d => ([x, y]) => off(x / 10, y / 10) > d;
  city.buildings = city.buildings.filter((b, n) => n < city.real || pairs(b, 2).every(([x, y]) => off(x, y) > FRONT + DEPTH + 1));
  city.signs = city.signs.filter(far(FRONT + DEPTH + 1)); city.lamps = city.lamps.filter(far(9));
  for (const k in city.life) city.life[k] = city.life[k].filter(far(FRONT + DEPTH));
  for (const k of ['trees', 'poles']) { const keep = f => pairs(f, 0).filter(([x, y]) => off(x, y) > (k === 'trees' ? FRONT + DEPTH + 2 : 9)).flat().map(v => Math.round(v * 10)); city[k] = k === 'trees' ? keep(city.trees) : city.poles.map(keep); }

  // customers, parked scooters, carts: in front of the shops and out of the traffic lane
  const add = (kind, [x, y], hx, hy) => city.life[kind].push([Math.round(x * 10), Math.round(y * 10), Math.round(-Math.atan2(hx, hy) * 180 / Math.PI)]);
  plots.forEach((p, i) => {
    const r = rnd(), a = (rnd() - .5) * p.w * .5;
    if (i % 5 === 1) for (const o of [-1.1, 0, 1.1]) { if (rnd() < .8) add('scooter', p.spot(o, 1.95), -p.nx * .75 - p.ny * .6, -p.ny * .75 + p.nx * .6); }
    else if (i % 14 === 8) add('cart', p.spot(a, 2), -p.ny, p.nx);
    else if (i % 23 === 12) add('rickshaw', p.spot(0, 1.9), -p.ny, p.nx);
    else if (!p.shut && r < .5) { const who = p.kind === 'cloth' || p.kind === 'bangles' ? 'woman' : pick(['man', 'man', 'woman']); add(who, p.spot(a, 1.35), -p.nx, -p.ny); if (r < .22) add(pick(['man', 'woman']), p.spot(a + .8, 1.5), -p.nx, -p.ny); }
    if (i === 30 || i === 74) add('cow', p.spot(0, 2.1), -p.ny, p.nx);
  });
  return { plots, at, length, W };
}
