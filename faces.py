# Better heads for everybody: a rounder shape, clean skin without the painted-on eyes and beards, and faces.webp, one sharp picture shared by all of them
# (red: pores, green: brows, lashes and beard hair, blue: moustache hair) that folk.js lays over the skin. Run once, after hero.py.   usage: python3 faces.py
import gzip, json
import numpy as np
from PIL import Image, ImageDraw
D = 'site/people/'; info = json.load(open(D + 'people.json')); assert 'faces' not in info; raw = gzip.open(D + 'people.bin.gz').read(); blob = bytearray(raw)
X0, Y0, WX, WY = 130, 180, 270, 400; MID = 380.8; UP = 4          # the part of every skin picture that holds the face, lying on its side: x runs from the brow to the chin, y from ear to ear
def put(a, t): blob.extend(b'\0' * (-len(blob) % 4)); at = len(blob); blob.extend(a.astype(t).tobytes()); return at
def groups(P, T):                                              # which points hang together, by place
    k = np.unique(P.round(4), axis=0, return_inverse=True)[1].ravel(); up = list(range(k.max() + 1))
    def top(a):
        while up[a] != a: up[a] = up[up[a]]; a = up[a]
        return a
    for a, b, c in k[T]: up[top(a)] = top(b); up[top(b)] = top(c)
    return np.array([top(x) for x in k])
def finer(P, N, UV, B, W, T, mask):                            # each triangle becomes four, bulging the way the normals say
    t = T[mask]; e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1); e, at = np.unique(e, axis=0, return_inverse=True); at = at.ravel() + len(P); a, b = e.T; d = P[b] - P[a]
    p = (P[a] + P[b]) / 2 - ((d * N[a]).sum(1, keepdims=True) * N[a] - (d * N[b]).sum(1, keepdims=True) * N[b]) / 8; n = N[a] + N[b]; n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; bones = np.zeros((len(e), 21))
    for i in (a, b):
        for k in range(4): np.add.at(bones, (np.arange(len(e)), B[i, k].astype(int)), W[i, k] / 2)
    bb = np.argsort(-bones, 1)[:, :4]; ww = np.take_along_axis(bones, bb, 1); ww /= ww.sum(1, keepdims=True); m = len(t); x, y, z = at[:m], at[m:2 * m], at[2 * m:]
    new = np.concatenate([np.stack(q, 1) for q in ((t[:, 0], x, z), (x, t[:, 1], y), (z, y, t[:, 2]), (x, y, z))])
    return *[np.concatenate(q) for q in ((P, p), (N, n), (UV, (UV[a] + UV[b]) / 2), (B, bb), (W, ww))], np.concatenate([T[~mask], new])
def soft(a, r):                                                # a blur, r dots wide
    m = int(3 * r) + 2; b = np.pad(a.astype(float), m, mode='edge'); f = [np.exp(-2 * (np.pi * r * q) ** 2) for q in (np.fft.fftfreq(b.shape[0])[:, None], np.fft.rfftfreq(b.shape[1])[None])]
    return np.fft.irfft2(np.fft.rfft2(b) * f[0] * f[1], b.shape)[m:-m, m:-m]
face = None
for who, p in info['people'].items():
    l = p['lods'][0]; n = l['n']; get = lambda t, k, w: np.frombuffer(raw, t, n * w, l[k]).reshape(n, w).astype(float); wide = 2 if who == 'hero' else 1
    P = get('<u2', 'pos', 4)[:, :3] / 65535 * 2.4 - [1, .2, 1]; N = get('i1', 'nor', 4)[:, :3] / 127; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9; UV = get('<u2', 'uv', 2) / 65535; B = get('u1', 'si', 4); W = get('u1', 'sw', 4) / 255; T = np.frombuffer(raw, '<u2', l['t'] * 3, l['ix']).reshape(-1, 3).astype(int); eye = p['joints'][4][1]
    px = UV * [1024 * wide, 1024]; g = groups(P, T); brow = (px[:, 0] > 795) & (px[:, 0] < 1024) & (px[:, 1] > 965) & (np.abs(P[:, 1] - eye) < .09) & (P[:, 2] > .06); T = T[~brow[T].all(1)]      # the old brows, cut out of a black strip
    near = (px[:, 0] > X0) & (px[:, 0] < X0 + WX) & (px[:, 1] > Y0) & (px[:, 1] < Y0 + WY) & (P[:, 1] > eye - .2); head = g == np.bincount(g[near]).argmax(); was = len(T)
    for _ in range(2 if who == 'hero' else 1): P, N, UV, B, W, T = finer(P, N, UV, B, W, T, head[T].all(1)); head = np.concatenate([head, np.ones(len(P) - len(head), bool)])
    if who == 'boy': px = UV * 1024; e = (px[:, 0] > 728) & (px[:, 0] < 798) & (px[:, 1] > 955) & (P[:, 0] > 0); A = np.c_[2 * P[e], np.ones(e.sum())]; s = np.linalg.lstsq(A, (P[e] ** 2).sum(1), rcond=None)[0]; face = P, px, T[head[T].all(1)], s[:3], np.sqrt(s[3] + (s[:3] ** 2).sum())
    used = np.unique(T); to = np.full(len(P), -1); to[used] = np.arange(len(used)); T = to[T]; P, N, UV, B, W = [a[used] for a in (P, N, UV, B, W)]; n = len(P); assert n < 65536
    w = np.round(W * 255); w[np.arange(n), W.argmax(1)] += 255 - w.sum(1); four = lambda a, m: np.concatenate([a, np.zeros((n, 1))], 1) * m
    p['lods'][0] = {'n': n, 't': len(T), 'pos': put(np.round(four((P + [1, .2, 1]) / 2.4, 65535)), '<u2'), 'nor': put(np.round(four(N, 127)), 'i1'), 'uv': put(np.round(np.clip(UV, 0, 1) * 65535), '<u2'), 'si': put(B, 'u1'), 'sw': put(w, 'u1'), 'ix': put(T, '<u2')}; print(who, was, '->', len(T), 'triangles')

