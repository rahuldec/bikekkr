// What makes each house round the sarovar its own: rules that add ledges, balconies, sunshades, a stair room and unfinished pillars to a plain outline. No graphics here, so test.mjs can run it in Node.
const within = (p, x, y) => p.reduce((r, [ax, ay], i) => { const [bx, by] = p[(i + 1) % p.length]; return (ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax ? !r : r; }, false);
// p: outline, counter-clockwise; first: which of the four painted bays the walls start with, bay 2 is the balcony door; free(x, y, r): nothing stands within r; signed(x, y): a shop board hangs there; few: phones, only the large parts
// Gives boxes { x, y, tx, ty, w, d, lo, hi, tone }: middle, direction along the wall, half length along it, half depth across it, bottom, top; tone: wall, trim, iron or dark
export function house(p, floors, floor, first, seed, { free, signed, few }) {
  let s = seed * 7919 + 13; const chance = k => { s = s * 48271 % 2147483647; return s / 2147483647 < k; }, out = [], top = floors * floor;
  const ledges = chance(.7), solid = few || chance(.45), shades = !few && chance(.75), coping = chance(.6), pillars = chance(.28);
  for (const [i, [ax, ay]] of p.entries()) {
    const [bx, by] = p[(i + 1) % p.length], l = Math.hypot(bx - ax, by - ay); if (l < 1) continue;
    const tx = (bx - ax) / l, ty = (by - ay) / l, nx = ty, ny = -tx, add = (along, off, w, d, lo, hi, tone) => out.push({ x: ax + tx * along + nx * off, y: ay + ty * along + ny * off, tx, ty, w, d, lo, hi, tone });
    if (coping) add(l / 2, 0, l / 2 + .1, .13, top + .68, top + .78, 'trim');
    if (!free(ax + tx * l / 2 + nx * 1.5, ay + ty * l / 2 + ny * 1.5, 1.4)) continue;                                    // a neighbour's wall is right there
    if (ledges) for (let f = 1; f <= floors; f++) add(l / 2, .06, l / 2 + .14, .1, f * floor - .1, f * floor + .06, 'trim');
    const n = Math.max(1, Math.round(l / 3.2)), wide = l / n;
    for (let f = 1; f < floors; f++) for (let k = 0; k < n; k++) {
      const at = (k + .5) * wide, up = f * floor, x = ax + tx * at + nx * .6, y = ay + ty * at + ny * .6; if (f === 1 && signed(x, y)) continue;
      if ((first + k) % 4 !== 2) { if (shades) add(at, .22, wide * .27, .24, up + 2.42, up + 2.5, 'trim'); continue; }
      if (!free(ax + tx * at + nx * 1.5, ay + ty * at + ny * 1.5, 1.4)) continue; const w = wide * .46, deep = 1;
      add(at, deep / 2, w, deep / 2, up - .14, up, 'trim');
      if (solid) { add(at, deep - .05, w, .05, up, up + .85, 'wall'); for (const e of [-1, 1]) add(at + e * (w - .05), deep / 2 - .05, .05, deep / 2 - .05, up, up + .85, 'wall'); add(at, deep - .05, w + .03, .08, up + .85, up + .92, 'trim'); } else {
        add(at, deep - .04, w, .03, up + .9, up + .96, 'iron'); for (const e of [-1, 1]) add(at + e * (w - .03), deep / 2, .03, deep / 2, up + .9, up + .96, 'iron');
        const bars = Math.round(w / .16); for (let b = 0; b <= bars; b++) add(at - w + .03 + (w * 2 - .06) * b / bars, deep - .04, .014, .014, up, up + .9, 'iron');
      }
    }
  }
  const [mx, my] = p.reduce(([x, y], [a, b]) => [x + a / p.length, y + b / p.length], [0, 0]), [ax, ay] = p[0], [bx, by] = p[1], l = Math.hypot(bx - ax, by - ay) || 1, tx = (bx - ax) / l, ty = (by - ay) / l;
  if (chance(.6)) {                                           // the room where the stairs come out on the roof, near one corner, clear of the water tank in the middle
    const [cx, cy] = p[chance(.5) ? 0 : 2 % p.length], x = cx + (mx - cx) * .42, y = cy + (my - cy) * .42, part = (w, d, lo, hi, tone, along = 0, off = 0) => ({ x: x + tx * along + ty * off, y: y + ty * along - tx * off, tx, ty, w, d, lo: top + lo, hi: top + hi, tone });
    if (Math.hypot(x - mx, y - my) > 2.3 && [[-1.4, -1.6], [1.4, -1.6], [1.4, 1.6], [-1.4, 1.6]].every(([a, o]) => within(p, x + tx * a + ty * o, y + ty * a - tx * o))) out.push(part(1.15, 1.4, 0, 2.3, 'wall'), part(1.35, 1.6, 2.3, 2.42, 'trim'), part(.42, .02, .05, 1.95, 'dark', 0, 1.41));
  }
  if (pillars) for (const [x, y] of p) {                      // iron-ready pillars for the floor that never came; only at corners with room for one behind the wall
    const k = Math.hypot(mx - x, my - y) || 1, px = x + (mx - x) / k * .45, py = y + (my - y) / k * .45; if ([[-.2, -.2], [.2, -.2], [.2, .2], [-.2, .2]].every(([a, o]) => within(p, px + tx * a + ty * o, py + ty * a - tx * o))) out.push({ x: px, y: py, tx, ty, w: .13, d: .13, lo: top, hi: top + 1.5, tone: 'trim' });
  }
  return out;
}
