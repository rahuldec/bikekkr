import * as THREE from 'three';
import { Lines, newBike, step } from './bike.js';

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

const FLOOR = 3.2, WATER = -0.8, FAR = 850;
const HOUSE = 0, TEMPLE = 1, GURDWARA = 2, TOMB = 3, BIG = 4;
const SARVAR = [[-490, 343], [-570, -159], [490, -326], [570, 176]];   // the mapped outer edge of Brahma Sarovar
const RATH = [-5, 58];

// ---------- textures drawn in code ----------
function canvasTexture(w, h, draw, repeat = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const speckle = (g, w, h, n, colours, size = 2) => { for (let i = 0; i < n; i++) { g.fillStyle = pick(colours); g.fillRect(rnd() * w, rnd() * h, rnd() * size + 1, rnd() * size + 1); } };
const plaster = (g, w, h) => { g.fillStyle = '#f2efe9'; g.fillRect(0, 0, w, h); speckle(g, w, h, 2500, ['#0000000a', '#ffffff18', '#5a40200c'], 6); };
const upper = canvasTexture(1024, 256, (g, w, h) => {         // four bays, one storey
  plaster(g, w, h);
  g.fillStyle = '#00000026'; g.fillRect(0, h - 8, w, 8);
  for (let i = 0; i < 4; i++) {
    const x = i * 256;
    if (i === 2) {                                            // balcony door and rail
      g.fillStyle = '#3b2c22'; g.fillRect(x + 80, 50, 96, 200);
      g.strokeStyle = '#4a4a4a'; g.lineWidth = 5; g.strokeRect(x + 24, 150, 208, 96);
      for (let k = 1; k < 13; k++) { g.beginPath(); g.moveTo(x + 24 + k * 16, 150); g.lineTo(x + 24 + k * 16, 246); g.stroke(); }
    } else {
      g.fillStyle = '#fff'; g.fillRect(x + 66, 66, 124, 124);
      g.fillStyle = i === 1 ? '#3f5660' : '#2d3b42'; g.fillRect(x + 76, 76, 104, 104);
      g.fillStyle = '#ffffff22'; g.fillRect(x + 80, 80, 46, 96);
      g.strokeStyle = '#6a5a48'; g.lineWidth = 6; g.beginPath(); g.moveTo(x + 128, 76); g.lineTo(x + 128, 180); g.stroke();
      g.fillStyle = '#b9b2a6'; g.fillRect(x + 50, 46, 156, 14); g.fillStyle = '#0003'; g.fillRect(x + 50, 60, 156, 10);
    }
  }
});
const street = canvasTexture(1024, 256, (g, w, h) => {        // gate, window, shop shutter, door
  plaster(g, w, h);
  g.fillStyle = '#8a7a6a55'; g.fillRect(0, h - 44, w, 44);
  g.fillStyle = '#33424a'; g.fillRect(24, 60, 208, 196); g.strokeStyle = '#9fb0b8'; g.lineWidth = 5;
  for (let k = 0; k < 9; k++) { g.beginPath(); g.moveTo(32 + k * 24, 64); g.lineTo(32 + k * 24, 256); g.stroke(); }
  g.fillStyle = '#2d3b42'; g.fillRect(330, 80, 108, 100); g.strokeStyle = '#ddd'; g.strokeRect(330, 80, 108, 100);
  g.fillStyle = '#7d8a90'; g.fillRect(530, 62, 220, 194); g.fillStyle = '#0003'; for (let y = 66; y < 256; y += 10) g.fillRect(530, y, 220, 3);
  g.fillStyle = '#b5472c'; g.fillRect(522, 22, 236, 38);
  g.fillStyle = '#5b3a24'; g.fillRect(846, 70, 100, 186); g.fillStyle = '#0004'; g.fillRect(894, 70, 4, 186); g.fillStyle = '#b9b2a6'; g.fillRect(826, 50, 140, 14);
});
const carved = canvasTexture(256, 256, (g, w, h) => {         // one bay: pilasters, cusped arch, cornice
  plaster(g, w, h);
  g.fillStyle = '#0002'; g.fillRect(0, 34, w, 7); g.fillRect(0, h - 22, w, 22); g.fillStyle = '#fff8'; g.fillRect(0, 24, w, 10);
  g.fillStyle = '#0000001c'; g.fillRect(24, 41, 6, 193); g.fillRect(226, 41, 6, 193);
  for (const [k, c] of [[1, '#8a6a5277'], [.8, '#3b2a22']]) { g.fillStyle = c; g.beginPath(); g.moveTo(128 - 62 * k, 234); g.lineTo(128 - 62 * k, 130); g.quadraticCurveTo(128 - 56 * k, 78 + 20 * (1 - k), 128, 60 + 60 * (1 - k)); g.quadraticCurveTo(128 + 56 * k, 78 + 20 * (1 - k), 128 + 62 * k, 130); g.lineTo(128 + 62 * k, 234); g.fill(); }
});
const dust = canvasTexture(512, 512, (g, w, h) => { g.fillStyle = '#a59468'; g.fillRect(0, 0, w, h); speckle(g, w, h, 26000, ['#8d8a50', '#b8a67a', '#97834f', '#7f8a48', '#ab9a70'], 1.5); });
const grass = canvasTexture(512, 512, (g, w, h) => { g.fillStyle = '#6d8a3c'; g.fillRect(0, 0, w, h); speckle(g, w, h, 26000, ['#5c7a30', '#7d9a48', '#64833a', '#8a9a50'], 1.5); });
const tar = canvasTexture(512, 512, (g, w, h) => { g.fillStyle = '#5d5a57'; g.fillRect(0, 0, w, h); speckle(g, w, h, 14000, ['#67635f', '#53504d', '#6f6a62', '#4c4a48'], 3); });
const ripple = canvasTexture(256, 256, (g, w, h) => {         // tiling normal map built from a few sine waves
  const d = g.createImageData(w, h), T = Math.PI * 2 / w;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = Math.cos((x * 3 + y * 5) * T) + Math.cos((x * 9 - y * 4) * T) * .6 + Math.cos((x * 14 + y * 17) * T) * .4;
    const b = Math.cos((x * 2 - y * 7) * T) + Math.cos((x * 11 + y * 8) * T) * .6 + Math.cos((y * 19 - x * 6) * T) * .4;
    d.data.set([128 + a * 26, 128 + b * 26, 255, 255], (y * w + x) * 4);
  }
  g.putImageData(d, 0, 0);
});
ripple.colorSpace = THREE.NoColorSpace;
const sky = canvasTexture(2048, 1024, (g, w, h) => {
  const a = g.createLinearGradient(0, 0, 0, h / 2);
  a.addColorStop(0, '#2f6fb8'); a.addColorStop(.6, '#7db2dc'); a.addColorStop(.92, '#cfe0e6'); a.addColorStop(1, '#dfe3dc');
  g.fillStyle = a; g.fillRect(0, 0, w, h / 2); g.fillStyle = '#d5dcd8'; g.fillRect(0, h / 2, w, h / 2);
  const puff = (x, y, r, c) => { const p = g.createRadialGradient(x, y, 0, x, y, r); p.addColorStop(0, c + 'ee'); p.addColorStop(.55, c + '99'); p.addColorStop(1, c + '00'); g.fillStyle = p; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
  for (let i = 0; i < 26; i++) {                              // heaped clouds, smaller towards the horizon
    const y = h * (.2 + rnd() * .25), k = (h * .53 - y) / (h * .33), x = 160 * k + rnd() * (w - 320 * k), n = 14;
    for (const [dy, c] of [[7, '#b9c4cf'], [0, '#ffffff']]) for (let j = 0; j < n; j++) { const t = j / (n - 1) * 2 - 1; puff(x + t * 110 * k, y + dy * k - (1 - t * t) * (12 + rnd() * 34) * k, (16 + (1 - t * t) * 24) * k, c); }
  }
}, false);
sky.mapping = THREE.EquirectangularReflectionMapping;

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
  mesh(material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    return new THREE.Mesh(g, material);
  }
}
const convex = p => edges(p).every(([ax, ay, bx, by], i) => { const [cx, cy] = p[(i + 2) % 4]; return (bx - ax) * (cy - by) - (by - ay) * (cx - bx) >= 0; });
const rgb = hex => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const WHITE = [1, 1, 1];

