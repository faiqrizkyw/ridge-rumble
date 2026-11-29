// Ridge Rumble — sound. Every sound is synthesized with WebAudio:
// no audio files, no network. Created lazily on the first gesture,
// because browsers block audio before the player interacts.

let ctx = null;
let muted = false;
let musicTimer = null;
let musicStep = 0;

export function ensureAudio() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, vol, lowpass) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(t);
}

// One named sound per game moment, so the fight reads with ears too.
export const sfx = {
  punch() { noise(0.09, 0.5, 900); tone(160, 0.1, 'sine', 0.5, 60); },
  kick() { noise(0.13, 0.55, 600); tone(110, 0.14, 'sine', 0.55, 45); },
  whiff() { noise(0.08, 0.18, 2400); },
  block() { tone(620, 0.07, 'square', 0.16, 420); noise(0.05, 0.2, 3200); },
  special() { tone(280, 0.28, 'sawtooth', 0.22, 980); noise(0.22, 0.25, 1800); },
  hit() { tone(220, 0.08, 'triangle', 0.4, 90); },
  ko() { tone(90, 0.7, 'sine', 0.7, 30); noise(0.5, 0.5, 500); tone(55, 0.8, 'sawtooth', 0.3, 28); },
  bell() { tone(880, 0.5, 'sine', 0.35); tone(1320, 0.4, 'sine', 0.18); },
  select() { tone(520, 0.08, 'triangle', 0.25, 780); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.3), i * 110)); },
};

// A tiny sunset bass loop: two bars of low notes plus a soft hat tick.
// It starts after the first fight begins and stops when muted.
const BASS = [110, 0, 110, 0, 130.8, 0, 98, 0, 110, 0, 110, 0, 146.8, 130.8, 98, 0];
export function startMusic() {
  if (!ctx || musicTimer) return;
  musicTimer = setInterval(() => {
    if (muted) return;
    const note = BASS[musicStep % BASS.length];
    if (note) tone(note, 0.22, 'triangle', 0.12);
    if (musicStep % 4 === 2) noise(0.03, 0.05, 6000);
    musicStep++;
  }, 210);
}
export function stopMusic() {
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
}
