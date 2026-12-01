// Kebun Asep — canvas rendering: the beds are the hero, with the season
// calendar, seed & harvest inventory and the watering can always on screen.
import { CROPS, CROP_ORDER, SEASON_DAYS, WEEK_BONUS_CROP, bonusCropForDay, growthStage, sellPriceOf } from './crops.js';
import { COLS, ROWS, GOAL_COINS, weekOf } from './state.js';

export const CANVAS_W = 1280;
export const CANVAS_H = 800;

const GARDEN = { x: 16, y: 66, w: 808, h: 634 };
const PANEL = { x: 840, y: 66, w: 424, h: 634 };
const PLOT_GAP = 12;

function plotRect(index) {
  const pw = (GARDEN.w - PLOT_GAP * (COLS - 1)) / COLS;
  const ph = (GARDEN.h - PLOT_GAP * (ROWS - 1)) / ROWS;
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  return {
    x: GARDEN.x + col * (pw + PLOT_GAP),
    y: GARDEN.y + row * (ph + PLOT_GAP),
    w: pw,
    h: ph,
  };
}

export function plotAtPoint(x, y) {
  for (let i = 0; i < COLS * ROWS; i++) {
    const r = plotRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, GARDEN.h + GARDEN.y);
  g.addColorStop(0, '#aee3f5');
  g.addColorStop(1, '#dff3d8');
  ctx.fillStyle = g;
  ctx.fillRect(GARDEN.x, GARDEN.y, GARDEN.w, GARDEN.h);
  // Sun
  const sx = GARDEN.x + 52, sy = GARDEN.y + 40;
  ctx.fillStyle = '#ffd93b';
  ctx.beginPath(); ctx.arc(sx, sy, 26, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f2b705'; ctx.lineWidth = 4;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + time * 0.0002;
    ctx.beginPath();
    ctx.moveTo(sx + Math.cos(a) * 32, sy + Math.sin(a) * 32);
    ctx.lineTo(sx + Math.cos(a) * 42, sy + Math.sin(a) * 42);
    ctx.stroke();
  }
  // Clouds drifting
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 3; i++) {
    const cx = GARDEN.x + ((time * 0.008 + i * 260) % (GARDEN.w + 160)) - 80;
    const cy = GARDEN.y + 26 + i * 22;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 34, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 24, cy + 4, 24, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Grass at the bottom of the garden
  ctx.fillStyle = '#6fbf5a';
  ctx.fillRect(GARDEN.x, GARDEN.y + GARDEN.h - 26, GARDEN.w, 26);
}

function soilColor(moisture) {
  // Wet soil is dark, dry soil is pale and cracked-looking.
  const t = moisture / 100;
  const r = Math.round(122 - 52 * t);
  const g = Math.round(84 - 26 * t);
  const b = Math.round(52 - 16 * t);
  return `rgb(${r},${g},${b})`;
}

