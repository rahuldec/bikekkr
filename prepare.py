"""osm.json (Overpass, see overpass-query.txt) -> site/city.json. Metres east/north of Brahma Sarovar, stored x10 as ints."""
import json, math, random, pathlib
random.seed(7)
here = pathlib.Path(__file__).parent
els = json.loads((here / 'osm.json').read_text())['elements']
LA, LO = 29.9612, 76.8274
KX, KY = 111320 * math.cos(math.radians(LA)), 110860
X0, Y0, W, H = -2300, -1900, 5600, 4700
WIDTH = dict(primary=10, secondary=8, tertiary=7, unclassified=5.5, residential=4.5, service=4, pedestrian=4, track=3, footway=2, steps=2)
FREE, ROAD, VERGE, WATER, GREEN, BUILT, THING = range(7)
grid = bytearray(W * H)
proj = lambda g: [((p['lon'] - LO) * KX, (p['lat'] - LA) * KY) for p in g if p]

def cell(x, y):
    i, j = int(x - X0), int(y - Y0)
    return j * W + i if 0 <= i < W and 0 <= j < H else -1
def at(x, y):
    c = cell(x, y)
    return grid[c] if c >= 0 else BUILT
def put(x, y, v, over=True):
    c = cell(x, y)
    if c >= 0 and (over or grid[c] == FREE): grid[c] = v
def inside(x, y, poly):
    r = False
    for (ax, ay), (bx, by) in zip(poly, poly[1:] + poly[:1]):
        if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax: r = not r
    return r
def cells_in(poly):
    xs, ys = [p[0] for p in poly], [p[1] for p in poly]
    for j in range(max(Y0, math.floor(min(ys))), min(Y0 + H, math.ceil(max(ys)))):
        y = j + .5
        cuts = sorted((bx - ax) * (y - ay) / (by - ay) + ax for (ax, ay), (bx, by) in zip(poly, poly[1:] + poly[:1]) if (ay > y) != (by > y))
        for a, b in zip(cuts[::2], cuts[1::2]):
            for i in range(max(X0, round(a)), min(X0 + W, round(b))): yield i + .5, y
def along(pts, step, start=0):
    left = start
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        n = math.hypot(bx - ax, by - ay)
        if not n: continue
        while left <= n:
            yield ax + (bx - ax) * left / n, ay + (by - ay) * left / n, (bx - ax) / n, (by - ay) / n
            left += step
        left -= n
def shut(p): return p[:-1] if len(p) > 1 and p[0] == p[-1] else p
q = lambda pts: [round(v * 10) for p in pts for v in p]

roads, rails, water, green, buildings, places = [], [], [], [], [], []
raw = []
for e in els:
    t = e.get('tags', {})
    name = t.get('name:en') or t.get('name')
    b = e.get('bounds')
    if name and (t.get('tourism') or t.get('historic') or t.get('amenity') == 'place_of_worship' or t.get('water')) and not name.endswith(('House', 'Asaram Kurukshetra')):
        lat, lon = ((b['minlat'] + b['maxlat']) / 2, (b['minlon'] + b['maxlon']) / 2) if b else (e['lat'], e['lon'])
        places.append([name.replace('sarovar', 'Sarovar').replace('Draupdi Ka Kuan (well)', 'Draupadi Koop & Khatu Shyam Mandir'), round((lon - LO) * KX), round((lat - LA) * KY), e['type'] == 'node' and t.get('amenity') == 'place_of_worship'])
    if e['type'] == 'relation': parts = [proj(m['geometry']) for m in e['members'] if m['role'] == 'outer' and 'geometry' in m]
    elif 'geometry' in e: parts = [proj(e['geometry'])]
    else: continue
    for p in parts:
        if 'highway' in t: roads.append((WIDTH.get(t['highway'], 4), p, t['highway']))
        elif 'railway' in t: rails.append(p)
        elif t.get('natural') == 'water': water.append(shut(p))
        elif 'leisure' in t or 'landuse' in t: green.append(shut(p))
        elif t.get('historic') == 'archaeological_site': green.append(shut(p))
        elif 'building' in t and len(shut(p)) > 2: raw.append((shut(p), t))

for p in green:
    for c in cells_in(p): put(*c, GREEN)
