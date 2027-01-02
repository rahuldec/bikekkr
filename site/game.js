import { bevel } from './bevel.js';
import { worn, litter, aged, coated } from './wear.js';
import { asphalt, wild, plants, contact, footprint, lapping } from './ground.js';
import * as THREE from 'three';
import { Lines, newBike, step, crash, FALL, RISE, GEARS } from './bike.js';
import { shine, shineOn, evening } from './night.js';
import { distant, lite, loadArt, photo, wallMaterials, trees, grass, waterSurface, pipeline, mirrored, surroundings } from './look.js';
import { streetLife, sculpt, shape } from './street.js';
import { KINDS, over, Traffic } from './drive.js';
import { fleet } from './fleet.js';
import { drive, room, ENDS } from './thar.js';
import { Motor, render, RATE, ALTO as PETROL, THAR as DIESEL } from './engine.js';
import { Boarding, swing as swingDoor } from './board.js';
import { hero } from './hero.js';
import { parkings } from './lot.js';
import { Crowd } from './walk.js';
import { peopleLook, runs } from './people.js';
import { STRIDE, loadFolk, posed, stills } from './folk.js';
import { Foot } from './foot.js';
import { ambience } from './ambience.js';
import { flock, aloft, PIGEON } from './flock.js';
import { alive } from './alive.js';
import { Mission, Run, GHAT, dare, link } from './mission.js';
import { t as tr, label as put, speak as translate, inHindi, HI } from './lang.js';
import { Purse, SHOP, clockText } from './save.js';
import { LINES, ASK, THANKS, GUIDE, say, nearest, COPS } from './talk.js';
import { house } from './house.js';
import { FAST, Police } from './police.js';
import { fest } from './fest.js';
import { rain } from './weather.js';
import { isle, grove, onIsle } from './isle.js';
import { fallen } from './fallen.js';
import { solidCars } from './tumble.js';
import { camera as photographer } from './photo.js';
import { diyas } from './diyas.js';
import { ghanta } from './bells.js';
import { aarti } from './aarti.js';
import { koop, atKoop, front, KOOP } from './koop.js';
import { Boat, DOCK, TOUR, berthed } from './boat.js';
import { vessel } from './vessel.js';
import { effects } from './effects.js';
import { rath, temple, banks, tower, tricolour } from './sarovar.js';
import { ghatLife } from './ghat.js';
import { splendor } from './splendor.js';
import { LIMIT, TILT, AARTI, DAAN, hold, deck, onCauseway, onPier, BRIDGE, PIER, fair, atFair } from './plots.js';

const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const V = (x, h, y) => new THREE.Vector3(x, h, -y);          // map metres (east, up, north) to three.js
const pause = () => new Promise(r => setTimeout(r));
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = list => list[Math.floor(rnd() * list.length)];
const pairs = (flat, from = 0) => { const p = []; for (let i = from; i < flat.length; i += 2) p.push([flat[i] / 10, flat[i + 1] / 10]); return p; };
const area = p => p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * y; }, 0) / 2;
const ccw = p => area(p) < 0 ? p.reverse() : p;
const edges = p => p.map((a, i) => [...a, ...p[(i + 1) % p.length]]);
const middle = p => [p.reduce((s, a) => s + a[0], 0) / p.length, p.reduce((s, a) => s + a[1], 0) / p.length];
const progress = f => { $('bar').style.transform = `scaleX(${f})`; $('track').setAttribute('aria-valuenow', Math.round(f * 100)); };

const FLOOR = 3.2, CHAMFER = .14, WATER = -0.74, FAR = 850, NEAR = lite ? 40 : 75;
const HOUSE = 0, TEMPLE = 1, BIG = 4;
const SARVAR = [[-490, 343], [-570, -159], [490, -326], [570, 176]];   // the mapped outer edge of Brahma Sarovar
const RATH = [-5, 58], FLAG = [-70, 32];

// ---------- geometry helpers ----------
class Mesher {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  quad(a, b, c, d, n, uv, col) {                              // corners counter-clockwise seen from the front
    const k = this.p.length / 3;
    for (const v of [a, b, c, d]) { this.p.push(...v); this.n.push(...n); this.c.push(...col); }
    this.u.push(...uv); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  flat(poly, h, col, scale = 1) {                             // poly counter-clockwise
    const k = this.p.length / 3;
    for (const [x, y] of poly) { this.p.push(x, h, -y); this.n.push(0, 1, 0); this.c.push(...col); this.u.push(x * scale, y * scale); }
    for (const t of poly.length === 4 && convex(poly) ? [[0, 1, 2], [0, 2, 3]] : THREE.ShapeUtils.triangulateShape(poly.map(a => new THREE.Vector2(...a)), [])) this.i.push(k + t[0], k + t[1], k + t[2]);
  }
  wall(ax, ay, bx, by, lo, hi, col, uv) {
    const l = Math.hypot(bx - ax, by - ay) || 1;
    this.quad([ax, lo, -ay], [bx, lo, -by], [bx, hi, -by], [ax, hi, -ay], [(by - ay) / l, 0, (bx - ax) / l], uv, col);
  }
  block({ x, y, tx, ty, w, d, lo, hi }, col, round) {          // a box standing along the direction tx, ty; round: with bevelled edges
    if (round && Math.min(w, d, (hi - lo) / 2) >= .05) {
      const g = box(w * 2, hi - lo, d * 2), k = this.p.length / 3, { position: { array: p }, normal: { array: n } } = g.attributes;
      for (let i = 0; i < p.length; i += 3) { const across = -p[i + 2], out = -n[i + 2]; this.p.push(x + tx * p[i] - ty * across, (lo + hi) / 2 + p[i + 1], -(y + ty * p[i] + tx * across)); this.n.push(tx * n[i] - ty * out, n[i + 1], -(ty * n[i] + tx * out)); this.u.push(p[i] + p[i + 2], p[i + 1] + p[i + 2]); this.c.push(...col); }
      for (const i of g.index.array) this.i.push(k + i); return;
    }
    const c = [[-w, d], [w, d], [w, -d], [-w, -d]].map(([a, o]) => [x + tx * a + ty * o, y + ty * a - tx * o]), k = this.p.length / 3; c.forEach((a, i) => { const b = c[(i + 1) % 4], l = i % 2 ? d : w; this.wall(...a, ...b, lo, hi, col, [0, lo, l * 2, lo, l * 2, hi, 0, hi]); });
    this.flat(c, hi, col); this.quad(...[3, 2, 1, 0].map(i => [c[i][0], lo, -c[i][1]]), [0, -1, 0], [0, 0, 1, 0, 1, 1, 0, 1], col);
  }
  mesh(material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); if (this.lane) g.setAttribute('lane', new THREE.Float32BufferAttribute(this.lane, 3));
    g.setIndex(this.i);
    return new THREE.Mesh(g, material);
  }
}
const convex = p => edges(p).every(([ax, ay, bx, by], i) => { const [cx, cy] = p[(i + 2) % 4]; return (bx - ax) * (cy - by) - (by - ay) * (cx - bx) >= 0; });
const rgb = hex => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };

// join simple shapes into one coloured geometry: [geometry, colour, x, up, z, scale?, rotation?]
function join(parts) {
  const p = [], n = [], c = [], ix = [], big = [];             // big: the corners of parts large enough to matter far away
  for (const [geo, hex, x = 0, y = 0, z = 0, s = [1, 1, 1], r = [0, 0, 0]] of parts) {
    const g = geo.clone(), col = rgb(hex), first = p.length / 3, count = g.attributes.position.count, own = g.index ? g.index.array : null, corners = own ? own.length : count;
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)));
    for (const v of g.attributes.position.array) p.push(v); for (const v of g.attributes.normal.array) n.push(v);
    const from = ix.length; for (let i = 0; i < corners; i++) ix.push(first + (own ? own[i] : i)); for (let i = 0; i < count; i++) c.push(...col);
    g.computeBoundingBox(); const wide = g.boundingBox.getSize(new THREE.Vector3()).toArray().sort((a, b) => b - a); if (wide[0] > .5 && wide[1] > .13) big.push([from, ix.length]);
  }
  const g = new THREE.BufferGeometry(); for (const [name, list] of [['position', p], ['normal', n], ['color', c]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, 3)); g.setIndex(ix);
  const few = big.flatMap(([a, b]) => ix.slice(a, b)); let plain = null;
  if (few.length < ix.length * .75) g.userData.coarse = () => { if (!plain) { plain = new THREE.BufferGeometry(); for (const k in g.attributes) plain.setAttribute(k, g.attributes[k]); plain.setIndex(few); } return plain; };
  return g;
}
const box = (w, h, d, runs) => bevel(new THREE.BoxGeometry(w, h, d), w, h, d, runs);
const rod = (r, h, seg = 8, top = r) => new THREE.CylinderGeometry(top, r, h, seg);
const ball = (r, a = 12, b = 8) => new THREE.SphereGeometry(r, a, b);
const lathe = (pts, seg) => new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(...a)), seg);
function tube(a, b, r) {                                      // a rod between two points, as a join() part
  const d = new THREE.Vector3().subVectors(b, a), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  const m = a.clone().addScaledVector(d, .5);
  return (hex) => [rod(r, d.length(), 8), hex, m.x, m.y, m.z, [1, 1, 1], [e.x, e.y, e.z]];
}

// ---------- scene ----------
const scene = new THREE.Scene();
const far = [];                                               // [object, x, y, reach], hidden when out of range
const paint = coated(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .74 })), iron = coated(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .4, metalness: .12 }), true);
const layer = (name, metres, order, look) => photo(name, metres, { flat: true, roughness: .95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -order, polygonOffsetUnits: -order * 4, ...look });
let stone;                                                    // smooth carved stone, made once the photos are in

