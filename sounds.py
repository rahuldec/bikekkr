"""Makes site/sounds/*.mp3: the voices are Kokoro (offline), everything else is computed here. Run with the Kokoro venv, then ffmpeg does the mp3s."""
import os, subprocess, sys, tempfile
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, sosfiltfilt, resample
R = 24000; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'site/sounds'); rng = np.random.default_rng(7)
SHOUTS = {'man1': ('hm_psi', 'अरे भाई, देख के!'), 'man2': ('hm_omega', 'ओ भाई, धीरे चला!'), 'man3': ('hm_psi', 'अरे, संभल के!'), 'woman1': ('hf_beta', 'अरे भैया, देख के चलाओ!'), 'woman2': ('hf_alpha', 'हाय राम! धीरे चलाओ!'),
          'horn1': ('hm_omega', 'हॉर्न क्यों बजा रहा है भाई?'), 'horn2': ('hf_beta', 'अरे, इतना हॉर्न मत बजाओ!'), 'ram1': ('hm_psi', 'राम राम भाई!'), 'ram2': ('hf_beta', 'राम राम जी!'),
          'sell1': ('hm_omega', 'फूल ले लो! दीये ले लो!'), 'sell2': ('hf_alpha', 'ताज़े फूल! पूजा के फूल ले लो!')}
JAI = 'हर हर महादेव!'
CHANT = 'ॐ नमो भगवते वासुदेवाय।'
band = lambda x, lo, hi: sosfilt(butter(2, [lo, hi], 'band', fs=R, output='sos'), x)
low = lambda x, hz: sosfiltfilt(butter(2, hz, fs=R, output='sos'), x)

def voices():
    from mlx_audio.tts.utils import load_model
    from mlx_audio.tts.models.kokoro.pipeline import KokoroPipeline
    name = 'mlx-community/Kokoro-82M-bf16'; pipe = KokoroPipeline(lang_code='h', model=load_model(name), repo_id=name)
    say = lambda text, voice, speed=1.: np.concatenate([np.asarray(r.audio).reshape(-1) for r in pipe(text, voice=voice, speed=speed)])
    return {k: say(t, v, 1.08) for k, (v, t) in SHOUTS.items()}, [say(CHANT, v, .62) for v in ('hm_psi', 'hm_omega', 'hf_beta', 'hf_alpha')], [say(JAI, v, .95) for v in ('hm_psi', 'hm_omega', 'hf_beta', 'hf_alpha')]

def trim(x):
    on = np.where(np.abs(x) > .02 * np.abs(x).max())[0]; return x[max(0, on[0] - 400):on[-1] + 1800]

def shout(x):                                                # a raised voice: a little higher, brighter, squeezed
    x = trim(x); x = resample(x, int(len(x) / 1.07)); x = x + .9 * band(x, 1100, 3800); return np.tanh(x / np.abs(x).max() * 2.4)

