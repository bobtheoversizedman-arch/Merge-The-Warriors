// Balance data for Merge the Warriors.
// Levels start at 1. Sizes and speeds are in world units.

export const UNIT_LEVELS = [
  { name: 'Squire',        hp: 34,  atk: 6,   range: 1.35, cooldown: 0.90, speed: 3.4, radius: 0.42, barY: 1.95, scale: 0.95, color: 0x6f8fbf, trim: 0xcfd8e3 },
  { name: 'Knight',        hp: 82,  atk: 14,  range: 1.45, cooldown: 0.90, speed: 3.2, radius: 0.50, barY: 2.35, scale: 1.02, color: 0x3f6fd8, trim: 0xffd166 },
  { name: 'Mage',          hp: 170, atk: 32,  range: 7.00, cooldown: 1.35, speed: 2.9, radius: 0.45, barY: 2.70, scale: 1.05, color: 0x8a5cd6, trim: 0xf2c94c, ranged: true },
  { name: 'Paladin',       hp: 380, atk: 72,  range: 1.60, cooldown: 0.85, speed: 3.1, radius: 0.55, barY: 3.00, scale: 1.18, color: 0xe0a93a, trim: 0xfff3c4 },
  { name: 'Dragon Knight', hp: 820, atk: 160, range: 1.75, cooldown: 0.80, speed: 3.3, radius: 0.62, barY: 3.35, scale: 1.32, color: 0xb3261e, trim: 0xffc857 },
];

export const ENEMY_KINDS = {
  goblin: { name: 'Goblin',  hpMul: 1.00, atkMul: 1.00, speed: 2.0,  radius: 0.45, range: 1.25, cooldown: 1.10, barY: 1.85, scale: 1.00 },
  orc:    { name: 'Orc',     hpMul: 1.15, atkMul: 1.10, speed: 1.7,  radius: 0.55, range: 1.30, cooldown: 1.15, barY: 2.20, scale: 1.12 },
  ogre:   { name: 'Ogre',    hpMul: 1.30, atkMul: 1.25, speed: 1.4,  radius: 0.70, range: 1.35, cooldown: 1.20, barY: 2.80, scale: 1.32 },
  boss:   { name: 'Warlord', hpMul: 5.00, atkMul: 1.80, speed: 1.15, radius: 1.05, range: 1.60, cooldown: 1.25, barY: 4.30, scale: 1.75 },
};

export const COLS = 4;
export const ROWS = 2;
export const SLOT_COUNT = COLS * ROWS;
export const MAX_LEVEL = UNIT_LEVELS.length;
export const START_GOLD = 20;
export const RECRUIT_BASE_COST = 10;
export const RECRUIT_COST_STEP = 4;

export function recruitCost(recruits) {
  return RECRUIT_BASE_COST + RECRUIT_COST_STEP * recruits;
}

export function waveReward(wave) {
  return 25 + 12 * wave;
}

export function enemyCount(wave) {
  return Math.min(3 + Math.floor(wave * 1.1), 10);
}

export function enemyHp(wave) {
  return Math.round(10 * Math.pow(1.24, wave - 1));
}

export function enemyAtk(wave) {
  return Math.round(2.0 * Math.pow(1.2, wave - 1) * 10) / 10;
}

export function isBossWave(wave) {
  return wave % 5 === 0;
}

export function enemyKind(wave) {
  return wave < 4 ? 'goblin' : wave < 8 ? 'orc' : 'ogre';
}
