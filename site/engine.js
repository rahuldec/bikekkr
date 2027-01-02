// How the two cars sound: every firing of every cylinder is computed, sent down an exhaust that rings at its own notes, and kept as short loops at several engine speeds, pulling and coasting.
// render() is plain arithmetic, so test.mjs can run it in Node; Motor plays the loops.
export const ALTO = { cylinders: 3, idle: 850, top: 5600, steps: [850, 1500, 2500, 3900, 5600], pipe: [[92, 3, .8], [185, 3, .9], [330, 3, .95], [560, 2.5, .9], [980, 2, .7], [1700, 2, .4]], knock: .05, knockAt: [2300, 3900], air: .22, even: .1, dull: 2600, grit: 1.5 };      // 1.0 K10C petrol, three cylinders: a light uneven thrum
export const THAR = { cylinders: 4, idle: 800, top: 3700, steps: [800, 1300, 1950, 2750, 3700], pipe: [[70, 3, 1], [130, 3, 1], [230, 3, .95], [400, 2.5, .8], [720, 2, .55], [1250, 2, .3]], knock: .42, knockAt: [1250, 2150], air: .2, even: .06, dull: 1900, grit: 2 };      // 2.2 mHawk diesel, four cylinders: a deep beat with a clatter on top
export const RATE = 24000;                                       // enough for an engine, and half the work
const random = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// one loop: whole engine cycles (two turns each), so it repeats without a click. load: 0 coasting, 1 pulling
export function render(car, rpm, load, rate) {
  const { cylinders, pipe, knock, knockAt, air, even, dull, grit } = car, turns = Math.max(6, Math.round(rpm / 120 * 1.1)), n = Math.round(turns * 120 / rpm * rate), cycle = n / turns, gap = cycle / cylinders, rnd = random(rpm + cylinders), beat = new Float32Array(n), tick = new Float32Array(n), hush = new Float32Array(n), out = new Float32Array(n);
  const own = [...Array(cylinders)].map((_, i) => 1 + even * [1, -.7, -.3, .4][i]);      // no two cylinders are quite alike: that is the growl under the note
  const fade = ms => Math.exp(-1 / (rate * ms / 1000)), rise = fade(load ? .35 : .7), body = fade(Math.min(4.5, gap / rate * 340)), clack = fade(1.1), sigh = Math.exp(-2 / gap), long = Math.floor(gap * 1.6);
  for (let k = 0; k < turns * cylinders; k++) {
    const at = k * gap + (rnd() - .5) * gap * .008, hit = own[k % cylinders] * (1 + (rnd() - .5) * (load ? .1 : .22)) * (.45 + .55 * load); let up = 1, down = hit, tock = hit, air = hit * .5, j = (Math.floor(at) + n) % n;
    for (let i = 0; i < long; i++) { up *= rise; down *= body; air *= sigh; beat[j] += (1 - up) * down; hush[j] += air; if (tock > .001) { tock *= clack; tick[j] += tock * (rnd() * 2 - 1); } if (++j === n) j = 0; }
  }
  const hiss = Float32Array.from(hush, h => h * (rnd() * 2 - 1)), plain = beat.map((v, i) => v - beat[i ? i - 1 : n - 1] * .985);      // what leaves the end of a pipe is how fast the pressure changes, so it is brighter than the pressure itself
  const ring = (src, hz, q, level) => { const w = 2 * Math.PI * hz / rate, r = Math.exp(-w / (2 * q)), a = 2 * r * Math.cos(w), b = -r * r, g = level * (1 - r * r) * Math.sqrt(1 + .3 * q); let y1 = 0, y2 = 0; for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) { const y = src[i] * g + a * y1 + b * y2; y2 = y1; y1 = y; if (pass) out[i] += y; } };      // twice round, so the end flows into the start
  for (const [hz, q, level] of pipe) ring(plain, hz, q, level * (hz > 250 ? .5 + .7 * load : .55)); for (let i = 0; i < n; i++) out[i] += plain[i] * .5;
  for (const hz of knockAt) ring(tick, hz, 3.5, knock * 6 * (.75 + .25 * load)); ring(hiss, load ? 640 : 380, .9, air * (.3 + .7 * load)); ring(hiss, 1500, .8, air * .3 * load);
  let y = 0, sum = 0; const k = 1 - Math.exp(-2 * Math.PI * dull * (.5 + .5 * load + rpm / car.top * .6) / rate); let rms = Math.sqrt(out.reduce((s, v) => s + v * v, 0) / n) || 1; const drive = grit * (.6 + .4 * load) / rms * .6;
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) { y += (Math.tanh(out[i] * drive) - y) * k; if (pass) hush[i] = y; } const m = hush.reduce((s, v) => s + v, 0) / n; for (let i = 0; i < n; i++) { hush[i] -= m; sum += hush[i] * hush[i]; } rms = Math.sqrt(sum / n) || 1;
  for (let i = 0; i < n; i++) hush[i] *= .2 / rms; return { data: hush, rpm: turns * 120 * rate / n };
}
// how much of each loop is heard at this speed: always two neighbours, equally loud together
export const blend = (steps, rpm) => { const r = Math.max(steps[0], Math.min(steps.at(-1), rpm)); let i = 0; while (i < steps.length - 2 && r > steps[i + 1]) i++; const t = Math.log(r / steps[i]) / Math.log(steps[i + 1] / steps[i]); return steps.map((_, k) => k === i ? Math.cos(t * Math.PI / 2) : k === i + 1 ? Math.sin(t * Math.PI / 2) : 0); };

