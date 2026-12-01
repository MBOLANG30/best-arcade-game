// VOIDBREAKER — synthesized sound effects and music.
// One clear job: every sound is built with the Web Audio API at run time.
// No audio files, no network. Created lazily on the first user gesture.
export function createAudio() {
  const audio = {
    context: null,
    master: null,
    musicGain: null,
    muted: false,
    musicTimer: 0,
    musicStep: 0,
    bassNotes: [55, 55, 65.41, 49],
  };
  return audio;
}

export function ensureAudio(audio) {
  if (audio.context) {
    if (audio.context.state === 'suspended') audio.context.resume();
    return true;
  }
  try {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return false;
    audio.context = new Context();
    audio.master = audio.context.createGain();
    audio.master.gain.value = 0.5;
    audio.master.connect(audio.context.destination);
    audio.musicGain = audio.context.createGain();
    audio.musicGain.gain.value = 0.16;
    audio.musicGain.connect(audio.master);
    return true;
  } catch {
    return false;
  }
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  if (audio.master) audio.master.gain.value = audio.muted ? 0 : 0.5;
  return audio.muted;
}

function tone(audio, { type, from, to, seconds, volume, when = 0 }) {
  if (!audio.context || audio.muted) return;
  const start = audio.context.currentTime + when;
  const osc = audio.context.createOscillator();
  const gain = audio.context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, start);
  if (to !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + seconds);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  osc.connect(gain);
  gain.connect(audio.master);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

function noiseBurst(audio, { seconds, volume, lowpass }) {
  if (!audio.context || audio.muted) return;
  const start = audio.context.currentTime;
  const length = Math.max(1, Math.floor(audio.context.sampleRate * seconds));
  const buffer = audio.context.createBuffer(1, length, audio.context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = audio.context.createBufferSource();
  source.buffer = buffer;
  const filter = audio.context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = audio.context.createGain();
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(audio.master);
  source.start(start);
}

export function playShoot(audio) {
  tone(audio, { type: 'square', from: 880, to: 220, seconds: 0.09, volume: 0.12 });
}

export function playEnemyDie(audio) {
  noiseBurst(audio, { seconds: 0.28, volume: 0.3, lowpass: 2400 });
  tone(audio, { type: 'sine', from: 220, to: 40, seconds: 0.25, volume: 0.25 });
}

export function playPlayerHit(audio) {
  tone(audio, { type: 'sawtooth', from: 320, to: 50, seconds: 0.4, volume: 0.35 });
  noiseBurst(audio, { seconds: 0.4, volume: 0.35, lowpass: 1200 });
}

export function playPowerup(audio) {
  tone(audio, { type: 'triangle', from: 523, seconds: 0.1, volume: 0.2 });
  tone(audio, { type: 'triangle', from: 659, seconds: 0.1, volume: 0.2, when: 0.08 });
  tone(audio, { type: 'triangle', from: 784, seconds: 0.16, volume: 0.22, when: 0.16 });
}

export function playWaveStart(audio) {
  tone(audio, { type: 'square', from: 220, to: 440, seconds: 0.14, volume: 0.14 });
  tone(audio, { type: 'square', from: 440, to: 660, seconds: 0.14, volume: 0.12, when: 0.12 });
}

export function playWaveClear(audio) {
  [523, 659, 784, 1047].forEach((freq, i) => {
    tone(audio, { type: 'triangle', from: freq, seconds: 0.18, volume: 0.2, when: i * 0.09 });
  });
}

export function playBossAlarm(audio) {
  tone(audio, { type: 'sawtooth', from: 110, to: 220, seconds: 0.5, volume: 0.25 });
  tone(audio, { type: 'sawtooth', from: 110, to: 220, seconds: 0.5, volume: 0.25, when: 0.55 });
}

export function playGameOver(audio) {
  [392, 311, 233, 175].forEach((freq, i) => {
    tone(audio, { type: 'triangle', from: freq, seconds: 0.3, volume: 0.22, when: i * 0.22 });
  });
}

export function playComboLost(audio) {
  tone(audio, { type: 'sine', from: 300, to: 140, seconds: 0.2, volume: 0.12 });
}

// A tiny pulsing bass loop: four steps, one note per beat, scheduled from
// the game loop so it stays in time without a scheduler thread.
export function updateMusic(audio, dt, playing) {
  if (!audio.context || audio.muted || !playing) return;
  audio.musicTimer -= dt;
  if (audio.musicTimer > 0) return;
  audio.musicTimer = 0.42;
  const freq = audio.bassNotes[audio.musicStep % audio.bassNotes.length];
  audio.musicStep += 1;
  const start = audio.context.currentTime;
  const osc = audio.context.createOscillator();
  const gain = audio.context.createGain();
  osc.type = 'triangle';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.5, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + 0.38);
  osc.connect(gain);
  gain.connect(audio.musicGain);
  osc.start(start);
  osc.stop(start + 0.4);
}
