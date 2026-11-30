// Building for Duskwild: campfire and shelter, from gathered wood and
// stone. B opens the build menu; pick a blueprint, then click the ground
// near the survivor to place it. A campfire's light holds wolves off at
// night; a shelter slowly heals anyone standing beside it.

import { BUILD, PLAYER } from './config.js';

export const BUILD_OPTIONS = [
  { kind: 'campfire', name: 'Campfire', wood: BUILD.campfire.wood, stone: BUILD.campfire.stone, blurb: 'Warm light — wolves keep their distance' },
  { kind: 'shelter', name: 'Shelter', wood: BUILD.shelter.wood, stone: BUILD.shelter.stone, blurb: 'Lean-to — rest beside it to heal' },
];

export function createBuildMenu() {
  return { open: false, selected: null };
}

/** Can the inventory pay for this blueprint? */
export function canAfford(inventory, option) {
  return inventory.wood >= option.wood && inventory.stone >= option.stone;
}

/** Pay for a blueprint (assumes canAfford was true). */
function pay(inventory, option) {
  inventory.wood -= option.wood;
  inventory.stone -= option.stone;
}

/**
 * Try to place the selected blueprint at world coords (x, y).
 * Returns a message for the HUD floater, or null when placement failed.
 */
export function placeBuilding(game, x, y) {
  const menu = game.buildMenu;
  const option = BUILD_OPTIONS.find((o) => o.kind === menu.selected);
  if (!option) return null;
  const { player, inventory } = game;
  if (Math.hypot(x - player.x, y - player.y) > PLAYER.interactReach + 80) {
    return 'Too far — build closer to the survivor';
  }
  if (!canAfford(inventory, option)) {
    return `Need ${option.wood} wood and ${option.stone} stone`;
  }
  pay(inventory, option);
  game.buildings.push({ kind: option.kind, x, y, lit: option.kind === 'campfire', flicker: Math.random() * Math.PI * 2 });
  game.sfx.build();
  menu.selected = null;
  menu.open = false;
  return `${option.name} built!`;
}

/** Toggle the build menu (B), or pick a blueprint with keys 1 / 2. */
export function updateBuildMenu(game) {
  const { input, buildMenu } = game;
  if (input.wasPressed('KeyB')) {
    buildMenu.open = !buildMenu.open;
    if (!buildMenu.open) buildMenu.selected = null;
    return;
  }
  if (!buildMenu.open) return;
  if (input.wasPressed('Digit1')) buildMenu.selected = 'campfire';
  if (input.wasPressed('Digit2')) buildMenu.selected = 'shelter';
  if (input.wasPressed('Escape')) {
    buildMenu.selected = null;
    buildMenu.open = false;
  }
}

/** A lit campfire within `radius` of the player (for light + crackle). */
export function nearLitFire(game, radius) {
  return game.buildings.some(
    (b) => b.kind === 'campfire' && b.lit && Math.hypot(b.x - game.player.x, b.y - game.player.y) < radius,
  );
}