export class Motor {
  constructor(audio, car) {
    Object.assign(this, { audio, car, loops: [], on: false, rev: 0, load: 0 }); this.jobs = car.steps.flatMap(rpm => [[rpm, 0], [rpm, 1]]);
    this.low = audio.createBiquadFilter(); this.low.type = 'lowpass'; this.low.Q.value = .4; this.boom = audio.createBiquadFilter(); this.boom.type = 'peaking'; this.boom.frequency.value = 105; this.boom.Q.value = 1.1; this.gain = audio.createGain(); this.gain.gain.value = 0; this.low.connect(this.boom).connect(this.gain).connect(audio.destination);
  }
  // one loop a frame, so that the picture does not stop while they are made
  make() { const job = this.jobs.shift(); if (!job) return true; const { data, rpm } = render(this.car, job[0], job[1], RATE), buf = this.audio.createBuffer(1, data.length, RATE); buf.copyToChannel(data, 0); this.loops.push({ buf, rpm, load: job[1] }); return !this.jobs.length; }
  start() {                                                    // the starter turns it over, then it catches
    const { audio } = this, t = audio.currentTime + .03, whirr = audio.createOscillator(), chug = audio.createOscillator(), depth = audio.createGain(), g = audio.createGain(), lp = audio.createBiquadFilter(); whirr.type = 'sawtooth'; whirr.frequency.setValueAtTime(150, t); whirr.frequency.linearRampToValueAtTime(235, t + .5); chug.frequency.value = 9; depth.gain.value = .035; lp.type = 'lowpass'; lp.frequency.value = 900; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.06, t + .04); g.gain.setValueAtTime(.06, t + .5); g.gain.linearRampToValueAtTime(0, t + .58); chug.connect(depth).connect(g.gain); whirr.connect(lp).connect(g).connect(this.gainless ??= this.out()); whirr.start(t); chug.start(t); whirr.stop(t + .6); chug.stop(t + .5);
    this.fire = t + .5; this.rev = this.car.idle * .5; this.on = true;
    this.voices = this.loops.map(l => { const src = audio.createBufferSource(), gain = audio.createGain(); src.buffer = l.buf; src.loop = true; gain.gain.value = 0; src.playbackRate.value = this.rev / l.rpm; src.connect(gain).connect(this.low); src.start(this.fire); return { ...l, src, gain }; });      // all at the same moment and always at the same speed, so their beats stay together
    this.whine = audio.createOscillator(); this.whine.type = 'triangle'; this.whistle = audio.createGain(); this.whistle.gain.value = 0; this.whine.connect(this.whistle).connect(this.gain); this.whine.start();
  }
  out() { const g = this.audio.createGain(); g.connect(this.audio.destination); return g; }
  stop() { const t = this.audio.currentTime; this.on = false; this.gain.gain.setTargetAtTime(0, t, .11); for (const v of this.voices) { v.src.playbackRate.setTargetAtTime(this.car.idle * .3 / v.rpm, t, .14); v.src.stop(t + .8); } this.whine.stop(t + .8); }
  // on: is somebody driving; closed: heard from the seat behind shut windows
  update({ rpm, speed }, throttle, on, muted, closed) {
    if (!on) { if (this.on) this.stop(); return; } if (!this.make()) return; if (!this.on) this.start();
    const t = this.audio.currentTime, { idle, top } = this.car, set = (p, v, soft = .04) => p.setTargetAtTime(v, t, soft); this.gainless.gain.value = muted ? 0 : 1; if (t < this.fire) return;
    const flare = Math.max(0, 1 - (t - this.fire) / .9), want = Math.max(rpm, idle) + flare * (1 - flare) * 4 * idle * .8; this.rev += (want - this.rev) * .3; this.load += (throttle - this.load) * .14; const r = this.rev, high = (r - idle) / (top - idle), wave = 1 + Math.sin(t * 5.1) * .006 * (1 - Math.min(1, high * 4)), mix = blend(this.car.steps, r);
    for (const [i, v] of this.voices.entries()) { set(v.src.playbackRate, r * wave / v.rpm); set(v.gain.gain, mix[i >> 1] * (v.load ? Math.sin(this.load * Math.PI / 2) : Math.cos(this.load * Math.PI / 2))); }
    set(this.low.frequency, closed ? 620 + this.load * 500 + high * 700 : 2600 + this.load * 3200 + high * 2500, .08); set(this.boom.gain, closed ? 5 : 1.5, .1);
    set(this.gain.gain, muted ? 0 : (closed ? .62 : .8) * (.5 + high * .32 + this.load * .45), .06);
    const back = speed < -.2, turbo = this.car === THAR ? Math.max(0, high * 1.3) * this.load : 0; set(this.whine.frequency, back ? 180 + -speed * 190 : 2300 + high * 3600, .09); set(this.whistle.gain, back ? .022 : turbo * .008, .12);      // reverse gear whines; the diesel's turbo whistles when it pulls
  }
}
