# Duskwild

[![make.fun bounty](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![make.fun rank](https://make.fun/badge/best-survival-game-20261130-2200/avisii1680769-cell/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![make.fun reward](https://make.fun/badge/best-survival-game-20261130-2200/avisii1680769-cell/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

An original top-down survival game, built for make.fun's
"best-survival-game-20261130-2200" bounty, $100 in USDC.

**Duskwild** — one survivor in a wild clearing. Days last about two
minutes: bright day, amber dusk, dark night. Gather by day, build by
dusk, and do not let the wolves find you after dark. Survive 3 days
to win.

- Gather: chop a tree (+2 wood, it regrows at dawn), mine a rock
  (+2 stone), pick a berry bush (+3 berries). Hunger drains steadily;
  at 0 it drains health. Eating a berry restores hunger (+25) and a
  little health (+5).
- Build: a campfire (5 wood + 3 stone) throws warm light at night and
  wolves keep their distance from it; a shelter / lean-to (8 wood)
  slowly heals anyone resting beside it.
- Threat: wolves spawn at night — 1 on night 1, more later — stalk the
  survivor and circle a lit campfire at a distance. A bite is −12
  health; two axe swings drive a wolf off. At dawn the wolves flee.
- Feel: a sun/moon time dial, health and hunger bars with numbers, a
  small inventory, a wolves-sighted warning at night, floating pickup
  text, hurt flashes, and procedural WebAudio sounds (chop thunk,
  pickup blip, fire crackle, wolf growl, hurt thud, dawn chime). No
  audio files. All art is drawn on canvas: green clearing, amber dusk,
  deep-blue night, fire glow.

## Controls

- **WASD / arrows** move, **Space** swing the axe, **E** or click to
  interact (chop / mine / pick), **Q** eat a berry, **B** build menu,
  **P** pause, **M** mute. Click Start / build / rematch buttons with
  the mouse.

## Play it

Static files under `game/` — no build step, no network request. Serve
the folder with any static server and open `game/index.html` in desktop
Chrome, or run `node serve.ts` and open http://localhost:8080.

## Files

- `game/index.html` — shell, canvas, HUD text, controls help.
- `game/style.css` — page, canvas frame, HUD styling.
- `game/src/config.js` — world size, day length, costs, damage, spawn table.
- `game/src/input.js` — keyboard + mouse input, build menu clicks.
- `game/src/world.js` — terrain generation, trees/rocks/bushes/pond, regrowth.
- `game/src/player.js` — movement, gathering, axe swing, eating.
- `game/src/survival.js` — hunger/health drain, day/night clock, wolf spawns.
- `game/src/crafting.js` — build menu, campfire/shelter placement and effects.
- `game/src/wolves.js` — wolf AI (stalk, circle fire, bite, flee at dawn).
- `game/src/render.js` — terrain, player, fire glow, night darkness, HUD.
- `game/src/audio.js` — procedural WebAudio sound effects.
- `game/src/shots.js` — deterministic `?shot=start|play|end` poses for screenshots.
- `game/src/main.js` — loop, days, win/lose, state machine.
- `main.ts` — copies `game/` and `screenshots/` to the output and writes
  `dossier.json`.
- `serve.ts` — local static server for testing.
