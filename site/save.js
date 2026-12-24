// What the player has earned: coins, best times and things bought. Kept in this browser only. No graphics here, so test.mjs can run it in Node.
export const SHOP = [                                          // id, name, price, what it is; the first paint is what the Alto starts with
  ['red', 'Red Alto', 0, '#b01a20'], ['white', 'White Alto', 60, '#e9e9e4'], ['blue', 'Blue Alto', 60, '#1c4f9c'], ['gold', 'Golden Alto', 150, '#b98a2e'], ['flag', 'Saffron flag', 100, null]];
const KEY = 'bikekkr', count = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;

export class Purse {
  constructor(store) {
    this.store = store; let old = {}; try { old = JSON.parse(store.getItem(KEY)) ?? {}; } catch { /* nothing saved, or not readable: start fresh */ }
    const known = id => SHOP.some(([i]) => i === id); this.coins = count(old.coins); this.best = {}; for (const [k, v] of Object.entries(old.best ?? {})) if (/^\w{1,12}$/.test(k) && count(v)) this.best[k] = count(v);
    this.owned = new Set(['red', ...(Array.isArray(old.owned) ? old.owned.filter(known) : [])]); this.paint = this.owned.has(old.paint) && old.paint !== 'flag' ? old.paint : 'red'; this.flag = !!old.flag && this.owned.has('flag');
  }
  keep() { try { this.store.setItem(KEY, JSON.stringify({ coins: this.coins, best: this.best, owned: [...this.owned], paint: this.paint, flag: this.flag })); } catch { /* private window or full: it lasts until the page closes */ } }
  earn(n) { this.coins += n; this.keep(); return n; }
  // a mission done in so many seconds; true when that beats the old time
  beat(key, seconds) { const t = Math.max(1, Math.ceil(seconds)), better = !this.best[key] || t < this.best[key]; if (better) { this.best[key] = t; this.keep(); } return better; }
  take(id) {                                                  // buys it, or puts on what is already owned; false when there are too few coins
    const [, , price] = SHOP.find(([i]) => i === id); if (!this.owned.has(id)) { if (this.coins < price) return false; this.coins -= price; this.owned.add(id); if (id === 'flag') this.flag = true; } else if (id === 'flag') this.flag = !this.flag;
    if (id !== 'flag') this.paint = id; this.keep(); return true;
  }
}
export const clockText = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, 0)}`;