# ---------- the shared picture, painted upright: columns run along y, from y = 580 down to 180, rows along x ----------
P, px, T, ball, R = face; H, V = WY * UP, WX * UP; place = np.zeros((V, H, 3)); print('eyeball', ball.round(4), R.round(4))
at = np.stack([(Y0 + WY - px[:, 1]) * UP, (px[:, 0] - X0) * UP], 1)
for t in T:                                                    # where on the head every dot of the picture lies
    a, b, c = at[t]; lo, hi = np.floor(np.minimum(np.minimum(a, b), c)).astype(int), np.ceil(np.maximum(np.maximum(a, b), c)).astype(int); lo = np.maximum(lo, 0); hi = np.minimum(hi, [H - 1, V - 1])
    if (hi < lo).any(): continue
    x, y = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1)); d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
    if abs(d) < 1e-9: continue
    v = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / d; w = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / d; u = 1 - v - w; ok = (u > -.02) & (v > -.02) & (w > -.02); place[y[ok], x[ok]] = u[ok][:, None] * P[t[0]] + v[ok][:, None] * P[t[1]] + w[ok][:, None] * P[t[2]]
rng = np.random.default_rng(7); step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
col, row = np.meshgrid(np.arange(H), np.arange(V)); u = np.abs(Y0 + WY - col / UP - MID); x = X0 + row / UP                                 # u: to the side of the middle; x: down the face
def hairs(count, chance, way, long, thick, dark):             # strokes, more of them where chance is high; way gives a direction in the picture
    k = 2; im = Image.new('L', (H * k, V * k)); d = ImageDraw.Draw(im); q = rng.random((count, 2)) * [V - 1, H - 1]; r = q.astype(int); ok = rng.random(count) < chance[r[:, 0], r[:, 1]]
    for (cy, cx), (i, j) in zip(q[ok], r[ok]):
        dx, dy = way(1 if j > H / 2 else -1, u[i, j], x[i, j]); a = rng.normal(0, .22); dx, dy = dx * np.cos(a) - dy * np.sin(a), dx * np.sin(a) + dy * np.cos(a); s = long * rng.uniform(.6, 1.2) * k; b = rng.normal(0, .12); w = thick * k
        d.line([(cx * k, cy * k), (cx * k + dx * s * .5, cy * k + dy * s * .5), (cx * k + (dx - dy * b) * s, cy * k + (dy + dx * b) * s)], fill=int(dark * rng.uniform(.65, 1)), width=max(1, round(w)))
    return np.asarray(im.resize((H, V), Image.LANCZOS)).astype(float) / 255