// join simple shapes into one coloured geometry: [geometry, colour, x, up, z, scale?, rotation?]
function join(parts) {
  const p = [], n = [], c = [];
  for (const [geo, hex, x = 0, y = 0, z = 0, s = [1, 1, 1], r = [0, 0, 0]] of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(), col = rgb(hex);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)));
    p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) c.push(...col);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  return g;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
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
const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 });
const layer = (map, order) => new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -order, polygonOffsetUnits: -order * 4 });

function scatter(geometry, items, size, reach, material = paint) {   // items: [x, y, up, turn, scale, colour?]
  const cells = new Map(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  for (const it of items) { const k = Math.floor(it[0] / size) + ',' + Math.floor(it[1] / size); cells.has(k) ? cells.get(k).push(it) : cells.set(k, [it]); }
  for (const list of cells.values()) {
    const mesh = new THREE.InstancedMesh(geometry, material, list.length);
    list.forEach(([x, y, h, turn, s, hex], i) => {
      mesh.setMatrixAt(i, m.compose(V(x, h, y), q.setFromAxisAngle(up, turn), new THREE.Vector3().setScalar(s)));
      if (hex) mesh.setColorAt(i, col.set(hex));
    });
    mesh.castShadow = mesh.receiveShadow = true; mesh.computeBoundingSphere();
    scene.add(mesh); far.push([mesh, ...middle(list), reach + size]);
  }
}

async function build(city) {
  const walls = new Lines(20), roads = new Lines(40);
  const block = p => { for (const e of edges(p)) walls.add(...e); };

  // ground, with holes where the sarovars are
  const ponds = city.water.map(w => ccw(pairs(w)));
  const E = 6000, rim = [[-E, -E], [E, -E], [E, E], [-E, E]].map(a => new THREE.Vector2(...a));
  const holes = ponds.map(p => [...p].reverse().map(a => new THREE.Vector2(...a)));
  const land = new Mesher(), all = [...rim, ...holes.flat()];
  for (const v of all) { land.p.push(v.x, 0, -v.y); land.n.push(0, 1, 0); land.c.push(1, 1, 1); land.u.push(v.x / 14, v.y / 14); }
  for (const t of THREE.ShapeUtils.triangulateShape(rim, holes)) land.i.push(...t);
  const ground = land.mesh(new THREE.MeshStandardMaterial({ map: dust, vertexColors: true, roughness: 1 }));
  ground.receiveShadow = true; ground.renderOrder = -10; scene.add(ground);

  const lay = (mesher, map, order) => { const m = mesher.mesh(layer(map, order)); m.receiveShadow = true; m.renderOrder = order - 10; scene.add(m); };
  const lawn = new Mesher(); for (const g of city.green) lawn.flat(ccw(pairs(g)), .01, WHITE, 1 / 9);
  lay(lawn, grass, 1);

  // streets: a dusty shoulder, then the carriageway, then paint
  const shoulder = new Mesher(), tarmac = new Mesher(), lines = new Mesher();
  const ribbon = (m, pts, w, h, col) => {
    const base = m.p.length / 3; let run = 0;
    pts.forEach(([x, y], i) => {
      const [ax, ay] = pts[Math.max(0, i - 1)], [bx, by] = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(bx - ax, by - ay) || 1;
      const nx = -(by - ay) / l, ny = (bx - ax) / l;
      if (i) run += Math.hypot(x - ax, y - ay);
      for (const s of [1, -1]) { m.p.push(x + nx * s * w / 2, h, -(y + ny * s * w / 2)); m.n.push(0, 1, 0); m.c.push(...col); m.u.push(s * w / 12, run / 6); }
      if (i) { const k = base + i * 2; m.i.push(k - 2, k - 1, k, k - 1, k + 1, k); }
    });
  };
  for (const r of city.roads) {
    const w = r[0] / 10, pts = pairs(r, 1).filter((p, i, a) => !i || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > .05);
    if (pts.length < 2) continue;
    ribbon(shoulder, pts, w + 2.2, .015, [.92, .84, .7]);
    ribbon(tarmac, pts, w, .03, w >= 7 ? [.8, .8, .82] : [1.15, 1.1, 1.02]);
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l, dy = (by - ay) / l;
      roads.add(ax, ay, bx, by, w);
      if (w >= 7) for (let d = 1.5; d + 3 < l; d += 8) ribbon(lines, [[ax + dx * d, ay + dy * d], [ax + dx * (d + 3), ay + dy * (d + 3)]], .14, .04, [2.2, 2.2, 2.1]);
    }
  }
  const rails = new Mesher();
  for (const r of city.rails) { const p = pairs(r); ribbon(shoulder, p, 4.6, .02, [.62, .56, .52]); ribbon(rails, p, 1.75, .05, [.5, .42, .4]); ribbon(rails, p, 1.55, .055, [1, .92, .86]); }
  lay(shoulder, dust, 2); lay(rails, tar, 3); lay(tarmac, tar, 4); lay(lines, tar, 5);
  progress(.4); await pause();

  // sarovars: stone steps going down into still water
  const steps = new Mesher(), wet = new Mesher(), chhatris = [];
  for (const p of ponds) {
    wet.flat(p, WATER, WHITE, 1 / 19); block(p);
    const big = Math.abs(area(p)) > 60000;
    const mitre = p.map(([x, y], i) => {                        // where each corner moves for one metre of inset
      const [ax, ay] = p.at(i - 1), [bx, by] = p[(i + 1) % p.length], l = Math.hypot(x - ax, y - ay) || 1, m = Math.hypot(bx - x, by - y) || 1;
      const ux = (x - ax) / l, uy = (y - ay) / l, vx = (bx - x) / m, vy = (by - y) / m, d = Math.max(.3, 1 + ux * vx + uy * vy);
      return [(-uy - vy) / d, (ux + vx) / d];
    });
    for (const [i, [ax, ay, bx, by]] of edges(p).entries()) {
      const l = Math.hypot(bx - ax, by - ay); if (l < .1) continue;
      const nx = -(by - ay) / l, ny = (bx - ax) / l, [px, py] = mitre[i], [qx, qy] = mitre[(i + 1) % p.length];
      for (let k = 0; k < 5; k++) {
        const o = k * .5, z = -k * .2, c = rgb(k % 2 ? '#c98a6a' : '#d9a184'), A = [ax + px * o, ay + py * o], B = [bx + qx * o, by + qy * o];
        steps.quad([A[0], z - .2, -A[1]], [B[0], z - .2, -B[1]], [B[0], z, -B[1]], [A[0], z, -A[1]], [nx, 0, -ny], [0, 0, 1, 0, 1, 1, 0, 1], c);
        steps.quad([A[0], z - .2, -A[1]], [B[0], z - .2, -B[1]], [B[0] + qx * .5, z - .2, -(B[1] + qy * .5)], [A[0] + px * .5, z - .2, -(A[1] + py * .5)], [0, 1, 0], [0, 0, 1, 0, 1, 1, 0, 1], c);
      }
      if (big && l > 19 && l < 32) chhatris.push([(ax + bx) / 2 - nx * 3.6, (ay + by) / 2 - ny * 3.6, 0, Math.atan2(ny, nx), 1]);
    }
  }
  const stairs = steps.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide })); stairs.receiveShadow = true; scene.add(stairs);
  const water = wet.mesh(new THREE.MeshStandardMaterial({ color: '#3f6a66', roughness: .12, metalness: .35, normalMap: ripple, normalScale: new THREE.Vector2(.22, .22) })); scene.add(water);

  // buildings, in blocks so that distant ones can be skipped
  const carvedMat = new THREE.MeshStandardMaterial({ map: carved, vertexColors: true, roughness: .85 }), upperMat = new THREE.MeshStandardMaterial({ map: upper, vertexColors: true, roughness: .9 }), streetMat = new THREE.MeshStandardMaterial({ map: street, vertexColors: true, roughness: .9 });
  const roofMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  const cells = new Map(), tanks = [], towers = [], domes = [], S = 220;
  const tints = ['#f0dcb4', '#f5efe2', '#e8b98c', '#dcc3a0', '#cfe0d8', '#f0c9b4', '#e6d27e', '#c98f70', '#d8d4ca', '#b9cfe0', '#efe3c6'].map(rgb);
  const brick = rgb('#c07a58'), stone = rgb('#d6a582'), marble = rgb('#fbf7ef'), slab = rgb('#a79f92');
  for (const [n, b] of city.buildings.entries()) {
    if (n % 4000 === 0) { progress(.4 + .45 * n / city.buildings.length); await pause(); }
    const [kind, floors] = b, p = ccw(pairs(b, 2)), [mx, my] = middle(p), size = Math.sqrt(area(p));
    block(p);
    const key = Math.floor(mx / S) + ',' + Math.floor(my / S);
    if (!cells.has(key)) cells.set(key, { holy: new Mesher(), up: new Mesher(), low: new Mesher(), roof: new Mesher(), x: mx, y: my });
    const cell = cells.get(key), h = kind === TOMB ? 4 : kind === TEMPLE ? 3.6 : floors * FLOOR, plain = kind === TEMPLE || kind === TOMB || kind === GURDWARA;
    const tint = kind === GURDWARA ? marble : plain ? stone : kind === BIG ? (rnd() < .5 ? brick : tints[1]) : pick(tints), shift = Math.floor(rnd() * 4) / 4;
    for (const [ax, ay, bx, by] of edges(p)) {
      const l = Math.hypot(bx - ax, by - ay); if (l < .05) continue;
      if (plain) { const n = Math.max(1, Math.round(l / 3.4)), t = kind === GURDWARA ? floors : 1; cell.holy.wall(ax, ay, bx, by, 0, h + .3, tint, [0, 0, n, 0, n, t, 0, t]); continue; }
      const bays = Math.max(1, Math.round(l / 3.2)) / 4, a = shift, z = shift + bays;
      cell.low.wall(ax, ay, bx, by, 0, FLOOR, tint, [a, 0, z, 0, z, 1, a, 1]);
      if (floors > 1) cell.up.wall(ax, ay, bx, by, FLOOR, h, tint, [a, 0, z, 0, z, floors - 1, a, floors - 1]);
      cell.roof.wall(ax, ay, bx, by, h, h + .7, tint, [0, 0, 1, 0, 1, 1, 0, 1]);
    }
    cell.roof.flat(p, h, plain ? tint : slab);
    if (kind === HOUSE && rnd() < .6) tanks.push([mx, my, h, 0, 1]);
    if (kind === TEMPLE) towers.push([mx, my, h, 0, Math.min(1.7, size / 9)]);
    if (kind === GURDWARA) { domes.push([mx, my, h, 0, size / 14]); for (const [x, y] of p.length === 4 ? p : []) domes.push([x + (mx - x) * .14, y + (my - y) * .14, h, 0, size / 40]); }
    if (kind === TOMB) tomb(mx, my, h);
  }
  for (const c of cells.values()) for (const [m, mat] of [[c.holy, carvedMat], [c.up, upperMat], [c.low, streetMat], [c.roof, roofMat]]) if (m.i.length) {
    const mesh = m.mesh(mat); mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh); far.push([mesh, c.x, c.y, FAR + S]);
  }
  progress(.88); await pause();

  // things that repeat
  const curve = [[3.2, 0], [3.2, 1], [3, 3], [2.6, 5.2], [2, 7.2], [1.3, 8.8], [.8, 9.6]];
  scatter(join([[lathe(curve, 16).toNonIndexed(), '#e3b48f'], ...[...Array(8).keys()].flatMap(i => { const a = i * Math.PI / 4, k = i % 2 ? .3 : .44, x = Math.sin(a) * 2.9, z = Math.cos(a) * 2.9; return [[lathe(curve, 10), '#d59a72', x, 0, z, [k, k * 1.25, k]], [ball(.25), '#e8b23c', x, k * 12.2, z]]; }),
    [ball(1.15), '#c98960', 0, 9.9, 0, [1, .4, 1]], [ball(.4), '#e8b23c', 0, 10.6], [rod(.05, 3.4), '#6b5030', 0, 12], [box(1.5, .8, .04), '#f07818', .8, 13.1]]), towers, 1000, 2500);
  scatter(join([[rod(2.4, 1.4, 16), '#fbf7ef', 0, .7], [lathe([[2.3, 1.4], [2.8, 2.4], [2.7, 3.4], [1.9, 4.6], [.7, 5.5], [.15, 6.2], [0, 7]], 24), '#e9b63f']]), domes, 1000, 2500);
  scatter(join([[rod(.55, 1.1, 10), '#1c1c1e', 0, 1.25], [rod(.3, .15, 10), '#1c1c1e', 0, 1.85], [box(1.2, .7, 1.2), '#a79f92', 0, .35]]), tanks, 300, 260);
  const leaf = new THREE.IcosahedronGeometry(1, 1);
  const neem = join([[rod(.2, 3, 6, .13), '#6b5138', 0, 1.5], [leaf, '#58752f', 0, 4.3, 0, [2.1, 1.6, 2]], [leaf, '#6a8a38', 1.1, 3.7, .6, [1.3, 1, 1.3]], [leaf, '#4d6a2a', -1, 3.9, -.7, [1.4, 1.1, 1.4]]]);
  const tall = join([[rod(.18, 7, 6, .08), '#b8ab98', 0, 3.5], [leaf, '#6b8450', 0, 7, 0, [1.1, 2.4, 1.1]], [leaf, '#5d7746', .5, 5.4, .3, [.9, 1.2, .9]]]);
  const kinds = [[], []];
  for (const [x, y] of pairs(city.trees)) kinds[rnd() < .75 ? 0 : 1].push([x, y, 0, rnd() * 6, .8 + rnd() * .7]);
  scatter(neem, kinds[0], 260, 600); scatter(tall, kinds[1], 260, 700);
  scatter(join([[rod(.08, 7, 6, .05), '#6d7276', 0, 3.5], [box(1.8, .06, .06), '#6d7276', .85, 7], [box(.6, .1, .22), '#fff3d0', 1.7, 6.95]]), city.lamps.map(([x, y, a]) => [x / 10, y / 10, 0, (a - 90) * Math.PI / 180, 1]), 300, 450);

  // Brahma Sarovar: pavilions on the ghats and the colonnade around the tank
  scatter(join([[box(5, .3, 5), '#c98a6a', 0, .15], ...[[-2, -2], [2, -2], [2, 2], [-2, 2]].map(([x, z]) => [rod(.22, 3.2, 8, .18), '#d39270', x, 1.9, z]),
    [box(5.4, .3, 5.4), '#c07a58', 0, 3.6], [lathe([[2.2, 0], [2.3, .7], [1.7, 1.7], [.6, 2.5], [0, 3.1]], 16), '#d99a78', 0, 3.7]]), chhatris, 1500, 1500);
  for (const [x, y] of chhatris) for (const [a, b] of [[-2, -2], [2, -2], [2, 2], [-2, 2]]) walls.add(x + a, y + b, x + a + .05, y + b);
  const bays = [];
  for (const [ax, ay, bx, by] of edges(SARVAR)) {
    const l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l, dy = (by - ay) / l;
    for (let d = 2; d < l - 2; d += 4) {
      const x = ax + dx * d, y = ay + dy * d, r = roads.nearest(x, y, 9);
      if (r && r.d < r.line[4] / 2 + 3.2) continue;
      bays.push([x, y, 0, Math.atan2(dy, dx), 1]);
      walls.add(x - dx * 2, y - dy * 2, x - dx * 2 + .05, y - dy * 2);
    }
  }
  const arch = new THREE.TorusGeometry(1.55, .16, 5, 10, Math.PI);
  scatter(join([[rod(.2, 3), '#cf8d6a', -2, 1.5, -1.2], [rod(.2, 3), '#cf8d6a', -2, 1.5, 1.2], [arch, '#c07a58', 0, 2.1, -1.2, [1.15, .6, 1]], [arch, '#c07a58', 0, 2.1, 1.2, [1.15, .6, 1]], [box(4.02, .5, 3), '#d9a184', 0, 3.3], [box(4.02, .12, 3.6), '#b56f4e', 0, 3.6]]), bays, 400, 900);
  rath(block);
  progress(.95); await pause();
  return { walls, roads, water };
}

