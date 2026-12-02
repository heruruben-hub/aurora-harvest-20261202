// Aurora Harvest — all sound is synthesised with WebAudio. No audio files,
// no network: a handful of tiny oscillators and noise bursts, one per event.

let ctx = null;
let muted = false;

function audio() {
  if (ctx === null) {
    const AC = window.AudioContext ?? window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** A short tone that slides from `from` Hz to `to` Hz. */
function tone(from, to, seconds, type, volume, delay = 0) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const start = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + seconds);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain).connect(ac.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

/** A burst of filtered noise, for explosions and impacts. */
function noise(seconds, volume, frequency) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const start = ac.currentTime;
  const length = Math.max(1, Math.floor(ac.sampleRate * seconds));
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ac.createBufferSource();
  source.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = frequency;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  source.connect(filter).connect(gain).connect(ac.destination);
  source.start(start);
}

export const sfx = {
  /** Game start: a quick rising two-note jingle. */
  start() {
    tone(523, 523, 0.09, 'triangle', 0.14);
    tone(784, 784, 0.14, 'triangle', 0.14, 0.08);
  },
  /** A caught shard: pitch climbs with the combo so streaks sound rewarding. */
  catch(combo) {
    const base = 520 + Math.min(combo, 5) * 70;
    tone(base, base * 1.6, 0.12, 'sine', 0.16);
  },
  /** A golden comet: a bright two-note chime. */
  comet() {
    tone(880, 1320, 0.16, 'triangle', 0.2);
    tone(1320, 1760, 0.2, 'sine', 0.12, 0.07);
  },
  /** Firing a bolt: a short downward zap. */
  shoot() {
    tone(720, 190, 0.09, 'square', 0.07);
  },
  /** A mine bursting: noise plus a low thump. */
  blast() {
    noise(0.28, 0.22, 900);
    tone(160, 45, 0.25, 'sine', 0.2);
  },
  /** A mine hitting the skiff: a harsh hit. */
  hurt() {
    noise(0.3, 0.25, 500);
    tone(220, 55, 0.35, 'sawtooth', 0.16);
  },
  /** A dropped shard breaking the combo: a sad falling note. */
  drop() {
    tone(320, 140, 0.22, 'triangle', 0.1);
  },
  /** A new wave: a rising three-note fanfare. */
  wave() {
    tone(440, 440, 0.1, 'triangle', 0.14);
    tone(554, 554, 0.1, 'triangle', 0.14, 0.09);
    tone(659, 880, 0.18, 'triangle', 0.16, 0.18);
  },
  /** Game over: three slow descending notes. */
  over() {
    tone(392, 392, 0.25, 'triangle', 0.16);
    tone(311, 311, 0.25, 'triangle', 0.16, 0.24);
    tone(233, 175, 0.5, 'triangle', 0.16, 0.48);
  },
};

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
