// Tiny WebAudio synth: no audio files, everything is generated oscillators + noise.
// Sounds are created lazily on the first user gesture so the browser never blocks us.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted || !ensure()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.1, freq = 900, delay = 0) {
  if (muted || !ensure()) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t0);
}

export const sfx = {
  select() { tone(660, 0.07, 'triangle', 0.06); },
  move() { noise(0.16, 0.05, 500); tone(220, 0.14, 'sine', 0.04, 330); },
  hit() { noise(0.12, 0.16, 1400); tone(160, 0.16, 'square', 0.07, 70); },
  crit() { noise(0.2, 0.2, 2000); tone(880, 0.22, 'triangle', 0.1, 1320); tone(1320, 0.3, 'sine', 0.08, 1760, 0.06); },
  heal() { tone(523, 0.25, 'sine', 0.08); tone(784, 0.35, 'sine', 0.08, null, 0.1); },
  die() { tone(320, 0.4, 'sawtooth', 0.07, 60); noise(0.3, 0.08, 700); },
  tide() { noise(0.9, 0.14, 420); tone(98, 0.9, 'sine', 0.1, 65); },
  turn() { tone(440, 0.12, 'triangle', 0.07); tone(587, 0.16, 'triangle', 0.07, null, 0.09); },
  deny() { tone(180, 0.12, 'square', 0.05, 140); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.4, 'triangle', 0.1, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.45, 'triangle', 0.09, null, i * 0.16)); },
};
