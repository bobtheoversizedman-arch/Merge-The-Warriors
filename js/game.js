// Game rules and state. No rendering code here.

import {
  UNIT_LEVELS, MAX_LEVEL, SLOT_COUNT, START_GOLD,
  recruitCost, waveReward,
} from './config.js';

const SAVE_KEY = 'merge-the-warriors-v1';

export class Game {
  constructor(storage = null) {
    this.storage = storage;
    this.gold = START_GOLD;
    this.wave = 1;
    this.bestWave = 1;
    this.recruits = 0;
    this.nextId = 1;
    this.slots = new Array(SLOT_COUNT).fill(null); // each slot: null or { id, level }
    this.load();
  }

  get cost() {
    return recruitCost(this.recruits);
  }

  freeSlot() {
    return this.slots.indexOf(null);
  }

  unitCount() {
    return this.slots.filter(Boolean).length;
  }

  recruit() {
    const cost = this.cost;
    if (this.gold < cost) return { ok: false, reason: 'gold', cost };
    const slot = this.freeSlot();
    if (slot === -1) return { ok: false, reason: 'full', cost };
    this.gold -= cost;
    this.recruits += 1;
    this.slots[slot] = { id: this.nextId++, level: 1 };
    this.save();
    return { ok: true, slot, cost };
  }

  // Drag one slot onto another slot.
  // Empty target: move. Same level: merge to next level. Other: swap.
  transfer(from, to) {
    const a = this.slots[from];
    if (from === to || !a) return { ok: false };
    const b = this.slots[to];
    if (!b) {
      this.slots[to] = a;
      this.slots[from] = null;
      this.save();
      return { ok: true, type: 'move' };
    }
    if (b.level === a.level && a.level < MAX_LEVEL) {
      const level = a.level + 1;
      this.slots[to] = { id: this.nextId++, level };
      this.slots[from] = null;
      this.save();
      return { ok: true, type: 'merge', level, name: UNIT_LEVELS[level - 1].name };
    }
    this.slots[to] = a;
    this.slots[from] = b;
    this.save();
    return { ok: true, type: 'swap' };
  }

  victory() {
    const cleared = this.wave;
    const reward = waveReward(cleared);
    this.gold += reward;
    this.wave += 1;
    this.bestWave = Math.max(this.bestWave, this.wave);
    this.save();
    return { cleared, reward, next: this.wave };
  }

  defeat() {
    this.save();
  }

  reset() {
    this.gold = START_GOLD;
    this.wave = 1;
    this.bestWave = 1;
    this.recruits = 0;
    this.nextId = 1;
    this.slots = new Array(SLOT_COUNT).fill(null);
    this.save();
  }

  save() {
    if (!this.storage) return;
    try {
      this.storage.setItem(SAVE_KEY, JSON.stringify({
        gold: this.gold,
        wave: this.wave,
        bestWave: this.bestWave,
        recruits: this.recruits,
        slots: this.slots.map((s) => (s ? s.level : 0)),
      }));
    } catch (e) {
      // Storage can fail in private mode. The game still works.
    }
  }

  load() {
    if (!this.storage) return;
    try {
      const raw = this.storage.getItem(SAVE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (!data || typeof data !== 'object') return;

      const gold = Number(data.gold);
      const wave = Number(data.wave);
      const recruits = Number(data.recruits);
      if (Number.isFinite(gold) && gold >= 0) this.gold = Math.floor(gold);
      if (Number.isInteger(wave) && wave >= 1) this.wave = wave;
      if (Number.isInteger(data.bestWave) && data.bestWave >= 1) {
        this.bestWave = Math.max(data.bestWave, this.wave);
      }
      if (Number.isInteger(recruits) && recruits >= 0) this.recruits = recruits;

      if (Array.isArray(data.slots)) {
        this.slots = new Array(SLOT_COUNT).fill(null);
        data.slots.slice(0, SLOT_COUNT).forEach((lv, i) => {
          const level = Number(lv);
          if (Number.isInteger(level) && level >= 1 && level <= MAX_LEVEL) {
            this.slots[i] = { id: this.nextId++, level };
          }
        });
      }
    } catch (e) {
      // Broken save: keep the starting state.
    }
  }
}
