// The missions. Deep Daan: marigolds, then lamps, then five diyas on the water before time runs out. The others are runs from place to place. No graphics here, so test.mjs can run it in Node.
import { t } from './lang.js';
export const TIME = 150, LAMPS = 5, REACH = 3.5, GHAT = 14;     // seconds from the first stop; metres that count as being there

export class Mission {
  key = 'daan'; name = 'Deep Daan'; about = 'Marigolds, five lamps, then float them at the north ghat'; pay = 60; limit = TIME;
  constructor(flowers, lamps, ghat) { this.stops = [flowers, lamps, ghat]; this.stage = -1; this.left = TIME; this.lit = 0; this.note = 0; this.won = false; }
  get on() { return this.stage >= 0; }
  get time() { return this.limit - this.left; }
  get to() { return this.stops[this.stage]; }
  start() { Object.assign(this, { stage: 0, left: TIME, lit: 0, note: 0, won: false }); }
  stop() { this.stage = -1; this.note = 0; }
  far(me) { return Math.hypot(me.x - this.to[0], me.y - this.to[1]); }
  end(won) { this.stage = -1; this.won = won; this.note = 12; return won ? 'won' : 'late'; }
  // me: the bike or the walker; returns what just happened, if anything
  update(dt, me) {
    if (!this.on) { this.note = Math.max(0, this.note - dt); return null; }
    if (this.stage && (this.left -= dt) <= 0) return this.end(false);
    if (this.stage < 2 && !me.level && Math.abs(me.speed) < 1.5 && this.far(me) < REACH) { this.stage++; return 'got'; }
    return null;
  }
  // standing in the water at the north ghat, a lamp in hand
  ready(foot) { return this.stage === 2 && !!foot && !foot.sit && foot.h < -.7 && this.far(foot) < GHAT; }
  float() { return ++this.lit === LAMPS ? this.end(true) : 'lit'; }
  // me: the bike or the walker, foot: the walker or null, keys: whether there is a keyboard
  say(me, foot, keys) {
    if (!this.on) return t(this.won ? 'Deep Daan complete. Your five diyas are on the water.' : 'Time is up. Open Missions to try again.');
    if (this.stage < 2) return t(this.far(me) < 25 ? 'Stop at the golden light' : this.stage ? 'Collect five diyas from the lamp seller' : 'Collect marigolds from the flower seller');
    if (this.ready(foot)) return t('Float a diya{0}: {1} of {2} on the water', keys ? ' (E)' : '', this.lit, LAMPS);
    return this.far(me) > GHAT ? t('Take them to the north ghat') : foot ? t('Walk down the steps into the water') : t('Get off{0} and walk down to the water', keys ? ' (F)' : '');
  }
}

// A run through a list of places. leg: { at: [x, y], name, pass: ride through without stopping, pick: someone gets on here, drop: they get off here }
export class Run {
  constructor(key, name, about, legs, limit, pay) { Object.assign(this, { key, name, about, legs, limit, pay, stage: -1, left: limit, note: 0, won: false }); }
  get on() { return this.stage >= 0; }
  get leg() { return this.legs[this.stage]; }
  get to() { const { who, at } = this.leg; return who ? [who.x, who.y] : at; }      // people do not always stand still
  get time() { return this.limit - this.left; }
  start() { Object.assign(this, { stage: 0, left: this.limit, note: 0, won: false }); }
  stop() { this.stage = -1; this.note = 0; }
  far(me) { return Math.hypot(me.x - this.to[0], me.y - this.to[1]); }
  end(won) { this.stage = -1; this.won = won; this.note = 12; return won ? 'won' : 'late'; }
  update(dt, me) {                                            // the clock starts at the first place, so where you begin does not matter
    if (!this.on) { this.note = Math.max(0, this.note - dt); return null; }
    if (this.limit && this.stage && (this.left -= dt) <= 0) return this.end(false);
    const { pass, pick, drop } = this.leg; if (me.level || (pick || drop) && me.foot || this.far(me) > (pass ? 14 : pick ? 4.5 : 7) || !pass && Math.abs(me.speed) > 1.5) return null;
    return ++this.stage === this.legs.length ? this.end(true) : 'got';
  }
  ready() { return false; }
  say(me) {
    if (!this.on) return this.won ? t('{0}: done.', this.name) : t('Time is up. Open Missions to try again.');
    const { pass, pick, drop, name } = this.leg, close = this.far(me) < 25; if ((pick || drop) && me.foot) return t('Get on the bike or into the car');
    return t(pass ? this.stage ? 'Next: {0}' : 'Cross the start line at {0}' : pick ? close ? 'Stop beside them' : 'Someone is waiting at {0}' : close ? 'Stop at the golden light' : drop ? 'Take them to {0}' : 'Go to {0}', name);
  }
}

// a friend's challenge, as it travels in the link: bikekkr.vercel.app/?c=lap-389. Anything else in there is ignored
export const dare = (search, jobs) => { const [, key, n] = /^([a-z]{1,12})-(\d{1,4})$/.exec(new URLSearchParams(search).get('c') ?? '') ?? [], job = jobs.find(j => j.key === key), seconds = +n; return job && seconds > 0 && seconds <= job.limit ? { job, seconds } : null; };
export const link = (page, job, seconds) => `${page}?c=${job.key}-${seconds}`;