for w, p, _ in roads:                         # verge first, so carriageways win where roads meet
    for r, v in ((w / 2 + 1.3, VERGE),):
        for x, y, dx, dy in along(p, .7):
            k = -r
            while k <= r: put(x - dy * k, y + dx * k, v); k += .7
for w, p, _ in roads:
    for x, y, dx, dy in along(p, .7):
        k = -w / 2
        while k <= w / 2: put(x - dy * k, y + dx * k, ROAD); k += .7
for p in rails:
    for x, y, dx, dy in along(p, 1):
        for k in range(-5, 6): put(x - dy * k, y + dx * k, VERGE, False)
for p in water:
    for c in cells_in(p): put(*c, WATER)

HOUSE, TEMPLE, GURDWARA, TOMB, BIG = range(5)
def add(poly, kind, floors): buildings.append([kind, floors, *q(poly)])
mapped = set()
for p, t in raw:
    name = t.get('name', '')
    area = abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1]))) / 2
    if 'Gurdwara' in name:                    # the mapped outline is the whole complex, pond included: pave it, put the hall on the dry side
        green.append(p)
        dry = [c for c in cells_in(p) if at(*c) != WATER]
        fits = lambda x, y: all(inside(x + a, y + b, p) and at(x + a, y + b) not in (WATER, ROAD) for a in range(-13, 14, 3) for b in range(-13, 14, 3))
        x, y = next(c for c in dry if fits(*c))
        p, kind, floors = [(x - 11, y - 11), (x + 11, y - 11), (x + 11, y + 11), (x - 11, y + 11)], GURDWARA, 3
    elif t.get('historic'): kind, floors = TOMB, 2
    elif t.get('amenity') == 'place_of_worship': kind, floors = TEMPLE, 2
    else:
        kind = BIG if area > 450 else HOUSE
        floors = int(t.get('building:levels') or random.choice((2, 3, 3, 4) if kind == BIG else (1, 2, 2, 2, 3)))
    add(p, kind, floors)
    for x, y in cells_in(p): put(x, y, BUILT)
    for x, y in p: mapped.add((int(x // 45), int(y // 45)))

def rect(x, y, dx, dy, w, d):                 # (x,y) is the middle of the front edge, (dx,dy) runs along the street
    nx, ny = -dy, dx
    return [(x - dx * w / 2, y - dy * w / 2), (x + dx * w / 2, y + dy * w / 2), (x + dx * w / 2 + nx * d, y + dy * w / 2 + ny * d), (x - dx * w / 2 + nx * d, y - dy * w / 2 + ny * d)]
def clear(poly):
    (ax, ay), (bx, by), _, (cx, cy) = poly
    w, d = math.hypot(bx - ax, by - ay), math.hypot(cx - ax, cy - ay)
    n, m = math.ceil(w / .9), math.ceil(d / .9)
    return all(at(ax + (bx - ax) * i / n + (cx - ax) * j / m, ay + (by - ay) * i / n + (cy - ay) * j / m) == FREE for i in range(n + 1) for j in range(m + 1))
shrines = 0
for name, x, y, node in places:
    if not node: continue
    kind = GURDWARA if 'uru' in name and 'w' in name.lower()[:9] else TEMPLE
    for r in range(0, 40, 2):
        spot = next((p for a in range(12) for p in [rect(x + r * math.cos(a * math.pi / 6), y + r * math.sin(a * math.pi / 6) - 4, 1, 0, 8, 8)] if clear(p)), None)
        if spot:
            add(spot, kind, 1); shrines += 1
            for c in cells_in(spot): put(*c, BUILT)
            break
SARVAR = [(-490, 343), (-570, -159), (490, -326), (570, 176)]   # no invented houses inside Brahma Sarovar
real = len(buildings)
hall = [round(sum(v[i::2]) / len(v[i::2]) / 10) for v in [next(b for b in buildings if b[0] == GURDWARA)[2:]] for i in (0, 1)]
for w, p, cls in roads:
    if cls not in ('residential', 'tertiary', 'secondary', 'unclassified'): continue
    for side in (1, -1):
        for x, y, dx, dy in along(p, 9.2, 5):
            if random.random() < .2 or any((int(x // 45) + a, int(y // 45) + b) in mapped for a in (-1, 0, 1) for b in (-1, 0, 1)): continue
            dx, dy = dx * side, dy * side
            s = w / 2 + random.uniform(1.9, 2.8)
            poly = rect(x - dy * s, y + dx * s, dx, dy, random.uniform(6.5, 8.9), random.uniform(8, 13))
            if clear(poly) and not any(inside(*c, SARVAR) for c in poly):
                add(poly, HOUSE, random.choice((1, 1, 2, 2, 2, 3)))
                for c in cells_in(poly): put(*c, BUILT)

# ---------- street life: [x, y, turn] with x10 metres and whole degrees ----------
SIZE = dict(scooter=(1.9, .8), rickshaw=(2.9, 1.2), cart=(2.2, 1.3), cow=(2.6, .9), man=(.6, .6), woman=(.6, .6))   # length, width
life = {k: [] for k in SIZE}
near = {}                                     # road pieces by 10 m square, to keep parked things off the carriageway
for w, p, _ in roads:
    for (ax, ay), (bx, by) in zip(p, p[1:]):
        for i in range(int(min(ax, bx) // 10) - 1, int(max(ax, bx) // 10) + 2):
            for j in range(int(min(ay, by) // 10) - 1, int(max(ay, by) // 10) + 2): near.setdefault((i, j), []).append((ax, ay, bx - ax, by - ay, max(1.2, w / 2 - .4)))
def in_lane(x, y):
    for ax, ay, dx, dy, r in near.get((int(x // 10), int(y // 10)), ()):
        t = max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy or 1)))
        if math.hypot(x - ax - dx * t, y - ay - dy * t) < r: return True
    return False
turn = lambda dx, dy: round(-math.degrees(math.atan2(dx, dy)))
def stand(kind, x, y, dx, dy, ok=(FREE, VERGE)):
    L, B = SIZE[kind]
    if at(x, y) not in (FREE, VERGE): return False
    cells = [(x + dx * a * L / 4 - dy * b * B / 2, y + dy * a * L / 4 + dx * b * B / 2) for a in range(-2, 3) for b in (-1, 0, 1)]
    if any(at(*c) not in ok or in_lane(*c) for c in cells): return False
    for c in cells: put(*c, THING)
    life[kind].append([round(x * 10), round(y * 10), turn(dx, dy)])
    return True
signs, major = [], bytearray(W * H)
for w, p, _ in roads:
    if w < 5.5: continue
    for x, y, dx, dy in along(p, .8):
        k = -w / 2
        while k <= w / 2:
            c = cell(x - dy * k, y + dx * k); k += .8
            if c >= 0: major[c] = 1
for b in buildings:                           # shop boards on walls that face a street
    if b[0] not in (HOUSE, BIG): continue
    v = b[2:]; p = [(v[i] / 10, v[i + 1] / 10) for i in range(0, len(v), 2)]
    if sum(a[0] * c[1] - c[0] * a[1] for a, c in zip(p, p[1:] + p[:1])) < 0: p.reverse()
    for (ax, ay), (bx, by) in zip(p, p[1:] + p[:1]):
        l = math.hypot(bx - ax, by - ay)
        if l < 3.6: continue
        nx, ny, mx, my = (by - ay) / l, (ax - bx) / l, (ax + bx) / 2, (ay + by) / 2
        front = next((t for t in range(2, 9) if at(mx + nx * t, my + ny * t) == ROAD), 0)
        if not front or any(at(mx + nx * t, my + ny * t) == BUILT for t in (1, 1.6)): continue
        if random.random() < (.75 if major[cell(mx + nx * front, my + ny * front)] else .07):
            signs.append([round(mx * 10), round(my * 10), turn(nx, ny), round(min(l - .5, 7) * 10), random.randrange(16), random.randrange(5)])
            if random.random() < .4:
                e, o = random.uniform(-1.4, 1.4), random.choice((1, 1, -1))
                stand(random.choice(('man', 'man', 'woman')), mx + nx * 1.5 - ny * e, my + ny * 1.5 + nx * e, nx * o, ny * o)
            for e in (-2.2, 0, 2.2):          # customers' scooters along the shopfront
                if random.random() < .4: stand('scooter', mx + nx * 1.4 - ny * e, my + ny * 1.4 + nx * e, -ny, nx, (FREE, VERGE, ROAD))
            if random.random() < .07: stand('cart', mx + nx * (front - .3), my + ny * (front - .3), -ny, nx, (FREE, VERGE, ROAD))
poles = []
for w, p, cls in roads:
    if cls in ('track', 'footway', 'steps', 'pedestrian'): continue
    length = sum(math.dist(a, b) for a, b in zip(p, p[1:]))
    side = random.choice((1, -1))
    run = []
    if length > 40:
        for x, y, dx, dy in along(p, 31, 5):
            s = side * (w / 2 + 1)
            x, y = x - dy * s, y + dx * s
            if at(x, y) in (FREE, VERGE) and not in_lane(x, y) and not inside(x, y, SARVAR):
                put(x, y, THING); run += [round(x * 10), round(y * 10)]
        if len(run) > 2: poles.append(run)
    for x, y, dx, dy in along(p, 9, random.uniform(2, 9)):
        busy = 3 if abs(x) < 680 and abs(y) < 420 else 1
        side, r = random.choice((1, -1)), random.random()
        spot = lambda s: (x - dy * side * (w / 2 + s), y + dx * side * (w / 2 + s))
        any_ground = (FREE, VERGE, ROAD)
        if r < .2: stand('scooter', *spot(.6), dx * side, dy * side, any_ground)
        elif r < .23 and w >= 5.5 or r < .205: stand('rickshaw', *spot(.55), dx * -side, dy * -side, any_ground)
        elif w >= 5.5 and r < .23 + .04 * busy:
            if stand('cart', *spot(.6), dx, dy, any_ground): stand('man', *spot(1.75), dy * side, -dx * side)
        elif .5 < r < .516: a = random.uniform(0, 6.28); stand('cow', *spot(random.uniform(.8, 1.7)), math.cos(a), math.sin(a), any_ground)
        elif .6 < r < .604 + .02 * (busy - 1): stand(random.choice(('man', 'woman')), *spot(.9), dx * side, dy * side)
for (ax, ay), (bx, by) in zip(SARVAR, SARVAR[1:] + SARVAR[:1]):   # visitors on the ghats
    l = math.hypot(bx - ax, by - ay); dx, dy = (bx - ax) / l, (by - ay) / l
    for x, y, *_ in along([(ax, ay), (bx, by)], 13, 6):
        s = random.uniform(3, 9) * (1 if inside(x - dy * 4, y + dx * 4, SARVAR) else -1)
        a = random.uniform(0, 6.28); stand(random.choice(('man', 'woman')), x - dy * s, y + dx * s, math.cos(a), math.sin(a))

trees, lamps = [], []
for x, y, r in ((-5, 58, 34), (68, 1713, 48), (-20, 40, 24), (*hall, 34), (hall[0] - 14, hall[1] - 36, 14), (20, 1680, 30), (-29, 186, 14)):   # keep the landmarks in view
    for i in range(-r, r + 1):
        for j in range(-r, r + 1):
            if i * i + j * j < r * r and at(x + i, y + j) in (FREE, GREEN): put(x + i, y + j, VERGE)
for p in green:
    xs, ys = [a[0] for a in p], [a[1] for a in p]
    for _ in range(int((max(xs) - min(xs)) * (max(ys) - min(ys)) / 190)):
        x, y = random.uniform(min(xs), max(xs)), random.uniform(min(ys), max(ys))
        if inside(x, y, p) and at(x, y) == GREEN: trees.append((x, y))
for w, p, cls in roads:
    if w < 5: continue
    for side in (1, -1):
        for x, y, dx, dy in along(p, 21, random.uniform(3, 15)):
            s = side * (w / 2 + 2.6)
            if at(x - dy * s, y + dx * s) in (FREE, GREEN) and random.random() < .7: trees.append((x - dy * s, y + dx * s))
    if w >= 7:
        for x, y, dx, dy in along(p, 38, 8):
            s = w / 2 + .9
            if at(x - dy * s, y + dx * s) == VERGE: lamps.append([round((x - dy * s) * 10), round((y + dx * s) * 10), round(math.degrees(math.atan2(-dx, dy)))])
for _ in range(9000):                         # scattered field and yard trees
    x, y = random.uniform(X0, X0 + W), random.uniform(Y0, Y0 + H)
    if at(x, y) == FREE: trees.append((x, y))

# left out of the game on purpose: Sannihit Sarovar and the gurdwaras. Dropped last, so everything placed at random above stays where it was
gone = [p for p in water if inside(820, 577, p) or inside(656, 879, p)]
assert len(gone) == 2 and buildings[real - 1:], 'the two ponds to leave out were not found'
places = [p for p in places if 'Sannihit' not in p[0] and not p[0].startswith(('Gurdwara', 'Gurudawara'))]
real -= sum(b[0] == GURDWARA for b in buildings[:real])
buildings = [b for b in buildings if b[0] != GURDWARA]

# the game is Brahma Sarovar alone: the ring road round it is the edge, and only what lines that road stays, as its backdrop.
# Measured along the tank (u, eastwards) and across it (v, northwards). Cut last too, so that what stays is where it always was
TILT = math.atan2(-167, 1060)
turned = lambda x, y: (x * math.cos(TILT) + y * math.sin(TILT), y * math.cos(TILT) - x * math.sin(TILT))
RING, EDGE = ((-592, 622), (-308, 356)), ((-645, 655), (-350, 398))
near = lambda x, y, more=0: all(lo - more <= a <= hi + more for a, (lo, hi) in zip(turned(x, y), EDGE))
def cut(p, box):                              # the parts of a line that lie inside
    runs = []
    for (ax, ay), (bx, by) in zip(p, p[1:]):
        t, u = 0, 1
        for a, b, (lo, hi) in zip(turned(ax, ay), turned(bx, by), box):
            d = b - a
            if d: s, e = sorted(((lo - a) / d, (hi - a) / d)); t, u = max(t, s), min(u, e)
            elif not lo <= a <= hi: u = -1
        if t >= u: continue
        a, b = [(ax + (bx - ax) * k, ay + (by - ay) * k) if 0 < k < 1 else (ax, ay) if k == 0 else (bx, by) for k in (t, u)]
        if runs and runs[-1][-1] == a: runs[-1].append(b)
        else: runs.append([a, b])
    return runs
met = {}
for _, p, _ in roads:
    for v in p: met[v] = met.get(v, 0) + 1
def trim(r):                                  # a street that led away ends at its last junction, so nothing has to turn round in the ring road
    for end in (0, -1):
        if r and r[end] not in met:
            while r and met.get(r[end], 0) < 2: r.pop(end)
    return r
tenth = lambda l: [v for v in l if near(v[0] / 10, v[1] / 10)]
roads = [(w, r, c) for w, p, c in roads for r in map(trim, cut(p, RING)) if len(r) > 1]
rails = [r for p in rails for r in cut(p, EDGE)]
water, green = ([p for p in l if any(near(*v) for v in p)] for l in (water, green))
kept = [near(b[2] / 10, b[3] / 10) for b in buildings]
real, buildings = sum(kept[:real]), [b for b, k in zip(buildings, kept) if k]
life = {k: tenth(v) for k, v in life.items()}
signs, lamps, trees = tenth(signs), tenth(lamps), [t for t in trees if near(*t, 110)]
poles = [q(r) for p in poles for r in cut([(p[i] / 10, p[i + 1] / 10) for i in range(0, len(p), 2)], EDGE)]
places = [p for p in places if near(p[1], p[2])]

out = dict(roads=[[round(w * 10), *q(p)] for w, p, _ in roads], rails=[q(p) for p in rails], water=[q(p) for p in water if p not in gone], green=[q(p) for p in green],
           buildings=buildings, real=real, life=life, signs=signs, poles=poles, trees=q(trees), lamps=lamps, places=[p[:3] for p in places])
f = here / 'site/city.json'
f.write_text(json.dumps(out, separators=(',', ':'), ensure_ascii=False))
wet = sum(at(x, y) == WATER for w, p, c in roads for x, y, *_ in along(p, 2))
print(dict(roads=len(roads), real=real, shrines=shrines, invented=len(buildings) - real, trees=len(trees), lamps=len(lamps), signs=len(signs), poles=sum(len(r) // 2 for r in poles), **{k: len(v) for k, v in life.items()}, kb=f.stat().st_size // 1024, wet_road_samples=wet))
assert all(at(x / 10, y / 10) not in (BUILT, WATER, ROAD) for v in life.values() for x, y, _ in v), 'something stands in a wall, the water or the middle of a road'
assert 5 < real < 5000 and len(out['water']) == 2 and wet < 30, 'map data looks wrong'
