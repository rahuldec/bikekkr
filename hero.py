# Makes the player out of the plain 'boy': a printed T-shirt with real short sleeves, bare arms, blue jeans and trainers.
# usage: python3 hero.py front.png back.png    (square pictures for the shirt; run once on a people.json without 'hero')
import gzip, json, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
np.seterr(all='ignore'); D = 'site/people/'; info = json.load(open(D + 'people.json')); raw = gzip.open(D + 'people.bin.gz').read(); assert 'hero' not in info['people']
boy = info['people']['boy']; J = np.array(boy['joints']); l = boy['lods'][0]; n = l['n']; get = lambda t, k, w: np.frombuffer(raw, t, n * w, l[k]).reshape(n, w).astype(float)
P = get('<u2', 'pos', 4)[:, :3] / 65535 * 2.4 - [1, .2, 1]; N = get('i1', 'nor', 4)[:, :3] / 127; UV = get('<u2', 'uv', 2) / 65535 * 1024; B = get('u1', 'si', 4).astype(int); W = get('u1', 'sw', 4) / 255; T = np.frombuffer(raw, '<u2', l['t'] * 3, l['ix']).reshape(-1, 3).astype(int)
inside = lambda x0, y0, x1, y1: (UV[:, 0] > x0) & (UV[:, 0] < x1) & (UV[:, 1] > y0) & (UV[:, 1] < y1)
front, back = inside(772, 134, 858, 366) | inside(453, 417, 533, 649) & (P[:, 0] > -.05), inside(529, 390, 653, 619); collar, feet = inside(425, 176, 468, 337) | inside(605, 196, 622, 365), inside(0, 779, 189, 857); sleeve = {-1: inside(404, 346, 468, 641) | inside(651, 450, 856, 561), 1: inside(648, 554, 860, 647) | inside(659, 374, 849, 480)}
sleeve = {s: m & (P[:, 0] * s > .1) for s, m in sleeve.items()}      # some pieces lie close together in the picture; their places on the body tell them apart
print('parts', front.sum(), back.sum(), collar.sum(), feet.sum(), [s.sum() for s in sleeve.values()])
# the picture: the old one on the left, the new things on the right. px, py below are places in the right half
uv = UV / [2048, 1024]; right = lambda px, py: np.stack(np.broadcast_arrays((np.asarray(px) + 1024) / 2048, np.asarray(py) / 1024), -1)
flat = lambda p, side: right(256 + side * p[:, 0] * 985 + (0 if side > 0 else 512), (1.57 - p[:, 1]) * 985)
uv[front] = flat(P[front], 1); uv[back] = flat(P[back], -1); keep = ~(collar[T].any(1) | feet[T].any(1)); bare = {}
for s, m in sleeve.items():                                    # cut off above the elbow
    a, e, w = [J[i] for i in ((6, 7, 8) if s > 0 else (14, 15, 16))]; ax = (e - a) / np.linalg.norm(e - a); L = np.linalg.norm(e - a); t = (P - a) @ ax / L; HEM = .66; past = m & (t > HEM); keep &= ~past[T].all(1)
    mid = a + ax * L * HEM; off = P[past] - a - np.outer((P[past] - a) @ ax, ax); r = np.linalg.norm(off, axis=1, keepdims=True); P[past] = mid + off / r * .062; B[past] = 6 if s > 0 else 14; W[past] = [1, 0, 0, 0]
    uv[m] = right(1800 - 1024 + 100 + P[m][:, 2] * 300, 730 + np.clip((P[m] - a) @ ax / L, 0, HEM) / HEM * 260); bare[s] = (a, e, w)
T = T[keep]; out = [P, N, uv, B, W]; tris = [T]
def loft(rings, uvs, bones, weights, close=False):             # rings: stations x around x 3
    k, m = rings.shape[:2]; at = sum(len(x) for x in parts_p); idx = np.arange(k * m).reshape(k, m); q = np.stack([idx[:-1, :-1], idx[1:, :-1], idx[1:, 1:], idx[:-1, 1:]], -1).reshape(-1, 4); t = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); p = rings.reshape(-1, 3); nn = np.zeros_like(p); f = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    for i in range(3): np.add.at(nn, t[:, i], f)
    nn = nn.reshape(k, m, 3); nn[:, 0] = nn[:, -1] = nn[:, 0] + nn[:, -1]; nn = nn.reshape(-1, 3)
    c = p.reshape(k, m, 3).mean(1, keepdims=True); 
    if ((p.reshape(k, m, 3) - c).reshape(-1, 3) * nn).sum() < 0: t = t[:, ::-1]; nn = -nn
    parts_p.append(p); parts_n.append(nn / (np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9)); parts_u.append(uvs.reshape(-1, 2)); parts_b.append(np.asarray(bones).reshape(-1, 4)); parts_w.append(np.asarray(weights).reshape(-1, 4)); tris.append(t + at)
