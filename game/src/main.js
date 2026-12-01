// Kebun Asep — game loop and day flow: boots the state, wires input and
// audio, ticks animations, and ends each day cleanly with a report.
import { newGameState, endDay, resetSeason } from './state.js';
import { drawGarden, CANVAS_W, CANVAS_H } from './render.js';
import { createInput } from './input.js';
import { applyDemo } from './demo.js';
import { isMuted, toggleMute, playDayEnd, playRain } from './audio.js';

const canvas = document.getElementById('garden');
const ctx = canvas.getContext('2d');
const coinsEl = document.getElementById('coins');
const dayEl = document.getElementById('day');
const weekEl = document.getElementById('week');
const endDayBtn = document.getElementById('end-day');
const muteBtn = document.getElementById('mute');
const hintEl = document.getElementById('hint');

let state = newGameState();
const ui = {
  mouseX: 0, mouseY: 0, mouseInside: false,
  hoverPlot: -1, hoverSeed: null, hoverTool: null,
};

// Demo presets (?demo=start|growth|harvest) drive the same state the
// player builds by hand — used for honest screenshots of real play.
const demoName = new URLSearchParams(window.location.search).get('demo');
if (demoName) applyDemo(state, demoName);

function syncTopbar() {
  coinsEl.textContent = `🪙 ${state.coins}`;
  dayEl.textContent = state.over ? 'Musim selesai' : `Hari ${state.day} / 28`;
  const bonus = { kangkung: 'Kangkung', cabai: 'Cabai', tomat: 'Tomat', labu: 'Labu' }[
    ['kangkung', 'cabai', 'tomat', 'labu'][Math.min(3, Math.floor((Math.min(state.day, 28) - 1) / 7))]];
  weekEl.textContent = state.over
    ? (state.won ? '🎉 Panen Raya tercapai!' : 'Musim berakhir')
    : `Minggu ${Math.min(4, Math.floor((state.day - 1) / 7) + 1)} · Bonus: ${bonus} ×2`;
  muteBtn.textContent = isMuted() ? '🔇' : '🔊';
}

function doEndDay() {
  if (state.over) return;
  const report = endDay(state);
  state.reportTimer = 6;
  if (state.rainToday) playRain();
  playDayEnd();
  syncTopbar();
  if (state.over) {
    hintEl.textContent = state.won
      ? 'Panen Raya! Tekan R untuk musim baru.'
      : 'Musim berakhir. Tekan R untuk mencoba lagi.';
  }
}

createInput(canvas, state, ui, doEndDay);

endDayBtn.addEventListener('click', doEndDay);
muteBtn.addEventListener('click', () => {
  toggleMute();
  syncTopbar();
});

window.addEventListener('kebunasep:restart', () => {
  state = resetSeason();
  state.reportTimer = 0;
  hintEl.textContent = 'Musim baru! Pilih benih, lalu klik bedengan kosong.';
  syncTopbar();
});
window.addEventListener('kebunasep:mute', () => {
  toggleMute();
  syncTopbar();
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (state.messageTimer > 0) state.messageTimer -= dt;
  if (state.reportTimer > 0) state.reportTimer -= dt;
  for (const plot of state.plots) {
    if (plot.justWatered > 0) plot.justWatered = Math.max(0, plot.justWatered - dt * 1.4);
    if (plot.justPlanted > 0) plot.justPlanted = Math.max(0, plot.justPlanted - dt);
  }
  drawGarden(ctx, state, ui, now);
  requestAnimationFrame(frame);
}

syncTopbar();
requestAnimationFrame(frame);

// Expose a tiny handle for play-testing: the state is inspectable, the
// game itself never reads the network or any outside file.
window.__kebunAsep = {
  get state() { return state; },
  endDay: doEndDay,
  version: '1.0.0',
};