side = lambda m, y: (lambda l: (m * y / l, 1 / l))(np.hypot(y, 1))
bx = np.abs(place[..., 0]); by = place[..., 1]; EY = ball[1]      # brows, by their true place on the head
arch = EY + np.interp(bx, [.008, .02, .038, .05, .06], [.0172, .0192, .0205, .0178, .0135]); thick = np.interp(bx, [.008, .014, .035, .05, .06], [.0022, .0036, .0032, .0019, .0008]); ends = step(.0065, .0125, bx) * step(.0615, .053, bx)
brow = step(1.25, .35, np.abs(by - arch) / thick) * ends * (place[..., 2] > .08)
green = np.maximum(soft(brow, 3) * .72, hairs(110000, brow * .8, lambda m, a, b: (m * .9, -.42 + .012 * max(0, a - 38)), 15, 1.3, 235))
gap = np.linalg.norm(place * np.where(place[..., :1] < 0, [-1, 1, 1], 1) - ball, axis=-1) - R; over = by > EY - .001; lid = np.exp(-(np.clip(gap, 0, 1) / np.where(over, .0013, .0007)) ** 2) * (gap < .02) * (np.abs(by - EY) < .02) * (place[..., 2] > .08) * np.where(over, .95, .45); crease = np.exp(-((gap - .0042) / .0009) ** 2) * over * (np.abs(bx - ball[0]) < .015) * (by < EY + .016) * .22
green = np.maximum(green, np.maximum(lid, crease))
jaw = np.interp(u, [0, 22, 45, 70, 95, 112, 120], [318, 314, 306, 288, 260, 216, 188]); lips = ((u / 27) ** 2 + ((x - 301) / 15) ** 2) ** .5; under = np.interp(u, [0, 40, 80, 120], [372, 354, 326, 290])
beard = step(-7, 9, x - jaw + 3) * step(20, -8, x - under) * step(1.0, 1.25, lips) * step(137, 126, u); beard = np.maximum(beard, step(1.05, 1.3, lips) * step(34, 25, u) * step(292, 306, x) * step(352, 340, x)); beard *= .75 + .25 * soft(rng.random((V, H)), 14) * 2
green = np.maximum(green, np.maximum(soft(beard, 4) * .42, hairs(190000, beard * .6, lambda m, a, b: side(m, .25 if a < 60 else -.1), 13, 1.1, 225)))
top = 273 + .0075 * u ** 2; low = 289.5 - 1.5 * np.exp(-(u / 3) ** 2) + .012 * u ** 2; tash = step(-1.5, 3, x - top) * step(1.6, -1.6, x - low) * step(35, 27, u) * (1 - .55 * np.exp(-(u / 1.6) ** 2))
blue = np.maximum(soft(tash, 2.5) * .8, hairs(90000, tash * .8, lambda m, a, b: (m * (.35 + a * .035), .8), 20, 1.4, 245))
fine = lambda r: (lambda a: (a - a.mean()) / a.std())(soft(rng.random((V, H)), r)); pores = np.clip(.5 + .055 * fine(1) + .05 * fine(2.4) + .035 * fine(9) + .05 * fine(40), 0, 1); pores -= .05 * step(.8, 0, np.abs(u - 22) / 20) * np.exp(-((x - 262) / 26) ** 2) * np.clip(fine(1.4), -1, 2)      # coarser beside the nose
pic = np.stack([pores, np.clip(green, 0, 1), np.clip(blue, 0, 1)], -1); Image.fromarray((pic * 255).astype('uint8')).rotate(90, expand=True).resize((800, 1184), Image.LANCZOS).save(D + 'faces.webp', quality=86, method=6)

