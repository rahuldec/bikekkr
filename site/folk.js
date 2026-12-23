// The people: MakeHuman bodies dressed for Kurukshetra, moved by a recorded walk. The graphics card bends them, so a whole crowd costs a few draws.
import * as THREE from 'three';

// people who stay where they are: the ghats and shops add them here, people.js draws them. turn is about the upright axis, as in scatter()
export const stills = [];
export const stay = (kind, clip, list) => { for (const [x, y, h, turn, size = 1, dye] of list) stills.push({ kind, clip, x, y, h, heading: -turn, size, dye, look: Math.abs(Math.sin(x * 12.9 + y * 78.2) * 43758.5) % 1 }); };

export const MEN = ['boy', 'clerk', 'kurta', 'farmer', 'elder'], WOMEN = ['girl', 'mother', 'granny'];
const BONES = 21, RUNS = 20;

// a run, made here from the walk's bones: legs that kick up behind, bent arms, a lean. It starts on the same foot as the walk, so the two blend
function running(joints, all, clips) {
  const { fromHalfFloat, toHalfFloat } = THREE.DataUtils, P = (x, y, z) => new THREE.Vector3(x, y, z), [at, n] = clips.walk, w = BONES * 12, k = joints[0][1] / .917, { cells, pose } = poser({ joints }, true), foot = i => joints[11].reduce((s, v, j) => s + v * fromHalfFloat(all[(at + i) * w + 11 * 12 + 8 + j]), fromHalfFloat(all[(at + i) * w + 11 * 12 + 11]));
  let first = 0; for (let i = 1; i < n; i++) if (foot(i) > foot(first)) first = i;      // when the left foot is furthest forward
  for (let i = 0; i <= RUNS; i++) {
    const t = i / RUNS - first / n, turn = [0, .5].map(o => ((t + o) % 1 + 1) % 1);
    pose(P(0, (.885 + .035 * Math.cos(t * 4 * Math.PI + 2.2)) * k, 0), .2, turn.map((f, j) => { const s = Math.cos(f * 2 * Math.PI); return P((j ? .19 : -.19) * k, (1.08 - s * .1) * k, (-.12 + s * .27) * k); }),
      turn.map((f, j) => { const u = Math.max(0, f * 2 - 1); return P((j ? .075 : -.075) * k, (.1 + .52 * Math.sin(Math.PI * u ** .72)) * k, -.46 * Math.cos(f * 2 * Math.PI) * k + .06); }));
    for (let c = 0; c < w; c++) all[(clips.run[0] + i) * w + c] = toHalfFloat(cells[c]);
  }
}

export async function loadFolk(base = './people/') {
  const got = async (f, as) => { const r = await fetch(base + f); if (!r.ok) throw Error(f + ' ' + r.status); return r[as](); };
  const [info, bin] = await Promise.all([got('people.json', 'json'), fetch(base + 'people.bin.gz').then(r => { if (!r.ok) throw Error('people.bin.gz ' + r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); })]), pics = new THREE.TextureLoader().setPath(base), clips = {}, people = {};
  let row = 0; for (const [k, [, n]] of Object.entries(info.clips)) { clips[k] = [row, n]; row += n + 1; } clips.run = [row, RUNS]; row += RUNS + 1;            // one extra row: the first frame again, so clips loop smoothly
  await Promise.all(Object.entries(info.people).map(async ([name, p]) => {
    const map = await pics.loadAsync(name + '.webp'); map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = 4;
    const from = new Uint16Array(bin, p.anim, p.frames * BONES * 12), w = BONES * 12, all = new Uint16Array(row * w);
    for (const [k, [at, n]] of Object.entries(info.clips)) for (let i = 0; i <= n; i++) all.set(from.subarray((at + i % n) * w, (at + i % n + 1) * w), (clips[k][0] + i) * w);
    running(p.joints, all, clips);
    const bones = new THREE.DataTexture(all, BONES * 3, row, THREE.RGBAFormat, THREE.HalfFloatType); bones.minFilter = bones.magFilter = THREE.LinearFilter; bones.needsUpdate = true;
    people[name] = { stride: p.stride, joints: p.joints, map, bones, rows: row, lods: p.lods.map(l => {
      const g = new THREE.BufferGeometry(), put = (k, A, at, size, norm) => g.setAttribute(k, new THREE.BufferAttribute(new A(bin, at, l.n * size), size, norm));
      put('position', Uint16Array, l.pos, 4, true); put('normal', Int8Array, l.nor, 4, true); put('uv', Uint16Array, l.uv, 2, true); put('boneAt', Uint8Array, l.si, 4, false); put('boneBy', Uint8Array, l.sw, 4, true);
      g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, l.ix, l.t * 3), 1)); return g;
    }) };
  }));
  return { clips, people };
}

