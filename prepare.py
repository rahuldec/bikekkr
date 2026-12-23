"""osm.json (Overpass, see overpass-query.txt) -> site/city.json. Metres east/north of Brahma Sarovar, stored x10 as ints."""
import json, math, random, pathlib
random.seed(7)
here = pathlib.Path(__file__).parent
els = json.loads((here / 'osm.json').read_text())['elements']
LA, LO = 29.9612, 76.8274
KX, KY = 111320 * math.cos(math.radians(LA)), 110860
X0, Y0, W, H = -2300, -1900, 5600, 4700
WIDTH = dict(primary=10, secondary=8, tertiary=7, unclassified=5.5, residential=4.5, service=4, pedestrian=4, track=3, footway=2, steps=2)
FREE, ROAD, VERGE, WATER, GREEN, BUILT = range(6)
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
        places.append([name.replace('sarovar', 'Sarovar'), round((lon - LO) * KX), round((lat - LA) * KY), e['type'] == 'node' and t.get('amenity') == 'place_of_worship'])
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

out = dict(roads=[[round(w * 10), *q(p)] for w, p, _ in roads], rails=[q(p) for p in rails], hall=hall, water=[q(p) for p in water], green=[q(p) for p in green],
           buildings=buildings, real=real, trees=q(trees), lamps=lamps, places=[p[:3] for p in places])
f = here / 'site/city.json'
f.write_text(json.dumps(out, separators=(',', ':'), ensure_ascii=False))
wet = sum(at(x, y) == WATER for w, p, c in roads for x, y, *_ in along(p, 2))
print(dict(roads=len(roads), real=real, shrines=shrines, invented=len(buildings) - real, trees=len(trees), lamps=len(lamps), kb=f.stat().st_size // 1024, wet_road_samples=wet))
assert real > 5000 and len(water) >= 5 and wet < 30, 'map data looks wrong'
