// Aurora Harvest — the moving things: shards, comets, mines, bolts and the
// little sparks a catch or a blast leaves behind. Entities are plain
// objects; this module only creates them and moves them.

import { BOLT, COMET, FIELD, MINE, SHARD, range } from './config.js';

export const KIND_SHARD = 'shard';
export const KIND_COMET = 'comet';
export const KIND_MINE = 'mine';

/** A falling thing: a shard (+10), a golden comet (+50) or a void mine. */
export function spawnFalling(kind, rng, speedScale) {
  const isComet = kind === KIND_COMET;
  const isMine = kind === KIND_MINE;
  const radius = isComet ? COMET.radius : isMine ? MINE.radius : SHARD.radius;
  const fall = isComet
    ? range(rng, COMET.fallMin, COMET.fallMax)
    : isMine
      ? range(rng, MINE.fallMin, MINE.fallMax)
      : range(rng, SHARD.fallMin, SHARD.fallMax);
  return {
    kind,
    active: true,
    x: range(rng, radius + 8, FIELD.width - radius - 8),
    y: -radius * 2,
    radius,
    speed: fall * speedScale,
    // Comets wobble sideways as they fall; mines drift slowly, shards
    // wander just a little so a straight drop is never quite straight.
    sway: isComet ? range(rng, 40, 90) : isMine ? range(rng, 8, 22) : range(rng, 4, 14),
    swayPhase: range(rng, 0, Math.PI * 2),
    spin: range(rng, -1.6, 1.6),
    angle: range(rng, 0, Math.PI * 2),
    born: 0,
  };
}

/** A bolt the skiff fires upward. */
export function spawnBolt(x, y) {
  return {
    active: true,
    x,
    y,
    width: BOLT.width,
    height: BOLT.height,
    speed: BOLT.speed,
  };
}

/** A short-lived spark for catches, blasts and hits. */
export function spawnSparks(list, x, y, colour, count, rng) {
  for (let i = 0; i < count; i += 1) {
    const angle = rng() * Math.PI * 2;
    const speed = range(rng, 40, 220);
    list.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 40,
      life: range(rng, 0.3, 0.7),
      maxLife: 0.7,
      size: range(rng, 2, 5),
      colour,
    });
  }
  if (list.length > 220) list.splice(0, list.length - 220);
}

/** Move a falling thing one step; returns false once it has left the field. */
export function stepFalling(item, dt) {
  item.born += dt;
  item.y += item.speed * dt;
  if (item.sway > 0) {
    item.x += Math.sin(item.born * 2.2 + item.swayPhase) * item.sway * dt;
  }
  item.angle += item.spin * dt;
  return item.y - item.radius < FIELD.height + 40;
}

/** Move a bolt one step; returns false once it has left the top. */
export function stepBolt(bolt, dt) {
  bolt.y -= bolt.speed * dt;
  return bolt.y + bolt.height > -20;
}

/** Move sparks one step, fading them out. */
export function stepSparks(list, dt) {
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const p = list[i];
    p.life -= dt;
    if (p.life <= 0) {
      list.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    p.vx *= 1 - 1.6 * dt;
  }
}
