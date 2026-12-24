// Where things stand round the sarovar: no graphics here, so test.mjs can run it in Node.
// How far the player may go: west, south, east, north. The map goes on for another hundred metres, so the last streets never look cut off.
export const LIMIT = [-720, -490, 720, 570];
export const hold = (o, dt) => {                                // brings the bike or the walker to a soft stop there; true while they lean on it
  const [w, s, e, n] = LIMIT, x = Math.max(w, Math.min(e, o.x)), y = Math.max(s, Math.min(n, o.y)); if (x === o.x && y === o.y) return false;
  o.x = x; o.y = y; if (o.speed > 2.5) o.speed = Math.max(2.5, o.speed - 45 * dt); return true;
};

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
