[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/tungviperls-rgb/flight-game-20261220-v3/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/tungviperls-rgb/flight-game-20261220-v3/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

# Aurora Post — Mail Flight over the Snow Archipelago

A complete flight game in plain canvas JavaScript: no library, no network,
just static files a desktop browser opens offline. You are the dawn mail
pilot. Under a blue aurora sky you fly a red ski-plane over a chain of snow
islands and frozen sea, thread eight golden rings hung between the islands,
drop mail sacks by parachute onto the glowing village pads, then land on the
ice runway beside the lighthouse before the dawn runs out.

![Threading the first golden ring over the frozen sea](screenshots/1-ring-over-ice.jpg)
![Cockpit view with lit instruments](screenshots/2-cockpit-instruments.jpg)
![Banking over Lantern Bay, mail away](screenshots/3-mail-drop-bank.jpg)
![Final approach to the ice runway](screenshots/4-runway-approach.jpg)

## How to play

Serve the static files and open them in a desktop browser, then click to take off:

```sh
node serve.ts   # then open http://localhost:8080
```

- **Mouse** or **arrow keys / WASD** — steer (pitch and bank)
- **Shift / Ctrl** — throttle up / down
- **Space** — drop a mail sack (aim for the glowing MAIL DROP pads)
- **C** — chase view ⇄ cockpit view with lit gauges
- **P** — pause · **R** — fly again after the report card

The HUD shows heading tape, altitude and speed tapes, throttle, score,
rings, mail and a target arrow. Fly too slowly and you stall; touch down
gently on the runway, lined up and slow, for the landing bonus. Centre hits
on the rings and delivered mail raise your grade toward S — Aurora Ace.

## Run the hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22) copies `game/` and `screenshots/` to the output directory
and writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.

## Layout

- `game/index.html` — the page; loads the ES modules under `game/src/`
- `game/src/config.js` — palette, flight envelope, route, islands
- `game/src/world.js` — deterministic terrain, villages, ice, pines
- `game/src/flight.js` — flight model, rings, mail drops, landing, grading
- `game/src/render.js` — pseudo-3D sky, aurora, terrain, rings, runway
- `game/src/plane.js` — the ski-plane and the lit cockpit
- `game/src/hud.js` — heading/ALT/SPD tapes, title and report screens
- `game/src/input.js` — keyboard + mouse intent
- `game/src/main.js` — game loop and screenshot poses (`?shot=1` … `?shot=4`)
- `screenshots/` — four real renders of the game running
- `main.ts` + `vendor/makefun-game.ts` — the make.fun hand-in

Entered for the make.fun bounty
[Make the best flight game](https://make.fun/bounty/best-flight-game-20261220-1200).