function place(geometry, x, y, h = 0, turn = 0, material = paint) {
  const m = new THREE.Mesh(geometry, material); m.position.copy(V(x, h, y)); m.rotation.y = turn; m.castShadow = m.receiveShadow = true; scene.add(m); return m;
}
function tomb(x, y, h) {                                      // Sheikh Chilli: an octagon in sandstone and marble with a pale dome
  const niche = i => { const a = i * Math.PI / 4 + Math.PI / 8; return [box(3.4, 5, .3), '#8a5f48', Math.sin(a) * 8.35, 3, Math.cos(a) * 8.35, [1, 1, 1], [0, a, 0]]; };
  const kiosk = i => { const a = i * Math.PI / 4; return [lathe([[.8, 0], [.8, 1.4], [.95, 1.9], [.6, 2.6], [0, 3.1]], 8), '#efe6d6', Math.sin(a) * 8.2, 8, Math.cos(a) * 8.2]; };
  place(join([[rod(9, 8, 8), '#dcb08c', 0, 4], [rod(9.4, .5, 8), '#f3ebdc', 0, 8], [rod(5, 3, 16), '#efe6d6', 0, 9.5], [lathe([[5, 11], [5.7, 12.4], [5.5, 14.4], [4, 16.6], [1.6, 18.2], [.3, 19], [0, 20.6]], 32), '#fbf7ef'],
    ...[...Array(8).keys()].flatMap(i => [niche(i), kiosk(i)])]), x, y, h);
}
function rath(block) {                                        // Krishna driving Arjuna's chariot, in bronze on a stone plinth; faces -z in its own frame
  const B = '#7d5a34', D = '#644626', G = '#a57a3e', parts = [[box(9, 2.4, 22), '#b9805f', 0, 1.2], [box(9.8, .4, 22.8), '#d9a184', 0, 2.4]];
  const leg = (x, z, lean) => [rod(.16, 2, 6, .24), D, x, 3.6, z, [1, 1, 1], [lean, 0, 0]];
  for (const x of [-3, -1, 1, 3]) {
    const z = -5.2 - (Math.abs(x) < 2 ? .7 : 0);
    parts.push([ball(1, 12, 8), B, x, 5.1, z, [.62, .75, 1.6]], [rod(.42, 1.9, 8, .26), B, x, 6, z - 1.7, [1, 1, 1], [-.6, 0, 0]], [ball(.5), B, x, 6.8, z - 2.6, [.5, .55, 1.1], [.5, 0, 0]], [box(.12, 1.5, .7), D, x, 6.3, z - 1.3, [1, 1, 1], [-.6, 0, 0]],
      leg(x - .3, z - 1.1, .75), leg(x + .3, z - 1.2, .35), leg(x - .3, z + 1.1, -.3), leg(x + .3, z + 1.2, .2), [rod(.1, 1.6, 6, .2), D, x, 4.8, z + 1.8, [1, 1, 1], [-.5, 0, 0]]);
  }
  parts.push([rod(.12, 7), D, 0, 4.4, -2.6, [1, 1, 1], [Math.PI / 2, 0, 0]], [box(4, .4, 5.4), G, 0, 4.7, 4], [box(4, 1.5, .25), B, 0, 5.5, 1.5], [box(.25, 1.5, 5), B, -1.9, 5.5, 4], [box(.25, 1.5, 5), B, 1.9, 5.5, 4]);
  for (const x of [-2.4, 2.4]) {
    parts.push([new THREE.TorusGeometry(1.6, .18, 8, 24), D, x, 4.2, 4.4, [1, 1, 1], [0, Math.PI / 2, 0]]);
    for (let i = 0; i < 6; i++) parts.push([rod(.07, 3.1, 6), G, x, 4.2, 4.4, [1, 1, 1], [i * Math.PI / 6, 0, 0]]);
  }
  for (const [x, z] of [[-1.7, 2.4], [1.7, 2.4], [1.7, 6.2], [-1.7, 6.2]]) parts.push([rod(.1, 4), G, x, 7, z]);
  parts.push([lathe([[2.9, 0], [2.6, .7], [1.5, 1.7], [.4, 2.4], [0, 3.2]], 16), G, 0, 9, 4.3], [rod(.05, 2.4), D, 0, 13, 4.3], [box(.05, .8, 1.5), '#e8781c', 0, 13.7, 5.1]);
  const figure = (x, y, z, s) => parts.push([rod(.55 * s, 1.5 * s, 10, .4 * s), B, x, y, z], [ball(.32 * s), G, x, y + 1.15 * s, z], [rod(.26 * s, .5 * s, 8, .08), G, x, y + 1.55 * s, z], [rod(.12 * s, 1.3 * s, 6), B, x - .5 * s, y + .3 * s, z - .4 * s, [1, 1, 1], [1.1, 0, 0]], [rod(.12 * s, 1.3 * s, 6), B, x + .5 * s, y + .3 * s, z - .4 * s, [1, 1, 1], [1.1, 0, 0]]);
  figure(0, 6, 2.5, 1); figure(0, 6.3, 5, 1.15);
  place(join(parts), ...RATH, 0, -.15, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .35 }));
  const c = Math.cos(-.15), s = Math.sin(-.15);
  block([[-4.9, -11.4], [4.9, -11.4], [4.9, 11.4], [-4.9, 11.4]].map(([a, b]) => [RATH[0] + a * c - b * s, RATH[1] + a * s + b * c]));
}

