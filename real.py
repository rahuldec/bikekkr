# Repairs that make everybody look less like a doll: hands hang loosely, mouths rest level, necks go on below the collar, nostrils are round, and the
# skin knows where hair grows (kept in the picture's alpha: .8 is bare skin, less is hair), so that folk.js can blend the hairline. Run once, after faces.py.   usage: python3 real.py
import gzip, json
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
D = 'site/people/'; info = json.load(open(D + 'people.json')); assert 'real' not in info; raw = gzip.open(D + 'people.bin.gz').read(); blob = bytearray(); MID = 380.8
np.seterr(all='ignore'); step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); unit = lambda a: a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-9)
def put(a, t): blob.extend(b'\0' * (-len(blob) % 4)); at = len(blob); blob.extend(a.astype(t).tobytes()); return at
def warp(f, P, N):                                             # moves points and turns their normals with them
    e = 1e-4; Q = f(P); J = np.stack([(f(P + e * np.eye(3)[k]) - Q) / e for k in range(3)], 2); return Q, unit(np.einsum('nji,nj->ni', np.linalg.inv(J + 1e-6 * np.eye(3)), N))
def relaxed(o, A, Tn, Np, L):                                  # a hand from the wrist o along A, thumb towards Tn, palm towards Np
    def f(P):
        d = P - o; s, t, n = d @ A / L, d @ Tn / L, d @ Np / L; k = step(.16, .29, t) * step(.1, .25, s) * step(.9, .8, s); a, b = np.radians(24) * k, np.radians(30) * k      # the thumb comes in
        s0, t0 = s - .12, t - .12; s1 = s0 * np.cos(a) + t0 * np.sin(a); t1 = t0 * np.cos(a) - s0 * np.sin(a); n1 = n * np.cos(b) + t1 * np.sin(b) * (k > 0); t2 = t1 * np.cos(b) - n * np.sin(b); s, t, n = s1 + .12, t2 + .12, n1
        t = t * (1 - .22 * step(.5, 1, s) * (1 - k)); S = .5; turn = np.radians(52); R = (1 - S) / turn; th = np.clip((s - S) / (1 - S), 0, 1.1) * turn; bent = s > S; s, n = np.where(bent, S + (R - n) * np.sin(th), s), np.where(bent, R - (R - n) * np.cos(th), n)
        return o + L * (s[:, None] * A + t[:, None] * Tn + n[:, None] * Np)
    return f