def sung(x, hz, seconds):                                    # a channel vocoder: the words of x on the notes hz
    n = int(seconds * R); x = trim(x); x = resample(x, n) if len(x) > n else np.pad(x, (0, n - len(x)))
    f = np.repeat(hz, -(-n // len(hz)))[:n]; f = low(f.astype(float), 7) * (1 + .006 * np.sin(np.arange(n) / R * 2 * np.pi * 5.1)); ph = np.cumsum(f) / R; buzz = 2 * (ph % 1) - 1 + rng.normal(0, .05, n); out = np.zeros(n)
    edges = np.geomspace(110, 7200, 25)
    for lo, hi in zip(edges, edges[1:]):
        out += band(buzz, lo, hi) / (np.sqrt(np.mean(band(buzz, lo, hi) ** 2)) + 1e-6) * low(np.abs(band(x, lo, hi)), 22).clip(0)
    return out / np.abs(out).max()

def bell(hz, seconds, parts=((.5, .5, 1.), (1, 1, .8), (1.19, .55, .6), (1.5, .4, .5), (2, .6, .4), (2.66, .3, .25), (4.1, .2, .12))):
    t = np.arange(int(seconds * R)) / R; return sum(a * np.sin(2 * np.pi * hz * p * t) * np.exp(-t / (d * seconds * .32)) for p, a, d in parts) * np.minimum(1, t * 900)

def put(to, x, at, loud=1.):                                 # loops wrap round, so tails carry over the join
    i = (int(at * R) + np.arange(len(x))) % len(to); np.add.at(to, i, x * loud)

def chant(raw):
    beat, bars = .625, 4; long = beat * 8; out = np.zeros(int(long * bars * R)); sa = 138.6; T = [np.array(p) for p in ([1, 1, 9/8, 9/8, 5/4, 9/8, 1, 1], [1, 1, 9/8, 5/4, 3/2, 5/4, 9/8, 9/8], [3/2, 3/2, 5/3, 3/2, 5/4, 5/4, 9/8, 9/8], [5/4, 9/8, 9/8, 1, 5/6, 1, 1, 1])]
    for b, tune in enumerate(T):
        for k, x in enumerate(raw):
            for off in (0, .035): put(out, sung(x, sa * (1 if k < 2 else 2) * tune * (1 + (k - 1.5) * .003 + off * .06), long - .55), b * long + off + k * .012, .2)
    t = np.arange(len(out)) / R; reed = sum(((t * round(f * len(out) / R) / (len(out) / R)) % 1 * 2 - 1) * a for f, a in ((sa, .5), (sa * 1.5, .3), (sa * 2, .35), (sa * 2.004, .3))); out += low(reed, 1500) * .045
    for i in range(bars * 16):
        put(out, bell(2350, .5, ((1, 1, .5), (1.51, .6, .4), (2.3, .4, .3))), i * beat / 2, .035 if i % 2 else .075)          # hand cymbals
        if i % 2 == 0: put(out, bell(880, 1.4), i * beat / 2 + .01, .03)                                                       # the priest's bell
        if i % 8 in (0, 3, 6): s = np.arange(int(.35 * R)) / R; put(out, np.sin(2 * np.pi * (70 * s + 5 * (1 - np.exp(-s * 30)))) * np.exp(-s * 13), i * beat / 2, .3)
    wet = out.copy()                                         # open air over water: a few late echoes
    for d, a in ((.09, .3), (.17, .22), (.31, .16), (.47, .1)): wet += np.roll(out, int(d * R)) * a
    return wet

def flute():                                                 # for the boat: a bansuri wandering through raag Yaman over a tanpura, 48 seconds that close on themselves
    long = 48.; out = np.zeros(int(long * R)); sa = 277.2; S = dict(n=15/16, S=1, R=9/8, G=5/4, M=45/32, P=3/2, D=5/3, N=15/8, s=2, r=9/4, g=5/2)      # n is the note below sa; s, r, g are an octave up
    for start, tune in ((1, 'n1 R1 G4 R1 G1 M1 P4'), (15, 'M1 D1 N2 s4 N1 D1 P3'), (28.5, 'P1 M1 G2 M1 D1 P3 R1 G1 R3'), (42, 'n1 R1 S3')):
        notes = [(sa * S[w[0]], float(w[1:]) * .82) for w in tune.split()]; n = int(sum(l for _, l in notes) * R); f = np.concatenate([np.full(int(l * R) + 1, hz) for hz, l in notes])[:n]; since = np.concatenate([np.arange(int(l * R) + 1) / R for _, l in notes])[:n]
        f = np.exp(low(np.log(f), 3.2)); t = np.arange(n) / R; vib = np.clip((since - .5) / .8, 0, 1); f = f * (1 + .009 * vib * np.sin(2 * np.pi * 5 * t)); ph = 2 * np.pi * np.cumsum(f) / R; puff = low(1 - .45 * np.exp(-since * 9), 12) * (.86 + .14 * vib * np.sin(2 * np.pi * 5 * t + 1))
        x = np.sin(ph) + .28 * np.sin(2 * ph + .4) + .12 * np.sin(3 * ph) + .03 * np.sin(4 * ph) + band(rng.normal(size=n), 900, 4200) * .11; put(out, x * puff * np.minimum(1, t * 5) * np.minimum(1, (t[-1] - t) * 2.2), start, .3)
    for i in range(16):                                      # sa pa, sa sa: plucked, with the buzz climbing through the overtones
        for k, m in enumerate((.75, 1, 1, .5)):
            t = np.arange(int(5.5 * R)) / R; hz = sa / 2 * m; put(out, sum(np.sin(2 * np.pi * hz * p * t) * np.exp(-t * (.45 + p * .06)) * np.exp(-((t * 5 - p * .55) / 5) ** 2) / p ** .6 for p in range(1, 15)) * np.minimum(1, t * 60), i * 3 + k * .75, .05)
    wet = out.copy()
    for d, a in ((.13, .3), (.29, .24), (.47, .17), (.71, .12), (1.1, .07)): wet += np.roll(low(out, 3200), int(d * R)) * a      # across open water
    return wet

def together(raw):                                           # some sixty people shouting it, near and far, none quite at once
    words = [shout(x) for x in raw]; out = np.zeros(int(4.2 * R)); m = max(len(x) for x in words)
    for i in range(60): x = resample(words[i % 4], int(m / rng.uniform(.93, 1.12))); at = int(max(0, rng.normal(.16, .07)) * R); x = low(x, rng.uniform(1800, 6500))[:len(out) - at]; out[at:at + len(x)] += x * rng.uniform(.25, 1)
    wet = out.copy()
    for d, a in ((.08, .35), (.19, .25), (.34, .17), (.55, .1)): k = int(d * R); wet[k:] += low(out, 2600)[:-k] * a
    return wet

def shankh():                                                # a conch: a breathy start, the note swells and brightens, dips and is held, then falls away
    d = 5.2; t = np.arange(int(d * R)) / R; f = 311 * (1 - .22 * np.exp(-t * 7)) * (1 + .035 * np.exp(-((t - 2.1) / .35) ** 2)) * (1 - .12 * np.clip((t - 4.4) / .8, 0, 1) ** 2) * (1 + .004 * np.sin(2 * np.pi * 5.5 * t) * np.clip(t - 1, 0, 1))
    ph = 2 * np.pi * np.cumsum(f) / R; swell = np.clip(t / .5, 0, 1) ** 1.3 * (.75 + .25 * np.clip((t - 1.5) / 1.5, 0, 1)) * np.clip((d - .25 - t) / .7, 0, 1); x = sum(np.sin(k * ph + k * k * .3) * a * swell ** (1 + k * .22) for k, a in enumerate((1, .62, .42, .2, .14, .07, .05), 1)) + band(rng.normal(size=len(t)), 500, 2600) * .13 * swell
    x = np.concatenate([x, np.zeros(R)]); wet = x.copy()
    for s, a in ((.07, .3), (.16, .26), (.31, .2), (.52, .14), (.83, .08)): k = int(s * R); wet[k:] += low(x, 1900)[:-k] * a
    return wet

def murmur(raw):                                             # many people talking at once, too far off to follow
    out = np.zeros(12 * R); words = [trim(x) for x in raw]
    for i in range(150): x = words[i % len(words)]; r = rng.uniform(.84, 1.14); put(out, resample(x, int(len(x) * r)), rng.uniform(0, 12), rng.uniform(.2, 1))
    return low(band(out, 180, 2600), 2200)

def noise(seconds, slope):                                   # periodic noise, so that it loops without a seam
    n = int(seconds * R); f = np.fft.rfftfreq(n, 1 / R); s = rng.normal(size=len(f)) + 1j * rng.normal(size=len(f)); s *= (f + 30) ** slope; s[0] = 0; x = np.fft.irfft(s, n); return x / np.abs(x).max()

def water():
    n = 14 * R; t = np.arange(n) / n; swell = sum(np.sin(2 * np.pi * (k * t + p)) for k, p in ((3, .1), (5, .6), (8, .3))); out = noise(14, -.75) * (.35 + .22 * swell.clip(-1.4, 3))
    for _ in range(130): s = np.arange(int(rng.uniform(.03, .09) * R)) / R; f = rng.uniform(380, 1300); put(out, np.sin(2 * np.pi * (f * s + f * 4 * s * s)) * np.sin(np.pi * s / s[-1]) ** 2, rng.uniform(0, 14), rng.uniform(.01, .1))      # small plops and laps
    return out

def birds():
    out = np.zeros(16 * R)
    def chirp(at, f0, f1, d, a, wob=0): s = np.arange(int(d * R)) / R; put(out, np.sin(2 * np.pi * np.cumsum(f0 + (f1 - f0) * s / d + wob * np.sin(2 * np.pi * 38 * s)) / R) * np.sin(np.pi * s / d) ** 1.5, at, a)
    for _ in range(26):                                      # sparrows
        at, f, a = rng.uniform(0, 16), rng.uniform(3300, 4700), rng.uniform(.06, .3)
        for k in range(rng.integers(2, 7)): chirp(at + k * rng.uniform(.11, .17), f * rng.uniform(.95, 1.1), f * rng.uniform(.75, 1.2), .06, a, 250)
    for _ in range(9):                                       # parakeets
        at, f, a = rng.uniform(0, 16), rng.uniform(2300, 2900), rng.uniform(.05, .16)
        for k in range(rng.integers(2, 5)): chirp(at + k * .19, f * 1.15, f * .9, .12, a, 620)
    for at in (3.2, 11.4):                                   # a koel, each call higher than the last
        for k in range(4): chirp(at + k * .85, 860 + k * 45, 1130 + k * 80, .42, .12 + k * .03)
    return out

def crickets():
    out = np.zeros(10 * R)
    for f, every, a in ((4300, .5, .3), (4720, .625, .2), (3900, .8, .16)):
        for i in range(int(10 / every)):
            for k in range(4): s = np.arange(int(.022 * R)) / R; put(out, np.sin(2 * np.pi * f * s) * np.sin(np.pi * s / s[-1]), i * every + k * .033, a)
    return out

def goose():
    out = np.zeros(int(.75 * R))
    for at, f, d in ((0, 430, .2), (.29, 480, .26)):
        s = np.arange(int(d * R)) / R; ph = np.cumsum(f * (1 + .35 * np.sin(np.pi * s / d))) / R; x = 2 * (ph % 1) - 1 + rng.normal(0, .25, len(s)); put(out, (band(x, 700, 1500) + .7 * band(x, 2000, 3200)) * np.sin(np.pi * s / d) ** .6, at)
    return out

def bark(hz, d=.17):                                         # pulses from the throat, through a mouth that opens and shuts; the pitch leaps up and drops
    n = int(d * R); s = np.arange(n) / R; k = s / d; f = hz * (.62 + .75 * np.sin(np.pi * k ** .6) ** 1.4) * (1 + .03 * low(rng.normal(size=n), 90) * 6); ph = np.cumsum(f) / R; air = rng.normal(size=n)
    buzz = (1 - ph % 1) ** 3 * 2 - .5 + .35 * np.sin(np.pi * ph) + air * .32; opened = np.sin(np.pi * k ** .7) ** .8; out = np.zeros(n)      # the half-speed part is the growl in it
    for lo, hi, a, lag in ((300, 620, .8, 0), (620, 1150, 1.5, .1), (1150, 1900, 1., .25), (2100, 3300, .55, .3), (3600, 5600, .18, .3)): out += band(buzz, lo, hi) * a * np.clip(opened - lag, 0, 1)
    out = np.tanh(out / np.abs(out).max() * 2.6) * np.minimum(1, s * 170) * np.minimum(1, (d - s) * 28); wet = np.concatenate([out, np.zeros(int(.22 * R))])
    for t, a in ((.021, .22), (.047, .14), (.083, .1), (.13, .06)): wet[int(t * R):] += low(wet, 2600)[:len(wet) - int(t * R)] * a      # off the arcade walls
    return wet

def wings():
    t = np.arange(int(2.2 * R)) / R; return band(rng.normal(size=len(t)), 200, 1500) * np.maximum(0, np.sin(2 * np.pi * 5.2 * t)) ** 3 * np.exp(-t * 1.3)

def foot(wet):
    t = np.arange(int(.22 * R)) / R; x = rng.normal(size=len(t)); return band(x, 300, 2600) * np.exp(-t * 17) * np.minimum(1, t * 60) if wet else low(x, 900) * np.exp(-t * 60) * 1.4 + band(x, 1500, 4000) * np.exp(-((t - .05) / .022) ** 2) * .16

def save(name, x, loop=False, peak=.8, rate='48k'):
    x = x / np.abs(x).max() * peak
    if loop: x = np.concatenate([x, x[:R // 2]])              # game: loops from .1 s to .1 s + its length, clear of the silence mp3 adds at both ends
    with tempfile.NamedTemporaryFile(suffix='.wav') as f: sf.write(f.name, x, R); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f.name, '-ac', '1', '-b:a', rate, f'{OUT}/{name}.mp3'], check=True)
    print(f'{name:9} {len(x) / R:5.1f}s rms {np.sqrt(np.mean(x ** 2)):.3f} {os.path.getsize(f"{OUT}/{name}.mp3") // 1024} KB')

os.makedirs(OUT, exist_ok=True); lines, raw, jai = voices(); save('jai', together(jai)); save('shankh', shankh())
for k, x in lines.items(): save(k, shout(x))
save('chant', chant(raw), True); save('murmur', murmur(list(lines.values())), True); save('water', water(), True); save('birds', birds(), True); save('crickets', crickets(), True); save('flute', flute(), True)
save('bell', bell(196, 5)); save('goose', goose()); save('wings', wings()); save('bark1', bark(560)); save('bark2', np.concatenate([bark(520), bark(610, .15)])); save('step', foot(False)); save('splash', foot(True))
