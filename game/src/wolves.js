// Wolf AI for Duskwild. Wolves spawn at night at the treeline, stalk
// the survivor, circle a lit campfire at a distance instead of charging
// through it, bite for damage, and flee at dawn. Two axe swings drive
// one off for good.

import { WOLF, WORLD } from './config.js';
import { mulberry32 } from './config.js';

export function createWolf(x, y, seed) {
  const random = mulberry32(seed);
  return {
    x, y, state: 'stalk', hits: 0,
    biteTimer: 0, growlTimer: 1 + random() * 4,
    angle: random() * Math.PI * 2, fleeX: 0, fleeY: 0,
    phase: random() * Math.PI * 2,
  };
}

/** Spawn `count` wolves at the treeline, away from the player. */
export function spawnWolves(game, count) {
  const random = mulberry32(game.world.seed * 1000 + game.survival.day * 77 + game.wolves.length);
  for (let i = 0; i < count; i += 1) {
    let x = 80 + random() * (WORLD.width - 160);
    let y = 80 + random() * (WORLD.height - 160);
    // Keep the spawn out of the player's sightline: at least 500px away.
    let guard = 0;
    while (Math.hypot(x - game.player.x, y - game.player.y) < 500 && guard < 20) {
      guard += 1;
      x = 80 + random() * (WORLD.width - 160);
      y = 80 + random() * (WORLD.height - 160);
    }
    game.wolves.push(createWolf(x, y, game.world.seed + game.survival.day * 31 + i * 7));
    game.floaters.push({ x: game.player.x, y: game.player.y - 60, text: 'Wolves in the dark…', color: '#ff5a4a', ttl: 2 });
  }
}

/** Every wolf runs for the treeline and is gone. */
export function fleeAllWolves(game) {
  for (const w of game.wolves) {
    if (w.state === 'gone') continue;
    w.state = 'flee';
    const dx = w.x - game.player.x;
    const dy = w.y - game.player.y;
    const len = Math.hypot(dx, dy) || 1;
    w.fleeX = dx / len;
    w.fleeY = dy / len;
  }
}

function nearestFire(game, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const b of game.buildings) {
    if (b.kind !== 'campfire') continue;
    const d = Math.hypot(b.x - x, b.y - y);
    if (d < bestD) { bestD = d; best = b; }
  }
  return best ? { fire: best, dist: bestD } : null;
}

/** One wolf's behaviour for a fixed step. */
export function updateWolf(game, wolf, dt) {
  const { player, survival } = game;
  if (wolf.state === 'gone') return;
  wolf.phase += dt * 6;
  if (wolf.biteTimer > 0) wolf.biteTimer -= dt;
  if (wolf.growlTimer > 0) {
    wolf.growlTimer -= dt;
    if (wolf.growlTimer <= 0) {
      wolf.growlTimer = 6 + Math.random() * 6;
      if (Math.hypot(wolf.x - player.x, wolf.y - player.y) < 500) game.sfx.growl();
    }
  }

  if (wolf.state === 'flee' || wolf.state === 'driven') {
    const len = Math.hypot(wolf.fleeX, wolf.fleeY) || 1;
    wolf.x += (wolf.fleeX / len) * WOLF.fleeSpeed * dt;
    wolf.y += (wolf.fleeY / len) * WOLF.fleeSpeed * dt;
    if (wolf.x < -60 || wolf.x > WORLD.width + 60 || wolf.y < -60 || wolf.y > WORLD.height + 60) wolf.state = 'gone';
    return;
  }

  // Stalk: head for the player, unless a lit campfire holds the wolf off.
  const fire = nearestFire(game, wolf.x, wolf.y);
  const dx = player.x - wolf.x;
  const dy = player.y - wolf.y;
  const dist = Math.hypot(dx, dy) || 1;
  if (fire && fire.dist < WOLF.circleRadius + 40 && dist < 420) {
    // Circle the fire at a wary distance, watching the survivor.
    wolf.angle += dt * 0.7;
    const tx = fire.fire.x + Math.cos(wolf.angle) * WOLF.circleRadius;
    const ty = fire.fire.y + Math.sin(wolf.angle) * WOLF.circleRadius;
    const tdx = tx - wolf.x;
    const tdy = ty - wolf.y;
    const td = Math.hypot(tdx, tdy) || 1;
    wolf.x += (tdx / td) * WOLF.speed * 0.8 * dt;
    wolf.y += (tdy / td) * WOLF.speed * 0.8 * dt;
    return;
  }
  wolf.x += (dx / dist) * WOLF.speed * dt;
  wolf.y += (dy / dist) * WOLF.speed * dt;

  // Bite when close, on a cooldown.
  if (dist < WOLF.biteRange && wolf.biteTimer <= 0) {
    wolf.biteTimer = WOLF.biteCooldown;
    survival.health -= WOLF.biteDamage;
    player.hurtFlash = 0.4;
    game.sfx.hurt();
    game.floaters.push({ x: player.x, y: player.y - 34, text: `-${WOLF.biteDamage} health`, color: '#ff5a4a', ttl: 1 });
    game.particles.push({ x: player.x, y: player.y, kind: 'hurt', ttl: 0.4, max: 0.4 });
    // Shove the player a little so one bite does not chain instantly.
    player.x += (dx / dist) * -30;
    player.y += (dy / dist) * -30;
  }
}

/** All living wolves for one fixed step. */
export function updateWolves(game, dt) {
  for (const wolf of game.wolves) updateWolf(game, wolf, dt);
  game.wolves = game.wolves.filter((w) => w.state !== 'gone');
}

/** How many wolves are currently a threat (stalk or circling). */
export function wolvesActive(game) {
  return game.wolves.filter((w) => w.state === 'stalk').length;
}
