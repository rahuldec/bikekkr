// Where things stand round the sarovar: no graphics here, so test.mjs can run it in Node.
// How far the player may go: just past the ring road, measured along the tank and across it. west, south, east, north
export const LIMIT = [-603, -319, 632, 367], TILT = Math.atan2(-167, 1060);
export const hold = (o, dt) => {                                // brings the bike or the walker to a soft stop there; true while they lean on it
  const [w, s, e, n] = LIMIT, C = Math.cos(TILT), S = Math.sin(TILT), a = o.x * C + o.y * S, b = o.y * C - o.x * S, u = Math.max(w, Math.min(e, a)), v = Math.max(s, Math.min(n, b)); if (u === a && v === b) return false;
  o.x = u * C - v * S; o.y = u * S + v * C; if (o.speed > 2.5) o.speed = Math.max(2.5, o.speed - 45 * dt); return true;
};

// The arched bridge from the north ghat to the Sarveshwar temple: the only ground in the game that is not flat.
export const BRIDGE = { from: [37.95, 221.2], to: [42.05, 247.2], half: 3.3, rise: 1.7 };
// The boat jetty on the north ghat: where it leaves the edge, the way it points, how long it is and half its width.
export const PIER = { at: [130, 225.42], out: [-.1574, -.9875], long: 9.4, half: .95 };
export const onPier = (x, y, wide = PIER.half) => { const { at: [a, b], out: [u, v], long } = PIER, o = (x - a) * u + (y - b) * v; return o > -1.6 && o < long && Math.abs((x - a) * v - (y - b) * u) < wide; };
export const AARTI = [52.5, 56], DAAN = [88, 232];             // the aarti sthal, on the ghat of the middle island that faces east, in line with the Rath; where the mission floats its lamps, on the north ghat
// The road between the two tanks, north of the middle island and south of it: from, to, half its width.
export const CAUSEWAY = [[[-23.3, 250], [-42.8, 125.2], 8.1], [[-65.95, -51.7], [-90.9, -211.4], 8.7]];
export const onCauseway = (x, y, wide = 11, ends = 5) => CAUSEWAY.some(([[ax, ay], [bx, by]]) => { const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy), t = ((x - ax) * dx + (y - ay) * dy) / l; return t > ends && t < l - ends && Math.abs((x - ax) * dy - (y - ay) * dx) / l < wide; });
// The seven flat decks round the middle island, from an aerial photo: the outer edge, walked with the water on the right, and how far it stands out from the steps.
export const DECK = { up: .9, into: 4, wide: 3.4, long: 5.5, at: .12 };      // height; how far each reaches back over the walk; its ramp: width, length, how far along
export const DECKS = [[40, -29, 43.4, -8.2, 10], [13.7, 125.3, -5.5, 128.4, 8.8], [-72.4, 137.2, -92.1, 140.1, 7], [-146.3, 98.4, -149.3, 78.7, 7.4], [-158.4, 24.6, -161.3, 5.3, 8.3], [-120.5, -52.6, -100.2, -55.7, 9.8], [-38.5, -65.7, -17.9, -69, 8.8]]
  .map(([x, y, x2, y2, d]) => { const w = Math.hypot(x2 - x, y2 - y); return { x, y, dx: (x2 - x) / w, dy: (y2 - y) / w, w, d }; });
export const onDeck = (x, y) => {
  if (x < -170 || x > 52 || y < -75 || y > 146) return 0;
  for (const { x: a, y: b, dx, dy, w, d } of DECKS) { const u = (x - a) * dx + (y - b) * dy, s = (y - b) * dx - (x - a) * dy, D = d + DECK.into; if (u < 0 || u > w || s < 0 || s > D + DECK.long) continue; if (s <= D) return DECK.up; if (u > w * DECK.at && u < w * DECK.at + DECK.wide) return DECK.up * (1 - (s - D) / DECK.long); }
  return 0;
};
// Beside the bridge: how far from its middle line, to the side; null when not level with it. Its rails stand at BRIDGE.half.
export const offBridge = (x, y) => { const { from: [ax, ay], to: [bx, by] } = BRIDGE, dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy), t = ((x - ax) * dx + (y - ay) * dy) / l; return t < 0 || t > l ? null : ((x - ax) * dy - (y - ay) * dx) / l; };
export const deck = (x, y) => {                                 // how high the ground is here
  const { from: [ax, ay], to: [bx, by], half, rise } = BRIDGE, dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy), t = ((x - ax) * dx + (y - ay) * dy) / l / l;
  return t <= 0 || t >= 1 || Math.abs((x - ax) * dy - (y - ay) * dx) / l > half + .5 ? onDeck(x, y) : rise * Math.sin(Math.PI * t) ** 2;
};
// The Gita Mahotsav ground: the open strip between the north walk and the road. u runs east along it, v north across it.
export const FEST = { at: [303.7, 242.2], turn: Math.atan2(-167, 1060), long: [-72, 72], wide: [-14, 13.5] };
export const fair = (u, v) => { const { at: [x, y], turn } = FEST, c = Math.cos(turn), s = Math.sin(turn); return [x + u * c - v * s, y + u * s + v * c]; };
export const atFair = (x, y, more = 0) => { const { at: [a, b], turn, long, wide } = FEST, dx = x - a, dy = y - b, u = dx * Math.cos(turn) + dy * Math.sin(turn), v = dy * Math.cos(turn) - dx * Math.sin(turn); return u > long[0] - more && u < long[1] + more && v > wide[0] - more && v < wide[1] + more; };