// ---------- bicycle and rider, facing -z ----------
function makeRider() {
  const P = (x, y, z) => new THREE.Vector3(x, y, z), root = new THREE.Group(), body = new THREE.Group(), bars = new THREE.Group(), rider = new THREE.Group();
  root.add(body); body.add(bars, rider);
  const add = (to, geo) => { const m = new THREE.Mesh(geo, paint); m.castShadow = true; to.add(m); return m; };
  const wheelGeo = join([[new THREE.TorusGeometry(.33, .022, 8, 32), '#1b1b1c', 0, 0, 0, [1, 1, 1], [0, Math.PI / 2, 0]], [rod(.03, .1), '#999', 0, 0, 0, [1, 1, 1], [0, 0, Math.PI / 2]], ...[...Array(8).keys()].map(i => [rod(.003, .64, 4), '#c8c8c8', 0, 0, 0, [1, 1, 1], [i * Math.PI / 8, 0, 0]])]);
  const F = '#1d5c44', seat = P(0, .86, .28), hub = P(0, .3, .1), neck = P(0, .88, -.36), axle = P(0, .34, .52);
  add(body, join([tube(seat, hub, .02)(F), tube(P(0, .82, .27), neck, .02)(F), tube(hub, P(0, .76, -.4), .022)(F), tube(hub, axle, .014)(F), tube(P(0, .8, .26), axle, .012)(F), [box(.15, .06, .27), '#3a2418', 0, .92, .3], [box(.16, .02, .36), '#777', 0, .74, .56]]));
  const back = add(body, wheelGeo); back.position.copy(axle);
  bars.position.set(0, .88, -.38);
  add(bars, join([tube(P(0, .12, .03), P(0, -.2, -.05), .02)(F), tube(P(-.05, -.18, -.05), P(-.05, -.54, -.15), .012)('#bbb'), tube(P(.05, -.18, -.05), P(.05, -.54, -.15), .012)('#bbb'), tube(P(-.28, .16, .1), P(0, .13, 0), .012)('#ccc'), tube(P(.28, .16, .1), P(0, .13, 0), .012)('#ccc'),
    [rod(.018, .12), '#222', -.29, .16, .15, [1, 1, 1], [Math.PI / 2, 0, 0]], [rod(.018, .12), '#222', .29, .16, .15, [1, 1, 1], [Math.PI / 2, 0, 0]], [ball(.03), '#d8b24a', .12, .17, .03], [box(.34, .2, .24), '#8a6a42', 0, .02, -.22]]));
  const front = add(bars, wheelGeo); front.position.set(0, -.54, -.15);
  const crank = new THREE.Group(); crank.position.copy(hub); body.add(crank);
  add(crank, join([[rod(.09, .01, 20), '#888', .05, 0, 0, [1, 1, 1], [0, 0, Math.PI / 2]], [box(.02, .17, .025), '#999', .09, .085], [box(.02, .17, .025), '#999', -.09, -.085], [box(.09, .02, .07), '#222', .14, .17], [box(.09, .02, .07), '#222', -.14, -.17]]));
  add(rider, join([tube(P(0, .98, .26), P(0, 1.44, .02), .15)('#f08a24'), [ball(.17), '#f08a24', 0, 1.42, .03, [1.15, .7, .8]], [ball(.16), '#3b4658', 0, .98, .27, [1.1, .7, 1]], [rod(.05, .12), '#9a6a48', 0, 1.55, -.01], [ball(.11), '#9a6a48', 0, 1.67, -.03, [.9, 1.1, 1]], [ball(.118), '#1f1712', 0, 1.7, -.01, [.95, 1, 1]]]));
  const limb = (r, hex) => add(rider, join([[rod(r, 1, 8, r * 1.15), hex, 0, .5]]));     // one metre long, stretched between joints
  const legs = [-1, 1].map(s => ({ s, thigh: limb(.07, '#3b4658'), shin: limb(.05, '#3b4658'), foot: add(rider, join([[box(.08, .06, .22), '#2a2a2a', 0, 0, -.04]])) }));
  const arms = [-1, 1].map(s => ({ s, top: limb(.045, '#f08a24'), low: limb(.035, '#9a6a48') }));
  const Y = P(0, 1, 0), d = P(0, 0, 0);
  const stretch = (m, a, b) => { d.subVectors(b, a); m.position.copy(a); m.scale.set(1, d.length(), 1); m.quaternion.setFromUnitVectors(Y, d.normalize()); };
  const bend = (a, b, l1, l2, out) => {                       // where the knee or elbow goes, in the side plane
    const D = Math.min(a.distanceTo(b), l1 + l2 - .001), k = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), v = b.clone().sub(a).normalize();
    return a.clone().addScaledVector(v, k).add(P(0, v.z * -out * h, v.y * out * h));
  };
  return { root, rider, pose(b) {
    root.position.copy(V(b.x, b.height, b.y)); root.rotation.y = -b.heading; body.rotation.z = -b.lean;
    bars.rotation.y = -b.steer; back.rotation.x = front.rotation.x = -b.roll; crank.rotation.x = -b.crank;
    if (!rider.visible) return;
    for (const l of legs) {
      const a = b.crank + (l.s < 0 ? Math.PI : 0), hip = P(l.s * .09, .97, .26), ankle = P(l.s * .13, .3 + Math.cos(a) * .17 + .08, .1 - Math.sin(a) * .17 + .04), knee = bend(hip, ankle, .41, .41, 1);
      stretch(l.thigh, hip, knee); stretch(l.shin, knee, ankle); l.foot.position.copy(ankle).y -= .04;
    }
    for (const m of arms) {
      const hand = P(m.s * .29, .16, .15).applyAxisAngle(Y, -b.steer).add(bars.position), sh = P(m.s * .19, 1.43, .02), elbow = bend(sh, hand, .3, .3, -1);
      stretch(m.top, sh, elbow); stretch(m.low, elbow, hand);
    }
  } };
}