// act: x row in the bones picture, y row of a second pose, z how much of the second
const HEAD = `#include <common>
  attribute vec4 boneAt, boneBy; attribute vec3 act; uniform sampler2D bones; uniform float rows;
  mat4 bent(float r) { float y = (r + .5) / rows; mat4 m = mat4(0.); for (int i = 0; i < 4; i++) { float x = boneAt[i] * 3. + .5, w = boneBy[i]; if (w < .004) continue;
    m += w * mat4(texture2D(bones, vec2(x / ${BONES * 3}., y)), texture2D(bones, vec2((x + 1.) / ${BONES * 3}., y)), texture2D(bones, vec2((x + 2.) / ${BONES * 3}., y)), vec4(0.)); } return m; }`;
const BEND = 'mat4 bend = act.z < .01 ? bent(act.x) : act.z > .99 ? bent(act.y) : bent(act.x) * (1. - act.z) + bent(act.y) * act.z; vec3 rest = position * 2.4 - vec3(1., .2, 1.);';
const moved = (m, p, tint) => {
  m.onBeforeCompile = s => {
    s.uniforms.bones = { value: p.bones }; s.uniforms.rows = { value: p.rows };
    s.vertexShader = s.vertexShader.replace('#include <common>', HEAD).replace('#include <begin_vertex>', (tint ? '' : BEND) + 'vec3 transformed = (vec4(rest, 1.) * bend).xyz;');
    if (!tint) return;
    // the 1e-4: some corners of the far models have no normal, and normalize(0) is NaN, which reflections then spread over everything shiny
    s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', BEND + 'vec3 objectNormal = normalize((vec4(normal, 0.) * bend).xyz + vec3(0., 1e-4, 0.));');
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb *= mix(vec3(1.), vColor.rgb, clamp((diffuseColor.a - .84) * 7., 0., 1.));');      // only cloth takes the dye
  };
  m.customProgramCacheKey = () => 'folk' + tint; return m;
};

export function troupe(scene, { people }, most) {              // most: how many of each person at each level of detail
  const cast = Object.fromEntries(Object.entries(people).map(([name, p]) => {
    const skin = moved(new THREE.MeshStandardMaterial({ map: p.map, roughness: .82, alphaTest: .42, side: THREE.DoubleSide }), p, true), shade = moved(new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }), p, false);
    return [name, p.lods.map((g, k) => {
      const n = most[k], act = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage), mesh = new THREE.InstancedMesh(g, skin, n); g.setAttribute('act', act);
      mesh.customDepthMaterial = shade; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.setColorAt(0, new THREE.Color()); mesh.count = 0; scene.add(mesh); return { mesh, act, n };
    })];
  })), all = Object.values(cast).flat(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), at = new THREE.Vector3(), big = new THREE.Vector3(), hue = new THREE.Color(), turn = new THREE.Euler(0, 0, 0, 'YXZ');
  return {
    meshes: all.map(l => l.mesh), clear() { for (const l of all) l.mesh.count = 0; },
    add(name, level, x, h, y, heading, size, dye, a, b = 0, mix = 0, lean = 0) {       // map metres; heading 0 is north, clockwise
      const lods = cast[name]; let l = lods[level]; while (l && l.mesh.count >= l.n) l = lods[++level]; if (!l) return;
      const i = l.mesh.count++; l.mesh.setMatrixAt(i, M.compose(at.set(x, h, -y), lean ? q.setFromEuler(turn.set(0, Math.PI - heading, lean)) : q.setFromAxisAngle(Y, Math.PI - heading), big.setScalar(size))); l.mesh.setColorAt(i, hue.set(dye)); l.act.setXYZ(i, a, b, mix);
    },
    done() { for (const { mesh, act } of all) { mesh.visible = mesh.count > 0; if (mesh.visible) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = act.needsUpdate = true; } },
  };
}

