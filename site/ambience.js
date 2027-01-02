// The sounds of Brahma Sarovar: loops that swell as you come near, and single sounds from where they happen. sounds.py makes the files.
import { COPS, GUIDE } from './talk.js';
const LOOPS = ['chant', 'murmur', 'water', 'birds', 'crickets', 'flute', 'kirtan', 'city', 'dhol', 'rain', 'siren'], ONCE = ['bell', 'goose', 'wings', 'step', 'splash', 'man1', 'man2', 'man3', 'woman1', 'woman2', 'horn1', 'horn2', 'ram1', 'ram2', 'sell1', 'sell2', 'bark1', 'bark2', 'shankh', 'jai', 'chai', 'sabzi', 'gol', 'boat', 'gita1', 'gita2', 'moo1', 'moo2', 'peacock', 'crow', 'train', 'boom', 'coin', 'talk1', 'talk2', 'talk3', 'talk4', 'talk5', 'talk6', 'ask1', 'ask2', 'thanks1', 'thanks2', ...Object.keys(GUIDE), ...Object.values(COPS).flatMap(Object.keys).filter(k => !/^hr\d/.test(k))];
const WORDS = { near: { man: ['man1', 'man2', 'man3'], woman: ['woman1', 'woman2'] }, horn: { man: ['horn1'], woman: ['horn2'] }, ram: { man: ['ram1'], woman: ['ram2'] }, bark: { dog: ['bark1', 'bark2'] } }, any = l => l[Math.floor(Math.random() * l.length)];

export function ambience(ctx) {
  const all = ctx.createGain(), tins = {}, beds = {}; all.connect(ctx.destination); let me = { x: 0, y: 0, face: 0 }, ring = 2, sell = 4, hush = 0, verse = 0; const wait = { gita: 3, boat: 9, moo: 5, bird: 12, train: 40 };
  const get = async k => { const r = await fetch(`./sounds/${k}.mp3`); if (!r.ok) throw Error(`${k}.mp3: HTTP ${r.status}`); tins[k] = await ctx.decodeAudioData(await r.arrayBuffer()); };
  const source = (k, loud, pan) => { const src = ctx.createBufferSource(), gain = ctx.createGain(), side = ctx.createStereoPanner(); src.buffer = tins[k]; gain.gain.value = loud; side.pan.value = pan; src.connect(gain).connect(side).connect(all); return { src, gain, side }; };
  for (const k of [...ONCE, ...LOOPS]) get(k).then(() => { if (!LOOPS.includes(k)) return; const b = beds[k] = source(k, 0, 0), loop = tins[k].duration - .55; Object.assign(b.src, { loop: true, loopStart: .1, loopEnd: .1 + loop }); b.src.start(0, .1 + Math.random() * loop); }).catch(e => console.warn('sound', e));      // the game goes on without it
  const from = (x, y, ref) => { const dx = x - me.x, dy = y - me.y, d = Math.hypot(dx, dy); return [1 / (1 + (d / ref) ** 2), d < 1 ? 0 : (dx * Math.cos(me.face) - dy * Math.sin(me.face)) / d * Math.min(.75, d / 8)]; };      // how loud, and how far to the right
  const play = (k, x, y, loud, ref = 8, rate = 1) => { if (!tins[k] || ctx.state !== 'running') return; const [near, pan] = from(x, y, ref); if (loud * near < .004) return; const { src } = source(k, loud * near, pan); src.playbackRate.value = rate; src.start(); };
  return {
    play, has: k => !!tins[k],
    // spots: { aarti, temple, koop, rath, jetty, stalls (flowers), mela, carts (food) }; around: { muted, rain, rite (evening), siren (the jeep that sounds it), shore (metres to the water), folk (people nearby), beasts (people and animals nearby) }
    update(dt, at, spots, around, cries) {
      me = at; const t = ctx.currentTime, set = (k, loud, pan = 0) => { const b = beds[k]; if (b) { b.gain.gain.setTargetAtTime(loud, t, .3); b.side.pan.setTargetAtTime(pan, t, .2); } };
      all.gain.setTargetAtTime(around.muted ? 0 : 1, t, .05); const [near, pan] = from(...spots.aarti, 17); set('chant', near * (around.rite ? 1 : .25), pan);
      set('water', .5 / (1 + (around.shore / 7) ** 2)); set('murmur', Math.min(.3, around.folk * .013)); set('flute', around.sailing ? .3 : 0); set('birds', around.rain ? 0 : around.rite ? .08 : .16); set('crickets', around.rite && !around.rain ? .04 : 0); set('rain', around.rain ? .4 : 0); if (around.siren) { const [loud, left] = from(around.siren.x, around.siren.y, 26); set('siren', loud * .5, left); } else set('siren', 0);
      const [drums, left] = from(...spots.mela, 30); set('dhol', around.rite ? drums * .7 : 0, left); const [close, side] = from(...spots.koop, 13); set('kirtan', close * .55, side); set('city', around.sailing ? .05 : .16 - .1 / (1 + (around.shore / 30) ** 2));
      const due = (k, least, more) => (wait[k] -= dt) < 0 && !!(wait[k] = least + Math.random() * more), far = p => Math.hypot(p[0] - me.x, p[1] - me.y);
      if (far(spots.rath) < 70 && due('gita', 17, 9)) play(['gita1', 'gita2'][verse++ % 2], ...spots.rath, .7, 16);                       // the Gita, spoken where the chariot stands
      if (!around.sailing && far(spots.jetty) < 40 && due('boat', 11, 9)) play('boat', ...spots.jetty, .65, 9);
      if (due('moo', 7, 12)) { const c = around.beasts.filter(a => a.kind === 'cow').map(a => [far([a.x, a.y]), a]).filter(p => p[0] < 45).sort((p, q) => p[0] - q[0])[0]?.[1]; if (c) play(any(['moo1', 'moo2']), c.x, c.y, .6, 11, .92 + c.look * .16); }
      if (due('bird', 11, 16) && !around.rain) { const a = Math.random() * 6.3; play(Math.random() < .4 ? 'peacock' : 'crow', me.x + Math.sin(a) * 30, me.y + Math.cos(a) * 30, .6, 18, .94 + Math.random() * .12); }
      if (due('train', 80, 90)) play('train', me.x + 60, me.y + 60, .8, 45);                                                              // the railway is north-east of the sarovar
      if ((ring -= dt) < 0) { ring = 3 + Math.random() * 6; play('bell', ...spots.temple, .8, 26, any([1, 1, 1.12, .89])); if (Math.random() < .4) ring = .7; }      // pilgrims ring it on the way in, sometimes twice
      if ((sell -= dt) < 0) { sell = 7 + Math.random() * 7; const s = [...spots.stalls.map(p => [p, any(['sell1', 'sell2'])]), ...spots.carts.map((p, i) => [p, ['chai', 'sabzi', 'gol'][i % 3]])].map(([p, k]) => [far(p), p, k]).filter(p => p[0] < 45).sort((p, q) => p[0] - q[0])[0]; if (s) play(s[2], s[1][0], s[1][1], .6, 8); }      // each food cart always sells the same thing
      hush -= dt; for (const { a, why } of cries.splice(0)) if (why === 'bark') play(any(WORDS.bark.dog), a.x, a.y, .6, 9, 1.15 - a.look * .3); else if (hush < 0 || why === 'near' && hush < 1) { hush = 1.5; play(any(WORDS[why][a.kind]), a.x, a.y, why === 'ram' ? .5 : .75, 9, .95 + a.look * .1); }      // one voice at a time
    } };
}
