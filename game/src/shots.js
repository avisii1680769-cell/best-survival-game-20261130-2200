// The screenshot scenes behind ?shot=start|play|end. Each one sets the
// real game state directly — same world seed, same poses every time — so
// the frame is what the game really looks like and the same seed always
// gives the same frame. No simulated play: the states are posed from the
// game's own rules (gathered wood, a lit campfire, a wolf at the treeline).

import { DAY_LENGTH, DUSK_START, NIGHT_START } from './config.js';
import { createWolf } from './wolves.js';
import { SCREEN_TITLE, SCREEN_PLAY } from './render.js';

/**
 * Place the survivor in open ground with a campfire already burning.
 * The survivor stands in the clear centre of the frame (the camera
 * centres on them), the chopped tree just to their right, the fire
 * below-right, the shelter below-left — nothing occluding the survivor.
 */
function stageCamp(game, timeOfDay, hunger, health) {
  const g = game;
  g.survival.timeOfDay = timeOfDay;
  g.survival.hunger = hunger;
  g.survival.health = health;
  g.player.x = 1150;
  g.player.y = 650;
  // A tree just in reach, already chopped for the wood in the pack:
  // the nearest tree to the survivor, or one moved beside them.
  let tree = null;
  let treeD = Infinity;
  for (const t of g.world.trees) {
    if (!t.alive) continue;
    const d = Math.hypot(t.x - g.player.x, t.y - g.player.y);
    if (d < treeD) { treeD = d; tree = t; }
  }
  if (tree && treeD > 260) {
    tree.x = g.player.x + 95;
    tree.y = g.player.y - 25;
  }
  if (tree) tree.alive = false;
  g.inventory.wood = 7;
  g.inventory.stone = 4;
  g.inventory.berries = 5;
  g.buildings.push({ kind: 'campfire', x: g.player.x + 180, y: g.player.y + 60, lit: true, flicker: 0.4 });
  g.buildings.push({ kind: 'shelter', x: g.player.x - 200, y: g.player.y + 40, lit: false, flicker: 0 });
  g.player.swingTimer = 0.2;
  g.player.facing = 1;
}

/**
 * Set the game to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, game) {
  if (name === 'play') {
    // Dusk, day 1: chopping a tree, campfire lit, a wolf at the treeline,
    // hunger down to ~60 after a day of gathering. The wolf stands in
    // open ground at the right of the frame, clearly in view.
    stageCamp(game, DUSK_START + 6, 60, 92);
    const wolf = createWolf(game.player.x + 380, game.player.y - 30, 99);
    wolf.state = 'stalk';
    game.wolves.push(wolf);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    // Night, day 2: the campfire glows, the shelter stands, the wolf that
    // came at dusk has been driven off and is fleeing into the dark —
    // still in frame at the right, with its floater beside it.
    game.survival.day = 2;
    stageCamp(game, NIGHT_START + 12, 45, 76);
    const wolf = createWolf(game.player.x + 370, game.player.y - 60, 55);
    wolf.state = 'driven';
    wolf.fleeX = 0.8;
    wolf.fleeY = -0.6;
    game.wolves.push(wolf);
    game.floaters.push({ x: wolf.x, y: wolf.y - 40, text: 'Wolf driven off!', color: '#ffd98a', ttl: 1 });
    return { screen: SCREEN_PLAY };
  }
  // Start: title screen, day 1 morning, survivor idle in the clearing,
  // full health and hunger, empty pack.
  game.survival.timeOfDay = 8;
  game.survival.hunger = 100;
  game.survival.health = 100;
  game.player.x = 1000;
  game.player.y = 700;
  return { screen: SCREEN_TITLE };
}