parts_p, parts_n, parts_u, parts_b, parts_w = [[x] for x in out]
ease = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1)); A = 25; th = np.linspace(0, 2 * np.pi, A)
for s, (a, e, w) in bare.items():                              # the bare arm, from inside the sleeve to the wrist
    K = 34; u = np.linspace(.35, 2.06, K); c = []
    for x in u: k = ease((x - .8) / .4) if .8 < x < 1.2 else float(x > 1); p1, p2 = a + (e - a) * x, e + (w - e) * (x - 1); c.append(p1 * (1 - k) + p2 * k)
    c = np.array(c); d = np.gradient(c, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); side = np.cross((e - a), (w - e)); side /= np.linalg.norm(side); wide = np.interp(u, [.35, .6, .85, 1, 1.22, 1.5, 1.8, 2.06], [.034, .041, .043, .041, .045, .039, .03, .027]); deep = np.interp(u, [.35, .6, .85, 1, 1.22, 1.5, 1.8, 2.06], [.034, .043, .045, .043, .041, .034, .025, .021])
    v2 = np.cross(d, side); v2 /= np.linalg.norm(v2, axis=1, keepdims=True); rings = c[:, None] + np.cos(th)[None, :, None] * side * wide[:, None, None] + np.sin(th)[None, :, None] * v2[:, None] * deep[:, None, None]
    up, lo, hd = (6, 7, 8) if s > 0 else (14, 15, 16); f = ease((u - .85) / .3); h = ease((u - 1.96) / .2) * .5; bn = np.tile([up, lo, hd, 0], (K, A, 1)); wt = np.stack([1 - f, f * (1 - h), f * h, 0 * f], -1)[:, None].repeat(A, 1)
    loft(rings, right(512 + 20 + (np.arange(A) / (A - 1))[None].repeat(K, 0) * 216, 720 + ((u - .35) / 1.71)[:, None].repeat(A, 1) * 280), bn, wt)
# the ribbed neck: a thin band along the edge of the shirt's opening
edge = front | back; pts = P[edge]; ang = np.arctan2(pts[:, 0], pts[:, 2] - .02); rad = np.hypot(pts[:, 0], pts[:, 2] - .02); grid = np.linspace(-np.pi, np.pi, 41)[:-1]; ring = []
for g in grid: dd = np.abs((ang - g + np.pi) % (2 * np.pi) - np.pi); k = np.where((dd < .22) & (pts[:, 1] > 1.415))[0]; k = k[np.argsort(rad[k])[:2]]; ring.append(pts[k].mean(0))
ring = np.array(ring); 
for _ in range(4): ring = (np.roll(ring, 1, 0) + 2 * ring + np.roll(ring, -1, 0)) / 4
ring = np.concatenate([ring, ring[:1]]); cc = ring.mean(0); o = ring - cc; o[:, 1] = 0; o /= np.linalg.norm(o, axis=1, keepdims=True); M = 9; t2 = np.linspace(0, 2 * np.pi, M); band = ring[:, None] + np.cos(t2)[None, :, None] * o[:, None] * .0045 + np.sin(t2)[None, :, None] * np.array([0, 1, 0]) * .009 + [0, .002, 0]
near = np.array([np.argmin(np.linalg.norm(pts - r, axis=1)) for r in ring]); loft(band, right(np.full((41, M), 870.) + np.arange(M), 1000. + np.zeros((41, M))), B[edge][near][:, None].repeat(M, 1), W[edge][near][:, None].repeat(M, 1))
# skin between the neck and the opening, where the old collar hid a gap
for lo, hi, cloth in ((-.1, .4, True), (.4, 1, False)):      # below the band it is shirt, above it skin
  K = 6; u = np.linspace(lo, hi, K); y = 1.4 + u * .15; body = np.where(P[:, 1] > 1.38)[0]; c = np.stack([0 * u, y, .03 + u * .013], -1); rings = c[:, None] + np.cos(th)[None, :, None] * np.array([1, 0, 0]) * (.082 - u * .03)[:, None, None] + np.sin(th)[None, :, None] * np.array([0, 0, 1]) * np.interp(u, [0, .5, 1], [.052, .049, .05])[:, None, None]
  near = np.array([body[np.argmin(np.linalg.norm(P[body] - [0, h, .04], axis=1))] for h in y]); loft(rings, right((790 if cloth else 532) + (np.arange(A) / (A - 1))[None].repeat(K, 0) * 200, 712 + (u[:, None].repeat(A, 1) + .1) * 60), B[near][:, None].repeat(A, 1), W[near][:, None].repeat(A, 1))
