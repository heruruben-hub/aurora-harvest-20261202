// Aurora Harvest — everything drawn on one canvas: the aurora sky, the neon
// reef at the bottom, the skiff, the falling things, the HUD and the
// title / pause / game-over overlays. No images: every sprite is drawn.

import { FIELD, SKIFF } from './config.js';
import { KIND_COMET, KIND_MINE } from './entities.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

const STARS = [];
for (let i = 0; i < 90; i += 1) {
  STARS.push({
    x: ((i * 137.5) % FIELD.width) / FIELD.width,
    y: ((i * 89.3) % (FIELD.height * 0.55)) / FIELD.height,
    r: 0.6 + ((i * 7) % 10) / 12,
    twinkle: (i * 13) % 7,
  });
}

function auroraSky(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  sky.addColorStop(0, '#070718');
  sky.addColorStop(0.55, '#0d1030');
  sky.addColorStop(1, '#131b3d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Slow aurora ribbons: wide translucent bands that drift with time.
  // Drawn blurred so their edges melt into the sky instead of cutting a
  // hard horizontal line across the screen.
  const ribbons = [
    { hue: 168, y: 90, amp: 46, speed: 0.11, alpha: 0.16 },
    { hue: 288, y: 170, amp: 60, speed: 0.07, alpha: 0.12 },
    { hue: 195, y: 40, amp: 34, speed: 0.16, alpha: 0.1 },
  ];
  ctx.save();
  ctx.filter = 'blur(22px)';
  for (const ribbon of ribbons) {
    ctx.beginPath();
    ctx.moveTo(0, ribbon.y);
    for (let x = 0; x <= FIELD.width; x += 24) {
      const y = ribbon.y
        + Math.sin(x * 0.006 + time * ribbon.speed) * ribbon.amp
        + Math.sin(x * 0.013 - time * ribbon.speed * 0.7) * 18;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(FIELD.width, ribbon.y + 130);
    ctx.lineTo(0, ribbon.y + 130);
    ctx.closePath();
    ctx.fillStyle = `hsla(${ribbon.hue}, 90%, 62%, ${ribbon.alpha})`;
    ctx.fill();
  }
  ctx.restore();

  for (const star of STARS) {
    const glow = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.9 + star.twinkle));
    ctx.fillStyle = `rgba(255, 255, 255, ${0.55 * glow})`;
    ctx.beginPath();
    ctx.arc(star.x * FIELD.width, star.y * FIELD.height, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function reef(ctx, time) {
  // Jagged neon reef along the bottom, with soft glow and drifting spores.
  ctx.beginPath();
  ctx.moveTo(0, FIELD.height);
  for (let x = 0; x <= FIELD.width; x += 48) {
    const h = 26 + 18 * Math.abs(Math.sin(x * 0.021 + 1.3)) + 8 * Math.sin(x * 0.05);
    ctx.lineTo(x, FIELD.height - h);
  }
  ctx.lineTo(FIELD.width, FIELD.height);
  ctx.closePath();
  ctx.fillStyle = '#0a1f33';
  ctx.fill();
  ctx.strokeStyle = 'rgba(64, 224, 208, 0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();

  for (let i = 0; i < 14; i += 1) {
    const x = ((i * 173) % FIELD.width) + Math.sin(time * 0.4 + i) * 8;
    const y = FIELD.height - 30 - ((i * 37) % 70) + Math.cos(time * 0.3 + i * 2) * 4;
    ctx.fillStyle = `rgba(125, 249, 255, ${0.25 + 0.2 * Math.sin(time + i)})`;
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSkiff(ctx, player, time) {
  const x = player.x;
  const y = player.y + Math.sin(time * 2.4) * 1.5;
  ctx.save();
  ctx.translate(x + player.width / 2, y + player.height / 2);
  // Hull.
  ctx.fillStyle = '#1b2a4a';
  ctx.strokeStyle = '#7df9ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-48, 6);
  ctx.lineTo(-30, -10);
  ctx.lineTo(30, -10);
  ctx.lineTo(48, 6);
  ctx.lineTo(36, 12);
  ctx.lineTo(-36, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Cockpit dome.
  ctx.fillStyle = '#b8fff4';
  ctx.beginPath();
  ctx.arc(0, -8, 11, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = 'rgba(125, 249, 255, 0.35)';
  ctx.beginPath();
  ctx.arc(0, -8, 15, Math.PI, 0);
  ctx.fill();
  // Engine glow.
  const flicker = 0.6 + 0.4 * Math.sin(time * 18);
  ctx.fillStyle = `rgba(255, 170, 60, ${0.75 * flicker})`;
  ctx.beginPath();
  ctx.moveTo(-16, 12);
  ctx.lineTo(0, 12 + 12 * flicker);
  ctx.lineTo(16, 12);
  ctx.closePath();
  ctx.fill();
  // Catch net arc above the hull.
  ctx.strokeStyle = 'rgba(125, 249, 255, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -10, 34, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.restore();
}

function drawFalling(ctx, item) {
  ctx.save();
  ctx.translate(item.x, item.y);
  if (item.kind === KIND_MINE) {
    ctx.rotate(item.angle * 0.4);
    ctx.fillStyle = '#2a0e1e';
    ctx.strokeStyle = '#ff5d7a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Spikes.
    ctx.strokeStyle = '#ff5d7a';
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * item.radius, Math.sin(a) * item.radius);
      ctx.lineTo(Math.cos(a) * (item.radius + 7), Math.sin(a) * (item.radius + 7));
      ctx.stroke();
    }
    // Blinking core.
    const blink = 0.5 + 0.5 * Math.sin(item.born * 6);
    ctx.fillStyle = `rgba(255, 93, 122, ${0.5 + 0.5 * blink})`;
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.kind === KIND_COMET) {
    // Golden comet: glowing tail behind a bright head.
    const grad = ctx.createLinearGradient(0, -item.radius * 3, 0, item.radius);
    grad.addColorStop(0, 'rgba(255, 211, 77, 0)');
    grad.addColorStop(1, 'rgba(255, 211, 77, 0.85)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-item.radius * 0.7, -item.radius * 3);
    ctx.lineTo(item.radius * 0.7, -item.radius * 3);
    ctx.lineTo(0, item.radius);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe9a3';
    ctx.beginPath();
    ctx.arc(0, 0, item.radius * 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff7d6';
    ctx.beginPath();
    ctx.arc(0, 0, item.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Star shard: a four-pointed cyan star.
    ctx.rotate(item.angle);
    ctx.fillStyle = '#7df9ff';
    ctx.shadowColor = '#7df9ff';
    ctx.shadowBlur = 12;
    const r = item.radius;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(2.5, -2.5, r, 0);
    ctx.quadraticCurveTo(2.5, 2.5, 0, r);
    ctx.quadraticCurveTo(-2.5, 2.5, -r, 0);
    ctx.quadraticCurveTo(-2.5, -2.5, 0, -r);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#eaffff';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBolt(ctx, bolt) {
  ctx.fillStyle = '#ffe066';
  ctx.shadowColor = '#ffb347';
  ctx.shadowBlur = 8;
  ctx.fillRect(bolt.x, bolt.y, bolt.width, bolt.height);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff8d0';
  ctx.fillRect(bolt.x + 1, bolt.y, bolt.width - 2, bolt.height * 0.55);
}

function drawSparks(ctx, sparks) {
  for (const p of sparks) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, state, muted) {
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#eaffff';
  ctx.font = 'bold 26px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE ${String(state.score).padStart(6, '0')}`, 18, 14);
  ctx.font = 'bold 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = state.combo > 1 ? '#ffd34d' : '#9fd8e8';
  ctx.fillText(state.combo > 1 ? `COMBO x${state.combo}` : 'COMBO x1', 18, 48);
  ctx.fillStyle = '#eaffff';
  ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`WAVE ${state.wave}`, FIELD.width / 2, 16);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ff8fa3';
  ctx.font = 'bold 22px "Segoe UI", system-ui, sans-serif';
  let hearts = '';
  for (let i = 0; i < state.lives; i += 1) hearts += '♥ ';
  ctx.fillText(hearts.trim() || '—', FIELD.width - 18, 14);
  ctx.fillStyle = '#9fd8e8';
  ctx.font = '15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(muted ? 'M muted' : 'M sound on', FIELD.width - 18, 46);
  ctx.textAlign = 'left';
}

function overlay(ctx, lines, accent) {
  ctx.fillStyle = 'rgba(4, 6, 20, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let y = FIELD.height / 2 - (lines.length - 1) * 34;
  for (const line of lines) {
    ctx.fillStyle = line.colour ?? '#eaffff';
    ctx.font = line.font;
    ctx.fillText(line.text, FIELD.width / 2, y);
    y += line.big ? 62 : 40;
  }
  if (accent) {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, FIELD.width - 56, FIELD.height - 56);
  }
}

const BIG = 'bold 54px "Segoe UI", system-ui, sans-serif';
const MID = 'bold 24px "Segoe UI", system-ui, sans-serif';
const SMALL = '19px "Segoe UI", system-ui, sans-serif';

/** Draw the whole scene for `screen` over the world state. */
export function draw(ctx, state, screen, best, muted) {
  ctx.save();
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  auroraSky(ctx, state.time);
  reef(ctx, state.time);

  for (const item of state.falling) drawFalling(ctx, item);
  for (const bolt of state.bolts) drawBolt(ctx, bolt);
  drawSparks(ctx, state.sparks);
  if (screen !== SCREEN_OVER) drawSkiff(ctx, state.player, state.time);

  if (screen === SCREEN_PLAY || screen === SCREEN_PAUSE) drawHud(ctx, state, muted);

  if (screen === SCREEN_TITLE) {
    overlay(ctx, [
      { text: 'AURORA HARVEST', font: BIG, colour: '#7df9ff', big: true },
      { text: 'Pilot the salvage skiff along the neon reef', font: MID },
      { text: 'Catch star shards +10 · golden comets +50 · blast void mines +25', font: SMALL },
      { text: 'A mine that touches the skiff costs a life — you have 3', font: SMALL },
      { text: 'Move: mouse or ← → / A D · Fire: click or Space · P pause · M mute', font: SMALL },
      { text: 'Click or press Enter to play', font: MID, colour: '#ffd34d' },
    ], '#7df9ff');
  } else if (screen === SCREEN_PAUSE) {
    overlay(ctx, [
      { text: 'PAUSED', font: BIG, colour: '#ffd34d', big: true },
      { text: 'Press P or click to keep harvesting', font: MID },
    ], '#ffd34d');
  } else if (screen === SCREEN_OVER) {
    overlay(ctx, [
      { text: 'GAME OVER', font: BIG, colour: '#ff5d7a', big: true },
      { text: `FINAL SCORE ${state.score}`, font: MID },
      { text: `WAVE ${state.wave} · ${state.shardsCaught} shards · ${state.cometsCaught} comets · ${state.minesBlasted} mines blasted`, font: SMALL },
      { text: `Best combo x${state.bestCombo}${best > 0 ? ` · Best score ${best}` : ''}`, font: SMALL },
      { text: 'Press R or click to play again', font: MID, colour: '#ffd34d' },
    ], '#ff5d7a');
  }
  ctx.restore();
}
