// Rounds the edges of a BoxGeometry without adding a vertex: each face shrinks by the bevel, and strips between the faces blend their normals.
const sides = [0, 1, 2].flatMap(axis => [1, -1].map(sign => [axis, sign]));      // the order BoxGeometry lays out its faces, four corners each
export function bevel(g, w, h, d, runs = false) {                 // runs: carries on along x into the next piece, so its ends stay square and no groove shows at the joint
  const size = [w, h, d], least = Math.min(...size); if (least < .04) return g;      // slats and rails: too thin for a rounded edge to show
  const cut = Math.min(.04, least * .15), p = g.attributes.position.array, at = {}, ix = [...g.index.array];
  sides.forEach(([axis], f) => { for (let v = f * 4; v < f * 4 + 4; v++) { const s = [0, 1, 2].map(k => Math.sign(p[v * 3 + k])); at[axis + ':' + s] = v; for (const k of [0, 1, 2]) if (k !== axis && !(runs && k === 0)) p[v * 3 + k] -= s[k] * cut; } });
  const face = (out, ...c) => { const [a, b, e] = c.map(v => p.subarray(v * 3, v * 3 + 3)), u = b.map((n, k) => n - a[k]), t = e.map((n, k) => n - a[k]);
    ix.push(...((u[1] * t[2] - u[2] * t[1]) * out[0] + (u[2] * t[0] - u[0] * t[2]) * out[1] + (u[0] * t[1] - u[1] * t[0]) * out[2] > 0 ? c : c.reverse())); };
  for (const a of [1, -1]) for (const b of [1, -1]) {
    for (const k of [0, 1, 2]) { const i = (k + 1) % 3, j = (k + 2) % 3, s = e => { const q = []; q[k] = e; q[i] = a; q[j] = b; return q; }, out = s(0), v = (axis, e) => at[axis + ':' + s(e)]; face(out, v(i, -1), v(i, 1), v(j, 1)); face(out, v(i, -1), v(j, 1), v(j, -1)); }
    for (const c of [1, -1]) { const s = [a, b, c]; face(s, ...[0, 1, 2].map(axis => at[axis + ':' + s])); }
  }
  g.setIndex(ix); return g;
}
