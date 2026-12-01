// Kebun Asep — game state: beds, soil, water, seeds, harvest and the season.
// Water and soil carry between days: a bed stays damp overnight, and a crop
// only grows when its soil is wet enough at dusk.
import { CROPS, CROP_ORDER, SEASON_DAYS, sellPriceOf } from './crops.js';

export const COLS = 4;
export const ROWS = 3;
export const PLOT_COUNT = COLS * ROWS;
export const GOAL_COINS = 500;

export function emptyPlot() {
  return {
    crop: null,      // crop id or null
    growth: 0,       // days of growth banked
    moisture: 35,    // soil water 0..100, carries between days
    dryDays: 0,      // consecutive days ended bone-dry
    wilted: false,
    justWatered: 0,  // animation timer
    justPlanted: 0,  // animation timer
  };
}

export function newGameState() {
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i++) plots.push(emptyPlot());
  return {
    day: 1,
    coins: 30,
    seeds: { kangkung: 6, cabai: 4, tomat: 3, labu: 1, melon: 1 },
    harvested: { kangkung: 0, cabai: 0, tomat: 0, labu: 0, melon: 0 },
    earned: 0,
    plots,
    tool: 'water',          // 'seed' | 'water' | 'harvest' | 'shovel'
    selectedCrop: 'kangkung',
    message: 'Selamat datang di Kebun Asep! Pilih benih, klik bedengan kosong untuk menanam.',
    messageTimer: 0,
    over: false,
    won: false,
    dayReport: null,        // overnight summary shown after End Day
    reportTimer: 0,         // seconds the overnight report card stays up
    rainToday: false,
  };
}

export function weekOf(day) {
  return Math.min(4, Math.floor((day - 1) / 7) + 1);
}

/** Plant the selected seed on a plot. Returns a message for the HUD. */
export function plantSeed(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (state.over) return 'Musim sudah berakhir — mulai musim baru!';
  if (plot.crop) return 'Bedengan ini sudah ditanami.';
  if (plot.wilted) return 'Bersihkan dulu tanaman layu dengan cangkul (X).';
  const crop = CROPS[state.selectedCrop];
  if (state.seeds[crop.id] <= 0) return `Benih ${crop.name} habis — beli dulu di toko benih.`;
  if (state.coins < crop.seedCost && state.seeds[crop.id] <= 0) return 'Koin tidak cukup.';
  state.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.growth = 0;
  plot.dryDays = 0;
  plot.wilted = false;
  plot.justPlanted = 1;
  return `${crop.emoji} ${crop.name} ditanam! Siram agar tumbuh.`;
}

/** Water a plot: soil moisture jumps and carries into the next days. */
export function waterPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (state.over) return 'Musim sudah berakhir.';
  if (!plot.crop && plot.moisture >= 95) return 'Tanah ini sudah basah kuyup.';
  plot.moisture = Math.min(100, plot.moisture + 55);
  plot.justWatered = 1;
  plot.dryDays = 0;
  if (!plot.crop) return 'Tanah disiram — siap ditanami.';
  return `💧 ${CROPS[plot.crop].name} disiram. Tanah lembap sampai besok.`;
}

/** Harvest a mature crop: coins land at once, harvest tally grows. */
export function harvestPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (state.over) return 'Musim sudah berakhir.';
  if (!plot.crop) return 'Tidak ada tanaman di sini.';
  if (plot.wilted) return 'Tanaman layu — bersihkan dengan cangkul (X).';
  const crop = CROPS[plot.crop];
  if (plot.growth < crop.daysToMature) {
    return `${crop.name} belum matang (${plot.growth}/${crop.daysToMature} hari). Sabar!`;
  }
  const price = sellPriceOf(plot.crop, state.day);
  const bonus = price > crop.sellPrice ? ' (bonus musim ×2!)' : '';
  state.coins += price;
  state.earned += price;
  state.harvested[plot.crop] += 1;
  plot.crop = null;
  plot.growth = 0;
  plot.moisture = Math.max(20, plot.moisture - 10);
  return `${crop.emoji} ${crop.name} dipanen! +${price} koin${bonus}`;
}

