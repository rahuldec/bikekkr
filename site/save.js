// What the player has earned: coins, best times and things bought. Kept in this browser only. No graphics here, so test.mjs can run it in Node.
export const SHOP = [                                          // id, name, price
  ['flag', 'Saffron flag', 100]];
const REFUND = { white: 60, blue: 60, gold: 150 };              // paints for the car the game no longer has: the coins come back
const KEY = 'bikekkr', count = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;

export class Purse {
  constructor(store) {
    this.store = store; let old = {}; try { old = JSON.parse(store.getItem(KEY)) ?? {}; } catch { /* nothing saved, or not readable: start fresh */ }
    const known = id => SHOP.some(([i]) => i === id); this.coins = count(old.coins); this.best = {}; for (const [k, v] of Object.entries(old.best ?? {})) if (/^\w{1,12}$/.test(k) && count(v)) this.best[k] = count(v);
    this.owned = new Set(Array.isArray(old.owned) ? old.owned.filter(known) : []); this.flag = !!old.flag && this.owned.has('flag');
    const back = Array.isArray(old.owned) ? [...new Set(old.owned)].reduce((n, id) => n + (Object.hasOwn(REFUND, id) ? REFUND[id] : 0), 0) : 0; if (back) this.earn(back);
  }
  keep() { try { this.store.setItem(KEY, JSON.stringify({ coins: this.coins, best: this.best, owned: [...this.owned], flag: this.flag })); } catch { /* private window or full: it lasts until the page closes */ } }
  earn(n) { this.coins += n; this.keep(); return n; }
  spend(n) { if (this.coins < n) return false; this.coins -= n; this.keep(); return true; }
  // a mission done in so many seconds; true when that beats the old time
  beat(key, seconds) { const t = Math.max(1, Math.ceil(seconds)), better = !this.best[key] || t < this.best[key]; if (better) { this.best[key] = t; this.keep(); } return better; }
  take(id) {                                                  // buys it, or puts on or takes off what is owned; false when there are too few coins
    const [, , price] = SHOP.find(([i]) => i === id); if (!this.owned.has(id)) { if (this.coins < price) return false; this.coins -= price; this.owned.add(id); this.flag = true; } else this.flag = !this.flag;
    this.keep(); return true;
  }
}
export const clockText = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, 0)}`;