# ---------- each person's own skin ----------
yy, xx = np.mgrid[0:1024, 0:1024]; u = np.abs(yy - MID); x = xx; inside = (xx > X0 - 6) & (xx < X0 + WX) & (yy > Y0 - 20) & (yy < Y0 + WY + 20)
for who in info['people']:
    im = Image.open(D + who + '.webp').convert('RGBA'); a = np.asarray(im).astype(float).copy(); s = a[:, :1024, :3]; lady = who in ('girl', 'mother', 'granny'); light = s.mean(-1)
    eyes = ((u - 37) / 27) ** 2 + ((x - 221) / 17) ** 2 < 1; mouth = (u / 33) ** 2 + ((x - 301) / 20) ** 2 < 1; hairy = inside & (x > 226) & (x < 385) & (u < 112) & ~((x < 262) & (u < 48)); nose = (u < 22) & (x > 255) & (x < 276); bad = eyes | mouth | nose | ((u < 6) & (x < 212) & (x > 186) & lady) | (hairy if not lady else False)
    spots = np.zeros((1024, 1024), bool) if lady else (light < soft(light, 6) - 9) & inside & (u < 125) & (x > 200); bad |= spots; ok = (inside & (x > 160) & (u < 150) & ~bad & (light > 70)).astype(float)
    fill = np.zeros_like(s); left = np.ones((1024, 1024)); 
    for r in (5, 14, 40, 90):                                  # from the good skin around it, the nearest first
        k = soft(ok, r); f = np.stack([soft(s[..., c] * ok, r) for c in range(3)], -1) / np.maximum(k, 1e-4)[..., None]; w = np.clip(k * 6, 0, 1) * left; fill += f * w[..., None]; left -= w
    fill += left[..., None] * np.median(s[ok > 0], 0); m = soft(bad.astype(float), 3)[..., None]; m = np.maximum(m, bad[..., None]); clean = s * (1 - m) + fill * m; tone = np.median(clean[inside & (u < 70) & (x > 215) & (x < 330)], 0)
    on = (inside & (x < 392)).astype(float); slow = np.stack([soft(clean[..., c] * on, 26) for c in range(3)], -1) / np.maximum(soft(on, 26), .02)[..., None]; body = np.median(s[660:760, 420:680], (0, 1)) if not lady else np.median(s[700:780, 440:640], (0, 1)); even = clean * (1 + ((tone * .5 + body * .5) / np.maximum(slow, 20) - 1) * .6); skin = even
    def tint(mask, by): global skin; skin = skin * (1 + np.asarray(mask)[..., None] * (np.array(by) - 1))
    spot = lambda cu, cx, ru, rx: np.exp(-((u - cu) / ru) ** 2 - ((x - cx) / rx) ** 2)
    tint(spot(50, 262, 24, 22), (1.02, .96, .95)); tint(spot(0, 262, 9, 14), (1.02, .95, .94)); tint(spot(37, 224, 24, 12), (.9, .84, .82)); tint(spot(0, 316, 14, 5), (.93, .89, .88)); tint(np.exp(-((u - np.interp(x, [262, 296], [15, 31])) / 2.6) ** 2) * ((x > 262) & (x < 298)), (.98, .96, .95) if lady else (.94, .9, .88)); tint(spot(0, 200, 60, 16), (1.03, 1.02, 1.0))
    if who in ('elder', 'granny'):
        for k in (182, 190, 199): tint(np.exp(-((x - k - 2 * np.cos(u / 17)) / 1.1) ** 2) * (u < 46), (.88, .85, .84))
        tint(np.exp(-((x - 222 - (u - 66) * .35) / 1.2) ** 2) * ((u > 62) & (u < 76)), (.86, .82, .8)); tint(spot(37, 236, 18, 3), (.88, .84, .82))
    t = np.clip(u / 23.5, 0, 1); hi = 300 - (10.5 * (1 - t ** 1.5) - 2 * np.exp(-(u / 3) ** 2) + .4); lo = 301 + 13 * (1 - t ** 2) ** .75; lip = step(-1.4, 1.4, x - hi) * step(1.4, -1.4, x - lo) * step(24.5, 21.5, u); lip = soft(lip, .8); tint(lip, (.86, .6, .62) if lady else (.84, .69, .68)); tint(lip * np.exp(-((x - 300.4) / 2) ** 2), (.6, .5, .5)); tint(lip * np.exp(-((x - 307) / 3) ** 2) * (u < 13), (1.1, 1.1, 1.1))
    tint(np.exp(-(((u - 9) / 3.6) ** 4 + ((x - 267.5) / 2.4) ** 4)), (.34, .24, .22))
    if lady: d = np.hypot(yy - MID, x - 199); skin = np.where((d < 5)[..., None], [150, 16, 22], skin)
    keep = soft((inside & (x > 165) & (u < 172)).astype(float), 5)[..., None]; a[:, :1024, :3] = np.clip(s * (1 - keep) + skin * keep, 0, 255); Image.fromarray(a.astype('uint8')).save(D + who + '.webp', quality=90, method=6, exact=True); info['people'][who]['tone'] = [int(v) for v in np.clip(skin[inside & (u < 60) & (x > 226) & (x < 250)].mean(0), 0, 255)]
for who, p in info['people'].items():                          # and no old brows further away either
    for l in p['lods'][1:]:
        px = np.frombuffer(raw, '<u2', l['n'] * 2, l['uv']).reshape(-1, 2) / 65535 * 1024; y = np.frombuffer(raw, '<u2', l['n'] * 4, l['pos']).reshape(-1, 4)[:, 1] / 65535 * 2.4 - .2; T = np.frombuffer(raw, '<u2', l['t'] * 3, l['ix']).reshape(-1, 3); b = (px[:, 0] > 795) & (px[:, 1] > 965) & (np.abs(y - p['joints'][4][1]) < .09); T = T[~b[T].all(1)]; l['t'] = len(T); l['ix'] = put(T, '<u2')
old, blob = bytes(blob), bytearray()                          # only what is still used goes back into the file
for p in info['people'].values():
    p['anim'] = put(np.frombuffer(old, '<u2', p['frames'] * 252, p['anim']), '<u2')
    for l in p['lods']:
        for k, t, w in (('pos', '<u2', 4), ('nor', 'i1', 4), ('uv', '<u2', 2), ('si', 'u1', 4), ('sw', 'u1', 4)): l[k] = put(np.frombuffer(old, t, l['n'] * w, l[k]), t)
        l['ix'] = put(np.frombuffer(old, '<u2', l['t'] * 3, l['ix']), '<u2')
info['faces'] = [X0, Y0, WX, WY]; open(D + 'people.bin.gz', 'wb').write(gzip.compress(bytes(blob), 9)); json.dump(info, open(D + 'people.json', 'w'), separators=(',', ':'))
