// Hunger, health and the day/night clock for Duskwild.
// One day is DAY_LENGTH seconds: bright day, amber dusk, dark night.
// Hunger drains steadily; at 0 it eats health. At dawn the world
// regrows, the wolves flee, and the day counter advances.

import { DAY_LENGTH, DUSK_START, NIGHT_START, DAYS_TO_WIN, SURVIVAL, WOLVES_PER_NIGHT } from './config.js';
import { regrowWorld } from './world.js';
import { spawnWolves, fleeAllWolves } from './wolves.js';

export function createSurvival() {
  return {
    health: SURVIVAL.maxHealth,
    hunger: SURVIVAL.maxHunger,
    day: 1,
    timeOfDay: 0,
    nightSpawned: false,
    won: false,
    dead: false,
  };
}

/** 0 = high noon, 1 = deep night. */
export function darknessAt(timeOfDay) {
  if (timeOfDay < DUSK_START) return 0;
  if (timeOfDay < NIGHT_START) return ((timeOfDay - DUSK_START) / (NIGHT_START - DUSK_START)) * 0.55;
  return 0.55 + ((timeOfDay - NIGHT_START) / (DAY_LENGTH - NIGHT_START)) * 0.25;
}

export function isNight(timeOfDay) {
  return timeOfDay >= NIGHT_START;
}

export function isDusk(timeOfDay) {
  return timeOfDay >= DUSK_START && timeOfDay < NIGHT_START;
}

/** Advance the clock, drain hunger/health, spawn wolves, turn the day. */
export function updateSurvival(game, dt) {
  const s = game.survival;
  s.timeOfDay += dt;

  // Hunger drains; starving drains health.
  s.hunger = Math.max(0, s.hunger - SURVIVAL.hungerDrainPerSecond * dt);
  if (s.hunger <= 0) s.health -= SURVIVAL.starveDamagePerSecond * dt;

  // Shelter: standing near a lean-to slowly heals.
  const shelter = game.buildings.find((b) => b.kind === 'shelter');
  if (shelter && Math.hypot(game.player.x - shelter.x, game.player.y - shelter.y) < SURVIVAL.shelterRadius) {
    s.health = Math.min(SURVIVAL.maxHealth, s.health + SURVIVAL.shelterRegenPerSecond * dt);
  }

  // Wolves arrive once each night, more of them on later nights.
  if (isNight(s.timeOfDay) && !s.nightSpawned) {
    s.nightSpawned = true;
    const count = WOLVES_PER_NIGHT[Math.min(s.day, DAYS_TO_WIN)] ?? 1;
    spawnWolves(game, count);
    game.sfx.growl();
  }

  // Dawn: the day turns over.
  if (s.timeOfDay >= DAY_LENGTH) {
    s.timeOfDay = 0;
    s.nightSpawned = false;
    fleeAllWolves(game);
    regrowWorld(game.world);
    game.sfx.dawn();
    if (s.day >= DAYS_TO_WIN) {
      s.won = true;
    } else {
      s.day += 1;
      game.floaters.push({ x: game.player.x, y: game.player.y - 40, text: `Day ${s.day} — you survived the night`, color: '#ffd98a', ttl: 2 });
    }
  }

  if (s.health <= 0) {
    s.health = 0;
    s.dead = true;
  }
}