const DETAIL = lite ? 45 : 85, splits = [];                   // beyond this many metres models lose their small parts and their shadow
function refine(x, y) {                                        // share the models of each cell between its detailed and its plain mesh
  for (const s of splits) {
    if (!s.near.visible && !s.away.visible) continue; const close = Math.hypot(s.x - x, s.y - y) < s.wide + DETAIL + 20; if (!close && s.near.count === 0) continue;
    let a = 0, b = 0; s.at.forEach(([u, v], i) => { const near = Math.hypot(u - x, v - y) < DETAIL, to = near ? s.near : s.away, k = near ? a++ : b++; to.instanceMatrix.array.set(s.all.subarray(i * 16, i * 16 + 16), k * 16); if (s.hues) to.instanceColor.array.set(s.hues.subarray(i * 3, i * 3 + 3), k * 3); });
    s.near.count = a; s.away.count = b; for (const m of [s.near, s.away]) { m.instanceMatrix.needsUpdate = true; if (s.hues) m.instanceColor.needsUpdate = true; }
  }
}
function scatter(geometry, items, size, reach, material = paint, from = 0) {   // items: [x, y, up, turn, scale, colour?]; returns each mesh with its items
  if (lite && material.userData.decal) size = reach = Infinity;      // flat patches: one group for the whole map
  else if (lite && reach < 130 && !from) size = Math.max(size, 90);      // small things close by: fewer, larger groups cost a phone less than precise culling
  const made = [], cells = new Map(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  for (const it of items) { const k = Math.floor(it[0] / size) + ',' + Math.floor(it[1] / size); cells.has(k) ? cells.get(k).push(it) : cells.set(k, [it]); }
  for (const list of cells.values()) {
    const mesh = new THREE.InstancedMesh(geometry, material, list.length);
    list.forEach(([x, y, h, turn, s, hex], i) => {
      mesh.setMatrixAt(i, m.compose(V(x, h, y), q.setFromAxisAngle(up, turn), new THREE.Vector3().setScalar(s)));
      if (hex) mesh.setColorAt(i, col.set(hex));
    });
    geometry.boundingSphere ?? geometry.computeBoundingSphere(); mesh.castShadow = from <= 0 && !material.userData.decal; mesh.receiveShadow = !material.userData.decal; mesh.userData.from = from; mesh.userData.tall = (geometry.boundingSphere.radius + (reach < 130 ? 9 : 0)) * Math.max(...list.map(i => i[4])); { const [x, y] = middle(list); mesh.userData.wide = Math.max(...list.map(p => Math.hypot(p[0] - x, p[1] - y))); } mesh.computeBoundingSphere(); if (reach < 130) mesh.layers.set(1);   // layer 1: small things that reflections leave out
    scene.add(mesh); made.push([mesh, list]); far.push([mesh, ...middle(list), reach + size * (from ? 0 : 1), from]);
    if (!geometry.userData.coarse || from || reach < 130) continue;
    const away = new THREE.InstancedMesh(geometry.userData.coarse(), material, list.length), [x, y] = middle(list); away.instanceMatrix.array.set(mesh.instanceMatrix.array); if (mesh.instanceColor) away.instanceColor = mesh.instanceColor.clone();
    away.receiveShadow = true; Object.assign(away.userData, mesh.userData); away.boundingSphere = mesh.boundingSphere; mesh.count = 0; scene.add(away); far.push([away, x, y, reach + size, 0]);
    splits.push({ near: mesh, away, x, y, wide: Math.max(...list.map(p => Math.hypot(p[0] - x, p[1] - y))), at: list, all: mesh.instanceMatrix.array.slice(), hues: mesh.instanceColor?.array.slice() });
  }
  return made;
}

async function build(city) {
  const walls = new Lines(20), roads = new Lines(40), solid = new Lines(20);
  const block = p => { for (const e of edges(p)) walls.add(...e); };

  // ground, with holes where the sarovars are
  const ponds = city.water.map(w => ccw(pairs(w)));
  const E = 6000, rim = [[-E, -E], [E, -E], [E, E], [-E, E]].map(a => new THREE.Vector2(...a));
  const holes = ponds.map(p => [...p].reverse().map(a => new THREE.Vector2(...a)));
  const sheet = (outer, inner, h, col) => {
    const m = new Mesher(); for (const v of [...outer, ...inner.flat()]) { m.p.push(v.x, h, -v.y); m.n.push(0, 1, 0); m.c.push(...col); m.u.push(0, 0); }
    for (const t of THREE.ShapeUtils.triangulateShape(outer, inner)) m.i.push(...t); return m;
  };
  const ground = sheet(rim, holes, 0, rgb('#b3a37f')).mesh(wild(photo('earth', 3.4, { flat: true, roughness: 1 })));
  ground.receiveShadow = true; ground.renderOrder = -10; scene.add(ground);

  const soaked = m => mirrored(m, 'wet * (.03 + .42 * pool)');      // rain leaves puddles that show the sky and the lamps
  const lay = (mesher, order, name, metres, look, wear = m => m) => { const m = mesher.mesh(wear(layer(name, metres, order, look))); m.receiveShadow = true; m.renderOrder = order - 10; scene.add(m); };
  const lawn = new Mesher(); for (const g of city.green) lawn.flat(ccw(pairs(g)), .012, rgb('#7f8f4c'));
  lay(lawn, 2, 'grass', 2.2);
  lay(sheet(ccw([...SARVAR]).map(a => new THREE.Vector2(...a)), holes.filter((_, i) => Math.abs(area(ponds[i])) > 60000), .008, rgb('#b38f82')), 1, 'paving', 3, {}, m => soaked(worn(m)));   // the stone walk around Brahma Sarovar

  // streets: a dusty shoulder, then the carriageway, then paint
  const shoulder = new Mesher(), tarmac = new Mesher(), lines = new Mesher(); for (const m of [shoulder, tarmac, lines]) m.lane = [];
  const ribbon = (m, pts, w, h, col) => {
    const base = m.p.length / 3; let run = 0;
    pts.forEach(([x, y], i) => {
      const [ax, ay] = pts[Math.max(0, i - 1)], [bx, by] = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(bx - ax, by - ay) || 1;
      const nx = -(by - ay) / l, ny = (bx - ax) / l;
      if (i) run += Math.hypot(x - ax, y - ay);
      for (const s of [1, -1]) { m.p.push(x + nx * s * w / 2, h, -(y + ny * s * w / 2)); m.n.push(0, 1, 0); m.c.push(...col); m.u.push(s * w / 12, run / 6); m.lane?.push(-s * w / 2, run, w / 2); }
      if (i) { const k = base + i * 2; m.i.push(k - 2, k - 1, k, k - 1, k + 1, k); }
    });
  };
  const drawn = [];
  for (const r of city.roads) {
    const w = r[0] / 10, pts = pairs(r, 1).filter((p, i, a) => !i || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > .05);
    if (pts.length < 2) continue;
    const paved = w < 6 && pts.every(([x, y]) => edges(SARVAR).every(([ax, ay, bx, by]) => (bx - ax) * (y - ay) - (by - ay) * (x - ax) > -2));   // the walks around the tank are stone, not tarmac
    if (!paved) ribbon(shoulder, pts, w + 2.2, .015, rgb('#a8977a'));
    if (!paved || w > 5) ribbon(tarmac, pts, w, .03, rgb(w >= 7 ? '#7b7a78' : '#85807a')), drawn.push([pts, w]);
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l, dy = (by - ay) / l;
      roads.add(ax, ay, bx, by, w);
    }
  }
  // road paint: dashes down the middle and a line along each edge, but none across a junction; zebra crossings where pilgrims walk over
  const WHITE = rgb('#e6e3d6'), crossed = (x, y, own) => drawn.some(o => o !== own && o[1] > 4 && o[0].some(([bx, by], i) => { if (!i) return false; const [ax, ay] = o[0][i - 1], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(ax + dx * t - x, ay + dy * t - y) < o[1] / 2 + .4; }));
  const zebras = [[-60, 372], [60, 300], [300, 262], [-96, -278], [300, -326], [-592, 60], [592, 60]].map(([x, y]) => { const n = roads.nearest(x, y, 60), [ax, ay, bx, by, w] = n.line, l = Math.hypot(bx - ax, by - ay); return { x: n.x, y: n.y, dx: (bx - ax) / l, dy: (by - ay) / l, w }; });
  for (const { x, y, dx, dy, w } of zebras) for (let o = -w / 2 + .55; o < w / 2 - .3; o += .9) { const u = x - dy * o, v = y + dx * o; ribbon(lines, [[u - dx * 1.5, v - dy * 1.5], [u + dx * 1.5, v + dy * 1.5]], .46, .04, WHITE); }
  for (const road of drawn) if (road[1] >= 7) for (const [i, [bx, by]] of road[0].entries()) { if (!i) continue;
    const [ax, ay] = road[0][i - 1], w = road[1], l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l, dy = (by - ay) / l, spot = (d, o) => [ax + dx * d - dy * o, ay + dy * d + dx * o], free = (d, o) => !crossed(...spot(d, o), road) && !zebras.some(z => Math.hypot(z.x - spot(d, 0)[0], z.y - spot(d, 0)[1]) < 3.4);
    for (let d = 1.5; d + 3 < l; d += 8) if (free(d, 0) && free(d + 3, 0)) ribbon(lines, [spot(d, 0), spot(d + 3, 0)], .15, .04, WHITE);
    for (const s of [-1, 1]) { const o = s * (w / 2 - .42), n = Math.ceil(l / 5); for (let k = 0; k < n; k++) if (free(k * l / n, o) && free((k + 1) * l / n, o)) ribbon(lines, [spot(k * l / n, o), spot((k + 1) * l / n, o)], .11, .04, WHITE); }
  }
  const rails = new Mesher();
  for (const r of city.rails) { const p = pairs(r); ribbon(shoulder, p, 4.6, .02, rgb('#7d726a')); ribbon(rails, p, 1.75, .05, rgb('#4a3f3a')); ribbon(rails, p, 1.55, .055, rgb('#8a7d74')); }
  lay(shoulder, 3, 'earth', 2.6, {}, wild); lay(rails, 4, 'earth', 1.2); lay(tarmac, 5, 'road', 3.2, { roughness: .84, patchy: .15, strength: .8 }, m => soaked(asphalt(m))); lay(lines, 6, 'road', 3.2, { roughness: .7 }, m => asphalt(m, true));
  progress(.4); await pause();

  // sarovars: stone steps going down into still water
  const steps = new Mesher(), wet = new Mesher(), quay = new Mesher(), bathing = [], island = (x, y) => Math.hypot(x - 36, y - 199) < 42, TREAD = .75;
  for (const p of ponds) {
    block(p);
    const big = Math.abs(area(p)) > 60000;
    const mitre = p.map(([x, y], i) => {                        // where each corner moves for one metre of inset
      const [ax, ay] = p.at(i - 1), [bx, by] = p[(i + 1) % p.length], l = Math.hypot(x - ax, y - ay) || 1, m = Math.hypot(bx - x, by - y) || 1;
      const ux = (x - ax) / l, uy = (y - ay) / l, vx = (bx - x) / m, vy = (by - y) / m, d = Math.max(.3, 1 + ux * vx + uy * vy);
      return [(-uy - vy) / d, (ux + vx) / d];
    });
    for (const [i, [ax, ay, bx, by]] of edges(p).entries()) {
      const l = Math.hypot(bx - ax, by - ay); if (l < .1) continue;
      const nx = -(by - ay) / l, ny = (bx - ax) / l, [px, py] = mitre[i], [qx, qy] = mitre[(i + 1) % p.length];
      if (onCauseway((ax + bx) / 2, (ay + by) / 2)) { quay.wall(bx, by, ax, ay, -1.4, .02, rgb('#9a9184'), [0, 0, 1, 0, 1, 1, 0, 1]); quay.wall(bx, by, ax, ay, -1.4, -.6, rgb('#4a4c38'), [0, 0, 1, 0, 1, 1, 0, 1]); continue; }
      if (big && island((ax + bx) / 2, (ay + by) / 2)) { quay.wall(bx, by, ax, ay, -1.4, .02, rgb('#a5412f'), [0, 0, 1, 0, 1, 1, 0, 1]); quay.wall(bx, by, ax, ay, -1.4, -.62, rgb('#3d4430'), [0, 0, 1, 0, 1, 1, 0, 1]); continue; }
      if (deck((ax + bx) / 2 - nx * .6, (ay + by) / 2 - ny * .6)) { quay.wall(bx, by, ax, ay, -1.4, .02, rgb('#d9d2ca'), [0, 0, 1, 0, 1, 1, 0, 1]); continue; }      // under a deck
      bathing.push([ax, ay, bx, by]); const cuts = big ? Math.max(1, Math.round(l / 2.6)) : 1;    // slab by slab, each worn differently
      for (let k = 0; k < 5; k++) for (let q = 0; q < cuts; q++) {
        const o = k * TREAD, z = -k * .2, worn = .8 + rnd() * .34, c = rgb(['#c79c84', '#bb8a72', '#8d6650', '#5d5138', '#454a2c'][k]).map((v, i) => v * worn * (i === 1 && k > 1 ? 1 + rnd() * .16 : 1)), mix = (a, b, f) => a + (b - a) * f, P0 = [ax + px * o, ay + py * o], P1 = [bx + qx * o, by + qy * o], O0 = [ax + px * (o + TREAD), ay + py * (o + TREAD)], O1 = [bx + qx * (o + TREAD), by + qy * (o + TREAD)];
        const [A, B, C, D] = [[P0, P1, q], [P0, P1, q + 1], [O0, O1, q + 1], [O0, O1, q]].map(([u, v, n]) => [mix(u[0], v[0], n / cuts), mix(u[1], v[1], n / cuts)]), into = k > 1 ? wet : steps;
        into.quad([A[0], z - .2, -A[1]], [B[0], z - .2, -B[1]], [B[0], z, -B[1]], [A[0], z, -A[1]], [nx, 0, -ny], [0, 0, 1, 0, 1, 1, 0, 1], c);
        into.quad([A[0], z - .2, -A[1]], [B[0], z - .2, -B[1]], [C[0], z - .2, -C[1]], [D[0], z - .2, -D[1]], [0, 1, 0], [0, 0, 1, 0, 1, 1, 0, 1], c);
      }
    }
  }
  const stairs = steps.mesh(lapping(worn(photo('paving', 1.9, { side: THREE.DoubleSide })), WATER)); stairs.receiveShadow = true; scene.add(stairs);
  const damp = wet.mesh(lapping(photo('paving', 1.9, { side: THREE.DoubleSide, roughness: .5 }), WATER)); damp.receiveShadow = true; scene.add(damp);   // the steps the water keeps wet
  const front = quay.mesh(lapping(photo('plaster', 2, { side: THREE.DoubleSide }), WATER)); front.receiveShadow = true; scene.add(front);
  const water = waterSurface(ponds, WATER); scene.add(water.root);

  const kit = () => ({ join, box, rod, ball, lathe, tube, scatter, place, scene, photo, stone, iron, walls, roads, lite });
  // buildings, in blocks so that distant ones can be skipped
  const { upper: upperMat, street: streetMat, carved: carvedMat } = wallMaterials(), roofMat = photo('plaster', 3);
  const cells = new Map(), tanks = [], towers = [], homes = [], S = 220;
  const tints = ['#f0dcb4', '#f5efe2', '#e8b98c', '#dcc3a0', '#cfe0d8', '#f0c9b4', '#e6d27e', '#c98f70', '#d8d4ca', '#b9cfe0', '#efe3c6'].map(rgb);
  const brick = rgb('#c07a58'), sand = rgb('#d6a582'), slab = rgb('#a79f92');
  for (const [n, b] of city.buildings.entries()) {
    if (n % 4000 === 0) { progress(.4 + .45 * n / city.buildings.length); await pause(); }
    const [kind, floors] = b, p = ccw(pairs(b, 2)), [mx, my] = middle(p), size = Math.sqrt(area(p));
    if (kind === TEMPLE && Math.hypot(mx - 36, my - 199) < 12) { const small = p.map(([x, y]) => [mx + (x - mx) * .66, my + (y - my) * .66]); block(small); temple(kit(), small); continue; }   // the map's outline is the platform; the temple stands in the middle of it
    block(p); for (const e of edges(p)) solid.add(...e);
    const key = Math.floor(mx / S) + ',' + Math.floor(my / S);
    if (!cells.has(key)) cells.set(key, { holy: new Mesher(), up: new Mesher(), low: new Mesher(), roof: new Mesher(), x: mx, y: my });
    const cell = cells.get(key), h = kind === TEMPLE ? 3.6 : floors * FLOOR, plain = kind === TEMPLE;
    const tint = plain ? sand : kind === BIG ? (rnd() < .5 ? brick : tints[1]) : pick(tints), shift = Math.floor(rnd() * 4) / 4;
    // the corners that stick out are cut off at a slant, as a mason does; the outline without them is for the roof
    const sides = edges(p), roof = [], cut = sides.map(([ax, ay, bx, by], i) => { const [cx, cy, dx, dy] = sides[(i + 1) % sides.length], u = Math.hypot(bx - ax, by - ay), v = Math.hypot(dx - cx, dy - cy); return !plain && u > .8 && v > .8 && ((bx - ax) * (dy - cy) - (by - ay) * (dx - cx)) / (u * v) > .3 ? CHAMFER : 0; });      // at the end of each side
    for (const [i, [ax, ay, bx, by]] of sides.entries()) {
      const l = Math.hypot(bx - ax, by - ay); if (l < .05) { roof.push([ax, ay]); continue; }
      if (plain) { roof.push([ax, ay]); const n = Math.max(1, Math.round(l / 3.4)); cell.holy.wall(ax, ay, bx, by, 0, h + .3, tint, [0, 0, n, 0, n, 1, 0, 1]); continue; }
      const bays = Math.max(1, Math.round(l / 3.2)) / 4, on = d => [ax + (bx - ax) * d / l, ay + (by - ay) * d / l], from = cut[(i || sides.length) - 1], to = l - cut[i], put = ([ax, ay], [bx, by], a, z) => {
        cell.low.wall(ax, ay, bx, by, 0, FLOOR, tint, [a, 0, z, 0, z, 1, a, 1]);
        if (floors > 1) cell.up.wall(ax, ay, bx, by, FLOOR, h, tint, [a, 0, z, 0, z, floors - 1, a, floors - 1]);
        cell.roof.wall(ax, ay, bx, by, h, h + .7, tint, [0, 0, 1, 0, 1, 1, 0, 1]);
      };
      put(on(from), on(to), shift + bays * from / l, shift + bays * to / l); roof.push(on(from)); if (!cut[i]) continue;
      const [, , dx, dy] = sides[(i + 1) % sides.length], v = Math.hypot(dx - bx, dy - by); roof.push(on(to)); put(on(to), [bx + (dx - bx) * CHAMFER / v, by + (dy - by) * CHAMFER / v], shift + .002, shift + .012);      // plain wall from beside a window
    }
    cell.roof.flat(roof, h, plain ? tint : slab);
    if (kind === HOUSE) homes.push([cell.roof, p, floors, shift * 4, n, tint]);
    if (kind === HOUSE && rnd() < .6) tanks.push([mx, my, h, 0, 1]);
    if (kind === TEMPLE) towers.push([mx, my, h, 0, Math.min(1.7, size / 9)]);
  }
  const free = (x, y, r) => !solid.nearest(x, y, r), signed = (x, y) => city.signs.some(([a, b, , w]) => Math.hypot(a / 10 - x, b / 10 - y) < Math.min(w / 10, 4.6) / 2 + 1.7), tones = { trim: rgb('#d9d1c2'), iron: rgb('#3f4a50'), dark: rgb('#3a281b') };
  for (const [m, p, floors, first, n, tint] of homes) for (const part of house(p, floors, FLOOR, first, n, { free, signed, few: lite })) m.block(part, tones[part.tone] ?? tint, !lite);
  for (const c of cells.values()) for (const [m, mat] of [[c.holy, carvedMat], [c.up, upperMat], [c.low, streetMat], [c.roof, roofMat]]) if (m.i.length) {
    const mesh = m.mesh(mat); mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh); far.push([mesh, c.x, c.y, FAR + S, 0]);
  }
  progress(.88); await pause();

  // things that repeat
  const curve = [[3.2, 0], [3.2, 1], [3, 3], [2.6, 5.2], [2, 7.2], [1.3, 8.8], [.8, 9.6]];
  scatter(join([[lathe(curve, 16).toNonIndexed(), '#e3b48f'], ...[...Array(8).keys()].flatMap(i => { const a = i * Math.PI / 4, k = i % 2 ? .3 : .44, x = Math.sin(a) * 2.9, z = Math.cos(a) * 2.9; return [[lathe(curve, 10), '#d59a72', x, 0, z, [k, k * 1.25, k]], [ball(.25), '#e8b23c', x, k * 12.2, z]]; }),
    [ball(1.15), '#c98960', 0, 9.9, 0, [1, .4, 1]], [ball(.4), '#e8b23c', 0, 10.6], [rod(.05, 3.4), '#6b5030', 0, 12], [box(1.5, .8, .04), '#f07818', .8, 13.1]]), towers, 1000, 2500, stone);
  scatter(join([[rod(.55, 1.1, 10), '#1c1c1e', 0, 1.25], [rod(.3, .15, 10), '#1c1c1e', 0, 1.85], [box(1.2, .7, 1.2), '#a79f92', 0, .35]]), tanks, 300, 260);
  const covered = (x, y, wide = 7.4) => edges(SARVAR).some(([ax, ay, bx, by]) => { const l = (bx - ax) ** 2 + (by - ay) ** 2, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l)); return Math.hypot(ax + (bx - ax) * t - x, ay + (by - ay) * t - y) < wide; }), inside = (x, y) => covered(x, y) && edges(SARVAR).some(([ax, ay, bx, by]) => ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / Math.hypot(bx - ax, by - ay) < 1.7);      // under the arcade around the tank
  const walked = (x, y) => covered(x, y, 60) && edges(SARVAR).every(([ax, ay, bx, by]) => (bx - ax) * (y - ay) - (by - ay) * (x - ax) > 0), grown = pairs(city.trees).filter(([x, y]) => !walked(x, y));      // no tree stands on the stone walk round the tank, whatever the map says
  const planted = grown.filter(([x, y]) => covered(x, y, 18)), clear = (x, y) => { const r = roads.nearest(x, y, 8); return !(r && r.d < r.line[4] / 2 + 2.5) && !walls.nearest(x, y, 2.4) && !planted.some(([u, v]) => Math.hypot(u - x, v - y) < 1); };
  const { shores: ghatLine, upper } = banks(kit(), ponds.filter(p => Math.abs(area(p)) > 60000), edges(SARVAR), island, clear), climbs = (x, y) => upper.runs.some(r => { const d = (x - r.ax) * r.dx + (y - r.ay) * r.dy, o = (x - r.ax) * r.dy - (y - r.ay) * r.dx; return r.ramp !== null && o > 5 && o < 15 && d > r.ramp - 8 && d < r.ramp + 45; }) || upper.links.some(l => { const d = (x - l.ax) * l.dx + (y - l.ay) * l.dy, o = (x - l.ax) * l.dy - (y - l.ay) * l.dx; return l.outer && o > 4 && o < l.outer + 5 && d > l.from - l.wing - 3 && d < l.to + l.wing + 3; });
  const species = trees(), stands = species.map(() => []);
  grove(stands, (x, y) => Math.hypot(x - RATH[0], y - RATH[1]) > 19 && Math.hypot(x - FLAG[0], y - FLAG[1]) > 13 && clear(x, y));
  for (const [x, y] of grown) { if (onIsle(x, y) || Math.hypot(x - 36, y - 199) < 44 || Math.hypot(x - RATH[0], y - RATH[1]) < 19 || Math.hypot(x - FLAG[0], y - FLAG[1]) < 9 || atKoop(x, y, 3) || atFair(x, y, 4) || Math.hypot(x - AARTI[0] + 6, y - AARTI[1]) < 17 || onCauseway(x, y) || covered(x, y) || climbs(x, y)) continue; const k = rnd(); stands[k < .55 ? 0 : k < .78 ? 1 : 2].push([x, y, 0, rnd() * 6, .75 + rnd() * .5]); }
  const belt = species.map(() => []); { const [w, s, e, n] = LIMIT, C = Math.cos(TILT), T = Math.sin(TILT); for (let i = 0, N = lite ? 420 : 950; i < N; i++) {      // a belt of trees behind the houses, so the land does not end in a bare line
    const o = 38 + rnd() ** 1.5 * 120, k = rnd() * 4, t = rnd(), [u, v] = k < 1.3 ? [w + (e - w) * t, n + o] : k < 2.6 ? [w + (e - w) * t, s - o] : k < 3.3 ? [w - o, s + (n - s) * t] : [e + o, s + (n - s) * t], x = u * C - v * T, y = u * T + v * C; if (!walls.nearest(x, y, 3)) belt[rnd() < .6 ? 0 : 1].push([x, y, 0, rnd() * 6, .8 + rnd() * .75]); } }
  scatter(footprint(5.2, 5.2), stands.flat().map(([x, y, , a, k]) => [x, y, 0, a, k]), 60, lite ? 60 : 110, contact());
  species.forEach(({ leaf, bark, forms: [near, away] }, i) => {
    scatter(near.wood, stands[i], 60, NEAR, bark, -1); scatter(near.leaf, stands[i], 60, NEAR, leaf, -1);
    for (const [g, m] of [[away.wood, bark], [away.leaf, leaf]]) scatter(g, belt[i], lite ? Infinity : 340, 700, m, 1);      // nobody gets near these
    scatter(away.wood, stands[i], 60, 400, bark, NEAR); scatter(away.leaf, stands[i], 60, 400, leaf, NEAR);
  });
  shineOn(city.lamps.map(([x, y, a]) => [x / 10, y / 10, 0, (a - 90) * Math.PI / 180]), 1.7, 6.8, 0, '#ffd08a', 1.1, 17, 1.1);
  scatter(join([[rod(.08, 7, 6, .05), '#6d7276', 0, 3.5], [box(1.8, .06, .06), '#6d7276', .85, 7], [box(.6, .1, .22), '#fff3d0', 1.7, 6.95]]), city.lamps.map(([x, y, a]) => [x / 10, y / 10, 0, (a - 90) * Math.PI / 180, 1]), 300, 450, iron);

  const life = ghatLife({ ...kit(), Mesher, lay }, ghatLine, WATER, ponds.filter(p => Math.abs(area(p)) > 60000).flatMap(edges));
  for (const [i, j] of [[-11, -9], [11, -9], [11, 9], [-11, 9]]) shine(RATH[0] + i, RATH[1] + j, 1.5, '#ffc873', 1.5, 19, .8);
  for (const s of [-1, 1]) for (const k of [.2, .4, .6, .8]) shine(BRIDGE.from[0] + (BRIDGE.to[0] - BRIDGE.from[0]) * k + s * 4.4, BRIDGE.from[1] + (BRIDGE.to[1] - BRIDGE.from[1]) * k, 1.4, '#ff2a14', 1.24, 7, .8);      // the bridge is lit red
  const afloat = []; for (const [ax, ay, bx, by] of bathing) { const l = Math.hypot(bx - ax, by - ay); for (let d = 4 + rnd() * 8; d < l; d += 9 + rnd() * 22) { const o = 4.6 + rnd() ** 2 * 11, x = ax + (bx - ax) / l * d - (by - ay) / l * o, y = ay + (by - ay) / l * d + (bx - ax) / l * o; if (Math.hypot(x - PIER.at[0], y - PIER.at[1]) < 26) continue; afloat.push([x, y, WATER + .015, rnd() * 6, 1]); shine(x, y, WATER + .1, '#ff8a28', 0, 0, .13); } }      // lamps people have set on the water, lit in the evening
  scatter(join([[lathe([[0, .0], [.09, .004], [.13, .03], [.12, .034], [.08, .014], [0, .01]], 9), '#4f6a2a'], [lathe([[0, .012], [.035, .014], [.045, .04], [.036, .04], [0, .024]], 8), '#a4552c'], ...[0, 1, 2, 3, 4].map(i => [ball(.018, 5, 4), i % 2 ? '#f0951e' : '#c23a4a', Math.cos(i * 1.26) * .075, .03, Math.sin(i * 1.26) * .075])]), afloat, 90, 45);
  const court = rath(kit(), RATH, -.15), yard = new Mesher(); yard.flat(ccw(court.corners.map(a => [...a])), .02, rgb('#c9b9a0'));
  await document.fonts.load('700 40px Mukta', 'क').catch(() => {});   // Hindi letters for the shop boards
  koop(kit(), yard, rgb); lay(yard, 3, 'paving', 2.4);
  tower(kit(), 678, 150); tricolour(kit(), ...FLAG); isle({ ...kit(), lite }, roads, shine);
  streetLife(city, { join, box, rod, ball, lathe, tube, scatter, Mesher, scene, far, walls, lite });
  progress(.95); await pause();
  litter(kit(), ghatLine, upper.runs, clear); Object.assign(life, alive(kit(), ghatLine, WATER, shine));
  const lawns = city.green.map(g => { const p = pairs(g), xs = p.map(a => a[0]), ys = p.map(a => a[1]); return { e: edges(p), x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; });
  const isLawn = (x, y) => !court.inside(x, y) && !atKoop(x, y) && lawns.some(l => x > l.x0 && x < l.x1 && y > l.y0 && y < l.y1 && l.e.reduce((r, [ax, ay, bx, by]) => (ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax ? !r : r, false)) && !covered(x, y) && !climbs(x, y) && !(d => d && d.d < d.line[4] / 2 + 1.2)(roads.nearest(x, y, 7));
  const stoneWalk = (x, y) => edges(SARVAR).every(([ax, ay, bx, by]) => (bx - ax) * (y - ay) - (by - ay) * (x - ax) > -1), offRoad = (x, y, more) => { const r = roads.nearest(x, y, 9); return !r || r.d > r.line[4] / 2 + more; };
  const turf = grass((x, y) => { if (isLawn(x, y)) return 1; const lush = .1 + .5 * Math.sin(x * .11 + Math.sin(y * .07) * 2) * Math.sin(y * .13 + Math.sin(x * .05) * 2); return lush > .04 && !stoneWalk(x, y) && !covered(x, y, 9) && !atFair(x, y, 1) && offRoad(x, y, .35) ? lush : 0; }); scene.add(turf.mesh);
  // borders of the lawns, the foot of the houses, and stone tubs of marigolds along the arcade
  const green = { hedge: [], pink: [], bed: [] }, sow = (kind, x, y, up = 0, k = 1) => green[kind].push([x, y, up, rnd() * 6, k * (.8 + rnd() * .45)]);
  for (const g of city.green) for (const [ax, ay, bx, by] of edges(ccw(pairs(g)))) { const l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l, dy = (by - ay) / l; for (let d = 1.5; d < l; d += lite ? 3.4 : 1.9) { const x = ax + dx * d - dy * 1.3, y = ay + dy * d + dx * 1.3, run = Math.floor(d / 17) % 4; if (isLawn(x, y) && offRoad(x, y, 1.8) && !walls.nearest(x, y, 1)) sow(run === 1 ? 'bed' : run === 3 && d % 17 > 12 ? 'pink' : 'hedge', x, y); } }
  for (const [pts, w] of drawn) if (w > 4) for (const [ax, ay, bx, by] of pts.slice(1).map((p, i) => [...pts[i], ...p])) { const l = Math.hypot(bx - ax, by - ay); for (let d = rnd() * 9; d < l; d += (lite ? 11 : 6) + rnd() * 12) { const o = (rnd() < .5 ? -1 : 1) * (w / 2 + 2.2 + rnd() * 2.2), x = ax + (bx - ax) / l * d - (by - ay) / l * o, y = ay + (by - ay) / l * d + (bx - ax) / l * o; if (offRoad(x, y, 1.9) && !stoneWalk(x, y) && !covered(x, y, 10) && !atFair(x, y, 2) && !walls.nearest(x, y, 1.1) && !city.life.cart.some(([u, v]) => Math.hypot(u / 10 - x, v / 10 - y) < 3)) sow(rnd() < .3 ? 'pink' : 'hedge', x, y, 0, .85); } }
  const tubs = []; for (const r of upper.runs) for (let d = r.from + 7; d < r.to - 7; d += 22) { const x = r.ax + r.dx * d - r.dy * 3, y = r.ay + r.dy * d + r.dx * 3; if ((r.ramp === null || Math.abs(d - r.ramp - 13) > 20) && !walls.nearest(x, y, .9) && !(roads.nearest(x, y, 6)?.line[4] > 5)) { tubs.push([x, y, 0, rnd(), 1]); sow('bed', x, y, .5, .95); for (const a of [0, 1.57]) walls.add(x + Math.cos(a) * .4, y + Math.sin(a) * .4, x - Math.cos(a) * .4, y - Math.sin(a) * .4); } }
  scatter(join([[lathe([[.3, 0], [.34, .05], [.3, .1], [.44, .42], [.5, .46], [.5, .54], [.43, .54], [.4, .48], [0, .48]], 14), '#c9a98c']]), tubs, 60, 120, stone); scatter(footprint(1.5, 1.5), tubs, 60, 70, contact()); plants(scatter, green);
  water.lighten(far.map(f => f[0]).filter(m => m.userData.from), splits.map(s => s.near), far.map(f => f[0]).filter(m => m.userData.tall && !m.userData.from)); 
  return { walls, solid, roads, water, turf, inside, covered, upper, life, bathing, shores: ponds.flatMap(edges), tank: edges(ponds.find(p => p.length > 50 && Math.abs(area(p)) > 200000)) };
}

function place(geometry, x, y, h = 0, turn = 0, material = paint) {
  const m = new THREE.Mesh(geometry, material); m.position.copy(V(x, h, y)); m.rotation.y = turn; m.castShadow = m.receiveShadow = true; scene.add(m); return m;
}
// ---------- Hero Honda Splendor and rider, facing -z ----------
function makeRider(folk) {
  const P = (x, y, z) => new THREE.Vector3(x, y, z), one = [1, 1, 1], AX = [0, 0, Math.PI / 2], sides = f => [-1, 1].flatMap(f);
  const root = new THREE.Group(), body = new THREE.Group(), bars = new THREE.Group(), rider = new THREE.Group(); root.add(body, rider); body.add(bars); body.rotation.order = 'ZXY';
  const gloss = mirrored(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .28, metalness: .1 }), '.05'), metal = mirrored(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .2, metalness: 1 }), '.7', { metal: true }), cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 });
  const add = (to, geo, mat = gloss) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; to.add(m); return m; };
  const INK = '#121215', RED = '#c3202b'; bars.position.set(0, .88, -.42); const { front, back, shade, travel, glow } = splendor({ join, box, rod, ball, lathe }, body, bars); root.add(shade);
  // the clocks: a speedometer that works, how far you have come, and a fuel gauge that always reads three quarters
  const face = document.createElement('canvas'); face.width = 512; face.height = 264; const dial = new THREE.CanvasTexture(face); dial.colorSpace = THREE.SRGBColorSpace; dial.anisotropy = 8;
  const clocks = new THREE.Mesh(new THREE.PlaneGeometry(.236, .122), new THREE.MeshStandardMaterial({ map: dial, emissiveMap: dial, emissive: '#ffffff', emissiveIntensity: .45, roughness: .35 })); clocks.position.set(0, .188, -.045); clocks.rotation.x = .72 - Math.PI / 2; bars.add(clocks);
  function drawClocks(kmh, metres, braking) {
    const g = face.getContext('2d'), turn = (v, top) => (-222 + 264 * v / top) * Math.PI / 180, needle = (x, y, a, l) => { g.strokeStyle = '#ff4a26'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - Math.cos(a) * 18, y - Math.sin(a) * 18); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); g.fillStyle = '#26282b'; g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill(); };
    const ring = (x, y, r) => { g.fillStyle = '#0c0d0f'; g.strokeStyle = '#8e9498'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); }; g.fillStyle = '#17181b'; g.fillRect(0, 0, 512, 264); g.textAlign = 'center'; g.textBaseline = 'middle';
    ring(148, 132, 124); for (let v = 0; v <= 120; v += 5) { const a = turn(v, 120), big = v % 20 === 0, r = big ? 94 : 104; g.strokeStyle = v >= 40 && v <= 60 ? '#5fce6f' : '#f1f1ea'; g.lineWidth = big ? 6 : 3; g.beginPath(); g.moveTo(148 + Math.cos(a) * r, 132 + Math.sin(a) * r); g.lineTo(148 + Math.cos(a) * 115, 132 + Math.sin(a) * 115); g.stroke(); if (big) { g.fillStyle = '#f1f1ea'; g.font = '700 25px Mukta, sans-serif'; g.fillText(v, 148 + Math.cos(a) * 73, 134 + Math.sin(a) * 73); } }
    g.fillStyle = '#c9cdd0'; g.font = '600 17px Mukta, sans-serif'; g.fillText('km/h', 148, 96); g.fillStyle = '#000'; g.fillRect(111, 156, 74, 25); g.fillStyle = '#f1f1ea'; g.font = '700 20px ui-monospace, monospace'; g.fillText((metres / 1000).toFixed(1).padStart(6, '0'), 148, 169.5);
    needle(148, 132, turn(Math.min(120, kmh), 120), 96);
    ring(388, 112, 88); for (let i = 0; i <= 4; i++) { const a = (-160 + 35 * i) * Math.PI / 180; g.strokeStyle = i ? '#f1f1ea' : '#ff4a26'; g.lineWidth = 6; g.beginPath(); g.moveTo(388 + Math.cos(a) * 60, 122 + Math.sin(a) * 60); g.lineTo(388 + Math.cos(a) * 74, 122 + Math.sin(a) * 74); g.stroke(); } g.fillStyle = '#f1f1ea'; g.font = '700 24px Mukta, sans-serif'; g.fillText('E', 338, 140); g.fillText('F', 438, 140); g.font = '600 17px Mukta, sans-serif'; g.fillText('FUEL', 388, 164); needle(388, 122, -55 * Math.PI / 180, 52);
    for (const [x, on, hex, text] of [[330, kmh < 1, '#3be06a', 'N'], [388, braking, '#ff3b2a', '!'], [446, false, '#3f8fff', 'D']]) { g.fillStyle = on ? hex : '#2a2c30'; g.beginPath(); g.arc(x, 232, 16, 0, 7); g.fill(); g.fillStyle = on ? '#0b1a10' : '#55585d'; g.font = '800 20px Mukta, sans-serif'; g.fillText(text, x, 234); }
    dial.needsUpdate = true;
  }
  // both mirrors share one picture of the road behind; each shows its own side of it, flipped as a mirror does
  const rear = new THREE.WebGLRenderTarget(lite ? 256 : 640, lite ? 128 : 300, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }), back2 = new THREE.PerspectiveCamera(34, 2.13, .3, 170), silver = new THREE.MeshBasicMaterial({ map: rear.texture }), still = new THREE.MeshStandardMaterial({ color: '#b9c4c9', roughness: .08, metalness: 1 });      // still: the mirrors of parked bikes
  for (const s of [-1, 1]) { const g = new THREE.CircleGeometry(.0535, 28), t = g.attributes.uv; for (let i = 0; i < t.count; i++) { const u = t.getX(i) * .56 + (s < 0 ? 0 : .44); t.setXY(i, 1 - u, .12 + t.getY(i) * .76); } const m = new THREE.Mesh(g, silver); m.scale.set(1.12, .76, 1); m.position.set(s * .33, .4, .0165); bars.add(m); }

  const SHIRT = '#1c1e23', SKIN = '#8a5f47';
  const who = posed(folk, 'hero', SHIRT), helmet = add(rider, join([[ball(.14), '#e9e9e6', 0, 0, 0, [.98, 1.08, 1.12]], [ball(.13), '#15181c', 0, .005, -.04, [1.03, .66, 1.06]], [box(.2, .015, .02), RED, 0, .105, .085]])); rider.add(who.mesh);
  const limb = (r, hex, end = 1.15) => add(rider, join([[rod(r, 1, 14, r * end), hex, 0, .5], [ball(r * 1.12), hex, 0, 0, 0, [1, .1, 1]]]), cloth);     // one metre long, stretched between joints
  const arms = [-1, 1].map(s => ({ s, top: limb(.052, SHIRT), low: limb(.041, SKIN, .64), hand: add(rider, sculpt([[SKIN, 0, .034, .1, .0255, 0, .04, .055, .026], ...[-.029, -.01, .01, .028].flatMap((x, i) => { const r = [.0112, .0118, .0112, .0096][i], z = [-.004, -.009, -.006, .002][i];     // a fist closed round the grip
      return [[SKIN, x * .55, .037, .06, .019, x, .036, .012 + z, .0135], [SKIN, x, .036, .012 + z, r + .0015, x * 1.04, .025, -.03 + z, r], [SKIN, x * 1.04, .025, -.03 + z, r, x * 1.04, -.008, -.036 + z, r - .0008], [SKIN, x * 1.04, -.008, -.036 + z, r - .0008, x, -.024, -.012, r - .0015]]; }),
    [SKIN, s * -.02, .034, .066, .018, s * -.046, .018, .036, .0135], [SKIN, s * -.046, .018, .036, .0135, s * -.05, -.006, .008, .0112], [SKIN, s * -.05, -.006, .008, .0112, s * -.042, -.02, -.008, .0095]], .0042, .0055), cloth) }));
  const watch = add(arms[0].hand, join([[new THREE.TorusGeometry(.028, .0055, 8, 24), '#2a1d16', 0, -.001, .026, [1, 1, 1.9]], [rod(.0165, .008, 20), '#c9a65a', 0, .029, .026], [rod(.0142, .0085, 20), '#f2efe4', 0, .0294, .026], [box(.0012, .001, .011), INK, 0, .0342, .021], [box(.008, .001, .0012), INK, .003, .0342, .026]])); watch.castShadow = false; watch.position.set(0, .036, .1);
  const Y = P(0, 1, 0), d = P(0, 0, 0), turned = new THREE.Quaternion(), AWAY = P(0, 0, 1), BACK2 = new THREE.Quaternion().setFromAxisAngle(Y, Math.PI), FORE2 = BACK2.clone().invert();
  const stretch = (m, a, b) => { d.subVectors(b, a); m.position.copy(a); m.scale.set(1, d.length(), 1); m.quaternion.setFromUnitVectors(Y, d.normalize()); };
  const bend = (a, b, l1, l2, out) => {                       // where the elbow goes, in the side plane
    const D = Math.min(a.distanceTo(b), l1 + l2 - .001), k = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), v = b.clone().sub(a).normalize();
    return a.clone().addScaledVector(v, k).add(P(0, v.z * -out * h, v.y * out * h));
  };
  const stop = new THREE.Mesh(box(.11, .05, .012), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, .35, .2) })); stop.position.set(0, .738, .972); body.add(stop);
  let gone = 0, was = null, count = 0, rested = 0; const spun = [0, 0], rolled = [0, 0]; const spill = fallen(who, rider, root, bars, body);
  return { root, rider, shade, spill, twin() {                // the same bike once more, standing by itself
    const g = new THREE.Group(), copy = body.clone(true); copy.children[body.children.indexOf(stop)].visible = false; copy.traverse(m => { if (m.material === silver) m.material = still; }); copy.rotation.set(0, 0, .15); g.add(copy, shade.clone()); scene.add(g); return g;
  }, mirrors(renderer, b, hidden) {          // the view behind, for the mirrors
    const s = Math.sin(b.heading), c = Math.cos(b.heading), seen = hidden.map(o => o.visible); const up = deck(b.x, b.y) + (b.level ?? 0); back2.position.copy(V(b.x - s * .6, 1.45 + up, b.y - c * .6)); back2.lookAt(V(b.x - s * 12, 1.15 + up, b.y - c * 12));
    hidden.forEach(o => { o.visible = false; }); renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(rear); renderer.render(scene, back2); renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = true; hidden.forEach((o, i) => { o.visible = seen[i]; });
  }, pose(b, braking, inside, lit, world) {
    glow(lit, braking);
    if (was && Math.hypot(b.x - was[0], b.y - was[1]) < 8) gone += Math.hypot(b.x - was[0], b.y - was[1]); was = [b.x, b.y]; if (count++ % (inside ? 2 : 20) === 0) drawClocks(Math.abs(b.speed) * 3.6, gone, braking);
    who.mesh.visible = helmet.visible = !inside; for (const m of arms) m.top.visible = m.low.visible = inside; const wrists = [];
    const hx = Math.sin(b.heading) * .6, hy = Math.cos(b.heading) * .6; root.position.copy(V(b.x, b.height + deck(b.x, b.y) + (b.level ?? 0), b.y)); root.rotation.set(Math.atan((deck(b.x + hx, b.y + hy) - deck(b.x - hx, b.y - hy) + (b.slope ?? 0)) / 1.2), -b.heading - b.slide - b.spin, 0, 'YXZ'); stop.visible = braking;
    body.rotation.z = -b.lean; body.rotation.x = b.pitch; body.position.y = b.heave;
    travel(Math.min(.12, b.front - b.heave - .66 * b.pitch), Math.min(.1, b.rear - b.heave + .6 * b.pitch));             // the wheels stay on the ground while the springs move
    [b.roll, b.back].forEach((at, i) => { const go = at - rolled[i]; rolled[i] = at; spun[i] += Math.sign(go) * Math.min(Math.abs(go), .42); }); bars.rotation.y = -b.steer; front.rotation.x = -spun[0]; back.rotation.x = -spun[1];      // five spokes: any faster per frame and they would seem to stand still or turn backwards
    rider.quaternion.copy(body.quaternion); rider.position.set(0, b.heave * .6, 0);
    for (const m of arms) {
      const hand = P(m.s * .32, .18, .1).applyAxisAngle(Y, -b.steer).add(bars.position), sh = inside ? P(m.s * .3, 1.2, .5) : P(m.s * .2, 1.35, .04);
      m.hand.position.copy(hand); m.hand.rotation.set(0, m.s * -.5 - b.steer, 0); const wrist = P(0, .036, .1).applyEuler(m.hand.rotation).add(hand); wrists.push(wrist); const elbow = bend(sh, wrist, .3, .3, -1);
      stretch(m.top, sh, elbow); stretch(m.low, elbow, wrist); if (m === arms[0]) watch.quaternion.copy(m.hand.quaternion).invert().multiply(turned.setFromUnitVectors(AWAY, d.subVectors(elbow, wrist).normalize()));     // the strap goes round the forearm, not the hand
    }
    // stopped, the left foot goes down; at speed the rider crouches, and in a bend moves over to the inside
    rested += ((Math.abs(b.speed) < .7 && !b.fall ? 1 : 0) - rested) * .14; const crouch = Math.min(1, Math.max(0, b.speed - 9) / 16), over = Math.max(-.13, Math.min(.13, b.lean * .2));
    if (!inside) { who.pose(P(over - rested * .03, .87 - crouch * .015, .22 + crouch * .05), .3 + crouch * .26, wrists, [-1, 1].map(s => s < 0 ? P(-.17 - rested * .2, .355 - rested * .26 + Math.sin(rested * Math.PI) * .05, .09 - rested * .06) : P(.17, .355, .09))); if (b.fall > 0) spill.update(b, world); else spill.forget(); for (const m of arms) m.hand.visible = !spill.now; helmet.quaternion.copy(BACK2).multiply(who.rig.Q[4]).multiply(FORE2); helmet.position.copy(who.head).add(P(0, .06, -.02).applyQuaternion(helmet.quaternion)); }
    else for (const m of arms) m.hand.visible = true;
  } };
}