/** Clear a wilted plant with the shovel. */
export function clearPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot.wilted && !plot.crop) return 'Bedengan ini sudah bersih.';
  if (plot.crop && !plot.wilted) return 'Tanaman masih hidup — jangan dicangkul!';
  plot.crop = null;
  plot.growth = 0;
  plot.wilted = false;
  plot.dryDays = 0;
  return 'Bedengan dibersihkan, siap ditanami lagi.';
}

/** Buy one seed of a crop with coins. */
export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (state.over) return 'Musim sudah berakhir.';
  if (state.coins < crop.seedCost) return `Koin tidak cukup untuk benih ${crop.name} (${crop.seedCost} koin).`;
  state.coins -= crop.seedCost;
  state.seeds[cropId] += 1;
  return `Benih ${crop.name} dibeli (${crop.seedCost} koin).`;
}

/** Apply the tool the player currently holds to a plot. */
export function applyTool(state, plotIndex) {
  let message;
  if (state.tool === 'seed') message = plantSeed(state, plotIndex);
  else if (state.tool === 'water') message = waterPlot(state, plotIndex);
  else if (state.tool === 'harvest') message = harvestPlot(state, plotIndex);
  else message = clearPlot(state, plotIndex);
  state.message = message;
  state.messageTimer = 3.2;
  return message;
}

/**
 * End the day: crops grow only where the soil stayed wet, moisture decays,
 * dry beds risk wilting, rain sometimes helps, and the calendar advances.
 * Returns the overnight report lines.
 */
export function endDay(state) {
  if (state.over) return [];
  const report = [];
  let grown = 0;
  let wilted = 0;
  state.rainToday = Math.random() < 0.22;
  for (const plot of state.plots) {
    plot.justWatered = 0;
    plot.justPlanted = 0;
    if (state.rainToday) plot.moisture = Math.min(100, plot.moisture + 30);
    if (plot.crop && !plot.wilted) {
      const crop = CROPS[plot.crop];
      if (plot.moisture >= 30) {
        plot.growth += 1;
        grown += 1;
        if (plot.growth >= crop.daysToMature) {
          report.push(`${crop.emoji} ${crop.name} sudah matang — panen!`);
        }
      } else {
        plot.dryDays += 1;
        if (plot.dryDays >= 2) {
          plot.wilted = true;
          wilted += 1;
          report.push(`🥀 ${crop.name} layu karena kekeringan!`);
        } else {
          report.push(`🌵 ${crop.name} kehausan — siram besok pagi.`);
        }
      }
    }
    plot.moisture = Math.max(0, plot.moisture - 25);
  }
  if (state.rainToday) report.unshift('🌧️ Hujan turun semalam — semua tanah lebih lembap.');
  if (grown === 0 && wilted === 0) report.push('Malam yang tenang. Tidak ada tanaman yang tumbuh — siram lebih rajin!');
  state.day += 1;
  if (state.day > SEASON_DAYS) {
    state.over = true;
    state.won = state.coins >= GOAL_COINS;
    report.push(state.won
      ? `🎉 PANEN RAYA! ${state.coins} koin — target ${GOAL_COINS} tercapai!`
      : `Musim berakhir dengan ${state.coins} koin (target ${GOAL_COINS}). Coba lagi!`);
  } else if (state.day % 7 === 1) {
    report.push(`📅 Minggu ${weekOf(state.day)} dimulai — bonus musim berganti!`);
  }
  state.dayReport = report;
  state.message = `Hari ${Math.min(state.day, SEASON_DAYS)} dimulai.`;
  state.messageTimer = 3.2;
  return report;
}

/** A fresh state for a new season, keeping the same garden shape. */
export function resetSeason() {
  return newGameState();
}

export { CROP_ORDER, CROPS };
