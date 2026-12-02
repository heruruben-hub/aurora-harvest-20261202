// Aurora Harvest — tuning constants and small shared helpers.
// Everything the rest of the game needs to agree on lives here: the size of
// the play field, the skiff, the falling things, scoring and waves.

export const FIELD = { width: 960, height: 600 };

export const SKIFF = {
  width: 96,
  height: 26,
  speed: 520, // pixels per second
  y: FIELD.height - 54,
};

export const SHARD = {
  radius: 11,
  points: 10,
  fallMin: 95,
  fallMax: 165,
};

export const COMET = {
  radius: 14,
  points: 50,
  fallMin: 260,
  fallMax: 340,
  chance: 0.09, // share of spawns that are golden comets
};

export const MINE = {
  radius: 16,
  points: 25,
  fallMin: 70,
  fallMax: 120,
};

export const BOLT = {
  width: 5,
  height: 18,
  speed: 640,
  cooldown: 0.22, // seconds between shots
};

export const RULES = {
  lives: 3,
  catchesPerWave: 12,
  waveBonus: 100,
  maxCombo: 5,
  spawnStart: 0.85, // seconds between spawns at wave 1
  spawnFloor: 0.34, // fastest spawn gap, reached at high waves
  mineChanceStart: 0.16,
  mineChanceStep: 0.035,
  mineChanceMax: 0.42,
  speedStep: 0.09, // +9% fall speed per wave
};

export const STEP = 1 / 60; // fixed simulation step, seconds

export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

/** Deterministic RNG (mulberry32) so a ?seed= always replays the same game. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick a number in [low, high) from an rng. */
export function range(rng, low, high) {
  return low + rng() * (high - low);
}
