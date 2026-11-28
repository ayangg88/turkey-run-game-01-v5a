// All sound is synthesised with WebAudio — no audio files, no network.
// A soft hoot warns when the farmer turns, a heartbeat thumps while the
// spotted meter is high, grass rustles under a dash, and short jingles mark
// a key, a catch and an escape. Everything is quiet until the player first
// interacts, because browsers block audio before that.
let ctx = null;
let master = null;
let muted = false;
let heartTimer = 0;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  ctx = new AudioContext();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, vol, filterFreq) {
  if (!ctx || muted) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start();
}

export function playHoot() {
  tone(620, 0.16, 'sine', 0.16);
  tone(470, 0.28, 'sine', 0.16, 0.18);
}

export function playBark() {
  tone(180, 0.09, 'square', 0.10, 0, 120);
  tone(170, 0.09, 'square', 0.09, 0.11, 110);
}

export function playRustle() {
  noiseBurst(0.18, 0.14, 2400);
}

export function playPickup() {
  tone(880, 0.09, 'triangle', 0.16);
  tone(1318, 0.14, 'triangle', 0.14, 0.08);
}

export function playKey() {
  tone(523, 0.1, 'triangle', 0.18);
  tone(659, 0.1, 'triangle', 0.18, 0.09);
  tone(784, 0.2, 'triangle', 0.18, 0.18);
}

export function playCaught() {
  tone(220, 0.35, 'sawtooth', 0.16, 0, 110);
  tone(165, 0.5, 'sawtooth', 0.14, 0.18, 82);
}

export function playEscape() {
  [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.18, i * 0.11));
}

export function playClick() {
  tone(700, 0.05, 'square', 0.08);
}

// Two low thumps, called from the game loop while the spotted meter is
// over 70. The gap between beats shrinks as the meter climbs.
export function updateHeartbeat(dt, meter) {
  if (!ctx || muted || meter < 70) {
    heartTimer = 0;
    return;
  }
  heartTimer -= dt;
  if (heartTimer > 0) return;
  const gap = 0.85 - (meter - 70) / 30 * 0.4;
  heartTimer = Math.max(0.38, gap);
  tone(72, 0.12, 'sine', 0.5);
  tone(60, 0.14, 'sine', 0.42, 0.14);
}
