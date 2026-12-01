// Kebun Asep — demo presets: real game states for screenshots, built with
// the game's own state (newGameState + plot fields), never faked pixels.
// ?demo=start | growth | harvest
import { newGameState } from './state.js';

function setPlot(state, index, crop, growth, moisture) {
  const plot = state.plots[index];
  plot.crop = crop;
  plot.growth = growth;
  plot.moisture = moisture;
  plot.dryDays = 0;
  plot.wilted = false;
}

export function applyDemo(state, name) {
  if (name === 'start') {
    // Day 1: first seeds in the ground, watering can in hand.
    setPlot(state, 0, 'kangkung', 1, 80);
    setPlot(state, 1, 'kangkung', 0, 75);
    setPlot(state, 4, 'cabai', 0, 70);
    state.plots[5].moisture = 85;
    state.tool = 'water';
    state.message = 'Hari pertama! Benih sudah ditanam — siram bedengan agar tumbuh.';
    state.messageTimer = 99;
    return true;
  }
  if (name === 'growth') {
    // Day 9, week 2: beds at every stage — seed, sprout, growing, mature.
    state.day = 9;
    state.coins = 74;
    state.earned = 56;
    state.seeds = { kangkung: 4, cabai: 3, tomat: 5, labu: 2, melon: 1 };
    state.harvested = { kangkung: 4, cabai: 2, tomat: 0, labu: 0, melon: 0 };
    setPlot(state, 0, 'kangkung', 2, 90);   // mature
    setPlot(state, 1, 'kangkung', 1, 65);   // sprout
    setPlot(state, 2, 'cabai', 2, 55);      // growing
    setPlot(state, 3, 'tomat', 1, 80);      // sprout
    setPlot(state, 4, 'labu', 3, 45);       // growing
    setPlot(state, 5, 'melon', 0, 70);      // seed
    setPlot(state, 6, 'cabai', 3, 60);      // mature
    setPlot(state, 7, 'tomat', 2, 40);      // growing
    state.plots[8].moisture = 88;
    setPlot(state, 9, 'kangkung', 2, 72);   // mature
    state.tool = 'water';
    state.message = 'Minggu 2: cabai dibayar ganda! Siram bedengan yang mulai kering.';
    state.messageTimer = 99;
    return true;
  }
  if (name === 'harvest') {
    // Day 16, week 3: a rich garden, several crops ripe for harvest.
    state.day = 16;
    state.coins = 312;
    state.earned = 294;
    state.seeds = { kangkung: 2, cabai: 5, tomat: 2, labu: 1, melon: 0 };
    state.harvested = { kangkung: 9, cabai: 6, tomat: 4, labu: 1, melon: 0 };
    setPlot(state, 0, 'tomat', 4, 85);      // mature
    setPlot(state, 1, 'labu', 6, 70);       // mature
    setPlot(state, 2, 'kangkung', 2, 60);   // mature
    setPlot(state, 3, 'cabai', 3, 75);      // mature
    setPlot(state, 4, 'tomat', 3, 50);      // growing
    setPlot(state, 5, 'melon', 4, 65);      // growing
    setPlot(state, 6, 'cabai', 1, 80);      // sprout
    setPlot(state, 7, 'labu', 2, 45);       // growing
    setPlot(state, 8, 'kangkung', 0, 90);   // seed
    setPlot(state, 9, 'tomat', 4, 78);      // mature
    setPlot(state, 10, 'cabai', 2, 55);     // growing
    state.tool = 'harvest';
    state.message = 'Minggu 3: tomat dibayar ganda! Panen yang matang sebelum layu.';
    state.messageTimer = 99;
    return true;
  }
  return false;
}

export { newGameState };
