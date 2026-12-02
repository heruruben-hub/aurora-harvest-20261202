// Aurora Harvest — the rules: spawning, waves, combo, scoring, collisions
// and lives. The world owns the whole game state; rendering only draws it.
// `step(dt, move, firing)` advances one fixed step and returns event flags
// so the caller can play the right sounds.

import { BOLT, COMET, FIELD, MINE, RULES, SHARD, SKIFF, clamp, makeRng, range } from './config.js';
import { KIND_COMET, KIND_MINE, KIND_SHARD, spawnBolt, spawnFalling, spawnSparks, stepBolt, stepFalling, stepSparks } from './entities.js';

export const EVENT_CATCH = 1;
export const EVENT_COMET = 2;
export const EVENT_BLAST = 4;
export const EVENT_HURT = 8;
export const EVENT_DROP = 16;
export const EVENT_WAVE = 32;
export const EVENT_OVER = 64;

export function createWorld(seed) {
  const rng = makeRng(seed >>> 0);
  const state = {
    score: 0,
    bestCombo: 0,
    combo: 0,
    wave: 1,
    catches: 0,
    lives: RULES.lives,
    shardsCaught: 0,
    cometsCaught: 0,
    minesBlasted: 0,
    time: 0,
    spawnIn: 0.6,
    cooldown: 0,
    player: { x: (FIELD.width - SKIFF.width) / 2, y: SKIFF.y, width: SKIFF.width, height: SKIFF.height },
    falling: [],
    bolts: [],
    sparks: [],
    over: false,
  };

  function speedScale() {
    return 1 + (state.wave - 1) * RULES.speedStep;
  }

  function spawnGap() {
    return Math.max(RULES.spawnFloor, RULES.spawnStart - (state.wave - 1) * 0.07);
  }

  function mineChance() {
    return Math.min(RULES.mineChanceMax, RULES.mineChanceStart + (state.wave - 1) * RULES.mineChanceStep);
  }

  function spawnOne() {
    const roll = rng();
    const kind = roll < mineChance() ? KIND_MINE : roll < mineChance() + COMET.chance ? KIND_COMET : KIND_SHARD;
    state.falling.push(spawnFalling(kind, rng, speedScale()));
  }

  function award(points) {
    const gained = points * Math.max(1, state.combo);
    state.score += gained;
    return gained;
  }

  function catchItem(item) {
    item.active = false;
    state.combo = Math.min(RULES.maxCombo, state.combo + 1);
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    state.catches += 1;
    if (item.kind === KIND_COMET) {
      state.cometsCaught += 1;
      award(COMET.points);
      spawnSparks(state.sparks, item.x, item.y, '#ffd34d', 18, rng);
      return EVENT_COMET;
    }
    state.shardsCaught += 1;
    award(SHARD.points);
    spawnSparks(state.sparks, item.x, item.y, '#7df9ff', 10, rng);
    return EVENT_CATCH;
  }

  function maybeWave() {
    if (state.catches > 0 && state.catches % RULES.catchesPerWave === 0) {
      state.wave += 1;
      state.score += RULES.waveBonus;
      return EVENT_WAVE;
    }
    return 0;
  }

  return {
    state,
    rng,

    reset() {
      const fresh = createWorld((rng() * 0xffffffff) >>> 0);
      // Keep the same rng stream going but take the fresh state's values.
      Object.assign(state, fresh.state, { player: fresh.state.player });
      state.falling = fresh.state.falling;
      state.bolts = fresh.state.bolts;
      state.sparks = fresh.state.sparks;
    },

    /** Advance the world one fixed step. `move` is -1/0/1, `firing` a bool. */
    step(dt, move, firing) {
      if (state.over) {
        stepSparks(state.sparks, dt);
        return 0;
      }
      let events = 0;
      state.time += dt;

      // --- the skiff ---
      const player = state.player;
      player.x = clamp(player.x + move * SKIFF.speed * dt, 0, FIELD.width - player.width);

      // --- firing ---
      state.cooldown -= dt;
      if (firing && state.cooldown <= 0) {
        state.cooldown = BOLT.cooldown;
        state.bolts.push(spawnBolt(player.x + player.width / 2 - BOLT.width / 2, player.y - BOLT.height));
      }

      // --- spawning ---
      state.spawnIn -= dt;
      if (state.spawnIn <= 0) {
        state.spawnIn = spawnGap() * range(rng, 0.75, 1.25);
        spawnOne();
      }

      // --- falling things ---
      for (let i = state.falling.length - 1; i >= 0; i -= 1) {
        const item = state.falling[i];
        if (!stepFalling(item, dt)) {
          state.falling.splice(i, 1);
          if (item.kind !== KIND_MINE) {
            if (state.combo > 0) events |= EVENT_DROP;
            state.combo = 0;
          }
          continue;
        }
        // Caught by the skiff's net (a generous band above the hull)?
        const caught = item.y + item.radius > player.y - 6
          && item.y - item.radius < player.y + player.height
          && item.x > player.x - 6
          && item.x < player.x + player.width + 6;
        if (!caught) continue;
        if (item.kind === KIND_MINE) {
          // A mine touching the skiff costs a life and clears the combo.
          item.active = false;
          state.falling.splice(i, 1);
          state.lives -= 1;
          state.combo = 0;
          spawnSparks(state.sparks, item.x, item.y, '#ff5d7a', 22, rng);
          events |= EVENT_HURT;
          if (state.lives <= 0) {
            state.over = true;
            events |= EVENT_OVER;
          }
          continue;
        }
        events |= catchItem(item);
        events |= maybeWave();
        state.falling.splice(i, 1);
      }

      // --- bolts vs mines ---
      for (let b = state.bolts.length - 1; b >= 0; b -= 1) {
        const bolt = state.bolts[b];
        if (!stepBolt(bolt, dt)) {
          state.bolts.splice(b, 1);
          continue;
        }
        for (let i = state.falling.length - 1; i >= 0; i -= 1) {
          const item = state.falling[i];
          if (item.kind !== KIND_MINE) continue;
          const hit = bolt.x < item.x + item.radius
            && bolt.x + bolt.width > item.x - item.radius
            && bolt.y < item.y + item.radius
            && bolt.y + bolt.height > item.y - item.radius;
          if (!hit) continue;
          state.falling.splice(i, 1);
          state.bolts.splice(b, 1);
          state.minesBlasted += 1;
          state.score += MINE.points;
          spawnSparks(state.sparks, item.x, item.y, '#ff9d5c', 16, rng);
          events |= EVENT_BLAST;
          break;
        }
      }

      stepSparks(state.sparks, dt);
      return events;
    },
  };
}
