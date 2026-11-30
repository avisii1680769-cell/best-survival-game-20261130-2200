// The survivor: movement, the axe swing, gathering and eating.
// The player gathers by swinging the axe at the nearest resource in
// reach; a click on a resource walks the swing toward it instead.

import { PLAYER, GATHER, SURVIVAL, WORLD, WOLF } from './config.js';
import { nearestResource, fellTree, mineRock, pickBush, inPond } from './world.js';

export function createPlayer() {
  return {
    x: 1000, y: 700, facing: 1, moving: false,
    swingTimer: 0, swingHitDone: false, swingTarget: null,
    hurtFlash: 0, walkPhase: 0,
  };
}

/** Keep the survivor inside the world and out of the pond. */
function clampToWorld(world, player) {
  player.x = Math.max(24, Math.min(WORLD.width - 24, player.x));
  player.y = Math.max(24, Math.min(WORLD.height - 24, player.y));
  if (inPond(world, player.x, player.y, 14)) {
    // Push back out along the shortest axis from the pond centre.
    const dx = (player.x - world.pond.x) / world.pond.rx;
    const dy = (player.y - world.pond.y) / world.pond.ry;
    if (Math.abs(dx) > Math.abs(dy)) player.x = world.pond.x + Math.sign(dx) * (world.pond.rx + 16);
    else player.y = world.pond.y + Math.sign(dy) * (world.pond.ry + 16);
  }
}

/** Start an axe swing, aimed at `target` when one is given. */
export function startSwing(player, target) {
  if (player.swingTimer > 0) return false;
  player.swingTimer = PLAYER.swingSeconds;
  player.swingHitDone = false;
  player.swingTarget = target;
  return true;
}

/** Resolve a swing's hit halfway through, once per swing. */
function resolveSwing(game) {
  const { player, world, inventory, sfx, wolves } = game;
  // A wolf in reach takes the hit first: two swings drive it off.
  let wolf = null;
  let wolfD = PLAYER.swingReach + 10;
  for (const w of wolves) {
    if (w.state === 'gone') continue;
    const d = Math.hypot(w.x - player.x, w.y - player.y);
    if (d < wolfD) { wolfD = d; wolf = w; }
  }
  if (wolf) {
    // Two axe swings drive a wolf off; the first only knocks it back.
    wolf.hits += 1;
    const dx = wolf.x - player.x;
    const dy = wolf.y - player.y;
    const len = Math.hypot(dx, dy) || 1;
    wolf.x += (dx / len) * 46;
    wolf.y += (dy / len) * 46;
    if (wolf.hits >= WOLF.hitsToDriveOff) {
      wolf.state = 'driven';
      wolf.fleeX = dx / len;
      wolf.fleeY = dy / len;
      game.stats.wolvesDriven += 1;
      sfx.yelp();
      game.floaters.push({ x: wolf.x, y: wolf.y - 24, text: 'Wolf driven off!', color: '#ffd98a', ttl: 1 });
    } else {
      sfx.chop();
      game.floaters.push({ x: wolf.x, y: wolf.y - 24, text: 'Hit! Once more!', color: '#ffd98a', ttl: 1 });
    }
    return;
  }
  const target = player.swingTarget ?? nearestResource(world, player.x, player.y, PLAYER.gatherReach);
  if (!target) return;
  if (target.kind === 'tree') {
    fellTree(target);
    inventory.wood += GATHER.treeWood;
    game.stats.wood += GATHER.treeWood;
    sfx.chop();
    game.floaters.push({ x: target.x, y: target.y - 40, text: `+${GATHER.treeWood} wood`, color: '#ffd98a', ttl: 1.2 });
  } else if (target.kind === 'rock') {
    mineRock(target);
    inventory.stone += GATHER.rockStone;
    game.stats.stone += GATHER.rockStone;
    sfx.mine();
    game.floaters.push({ x: target.x, y: target.y - 30, text: `+${GATHER.rockStone} stone`, color: '#d8d8e0', ttl: 1.2 });
  } else if (target.kind === 'bush') {
    pickBush(target);
    inventory.berries += GATHER.bushBerries;
    game.stats.berries += GATHER.bushBerries;
    sfx.pickup();
    game.floaters.push({ x: target.x, y: target.y - 26, text: `+${GATHER.bushBerries} berries`, color: '#ff9db4', ttl: 1.2 });
  }
  game.particles.push({ x: target.x, y: target.y, kind: target.kind, ttl: 0.5, max: 0.5 });
}

/** Eat one berry: restores hunger and a little health. */
export function eatBerry(game) {
  const { inventory, survival, sfx } = game;
  if (inventory.berries <= 0) return false;
  if (survival.hunger >= SURVIVAL.maxHunger && survival.health >= SURVIVAL.maxHealth) return false;
  inventory.berries -= 1;
  survival.hunger = Math.min(SURVIVAL.maxHunger, survival.hunger + SURVIVAL.berryHunger);
  survival.health = Math.min(SURVIVAL.maxHealth, survival.health + SURVIVAL.berryHealth);
  sfx.eat();
  game.floaters.push({ x: game.player.x, y: game.player.y - 34, text: `+${SURVIVAL.berryHunger} hunger`, color: '#ff9db4', ttl: 1 });
  return true;
}

/** Move, swing and interact for one fixed step. */
export function updatePlayer(game, dt) {
  const { player, input, world } = game;
  const move = input.moveVector();
  player.moving = move.x !== 0 || move.y !== 0;
  if (player.moving) {
    player.x += move.x * PLAYER.speed * dt;
    player.y += move.y * PLAYER.speed * dt;
    player.facing = move.x !== 0 ? Math.sign(move.x) : player.facing;
    player.walkPhase += dt * 10;
  }
  clampToWorld(world, player);
  if (player.hurtFlash > 0) player.hurtFlash -= dt;

  // Swing: Space, or a click near a resource / wolf.
  if (input.wasPressed('Space')) {
    if (startSwing(player, null)) game.sfx.swing();
  }
  // A click is only the player's when the build menu is closed; the menu
  // (handled in main.js, before this update) takes its clicks first.
  if (!game.buildMenu.open) {
    const click = input.takeClick();
    if (click && game.screen === 'play') {
      const wx = click.x + game.camera.x;
      const wy = click.y + game.camera.y;
      const target = nearestResource(world, wx, wy, 60);
      const wolfNear = game.wolves.find((w) => w.state !== 'gone' && Math.hypot(w.x - wx, w.y - wy) < 50);
      if ((target || wolfNear) && Math.hypot(wx - player.x, wy - player.y) < PLAYER.interactReach) {
        if (startSwing(player, target)) game.sfx.swing();
      }
    }
  }
  // E interacts with the nearest resource in reach.
  if (input.wasPressed('KeyE')) {
    const target = nearestResource(world, player.x, player.y, PLAYER.gatherReach);
    if (target && startSwing(player, target)) game.sfx.swing();
  }
  if (player.swingTimer > 0) {
    player.swingTimer -= dt;
    if (!player.swingHitDone && player.swingTimer <= PLAYER.swingSeconds / 2) {
      player.swingHitDone = true;
      resolveSwing(game);
    }
    if (player.swingTimer <= 0) player.swingTarget = null;
  }
}
