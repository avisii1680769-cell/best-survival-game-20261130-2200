// All drawing for Duskwild: the clearing, the survivor, wolves, fire
// glow, night darkness, the HUD and the title / win / lose screens.
// One logical frame is 1280x720; the camera follows the survivor.

import { FIELD, WORLD, PALETTE, FONT, DAY_LENGTH, DUSK_START, NIGHT_START, DAYS_TO_WIN, BUILD, SURVIVAL } from './config.js';
import { darknessAt, isNight, isDusk } from './survival.js';
import { BUILD_OPTIONS, canAfford } from './crafting.js';
import { wolvesActive } from './wolves.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_WIN = 'win';
export const SCREEN_OVER = 'over';

export const TITLE_START_BUTTON = { x: 530, y: 452, w: 220, h: 58 };
export const OVER_BUTTON = { x: 530, y: 470, w: 220, h: 58 };
export const BUILD_MENU = { x: 860, y: 150, w: 360, h: 210 };
export const BUILD_BUTTONS = [
  { kind: 'campfire', x: 880, y: 210, w: 320, h: 64 },
  { kind: 'shelter', x: 880, y: 286, w: 320, h: 64 },
];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * f));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * f));
  const b = Math.min(255, Math.round((n & 255) * f));
  return `rgb(${r},${g},${b})`;
}

/** Grass colour for the current light. */
function grassColor(dark) {
  if (dark < 0.1) return PALETTE.grassDay;
  if (dark < 0.55) return PALETTE.grassDusk;
  return PALETTE.grassNight;
}