# trainers: length runs from the heel to the toe; every station is a flat-soled, round-topped slice
for s in (1, -1):
    K, M = 34, 33; v = np.linspace(0, 1, K); z = -.082 + v * .308; key = lambda *a: np.interp(v, np.linspace(0, 1, len(a)), a); tip = np.sqrt(np.clip(1 - np.clip((v - .86) / .14, 0, 1) ** 2, 0, 1)) * np.sqrt(np.clip(1 - np.clip((.1 - v) / .1, 0, 1) ** 2, 0, 1)); half = key(.036, .04, .041, .041, .045, .05, .052, .05, .044) * tip; top = key(.1, .108, .112, .108, .094, .078, .066, .058, .05) * np.maximum(tip, .5)
    bend = -s * .012 * np.sin(v * np.pi) + s * .006; cx = .206 * s + (-.018 * s) * v; ph = np.linspace(-np.pi / 2, 1.5 * np.pi, M); ce, se = np.cos(ph), np.sin(ph); rx = np.sign(ce) * np.abs(ce) ** .55; ry = np.where(se < 0, -1, 1) * np.abs(se) ** np.where(se < 0, .3, .85); base = .026
    y = np.where(ry < 0, base + ry * base, base + ry * (top[:, None] - base)); flare = 1 + .07 * np.clip(1 - y / .03, 0, 1) - .3 * np.clip((y - .045) / .06, 0, 1); x = (cx + bend)[:, None] + rx * half[:, None] * flare; rings = np.stack([x, y - .004 + .012 * np.clip((v[:, None] - .82) / .18, 0, 1), z[:, None].repeat(M, 1)], -1)
    ank, toe = (11, 12) if s > 0 else (19, 20); f = ease((z - .1) / .08); bn = np.tile([ank, toe, 0, 0], (K, M, 1)); wt = np.stack([1 - f, f, 0 * f, 0 * f], -1)[:, None].repeat(M, 1); loft(rings, right(6 + v[:, None] * 500, 706 + ((ph + np.pi / 2) / (2 * np.pi) if s > 0 else 1 - (ph + np.pi / 2) / (2 * np.pi))[None] * 312 * np.ones((K, 1))), bn, wt)
P, N, uv, B, W = [np.concatenate(x) for x in (parts_p, parts_n, parts_u, parts_b, parts_w)]; T = np.concatenate(tris); used = np.unique(T); new = np.full(len(P), -1); new[used] = np.arange(len(used)); T = new[T]; P, N, uv, B, W = [x[used] for x in (P, N, uv, B, W)]; n = len(P); print('hero', n, 'points', len(T), 'triangles')
w8 = np.round(W * 255); w8[np.arange(n), W.argmax(1)] += 255 - w8.sum(1); blob = bytearray(raw)
def put(a, t):
    blob.extend(b'\0' * (-len(blob) % 4)); at = len(blob); blob.extend(a.astype(t).tobytes()); return at
q = lambda a, m: np.concatenate([a, np.zeros((n, 1))], 1) * m
hero = {'n': n, 't': len(T), 'pos': put(np.round(q((P + [1, .2, 1]) / 2.4, 65535)), '<u2'), 'nor': put(np.round(q(N, 127)), 'i1'), 'uv': put(np.round(np.clip(uv, 0, 1) * 65535), '<u2'), 'si': put(B, 'u1'), 'sw': put(w8, 'u1'), 'ix': put(T, '<u2')}
info['people']['hero'] = {**boy, 'lods': [hero, *boy['lods'][1:]]}

