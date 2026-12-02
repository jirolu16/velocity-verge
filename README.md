# Velocity Verge

[![Best Racing Game](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![Rank](https://make.fun/badge/best-racing-game-20261202-2000/jirolu16/velocity-verge/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![Reward](https://make.fun/badge/best-racing-game-20261202-2000/jirolu16/velocity-verge/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

**VELOCITY VERGE: 3 circuits, 6 rivals, 3 laps, 4 pickups, 2 modes, day-dusk-night**

A top-down circuit racer for desktop Chrome. Out-brake six rivals around three
circuits, grab nitro, shield, repair and grip pickups on the racing line, and
take the chequered flag. Plain ES modules, no network requests, all sound
synthesized in the browser.

## What's inside

- **3 circuits** — Verge Park (day), Harbour Loop (dusk) and Night Ridge (night
  with headlights), each with its own layout, palette and time of day.
- **6 rivals** — Mira, Kaito, Zara, Felix, Nadia and Omar, each with a distinct
  colour, silhouette and pace, rubber-banding to keep the field close.
- **3 laps** per race, with checkpoint gates so cutting a corner cannot skip a lap.
- **4 pickups** on track — nitro boost, shield, repair and grip.
- **2 modes** — Grand Prix (championship over all 3 circuits with points) and
  Time Trial (solo best-lap chase against a ghost of your best lap).
- Live position (1st–7th), lap counter, speed readout, best/last lap times,
  minimap, results screen with full standings and points, engine hum, skid,
  countdown beeps and a chequered-flag fanfare, screen shake, tyre marks and
  dust.

## How to play

Serve the game and open it in desktop Chrome:

```sh
node serve.ts
# open http://localhost:8080
```

Drive with **Arrow keys or WASD** — up accelerates, down brakes (and reverses
when stopped), left/right steer. Brake early into corners; steering hard at
speed slides the tail out and leaves tyre marks. Pickups are collected by
driving over them. **O** toggles autopilot assist, **M** mutes.

From the menu, pick **Grand Prix** or **Time Trial**, pick a circuit, and press
**ENTER** (or click START RACE). Cross the finish line after lap 3 to see the
results; in a Grand Prix, ENTER moves on to the next circuit.

## How it is put together

- `game/index.html` — the page and canvas.
- `game/src/config.js` — circuits, rivals, pickups, points, physics.
- `game/src/track.js` — the closed-loop circuit, projection and dressing.
- `game/src/cars.js` — car entities and the player's arcade physics.
- `game/src/ai.js` — rival drivers and the autopilot.
- `game/src/physics.js` — car contact and pickup collection.
- `game/src/render.js` — the world: track, kerbs, stands, trees, cars, light.
- `game/src/hud.js` — lap, speed, position, minimap, menus, results.
- `game/src/modes.js` — Grand Prix, Time Trial, laps, points, ghost.
- `game/src/sound.js` — synthesized WebAudio: engine, skid, chimes, fanfare.
- `game/src/input.js` — keyboard and mouse.
- `game/src/shots.js` — screenshot staging through the game's own systems.
- `main.ts` — hands the game in with the vendored make.fun dossier library.
- `serve.ts` — a tiny static server for local play.

Screenshots are staged renders of the game itself (`?shot=race|night|timetrial|results&seed=7`).

Built by [@j12o](https://make.fun/@j12o) for the [best racing game bounty](https://make.fun/bounty/best-racing-game-20261202-2000). Referral code: [77d34c9m](https://make.fun/r/77d34c9m).
