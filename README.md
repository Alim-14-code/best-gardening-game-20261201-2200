# 🌱 Kebun Asep — Best Gardening Game

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Alim-14-code/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Alim-14-code/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

A complete, original gardening game that plays offline in desktop Chrome from
static files — no build step, no network requests, no libraries.

## How to play

You run a 28-day garden season. Plant seeds, keep the soil wet, and harvest
before crops wilt — then sell at the right week, because every week of the
season pays one crop double.

- **Plant (1–5 / click a seed):** five crops on different schedules —
  Kangkung (2 days, cheap), Cabai (3), Tomat (4), Labu (6, big payoff),
  and rare Melon Musim (5).
- **Water (W / kendi air):** soil moisture carries between days; a crop only
  grows overnight when its soil stayed wet. Dry beds wilt after two dry days.
- **Harvest (H):** click a mature crop to sell it at once. The weekly bonus
  crop sells for ×2 — plant now vs. wait for the season's reward is the
  real choice.
- **Shovel (X):** clear wilted plants. **N** ends the day (with an overnight
  report, sometimes rain). **M** mutes the synthesized sounds. **R** starts
  a new season. Reach **500 coins** by day 28 for Panen Raya!

## Run it

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

Or open `game/index.html` through any static server. Screenshots live in
`screenshots/`; `main.ts` (Node 22) copies `game/` + `screenshots/` to
`/output` and writes `dossier.json`.

## Layout

- `game/index.html`, `game/style.css` — page shell
- `game/src/crops.js` — crop catalogue, season bonus, growth stages
- `game/src/state.js` — beds, soil, water, seeds, harvest, day flow
- `game/src/render.js` — canvas drawing: beds, plants, calendar, inventories
- `game/src/input.js` — mouse + keyboard
- `game/src/audio.js` — synthesized sounds (WebAudio, no files)
- `game/src/demo.js` — real-state presets for screenshots (`?demo=start|growth|harvest`)
- `game/src/main.js` — game loop
- `vendor/makefun-game.ts` — make.fun dossier library, unchanged from the kit

Entry for the make.fun competition
[best-gardening-game-20261201-2200](https://make.fun/c/best-gardening-game-20261201-2200).