// ---------- sound ----------
let audio;
function tone(type, from, to, loud, time, delay = 0, pan = 0) {
  audio ??= new AudioContext();
  const o = audio.createOscillator(), g = audio.createGain(), side = audio.createStereoPanner(), t = audio.currentTime + delay;
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + time);
  g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(.0001, t + time);
  side.pan.value = pan; o.connect(g).connect(side).connect(audio.destination); o.start(t); o.stop(t + time);
}
const horn = car => { if (car) { for (const f of HORN.car) tone('square', f, f * .995, .06, .34); return; } for (const f of [415, 830, 1250]) for (let i = 0; i < 4; i++) tone('square', f, f * .995, .035, .16, i * .07); };
// one exhaust thump per firing, looped; playing it faster raises the revs
let engine, muted = false;
function startEngine() {
  audio ??= new AudioContext(); if (audio.state === 'suspended' && !document.hidden) audio.resume();
  if (engine) return;
  const rate = audio.sampleRate, beat = Math.round(rate / 14), buf = audio.createBuffer(1, beat * 8, rate), d = buf.getChannelData(0); let n = 0;
  for (let i = 0; i < d.length; i++) { const t = i % beat / rate, k = Math.floor(i / beat); n += (Math.random() * 2 - 1 - n) * .25; d[i] = (Math.sin(t * 2 * Math.PI * 92) * .9 + Math.sin(t * 2 * Math.PI * 187) * .4 + n * .9) * Math.exp(-t * 48) * Math.min(1, t * 900) * (.85 + .15 * Math.sin(k * 2.4)); }
  const voice = () => { const src = audio.createBufferSource(), low = audio.createBiquadFilter(), gain = audio.createGain(), side = audio.createStereoPanner(); src.buffer = buf; src.loop = true; low.type = 'lowpass'; low.frequency.value = 900; gain.gain.value = 0; src.connect(low).connect(gain).connect(side).connect(audio.destination); src.start(0, Math.random()); return { src, low, gain, side }; };
  const hiss = audio.createBuffer(1, rate * 2, rate), w = hiss.getChannelData(0); for (let i = 0; i < w.length; i++) w[i] = Math.random() * 2 - 1;
  const noise = (type, hz, q) => { const src = audio.createBufferSource(), low = audio.createBiquadFilter(), gain = audio.createGain(); src.buffer = hiss; src.loop = true; low.type = type; low.frequency.value = hz; low.Q.value = q; gain.gain.value = 0; src.connect(low).connect(gain).connect(audio.destination); src.start(0, Math.random()); return { src, low, gain }; };
  engine = voice(); engine.skid = noise('bandpass', 1500, 5); engine.wind = noise('bandpass', 420, .5); engine.gravel = noise('lowpass', 520, .7); engine.thud = noise('lowpass', 700, .5);
  engine.others = [voice(), voice(), voice()];
}
// the three nearest vehicles are heard passing, and every honk comes from where the vehicle is
const PITCH = { bike: 30, scooter: 38, rick: 70, car: 44, jeep: 34, bus: 19, tractor: 15 }, LOOPS = { car: [PETROL, 2500, 2700], jeep: [DIESEL, 1950, 2100], bus: [DIESEL, 1300, 1400], tractor: [DIESEL, 1300, 1250] }, made = new Map(), HORN = { bike: [440, 0], scooter: [510, 0], rick: [620, 0], car: [410, 515], jeep: [370, 465], bus: [290, 345], tractor: [330, 0] };
// a passing car or bus gets a loop of its own kind of engine in place of the bike's thump
function swap(o, now, own) {
  if (own && !made.has(now)) { const { data, rpm } = render(own[0], own[1], 1, RATE), buf = audio.createBuffer(1, data.length, RATE); buf.copyToChannel(data, 0); made.set(now, { buf, rpm }); }
  const src = audio.createBufferSource(), loop = made.get(now); src.buffer = loop?.buf ?? engine.src.buffer; src.loop = true; src.connect(o.low); src.start(0, Math.random()); o.src.stop(); Object.assign(o, { src, now, rpm: loop?.rpm });
}
function hear(traffic, b) {
  if (!engine) return;
  const place = v => { const x = v.x - b.x, y = v.y - b.y, d = Math.hypot(x, y); return { v, d, pan: d < 1 ? 0 : (x * Math.cos(b.heading) - y * Math.sin(b.heading)) / d * .8 }; }, t = audio.currentTime;
  const near = traffic.list.map(place).sort((p, q) => p.d - q.d);
  engine.others.forEach((o, i) => { const n = near[i], loud = muted || !n || n.d > 60 ? 0 : (n.v.kind === 'rick' ? .05 : n.v.kind === 'bus' || n.v.kind === 'tractor' ? .32 : .15) / (1 + n.d * n.d / 60); o.gain.gain.setTargetAtTime(loud, t, .12); if (n) { const own = LOOPS[n.v.kind], now = own?.[0] === DIESEL ? 'diesel' + own[1] : own ? 'petrol' : ''; if ((o.now ??= '') !== now) swap(o, now, own); o.src.playbackRate.setTargetAtTime(own ? own[2] * (.55 + n.v.speed / 20) / o.rpm : PITCH[n.v.kind] * (.55 + n.v.speed / 14) / 14, t, .15); o.side.pan.setTargetAtTime(n.pan, t, .1); } });
  if (!muted && audio.state === 'running') for (const v of traffic.honks) { const { d, pan } = place(v); if (d < 120) for (const f of HORN[v.kind]) if (f) for (const at of Math.random() < .5 ? [0] : [0, .24]) tone('square', f, f * .99, .07 / (1 + d / 12), .2, at, pan); }
}
function rev(b, throttle, on, inside) {
  if (!engine) return;
  if (b.shift > 0) throttle *= .2;
  for (const k of ['alto', 'thar']) if (b.car ? k === (b.alto ? 'alto' : 'thar') : engine[k]?.on) (engine[k] ??= new Motor(audio, k === 'alto' ? PETROL : DIESEL)).update(b, throttle, on && !!b.car, muted, inside && b.alto); else engine[k]?.update(b, 0, false); if (b.car) on = false;
  const revs = b.rpm ? b.rpm / 6700 : 0, hz = revs ? b.rpm / 120 : Math.max(12 + throttle * 5, Math.max(0, b.speed) / GEARS[b.gear] * 46), t = audio.currentTime;
  // higher revs sound brighter and louder; with the throttle shut it goes dull and hums down through the gears
  engine.src.playbackRate.setTargetAtTime(hz / 14, t, revs ? .04 : .09); engine.low.frequency.setTargetAtTime(560 + revs * 700 + throttle * 1300, t, .08); engine.gain.gain.setTargetAtTime(muted || !on ? 0 : .14 + revs * .05 + throttle * .14, t, .08);
}
function ground(b, dusty, onRoad) {                          // tyres, wind and loose earth
  if (!engine) return; const t = audio.currentTime, on = muted ? 0 : 1, set = (v, loud) => v.gain.gain.setTargetAtTime(loud * on, t, .06);
  set(engine.skid, b.skidding && !dusty ? .1 + Math.min(.16, b.speed * .012) : 0); engine.skid.low.frequency.setTargetAtTime(b.fall > 0 ? 2600 : 1150 + b.speed * 45, t, .08);
  set(engine.wind, Math.min(.12, b.speed * b.speed * .0003)); set(engine.gravel, b.height > 0 ? 0 : (onRoad ? .012 : .055) * Math.min(3, Math.abs(b.speed) * .3) + (b.skidding && dusty ? .2 : 0));
}
function smash() { if (!engine || muted || audio.state !== 'running') return; const t = audio.currentTime, g = engine.thud.gain.gain; g.cancelScheduledValues(t); g.setValueAtTime(.7, t); g.exponentialRampToValueAtTime(.0001, t + .5); for (const [f, at] of [[310, 0], [523, .05], [870, .11], [640, .3]]) tone('square', f, f * .8, .05, .22, at); }
document.addEventListener('visibilitychange', () => { if (document.hidden) audio?.suspend(); else if (engine) audio.resume(); });

