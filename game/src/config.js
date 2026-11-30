// Every tuning number and colour for Duskwild in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it
// to the window, and a camera follows the survivor around a larger world.

export const FIELD = { width: 1280, height: 720 };

/** The world the survivor walks in, in pixels. */
export const WORLD = { width: 2000, height: 1400 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** One full day (bright day, amber dusk, dark night) in seconds. */
export const DAY_LENGTH = 120;
export const DUSK_START = 75;
export const NIGHT_START = 95;
export const DAYS_TO_WIN = 3;

export const PLAYER = {
  radius: 16,
  speed: 210,
  swingReach: 88,
  swingSeconds: 0.38,
  gatherReach: 96,
  interactReach: 220,
};

export const SURVIVAL = {
  maxHealth: 100,
  maxHunger: 100,
  hungerDrainPerSecond: 0.45,
  starveDamagePerSecond: 2,
  berryHunger: 25,
  berryHealth: 5,
  shelterRegenPerSecond: 3,
  shelterRadius: 120,
};

export const GATHER = {
  treeWood: 2,
  rockStone: 2,
  bushBerries: 3,
};

export const BUILD = {
  campfire: { wood: 5, stone: 3, lightRadius: 230, wolfKeepOut: 165 },
  shelter: { wood: 8, stone: 0 },
};

export const WOLF = {
  speed: 95,
  fleeSpeed: 170,
  biteDamage: 12,
  biteCooldown: 1.4,
  biteRange: 36,
  hitsToDriveOff: 2,
  circleRadius: 175,
};

/** How many wolves stalk the clearing each night, by day number. */
export const WOLVES_PER_NIGHT = { 1: 1, 2: 2, 3: 3 };

export const PALETTE = {
  grassDay: '#5d8a48',
  grassDusk: '#7a6a3e',
  grassNight: '#1d2f22',
  pond: '#4a90b8',
  pondNight: '#16324a',
  treeTrunk: '#6b4a2f',
  treeLeaf: '#2f6b2a',
  treeLeafDusk: '#4a5a22',
  rock: '#8d8d94',
  rockDark: '#6a6a72',
  berry: '#c94f6d',
  playerShirt: '#c96a2e',
  playerSkin: '#e8b98a',
  playerPants: '#4a3b2e',
  wolf: '#5a5f6e',
  wolfEye: '#e8c33c',
  fireCore: '#ffb347',
  fireOuter: '#ff7b2e',
  hudPanel: 'rgba(20, 26, 18, 0.72)',
  hudText: '#f2ecd8',
  hudMuted: '#c9c2a4',
  barHealth: '#d84a3a',
  barHunger: '#e8a13c',
  barBack: 'rgba(0, 0, 0, 0.55)',
  title: '#ffd98a',
  danger: '#ff5a4a',
  nightOverlay: 'rgba(8, 14, 40, 0.55)',
  duskOverlay: 'rgba(214, 120, 40, 0.18)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Deterministic random number generator (mulberry32) for world gen and shots. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
