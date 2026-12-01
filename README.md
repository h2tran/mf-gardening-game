# Sunpatch Garden

![Sunpatch Garden](https://make.fun/badge/best-gardening-game-20261201-2200.svg)
[![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/h2tran/mf-gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/h2tran/mf-gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

A tiny 2D canvas gardening game: six beds, five crops, four seasons, one
watering can. Plant seeds, keep the soil wet, harvest at the right time, and
sell your crops at the end of each day. Pumpkins love Autumn, sunflowers love
Summer — plan around the seasons to make the most of 28 days.

## How to play

- **Mouse:** click a bed to plant the selected seed, water a thirsty crop, or
  harvest a glowing READY crop. Click a seed row to pick it, `+` to buy one.
- **Keys:** `1–5` pick a seed · `W` water mode · `H` harvest mode ·
  `Space` end the day · `R` restart · `M` mute · `P` pause.
- **Day loop:** crops grow overnight only on watered soil. Rain waters every
  bed for free. Harvest sells automatically at End Day.
- **Seasons:** 4 seasons × 7 days. A crop's favourite season grows it 50%
  faster and pays 25% more. Winter slows everything down.

## Crops

| Crop | Cost | Days | Sells for | Loves |
|------|-----:|-----:|----------:|-------|
| Radish | 5c | 3 | 12c | Spring |
| Carrot | 8c | 4 | 20c | Autumn |
| Tomato | 15c | 6 | 40c | Summer |
| Pumpkin | 25c | 8 | 75c | Autumn |
| Sunflower | 20c | 7 | 60c | Summer |

## Layout

- `game/index.html` — canvas + script tags, nothing external
- `game/src/config.js` — tuning constants (crops, seasons, prices)
- `game/src/audio.js` — WebAudio synth sound effects
- `game/src/input.js` — keyboard + mouse
- `game/src/crops.js` — crop definitions + growth stages
- `game/src/garden.js` — state: plots, moisture, days, seasons, weather, economy, shop
- `game/src/render.js` — canvas drawing: beds, plants, watering can, HUD, calendar, panels
- `game/src/shots.js` — staged screenshot states (`?shot=cover|start|harvest|season`)
- `game/src/main.js` — game loop, states, scoring

Serve locally with `node serve.ts` and open http://localhost:8080. All art is
drawn in code and all sounds are synthesised — no external files, no network.