// ---------- run ----------
const buzz = n => { if (lite && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(n); };
const LANG = 'bikekkr-lang', setHindi = yes => { translate(yes, document); $('langkey').textContent = yes ? 'English' : 'हिन्दी'; try { localStorage.setItem(LANG, yes ? 'hi' : 'en'); } catch { /* private window: asked again next time */ } };
{ let saved = null; try { saved = localStorage.getItem(LANG); } catch { /* as above */ } translate((saved ?? navigator.language).startsWith('hi'), document); $('langkey').textContent = inHindi() ? 'English' : 'हिन्दी'; }
async function main() {
  const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const camera = new THREE.PerspectiveCamera(62, 1, .08, 3500); camera.layers.enable(1);
  let sharp = 1, quick = 0, mean = 1 / 60, wait = 120, before = 0;      // image resolution, lowered when the computer cannot keep up
  const fit = () => { renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5) * sharp); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); film?.size(); fx?.size(innerHeight * renderer.getPixelRatio() * .85); };
  let film, fx; addEventListener('resize', fit); fit();
  const people3d = loadFolk(), plan = fetch('city.json'); people3d.catch(() => {}); plan.catch(() => {});      // all of it comes down together
  const light = await loadArt(renderer); film = pipeline(renderer, scene, camera); film.size(); stone = aged(photo('plaster', 1.3, { bump: 1.2 }), TILT); progress(.12);
  scene.background = light.sky; scene.environment = light.env; scene.environmentIntensity = 1.4; const hemi = new THREE.HemisphereLight('#dbe6f5', '#d9a873', .45); scene.add(hemi);   // the second colour is sunlight bounced up off the ground
  const sun = new THREE.DirectionalLight('#ffd9a6', 4.6), toSun = light.sun;
  sun.castShadow = true; sun.shadow.mapSize.setScalar(lite ? 2048 : 3072); sun.shadow.bias = -.00012; sun.shadow.normalBias = .06; if (lite) sun.shadow.radius = 2.2;
  Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 10, far: 400 }); scene.add(sun, sun.target);

  const res = await plan; if (!res.ok) throw Error(`city.json: HTTP ${res.status}`);
  const city = await res.json(); progress(.2);
  const folk = await people3d; progress(.3);
  const { walls, solid, roads, water, turf, inside, covered, upper, life, bathing, shores, tank } = await build(city), rider = makeRider(folk); scene.add(rider.root);
  const traffic = new Traffic(city.roads, lite ? 16 : 36), cars = fleet({ join, box, rod, ball, tube }, scene, traffic, text => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#15161a'; g.fillRect(0, 0, 1024, 160); g.fillStyle = '#ffc93c'; g.font = '700 104px Mukta, "Kohinoor Devanagari", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 512, 88);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; return { geometry: new THREE.PlaneGeometry(1.7, .27).rotateY(Math.PI), material: new THREE.MeshStandardMaterial({ map, roughness: .5 }) };
  });

  // the whole city is tens of thousands of objects; only those in range may sit in the scene, or walking the list costs more than drawing
  const inRange = new THREE.Group(), away = new Set(far.map(f => f[0]).filter(m => m.parent === scene)); scene.children = scene.children.filter(o => !away.has(o)); for (const m of away) m.parent = inRange; scene.add(inRange);
  const rite = aarti(scene, { join, box, rod, ball, lathe, scatter, walls, lite }, life.stage);
  const mela = fest(scene, { join, box, rod, ball, tube, scatter, place, walls, lite });
  const night = evening(scene, { sun, hemi, sea: water.sea, pond: water.sky, film, day: light.sky }, traffic.count);
  const facing = (x, y, tx, ty) => Math.atan2(tx - x, ty - y);
  const VIEWS = [                                              // label, where you stand, what you face
    ['Road over the water', -38.2, 154, -23.3, 250], ['Krishna-Arjuna Rath', -27, 80, ...RATH], ['Khatu Shyam temple', ...front(1, 11), ...front(0, 0)], ['Sarveshwar temple', -27, 190, 36, 200], ['Evening aarti', ...life.stage.here(0, 14), ...life.stage.here(0, 0)]];
  const crowd = new Crowd(city.life, walls, traffic, lite ? 18 : 60, lite ? .55 : 1), people = peopleLook(scene, crowd, folk, lite, cars.riders); water.hidden.push(...cars.meshes, ...people.meshes); const player = hero(folk, scene), AMBLE = folk.people.hero.stride; water.hidden.push(player.root);
  fx = effects(scene); water.hidden.push(...fx.meshes, rider.root); fit(); const drops = rain(scene); water.hidden.push(...drops.meshes); const unseen = [rider.root, player.root, ...drops.meshes, ...water.root.children.slice(0, 1), turf.mesh, ...fx.meshes], around = surroundings(renderer, scene, unseen); let count = 0; let shake = 0, outside = true; const ghats = (x, y) => edges(SARVAR).every(([ax, ay, bx, by]) => (bx - ax) * (y - ay) - (by - ay) * (x - ax) > 0), paved = (x, y) => ghats(x, y) || covered(x, y) || Math.hypot(x - RATH[0], y - RATH[1]) < 17;
  const start = upper.runs.filter(r => r.ramp !== null).sort((p, q) => Math.hypot(...upper.spot(p, p.ramp, 0).map((v, i) => v - [40, 250][i])) - Math.hypot(...upper.spot(q, q.ramp, 0).map((v, i) => v - [40, 250][i])))[0]; if (start) VIEWS.splice(1, 0, ['Upper walkway', ...upper.spot(start, start.ramp - 3, 8), ...upper.spot(start, start.ramp + 20, 8)]);      // at the foot of its ramp
  const ground0 = stills.filter(a => a.clip === 'idle' && a.h === 0 && paved(a.x, a.y)); for (const a of ground0) { crowd.settle(a); stills.splice(stills.indexOf(a), 1); }      // people standing on the ghats can step aside and look round, like those in the street
  for (const [x, y, a] of city.life.cow) { const n = traffic.lines.nearest(x / 10, y / 10, 12); if (n) { const [dx, dy] = traffic.dir(n.line[4].a, n.line[4].b); crowd.settle({ kind: 'cow', x: x / 10 + dx * 4, y: y / 10 + dy * 4, heading: a }); } }      // cows by a road keep company
  city.life.man.forEach(([x, y, a], i) => { if (i % 10 === 0) crowd.settle({ kind: 'dog', x: x / 10 + 1.1, y: y / 10, heading: a, size: .85 + i % 7 * .03 }); }); life.stalls.forEach(([x, y, , turn], i) => { if (i % 3 !== 1) crowd.settle({ kind: 'dog', x: x + Math.cos(turn) * 2.2, y: y + Math.sin(turn) * 2.2, heading: i, size: .88 + i % 5 * .04 }); });      // dogs live where there are people and flower sellers
  for (let i = 0; i < (lite ? 14 : 44); i++) { const [x, y] = fair(-30 + rnd() * 78, (rnd() - .5) * 12); crowd.settle({ kind: i % 2 ? 'woman' : 'man', x, y, heading: rnd() * 6 }); }      // people looking round the stalls
  const walker = new Foot(walls, upper, bathing, city.water.map(w => pairs(w))), geese = flock(scene, life.geese, lite), pigeons = flock(scene, life.pigeons, lite, PIGEON), sky = aloft(scene, lite); { const up = [geese.mesh, pigeons.mesh, ...sky.meshes]; water.hidden.push(...up); unseen.push(...up); }
  let foot = null, leaving = false, swap = false, sound = null, looked = 0, folkNear = 0, drone = false, orbit = 0, shots = false, since = 0, crane = false; const slide = new THREE.Vector3(), slideTo = new THREE.Vector3();      // foot: the player when off the bike
  // the boat: rides on the eastern tank, steered by the player or by the boatman on his round
  const steppedEdge = new Set(bathing.map(e => e.join())), boat = new Boat(tank.map(e => [...e, steppedEdge.has(e.join()) ? 9.3 : 1.2]), berthed), ship = vessel(scene, { join, box, rod, ball, lathe, tube }, WATER, water.sea); water.hidden.push(...ship.hidden); unseen.push(...ship.hidden); const afar = lite ? () => {} : distant(renderer, scene, sun, splits, [rider.root, player.root, ...ship.hidden]); let told = '';
  const embark = tour => { if (foot?.boat && !tour) return; if (task.on) quit(); if (!foot) { foot = Object.assign(walker.off(b), { yaw: b.heading, tilt: .14 }); leaving = false; } if (!foot.boat) { boat.moor(); Object.assign(foot, { boat: true, sit: { clip: 'bench' }, speed: 0, level: 0, yaw: boat.heading }); snap = true; aim = null; } boat.leg = tour ? 0 : -1; shots = tour && !calm; since = 0; told = tour ? 'Once round the sarovar. Drag to look around.' : ''; narrate(told); };
  const ashore = () => { boat.moor(); shots = false; if (drone) fly(false); const l = PIER.long - 1.6; Object.assign(foot, { boat: false, sit: null, x: PIER.at[0] + PIER.out[0] * l, y: PIER.at[1] + PIER.out[1] * l, h: .13, speed: 0, heading: DOCK.heading + Math.PI / 2, yaw: DOCK.heading + Math.PI / 2 }); snap = true; };
  const sail = (dt, ahead, right, full) => {
    if (ahead || right) boat.leg = -1; const round = boat.leg >= 0, input = round ? boat.guide() : { throttle: ahead, steer: right, full }; if (round && !input) { boat.moor(); told = 'Back at the jetty. Take the tiller yourself, or step ashore.'; narrate(told); } { const now = round && TOUR[boat.leg - 1]?.[2]; if (now && now !== told) narrate(told = now); }
    if (shots) { if (boat.leg < 0) { shots = false; if (drone) fly(false); } else if (((since += dt) % 40 > 22) !== drone) fly(!drone); }      // the tour cuts to the drone and back by itself, until a view is chosen
    const knock = boat.step(input ?? { throttle: 0, steer: 0 }, dt), [x, y, h] = boat.at(-.45, 0, .425); Object.assign(foot, { x, y, h: WATER + h, heading: boat.heading, speed: boat.speed }); if (knock > .7 && !muted && audio?.state === 'running') tone('triangle', 95, 40, Math.min(.35, knock * .1), .22);
  };
  const crew = () => [[-2.2, 0, 0], [1.35, -.3, .55], [1.35, .32, .2]].forEach(([a, s, look]) => { const [x, y, h] = boat.at(a, s, .425); if (foot?.boat) cars.riders.push({ clip: 'bench', lean: boat.roll * .7, x, y, h: WATER + h, heading: boat.heading, look }); });
  const bells = ghanta(scene, { join, box, rod, ball, lathe }, walls, stone, [[...front(3.4, 11.5), .15], [RATH[0] + 9.5, RATH[1] - 15.5, -.15], [30, 222.5, -.15]]);
  // the mission: a flower seller west of the aarti, a lamp seller east of it, and the steps beside the aarti itself
  const lamps = diyas(scene, { join, ball, lathe }, WATER); water.hidden.push(...lamps.meshes, ...rite.meshes); unseen.push(...lamps.meshes);
  const carts = city.life.cart.map(([x, y]) => [x / 10, y / 10]);
  const seller = (x, y) => { const [sx, sy] = life.stalls.reduce((p, q) => Math.hypot(p[0] - x, p[1] - y) < Math.hypot(q[0] - x, q[1] - y) ? p : q), w = walker.wade(sx, sy, 20); return [sx + w.nx * 2.8, sy + w.ny * 2.8]; };
  const edge = walker.wade(...DAAN, 20), daan = new Mission(seller(-195, 284), seller(439, 179), [edge.x + edge.ny * 10, edge.y - edge.nx * 10]);
  // a stop at the side of the street nearest to a place; side is the spot beside it where someone can stand
  const curb = (x, y, name, more) => { const n = traffic.lines.nearest(x, y, 150), w = n.line[4].w, d = n.d || 1, off = o => [n.x + (x - n.x) / d * o, n.y + (y - n.y) / d * o]; return { at: off(w / 2 - .9), side: off(w / 2 + 1.3), name, ...more }; };
  const TEMPLES = [[-27, 98, 'Katyayani Devi temple'], [-99, 38, 'Khatu Shyam temple'], [-106, 344, 'Hanuman temple'], [310, 318, 'Jairam Vidyapeeth'], [36, 199, 'the road by Sarveshwar temple']], temple = (i, more) => curb(...TEMPLES[i], more);
  const gate = (x, y, name) => ({ ...curb(x, y, name), at: (n => [n.x, n.y])(traffic.lines.nearest(x, y, 150)), pass: true });
  const jobs = [daan, new Run('lap', 'Parikrama', 'One full lap round the sarovar by road, against the clock', [gate(-90, 361, 'the Hanuman temple road'), gate(-351, 400, 'the north-west road'), gate(-550, 276, 'the west side'), gate(-600, -165, 'the south-west corner'), gate(-96, -271, 'the south crossing'), gate(300, -336, 'the south road'), gate(605, 9, 'the east side'), gate(586, 214, 'the north-east corner'), gate(170, 284, 'the museum road'), gate(-15, 320, 'the roundabout')], 420, 80),
    new Run('savari', 'Savari', 'Three pilgrims, three temples. Take each one to the right door', [curb(-154, 390, 'the Hanuman temple road', { pick: true }), temple(3, { drop: true }), curb(113, 285, 'the park', { pick: true }), temple(1, { drop: true }), curb(-85, -230, 'the south crossing', { pick: true }), temple(4, { drop: true })], 420, 90),
    new Run('prasad', 'Prasad', 'Collect prasad from five temples and bring it to the Rath', [temple(1), temple(0), temple(4), temple(2), temple(3), curb(...RATH, 'the Rath')], 330, 70)];
  const rival = dare(location.search, jobs); let task = daan, aboard = null, chat = null, close = null; const purse = new Purse((() => { try { return localStorage; } catch { return null; } })());      // aboard: who is riding with you; close: who could be spoken to
  const quit = () => { for (const { who } of task.legs ?? []) if (who) { if (task.key === 'lift') who.follow = false; else crowd.leave(who); } for (const l of task.legs ?? []) l.who = null; aboard = null; task.stop(); };
  // the guide's voice waits until its sound has come down; the card is what there is to decide: a result, or a friend's challenge
  let spoken = null, hurried = false, asked = []; const tell = k => { if (GUIDE[k]) spoken = k; }, narrate = english => tell(Object.keys(GUIDE).find(k => GUIDE[k][2] === english));
  const card = (title, text, ...acts) => {
    asked = [title, text, ...acts];     $('card').hidden = !title; if (!title) return; put($('cardtitle'), title); $('cardtext').textContent = typeof text === 'function' ? text() : text;
    $('cardacts').replaceChildren(...[...acts, ['Close', () => {}]].map(([name, does], i) => { const web = typeof does === 'string', el = document.createElement(web ? 'a' : 'button'); if (!i) el.className = 'main'; put(el, name); if (web) Object.assign(el, { href: does, target: '_blank', rel: 'noopener' }); else { el.type = 'button'; el.onclick = () => { card(); startEngine(); does(); $('view').focus(); }; } return el; }));
  };
  const begin = job => {
    if (task.on) quit(); if (foot?.boat) ashore(); task = job; chat = null; lamps.clear(); card(); tell('go_' + job.key); hurried = false;
    for (const [i, l] of (job.legs ?? []).entries()) if (l.pick && !l.who) l.who = crowd.settle({ kind: i % 4 ? 'woman' : 'man', x: l.side[0], y: l.side[1], heading: facing(...l.side, ...l.at), hail: true }); job.start();
  };
  const pays = job => Math.round(job.pay * (job.limit ? 1 + job.left / job.limit : 1)), reward = (job, me) => {
    const coins = purse.earn(pays(job)), best = job.limit && purse.beat(job.key, job.time); const took = Math.max(1, Math.ceil(job.time)), gap = rival?.job === job ? rival.seconds - took : null;
    job.result = [job.limit ? tr('Done in {0}. {1} coins.', clockText(took), coins) : tr('Done. {0} coins.', coins), best ? tr('Your best time!') : '', gap === null ? '' : gap ? tr(gap > 0 ? 'You beat your friend by {0}!' : 'Your friend is still {0} ahead.', clockText(Math.abs(gap))) : tr('The same time as your friend!')].filter(Boolean).join(' ');
    if (job.limit) { tell(gap > 0 ? 'ahead' : 'won'); card(job.name, job.result, ['Challenge on WhatsApp', `https://wa.me/?text=${encodeURIComponent(`${tr('I finished {0} at Brahma Sarovar, Kurukshetra in {1}. Can you beat me?', job.name, clockText(took))} ${link(location.origin + location.pathname, job, took)}`)}`], ['Try again', () => begin(job)]); } buzz([60, 60, 60]); sound?.play('coin', me.x, me.y, .8); mela.fireworks(job.limit ? 6 : 2, me.x, me.y + 75, 60);
  };
  const board1 = leg => { aboard = leg.who; aboard.hail = aboard.follow = false; crowd.leave(aboard); };
  const alight = me => {                                       // they get down on the left and say thank you
    const s = Math.sin(me.heading), c = Math.cos(me.heading), wide = b.car ? 1.7 : 1.1, { kind, look, size, dye } = aboard, a = crowd.settle({ kind, look, size, dye, x: b.x - c * wide, y: b.y + s * wide, heading: me.heading + Math.PI / 2 }); crowd.unstick(a); aboard = null; a.stare = 6; a.said = 9;
    const line = say(THANKS, kind); sound?.play(line.sound, a.x, a.y, .9, 12); chat = { a, ...line, left: 6 };
  };
  const reach = () => foot ? 2.6 : b.car ? 4.4 : 3.6;
  const speak = () => {
    if (chat?.ask) { const { a, to } = chat; begin(new Run('lift', 'Lift', '', [{ pick: true, who: a, name: 'your side' }, { ...to, drop: true }], 0, 10 + Math.round(to.far / 20))); chat = { a, hindi: 'चलिए!', extra: foot ? 'बाइक या कार में बैठें।' : '', english: foot ? 'They will come along. Get on a bike or into a car.' : 'They are getting in.', left: 4 }; return; }
    const a = close; if (!a) return; a.said = (a.said ?? 0) + 1; a.stare = 7; a.goal = a.home ? null : a.goal;
    const cop = a.kind === 'police', ask = a.said % 2 === 0 && !task.on && !cop, line = say(cop ? COPS : ask ? ASK : LINES, a.kind); chat = { a, ...line, left: ask ? 12 : 7 }; sound?.play(line.sound, a.x, a.y, .9, 12);
    if (ask) { const ways = TEMPLES.map((_, i) => temple(i)).map(t => ({ ...t, far: Math.hypot(t.at[0] - a.x, t.at[1] - a.y) })).filter(t => t.far > 150 && t.far < 700), to = ways[Math.floor(Math.random() * ways.length)]; Object.assign(chat, { ask: !!to, to }); if (to) { const m = Math.round(to.far / 10) * 10; chat.english += ` (${to.name}, ${m} m)`; chat.extra = `${HI[to.name]}, ${m} मी`; } }
  };
  const mission = () => { if (task.on) quit(); else { drawJobs(); $('jobs').showModal(); } };
  const drawJobs = () => {
    const row = (title, text, button, act, off) => { const li = document.createElement('li'), d = document.createElement('div'), h = document.createElement('b'), p = document.createElement('span'), el = document.createElement('button'); h.textContent = tr(title); p.textContent = text; d.append(h, p); el.textContent = tr(button); el.type = 'button'; el.disabled = !!off; el.onclick = act; li.append(d, el); return li; };
    $('joblist').replaceChildren(...jobs.map(j => row(j.name, [tr(purse.best[j.key] ? '{0}. {1} to {2} coins. Best {3}.' : '{0}. {1} to {2} coins. Time limit {3}.', j.about, j.pay, j.pay * 2, clockText(purse.best[j.key] ?? j.limit)), rival?.job === j ? tr('Your friend: {0}', clockText(rival.seconds)) : ''].join(' '), 'Start', () => { $('jobs').close(); skip(); startEngine(); begin(j); })));
    $('shop').replaceChildren(...SHOP.map(([id, name, price]) => { const own = purse.owned.has(id), on = purse.flag; return row(name, tr(own ? on ? 'In use' : 'Yours' : '{0} coins', price), own ? on ? 'Take off' : 'Put on' : 'Buy', () => { if (purse.take(id)) { dress(); drawJobs(); } }, !own && purse.coins < price); })); $('coins').textContent = tr('{0} coins', purse.coins);
  };
  const flags = [[rider.root, .24, .72, .98]].map(([to, x, y, z]) => { const g = new THREE.Group(), cloth = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, .34, 0, 0, .17, .62], 3)), new THREE.MeshStandardMaterial({ color: '#f07818', side: THREE.DoubleSide, roughness: .8 })); cloth.geometry.computeVertexNormals(); cloth.position.y = .85; g.add(new THREE.Mesh(rod(.012, 1.25, 6).translate(0, .6, 0), new THREE.MeshStandardMaterial({ color: '#8d9397' })), cloth); g.position.set(x, y, z); to.add(g); return [g, cloth]; });
  const dress = () => { flags[0][0].visible = purse.flag; }; dress();
  $('jobshut').onclick = () => $('jobs').close(); $('jobs').onclose = () => $('view').focus();
  const chime = (n, x, y) => { for (let i = 0; i < n; i++) setTimeout(() => sound?.play('bell', x, y, .7, 20), i * 900); };
  const offer = () => {                                        // one lamp set down on the water in front of the walker
    const w = walker.wade(foot.x, foot.y, 6), aside = [-1.1, 1.1, -.65, .65, 1.6][task.lit]; lamps.float(foot.x + w.nx * .8 - w.ny * aside, foot.y + w.ny * .8 + w.nx * aside, [w.nx, w.ny]);      // to the sides, or your own back would hide them
    sound?.play('splash', foot.x, foot.y, .15);
    if (task.float() !== 'won') return; reward(task, foot); chime(3, ...DAAN); if (!night.lit) turnNight();      // evening comes, and everyone else's lamps with it
    for (let i = 0; i < 48; i++) { const k = (Math.random() - .5) * 70, o = 5 + Math.random() * 20, x = edge.x - w.ny * k + w.nx * o, y = edge.y + w.nx * k + w.ny * o; if (Math.abs(k) > 4 || o > 7) lamps.float(x, y, [w.nx * .3, w.ny * .3], 1 + Math.random() * 7); }
  };
  VIEWS.push(['Boat jetty', PIER.at[0] - PIER.out[0] * 9, PIER.at[1] - PIER.out[1] * 9, ...PIER.at]);
  const visit = ([, x, y, tx, ty]) => { crane = true; foot = null; leaving = false; settle(x, y, facing(x, y, tx, ty)); return b; };
  // b is the vehicle in use; lot holds the others, parked about the sarovar. Any of them may be taken
  const fresh = (x, y, h) => Object.assign(newBike(x, y, h), { car: !!b?.car, alto: !!b?.alto, body: b?.body }), settle = (x, y, h, level = 0) => { b = Object.assign(fresh(x, y, h), { level }); if (b.car && !room(level > 1.9 ? upper.walls : walls, x, y, h)) { if (level > 1.9) { const { far, ...at } = upper.lane(x, y, h); Object.assign(b, at); } else reset(); } };      // a car needs room where the bike fits anywhere
  const driver = posed(folk, 'hero', '#1c1e23'); driver.grip(.95); driver.rig.hold(true); driver.mesh.visible = false;      // you, at the wheel of the open car
  const lot = [], park = v => { Object.assign(v, { kind: v.car ? 'jeep' : 'bike', hx: Math.sin(v.heading), hy: Math.cos(v.heading), speed: 0, hand: 0, slide: 0, pitch: 0, heave: 0, quiet: 9 }); if (v.car) v.body ??= (v.alto ? cars.alto : cars.thar)(v.hue); else { v.body ??= rider.twin(); const h = deck(v.x, v.y) + (v.level ?? 0); v.body.position.copy(V(v.x, h, v.y)); v.body.rotation.y = -v.heading; } lot.push(v); };
  for (const p of parkings(traffic, walls, (x, y) => paved(x, y) || !walker.wade(x, y, 6))) park(Object.assign(newBike(p.x, p.y, p.heading), { car: p.car, alto: p.alto, hue: p.hue, level: 0, steer: p.car ? 0 : .25 })); water.hidden.push(...lot.filter(v => v.car).map(v => v.body.root));
  // the police: a jeep and two officers at three places, and the jeeps that come after a fast rider
  const police = new Police(walls, (x, y) => !inside(x, y) && (paved(x, y) || !walker.wade(x, y, 6))), posts = parkings(traffic, walls, (x, y) => paved(x, y) || !walker.wade(x, y, 6), [[-45, 128, 'jeep'], [120, 276, 'jeep'], [-84, -250, 'jeep']], lot).map(p => ({ ...p, kind: 'police', hx: Math.sin(p.heading), hy: Math.cos(p.heading), speed: 0, roll: 0, look: 0, quiet: 99 })); cars.force.push(...posts);
  const officer = (x, y, heading, look) => { const a = { kind: 'police', x, y, hx: Math.sin(heading), hy: Math.cos(heading), speed: 0, phase: 0, size: 1.03 + look * .04, look, sway: look * 40, run: 0, stare: 0 }; stills.push(a); return a; }, beat = (p, f, r) => [p.x + p.hx * f + p.hy * r, p.y + p.hy * f - p.hx * r];
  const officers = posts.flatMap(p => [[2.9, -.3, .5], [.9, -1.5, -Math.PI / 2 - .4]].map(([f, r, a], i) => officer(...beat(p, f, r), p.heading + a, (i + .5) / 2)));
  const cry = (kind, x, y, loud = .9, ref = 12, left = 4) => { const line = say(COPS, kind); sound?.play(line.sound, x, y, loud, ref); chat = { a: { x, y, stare: 0 }, ...line, left, far: true }; };
  const take = v => { if (v === b) return; if (perch) { perch = false; third = true; } lot.splice(lot.indexOf(v), 1); park(b); b = v; if (!v.car) { v.body.visible = false; v.body.removeFromParent(); v.body = null; } }, gap = v => Math.hypot(foot.x - v.x, foot.y - v.y) - (v.car ? .9 : 0), toward = v => ((v.x - foot.x) * Math.sin(foot.heading) + (v.y - foot.y) * Math.cos(foot.heading)) / (Math.hypot(v.x - foot.x, v.y - foot.y) || 1), beside = () => [b, ...lot].filter(v => gap(v) < 2.6 && Math.abs(foot.level - (v.level ?? 0)) < 1).sort((p, q) => gap(p) - toward(p) - gap(q) + toward(q))[0], stop = () => { foot.board = null; foot.clip = null; };
  // off the bike (it brakes first), or on again; from far away the bike comes to the player
  const board = () => {
    if (!foot) { leaving = true; return; } if (foot.boat) return ashore(); if (foot.board) { if (foot.board.stage === 'walk') stop(); return; } if (foot.air) return; const v = beside(); if (!v && onPier(foot.x, foot.y, 3)) return embark(false);
    if (v) { foot.sit = null; foot.board = new Boarding(foot, v); return; }
    mount(foot);
  };
  // what is within reach on foot, besides people and vehicles: vegetable carts, the temple bells, dogs and cows
  let thing = null;
  const within = () => {
    if (!foot || foot.boat || foot.sit || foot.board || foot.level) return null; const s = Math.sin(foot.heading), c = Math.cos(foot.heading), all = [];
    const add = (x, y, far, name, does) => { const dx = x - foot.x, dy = y - foot.y, d = Math.hypot(dx, dy); if (d < far && (d < .9 || (dx * s + dy * c) / d > -.2)) all.push({ d: d / far, x, y, name, does }); };
    for (const [x, y] of carts) add(x, y, 2.6, 'Buy vegetables (5 coins)', () => { const line = purse.spend(5) ? null : tr('Not enough coins. Missions and lifts earn more.'); sound?.play(line ? 'step' : 'coin', x, y, .7); if (line) card('Food cart', line); else sound?.play('sabzi', x, y, .7); return 'reach'; });
    for (const g of bells.list) add(g.x, g.y, 1.9, 'Ring the bell', () => { g.ring(); sound?.play('bell', g.x, g.y, 1, 20); return 'reach'; });
    for (const a of crowd.list) if (a.kind === 'dog' && a.chase <= 0) add(a.x, a.y, 1.9, 'Pet the dog', () => { Object.assign(a, { stare: 2.2, goal: null, follow: true, timer: 30 }); setTimeout(() => { a.follow = false; }, 30000); sound?.play('bark1', a.x, a.y, .35, 6, 1.2); return 'pet'; }); else if (a.kind === 'cow') add(a.x, a.y, 2.2, 'Greet the cow', () => { sound?.play('moo1', a.x, a.y, .5); return 'pray'; });
    return all.sort((p, q) => p.d - q.d)[0] ?? null;
  }, use = t => { foot.clip = t.does(); foot.busy = foot.clip === 'reach' ? .9 : 1.7; foot.turnTo = Math.atan2(t.x - foot.x, t.y - foot.y); };
  const rest = () => { if (!foot || foot.board || foot.air || foot.swim || foot.busy > 0) return; if (foot.boat) { if (boat.leg < 0) embark(true); else { boat.leg = -1; told = ''; } return; } if (task.ready(foot)) return offer(); if (foot.sit) { foot.sit = null; return; } if (thing) return use(thing); const sit = walker.seat(foot, life.bench, [...stills, ...crowd.list]); Object.assign(foot, { sit, speed: 0 }); };
  // Swim and Get out: he walks in by himself, or makes for the nearest steps, until a key takes over
  const swim = () => { if (!foot || foot.boat || foot.board || foot.air) return; const w = walker.wade(foot.x, foot.y, foot.swim ? 400 : 8); if (!w || foot.level) return; if (foot.sit) foot.sit = null; foot.auto = { out: foot.swim, to: foot.swim ? [w.x - w.nx * .6, w.y - w.ny * .6] : [w.x + w.nx * 6.5, w.y + w.ny * 6.5], left: 90 }; };
  const self = dt => { const a = foot.auto, dx = a.to[0] - foot.x, dy = a.to[1] - foot.y, d = Math.hypot(dx, dy) || 1; if (d < .5 || (a.left -= dt) < 0) foot.auto = null; return [dx / d, dy / d]; };
  // the Vehicle button: the one chosen changes places with the one you have
  const RIDES = { bike: v => !v.car, thar: v => v.car && !v.alto, alto: v => v.alto }, choose = kind => {
    if (foot?.boat) ashore(); if (foot) { stop(); foot.sit = null; } leaving = false; const me = foot ?? b, at = { x: me.x, y: me.y, heading: me.heading, level: me.level ?? 0, swim: me.swim }, is = RIDES[kind];
    if (!is(b)) { const v = lot.filter(is).sort((p, q) => Math.hypot(p.x - me.x, p.y - me.y) - Math.hypot(q.x - me.x, q.y - me.y))[0]; if (!v) return; Object.assign(b, { x: v.x, y: v.y, heading: v.heading, level: 0, fall: 0, height: 0, lean: v.car ? -.15 : 0, steer: b.car ? 0 : .25, open: 0, door: 0, posed: false }); if (b.car) b.lean = 0; take(v); } else if (!foot) return;
    mount(at); view.focus(); };
  const mount = p => { const w = !p.level && walker.wade(p.x, p.y, p.swim ? 400 : 5), to = w && w.o > -1 ? [w.x - w.nx, w.y - w.ny] : [p.x, p.y]; settle(...to, p.heading, p.level); foot = null; swap = true; };
  const label = (id, text) => put($(id), text);
  for (const [id, f] of [['board', board], ['rest', rest], ['swim', () => swim()], ['ridekey', () => $('rides').showModal()], ...['bike', 'thar', 'alto'].map(k => ['ride' + k, () => { $('rides').close(); choose(k); }]), ['missionkey', mission], ['dronekey', () => droneKey()], ['talk', speak], ['weatherkey', () => turnWeather()], ['photokey', () => { shoot = true; }], ['soundkey', () => hush()], ['roadkey', () => reset()], ['boatkey', () => { if (foot?.boat) ashore(); else embark(true); }]]) $(id).onclick = () => { skip(); startEngine(); f(); view.focus(); };
  let b = null; visit(VIEWS[0]); let third = true, perch = false, snap = true, hop = false;
  for (const v of VIEWS) {
    const el = document.createElement('button'); put(el, v[0]); $('places').append(el);
    el.onclick = () => { skip(); b = visit(v); snap = true; if (v[0] === 'Evening aarti') { if (!night.lit) turnNight(); const [x, y] = rite.place; foot = Object.assign(walker.off(b), { x, y, heading: rite.heading, yaw: rite.heading, tilt: .2 }); } $('view').focus(); };      // among the people, on the way down the middle
  }
  // city map: click to land on the nearest street
  const chart = $('chart'), M = { x: 8, y: 24, w: 1430, h: 990 }; let drawn = null;
  const spot = (x, y) => [(x - M.x) / M.w * chart.width + chart.width / 2, chart.height / 2 - (y - M.y) / M.w * chart.width];
  // px: pixels per metre; near leaves out what the picture will not show
  function paintCity(g, at, px, near = () => true) {
    const path = (p, close) => { g.beginPath(); for (const a of p) g.lineTo(...at(...a)); if (close) g.closePath(); }, all = (list, from, close, draw) => { for (const raw of list) { const p = pairs(raw, from); if (p.some(near) || close && p.length > 12) { path(p, close); draw(raw); } } };
    g.lineJoin = g.lineCap = 'round'; g.fillStyle = '#efe6d2'; g.fillRect(0, 0, g.canvas.width, g.canvas.height);
    g.fillStyle = '#b9cf94'; all(city.green, 0, 1, () => g.fill()); g.fillStyle = '#d9b195'; all(city.buildings, 2, 1, () => g.fill());
    if (px > .5) { g.strokeStyle = '#a8967f'; all(city.roads, 1, 0, p => { g.lineWidth = p[0] / 10 * px * 1.25 + 3; g.stroke(); }); }
    g.strokeStyle = '#fff'; all(city.roads, 1, 0, p => { g.lineWidth = Math.max(2, p[0] / 10 * px * (px > .5 ? 1.25 : 1.55)); g.stroke(); });
    g.strokeStyle = '#6b5a50'; g.lineWidth = 3; g.setLineDash([12, 7]); all(city.rails, 0, 0, () => g.stroke()); g.setLineDash([]);
    g.fillStyle = '#4d93b5'; all(city.water, 0, 1, () => g.fill());
  }
  const arrow = (g, size) => { g.beginPath(); g.moveTo(0, -size); g.lineTo(size * .72, size * .8); g.lineTo(0, size * .42); g.lineTo(-size * .72, size * .8); g.closePath(); g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.lineWidth = size * .38; g.stroke(); g.fillStyle = '#1463ff'; g.fill(); };
  function drawMap() {
    const g = chart.getContext('2d');
    const wide = chart.clientWidth || 1000; if (drawn?.wide !== wide || drawn.hindi !== inHindi()) {
      chart.width = 2000; chart.height = 2000 * M.h / M.w; drawn = document.createElement('canvas'); drawn.width = chart.width; drawn.height = chart.height; const d = drawn.getContext('2d');
      paintCity(d, spot, chart.width / M.w); drawn.wide = wide; drawn.hindi = inHindi(); const px = Math.max(30, 11.5 * chart.width / wide), taken = []; d.font = `700 ${px}px Mukta, sans-serif`; d.textAlign = 'center'; d.lineWidth = px * .23;
      for (const [place, , , x, y] of VIEWS) { const name = tr(place), [a, c] = spot(x, y); d.fillStyle = '#b3261e'; d.beginPath(); d.arc(a, c, px * .3, 0, 7); d.fill(); d.strokeStyle = '#efe6d2'; const side = x > 20 ? 1 : x < -15 ? -1 : 0, at = [name, a + side * px * .6, side ? c + px / 3 : c - px * .6], long = d.measureText(name).width, left = at[1] - long * (1 - side) / 2; if (left < 0 || left + long > chart.width || taken.some(([l, r, y]) => left < r && left + long > l && Math.abs(at[2] - y) < px)) continue; taken.push([left, left + long, at[2]]);      // on a small screen the first names win; the rest keep their dots
        d.textAlign = ['right', 'center', 'left'][side + 1]; d.strokeText(...at); d.fillStyle = '#3a1d12'; d.fillText(...at); }
    }
    g.drawImage(drawn, 0, 0);
    const me = foot ?? b, k = chart.width / (chart.clientWidth || 1000); if (task.on) { g.fillStyle = '#ffc93c'; g.strokeStyle = '#2b1a14'; g.lineWidth = 3 * k; g.beginPath(); g.arc(...spot(...task.to), 9 * k, 0, 7); g.fill(); g.stroke(); }
    const [x, y] = spot(me.x, me.y), beat = calm ? .5 : performance.now() / 1400 % 1;      // k keeps the marker the same size on any screen
    g.fillStyle = `rgba(20, 99, 255, ${.42 * (1 - beat)})`; g.beginPath(); g.arc(x, y, (12 + beat * 24) * k, 0, 7); g.fill();
    g.save(); g.translate(x, y); g.rotate(me.heading); arrow(g, 13 * k); g.restore();
    g.font = `700 ${14 * k}px Mukta, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const text = tr('You are here'), w = g.measureText(text).width + 18 * k, tx = Math.max(w / 2 + 4 * k, Math.min(chart.width - w / 2 - 4 * k, x)), ty = y + (y > chart.height - 60 * k ? -34 : 34) * k;
    g.fillStyle = '#1463ff'; g.beginPath(); g.roundRect(tx - w / 2, ty - 12 * k, w, 24 * k, 12 * k); g.fill(); g.fillStyle = '#fff'; g.fillText(text, tx, ty + k); g.textBaseline = 'alphabetic';
  }
  // the round map in the corner: turns with you, and repaints its patch of the city every couple of hundred metres
  const mini = $('mini'), patch = document.createElement('canvas'), REACH = 520, PX = 1.15, SEEN = 170; patch.width = patch.height = REACH * 2 * PX; let px0 = 1e9, py0 = 1e9;
  function drawMini() {
    const me = foot ?? b, face = foot?.yaw ?? b.heading;
    if (Math.hypot(me.x - px0, me.y - py0) > 240) { px0 = me.x; py0 = me.y; paintCity(patch.getContext('2d'), (x, y) => [(x - px0 + REACH) * PX, (py0 - y + REACH) * PX], PX, ([x, y]) => Math.abs(x - px0) < REACH + 60 && Math.abs(y - py0) < REACH + 60); }
    const size = Math.round(mini.clientWidth * Math.min(2, devicePixelRatio)); if (!size) return; if (mini.width !== size) mini.width = mini.height = size;
    const g = mini.getContext('2d'), R = size / 2, z = R / (SEEN * PX), dot = R / 75; g.save(); g.fillStyle = '#efe6d2'; g.fillRect(0, 0, size, size); g.translate(R, R * 1.2); g.rotate(-face); g.scale(z, z); g.drawImage(patch, -(me.x - px0 + REACH) * PX, -(py0 - me.y + REACH) * PX); g.restore();
    const mark = (x, y) => { const dx = x - me.x, dy = y - me.y, s = Math.sin(face), c = Math.cos(face); return [(dx * c - dy * s) * z * PX, -(dx * s + dy * c) * z * PX]; };
    for (const [, , , x, y] of VIEWS) { const [u, v] = mark(x, y); if (Math.hypot(u, v + R * .2) < R * .95) { g.fillStyle = '#b3261e'; g.strokeStyle = '#fff'; g.lineWidth = 2 * dot; g.beginPath(); g.arc(R + u, R * 1.2 + v, 5 * dot, 0, 7); g.stroke(); g.fill(); } }
    const pin = (x, y, hue) => { const [u, v] = mark(x, y), up = R * .2, d = Math.hypot(u, v + up) || 1, far = Math.min(1, R * .8 / d); g.fillStyle = hue; g.strokeStyle = '#fff'; g.lineWidth = 2 * dot; g.beginPath(); g.arc(R + u * far, R + (v + up) * far, 7 * dot, 0, 7); g.stroke(); g.fill(); };      // at the rim when far off
    for (const v of lot) { const [u, w] = mark(v.x, v.y); if (Math.hypot(u, w + R * .2) < R * .92) { g.fillStyle = v.car ? '#1f6f7a' : '#2b1a14'; g.strokeStyle = '#fff'; g.lineWidth = 1.5 * dot; g.beginPath(); g.roundRect(R + u - 4 * dot, R * 1.2 + w - 4 * dot, 8 * dot, 8 * dot, 2 * dot); g.stroke(); g.fill(); } } for (const v of [...posts, ...police.units]) { const [u, w] = mark(v.x, v.y); if (v.siren) pin(v.x, v.y, performance.now() % 500 < 250 ? '#d0211c' : '#1a3fd0'); else if (Math.hypot(u, w + R * .2) < R * .92) { g.fillStyle = '#1a3fd0'; g.strokeStyle = '#fff'; g.lineWidth = 1.5 * dot; g.beginPath(); g.roundRect(R + u - 4 * dot, R * 1.2 + w - 4 * dot, 8 * dot, 8 * dot, 2 * dot); g.stroke(); g.fill(); } } if (foot) pin(b.x, b.y, '#f07818'); if (task.on) pin(...task.to, '#ffc93c');
    const nx = -Math.sin(face) * R * .84, ny = -Math.cos(face) * R * .84; g.fillStyle = '#2b1a14'; g.beginPath(); g.arc(R + nx, R + ny, 9 * dot, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = `700 ${12 * dot}px Mukta, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', R + nx, R + ny + dot);
    g.save(); g.translate(R, R * 1.2); arrow(g, 10 * dot); g.restore();
  }
  const toggleMap = () => { if ($('map').open) $('map').close(); else { $('map').showModal(); drawMap(); } };
  $('mapkey').onclick = $('minimap').onclick = toggleMap; $('shut').onclick = toggleMap; $('map').onclose = () => $('view').focus();
  chart.onclick = e => {
    const r = chart.getBoundingClientRect();
    foot = null; b = fresh(((e.clientX - r.left) / r.width - .5) * M.w + M.x, (.5 - (e.clientY - r.top) / r.height) * M.h + M.y, 0);
    reset(); $('map').close();
  };
  const reset = () => { if (foot?.boat) ashore(); if (foot) { b.x = foot.x; b.y = foot.y; foot = null; } for (const r of [40, 200, 3000]) { const n = traffic.lines.nearest(b.x, b.y, r); if (n) { const [ax, ay, bx, by, { w }] = n.line, away = (bx - ax) * n.x + (by - ay) * n.y > 0, h = away ? facing(bx, by, ax, ay) : facing(ax, ay, bx, by), side = Math.min(2, w / 4); b = fresh(n.x - Math.cos(h) * side, n.y + Math.sin(h) * side, h);      // the left lane of a street, not a footpath against a wall, and facing the sarovar
      snap = true; return; } } };

  const held = new Set(); let aim = null, flight = calm ? 1 : 0, show = calm ? 1 : 0;   // flight runs 0 to 1 as the camera comes down over the city, then show as it goes round the bike
  let daylight = true; const dusk = () => { if (daylight) { daylight = false; turnNight(); } }, skip = () => { flight = show = 1; dusk(); }; document.body.classList.toggle('intro', !calm);
  const SHOTS = [[4.6, [-2.5, 1.15, -2.7], [-3, .75, -.5], [0, .6, .02], 40], [3.4, [-1.05, 1.02, -1.75], [-1.5, .98, -.5], [0, .78, -.2], 38], [3.8, [1.9, .5, 2], [2.4, 1.15, .4], [0, .56, .05], 40]];   // seconds, camera from and to, what it looks at (right, up, back from the bike), lens
  const fly = on => { drone = on; if (on) third = true; swap = true; $('dronekey').setAttribute('aria-pressed', on); label('viewkey', 'Inside view'); $('viewkey').setAttribute('aria-pressed', 'false'); }, droneKey = () => { shots = false; fly(!drone); };
  const turnView = () => { shots = false; if (drone) { fly(false); return; } if (b.car && !b.alto && !foot && (third || perch)) { perch = third; third = false; } else { third = !third; perch = false; } snap = true; $('viewkey').setAttribute('aria-pressed', !third); label('viewkey', third ? 'Inside view' : perch ? 'Driver view' : 'Outside view'); }; $('viewkey').onclick = () => { skip(); turnView(); $('view').focus(); };
  const turnWeather = () => { night.set(+night.lit, (night.weather + 1) % 2); renderer.shadowMap.needsUpdate = true; around.all(b.x, -b.y); label('weatherkey', ['Weather: clear', 'Weather: rain'][night.weather]); };
  let shoot = false; const snapshot = photographer($, () => tr('Brahma Sarovar, Kurukshetra'));
  const turnNight = () => { night.turn(); renderer.shadowMap.needsUpdate = true; around.all(b.x, -b.y); label('nightkey', night.next); }; $('nightkey').onclick = () => { skip(); turnNight(); $('view').focus(); }; turnNight(); turnNight();      // the drone shot is by day and the ride opens in the evening; painting that sky now keeps the change quick
  const hush = () => { muted = !muted; label('soundkey', muted ? 'Sound: off' : 'Sound: on'); };
  // the cheat: type 112 (on a phone, the button in the menu) and the police leave you alone; again, and they are back
  let friend = false, typed = ''; const cheat = () => { friend = !friend; label('copkey', friend ? 'Police: off' : 'Police: on'); chat = null; if (friend) police.end(0); police.heat = 0; card('Cheat code 112', friend ? 'The police will not chase you now. Ride as fast as you like.' : 'The police are back. Stay under 80 km/h.'); }; $('copkey').onclick = () => { skip(); cheat(); $('view').focus(); };
  const taps = { KeyS: () => { if (!foot && b.speed <= 0) b.still = .3; }, KeyM: toggleMap, KeyV: turnView, KeyR: reset, KeyB: () => { if (foot) return; if (!muted) horn(b.car); crowd.honked(b); geese.fright(b, 22, call); pigeons.fright(b, 16, call); }, KeyN: hush, KeyL: turnNight, KeyH: () => document.body.classList.toggle('bare'), KeyJ: () => { hop = !foot; }, Space: () => { if (foot && !foot.board && !(foot.busy > 0)) { if (foot.sit) foot.sit = null; else walker.jump(foot); } }, KeyF: board, KeyE: rest, KeyQ: () => swim(), KeyO: () => { skip(); $('rides').showModal(); }, KeyG: mission, KeyC: droneKey, KeyT: speak, KeyX: turnWeather, KeyP: () => { shoot = true; } };
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('button,a') && ['Space', 'Enter'].includes(e.code)) return;
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (document.querySelector('dialog[open]') && !($('map').open && e.code === 'KeyM')) return;
    skip(); startEngine(); if (!e.repeat) { taps[e.code]?.(); typed = (typed + e.key).slice(-3); if (typed === '112') { typed = ''; cheat(); } } held.add(e.code);
  });
  addEventListener('keyup', e => held.delete(e.code)); addEventListener('blur', () => { held.clear(); aim = null; });
  const view = $('view');
  view.addEventListener('pointerdown', e => { skip(); startEngine(); view.setPointerCapture(e.pointerId); aim = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  view.addEventListener('pointermove', e => { if (aim?.id === e.pointerId) { const turn = (e.clientX - aim.x) * .006; if (foot) { foot.yaw += turn; foot.tilt = Math.max(-.3, Math.min(1.1, foot.tilt + (e.clientY - aim.y) * .004)); } else peek = Math.max(-Math.PI, Math.min(Math.PI, peek + turn)); aim.x = e.clientX; aim.y = e.clientY; looked = 1.5; } });
  for (const t of ['pointerup', 'pointercancel']) view.addEventListener(t, e => { if (aim?.id === e.pointerId) aim = null; });
  // the pedals on a touch screen press the same keys as a keyboard does; a thumb may slide from one to the next
  for (const el of document.querySelectorAll('[data-key]')) {
    let down = null; const press = to => { if (down) { held.delete(down.dataset.key); down.classList.remove('down'); } down = to; if (to) { buzz(10); to.classList.add('down'); taps[to.dataset.key]?.(); held.add(to.dataset.key); } }; el.oncontextmenu = e => e.preventDefault(); el.addEventListener('touchstart', e => e.preventDefault(), { passive: false });      // or an iPhone takes a long hold for a text selection and lets go of the pedal
    el.addEventListener('pointerdown', e => { e.preventDefault(); skip(); startEngine(); el.setPointerCapture(e.pointerId); press(el); });
    el.addEventListener('pointermove', e => { const to = down && document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-key]'); if (to && to !== down && to.parentNode === el.parentNode && to.dataset.key !== 'KeyB') press(to); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, () => press(null));
  }
  $('rides').addEventListener('click', e => { if (e.target === $('rides') || e.target.closest('p button')) $('rides').close(); }); $('rides').onclose = () => $('view').focus();
  $('menu').addEventListener('click', e => { if (e.target.closest('button') || e.target === $('menu')) $('menu').close(); }); $('menukey').onclick = () => { skip(); startEngine(); $('menu').showModal(); }; $('menu').onclose = () => $('view').focus();      // or Space would press Menu again
  $('fullkey').hidden = !document.fullscreenEnabled; $('fullkey').onclick = () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); }; document.addEventListener('fullscreenchange', () => label('fullkey', document.fullscreenElement ? 'Leave full screen' : 'Full screen'));
  $('langkey').onclick = () => { setHindi(!inHindi()); if (!$('card').hidden) card(...asked); $('view').focus(); };
  const awake = () => { if (!document.hidden) navigator.wakeLock?.request('screen').catch(() => {}); }; if (lite) { awake(); document.addEventListener('visibilitychange', awake); }      // the boat tour needs no touching, so the phone would go dark
  if (rival) card('A friend has challenged you', () => tr('{0} in {1}. Can you do it faster?', rival.job.name, clockText(rival.seconds)), ['Start', () => begin(rival.job)]);
  let quickly = false; $('run').onclick = () => { quickly = !quickly; $('run').setAttribute('aria-pressed', quickly); };      // a thumb cannot hold Run and Go together
  const call = (o, k) => sound?.play(k, o.x, o.y, k === 'goose' ? .5 : .35, 12, .92 + Math.random() * .16), on = (...k) => +k.some(c => held.has(c));

  const eye = new THREE.Vector3(), look = new THREE.Vector3(); let last = performance.now(), tick = 0;
  const high = V(-250, 620, -1150), centre = V(-10, 0, 250); high.sub(centre).multiplyScalar(Math.max(1, .62 / camera.aspect)).add(centre);      // a tall phone screen starts further back, so the whole sarovar fits
  const meet = me => !me.car ? [traffic.bump(me), crowd.bump(me), traffic.bump(me, me.foot ? [] : [...lot, ...posts, ...police.units])] : ENDS.flatMap(o => {      // a car is felt along its whole length
    const s = Math.sin(me.heading) * o, c = Math.cos(me.heading) * o, at = Object.assign({}, me, { x: me.x + s, y: me.y + c }), x = at.x, y = at.y, k = [traffic.bump(at), crowd.bump(at), traffic.bump(at, [...lot, ...posts, ...police.units])]; me.x += at.x - x; me.y += at.y - y; me.speed = me.speed < 0 ? me.speed : Math.min(me.speed, at.speed); if (Math.max(...k) > .8) { me.nx = at.nx; me.ny = at.ny; } return k;
  });
  let cried = 0, thumped = 0; const drift = [0, 0]; let pace = 1 / 60, trail = 0, lay = 0, chase = 0, swing = 0, had = 0, open = 1, eyeUp = 0, idle = 0, circled = false, brim = 0, peek = 0;      // peek: how far the view is turned from straight ahead
  function frame(now) {
    const raw = Math.min(.1, Math.max(0, (now - last) / 1000)), dt = pace = raw > .05 || raw < .004 ? raw : pace + (raw - pace) * .2; last = now;      // screens deliver frames a little unevenly; the ride should not
    const road = roads.nearest(b.x, b.y, 8);
    const onRoad = !!road && road.d < road.line[4] / 2 + .3, smooth = !!foot || onRoad || b.level > 0 || paved(b.x, b.y), brake = leaving ? 1 : on('KeyS', 'ArrowDown'), skid = !foot && !leaving && !!on('Space');
    const throttle = foot || leaving ? 0 : on('KeyW', 'ArrowUp'); let hit = 0;
    if (foot) {
      const ahead = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'), right = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'), l = Math.max(1, Math.hypot(ahead, right)), s = Math.sin(foot.yaw), c = Math.cos(foot.yaw), was = Math.floor(foot.cycle * 2);
      const fast = quickly || !!on('ShiftLeft', 'ShiftRight'), solids = [b, ...lot, ...posts, ...police.units]; if (foot.boat) sail(dt, ahead, right, fast);
      else if (foot.board) { const m = foot.board; if (m.stage === 'walk' && (ahead || right)) stop(); else if (m.step(dt, walker, solids, fast)) { stop(); if (!m.to) { take(m.v); Object.assign(b, { lean: b.car ? 0 : b.lean, open: 0 }); foot.off = true; } } }
      else if ((foot.busy = Math.max(0, (foot.busy ?? 0) - dt)) > 0) { foot.speed = 0; const w = foot.turnTo - foot.heading; foot.heading += Math.atan2(Math.sin(w), Math.cos(w)) * (1 - Math.exp(-dt * 9)); if (foot.busy <= dt) { foot.busy = 0; foot.clip = null; } }
      else { const air = foot.air; if (ahead || right) foot.auto = null; walker.step(foot, foot.auto ? self(dt) : [(s * ahead + c * right) / l, (c * ahead - s * right) / l], fast && !foot.auto, foot.swim ? [...solids, { x: boat.x, y: boat.y, heading: boat.heading, car: true }] : solids, dt); if (air && !foot.air) sound?.play(foot.h < -.5 ? 'splash' : 'step', foot.x, foot.y, .5, 8, .8); }
      foot.cycle += foot.speed * dt / (AMBLE + (STRIDE - AMBLE) * (foot.pace ?? 0)); if (foot.swim) foot.cycle = (foot.cycle + dt * (.42 + foot.speed * .3) - foot.speed * dt / AMBLE) ; if (!foot.air && Math.floor(foot.cycle * 2) !== was) sound?.play(foot.h < -.7 ? 'splash' : 'step', foot.x, foot.y, foot.swim ? .05 + foot.speed * .08 : .22 + foot.speed * .04, 8, .9 + Math.random() * .2);
      if ((looked -= dt) < 0 && !aim && !(foot.sit && foot.level)) foot.yaw += Math.sin(foot.heading - foot.yaw) * Math.min(1, dt * (foot.sit ? 2 : foot.speed * .9)); if (foot.off) { foot = null; swap = true; }      // the view comes round behind, except when walking towards it
    } else {
      const was = [b.x, b.y, b.heading], input = { throttle, back: brake > 0 && !leaving, skid, brake: brake * (night.weather ? .7 : 1), steer: on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'), sprint: !!on('ShiftLeft', 'ShiftRight'), hop };
      if ((looked -= dt) < 0 && !aim && Math.abs(b.speed) > 1) peek *= Math.exp(-dt * 3);      // the view swings back behind by itself once you move on
      hit = (b.car ? drive : step)(b, input, (b.level ?? 0) > 1.9 ? upper.walls : walls, smooth, dt);
      b.level = upper.height(b.x, b.y, b.level ?? 0); { const x = Math.sin(b.heading) * .6, y = Math.cos(b.heading) * .6, rise = b.level && upper.height(b.x + x, b.y + y, b.level) - upper.height(b.x - x, b.y - y, b.level); b.slope = Math.abs(rise) < .4 ? rise : 0; }
      if (leaving && Math.abs(b.speed) < .4 && !b.fall && !b.height) { leaving = false; Object.assign(b, { speed: 0, steer: b.car ? 0 : .25, hand: 0, slide: 0, lean: b.car ? 0 : -.15, pitch: 0, heave: 0, skidding: false }); foot = Object.assign(walker.off(b), { yaw: b.heading, tilt: .14 }); swap = true; const right = (foot.x - b.x) * Math.cos(b.heading) - (foot.y - b.y) * Math.sin(b.heading); if (b.car ? right > .5 : right < -.5) foot.board = new Boarding(foot, b, { x: foot.x, y: foot.y, h: walker.ground(foot.x, foot.y, foot.level), heading: b.heading - (b.car ? -.6 : .5) }); }      // on its side stand
    }
    if (!foot?.boat) { if (!boat.moored) boat.moor(); boat.step({ throttle: 0, steer: 0 }, dt); }
    brim = hold(foot ?? b, dt) ? 1.5 : Math.max(0, brim - dt);
    const me = foot ?? b, parked = foot ? [{ x: b.x, y: b.y, hx: Math.sin(b.heading), hy: Math.cos(b.heading), speed: 0, L: b.car ? 4 : 2, W: b.car ? 1.8 : .8, solid: true }] : b.fall && rider.spill.now ? [{ x: rider.spill.now.x, y: -rider.spill.now.z, hx: Math.sin(b.heading), hy: Math.cos(b.heading), speed: 0, L: 1.7, W: 1.7, solid: true }] : [];      // traffic waits for a man on the ground
    if (snap) { traffic.fill(me); crowd.fill(me); } else traffic.update(dt, me, [...crowd.onRoad, ...parked, ...police.units]);
    crowd.update(dt, me); geese.update(dt, me, call); pigeons.update(dt, me, call);
    if (flight === 1) {
      const news = police.update(dt, { x: me.x, y: me.y, speed: friend ? 0 : Math.abs(me.speed), away: !!foot?.boat || !!foot?.swim || me.level > 1.9, down: b.fall > 0 && !foot }), jeep = police.units[0];
      if (news === 'chase' || news === 'star' || police.on && (cried -= dt) < 0) { cried = 6 + Math.random() * 4; if (jeep) cry('chase', jeep.x, jeep.y, 1, 45, 3.5); }
      if (news === 'lost') { if (jeep) cry('lost', jeep.x, jeep.y, .8, 60, 4); card('You got away', tr('The police have lost you. {0} coins.', purse.earn(10))); } if (news === 'caught') { buzz(80); const at = police.units[0]; cry('bust', at.x, at.y, 1, 20, 4.5); card('A warning', tr('Slow down. The speed limit here is {0} km/h. No fine this time.', Math.round(FAST * 3.6))); setTimeout(() => { if (!police.stars) cry('free', at.x, at.y, 1, 30, 5); }, 4800); }
    }
    cars.force.length = 0; cars.force.push(...posts, ...police.units); { const w = police.stars; $('wanted').hidden = !w; document.body.classList.toggle('chased', w > 0); if (w) { $('stars').textContent = '★'.repeat(w) + '☆'.repeat(3 - w); $('grip').style.transform = `scaleX(${police.hold.toFixed(2)})`; label('wantedsay', police.hold > .35 ? 'They are closing in!' : 'Police! Slow down'); } } if (flight === 1) {
      const job = task, leg = job.leg, now = job.update(dt, me); if (leg?.who && !aboard) leg.who.follow = true;
      if (now === 'got' || now === 'won') { if (leg?.pick) board1(leg); else if (leg?.drop) alight(b); else if (job.key === 'daan') sound?.play('ram1', me.x, me.y, .7); if (now === 'won') reward(job, me); else chime(1, me.x, me.y); } else if (now === 'late') { quit(); tell('late'); card(job.name, () => tr('Time is up. Try once more.'), ['Try again', () => begin(job)]); } if (now === 'got') buzz(40);
      if (chat && ((chat.left -= dt) < 0 || !chat.far && Math.hypot(chat.a.x - me.x, chat.a.y - me.y) > 14)) chat = null; if (chat && !chat.a.follow) chat.a.stare = Math.max(chat.a.stare, .5);
    }
    const knock = Math.max(hit, ...(me.level > 1.9 || foot?.sit ? [0] : meet(me))); hop = false; rev(b, b.fall > 0 ? 0 : b.car && b.speed < 0 ? .4 : throttle, !foot, !outside); if (foot?.boat) rev({ gear: 0, shift: 0, speed: 1.6 + Math.abs(boat.power) * 3.6 }, Math.abs(boat.power) * .28, !boat.moored); hear(traffic, me);
    const dusty = !smooth; if (!foot && b.car && knock > 6) smash(); if (spoken && sound?.has(spoken)) { sound.play(spoken, me.x, me.y, 1, 30); spoken = null; } if (!foot && crash(b, knock)) { const v = Math.max(had, b.speed); rider.spill.start(b, [Math.sin(b.heading) * v, Math.cos(b.heading) * v]); leaving = false; buzz(120); smash(); fx.burst(b); } ground(b, dusty, onRoad); fx.update(dt, b, dusty); shake = Math.max(shake * Math.exp(-dt * 4), Math.min(.45, knock > 1.5 && !foot ? knock * .035 : 0));
    if (knock > 1.5 && !muted && audio?.state === 'running') tone('triangle', 130, 48, Math.min(.4, knock * .06), .2);
    if (engine) { sound ??= ambience(audio); const w = walker.wade(me.x, me.y, 40); sound.update(dt, { x: me.x, y: me.y, face: foot?.yaw ?? b.heading }, { aarti: AARTI, temple: [36, 199], koop: KOOP, mela: mela.middle, rath: RATH, jetty: PIER.at, stalls: life.stalls, carts }, { muted, rain: night.weather === 1, shore: foot?.boat ? 2 : w ? w.d : 99, folk: folkNear, sailing: !!foot?.boat, siren: police.units.find(u => u.siren) ?? null, rite: night.lit, beasts: crowd.list }, crowd.cries); } else crowd.cries.length = 0;
    const behind = third || b.fall > 0; if (behind !== outside) snap = true; outside = behind; rider.root.visible = !b.car;
    if (foot || !b.car) driver.mesh.visible = false;
    for (const v of b.car ? [b, ...lot] : lot) { const moving = swingDoor(v, dt), d = Math.hypot(v.x - camera.position.x, v.y + camera.position.z), shown = d < (v.car ? 260 : 130); if (!v.car) { v.body.visible = shown; continue; } v.body.root.visible = shown; if (v !== b && !moving && v.posed) continue; v.posed = v !== b; const x = Math.sin(v.heading) * 1.22, y = Math.cos(v.heading) * 1.22, level = v.level ?? 0, lift = (x, y) => { const h = upper.height(x, y, level); return deck(x, y) + (Math.abs(h - level) < .8 ? h : level); }, f = lift(v.x + x, v.y + y), r = lift(v.x - x, v.y - y), mine = v === b && !foot; v.body.pose(v, (f + r) / 2, Math.atan((f - r) / 2.45), { braking: mine && (brake > 0 && b.speed > -.1 || !!on('Space')), lit: mine && night.lit, man: mine && (behind || perch) ? driver : null }); if (mine) driver.mesh.visible = behind || perch; }
    if (!b.car) rider.pose(b, !foot && (brake > 0 && b.speed > -.1 || skid), !behind && !foot, night.lit, { dt, floor: (x, y) => deck(x, y) + (b.level ?? 0), walls: (b.level ?? 0) > 1.9 ? upper.walls : walls, cars: b.fall ? solidCars(traffic.list, KINDS, b.x, b.y) : [], hurry: throttle > 0 });
    const spill = b.fall > 0 && rider.spill.now; if (spill) { if (!rider.spill.ready) b.fall = Math.max(b.fall, RISE + .05); if (spill.thud > 1.6 && now - thumped > 130) { thumped = now; tone('triangle', 105, 42, Math.min(.35, spill.thud * .07), .16); fx.burst({ x: spill.x, y: -spill.z }, 5); } }
    { const f = 1 - Math.exp(-dt * 5), far = spill ? [spill.x - b.x, -spill.z - b.y] : [0, 0]; drift[0] += (far[0] - drift[0]) * f; drift[1] += (far[1] - drift[1]) * f; }      // the view takes in both the bike and the man
    const face = foot?.yaw ?? b.heading, s = Math.sin(face), c = Math.cos(face), roof = me.level, up = foot ? foot.h : b.height + deck(b.x, b.y) + roof;
    const moved = snap, k = snap || !behind ? 1 : 1 - Math.exp(-dt * 7), push = Math.max(-9, Math.min(8, (b.speed - had) / Math.max(dt, .004))), late = b.speed / (7 + Math.abs(b.speed) * .15) + push * .075; had = b.speed; if (snap) tick = 0; snap = false;      // it falls back when the bike pulls away and closes in under braking
    trail += (late - trail) * (moved ? 1 : 1 - Math.exp(-dt * 3)); const turn = Math.atan2(Math.sin(b.heading - chase), Math.cos(b.heading - chase)); if (moved) { chase += turn; swing = 0; } else for (let i = 0; i < 3; i++) { swing += (64 * Math.atan2(Math.sin(b.heading - chase), Math.cos(b.heading - chase)) - 16 * swing) * dt / 3; chase += swing * dt / 3; }      // the camera hangs off the bike and only swings late, so the bike never jitters on screen
    if (foot || moved) peek = 0; const cs = Math.sin(chase + peek), cc = Math.cos(chase + peek), ls = Math.sin(b.heading + peek), lc = Math.cos(b.heading + peek), easy = b.car ? 1 / (1 + (b.speed / 6) ** 2) : 0, slim = camera.aspect < 1, out = b.car ? (.1 + easy * .95) * (slim ? .25 : 1) : 0, tallCar = b.car ? .3 - easy * .4 + (slim ? .5 : 0) : 0, back = (b.car ? slim ? 7 : 4.8 : 4.4) + trail, ahead = 5 - trail; lay += ((b.fall ? 0 : b.lean) - lay) * (moved ? 1 : 1 - Math.exp(-dt * 5)); const bend = lay * 1.5; let wantEye, wantLook;
    if (foot) {
      const low = Math.cos(foot.tilt), high = Math.sin(foot.tilt), D = !roof && inside(me.x, me.y) ? 2.3 : 3.3, D2 = foot.boat ? 8.5 : D, tall = foot.sit ? (foot.sit.clip === 'pray' ? 1.6 : .75) : 1.6;
      wantEye = behind ? V(me.x - s * low * D2, Math.max(up + 1.45 + high * D2, roof + .35 + (roof ? 0 : deck(me.x - s * low * D2, me.y - c * low * D2))), me.y - c * low * D2) : V(me.x + s * .14, up + tall, me.y + c * .14);
      wantLook = behind ? V(me.x + s * .8, up + (foot.sit ? 1 : 1.4), me.y + c * .8) : V(me.x + s * (.14 + low * 5), up + tall - high * 5 + .5, me.y + c * (.14 + low * 5));
    } else {
      wantEye = behind ? V(b.x - cs * back + cc * out, ((roof ? upper.roofed : inside).call(upper, b.x, b.y) ? 1.85 : 2.1 + tallCar) + roof + Math.max((up - roof) * .6, deck(b.x - cs * back, b.y - cc * back)), b.y - cc * back - cs * out) : perch ? V(b.x - s * 1.45 - c * .12, 2.14 + up + b.heave, b.y - c * 1.45 + s * .12) : b.car ? V(b.x - s * (b.alto ? .04 : .12) + c * .36, (b.alto ? 1.2 : 1.63) + up + b.heave * .8, b.y - c * (b.alto ? .04 : .12) - s * .36) : V(b.x - s * .4 + c * Math.sin(b.lean) * 1.5, 1.52 + up + b.heave, b.y - c * .4 - s * Math.sin(b.lean) * 1.5);
      wantLook = behind ? V(b.x + (ls + cs) / 2 * ahead + c * (bend + out * .4), 1.5 + roof + (up - roof) * .6, b.y + (lc + cc) / 2 * ahead - s * (bend + out * .4)) : perch ? V(b.x + ls * 9, .7 + up + b.pitch * 5, b.y + lc * 9) : V(b.x + ls * 10 + (b.car ? c * .36 : 0), (b.car ? b.alto ? .35 : .6 : .02) + up + b.pitch * (b.car ? 4 : 9), b.y + lc * 10 - (b.car ? s * .36 : 0));
    }
    if (!foot && behind) { wantEye.x += drift[0] * .35; wantEye.z -= drift[1] * .35; wantLook.x += drift[0] * .6; wantLook.z -= drift[1] * .6; if (b.fall) wantLook.y -= .5 * Math.min(1, (FALL - b.fall) * 2); }
    // nobody has touched anything for a while: circle the bike slowly, low and close, until they do
    idle = moved || calm || foot || drone || !behind || held.size || aim || b.fall || Math.abs(b.speed) > .3 || flight < 1 || show < 1 || document.querySelector('dialog[open]') || !roof && inside(b.x, b.y) ? 0 : idle + dt; const circling = idle > 12; if (circling !== circled) { circled = circling; swap = true; }
    if (circling) { const a = b.heading + Math.PI + (idle - 12) * .16, wide = 4.1 + Math.sin(idle * .23) * .8; wantEye = V(b.x + Math.sin(a) * wide, up + 1.25 + Math.sin(idle * .17) * .55, b.y + Math.cos(a) * wide); wantLook = V(b.x, up + .85, b.y); }
    if (behind && !drone) {                                   // a house in the way: come in closer rather than look through its wall
      const gx = wantEye.x - me.x, gy = -wantEye.z - me.y; let free = 1; for (let i = 2; i <= 10; i++) if (solid.nearest(me.x + gx * i / 10, me.y + gy * i / 10, .5)) { free = Math.max(.45, (i - 1.4) / 10); break; }
      open = moved ? free : open + (free - open) * (1 - Math.exp(-dt * (free < open ? 14 : 2.5))); if (open < .995) wantEye = V(me.x + gx * open, wantEye.y + (1 - open) * .8, me.y + gy * open);
      if (!roof && !inside(me.x, me.y) && !foot?.boat) wantEye.y = Math.max(wantEye.y, up + over([...traffic.list, ...lot, ...posts, ...police.units], me, wantEye.x, -wantEye.z));      // traffic pulled up close behind: look over it
    }
    if (drone) {                                              // high and slow, circling; on the ghats it stays over the water, or the arcade would be in the way
      orbit += dt * .1; const w = !foot?.boat && walker.wade(me.x, me.y, 45), a = w ? Math.atan2(w.nx, w.ny) + Math.sin(orbit * 1.5) * .95 : (foot ? foot.yaw : chase) + Math.PI + orbit, wide = 21 + Math.sin(orbit * 1.7) * 5, high = 8.5 + Math.sin(orbit * 1.3 + 1) * 3 + (foot ? Math.sin(foot.tilt) * 8 : 0); wantEye = V(me.x + Math.sin(a) * wide, up + high, me.y + Math.cos(a) * wide); wantLook = V(me.x - Math.sin(a) * 7, up + 2.4, me.y - Math.cos(a) * 7);
    }
    if (swap) { swap = false; slide.subVectors(camera.position, wantEye); slideTo.subVectors(look, wantLook); slide.y = 0; if (slide.length() > 60) { slide.setScalar(0); slideTo.setScalar(0); } } else if (moved) { slide.setScalar(0); slideTo.setScalar(0); if (crane && behind && !calm && !roof && !inside(me.x, me.y)) slide.copy(V(-s * 3.5, 7, -c * 3.5)); crane = false; } else {      // after a jump to another place the camera comes down on it like a crane
      const f = Math.exp(-dt * 6 / (1 + slide.length() / 7)); slide.multiplyScalar(f); slideTo.multiplyScalar(f); }      // getting on and off glides from one view to the other
    eyeUp += (wantEye.y - eyeUp) * k; const ey = eyeUp + slide.y, ly = look.y + (wantLook.y - look.y) * k; eye.copy(wantEye).add(slide).setY(ey); look.copy(wantLook).add(slideTo).setY(ly);
    camera.position.copy(eye);
    const shown = show, near = (o) => V(b.x + c * o[0] - s * o[2], up + o[1], b.y - s * o[0] - c * o[2]);
    if (show < 1) {                                           // the opening shots: the bike alone, before the rider gets on
      const total = SHOTS.reduce((n, x) => n + x[0], 0); if (flight === 1) show = Math.min(1, show + dt / total);
      let at = show * total, i = 0; while (i < 2 && at > SHOTS[i][0]) at -= SHOTS[i++][0]; const [time, from, to, aim, wideLens] = SHOTS[i], k = at / time, lens = Math.min(82, Math.atan(Math.tan(wideLens * Math.PI / 360) * Math.max(1, 1.2 / camera.aspect)) * 360 / Math.PI);      // tall phone screens need a wider lens to fit the whole bike
      wantLook.copy(near(aim)); look.copy(wantLook); camera.position.copy(near(from.map((v, j) => v + (to[j] - v) * k))); if (camera.fov !== lens) { camera.fov = lens; camera.updateProjectionMatrix(); }
      if (show === 1) snap = true;
    }
    if (show === 1 && document.body.classList.contains('intro')) { document.body.classList.remove('intro'); camera.fov = 62; camera.updateProjectionMatrix(); snap = true; }
    if (show * SHOTS.reduce((n, x) => n + x[0], 0) >= SHOTS[0][0]) dusk();      // at the first cut, so the light never jumps within a shot
    rider.rider.visible = show === 1 && !foot; rider.shade.visible = b.height < .02;
    if (flight < 1) {
      flight = Math.min(1, flight + dt / 6.5);
      const f = flight * flight * (3 - 2 * flight);
      const end = camera.position.clone(); camera.position.lerpVectors(high, end, f); camera.position.y = end.y + (high.y - end.y) * (1 - f) ** 1.6; look.lerpVectors(centre, wantLook, f);
    }
    camera.lookAt(look);
    if (!calm) {                                              // speed widens the view and rattles it a little; people who asked for less motion get none of this
      camera.rotateZ(-(foot || drone ? 0 : third ? lay * .2 : b.fall ? 0 : b.lean * .5));
      const t = now / 1000, j = shake * .09 + (smooth ? .00012 : .0009) * Math.min(1, b.speed / 14) * (b.height ? 0 : 1); camera.rotateX(Math.sin(t * 41) * j + Math.sin(t * 67 + 1) * j * .6); camera.rotateY(Math.sin(t * 37 + 2) * j * .7);
      const wide = (b.car && !foot ? 65 : 62) + Math.min(16, Math.max(0, me.speed - 5) * .7); if (shown === 1 && Math.abs(wide - camera.fov) > .02) { camera.fov += (wide - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); }
    }
    const cell = 150 / sun.shadow.mapSize.x, tx = Math.round(me.x / cell) * cell, ty = Math.round(me.y / cell) * cell;
    sun.target.position.copy(V(tx + s * 30, 0, ty + c * 30)); sun.position.copy(sun.target.position).addScaledVector(toSun, 200);
    turf.follow(me.x, me.y);
    if (raw > .001 && raw < .1 && flight === 1) {                 // longer gaps mean a hidden tab, not a slow computer
      mean += (raw - mean) * .02; quick = mean < .0175 ? quick + 1 : 0;      // the mean also catches short and long frames taking turns, which looks worst of all
      if (--wait < 0 && before) { if (mean > before * .94) { sharp = Math.min(1, sharp + .15); wait = 3600; fit(); } before = 0; }      // a coarser picture did not help: something else sets the pace, so keep it sharp
      else if (wait < 0 && mean > .0188 && (sharp === 1 || sharp * Math.min(devicePixelRatio, 1.5) > 1.06)) { before = mean; sharp -= .15; wait = 150; fit(); } else if (quick > 900 && sharp < 1) { sharp = Math.min(1, sharp + .15); quick = 0; fit(); }
    }
    if ($('map').open) { if (tick % 2 === 0) drawMap(); } else if (tick % 2 === 0) drawMini();
    const by = foot && !foot.boat && beside(); label('board', !foot ? b.car ? 'Get out' : 'Get off' : foot.boat ? (boat.home < 12 ? 'Step ashore' : 'Back to jetty') : by ? by.car ? 'Get in' : 'Get on' : onPier(foot.x, foot.y, 3) ? 'Board boat' : b.car ? 'Call car' : 'Call bike'); document.body.classList.toggle('driving', !!b.car); document.body.classList.toggle('boating', !!foot?.boat); label('boatkey', foot?.boat ? 'End boat ride' : 'Boat tour'); label('rest', foot?.boat ? boat.leg < 0 ? 'Start tour' : 'Steer' : task.ready(foot) ? 'Float a diya' : foot?.sit ? 'Stand up' : thing ? thing.name : 'Sit'); document.body.classList.toggle('walking', !!foot);
    if (tick % 10 === 0) { { const w = foot && !foot.boat && !foot.board && !foot.level && !foot.swim && walker.wade(foot.x, foot.y, 5); $('swim').hidden = !(foot?.swim || w && w.o > -4); label('swim', foot?.swim ? 'Get out of the water' : 'Swim'); $('rest').hidden = !!foot?.swim; } for (const [k, is] of Object.entries(RIDES)) $('ride' + k).setAttribute('aria-pressed', is(b)); thing = within(); close = foot?.boat || foot?.sit || !foot && Math.abs(b.speed) > 1 ? null : police.on ? null : nearest([...crowd.list.filter(a => !a.follow && !a.hail), ...officers], me, reach()); $('talk').hidden = !close && !chat?.ask; label('talk', chat?.ask ? 'Give a lift' : 'Talk'); label('coinbox', tr('{0} coins', purse.coins)); }
    $('chat').hidden = !chat; if (chat) { label('hindi', chat.hindi); label('english', inHindi() ? chat.extra ?? '' : chat.english); }
    if (tick % 5 === 0) {
      const t = Math.ceil(task.left), m = task.on ? Math.round(task.far(me)) : 0; $('task').hidden = !$('card').hidden && !task.on || !task.on && !task.note && !foot?.boat; if (task.on && task.limit && task.stage > 0 && t <= 30 && !hurried) { hurried = true; tell('hurry'); } label('missionkey', task.on ? 'End mission' : 'Missions');
      label('what', foot?.boat ? 'Boat ride' : task.name); if (foot?.boat) { label('goal', told || (lite ? 'The arrows steer the boat' : 'W and S for power, A and D to steer')); label('left', ''); } else if (!$('task').hidden) { label('goal', !task.on && task.won ? task.result : task.say(me, foot, !lite)); label('left', [task.limit && task.stage > 0 ? tr('{0} left', clockText(t)) : '', task.on && rival?.job === task ? tr('beat {0}', clockText(rival.seconds)) : '', m > GHAT ? tr('{0} m', m) : ''].filter(Boolean).join(' · ')); }
    }
    if (tick % 5 === 0) { label('brakeword', b.speed < .3 ? 'Reverse' : 'Brake'); $('kmh').style.color = !foot && b.speed > FAST ? '#ff6b57' : ''; $('kmh').textContent = Math.round((foot?.boat ? boat.speed : Math.abs(b.speed)) * 3.6); label('gear', b.speed < 0 ? 'R' : b.speed < .3 ? 'N' : String(b.gear + 1)); }
    if (tick++ % 15 === 0) {
      const kept = []; for (const [m, x, y, r, from] of far) { const d = Math.hypot(x - camera.position.x, y + camera.position.z, camera.position.y); const { tall, wide } = m.userData; m.userData.seems = tall ? tall / Math.max(1, d - wide) : 9; m.userData.inReach = d < r; m.visible = d >= from && d < (from < 0 ? r : r * (flight < .97 ? 4 : 1)) && (m.userData.seems > .0035 || from); if ((m.visible || m.userData.inReach && from > 0) && away.has(m)) kept.push(m); }
      inRange.children = kept;
      refine(me.x, me.y); folkNear = [...crowd.list, ...stills].filter(a => Math.abs(a.x - me.x) < 28 && Math.abs(a.y - me.y) < 28).length; water.mirror(shores.some(([x, y]) => Math.hypot(x - camera.position.x, y + camera.position.z) < 420));
      let near = null; for (const [name, x, y] of [...city.places, ['Krishna-Arjuna Rath', ...RATH], ['Gita Mahotsav', ...mela.middle]]) { const d = Math.hypot(x - me.x, y - me.y); if (d < 220 && (!near || d < near.d)) near = { name, d }; }
      label('sign', brim ? 'The ride ends here, turn back' : near ? tr('{0}, {1} m', near.name, Math.round(near.d / 10) * 10) : 'Kurukshetra');
    }
    rite.update(dt, night.lit, me, folk.people.kurta.lamp, lamps, innerHeight * renderer.getPixelRatio() * .85, (k, x, y) => sound?.play(k, x, y, k === 'jai' ? .8 : .7, 22));
    lamps.draw(dt, task.on && task.to, camera.position); cars.draw(camera, night.lit, dt); crew(); if (aboard && b.car) { const s = Math.sin(b.heading), c = Math.cos(b.heading); cars.riders.push({ ...aboard, clip: 'bench', lean: 0, h: (b.alto ? .52 : .94) + deck(b.x, b.y) + (b.level ?? 0) + b.heave, x: b.x - s * .22 - c * .36, y: b.y - c * .22 + s * .36, heading: b.heading }); } if (aboard && !b.car) { const h = .8 * Math.cos(b.lean), out = Math.sin(b.lean) * .8, s = Math.sin(b.heading), c = Math.cos(b.heading), sari = aboard.kind === 'woman'; cars.riders.push({ ...aboard, clip: sari ? 'bench' : 'ride', lean: sari ? 0 : b.lean, h: h + b.height + deck(b.x, b.y) + (b.level ?? 0) + b.heave, x: b.x - s * .42 + c * out, y: b.y - c * .42 - s * out, heading: b.heading - (sari ? Math.PI / 2 : 0) }); }      // behind you, a woman side-saddle
    for (const [, cloth] of flags) cloth.rotation.y = Math.sin(now / 170) * .22 + Math.sin(now / 71) * .08;
    { const tall = innerHeight * renderer.getPixelRatio() * .85; mela.update(dt, night.lit, me, tall, (x, y) => sound?.play('boom', x, y, .9, 170)); drops.update(night.weather === 1, { x: me.x, y: me.y, up }, !roof && inside(me.x, me.y), !foot?.boat && !walker.wade(me.x, me.y, 6), night.lit, tall); } { const at = foot?.boat ? boat : me; water.stir(dt, at.x, at.y); water.ripples.push('legs', foot && !foot.boat && foot.h < WATER + .02 ? [[foot.x, foot.y, .36, .24 + Math.sin(foot.cycle * 12.57) * .12 * Math.min(1, foot.speed)]] : []); } ship.draw(boat, dt, water.ripples); people.draw(camera); player.root.visible = !!foot && behind; if (foot && behind) { const a = foot.boat || foot.board ? null : chat?.a ?? close; player.draw(foot, dt, a ? Math.atan2(a.x - foot.x, a.y - foot.y) : foot.yaw); } bells.swing(dt); night.draw(camera, { x: me.x, y: me.y, heading: face, up }, traffic.list, innerHeight * renderer.getPixelRatio() * .85); count++;
    if (moved || count === 2) { renderer.shadowMap.needsUpdate = true; around.all(me.x, -me.y); } else if (tick % 6 === 3) around.look(me.x, -me.y);      // never on the frame that sorts out what is in range
    if (!foot && !b.car && (moved || (behind ? Math.abs(b.speed) < .5 && count % 40 === 1 : count % (lite || sharp < .9 ? 6 : 3) === 1))) rider.mirrors(renderer, b, unseen);
    water.turn.now = moved || count < 3 || tick % 2 === 0;      // the ripples hide that the reflection is redrawn every second frame, and the street picture above takes the others
    sky.update(now / 1000); afar(); film.render(now / 1000, night.haze * (1 + (1 - flight) * 10), calm || foot || flight < 1 ? [] : [[b.x, .8 + up, -b.y, b.car ? 2.5 : 1.6], ...police.units.slice(0, 2).map(u => [u.x, .8, -u.y, 2.7])], sun, camera.position.distanceTo(V(me.x, up + 1, me.y)), !behind || drone || flight < 1 ? 0 : chat || foot?.sit ? .012 : 0); if (shoot) { shoot = false; snapshot(renderer.domElement); }
  }
  frame(last); progress(1); $('cover').classList.add('gone'); $('view').focus();
  renderer.setAnimationLoop(frame);
  window.ride = { VIEWS, intro: (f, w) => { flight = f; show = w; document.body.classList.add('intro'); }, get bike() { return b; }, get foot() { return foot; }, get sound() { return sound; }, board, rest, geese, pigeons, walker, life, jobs, begin, quit, speak, mela, purse, get task() { return task; }, get aboard() { return aboard; }, get chat() { return chat; }, lamps, rite, boat, embark, ashore, fall: (k, v) => { crash(b, k); rider.spill.start(b, [Math.sin(b.heading) * v, Math.cos(b.heading) * v]); }, set: (x, y, h) => { foot = null; b = fresh(x, y, h); snap = true; }, lot, police, posts, carts, use: () => thing, bells, player, frame, renderer, held, walls, upper, night, traffic, cars, crowd, people, scene, camera, crash, around, rider };
}
main().catch(e => { console.error(e); put($('status'), 'The city did not load. Check your connection and reload; a browser with WebGL is needed.'); });
