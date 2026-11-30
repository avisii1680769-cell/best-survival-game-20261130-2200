// Duskwild: the loop, the days, win / lose, and the state machine.
// One survivor in a wild clearing. Survive 3 days: gather by day, build
// by dusk, keep the wolves off by night. Title -> play -> paused ->
// win / over, with a rematch button. ?shot=start|play|end poses the
// game for screenshots instead of playing it.

import { FIELD, WORLD, STEP, DAY_LENGTH } from './config.js';
import { Input } from './input.js';
import { SoundFX } from './audio.js';
import { generateWorld } from './world.js';
import { createPlayer, updatePlayer, eatBerry } from './player.js';
import { createSurvival, updateSurvival } from './survival.js';
import { updateWolves } from './wolves.js';
import { createBuildMenu, updateBuildMenu, placeBuilding, BUILD_OPTIONS } from './crafting.js';
import { render, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_WIN, SCREEN_OVER, TITLE_START_BUTTON, OVER_BUTTON, BUILD_BUTTONS } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
const SEED = Number.isInteger(seedParam) && seedParam > 0 ? seedParam : 1;
const SHOT = params.get('shot');

/** A fresh game: new world, new survivor, empty pack, day 1 morning. */
function createGame(input, sfx) {
  return {
    screen: SCREEN_TITLE,
    world: generateWorld(SEED),
    player: createPlayer(),
    survival: createSurvival(),
    inventory: { wood: 0, stone: 0, berries: 0 },
    buildings: [],
    wolves: [],
    buildMenu: createBuildMenu(),
    input: input ?? new Input(canvas),
    sfx: sfx ?? new SoundFX(),
    camera: { x: 0, y: 0 },
    time: 0,
    floaters: [],
    particles: [],
    stats: { wood: 0, stone: 0, berries: 0, wolvesDriven: 0 },
  };
}

let game = createGame();

/** Start over from day 1 after a win, a loss, or the rematch button. */
function resetGame() {
  // Reuse the input and sound objects, so no listeners are added twice.
  game = createGame(game.input, game.sfx);
  game.screen = SCREEN_PLAY;
  window.__game = game;
}

function pointInRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

/** Clicks on the title / end screens and the build menu, before play input. */
function handleScreenClicks() {
  const click = game.input.takeClick();
  if (!click) return;
  game.sfx.ensure();
  if (game.screen === SCREEN_TITLE) {
    if (pointInRect(click.x, click.y, TITLE_START_BUTTON)) game.screen = SCREEN_PLAY;
    return;
  }
  if (game.screen === SCREEN_WIN || game.screen === SCREEN_OVER) {
    if (pointInRect(click.x, click.y, OVER_BUTTON)) resetGame();
    return;
  }
  if (game.screen !== SCREEN_PLAY) return;
  if (game.buildMenu.open) {
    for (const btn of BUILD_BUTTONS) {
      if (pointInRect(click.x, click.y, btn)) {
        game.buildMenu.selected = btn.kind;
        return;
      }
    }
    if (game.buildMenu.selected) {
      const wx = click.x + game.camera.x;
      const wy = click.y + game.camera.y;
      const msg = placeBuilding(game, wx, wy);
      if (msg) game.floaters.push({ x: game.player.x, y: game.player.y - 44, text: msg, color: '#ffd98a', ttl: 1.6 });
    }
  }
}

/** Keep the camera centred on the survivor, clamped to the world. */
function updateCamera() {
  const maxX = Math.max(0, WORLD.width - FIELD.width);
  const maxY = Math.max(0, WORLD.height - FIELD.height);
  game.camera.x = Math.max(0, Math.min(maxX, game.player.x - FIELD.width / 2));
  game.camera.y = Math.max(0, Math.min(maxY, game.player.y - FIELD.height / 2));
}

/** One fixed simulation step. */
function step(dt) {
  game.time += dt;
  if (game.screen === SCREEN_PLAY) {
    updateBuildMenu(game);
    if (game.input.wasPressed('KeyP')) game.screen = SCREEN_PAUSED;
    if (game.input.wasPressed('KeyM')) game.sfx.toggleMute();
    if (game.input.wasPressed('KeyQ')) eatBerry(game);
    updatePlayer(game, dt);
    updateSurvival(game, dt);
    updateWolves(game, dt);
    for (const f of game.floaters) f.ttl -= dt;
    game.floaters = game.floaters.filter((f) => f.ttl > 0);
    for (const p of game.particles) p.ttl -= dt;
    game.particles = game.particles.filter((p) => p.ttl > 0);
    if (game.survival.won) game.screen = SCREEN_WIN;
    else if (game.survival.dead) game.screen = SCREEN_OVER;
    updateCamera();
  } else if (game.screen === SCREEN_PAUSED) {
    if (game.input.wasPressed('KeyP')) game.screen = SCREEN_PLAY;
    if (game.input.wasPressed('KeyM')) game.sfx.toggleMute();
  }
  game.input.endFrame();
}

/** Fixed-step loop: 60 updates a second whatever the display's rate. */
let last = performance.now();
let acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  acc += Math.min(0.1, (now - last) / 1000);
  last = now;
  if (SHOT) {
    // Screenshot pose: render the staged frame, never advance the rules.
    render(ctx, game);
    game.input.endFrame();
    return;
  }
  handleScreenClicks();
  while (acc >= STEP) {
    step(STEP);
    acc -= STEP;
  }
  render(ctx, game);
}

function resize() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

if (SHOT) {
  const staged = stageShot(SHOT, game);
  game.screen = staged.screen;
  updateCamera();
} else {
  updateCamera();
}

// The playtest hook: the live game state, for the screenshot helper.
window.__game = game;
requestAnimationFrame(frame);
