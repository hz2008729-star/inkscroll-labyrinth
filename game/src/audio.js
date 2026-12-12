// Synthesized ink-and-bronze sounds: brush ticks, seal chimes, gate clunks.
// No audio files, no network — everything is oscillators and noise.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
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
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, gain = 0.08, delay = 0) {
  if (muted || !ensure()) return;
  const t0 = ctx.currentTime + delay;
  const buffer = ctx.createBuffer(1, Math.max(1, ctx.sampleRate * dur), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 900;
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t0);
}

export function playEvent(kind) {
  switch (kind) {
    case 'scrap': tone(880, 0.09, 'triangle', 0.07, 1320); break;
    case 'key': tone(659, 0.16, 'sine', 0.14); tone(988, 0.22, 'sine', 0.14, null, 0.09); tone(1319, 0.3, 'sine', 0.12, null, 0.18); break;
    case 'hourglass': tone(523, 0.14, 'triangle', 0.1, 784); break;
    case 'lamp': tone(440, 0.25, 'sine', 0.1, 660); break;
    case 'talisman': tone(740, 0.12, 'triangle', 0.09); tone(1108, 0.18, 'triangle', 0.09, null, 0.07); break;
    case 'gate': noiseBurst(0.18, 0.16); tone(98, 0.28, 'square', 0.08, 65); break;
    case 'portal': tone(300, 0.35, 'sine', 0.12, 1200); break;
    case 'hurt': tone(220, 0.25, 'sawtooth', 0.12, 110); noiseBurst(0.12, 0.1); break;
    case 'freeze': tone(1568, 0.4, 'sine', 0.1, 2093); break;
    case 'compass': tone(1175, 0.15, 'sine', 0.08); break;
    case 'chalk': noiseBurst(0.06, 0.05); break;
    case 'locked': tone(196, 0.2, 'square', 0.07); tone(185, 0.24, 'square', 0.07, null, 0.12); break;
    case 'timeout': tone(392, 0.3, 'triangle', 0.12, 262); break;
    case 'clear': [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.13, null, i * 0.11)); break;
    default: break;
  }
}