# ---------- the picture ----------
old = Image.open(D + 'boy.webp').convert('RGBA'); a = np.asarray(old).astype(float); rng = np.random.default_rng(4); jeans = a[:400, 405:868]; cut = a[:400, 405:868, 3:] < 230; g = jeans[..., :3].mean(-1, keepdims=True); weave = 1 + (rng.random(g.shape) - .5) * .16 + (np.add.outer(np.arange(400), np.arange(463)) % 4 < 2)[..., None] * .06
fade = (g - 35) / 45; blue = (np.array([44, 66, 104]) + fade * np.array([62, 72, 74])) * weave; jeans[..., :3] = np.where(cut, np.clip(blue, 0, 255), [52, 78, 120]); a[:660, 400:868, 3] = 204; a[..., 3] = np.minimum(a[..., 3], 204)
pic = Image.new('RGBA', (2048, 1024), (28, 30, 35, 204)); pic.paste(Image.fromarray(a.astype('uint8')), (0, 0)); INK = (28, 30, 35)
knit = np.clip(np.array(INK) + (rng.random((1024, 1024, 1)) - .5) * 9 + (np.arange(1024) % 3 == 0)[None, :, None] * 2.5, 0, 255); new = Image.fromarray(knit.astype('uint8')); d = ImageDraw.Draw(new)
for k, (f, size, x, y) in enumerate([(sys.argv[1], 262, 256, 268), (sys.argv[2], 300, 768, 292)]):
    im = Image.open(f).convert('RGB').resize((size, size), Image.LANCZOS); mask = Image.fromarray((np.clip(np.abs(np.asarray(im).astype(float) - INK).max(-1) / 60, 0, 1) * 255).astype('uint8')); new.paste(im, (x - size // 2, y - size // 2), mask)
for x in (0, 512): d.line([(x, 640), (x + 511, 640)], fill=(52, 55, 62), width=2)
d.rectangle([768, 700, 1023, 1023], fill=INK); d.line([(768, 976), (1023, 976)], fill=(58, 61, 68), width=2); d.rectangle([860, 992, 1023, 1023], fill=(20, 21, 25))
skin = np.asarray(old)[775:850, 200:270, :3].reshape(-1, 3); tone = np.median(skin[skin.sum(1) > 330], 0); arm = np.clip(tone + (rng.random((324, 256, 1)) - .5) * 10 + np.linspace(6, -4, 324)[:, None, None], 0, 255); new.paste(Image.fromarray(arm.astype('uint8')).filter(ImageFilter.GaussianBlur(.7)), (512, 700)); h = ImageDraw.Draw(new)
for _ in range(260): x, y = rng.integers(520, 760), rng.integers(850, 995); c = tuple(int(v * .88) for v in tone); h.line([(x, y), (x + rng.integers(-3, 4), y + rng.integers(3, 8))], fill=c)
# trainers, 512 x 324, drawn unrolled: down the middle is the top of the foot, the edges are the sole
W2, Y0 = (244, 243, 238), 700; d.rectangle([0, Y0, 511, 1023], fill=W2); mid = 862; line = lambda p, c, w: [d.line([(x, mid + k * y) for x, y in p], fill=c, width=w, joint='curve') for k in (-1, 1)]
band = lambda y0, y1, c: [d.rectangle(sorted_box(y0, y1, k), fill=c) for k in (-1, 1)]; sorted_box = lambda y0, y1, k: [0, min(mid + k * y0, mid + k * y1), 511, max(mid + k * y0, mid + k * y1)]
band(84, 162, (232, 230, 222)); band(84, 88, (196, 192, 182)); band(100, 104, (240, 110, 30)); band(118, 162, (60, 60, 64))
line([(120, 80), (190, 40)], (240, 104, 26), 13); line([(150, 80), (220, 40)], (28, 30, 35), 13); line([(180, 80), (250, 40)], (240, 104, 26), 13); d.rectangle([0, mid - 60, 58, mid + 60], fill=(28, 30, 35)); d.rectangle([14, mid - 14, 44, mid + 14], fill=(240, 104, 26)); line([(410, 84), (380, 40), (395, 0)], (205, 202, 194), 3); line([(300, 84), (290, 36)], (205, 202, 194), 3)
d.rounded_rectangle([110, mid - 20, 345, mid + 20], 12, fill=(222, 220, 214)); d.ellipse([70, mid - 30, 180, mid + 30], fill=(34, 36, 42))
for i in range(7): x = 190 + i * 22; d.line([(x, mid - 24), (x + 12, mid + 24)], fill=(250, 250, 248), width=8); d.line([(x + 5, mid - 24), (x + 17, mid + 24)], fill=(170, 168, 160), width=1)
new.putalpha(204); pic.paste(new, (1024, 0)); pic.save(D + 'hero.webp', quality=88, method=6, exact=True)
open(D + 'people.bin.gz', 'wb').write(gzip.compress(bytes(blob), 9)); json.dump(info, open(D + 'people.json', 'w'), separators=(',', ':'))
