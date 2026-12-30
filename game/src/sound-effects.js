// Sound effects made in code with Web Audio: the granite rumble of a running stone (rising with its
// speed), the scratch of the brooms, the clack of a take-out, and the crowd on the ledges.
// Nothing plays until the first key press or click; M mutes.

let ctx = null;
let master = null;
let rumble = null;
let scratch = null;
let muted = false;

function noiseBuffer(seconds) {
  const b = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const d = b.getChannelData(0);
  let x = 0;
  for (let i = 0; i < d.length; i++) { x = (x * 1103515245 + 12345) >>> 0; d[i] = (x / 4294967296) * 2 - 1; }
  return b;
}

function loop(buffer, filterType, freq, q) {
  const src = ctx.createBufferSource();
  src.buffer = buffer; src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = filterType; f.frequency.value = freq; f.Q.value = q;
  const gain = ctx.createGain(); gain.gain.value = 0;
  src.connect(f).connect(gain).connect(master);
  src.start();
  return { gain, filter: f };
}

/** Start audio on the first user gesture. */
export function startSound() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.8;
  master.connect(ctx.destination);
  const n = noiseBuffer(2);
  rumble = loop(n, 'lowpass', 140, 1.2);
  scratch = loop(n, 'bandpass', 2400, 1.4);
  return ctx;
}

export function audioContext() { return ctx; }
export function audioOut() { return master; }

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.setTargetAtTime(muted ? 0 : 0.8, ctx.currentTime, 0.05);
  return muted;
}
export function isMuted() { return muted; }

/** Per frame: the running stone's speed (m/s) and whether the brooms are on it. */
export function updateStoneSound(speed, sweeping, t) {
  if (!ctx) return;
  const now = ctx.currentTime;
  rumble.gain.gain.setTargetAtTime(Math.min(0.5, speed * 0.16), now, 0.08);
  rumble.filter.frequency.setTargetAtTime(90 + speed * 60, now, 0.1);
  const stroke = sweeping ? 0.22 * (0.55 + 0.45 * Math.abs(Math.sin(t * 22))) : 0;
  scratch.gain.gain.setTargetAtTime(stroke, now, 0.02);
}

/** Granite on granite: a sharp click and a short hollow ring, louder for a harder hit. */
export function playContactClack(strength) {
  if (!ctx) return;
  const now = ctx.currentTime;
  const amp = Math.min(1, 0.25 + strength * 0.3);
  for (const [freq, decay] of [[1900, 0.05], [740, 0.16], [330, 0.22]]) {
    const o = ctx.createOscillator();
    o.type = 'triangle'; o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(amp * 0.5, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + decay);
    o.connect(g).connect(master);
    o.start(now); o.stop(now + decay + 0.02);
  }
}

/** The ledges cheer (or groan when `amount` is negative). */
export function playCrowd(amount) {
  if (!ctx) return;
  const now = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(2.2);
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass'; f.frequency.value = amount > 0 ? 900 : 380; f.Q.value = 0.8;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.001, now);
  g.gain.exponentialRampToValueAtTime(0.25 * Math.abs(amount), now + 0.35);
  g.gain.exponentialRampToValueAtTime(0.001, now + 2.0);
  src.connect(f).connect(g).connect(master);
  src.start(now);
}

/** A small wooden tick for menu choices and weight steps. */
export function playTick(high) {
  if (!ctx) return;
  const now = ctx.currentTime;
  const o = ctx.createOscillator();
  o.type = 'sine'; o.frequency.value = high ? 880 : 520;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.12, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
  o.connect(g).connect(master);
  o.start(now); o.stop(now + 0.08);
}
