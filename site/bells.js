// Brass temple bells on stone frames that a passer-by can ring.
import * as THREE from 'three';
export function ghanta(scene, { join, box, rod, ball, lathe }, walls, stone, spots) {      // spots: x, y, map heading
  const S = '#c9a58f', D = '#a3776c', BRASS = '#d0a040', frame = join([...[-1, 1].flatMap(s => [[box(.34, .3, .34), D, s * .95, .15], [box(.2, 2.3, .2), S, s * .95, 1.4], [box(.3, .1, .3), D, s * .95, 2.52]]), [box(2.5, .16, .26), S, 0, 2.64], [box(2.2, .1, .34), D, 0, 2.77], [ball(.11), S, 0, 2.92], [rod(.02, .2, 8), '#5b5044', 0, 2.5]]);
  const shell = join([[lathe([[.03, 0], [.1, -.03], [.14, -.1], [.155, -.24], [.18, -.34], [.235, -.4], [.24, -.425], [.215, -.42], [.16, -.34], [.12, -.1]], 28), BRASS], [new THREE.TorusGeometry(.035, .011, 8, 16), BRASS, 0, .03], [new THREE.TorusGeometry(.158, .006, 6, 28), '#a97a28', 0, -.25, 0, [1, 1, 1], [Math.PI / 2, 0, 0]], [rod(.011, .36, 6), '#6d5530', 0, -.24], [ball(.038), '#8d6a2a', 0, -.44], [rod(.012, .42, 6), '#b3342a', 0, -.67], [ball(.03), '#e9862a', 0, -.88]]);
  const metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .26, metalness: .9, side: THREE.DoubleSide });
  const list = spots.map(([x, y, turn]) => {
    const post = new THREE.Mesh(frame, stone), bell = new THREE.Mesh(shell, metal); post.position.set(x, 0, -y); post.rotation.y = -turn; bell.position.y = 2.42; post.add(bell); for (const m of [post, bell]) m.castShadow = m.receiveShadow = true; scene.add(post);
    for (const s of [-1, 1]) { const u = x + Math.cos(turn) * .95 * s, v = y - Math.sin(turn) * .95 * s; walls.add(u - .1, v, u + .1, v); } return { x, y, bell, far: 0, t: 0, ring() { this.far = .5; this.t = 0; } };
  });
  return { list, swing(dt) { for (const g of list) if (g.far > .002) { g.t += dt; g.far *= Math.exp(-dt * .75); g.bell.rotation.x = Math.sin(g.t * 4.6) * g.far; } } };
}