function drawPlant(ctx, crop, stage, cx, baseY, size, wilted, time) {
  const sway = Math.sin(time * 0.002 + cx) * 2;
  ctx.save();
  ctx.translate(cx + sway, baseY);
  if (wilted) {
    ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(6, -14, 14, -18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-8, -10, -16, -12); ctx.stroke();
    ctx.fillStyle = '#a8873f';
    ctx.beginPath(); ctx.ellipse(16, -18, 9, 4, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-17, -12, 8, 4, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  if (stage === 0) {
    // Seeds just tucked into the soil.
    ctx.fillStyle = '#e8d8a8';
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath(); ctx.arc(dx, -4, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#7fae6a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-10, -8); ctx.lineTo(10, -8); ctx.stroke();
    ctx.restore();
    return;
  }
  const h = size * (stage === 1 ? 0.35 : stage === 2 ? 0.62 : 0.9);
  // Stem
  ctx.strokeStyle = '#2e7d32'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h); ctx.stroke();
  // Leaves
  ctx.fillStyle = crop.leaf;
  const leaves = stage === 1 ? 2 : stage === 2 ? 4 : 6;
  for (let i = 0; i < leaves; i++) {
    const ang = -Math.PI / 2 + (i - (leaves - 1) / 2) * 0.55;
    const ly = -h * (0.35 + 0.55 * (i % 2) / 1);
    const lx = Math.cos(ang) * size * 0.42;
    ctx.beginPath();
    ctx.ellipse(lx, ly, size * 0.30, size * 0.13, ang, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fruit — the payoff you can see.
  if (stage >= 2) {
    const fruits = stage === 2 ? 2 : 5;
    ctx.fillStyle = crop.fruit;
    for (let i = 0; i < fruits; i++) {
      const fx = (i % 2 === 0 ? -1 : 1) * size * (0.18 + 0.12 * (i % 3));
      const fy = -h * (0.25 + 0.2 * (i % 3));
      ctx.beginPath(); ctx.arc(fx, fy, stage === 2 ? 5 : 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.arc(fx - 2, fy - 2, 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.fruit;
    }
  }
  if (stage === 3) {
    // Ripe sparkle so a mature crop reads at a glance.
    ctx.fillStyle = '#fff8c4';
    const tw = 0.5 + 0.5 * Math.sin(time * 0.006);
    ctx.globalAlpha = 0.4 + 0.5 * tw;
    ctx.font = '16px sans-serif';
    ctx.fillText('✦', -size * 0.5, -h - 8);
    ctx.fillText('✦', size * 0.42, -h * 0.6);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawPlot(ctx, state, index, hoverIndex, time) {
  const r = plotRect(index);
  const plot = state.plots[index];
  const hovered = index === hoverIndex;
  // Wooden bed frame
  ctx.fillStyle = hovered ? '#a4713d' : '#8a5a2b';
  roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10);
  ctx.fill();
  // Soil
  ctx.fillStyle = soilColor(plot.moisture);
  roundRect(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fill();
  // Soil rows
  ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    const y = r.y + (r.h * i) / 4;
    ctx.beginPath(); ctx.moveTo(r.x + 8, y); ctx.lineTo(r.x + r.w - 8, y); ctx.stroke();
  }
  const cx = r.x + r.w / 2;
  const baseY = r.y + r.h - 46;
  if (plot.crop) {
    const crop = CROPS[plot.crop];
    const stage = growthStage(plot.crop, plot.growth);
    drawPlant(ctx, crop, stage, cx, baseY, 30, plot.wilted, time);
    // Crop label + progress
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${crop.emoji} ${crop.name}`, cx, r.y + 20);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = plot.wilted ? '#ffb3a0' : '#eaf7e4';
    const label = plot.wilted
      ? 'LAYU — cangkul (X)'
      : stage === 3 ? 'MATANG! Panen (H)' : `Tumbuh ${plot.growth}/${crop.daysToMature} hari`;
    ctx.fillText(label, cx, r.y + 38);
    // Growth pips
    for (let i = 0; i < crop.daysToMature; i++) {
      ctx.fillStyle = i < plot.growth ? '#7ed957' : 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(cx - ((crop.daysToMature - 1) * 9) / 2 + i * 9, r.y + r.h - 30, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(plot.wilted ? '🥀 Layu' : 'Bedengan kosong', cx, r.y + 22);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText('klik untuk menanam', cx, r.y + 40);
  }
  // Moisture bar
  const bw = r.w - 24;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, r.x + 12, r.y + r.h - 16, bw, 9, 4); ctx.fill();
  ctx.fillStyle = plot.moisture >= 30 ? '#4db2ff' : '#e8a13c';
  roundRect(ctx, r.x + 12, r.y + r.h - 16, bw * (plot.moisture / 100), 9, 4); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`💧 ${Math.round(plot.moisture)}%`, r.x + 12, r.y + r.h - 20);
  // Water splash animation
  if (plot.justWatered > 0) {
    ctx.fillStyle = 'rgba(120,200,255,0.85)';
    for (let i = 0; i < 6; i++) {
      const dx = ((i * 37) % 90) - 45;
      const dy = -((plot.justWatered * 40 + i * 13) % 60);
      ctx.beginPath(); ctx.arc(cx + dx, baseY + dy, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (hovered) {
    ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 3;
    roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10); ctx.stroke();
  }
}

/** The watering can the player holds — drawn at the cursor while watering. */
export function drawWateringCan(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Can body
  ctx.fillStyle = '#3f8fbf';
  roundRect(ctx, -26, -14, 44, 30, 8); ctx.fill();
  ctx.fillStyle = '#2f6f96';
  roundRect(ctx, -26, -14, 44, 8, 8); ctx.fill();
  // Handle
  ctx.strokeStyle = '#2f6f96'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(-26, 2, 14, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
  // Spout
  ctx.strokeStyle = '#3f8fbf'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(40, -16); ctx.stroke();
  // Rose head
  ctx.fillStyle = '#7cc0e8';
  ctx.beginPath(); ctx.arc(44, -18, 7, 0, Math.PI * 2); ctx.fill();
  // Droplets
  ctx.fillStyle = '#7cc0ff';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.arc(48 + i * 3, -6 + i * 9, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawHeader(ctx, state) {
  ctx.fillStyle = '#2c5a34';
  roundRect(ctx, 16, 8, 1248, 50, 10); ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe08a';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('🌱 KEBUN ASEP', 30, 42);
  ctx.fillStyle = '#d9ecd2';
  ctx.font = '14px sans-serif';
  ctx.fillText('Tanam • Siram • Panen — sebelum musim berakhir', 250, 41);
  const dayText = state.over
    ? (state.won ? '🎉 PANEN RAYA!' : 'Musim berakhir')
    : `📅 Hari ${state.day} / ${SEASON_DAYS} · Minggu ${weekOf(state.day)}`;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(dayText, 1000, 33);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#cfe8c2';
  const bonus = CROPS[bonusCropForDay(Math.min(state.day, SEASON_DAYS))];
  ctx.fillText(`Bonus minggu ini: ${bonus.emoji} ${bonus.name} ×2`, 1000, 50);
  ctx.fillStyle = '#ffd93b';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(`🪙 ${state.coins}`, 1240, 40);
}

function drawCalendar(ctx, state) {
  const x = PANEL.x, y = PANEL.y, w = PANEL.w;
  ctx.fillStyle = '#f7f3e3';
  roundRect(ctx, x, y, w, 208, 10); ctx.fill();
  ctx.fillStyle = '#3a5a2e';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('📅 Kalender Musim — 28 Hari', x + 14, y + 26);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = '#6b7a5e';
  ctx.fillText('Setiap minggu satu tanaman dibayar ganda.', x + 14, y + 44);
  const cell = 48, gap = 6, startX = x + 14, startY = y + 52;
  for (let d = 1; d <= SEASON_DAYS; d++) {
    const col = (d - 1) % 7;
    const row = Math.floor((d - 1) / 7);
    const cx = startX + col * (cell + gap);
    const cy = startY + row * (28 + gap);
    const isToday = d === state.day && !state.over;
    const isPast = d < state.day;
    const isBonusWeek = Math.floor((d - 1) / 7) === Math.floor((Math.min(state.day, SEASON_DAYS) - 1) / 7);
    ctx.fillStyle = isToday ? '#f2b705' : isPast ? '#d8e6c8' : isBonusWeek ? '#ffe9a8' : '#fff';
    roundRect(ctx, cx, cy, cell, 28, 5); ctx.fill();
    ctx.strokeStyle = '#9db98a'; ctx.lineWidth = 1;
    roundRect(ctx, cx, cy, cell, 28, 5); ctx.stroke();
    ctx.fillStyle = isToday ? '#3a2c00' : '#3a5a2e';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(d), cx + cell / 2, cy + 19);
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = '#6b7a5e';
  ctx.font = '11px sans-serif';
  const bonus = CROPS[bonusCropForDay(Math.min(state.day, SEASON_DAYS))];
  ctx.fillText(`Minggu ${weekOf(Math.min(state.day, SEASON_DAYS))}: ${bonus.emoji} ${bonus.name} dijual ×2`, x + 14, y + 198);
}

function drawSeedShop(ctx, state, hoverSeed) {
  const x = PANEL.x, y = PANEL.y + 220, w = PANEL.w, h = 200;
  ctx.fillStyle = '#f7f3e3';
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.fillStyle = '#3a5a2e';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌰 Benihku — klik untuk membeli (1–5 memilih)', x + 14, y + 26);
  const rowH = 32;
  CROP_ORDER.forEach((id, i) => {
    const crop = CROPS[id];
    const ry = y + 34 + i * rowH;
    const bonus = bonusCropForDay(Math.min(state.day, SEASON_DAYS)) === id;
    const selected = state.tool === 'seed' && state.selectedCrop === id;
    if (selected) {
      ctx.fillStyle = '#ffe9a8';
      roundRect(ctx, x + 6, ry - 2, w - 12, rowH - 4, 6); ctx.fill();
    } else if (hoverSeed === id) {
      ctx.fillStyle = '#eef3df';
      roundRect(ctx, x + 6, ry - 2, w - 12, rowH - 4, 6); ctx.fill();
    }
    ctx.font = '18px sans-serif';
    ctx.fillText(crop.emoji, x + 14, ry + 20);
    ctx.fillStyle = '#2e4a24';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(crop.name, x + 42, ry + 14);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#6b7a5e';
    ctx.fillText(`${crop.daysToMature} hari · jual ${sellPriceOf(id, Math.min(state.day, SEASON_DAYS))} koin`, x + 42, ry + 28);
    if (bonus) {
      ctx.fillStyle = '#e8533f';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText('★ BONUS ×2', x + 250, ry + 14);
    }
    ctx.textAlign = 'right';
    ctx.fillStyle = '#2e4a24';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(`×${state.seeds[id]}`, x + w - 66, ry + 14);
    ctx.fillStyle = '#8a5a2b';
    ctx.font = '12px sans-serif';
    ctx.fillText(`${crop.seedCost} 🪙`, x + w - 14, ry + 14);
    ctx.textAlign = 'left';
  });
}

function drawHarvest(ctx, state) {
  const x = PANEL.x, y = PANEL.y + 432, w = PANEL.w, h = 100;
  ctx.fillStyle = '#f7f3e3';
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.fillStyle = '#3a5a2e';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🧺 Panenku', x + 14, y + 26);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#2e4a24';
  const parts = CROP_ORDER.map((id) => `${CROPS[id].emoji} ${state.harvested[id]}`);
  ctx.fillText(parts.join('   '), x + 14, y + 50);
  ctx.fillStyle = '#6b7a5e';
  ctx.font = '12px sans-serif';
  const total = CROP_ORDER.reduce((n, id) => n + state.harvested[id], 0);
  ctx.fillText(`Total panen: ${total} tanaman · Pendapatan musim ini: ${state.earned} koin`, x + 14, y + 72);
  ctx.fillStyle = state.coins >= GOAL_COINS ? '#2e8b3a' : '#8a5a2b';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`Target Panen Raya: ${GOAL_COINS} koin — kamu di ${state.coins}`, x + 14, y + 92);
}

function drawToolBelt(ctx, state, hoverTool) {
  const x = PANEL.x, y = PANEL.y + 544, w = PANEL.w, h = 90;
  ctx.fillStyle = '#2c5a34';
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.fillStyle = '#ffe08a';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🧰 Perkakas — kendi air selalu di tangan', x + 14, y + 20);
  const tools = [
    { id: 'seed', icon: '🌰', label: 'Tanam', key: '1–5' },
    { id: 'water', icon: '💧', label: 'Kendi Air', key: 'W' },
    { id: 'harvest', icon: '🧺', label: 'Panen', key: 'H' },
    { id: 'shovel', icon: '⛏️', label: 'Cangkul', key: 'X' },
  ];
  const bw = (w - 28 - 3 * 8) / 4;
  tools.forEach((t, i) => {
    const bx = x + 14 + i * (bw + 8);
    const by = y + 30;
    const active = state.tool === t.id;
    ctx.fillStyle = active ? '#f2b705' : hoverTool === t.id ? '#3d7046' : '#234a2a';
    roundRect(ctx, bx, by, bw, 50, 8); ctx.fill();
    ctx.fillStyle = active ? '#3a2c00' : '#fff';
    ctx.font = '20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(t.icon, bx + bw / 2, by + 22);
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(t.label, bx + bw / 2, by + 38);
    ctx.font = '10px sans-serif';
    ctx.fillStyle = active ? '#3a2c00' : '#bcd8ae';
    ctx.fillText(t.key, bx + bw / 2, by + 48);
  });
  ctx.textAlign = 'left';
}

function drawMessageBar(ctx, state) {
  ctx.fillStyle = '#2c5a34';
  roundRect(ctx, 16, 712, 1248, 76, 10); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  const msg = state.over
    ? (state.won ? `🎉 PANEN RAYA! ${state.coins} koin — target ${GOAL_COINS} tercapai. Tekan R untuk musim baru.` : `Musim berakhir: ${state.coins} koin dari target ${GOAL_COINS}. Tekan R untuk mencoba lagi.`)
    : state.message;
  ctx.fillText(msg, 32, 742);
  ctx.fillStyle = '#cfe8c2';
  ctx.font = '13px sans-serif';
  const toolHint = state.tool === 'seed'
    ? `Menanam ${CROPS[state.selectedCrop].emoji} ${CROPS[state.selectedCrop].name} — klik bedengan kosong.`
    : state.tool === 'water'
      ? 'Kendi air di tangan — klik bedengan untuk menyiram. Tanah lembap membawa tanaman tumbuh besok.'
      : state.tool === 'harvest'
        ? 'Mode panen — klik tanaman MATANG untuk menjualnya.'
        : 'Cangkul — klik tanaman layu untuk membersihkannya.';
  ctx.fillText(toolHint, 32, 766);
  // End-day reminder on the right
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffe08a';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(state.over ? '' : '🌙 Tekan N untuk mengakhiri hari', 1240, 742);
  ctx.textAlign = 'left';
}

/** Seed-shop row hit-test: returns a crop id or null. */
export function seedAtPoint(x, y) {
  const px = PANEL.x, py = PANEL.y + 220;
  if (x < px || x > px + PANEL.w) return null;
  const rel = y - (py + 34);
  if (rel < 0) return null;
  const i = Math.floor(rel / 32);
  if (i < 0 || i >= CROP_ORDER.length) return null;
  return CROP_ORDER[i];
}

/** Tool-belt hit-test: returns a tool id or null. */
export function toolAtPoint(x, y) {
  const px = PANEL.x, py = PANEL.y + 544;
  const bw = (PANEL.w - 28 - 3 * 8) / 4;
  if (y < py + 30 || y > py + 80) return null;
  for (let i = 0; i < 4; i++) {
    const bx = px + 14 + i * (bw + 8);
    if (x >= bx && x <= bx + bw) return ['seed', 'water', 'harvest', 'shovel'][i];
  }
  return null;
}

/** Draw one full frame. `ui` carries hover positions for cursor feedback. */
export function drawGarden(ctx, state, ui, time) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#1d3a24';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  drawHeader(ctx, state);
  drawSky(ctx, time);
  for (let i = 0; i < COLS * ROWS; i++) drawPlot(ctx, state, i, ui.hoverPlot, time);
  drawCalendar(ctx, state);
  drawSeedShop(ctx, state, ui.hoverSeed);
  drawHarvest(ctx, state);
  drawToolBelt(ctx, state, ui.hoverTool);
  drawMessageBar(ctx, state);
  // The watering can in hand follows the cursor while watering.
  if (state.tool === 'water' && ui.mouseInside && ui.mouseX >= GARDEN.x && ui.mouseX <= GARDEN.x + GARDEN.w
    && ui.mouseY >= GARDEN.y && ui.mouseY <= GARDEN.y + GARDEN.h) {
    drawWateringCan(ctx, ui.mouseX + 18, ui.mouseY - 8, 1);
  }
  // Overnight report card
  if (state.dayReport && state.reportTimer > 0) {
    const lines = state.dayReport;
    const h = 34 + lines.length * 20;
    ctx.fillStyle = 'rgba(20,40,24,0.92)';
    roundRect(ctx, CANVAS_W / 2 - 260, 90, 520, h, 12); ctx.fill();
    ctx.strokeStyle = '#f2b705'; ctx.lineWidth = 2;
    roundRect(ctx, CANVAS_W / 2 - 260, 90, 520, h, 12); ctx.stroke();
    ctx.fillStyle = '#ffe08a';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🌙 Laporan Semalam', CANVAS_W / 2, 116);
    ctx.fillStyle = '#fff';
    ctx.font = '13px sans-serif';
    lines.forEach((line, i) => ctx.fillText(line, CANVAS_W / 2, 140 + i * 20));
    ctx.textAlign = 'left';
  }
}