// ---------- sound ----------
let audio;
function tone(type, from, to, loud, time, delay = 0) {
  audio ??= new AudioContext();
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + delay;
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + time);
  g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(.0001, t + time);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + time);
}
const bell = () => { for (const d of [0, .16]) { tone('sine', 2100, 2090, .14, .8, d); tone('sine', 5300, 5290, .04, .4, d); } };

// ---------- run ----------
async function main() {
  const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const camera = new THREE.PerspectiveCamera(62, 1, .08, 3500);
  const fit = () => { renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
  addEventListener('resize', fit); fit();
  scene.background = sky; scene.environment = sky; scene.environmentIntensity = .55; scene.fog = new THREE.Fog('#d5dcd8', 160, FAR);
  const sun = new THREE.DirectionalLight('#fff0d6', 3.3), toSun = new THREE.Vector3(-.6, .75, .45).normalize();
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .06;
  Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 10, far: 400 }); scene.add(sun, sun.target);

  const res = await fetch('city.json'); if (!res.ok) throw Error(`city.json: HTTP ${res.status}`);
  const city = await res.json(); progress(.2);
  const { walls, roads, water } = await build(city), rider = makeRider(); scene.add(rider.root);

  const facing = (x, y, tx, ty) => Math.atan2(tx - x, ty - y);
  const VIEWS = [                                              // label, where you stand, what you face
    ['Krishna-Arjuna Rath', -31, 28, ...RATH], ['Sarveshwar temple', -27, 190, 36, 200], ['Sannihit Sarovar', 730, 700, 830, 600],
    ['Gurdwara', ...city.hall.map((v, i) => v + [-14, -42][i]), ...city.hall], ["Sheikh Chilli's tomb", 5, 1668, 68, 1713], ['Birla temple', -25, 475, -8, 508]];
  const visit = ([, x, y, tx, ty]) => newBike(x, y, facing(x, y, tx, ty));
  let b = visit(VIEWS[0]), third = true, snap = true, hop = false;
  for (const v of VIEWS) {
    const el = document.createElement('button'); el.textContent = v[0]; $('go').append(el);
    el.onclick = () => { flight = 1; b = visit(v); snap = true; $('view').focus(); };
  }
  // city map: click to land on the nearest street
  const chart = $('chart'), M = { x: 400, y: 450, w: 5600, h: 4700 }; let drawn = null;
  const spot = (x, y) => [(x - M.x) / M.w * chart.width + chart.width / 2, chart.height / 2 - (y - M.y) / M.w * chart.width];
  function drawMap() {
    const g = chart.getContext('2d'), path = (p, close) => { g.beginPath(); for (const a of p) g.lineTo(...spot(...a)); if (close) g.closePath(); };
    if (!drawn) {
      chart.width = 2000; chart.height = 2000 * M.h / M.w; g.lineJoin = 'round';
      g.fillStyle = '#efe6d2'; g.fillRect(0, 0, chart.width, chart.height);
      g.fillStyle = '#b9cf94'; for (const p of city.green) { path(pairs(p), 1); g.fill(); }
      g.fillStyle = '#d9b195'; for (const p of city.buildings) { path(pairs(p, 2), 1); g.fill(); }
      g.strokeStyle = '#fff'; for (const p of city.roads) { path(pairs(p, 1)); g.lineWidth = Math.max(2, p[0] / 18); g.stroke(); }
      g.strokeStyle = '#6b5a50'; g.lineWidth = 3; g.setLineDash([12, 7]); for (const p of city.rails) { path(pairs(p)); g.stroke(); } g.setLineDash([]);
      g.fillStyle = '#4d93b5'; for (const p of city.water) { path(pairs(p), 1); g.fill(); }
      g.font = '700 34px Mukta, sans-serif'; g.textAlign = 'center'; g.lineWidth = 7;
      for (const [name, , , x, y] of VIEWS) { const [a, c] = spot(x, y); g.fillStyle = '#b3261e'; g.beginPath(); g.arc(a, c, 9, 0, 7); g.fill(); g.strokeStyle = '#efe6d2'; g.strokeText(name, a, c - 18); g.fillStyle = '#3a1d12'; g.fillText(name, a, c - 18); }
      drawn = g.getImageData(0, 0, chart.width, chart.height);
    }
    g.putImageData(drawn, 0, 0);
    const [x, y] = spot(b.x, b.y); g.save(); g.translate(x, y); g.rotate(b.heading); g.fillStyle = '#f07818'; g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, -30); g.lineTo(19, 22); g.lineTo(0, 11); g.lineTo(-19, 22); g.closePath(); g.stroke(); g.fill(); g.restore();
  }
  const toggleMap = () => { if ($('map').open) $('map').close(); else { drawMap(); $('map').showModal(); } };
  $('mapkey').onclick = toggleMap; $('shut').onclick = toggleMap; $('map').onclose = () => $('view').focus();
  chart.onclick = e => {
    const r = chart.getBoundingClientRect();
    b = newBike(((e.clientX - r.left) / r.width - .5) * M.w + M.x, (.5 - (e.clientY - r.top) / r.height) * M.h + M.y, 0);
    reset(); $('map').close();
  };
  const reset = () => { for (const r of [40, 200, 3000]) { const n = roads.nearest(b.x, b.y, r); if (n) { const [ax, ay, bx, by] = n.line; b = newBike(n.x, n.y, facing(ax, ay, bx, by)); snap = true; return; } } };

  const held = new Set(); let touch = null, flight = calm ? 1 : 0;   // flight runs 0 to 1 as the camera comes down over the city
  const taps = { KeyM: toggleMap, KeyV: () => { third = !third; snap = true; }, KeyR: reset, KeyB: bell, KeyH: () => document.body.classList.toggle('bare'), Space: () => { hop = true; } };
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('button,a') && ['Space', 'Enter'].includes(e.code)) return;
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if ($('map').open && e.code !== 'KeyM') return;
    flight = 1; if (!e.repeat) taps[e.code]?.(); held.add(e.code);
  });
  addEventListener('keyup', e => held.delete(e.code)); addEventListener('blur', () => { held.clear(); touch = null; });
  const view = $('view');
  view.addEventListener('pointerdown', e => { flight = 1; if (e.pointerType !== 'mouse') touch = { id: e.pointerId, x: e.clientX, steer: 0, brake: e.clientY > innerHeight * .82 }; });
  view.addEventListener('pointermove', e => { if (touch?.id === e.pointerId) touch.steer = Math.max(-1, Math.min(1, (e.clientX - touch.x) / 90)); });
  for (const t of ['pointerup', 'pointercancel']) view.addEventListener(t, e => { if (touch?.id === e.pointerId) touch = null; });
  const on = (...k) => +k.some(c => held.has(c));

  const eye = new THREE.Vector3(), look = new THREE.Vector3(); let last = performance.now(), tick = 0;
  const high = V(-250, 620, -1150), centre = V(-10, 0, 250);
  function frame(now) {
    const dt = Math.min(.1, Math.max(0, (now - last) / 1000)); last = now;
    const road = roads.nearest(b.x, b.y, 8);
    const knock = step(b, { pedal: Math.max(on('KeyW', 'ArrowUp'), +(!!touch && !touch.brake)), brake: Math.max(on('KeyS', 'ArrowDown'), +!!touch?.brake), steer: touch ? touch.steer : on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'), sprint: !!on('ShiftLeft', 'ShiftRight'), hop }, walls, !!road && road.d < road.line[4] / 2 + .3, dt);
    hop = false;
    if (knock > 1.5 && audio?.state !== 'suspended') tone('triangle', 130, 48, Math.min(.4, knock * .06), .2);
    rider.rider.visible = third; rider.pose(b);
    const s = Math.sin(b.heading), c = Math.cos(b.heading), up = b.height;
    const wantEye = third ? V(b.x - s * 4.4, 2.1 + up * .6, b.y - c * 4.4) : V(b.x - s * .6 + c * Math.sin(b.lean) * 1.5, 1.55 + up, b.y - c * .6 - s * Math.sin(b.lean) * 1.5);
    const wantLook = third ? V(b.x + s * 5, 1.5 + up * .6, b.y + c * 5) : V(b.x + s * 10, .7 + up, b.y + c * 10);
    const k = snap || !third ? 1 : 1 - Math.exp(-dt * 7); snap = false;
    eye.lerp(wantEye, k); look.lerp(wantLook, k);
    camera.position.copy(eye);
    if (flight < 1) {
      flight = Math.min(1, flight + Math.min(dt, .04) / 6.5);
      const f = flight * flight * (3 - 2 * flight);
      camera.position.lerpVectors(high, eye, f); camera.position.y = eye.y + (high.y - eye.y) * (1 - f) ** 1.6; look.lerpVectors(centre, wantLook, f);
    }
    scene.fog.near = 160 + (1 - flight) * 1200; scene.fog.far = FAR + (1 - flight) * 3200;
    camera.lookAt(look); if (!calm) camera.rotateZ(-b.lean * (third ? .15 : .5));
    const cell = 75 / 1024, tx = Math.round(b.x / cell) * cell, ty = Math.round(b.y / cell) * cell;
    sun.target.position.copy(V(tx + s * 30, 0, ty + c * 30)); sun.position.copy(sun.target.position).addScaledVector(toSun, 200);
    ripple.offset.set(now * .00002, now * .000013);
    if (tick++ % 15 === 0) {
      for (const [m, x, y, r] of far) m.visible = Math.hypot(x - camera.position.x, y + camera.position.z) < r * (flight < .97 ? 4 : 1);
      $('kmh').textContent = Math.round(b.speed * 3.6);
      let near = null; for (const [name, x, y] of [...city.places, ['Krishna-Arjuna Rath', ...RATH]]) { const d = Math.hypot(x - b.x, y - b.y); if (d < 220 && (!near || d < near.d)) near = { name, d }; }
      const text = near ? `${near.name}, ${Math.round(near.d / 10) * 10} m` : 'Kurukshetra'; if ($('sign').textContent !== text) $('sign').textContent = text;
    }
    renderer.render(scene, camera);
  }
  frame(last); progress(1); $('cover').classList.add('gone'); $('view').focus();
  renderer.setAnimationLoop(frame);
  window.ride = { VIEWS, get bike() { return b; }, set: (x, y, h) => { b = newBike(x, y, h); snap = true; }, frame, renderer, held, walls };
}
main().catch(e => { console.error(e); $('status').textContent = 'The city did not load. Check your connection and reload; a browser with WebGL is needed.'; });
