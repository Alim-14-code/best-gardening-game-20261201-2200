// Kebun Asep — tiny synthesized sounds, no audio files: every blip is
// an oscillator, so the game loads nothing over the network.
let audioCtx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function ctx() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

/** Play one short tone. */
function blip(freq, dur, type, vol, when = 0) {
  if (muted) return;
  const ac = ctx();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function playPlant() {
  blip(520, 0.12, 'sine', 0.18);
  blip(780, 0.14, 'sine', 0.14, 0.07);
}

export function playWater() {
  blip(300, 0.18, 'triangle', 0.14);
  blip(240, 0.2, 'triangle', 0.12, 0.09);
  blip(420, 0.12, 'sine', 0.08, 0.18);
}

export function playHarvest() {
  blip(660, 0.1, 'square', 0.08);
  blip(880, 0.12, 'square', 0.08, 0.08);
  blip(1320, 0.18, 'sine', 0.12, 0.16);
}

export function playCoin() {
  blip(988, 0.09, 'sine', 0.14);
  blip(1319, 0.16, 'sine', 0.14, 0.08);
}

export function playError() {
  blip(180, 0.16, 'sawtooth', 0.08);
}

export function playDayEnd() {
  blip(392, 0.16, 'sine', 0.12);
  blip(330, 0.16, 'sine', 0.12, 0.14);
  blip(262, 0.24, 'sine', 0.12, 0.28);
}

export function playRain() {
  for (let i = 0; i < 5; i++) blip(900 + Math.random() * 500, 0.06, 'sine', 0.04, i * 0.07);
}