for who, p in info['people'].items():
    wide = 2 if who == 'hero' else 1; J = np.array(p['joints']); frame = None; p['anim'] = put(np.frombuffer(raw, '<u2', p['frames'] * 252, p['anim']), '<u2')
    for level, l in enumerate(p['lods']):
        n = l['n']; get = lambda t, k, w: np.frombuffer(raw, t, n * w, l[k]).reshape(n, w).astype(float); P = get('<u2', 'pos', 4)[:, :3] / 65535 * 2.4 - [1, .2, 1]; N = unit(get('i1', 'nor', 4)[:, :3]); UV = get('<u2', 'uv', 2); B, W = get('u1', 'si', 4), get('u1', 'sw', 4); T = np.frombuffer(raw, '<u2', l['t'] * 3, l['ix']).reshape(-1, 3).astype(int)
        px = UV / 65535 * [1024 * wide, 1024]; x, u = px[:, 0], np.abs(px[:, 1] - MID); main = B[np.arange(n), W.argmax(1)]; skin = (px[:, 0] < 401) & (px[:, 1] < 765) | (px[:, 0] < 719) & (px[:, 1] > 655) & (px[:, 1] < 857) & (px[:, 0] > 180)
        # hands
        if level == 0:
            H = P[main == 8]; V = np.linalg.eigh(np.cov((H - H.mean(0)).T))[1]; A = V[:, 2] * np.sign(V[:, 2] @ (H.mean(0) - J[8])); Np = V[:, 0] * (-1 if V[1, 0] > 0 else 1); Tn = V[:, 1]; t = (H - J[8]) @ Tn; Tn = Tn * (1 if t.max() > -t.min() else -1); frame = relaxed(J[8], A, Tn, Np, ((H - J[8]) @ A).max())
        curl = np.zeros(n); p['palm'] = [round(float(v), 4) for v in Np]
        for b, s in ((8, 1), (16, -1)):
            m = (main == b) & skin; F = [s, 1, 1]; q, k = warp(frame, P[m] * F, N[m] * F); curl[m] = np.clip((q - P[m] * F) @ Np, 0, .06); P[m], N[m] = q * F, k * F
        # the corners of the mouth a little up
        e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]])
        if level == 0:                                         # cracks, where fine skin meets coarse skin: corners on a rim move onto the rim beside them
            def rims(): key = np.unique(P.round(5), axis=0, return_inverse=True)[1].ravel(); t = T[skin[T].all(1)]; e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); _, i, c = np.unique(np.sort(key[e], 1), axis=0, return_index=True, return_counts=True); return e[i[c == 1]]
            rim = rims(); a, b = P[rim[:, 0]], P[rim[:, 1]]; d = b - a; moved = 0
            for v in np.unique(rim):
                k = np.clip(((P[v] - a) * d).sum(1) / (d * d).sum(1), 0, 1); q = a + k[:, None] * d; far = np.linalg.norm(q - P[v], axis=1); far[(k * (1 - k) < .02)] = 9; m = far.argmin()
                if 0 < far[m] < .0016: P[v] = q[m]; moved += 1
            # eyeballs a little smaller, so that they no longer come through the lids
            for sgn in (-1, 1):
                m = (px[:, 0] > 728) & (px[:, 0] < 797) & (px[:, 1] > 955) & (P[:, 0] * sgn > 0) & (np.abs(P[:, 1] - J[4][1] - .04) < .08) & (P[:, 2] > .05); c = (P[m].min(0) + P[m].max(0)) / 2; front = P[m][:, 2].max(); P[m] = c + (P[m] - c) * .93; P[m, 2] += front - P[m][:, 2].max() - .0006; p['eye'] = round(float(c[1]), 4)
            print(who, 'cracks closed', moved)
        key = np.unique(P.round(4), axis=0, return_inverse=True)[1].ravel(); fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); f = skin[T].all(1); tot = np.zeros((key.max() + 1, 3))
        for c in range(3): np.add.at(tot, key[T[f, c]], fn[f])
        true = unit(tot)[key]; true *= np.sign((true[skin] * N[skin]).sum()); odd = skin & ((true * N).sum(1) < .55) & (np.abs(P[:, 1] - J[4][1]) < .14); N[odd] = true[odd]; print('  odd normals', odd.sum(), 'at the mouth', (odd & (u < 34) & (np.abs(x - 301) < 14)).sum())      # some pointed nowhere, and shone white
        lift = np.where(skin & (P[:, 2] > .02), np.exp(-((u - 24) / 9) ** 2 - ((x - 301) / 13) ** 2), 0); P[:, 1] += .0034 * lift; P[:, 2] -= .0012 * lift
        # the whole face goes with the head: some corners of the lids and lips hung on the neck, and tore away when it moved
        k = step(-.1, -.055, P[:, 1] - J[4][1]) * (np.abs(P[:, 0]) < .16); hold = np.zeros((n, 21)); np.add.at(hold, (np.repeat(np.arange(n), 4), B.astype(int).ravel()), W.ravel() / 255); hold *= 1 - k[:, None]; hold[:, 4] += k; B = np.argsort(-hold, 1)[:, :4].astype(float); W = np.take_along_axis(hold, B.astype(int), 1); W = np.round(W / W.sum(1, keepdims=True) * 255); W[:, 0] += 255 - W.sum(1)
        if level == 0:                                         # something dark behind the lips, which do not quite meet
            c = np.flatnonzero(skin & (u < 23) & (np.abs(x - 301) < 3) & (P[:, 2] > .05)); c = c[np.argsort(P[c, 0])]; c = c[np.r_[True, np.diff(P[c, 0]) > .002]]; m = len(c); q = P[c] - [0, 0, .005]; dark = np.array([300.4 / (1024 * wide), MID / 1024]) * 65535; a = n + np.arange(m - 1)
            P = np.concatenate([P, q + [0, .004, 0], q - [0, .004, 0]]); N = np.concatenate([N, N[c], N[c]]); UV = np.concatenate([UV, np.tile(dark, (2 * m, 1))]); B = np.concatenate([B, B[c], B[c]]); W = np.concatenate([W, W[c], W[c]]); skin = np.concatenate([skin, np.zeros(2 * m, bool)]); T = np.concatenate([T, np.stack([a, a + m, a + 1], 1), np.stack([a + 1, a + m, a + m + 1], 1)]); n = len(P)
        # where a corner needs only three bones, the fourth place says how far the hand's curl moved it towards the palm, so that folk.js can lay hands flat to pray
        B[W == 0] = 0; free = W[:, 3] == 0; B[free, 3] = np.round(np.concatenate([curl, np.zeros(n - len(curl))])[free] / .06 * 255)
        # the neck, cut off in zigzags just inside the collar, goes on down
        if level < 2 and who not in ('girl', 'mother', 'granny'):
            key = np.unique(P.round(4), axis=0, return_inverse=True)[1].ravel(); t = T[skin[T].all(1)]; e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); k = np.sort(key[e], 1); _, i, c = np.unique(k, axis=0, return_index=True, return_counts=True); rim = e[i[c == 1]]; y0 = J[3][1]
            rim = rim[((P[rim][..., 1] < y0 - .008) & (P[rim][..., 1] > y0 - .16) & (np.abs(P[rim][..., 0]) < .15)).all(1)]
            if len(rim): mid = P[rim].mean(1); a, d = P[rim[:, 0]], P[rim[:, 1]] - P[rim[:, 0]]; k = np.clip(((mid[:, None] - a) * d).sum(-1) / (d * d).sum(-1), 0, 1); far = np.linalg.norm(a + k[..., None] * d - mid[:, None], axis=-1) + np.eye(len(rim)); rim = rim[far.min(1) > .0025]      # a seam between two sheets is no edge
            if len(rim):
                old = np.unique(rim); to = np.zeros(n, int); to[old] = n + np.arange(len(old)); c = np.array([0, 0, J[3][2]]); q = P[old]; q = c + (q - c) * [.86, 1, .86]; q[:, 1] = np.minimum(q[:, 1] - .05, y0 - .1)
                T = np.concatenate([T, np.stack([rim[:, 0], to[rim[:, 0]], rim[:, 1]], 1), np.stack([rim[:, 1], to[rim[:, 0]], to[rim[:, 1]]], 1)]); P = np.concatenate([P, q]); N, UV, B, W = [np.concatenate([a, a[old]]) for a in (N, UV, B, W)]; print('  neck', level, len(rim)); n = len(P)
        if level == 0:                                         # where hair grows
            im = Image.open(D + who + '.webp').convert('RGBA'); a = np.asarray(im).astype(float).copy(); px = UV / 65535 * [1024 * wide, 1024]; head = (px[:, 0] < 400) & (px[:, 1] < 762) & (P[:, 1] > J[4][1] - .2); grow = np.zeros((1024, 1024)); hair = (px[:, 0] > 727) & (px[:, 0] < 1024) & (px[:, 1] > 640) & (px[:, 1] < 957); ht = T[hair[T].all(1)]
            if who not in ('farmer', 'elder') and len(ht):
                r = np.random.default_rng(3).random((40, len(ht), 2)); r = np.where(r.sum(-1, keepdims=True) > 1, 1 - r, r); mix = lambda v: (v[ht[:, 0]] + r[..., :1] * (v[ht[:, 1]] - v[ht[:, 0]]) + r[..., 1:] * (v[ht[:, 2]] - v[ht[:, 0]])).reshape(-1, v.shape[1]); hp, hu = mix(P), mix(px).astype(int); hp = hp[a[np.clip(hu[:, 1], 0, 1023), np.clip(hu[:, 0], 0, 1023), 3] > 107]; tree = cKDTree(hp)
                place = np.zeros((1024, 1024, 6)); on = np.zeros((1024, 1024), bool); val = np.concatenate([P, N], 1)
                for t in T[head[T].all(1)]:
                    q = px[t]; lo = np.maximum(np.floor(q.min(0)).astype(int) - 1, 0); hi = np.minimum(np.ceil(q.max(0)).astype(int) + 1, 1023); X, Y = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1)); d1, d2 = q[1] - q[0], q[2] - q[0]; det = d1[0] * d2[1] - d2[0] * d1[1]
                    if abs(det) < 1e-9: continue
                    v = ((X - q[0, 0]) * d2[1] - d2[0] * (Y - q[0, 1])) / det; w = (d1[0] * (Y - q[0, 1]) - (X - q[0, 0]) * d1[1]) / det; ok = (v > -.3) & (w > -.3) & (v + w < 1.3); place[Y[ok], X[ok]] = val[t[0]] + v[ok][:, None] * (val[t[1]] - val[t[0]]) + w[ok][:, None] * (val[t[2]] - val[t[0]]); on[Y[ok], X[ok]] = True
                q = place[on]; dist, i = tree.query(q[:, :3]); out = ((hp[i] - q[:, :3]) * unit(q[:, 3:])).sum(1); grow[on] = step(.011 if who in ('girl', 'mother', 'granny') else .015, .003, dist) * step(-.005, -.002, out)
            s = a[:, :1024]; yy, xx = np.mgrid[0:1024, 0:1024]; uu = np.abs(yy - MID); s[..., 3] = np.where((xx < 400) & (yy < 762), 204 - 92 * grow, s[..., 3])
            # round nostrils instead of boxes
            box = step(8, 6, np.abs(uu - 9)) * step(6, 4.4, np.abs(xx - 267.5)); ring = (step(8, 6, np.abs(uu - 9)) * step(6, 4.4, np.abs(xx - 267.5)) < .01) & (uu < 21) & (np.abs(xx - 267) < 12); soft = [gaussian_filter(np.where(ring, v, 0.), 4) for v in (s[..., 0], s[..., 1], s[..., 2], np.ones((1024, 1024)))]; clean = np.stack(soft[:3], -1) / np.maximum(soft[3], 1e-4)[..., None]; s[..., :3] = s[..., :3] * (1 - box[..., None]) + clean * box[..., None]
            s[..., :3] *= 1 - np.exp(-((uu - 8.6 - (xx - 267.5) * .5) / 3.4) ** 2 - ((xx - 267.8) / 2) ** 2)[..., None] * np.array([.62, .72, .74]); a[:, :1024] = s; Image.fromarray(np.clip(a, 0, 255).astype('uint8')).save(D + who + '.webp', quality=92, method=6, exact=True); print('  hair', (grow > .5).sum())
        z = np.zeros((n, 1)); p['lods'][level] = {'n': n, 't': len(T), 'pos': put(np.clip(np.round(np.c_[(P + [1, .2, 1]) / 2.4, z] * 65535), 0, 65535), '<u2'), 'nor': put(np.round(np.c_[N, z] * 127), 'i1'), 'uv': put(UV, '<u2'), 'si': put(B, 'u1'), 'sw': put(W, 'u1'), 'ix': put(T, '<u2')}
info['real'] = 1; open(D + 'people.bin.gz', 'wb').write(gzip.compress(bytes(blob), 9)); json.dump(info, open(D + 'people.json', 'w'), separators=(',', ':'))
