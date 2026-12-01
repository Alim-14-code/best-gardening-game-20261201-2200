// Kebun Asep — crop catalogue: every crop pays off on its own schedule,
// and each week of the season rewards one crop double.
export const SEASON_DAYS = 28;
export const WEEK_BONUS_CROP = ['kangkung', 'cabai', 'tomat', 'labu'];

export const CROPS = {
  kangkung: {
    id: 'kangkung', name: 'Kangkung', emoji: '🥬',
    seedCost: 2, sellPrice: 6, daysToMature: 2,
    leaf: '#3fae4a', fruit: '#7ed957',
    blurb: 'Cepat panen, untung kecil. Andalan minggu pertama.',
  },
  cabai: {
    id: 'cabai', name: 'Cabai', emoji: '🌶️',
    seedCost: 4, sellPrice: 14, daysToMature: 3,
    leaf: '#2e8b3a', fruit: '#e33e2b',
    blurb: 'Pedas dan laris. Matang dalam tiga hari.',
  },
  tomat: {
    id: 'tomat', name: 'Tomat', emoji: '🍅',
    seedCost: 6, sellPrice: 22, daysToMature: 4,
    leaf: '#357c2e', fruit: '#e8533f',
    blurb: 'Butuh sabar empat hari, bayarannya manis.',
  },
  labu: {
    id: 'labu', name: 'Labu', emoji: '🎃',
    seedCost: 10, sellPrice: 45, daysToMature: 6,
    leaf: '#2f7a33', fruit: '#f08c1e',
    blurb: 'Raksasa kebun: enam hari, sekali panen langsung kaya.',
  },
  melon: {
    id: 'melon', name: 'Melon Musim', emoji: '🍈',
    seedCost: 12, sellPrice: 60, daysToMature: 5,
    leaf: '#3d9b4f', fruit: '#b8e986',
    blurb: 'Benih langka — hanya berbuah manis di minggu panen.',
  },
};

export const CROP_ORDER = ['kangkung', 'cabai', 'tomat', 'labu', 'melon'];

/** The crop the season rewards this week (double sell price). */
export function bonusCropForDay(day) {
  const week = Math.min(3, Math.floor((day - 1) / 7));
  return WEEK_BONUS_CROP[week];
}

/** Sell price of a crop on a given day, with the weekly bonus applied. */
export function sellPriceOf(cropId, day) {
  const crop = CROPS[cropId];
  return crop.sellPrice * (bonusCropForDay(day) === cropId ? 2 : 1);
}

/** Growth stage 0..3 of a crop: 0 seed, 1 sprout, 2 growing, 3 mature. */
export function growthStage(cropId, growth) {
  const crop = CROPS[cropId];
  if (growth >= crop.daysToMature) return 3;
  if (growth >= crop.daysToMature * 0.66) return 2;
  if (growth >= 1) return 1;
  return 0;
}
