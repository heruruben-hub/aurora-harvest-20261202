// Aurora Harvest — entry point: the game loop, screen flow and the ?shot=
// screenshot modes. Real play runs on requestAnimationFrame with a fixed
// 1/60 s simulation step; screenshot modes first stage a scene with the
// autopilot, then keep playing it live so a screenshot after a few seconds
// shows a real, moving game.

import { FIELD, STEP } from './config.js';
import { createInput } from './input.js';
import { isMuted, sfx, toggleMute } from './audio.js';
import { EVENT_BLAST, EVENT_CATCH, EVENT_COMET, EVENT_DROP, EVENT_HURT, EVENT_OVER, EVENT_WAVE, createWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE, draw } from './render.js';
import { autopilot, autopilotFire, stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isFinite(seedParam) ? seedParam : (Math.random() * 0xffffffff) >>> 0;

const input = createInput(canvas);
const world = createWorld(seed);
const state = world.state;

let screen = SCREEN_TITLE;
let best = 0;
let shotMode = shotName !== null;
let scale = 1;

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
}
window.addEventListener('resize', resize);
resize();

function playSounds(events) {
  if (events & EVENT_CATCH) sfx.catch(state.combo);
  if (events & EVENT_COMET) sfx.comet();
  if (events & EVENT_BLAST) sfx.blast();
  if (events & EVENT_HURT) sfx.hurt();
  if (events & EVENT_DROP) sfx.drop();
  if (events & EVENT_WAVE) sfx.wave();
  if (events & EVENT_OVER) sfx.over();
}

function updateStatus() {
  const screenName = screen === SCREEN_TITLE
    ? 'title screen'
    : screen === SCREEN_PAUSE
      ? 'paused'
      : screen === SCREEN_OVER
        ? 'game over'
        : 'playing';
  statusEl.textContent = `Aurora Harvest — ${screenName}. Score ${state.score}. Wave ${state.wave}. Lives ${state.lives}. Combo x${Math.max(1, state.combo)}.`;
}

function restart() {
  world.reset();
  best = Math.max(best, state.score);
  sfx.start();
  screen = SCREEN_PLAY;
  updateStatus();
}

if (shotMode) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  best = staged.best;
  if (screen === SCREEN_OVER) best = state.score;
  updateStatus();
}

let last = performance.now();
let accumulator = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = Math.min(0.25, (now - last) / 1000);
  last = now;

  if (input.takeMute()) toggleMute();

  if (screen === SCREEN_TITLE) {
    if (input.takeStart()) {
      // The title scene is ambience only: a fresh world starts the real game.
      world.reset();
      sfx.start();
      screen = SCREEN_PLAY;
      updateStatus();
    }
  } else if (screen === SCREEN_PLAY) {
    if (input.takePause()) {
      screen = SCREEN_PAUSE;
      updateStatus();
    }
  } else if (screen === SCREEN_PAUSE) {
    if (input.takePause() || input.takeStart()) {
      screen = SCREEN_PLAY;
      updateStatus();
    }
  } else if (screen === SCREEN_OVER) {
    if (input.takeRestart() || input.takeStart()) restart();
  }

  accumulator += elapsed;
  while (accumulator >= STEP) {
    accumulator -= STEP;
    if (screen === SCREEN_TITLE) {
      // The title drifts: shards fall behind the overlay as ambience.
      world.step(STEP, 0, false);
      if (state.over) world.reset();
    } else if (screen === SCREEN_PLAY) {
      let move;
      let firing;
      if (shotMode) {
        move = autopilot(state, 0.7);
        firing = autopilotFire(state);
      } else {
        move = input.moveDirection();
        const mouseX = input.mouseX();
        if (move === 0 && mouseX !== null) {
          const centre = state.player.x + state.player.width / 2;
          const canvasX = (mouseX / canvas.width) * FIELD.width;
          move = canvasX > centre + 6 ? 1 : canvasX < centre - 6 ? -1 : 0;
        }
        firing = input.takeFire() || input.mouseHeld();
      }
      const events = world.step(STEP, move, firing);
      playSounds(events);
      if (events & EVENT_OVER) {
        best = Math.max(best, state.score);
        screen = SCREEN_OVER;
        updateStatus();
      } else if (events & (EVENT_CATCH | EVENT_COMET | EVENT_BLAST | EVENT_WAVE | EVENT_HURT)) {
        updateStatus();
      }
    }
  }

  // Draw the logical field centred, letterboxed, at the window's scale.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#050514';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const offsetX = (canvas.width - FIELD.width * scale) / 2;
  const offsetY = (canvas.height - FIELD.height * scale) / 2;
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  draw(ctx, state, screen, best, isMuted());
}

updateStatus();
requestAnimationFrame(frame);
