// Music for the quarry at dusk, played low under the stones: a fiddle-like tune in D dorian over a
// drone of open fifths, written for this game and made in Web Audio. It waits for the sound to start
// on the first key or click, plays through the same master volume (so M mutes it too), and loops.

import { audioContext, audioOut } from './sound-effects.js';

const BEAT = 0.42; // seconds per beat: an unhurried reel
const MUSIC_LEVEL = 0.035; // low: under the stones' rumble and the crowd

// The tune: [semitones above D4, beats]. null is a rest. Two eight-bar strains, A then B.
const TUNE_A = [
  [0, 1], [3, 0.5], [5, 0.5], [7, 1], [10, 1], [9, 0.5], [7, 0.5], [5, 1], [3, 1],
  [5, 1], [7, 0.5], [9, 0.5], [10, 1.5], [null, 0.5], [12, 1], [10, 0.5], [9, 0.5], [7, 2],
  [0, 1], [3, 0.5], [5, 0.5], [7, 1], [12, 1], [10, 0.5], [9, 0.5], [7, 1], [5, 1],
  [3, 1], [5, 0.5], [3, 0.5], [0, 1], [-2, 1], [0, 3], [null, 1],
];
const TUNE_B = [
  [12, 1], [14, 0.5], [12, 0.5], [10, 1], [9, 1], [10, 1.5], [12, 0.5], [9, 2],
  [7, 1], [9, 0.5], [10, 0.5], [12, 1], [7, 1], [9, 1], [5, 1], [7, 2],
  [12, 1], [15, 0.5], [14, 0.5], [12, 1], [10, 1], [9, 1], [10, 0.5], [9, 0.5], [7, 1], [5, 1],
  [3, 1], [5, 0.5], [7, 0.5], [3, 1], [-2, 1], [0, 3], [null, 1],
];
// The drone under each bar: D, then C, then Bb, then back to D (semitones above D2)
const DRONE = [0, 0, -2, 0, 0, -4, -2, 0];

const hz = (semi, base) => base * Math.pow(2, semi / 12);

function playNote(ctx, out, t, freq, dur) {
  const osc = ctx.createOscillator();
  const vib = ctx.createOscillator();
  const vibGain = ctx.createGain();
  const env = ctx.createGain();
  const tone = ctx.createBiquadFilter();
  osc.type = 'sawtooth';
  osc.frequency.value = freq;
  vib.frequency.value = 5.2;
  vibGain.gain.value = freq * 0.006;
  vib.connect(vibGain).connect(osc.frequency);
  tone.type = 'lowpass';
  tone.frequency.value = 1800;
  tone.Q.value = 0.7;
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(MUSIC_LEVEL, t + 0.06);
  env.gain.setValueAtTime(MUSIC_LEVEL * 0.8, t + Math.max(0.07, dur - 0.08));
  env.gain.linearRampToValueAtTime(0, t + dur);
  osc.connect(tone).connect(env).connect(out);
  osc.start(t); vib.start(t);
  osc.stop(t + dur + 0.02); vib.stop(t + dur + 0.02);
}

function playDrone(ctx, out, t, root, dur) {
  for (const [semi, level] of [[root, 0.5], [root + 7, 0.35]]) {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = hz(semi, 73.42);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(MUSIC_LEVEL * level, t + 0.6);
    env.gain.setValueAtTime(MUSIC_LEVEL * level, t + dur - 0.5);
    env.gain.linearRampToValueAtTime(0, t + dur);
    osc.connect(env).connect(out);
    osc.start(t); osc.stop(t + dur + 0.05);
  }
}

/** Lay one pass of the tune (A, A, B, B) from time t; returns when it ends. */
function scheduleTune(ctx, out, t0) {
  let t = t0;
  for (const strain of [TUNE_A, TUNE_A, TUNE_B, TUNE_B]) {
    const start = t;
    for (const [semi, beats] of strain) {
      const dur = beats * BEAT;
      if (semi !== null) playNote(ctx, out, t, hz(semi, 293.66), dur * 0.95);
      t += dur;
    }
    const bar = (t - start) / DRONE.length;
    DRONE.forEach((root, i) => playDrone(ctx, out, start + i * bar, root, bar));
  }
  return t;
}

/** Start the music once the game's sound is running; it loops for as long as the page is open. */
export function startQuarryMusic() {
  let next = 0;
  const tick = () => {
    const ctx = audioContext();
    const out = audioOut();
    if (!ctx || !out) return;
    if (next === 0) next = ctx.currentTime + 1.5;
    // Keep one pass of the tune scheduled ahead of the clock
    if (next - ctx.currentTime < 8) next = scheduleTune(ctx, out, next);
  };
  setInterval(tick, 1000);
}

if (typeof window !== 'undefined' && !new URLSearchParams(location.search).has('shot')) startQuarryMusic();
