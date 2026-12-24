// The Deep Daan mission: marigolds, then lamps, then five diyas on the water before the aarti ends. No graphics here, so test.mjs can run it in Node.
export const TIME = 150, LAMPS = 5, REACH = 3.5, GHAT = 14;     // seconds from the first stop; metres that count as being there

export class Mission {
  constructor(flowers, lamps, ghat) { this.stops = [flowers, lamps, ghat]; this.stage = -1; this.left = TIME; this.lit = 0; this.note = 0; this.won = false; }
  get on() { return this.stage >= 0; }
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
  // standing in the water at the aarti ghat, a lamp in hand
  ready(foot) { return this.stage === 2 && !!foot && !foot.sit && foot.h < -.7 && this.far(foot) < GHAT; }
  float() { return ++this.lit === LAMPS ? this.end(true) : 'lit'; }
  // me: the bike or the walker, foot: the walker or null, keys: whether there is a keyboard
  say(me, foot, keys) {
    if (!this.on) return this.won ? 'Deep Daan complete. Your five diyas are on the water.' : 'The aarti is over. Press Mission to try again.';
    if (this.stage < 2) return this.far(me) < 25 ? 'Stop at the golden light' : this.stage ? 'Collect five diyas from the lamp seller' : 'Collect marigolds from the flower seller';
    if (this.ready(foot)) return `Float a diya${keys ? ' (E)' : ''}: ${this.lit} of ${LAMPS} on the water`;
    return this.far(me) > GHAT ? 'Take them to the aarti ghat' : foot ? 'Walk down the steps into the water' : `Get off${keys ? ' (F)' : ''} and walk down to the water`;
  }
}
