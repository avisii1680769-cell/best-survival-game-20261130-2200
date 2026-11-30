// Terrain generation for Duskwild: a wild clearing with trees, rocks,
// berry bushes, a pond and grass tufts, placed by a seeded random so the
// same seed always grows the same clearing. Resources felled or emptied
// regrow at dawn of the next day.

import { WORLD, mulberry32 } from './config.js';

const POND = { x: 1560, y: 300, rx: 190, ry: 120 };
const CLEARING = { x: 1000, y: 700, r: 330 };

function farFromPond(x, y, margin) {
  const dx = (x - POND.x) / (POND.rx + margin);
  const dy = (y - POND.y) / (POND.ry + margin);
  return dx * dx + dy * dy > 1;
}

function scatter(random, count, margin, avoidClearing) {
  const spots = [];
  let guard = 0;
  while (spots.length < count && guard < count * 40) {
    guard += 1;
    const x = 60 + random() * (WORLD.width - 120);
    const y = 60 + random() * (WORLD.height - 120);
    if (!farFromPond(x, y, margin)) continue;
    if (avoidClearing) {
      const dx = x - CLEARING.x;
      const dy = y - CLEARING.y;
      if (dx * dx + dy * dy < CLEARING.r * CLEARING.r) continue;
    }
    if (spots.some((s) => (s.x - x) ** 2 + (s.y - y) ** 2 < 70 * 70)) continue;
    spots.push({ x, y });
  }
  return spots;
}

/** Build a fresh world for `seed`. */
export function generateWorld(seed) {
  const random = mulberry32(seed);
  const trees = scatter(random, 42, 60, false).map((s, i) => ({
    id: `tree-${i}`, kind: 'tree', x: s.x, y: s.y, alive: true,
    sway: random() * Math.PI * 2, size: 0.85 + random() * 0.4,
  }));
  const rocks = scatter(random, 18, 40, false).map((s, i) => ({
    id: `rock-${i}`, kind: 'rock', x: s.x, y: s.y, alive: true,
    size: 0.8 + random() * 0.5,
  }));
  const bushes = scatter(random, 14, 40, true).map((s, i) => ({
    id: `bush-${i}`, kind: 'bush', x: s.x, y: s.y, alive: true, berries: true,
    size: 0.9 + random() * 0.3,
  }));
  const grass = [];
  for (let i = 0; i < 130; i += 1) {
    grass.push({
      x: random() * WORLD.width, y: random() * WORLD.height,
      phase: random() * Math.PI * 2, tall: 6 + random() * 8,
    });
  }
  const flowers = [];
  for (let i = 0; i < 26; i += 1) {
    const x = random() * WORLD.width;
    const y = random() * WORLD.height;
    if (!farFromPond(x, y, 10)) continue;
    flowers.push({ x, y, color: ['#e8d44d', '#e87ab0', '#f2f2f2'][i % 3] });
  }
  return { seed, trees, rocks, bushes, grass, flowers, pond: POND, clearing: CLEARING };
}

/** All gatherable resources, alive or spent, in one list. */
export function allResources(world) {
  return [...world.trees, ...world.rocks, ...world.bushes];
}

/** Nearest living resource within `reach` of (x, y), or null. */
export function nearestResource(world, x, y, reach) {
  let best = null;
  let bestD = reach;
  for (const r of allResources(world)) {
    if (!r.alive) continue;
    if (r.kind === 'bush' && !r.berries) continue;
    const d = Math.hypot(r.x - x, r.y - y);
    if (d < bestD) { bestD = d; best = r; }
  }
  return best;
}

/** Is (x, y) inside the pond (unwalkable water)? */
export function inPond(world, x, y, pad) {
  const dx = (x - world.pond.x) / (world.pond.rx + pad);
  const dy = (y - world.pond.y) / (world.pond.ry + pad);
  return dx * dx + dy * dy < 1;
}

/** A tree falls: it becomes a stump that regrows at dawn. */
export function fellTree(tree) { tree.alive = false; }

/** A rock is mined out; it regrows at dawn. */
export function mineRock(rock) { rock.alive = false; }

/** A bush is picked bare; its berries regrow at dawn. */
export function pickBush(bush) { bush.berries = false; }

/** At dawn, felled trees and mined rocks return, bushes fruit again. */
export function regrowWorld(world) {
  for (const t of world.trees) t.alive = true;
  for (const r of world.rocks) r.alive = true;
  for (const b of world.bushes) { b.alive = true; b.berries = true; }
}