// one person posed limb by limb: the player's rider. Places are in the bike's frame (x right, y up, z back); the person faces -z.
const PARENT = [-1, 0, 1, 2, 3, 2, 5, 6, 7, 0, 9, 10, 11, 2, 13, 14, 15, 0, 17, 18, 19], UP = new THREE.Vector3(0, 1, 0);
export function posed({ people }, name, dye) {
  const p = people[name], { cells, head, pose } = poser(p, false), bones = new THREE.DataTexture(cells, BONES * 3, 1, THREE.RGBAFormat, THREE.FloatType), own = { map: p.map, bones, rows: 1 };
  const g = p.lods[0].clone(); g.setAttribute('act', new THREE.InstancedBufferAttribute(new Float32Array(3), 3)); const mesh = new THREE.InstancedMesh(g, moved(new THREE.MeshStandardMaterial({ map: p.map, roughness: .82, alphaTest: .42, side: THREE.DoubleSide }), own, true), 1);
  mesh.customDepthMaterial = moved(new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }), own, false); mesh.setMatrixAt(0, new THREE.Matrix4().makeRotationY(Math.PI)); mesh.setColorAt(0, new THREE.Color(dye)); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  return { mesh, head, pose(...a) { pose(...a); bones.needsUpdate = true; } };
}
function poser(p, hold) {                                     // hold: whether to show the hands
  const v = (x, y, z) => new THREE.Vector3(x, y, z), J = p.joints.map(j => v(...j)), cells = new Float32Array(BONES * 12), Q = J.map(() => new THREE.Quaternion()), X = J.map(() => v()), turn = new THREE.Quaternion(), flip = a => v(-a.x, a.y, -a.z), d = v(), m = new THREE.Matrix4(), one = v(1, 1, 1), none = v(1e-4, 1e-4, 1e-4), o = v();
  const joint = b => { const q = PARENT[b]; Q[b].copy(Q[q]); X[b].subVectors(J[b], J[q]).applyQuaternion(Q[q]).add(X[q]); }, point = (b, dir) => { d.subVectors(J[b + 1], J[b]).applyQuaternion(Q[b]).normalize(); Q[b].premultiply(turn.setFromUnitVectors(d, dir)); };
  const reach = (b, to, pole) => {                            // two bones from joint b to a place, the middle joint pushed towards pole
    const l1 = J[b].distanceTo(J[b + 1]), l2 = J[b + 1].distanceTo(J[b + 2]), way = to.clone().sub(X[b]), D = Math.min(way.length(), (l1 + l2) * .999), k = (l1 * l1 - l2 * l2 + D * D) / (2 * D); way.normalize();
    const out = pole.clone().addScaledVector(way, -pole.dot(way)).normalize(), mid = X[b].clone().addScaledVector(way, k).addScaledVector(out, Math.sqrt(Math.max(0, l1 * l1 - k * k))), end = X[b].clone().addScaledVector(way, D);
    point(b, mid.sub(X[b]).normalize()); joint(b + 1); point(b + 1, end.sub(X[b + 1]).normalize()); joint(b + 2);
  };
  const head = v(); return { cells, head, pose(hip, lean, hands, feet) {        // hands and feet: [left, right]
    X[0].copy(flip(hip)); const back = v(0, Math.cos(lean), Math.sin(lean)); Q[0].setFromUnitVectors(UP, v(0, Math.cos(lean * .4), Math.sin(lean * .4)));
    for (const b of [1, 2]) { joint(b); Q[b].setFromUnitVectors(UP, back); } joint(3); Q[3].setFromUnitVectors(UP, v(0, Math.cos(lean * .5), Math.sin(lean * .5))); joint(4); Q[4].identity();
    for (const [i, s] of [[0, 1], [1, -1]]) {                 // the left of someone facing +z is at +x
      const c = i ? 13 : 5; joint(c); joint(c + 1); reach(c + 1, flip(hands[i]), v(s * .75, -.8, -.25)); joint(c + 4); reach(c + 4, flip(feet[i]), v(s * .35, .6, 1)); Q[c + 6].setFromEuler(new THREE.Euler(.12, s * .12, 0)); joint(c + 7);
    }
    for (let b = 0; b < BONES; b++) {
      const size = !hold && (b === 8 || b === 16) ? none : one; m.compose(o.set(0, 0, 0), Q[b], size); const e = m.elements, j = J[b], x = X[b];      // the hands on the grips are drawn by game.js
      for (let r = 0; r < 3; r++) { const at = b * 12 + r * 4; cells[at] = e[r]; cells[at + 1] = e[4 + r]; cells[at + 2] = e[8 + r]; cells[at + 3] = x.getComponent(r) - (e[r] * j.x + e[4 + r] * j.y + e[8 + r] * j.z); }
    }
    head.copy(flip(X[4]));
  } };
}
