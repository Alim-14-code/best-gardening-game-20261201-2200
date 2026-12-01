// Kebun Asep — mouse + keyboard input: click beds to plant, water and
// harvest; keys pick seeds and tools; N ends the day.
import { CROP_ORDER } from './crops.js';
import { applyTool, buySeed, endDay } from './state.js';
import { plotAtPoint, seedAtPoint, toolAtPoint } from './render.js';
import { playCoin, playError, playHarvest, playPlant, playWater } from './audio.js';

export function createInput(canvas, state, ui, onDayEnd) {
  function canvasPos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function setMessage(text) {
    state.message = text;
    state.messageTimer = 3.2;
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPos(event);
    ui.mouseX = p.x;
    ui.mouseY = p.y;
    ui.mouseInside = true;
    ui.hoverPlot = plotAtPoint(p.x, p.y);
    ui.hoverSeed = seedAtPoint(p.x, p.y);
    ui.hoverTool = toolAtPoint(p.x, p.y);
  });

  canvas.addEventListener('mouseleave', () => {
    ui.mouseInside = false;
    ui.hoverPlot = -1;
    ui.hoverSeed = null;
    ui.hoverTool = null;
  });

  canvas.addEventListener('click', (event) => {
    const p = canvasPos(event);
    const tool = toolAtPoint(p.x, p.y);
    if (tool) {
      state.tool = tool;
      if (tool === 'seed') setMessage(`Menanam ${state.selectedCrop} — klik bedengan kosong.`);
      else if (tool === 'water') setMessage('Kendi air di tangan — klik bedengan untuk menyiram.');
      else if (tool === 'harvest') setMessage('Mode panen — klik tanaman matang.');
      else setMessage('Cangkul — klik tanaman layu.');
      return;
    }
    const seed = seedAtPoint(p.x, p.y);
    if (seed) {
      if (event.shiftKey) {
        const msg = buySeed(state, seed);
        if (msg.includes('dibeli')) playCoin(); else playError();
        setMessage(msg);
      } else {
        state.selectedCrop = seed;
        state.tool = 'seed';
        setMessage(`Benih ${CROP_ORDER.indexOf(seed) + 1}: ${seed} dipilih — klik bedengan kosong. Shift+klik untuk membeli.`);
      }
      return;
    }
    const plot = plotAtPoint(p.x, p.y);
    if (plot >= 0) {
      const before = state.coins;
      const msg = applyTool(state, plot);
      if (msg.includes('ditanam')) playPlant();
      else if (msg.includes('disiram')) playWater();
      else if (msg.includes('dipanen')) { playHarvest(); playCoin(); }
      else if (msg.includes('dibersihkan')) playWater();
      else playError();
      return;
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    const num = parseInt(key, 10);
    if (num >= 1 && num <= CROP_ORDER.length) {
      state.selectedCrop = CROP_ORDER[num - 1];
      state.tool = 'seed';
      setMessage(`Benih ${state.selectedCrop} dipilih — klik bedengan kosong.`);
      return;
    }
    if (key === 'w') {
      state.tool = 'water';
      setMessage('Kendi air di tangan — klik bedengan untuk menyiram.');
    } else if (key === 'h') {
      state.tool = 'harvest';
      setMessage('Mode panen — klik tanaman matang.');
    } else if (key === 'x') {
      state.tool = 'shovel';
      setMessage('Cangkul — klik tanaman layu.');
    } else if (key === 'n') {
      onDayEnd();
    } else if (key === 'r' && state.over) {
      window.dispatchEvent(new CustomEvent('kebunasep:restart'));
    } else if (key === 'm') {
      window.dispatchEvent(new CustomEvent('kebunasep:mute'));
    }
  });
}
