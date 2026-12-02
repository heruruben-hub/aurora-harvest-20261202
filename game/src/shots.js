// Aurora Harvest — the screenshot scenes behind ?shot=start|play|wave|end.
// Each one plays the real rules forward from a fresh world for a fixed
// number of steps, steered by a simple autopilot (chase the lowest shard or
// comet, keep clear of mines, fire when a mine lines up above the skiff),
// so the frame is what a real game looks like and the same seed always
// gives the same frame.

import { FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { KIND_MINE } from './entities.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const WAVE_TARGET = 4;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/**
 * How far ahead, in seconds, the autopilot checks each way it could move:
 * the play scene's pilot looks well ahead and keeps its lives; the end
 * scene's looks only a moment ahead, so it is caught out once the mines
 * speed up, as a hurried player is.
 */
const HORIZON_PLAY = 0.7;
const HORIZON_END = 0.25;
/** Extra room, each side, it keeps between the skiff and a mine. */
const MARGIN = 12;

/** Seconds until moving in `direction` runs the skiff into a mine; Infinity when it never does. */
function timeToHit(state, direction, horizon) {
  const player = state.player;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.width - player.width, Math.max(0, player.x + direction * 520 * t));
    for (const item of state.falling) {
      if (item.kind !== KIND_MINE) continue;
      const y = item.y + item.speed * t;
      if (y + item.radius > player.y && y - item.radius < player.y + player.height
        && item.x < x + player.width + MARGIN && item.x + item.radius > x - MARGIN) return t;
    }
  }
  return Infinity;
}

/** Of the safe ways to move, the one toward the lowest shard or comet; else the one hit last.
 * A careless pilot chases shards and never dodges — how the end scene loses. */
export function autopilot(state, horizon, careless = false) {
  const player = state.player;
  let target = null;
  for (const item of state.falling) {
    if (item.kind === KIND_MINE) continue;
    if (target === null || item.y > target.y) target = item;
  }
  const aim = target === null ? FIELD.width / 2 : target.x;
  const centre = player.x + player.width / 2;
  const wanted = aim > centre + 8 ? 1 : aim < centre - 8 ? -1 : 0;
  if (careless) return wanted;
  let best = wanted;
  let bestTime = timeToHit(state, wanted, horizon);
  for (const direction of [0, -1, 1]) {
    if (bestTime === Infinity) break;
    const time = timeToHit(state, direction, horizon);
    if (time > bestTime) {
      bestTime = time;
      best = direction;
    }
  }
  return best;
}

/** True when a mine sits above the skiff and a bolt could reach it. */
export function autopilotFire(state) {
  const centre = state.player.x + state.player.width / 2;
  for (const item of state.falling) {
    if (item.kind !== KIND_MINE) continue;
    if (Math.abs(item.x - centre) < 26 && item.y < state.player.y - 30) return true;
  }
  return false;
}

/**
 * Set `world` to the named scene (start, play, wave or end; any other name
 * is start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name !== 'play' && name !== 'wave' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, 0, false);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'wave') {
    let steps = 0;
    const limit = 240 / STEP;
    while (state.wave < WAVE_TARGET && steps < limit) {
      if (world.step(STEP, autopilot(state, HORIZON_PLAY), autopilotFire(state)) & EVENT_OVER) break;
      steps += 1;
    }
    for (let i = 0; i < 5 / STEP; i += 1) {
      if (world.step(STEP, autopilot(state, HORIZON_PLAY), autopilotFire(state)) & EVENT_OVER) break;
    }
    return { screen: state.over ? SCREEN_OVER : SCREEN_PLAY, best: state.score };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  // The end scene's pilot is careless: it chases shards, never dodges mines
  // and never fires, so the mines catch it like they catch a hurried player.
  const careless = name === 'end';
  for (let i = 0; i < limit / STEP; i += 1) {
    if (world.step(STEP, autopilot(state, horizon, careless), careless ? false : autopilotFire(state)) & EVENT_OVER) break;
  }
  const over = state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: state.score };
}