function drawPond(ctx, game, dark) {
  const p = game.world.pond;
  ctx.fillStyle = dark > 0.5 ? PALETTE.pondNight : PALETTE.pond;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(240, 240, 220, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y - 12, p.rx * 0.6, p.ry * 0.45, 0, Math.PI * 1.05, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = 'rgba(240, 240, 220, 0.8)';
  ctx.font = 'italic 15px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText('Stillwater Pond', p.x, p.y + 6);
}

function drawTree(ctx, tree, dark) {
  const leaf = dark > 0.5 ? shade(PALETTE.treeLeaf, 0.55) : dark > 0.1 ? PALETTE.treeLeafDusk : PALETTE.treeLeaf;
  if (!tree.alive) {
    // Stump with a fallen log beside it.
    ctx.fillStyle = shade(PALETTE.treeTrunk, 0.8);
    ctx.beginPath();
    ctx.arc(tree.x, tree.y, 10 * tree.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = shade(PALETTE.treeTrunk, 0.6);
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(tree.x + 8, tree.y + 6);
    ctx.lineTo(tree.x + 34, tree.y + 18);
    ctx.stroke();
    return;
  }
  const sway = Math.sin(Date.now() / 900 + tree.sway) * 2;
  ctx.fillStyle = shade(PALETTE.treeTrunk, dark > 0.5 ? 0.7 : 1);
  ctx.fillRect(tree.x - 4 * tree.size, tree.y - 6, 8 * tree.size, 22);
  ctx.fillStyle = leaf;
  ctx.beginPath();
  ctx.arc(tree.x + sway, tree.y - 26 * tree.size, 26 * tree.size, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(tree.x - 14 * tree.size + sway, tree.y - 10 * tree.size, 17 * tree.size, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(tree.x + 15 * tree.size + sway, tree.y - 10 * tree.size, 17 * tree.size, 0, Math.PI * 2);
  ctx.fill();
}

function drawRock(ctx, rock, dark) {
  if (!rock.alive) return;
  ctx.fillStyle = dark > 0.5 ? shade(PALETTE.rock, 0.55) : PALETTE.rock;
  ctx.beginPath();
  ctx.moveTo(rock.x - 20 * rock.size, rock.y + 8);
  ctx.lineTo(rock.x - 12 * rock.size, rock.y - 14 * rock.size);
  ctx.lineTo(rock.x + 10 * rock.size, rock.y - 16 * rock.size);
  ctx.lineTo(rock.x + 20 * rock.size, rock.y + 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = dark > 0.5 ? shade(PALETTE.rockDark, 0.6) : PALETTE.rockDark;
  ctx.beginPath();
  ctx.moveTo(rock.x - 8 * rock.size, rock.y + 8);
  ctx.lineTo(rock.x - 2 * rock.size, rock.y - 10 * rock.size);
  ctx.lineTo(rock.x + 8 * rock.size, rock.y + 8);
  ctx.closePath();
  ctx.fill();
}

function drawBush(ctx, bush, dark) {
  ctx.fillStyle = dark > 0.5 ? shade('#3d6b35', 0.6) : '#3d6b35';
  ctx.beginPath();
  ctx.arc(bush.x, bush.y - 6, 20 * bush.size, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(bush.x - 14 * bush.size, bush.y + 2, 13 * bush.size, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(bush.x + 14 * bush.size, bush.y + 2, 13 * bush.size, 0, Math.PI * 2);
  ctx.fill();
  if (bush.berries) {
    ctx.fillStyle = PALETTE.berry;
    for (const [ox, oy] of [[-10, -12], [6, -16], [12, -2], [-2, 2], [0, -8]]) {
      ctx.beginPath();
      ctx.arc(bush.x + ox * bush.size, bush.y + oy * bush.size, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawCampfire(ctx, fire, time) {
  const flicker = 1 + Math.sin(time * 9 + fire.flicker) * 0.12 + Math.sin(time * 23 + fire.flicker) * 0.06;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(fire.x, fire.y, 10, fire.x, fire.y, BUILD.campfire.lightRadius * flicker);
  glow.addColorStop(0, 'rgba(255, 170, 60, 0.55)');
  glow.addColorStop(0.5, 'rgba(255, 110, 40, 0.18)');
  glow.addColorStop(1, 'rgba(255, 110, 40, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(fire.x, fire.y, BUILD.campfire.lightRadius * flicker, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Stone ring.
  ctx.fillStyle = PALETTE.rockDark;
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(fire.x + Math.cos(a) * 16, fire.y + Math.sin(a) * 12, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Logs + flame.
  ctx.strokeStyle = PALETTE.treeTrunk;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(fire.x - 12, fire.y + 4);
  ctx.lineTo(fire.x + 12, fire.y - 4);
  ctx.moveTo(fire.x + 12, fire.y + 4);
  ctx.lineTo(fire.x - 12, fire.y - 4);
  ctx.stroke();
  ctx.fillStyle = PALETTE.fireOuter;
  ctx.beginPath();
  ctx.moveTo(fire.x, fire.y - 26 * flicker);
  ctx.quadraticCurveTo(fire.x + 12, fire.y - 6, fire.x, fire.y + 4);
  ctx.quadraticCurveTo(fire.x - 12, fire.y - 6, fire.x, fire.y - 26 * flicker);
  ctx.fill();
  ctx.fillStyle = PALETTE.fireCore;
  ctx.beginPath();
  ctx.moveTo(fire.x, fire.y - 16 * flicker);
  ctx.quadraticCurveTo(fire.x + 7, fire.y - 2, fire.x, fire.y + 4);
  ctx.quadraticCurveTo(fire.x - 7, fire.y - 2, fire.x, fire.y - 16 * flicker);
  ctx.fill();
}

function drawShelter(ctx, shelter, dark) {
  ctx.fillStyle = dark > 0.5 ? shade(PALETTE.treeTrunk, 0.7) : PALETTE.treeTrunk;
  ctx.beginPath();
  ctx.moveTo(shelter.x - 34, shelter.y + 14);
  ctx.lineTo(shelter.x - 26, shelter.y - 30);
  ctx.lineTo(shelter.x + 30, shelter.y - 30);
  ctx.lineTo(shelter.x + 38, shelter.y + 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = dark > 0.5 ? shade('#7a8a3a', 0.6) : '#7a8a3a';
  ctx.beginPath();
  ctx.moveTo(shelter.x - 26, shelter.y - 30);
  ctx.lineTo(shelter.x + 30, shelter.y - 30);
  ctx.lineTo(shelter.x + 34, shelter.y - 18);
  ctx.lineTo(shelter.x - 30, shelter.y - 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2e2118';
  ctx.fillRect(shelter.x - 20, shelter.y - 16, 40, 30);
}

function drawPlayer(ctx, game) {
  const p = game.player;
  const bob = p.moving ? Math.sin(p.walkPhase) * 2 : 0;
  const hurt = p.hurtFlash > 0;
  ctx.save();
  ctx.translate(p.x, p.y + bob);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 16, 15, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: shirt, head, hat.
  ctx.fillStyle = hurt ? '#e8e8e8' : PALETTE.playerShirt;
  ctx.beginPath();
  ctx.arc(0, 2, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hurt ? '#e8e8e8' : PALETTE.playerSkin;
  ctx.beginPath();
  ctx.arc(0, -14, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a4632';
  ctx.beginPath();
  ctx.arc(0, -17, 10, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-11, -18, 22, 3);
  // Axe: held out while swinging, resting on the shoulder otherwise.
  const swing = p.swingTimer > 0 ? 1 - p.swingTimer / 0.38 : 0;
  const axeAngle = p.swingTimer > 0 ? -1.9 + swing * 2.6 : -0.5;
  ctx.save();
  ctx.translate(10 * p.facing, 0);
  ctx.rotate(axeAngle * p.facing);
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(16, -6);
  ctx.stroke();
  ctx.fillStyle = '#c8ccd4';
  ctx.beginPath();
  ctx.moveTo(16, -14);
  ctx.lineTo(26, -6);
  ctx.lineTo(16, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

function drawWolf(ctx, wolf, time) {
  if (wolf.state === 'gone') return;
  const bob = Math.sin(wolf.phase) * 2;
  const fleeing = wolf.state === 'flee' || wolf.state === 'driven';
  const dir = wolf.x < 1000 ? 1 : -1;
  ctx.save();
  ctx.translate(wolf.x, wolf.y + bob);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 18, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tail.
  ctx.strokeStyle = PALETTE.wolf;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-18 * dir, 0);
  ctx.quadraticCurveTo(-30 * dir, -6 + (fleeing ? -6 : 0), -26 * dir, -14);
  ctx.stroke();
  // Body + head.
  ctx.fillStyle = PALETTE.wolf;
  ctx.beginPath();
  ctx.ellipse(0, 0, 22, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(20 * dir, -8, 11, 0, Math.PI * 2);
  ctx.fill();
  // Ears.
  ctx.beginPath();
  ctx.moveTo(14 * dir, -16);
  ctx.lineTo(18 * dir, -26);
  ctx.lineTo(23 * dir, -15);
  ctx.closePath();
  ctx.fill();
  // Snout + glowing eyes.
  ctx.fillStyle = '#3a3f4c';
  ctx.beginPath();
  ctx.ellipse(30 * dir, -6, 7, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.wolfEye;
  ctx.beginPath();
  ctx.arc(22 * dir, -10, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBar(ctx, x, y, w, h, frac, color, label, value) {
  ctx.fillStyle = PALETTE.barBack;
  roundRect(ctx, x, y, w, h, 5);
  ctx.fill();
  ctx.fillStyle = color;
  roundRect(ctx, x + 2, y + 2, Math.max(0, (w - 4) * Math.max(0, Math.min(1, frac))), h - 4, 4);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 14px ' + FONT;
  ctx.textAlign = 'left';
  ctx.fillText(`${label} ${value}`, x + 8, y + h / 2 + 5);
}

function drawDial(ctx, game) {
  const cx = 640;
  const cy = 44;
  const r = 26;
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 8, 0, Math.PI * 2);
  ctx.fill();
  const t = game.survival.timeOfDay / DAY_LENGTH;
  const angle = -Math.PI / 2 + t * Math.PI * 2;
  // Track.
  ctx.strokeStyle = 'rgba(242, 236, 216, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  // Sun by day, moon by night.
  const sx = cx + Math.cos(angle) * r;
  const sy = cy + Math.sin(angle) * r;
  if (isNight(game.survival.timeOfDay)) {
    ctx.fillStyle = '#e8e4d0';
    ctx.beginPath();
    ctx.arc(sx, sy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.hudPanel;
    ctx.beginPath();
    ctx.arc(sx + 3, sy - 2, 7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#ffcf4d';
    ctx.beginPath();
    ctx.arc(sx, sy, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 15px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText(`Day ${game.survival.day} / ${DAYS_TO_WIN}`, cx, cy + 52);
}

function drawHud(ctx, game) {
  const s = game.survival;
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, 16, 14, 250, 84, 10);
  ctx.fill();
  drawBar(ctx, 28, 24, 226, 22, s.health / SURVIVAL.maxHealth, PALETTE.barHealth, 'Health', Math.ceil(s.health));
  drawBar(ctx, 28, 56, 226, 22, s.hunger / SURVIVAL.maxHunger, PALETTE.barHunger, 'Hunger', Math.ceil(s.hunger));
  drawDial(ctx, game);
  // Inventory, top right.
  const inv = game.inventory;
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, 1014, 14, 250, 84, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 15px ' + FONT;
  ctx.textAlign = 'left';
  ctx.fillText(`Wood ${inv.wood}    Stone ${inv.stone}`, 1030, 40);
  ctx.fillText(`Berries ${inv.berries}  (Q to eat)`, 1030, 66);
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.font = '13px ' + FONT;
  ctx.fillText('B build   Space chop   E gather', 1030, 86);
  // Wolf warning at night.
  const active = wolvesActive(game);
  if (isNight(s.timeOfDay) && active > 0) {
    ctx.fillStyle = 'rgba(120, 10, 10, 0.75)';
    roundRect(ctx, 480, 108, 320, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#ffd0c8';
    ctx.font = 'bold 16px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(`! ${active} ${active === 1 ? 'wolf' : 'wolves'} in the dark — stay by the fire !`, 640, 130);
  } else if (isDusk(s.timeOfDay)) {
    ctx.fillStyle = 'rgba(120, 70, 10, 0.7)';
    roundRect(ctx, 500, 108, 280, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#ffe8c0';
    ctx.font = 'bold 15px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('Dusk — night is coming. Get ready.', 640, 130);
  }
  // Controls hint, bottom.
  ctx.fillStyle = 'rgba(20, 26, 18, 0.55)';
  roundRect(ctx, 16, 686, 560, 22, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.font = '12px ' + FONT;
  ctx.textAlign = 'left';
  ctx.fillText('WASD move · Space / click chop · E gather · Q eat berry · B build · P pause · M mute', 24, 701);
}

function drawBuildMenu(ctx, game) {
  const menu = game.buildMenu;
  ctx.fillStyle = 'rgba(16, 20, 14, 0.88)';
  roundRect(ctx, BUILD_MENU.x, BUILD_MENU.y, BUILD_MENU.w, BUILD_MENU.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#8a7a4a';
  ctx.lineWidth = 2;
  roundRect(ctx, BUILD_MENU.x, BUILD_MENU.y, BUILD_MENU.w, BUILD_MENU.h, 12);
  ctx.stroke();
  ctx.fillStyle = PALETTE.title;
  ctx.font = 'bold 18px ' + FONT;
  ctx.textAlign = 'left';
  ctx.fillText('Build  (B to close)', BUILD_MENU.x + 18, BUILD_MENU.y + 32);
  for (const btn of BUILD_BUTTONS) {
    const opt = BUILD_OPTIONS.find((o) => o.kind === btn.kind);
    const afford = canAfford(game.inventory, opt);
    const selected = menu.selected === btn.kind;
    ctx.fillStyle = selected ? 'rgba(255, 217, 138, 0.3)' : afford ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)';
    roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.title : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = selected ? 2 : 1;
    roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 8);
    ctx.stroke();
    ctx.fillStyle = afford ? PALETTE.hudText : '#8a8570';
    ctx.font = 'bold 15px ' + FONT;
    ctx.fillText(`${opt.name} — ${opt.wood} wood, ${opt.stone} stone`, btn.x + 12, btn.y + 24);
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = '12px ' + FONT;
    ctx.fillText(opt.blurb, btn.x + 12, btn.y + 46);
  }
  if (menu.selected) {
    ctx.fillStyle = PALETTE.title;
    ctx.font = 'bold 14px ' + FONT;
    ctx.fillText('Click the ground near the survivor to place it.', BUILD_MENU.x + 18, BUILD_MENU.y + BUILD_MENU.h - 12);
  }
}

function drawFloaters(ctx, game) {
  // Called inside the camera-translated context, so world coords are
  // drawn as-is: the camera is already subtracted by the transform.
  ctx.textAlign = 'center';
  for (const f of game.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.ttl));
    ctx.fillStyle = f.color;
    ctx.font = 'bold 15px ' + FONT;
    ctx.fillText(f.text, f.x, f.y - (1 - f.ttl) * 20);
  }
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(10, 16, 10, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.title;
  ctx.font = 'bold 84px ' + FONT;
  ctx.fillText('DUSKWILD', 640, 210);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '22px ' + FONT;
  ctx.fillText('One survivor. Three days. A clearing full of teeth.', 640, 260);
  ctx.font = '17px ' + FONT;
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.fillText('Chop wood, mine stone, pick berries — build a campfire and a shelter,', 640, 310);
  ctx.fillText('and do not let the wolves find you after dark.', 640, 336);
  ctx.fillStyle = '#c96a2e';
  roundRect(ctx, TITLE_START_BUTTON.x, TITLE_START_BUTTON.y, TITLE_START_BUTTON.w, TITLE_START_BUTTON.h, 10);
  ctx.fill();
  ctx.fillStyle = '#fff4dc';
  ctx.font = 'bold 24px ' + FONT;
  ctx.fillText('Start surviving', 640, TITLE_START_BUTTON.y + 38);
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.font = '14px ' + FONT;
  ctx.fillText('WASD move · Space chop · E gather · Q eat · B build · P pause · M mute', 640, 560);
  ctx.fillText('Survive 3 days to win. Hunger drains — eat berries. Wolves hunt at night.', 640, 586);
}

function drawEnd(ctx, game, won) {
  ctx.fillStyle = won ? 'rgba(20, 40, 16, 0.72)' : 'rgba(30, 8, 8, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#b8e88a' : '#ff8a7a';
  ctx.font = 'bold 56px ' + FONT;
  ctx.fillText(won ? 'You survived the wilds!' : 'The wilds claimed you', 640, 280);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '22px ' + FONT;
  ctx.fillText(
    won
      ? `Three days and three nights — dawn breaks on Day ${DAYS_TO_WIN + 1}.`
      : `You lasted ${game.survival.day} ${game.survival.day === 1 ? 'day' : 'days'} in the clearing.`,
    640, 340,
  );
  ctx.font = '17px ' + FONT;
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.fillText(`Wood gathered ${game.stats.wood} · Stone ${game.stats.stone} · Berries ${game.stats.berries} · Wolves driven off ${game.stats.wolvesDriven}`, 640, 380);
  ctx.fillStyle = '#c96a2e';
  roundRect(ctx, OVER_BUTTON.x, OVER_BUTTON.y, OVER_BUTTON.w, OVER_BUTTON.h, 10);
  ctx.fill();
  ctx.fillStyle = '#fff4dc';
  ctx.font = 'bold 22px ' + FONT;
  ctx.fillText('Play again', 640, OVER_BUTTON.y + 37);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(10, 14, 10, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 44px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText('Paused', 640, 340);
  ctx.font = '18px ' + FONT;
  ctx.fillText('Press P to keep surviving.', 640, 380);
}

/** Draw the whole frame for the current screen. */
export function render(ctx, game) {
  const dark = darknessAt(game.survival.timeOfDay);
  const cam = game.camera;
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  // Ground.
  ctx.fillStyle = grassColor(dark);
  ctx.fillRect(cam.x - 4, cam.y - 4, FIELD.width + 8, FIELD.height + 8);
  // Grass tufts and flowers.
  ctx.strokeStyle = dark > 0.5 ? 'rgba(140, 180, 110, 0.25)' : 'rgba(40, 90, 30, 0.5)';
  ctx.lineWidth = 2;
  for (const g of game.world.grass) {
    if (g.x < cam.x - 20 || g.x > cam.x + FIELD.width + 20 || g.y < cam.y - 20 || g.y > cam.y + FIELD.height + 20) continue;
    ctx.beginPath();
    ctx.moveTo(g.x, g.y);
    ctx.lineTo(g.x - 3, g.y - g.tall);
    ctx.moveTo(g.x + 3, g.y);
    ctx.lineTo(g.x + 5, g.y - g.tall * 0.8);
    ctx.stroke();
  }
  for (const f of game.world.flowers) {
    if (f.x < cam.x || f.x > cam.x + FIELD.width || f.y < cam.y || f.y > cam.y + FIELD.height) continue;
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  drawPond(ctx, game, dark);
  // Buildings under the trees, so the shelter roof never hides the fire.
  for (const b of game.buildings) {
    if (b.kind === 'shelter') drawShelter(ctx, b, dark);
  }
  for (const t of game.world.trees) drawTree(ctx, t, dark);
  for (const r of game.world.rocks) drawRock(ctx, r, dark);
  for (const b of game.world.bushes) drawBush(ctx, b, dark);
  for (const b of game.buildings) {
    if (b.kind === 'campfire') drawCampfire(ctx, b, game.time);
  }
  // Particles (gather puffs).
  for (const p of game.particles) {
    const a = Math.max(0, p.ttl / p.max);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.kind === 'hurt' ? '#ff5a4a' : '#e8dcc0';
    ctx.beginPath();
    ctx.arc(p.x, p.y - (1 - a) * 18, 5 + (1 - a) * 10, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawPlayer(ctx, game);
  for (const w of game.wolves) drawWolf(ctx, w, game.time);
  drawFloaters(ctx, game);
  ctx.restore();

  // Night darkness: a radial light around the survivor, darker at the edges.
  if (dark > 0.02) {
    const px = game.player.x - cam.x;
    const py = game.player.y - cam.y;
    const grad = ctx.createRadialGradient(px, py, 60, px, py, 620);
    grad.addColorStop(0, `rgba(8, 14, 40, ${dark * 0.25})`);
    grad.addColorStop(1, `rgba(8, 14, 40, ${dark})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  if (isDusk(game.survival.timeOfDay)) {
    ctx.fillStyle = PALETTE.duskOverlay;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  // Fire glow must shine through the dark: redraw it additively on top.
  if (dark > 0.02) {
    ctx.save();
    ctx.translate(-cam.x, -cam.y);
    for (const b of game.buildings) {
      if (b.kind === 'campfire') drawCampfire(ctx, b, game.time);
    }
    ctx.restore();
  }

  drawHud(ctx, game);
  if (game.buildMenu.open) drawBuildMenu(ctx, game);
  if (game.screen === SCREEN_TITLE) drawTitle(ctx, game);
  if (game.screen === SCREEN_WIN) drawEnd(ctx, game, true);
  if (game.screen === SCREEN_OVER) drawEnd(ctx, game, false);
  if (game.screen === SCREEN_PAUSED) drawPaused(ctx);
}
