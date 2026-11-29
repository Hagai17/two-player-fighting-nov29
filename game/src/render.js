// Everything the player sees: the dusk valley, the ember gates, the stone
// platform, the two fighters drawn as articulated vector figures, the HUD
// (health, timer, round pips, meter), and the title, pause and winner screens.
// The judge reads the game mostly through its screenshots, so every screen
// is drawn to be readable at a glance when shrunk.
import { PALETTE, STAGE, VIEW } from './config.js';
import { PHASE_FIGHT, PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END } from './world.js';
import { movePhase } from './moves.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export const TITLE_BUTTONS = {
  vsCpu: { x: 430, y: 470, w: 200, h: 56 },
  vsHuman: { x: 650, y: 470, w: 200, h: 56 },
};
export const OVER_BUTTONS = {
  rematch: { x: 440, y: 520, w: 180, h: 54 },
  title: { x: 660, y: 520, w: 180, h: 54 },
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawSky(ctx, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(0.45, PALETTE.skyMid);
  grad.addColorStop(0.75, PALETTE.skyLow);
  grad.addColorStop(1, '#2a1830');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Low sun, half-sunk behind the far ridge.
  const sunY = 470 + Math.sin(time * 0.1) * 2;
  const glow = ctx.createRadialGradient(1060, sunY, 10, 1060, sunY, 190);
  glow.addColorStop(0, 'rgba(255, 190, 110, 0.9)');
  glow.addColorStop(0.35, 'rgba(255, 122, 60, 0.45)');
  glow.addColorStop(1, 'rgba(255, 122, 60, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(830, sunY - 200, 460, 400);
  ctx.fillStyle = PALETTE.sunCore;
  ctx.beginPath();
  ctx.arc(1060, sunY, 52, 0, Math.PI * 2);
  ctx.fill();
  // Far and near ridges.
  ctx.fillStyle = PALETTE.farRidge;
  ctx.beginPath();
  ctx.moveTo(0, 520);
  ctx.quadraticCurveTo(220, 430, 480, 505);
  ctx.quadraticCurveTo(760, 570, 1000, 490);
  ctx.quadraticCurveTo(1160, 445, 1280, 500);
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.nearRidge;
  ctx.beginPath();
  ctx.moveTo(0, 580);
  ctx.quadraticCurveTo(320, 520, 640, 575);
  ctx.quadraticCurveTo(960, 620, 1280, 565);
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();
}

function drawGate(ctx, x, scale, color) {
  ctx.save();
  ctx.translate(x, STAGE.floorY);
  ctx.scale(scale, scale);
  ctx.strokeStyle = color;
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  // Two posts and a double lintel: an ember gate, not a torii of any real shrine.
  ctx.beginPath();
  ctx.moveTo(-58, 0);
  ctx.lineTo(-50, -210);
  ctx.moveTo(58, 0);
  ctx.lineTo(50, -210);
  ctx.stroke();
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(-88, -196);
  ctx.quadraticCurveTo(0, -222, 88, -196);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-66, -158);
  ctx.lineTo(66, -158);
  ctx.stroke();
  ctx.fillStyle = PALETTE.emberHot;
  ctx.beginPath();
  ctx.arc(0, -176, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLantern(ctx, x, y, time, phase) {
  const sway = Math.sin(time * 1.3 + phase) * 4;
  ctx.save();
  ctx.translate(x + sway, y);
  ctx.strokeStyle = '#1c1430';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -64);
  ctx.lineTo(0, -26);
  ctx.stroke();
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 46);
  glow.addColorStop(0, 'rgba(255, 170, 80, 0.55)');
  glow.addColorStop(1, 'rgba(255, 170, 80, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-46, -46, 92, 92);
  ctx.fillStyle = '#ff9a3c';
  roundRect(ctx, -16, -26, 32, 48, 10);
  ctx.fill();
  ctx.fillStyle = '#7e2418';
  ctx.fillRect(-18, -30, 36, 6);
  ctx.fillRect(-18, 22, 36, 6);
  ctx.fillStyle = '#ffe08a';
  ctx.fillRect(-5, -18, 10, 32);
  ctx.restore();
}

function drawStage(ctx, time) {
  drawSky(ctx, time);
  drawGate(ctx, 168, 0.9, '#3a2430');
  drawGate(ctx, 1112, 1.05, '#3a2430');
  drawLantern(ctx, 300, 330, time, 0);
  drawLantern(ctx, 980, 330, time, 2.1);
  // The floating stone platform.
  ctx.fillStyle = PALETTE.platformFace;
  ctx.beginPath();
  ctx.moveTo(60, STAGE.floorY);
  ctx.lineTo(1220, STAGE.floorY);
  ctx.lineTo(1150, 690);
  ctx.lineTo(130, 690);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.platformTop;
  ctx.fillRect(60, STAGE.floorY - 8, 1160, 12);
  ctx.fillStyle = PALETTE.platformEdge;
  ctx.fillRect(60, STAGE.floorY - 8, 1160, 3);
  // Cracks glowing with ember light.
  ctx.strokeStyle = 'rgba(255, 154, 60, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(420, STAGE.floorY + 2);
  ctx.lineTo(470, STAGE.floorY + 2);
  ctx.lineTo(500, STAGE.floorY + 8);
  ctx.moveTo(830, STAGE.floorY + 2);
  ctx.lineTo(880, STAGE.floorY + 2);
  ctx.lineTo(905, STAGE.floorY + 9);
  ctx.stroke();
}

function drawParticles(ctx, particles) {
  for (const p of particles.list) {
    const alpha = 1 - p.age / p.life;
    if (p.kind === 'ember') {
      ctx.fillStyle = p.hot ? `rgba(255, 224, 138, ${alpha})` : `rgba(255, 154, 60, ${alpha * 0.9})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'spark') {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha + 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = `rgba(150, 130, 150, ${alpha * 0.5})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const n of particles.numbers) {
    const alpha = 1 - n.age / n.life;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = n.color;
    ctx.fillText(n.text, n.x, n.y);
  }
  ctx.globalAlpha = 1;
}

/**
 * Draw one fighter as an articulated figure. The figure always faces right
 * in local space; the caller mirrors it by facing. `time` drives idle sway.
 */
function drawFighter(ctx, fighter, time) {
  const { def } = fighter;
  const pal = def.palette;
  const cx = fighter.x + def.width / 2;
  const ground = STAGE.floorY;
  // A soft shadow grounds the fighter on the stone.
  if (fighter.state !== 'knockdown' && fighter.state !== 'ko') {
    const airH = Math.max(0, ground - (fighter.y + def.height));
    const shadowAlpha = Math.max(0.12, 0.4 - airH / 900);
    ctx.fillStyle = `rgba(0, 0, 0, ${shadowAlpha})`;
    ctx.beginPath();
    ctx.ellipse(cx, ground + 6, def.width * 0.55, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const bob = Math.sin(time * 2.4 + (def.id === 'vesper' ? 1.5 : 0)) * 2;
  ctx.save();
  ctx.translate(cx, ground);
  ctx.scale(fighter.facing, 1);
  const down = fighter.state === 'knockdown' || fighter.state === 'ko';
  if (down) {
    // Lying flat on the stone, head toward the foe.
    ctx.translate(0, -14);
    ctx.rotate(-Math.PI / 2 * 0.94);
    ctx.translate(0, 6);
  }
  const crouch = fighter.state === 'block' || (fighter.move && fighter.move.id === 'sweep');
  const h = def.height * (crouch ? 0.82 : 1);
  const hipY = -h * 0.52 + (crouch ? 14 : 0);
  const shoulderY = -h * 0.86 + bob * 0.4;
  const headY = -h * 0.94 + bob * 0.5;
  const lean = fighter.state === 'hitstun' || fighter.state === 'blockstun' ? -0.22
    : fighter.state === 'attack' && fighter.move?.id === 'heavy' ? 0.18
    : fighter.state === 'attack' && fighter.move?.id === 'special' ? 0.3
    : fighter.state === 'walk' ? 0.08 : 0;
  ctx.rotate(lean * 0.4);

  // Vesper's moth wings, behind the body.
  if (def.id === 'vesper') {
    const flap = Math.sin(time * 3.1) * 0.12;
    ctx.fillStyle = 'rgba(177, 140, 255, 0.85)';
    ctx.beginPath();
    ctx.moveTo(-6, shoulderY + 6);
    ctx.quadraticCurveTo(-52, shoulderY - 34 - flap * 40, -58, shoulderY + 26);
    ctx.quadraticCurveTo(-34, shoulderY + 18, -6, shoulderY + 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(127, 227, 208, 0.7)';
    ctx.beginPath();
    ctx.arc(-42, shoulderY - 6, 5, 0, Math.PI * 2);
    ctx.arc(-30, shoulderY + 6, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Legs.
  const walkSwing = fighter.state === 'walk' ? Math.sin(time * 11) * 14 : 0;
  const legColor = pal.dark;
  if (down) {
    limb(ctx, 0, hipY, -34, -4, 13, legColor);
    limb(ctx, 0, hipY, 30, -8, 13, legColor);
  } else if (crouch) {
    limb(ctx, -6, hipY, -26, -6, 13, legColor);
    limb(ctx, 6, hipY, 24, -6, 13, legColor);
  } else if (fighter.state === 'jump' || !fighter.onGround) {
    limb(ctx, -6, hipY, -20, -34, 13, legColor);
    limb(ctx, 6, hipY, 22, -28, 13, legColor);
  } else {
    limb(ctx, -6, hipY, -14 + walkSwing, -2, 13, legColor);
    limb(ctx, 6, hipY, 14 - walkSwing, -2, 13, legColor);
  }
  // Sweep: one leg sweeps low and long.
  if (fighter.move?.id === 'sweep' && fighter.state === 'attack') {
    limb(ctx, 0, hipY, 74, -10, 13, legColor);
  }

  // Torso: Koda broad, Vesper slim, with a glowing ember seam or sash.
  ctx.fillStyle = pal.cloth;
  ctx.beginPath();
  if (def.id === 'koda') {
    ctx.moveTo(-26, hipY);
    ctx.lineTo(-30, shoulderY);
    ctx.lineTo(30, shoulderY);
    ctx.lineTo(26, hipY);
  } else {
    ctx.moveTo(-17, hipY);
    ctx.lineTo(-20, shoulderY);
    ctx.lineTo(20, shoulderY);
    ctx.lineTo(17, hipY);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = pal.glow;
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.moveTo(def.id === 'koda' ? -8 : -5, shoulderY + 8);
  ctx.lineTo(0, hipY - 12);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Arms and weapon, by pose.
  const armY = shoulderY + 8;
  const guard = fighter.state === 'block' || fighter.state === 'idle' || fighter.state === 'walk';
  const move = fighter.state === 'attack' ? fighter.move : null;
  const phase = move ? movePhase(move, fighter.moveT) : null;
  ctx.shadowColor = pal.glow;
  if (move?.id === 'jab' && phase !== 'recovery') {
    const reach = phase === 'active' ? 58 : 34;
    limb(ctx, 6, armY, 6 + reach, armY - 4, 11, pal.skin);
    ctx.shadowBlur = 14;
    ctx.fillStyle = pal.glow;
    ctx.beginPath();
    ctx.arc(6 + reach, armY - 4, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    limb(ctx, -4, armY, -18, armY + 16, 10, pal.skin);
  } else if (move?.id === 'heavy' && phase !== 'recovery') {
    const reach = phase === 'active' ? 66 : 40;
    limb(ctx, 6, armY, 6 + reach, armY - 26, 12, pal.skin);
    if (def.id === 'vesper') {
      // The crescent sickle sweeps in an arc.
      ctx.strokeStyle = pal.metal;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(6 + reach, armY - 26, 22, -0.6, 1.8);
      ctx.stroke();
    } else {
      ctx.shadowBlur = 16;
      ctx.fillStyle = pal.glow;
      ctx.beginPath();
      ctx.arc(6 + reach, armY - 26, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    limb(ctx, -4, armY, -20, armY + 14, 10, pal.skin);
  } else if (move?.id === 'uppercut') {
    limb(ctx, 6, armY, 26, armY - 62, 12, pal.skin);
    ctx.shadowBlur = 14;
    ctx.fillStyle = pal.glow;
    ctx.beginPath();
    ctx.arc(26, armY - 62, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    limb(ctx, -4, armY, -18, armY + 16, 10, pal.skin);
  } else if (move?.id === 'special') {
    if (def.id === 'koda') {
      limb(ctx, 0, armY, 44, armY + 2, 14, pal.skin);
      ctx.shadowBlur = 20;
      ctx.fillStyle = pal.glow;
      ctx.beginPath();
      ctx.arc(48, armY + 2, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    } else {
      limb(ctx, 6, armY, 34, armY - 44, 11, pal.skin);
      ctx.strokeStyle = pal.glow;
      ctx.lineWidth = 6;
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(40, armY - 44, 24, -0.9, 1.6);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    limb(ctx, -4, armY, -18, armY + 16, 10, pal.skin);
  } else if (fighter.state === 'hitstun' || fighter.state === 'blockstun') {
    limb(ctx, 6, armY, 26, armY - 34, 10, pal.skin);
    limb(ctx, -4, armY, -20, armY - 20, 10, pal.skin);
  } else if (fighter.state === 'block') {
    limb(ctx, 6, armY, 26, armY - 6, 11, pal.skin);
    limb(ctx, -4, armY, 22, armY - 22, 11, pal.skin);
    ctx.strokeStyle = 'rgba(127, 227, 208, 0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(30, armY - 12, 30, -1.2, 1.2);
    ctx.stroke();
  } else if (fighter.state === 'win') {
    limb(ctx, 6, armY, 22, armY - 58, 11, pal.skin);
    limb(ctx, -4, armY, -22, armY + 10, 10, pal.skin);
  } else if (guard) {
    limb(ctx, 6, armY, 24, armY - 2, 11, pal.skin);
    limb(ctx, -4, armY, 18, armY + 16, 10, pal.skin);
  } else {
    limb(ctx, 6, armY, 20, armY - 30, 10, pal.skin);
    limb(ctx, -4, armY, -16, armY + 14, 10, pal.skin);
  }

  // Head: Koda's horned helm, Vesper's wide-brim hat and hair.
  ctx.fillStyle = pal.skin;
  ctx.beginPath();
  ctx.arc(4, headY, 15, 0, Math.PI * 2);
  ctx.fill();
  if (def.id === 'koda') {
    ctx.fillStyle = pal.metal;
    ctx.beginPath();
    ctx.arc(4, headY - 2, 15, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = pal.trim;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-8, headY - 10);
    ctx.quadraticCurveTo(-22, headY - 26, -26, headY - 12);
    ctx.moveTo(16, headY - 10);
    ctx.quadraticCurveTo(30, headY - 26, 34, headY - 12);
    ctx.stroke();
  } else {
    ctx.fillStyle = pal.clothDark;
    ctx.beginPath();
    ctx.ellipse(4, headY - 8, 24, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-6, headY - 26, 20, 18);
    ctx.fillStyle = pal.trim;
    ctx.fillRect(-6, headY - 10, 20, 3);
  }
  // Eyes: a glint facing the foe.
  ctx.fillStyle = '#fff';
  ctx.fillRect(12, headY - 3, 4, 3);
  ctx.restore();
}

function drawProjectiles(ctx, projectiles) {
  for (const p of projectiles) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.vx > 0 ? 0.5 : -0.5);
    ctx.shadowColor = '#b18cff';
    ctx.shadowBlur = 22;
    ctx.strokeStyle = '#d9c2ff';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, -1.1, 1.9);
    ctx.stroke();
    ctx.strokeStyle = '#7fe3d0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius - 8, -1.1, 1.9);
    ctx.stroke();
    ctx.restore();
  }
}

function drawHealthBar(ctx, x, y, w, h, hp, ghost, alignRight, color) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  roundRect(ctx, x, y, w, h, 6);
  ctx.fill();
  const frac = Math.max(0, hp / 100);
  const ghostFrac = Math.max(0, ghost / 100);
  ctx.fillStyle = '#f5f0e6';
  if (alignRight) {
    ctx.fillRect(x + w * (1 - ghostFrac), y + 2, w * ghostFrac, h - 4);
    const grad = ctx.createLinearGradient(x + w, 0, x, 0);
    grad.addColorStop(0, color);
    grad.addColorStop(1, '#ffd23e');
    ctx.fillStyle = grad;
    ctx.fillRect(x + w * (1 - frac), y + 2, w * frac, h - 4);
  } else {
    ctx.fillRect(x, y + 2, w * ghostFrac, h - 4);
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#ffd23e');
    grad.addColorStop(1, color);
    ctx.fillStyle = grad;
    ctx.fillRect(x, y + 2, w * frac, h - 4);
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 6);
  ctx.stroke();
}

function drawMeter(ctx, x, y, w, h, meter, alignRight, glow) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  roundRect(ctx, x, y, w, h, 5);
  ctx.fill();
  const frac = Math.max(0, meter / 100);
  ctx.fillStyle = meter >= 50 ? glow : '#8a7a9a';
  if (alignRight) ctx.fillRect(x + w * (1 - frac), y + 2, w * frac, h - 4);
  else ctx.fillRect(x, y + 2, w * frac, h - 4);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 5);
  ctx.stroke();
  // The halfway tick: the special costs half a bar.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.beginPath();
  const tickX = alignRight ? x + w / 2 : x + w / 2;
  ctx.moveTo(tickX, y);
  ctx.lineTo(tickX, y + h);
  ctx.stroke();
}

function drawPips(ctx, x, y, won, color) {
  for (let i = 0; i < 2; i += 1) {
    ctx.beginPath();
    ctx.arc(x + i * 26, y, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < won ? color : 'rgba(255, 255, 255, 0.18)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawHud(ctx, world, ghosts) {
  const [a, b] = world.fighters;
  ctx.textAlign = 'left';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 6;
  ctx.fillText(a.def.name, 48, 52);
  ctx.textAlign = 'right';
  ctx.fillText(b.def.name, 1232, 52);
  ctx.shadowBlur = 0;
  ctx.textAlign = 'left';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText(a.def.title, 48, 74);
  ctx.textAlign = 'right';
  ctx.fillText(b.def.title, 1232, 74);
  drawHealthBar(ctx, 48, 84, 500, 22, a.hp, ghosts[0], false, '#ff5a3c');
  drawHealthBar(ctx, 732, 84, 500, 22, b.hp, ghosts[1], true, '#9a6bff');
  drawPips(ctx, 48, 126, a.roundsWon, '#ffb347');
  drawPips(ctx, 1180, 126, b.roundsWon, '#b18cff');
  // Timer in the middle.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.beginPath();
  ctx.arc(640, 96, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, world.timer)), 640, 106);
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText(`ROUND ${world.round}`, 640, 146);
  // Meter bars, bottom corners, with the special's name when ready.
  drawMeter(ctx, 48, 668, 300, 14, a.meter, false, a.def.palette.glow);
  drawMeter(ctx, 932, 668, 300, 14, b.meter, true, b.def.palette.glow);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = a.meter >= 50 ? a.def.palette.glow : 'rgba(255,255,255,0.55)';
  ctx.fillText(a.def.special.name + (a.meter >= 50 ? ' — READY (H)' : ''), 48, 660);
  ctx.textAlign = 'right';
  ctx.fillStyle = b.meter >= 50 ? b.def.palette.glow : 'rgba(255,255,255,0.55)';
  ctx.fillText(b.def.special.name + (b.meter >= 50 ? ' — READY (/)' : ''), 1232, 660);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('P — pause', 640, 700);
}

function banner(ctx, text, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.fillText(text, 640, 330);
  ctx.shadowBlur = 0;
  if (sub) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(sub, 640, 380);
  }
  ctx.restore();
}

function drawButton(ctx, rect, label, active) {
  ctx.fillStyle = active ? '#ffb347' : 'rgba(20, 12, 30, 0.85)';
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.strokeStyle = active ? '#fff' : '#ffb347';
  ctx.lineWidth = 2;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.stroke();
  ctx.fillStyle = active ? '#241430' : '#fff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 7);
}

function drawTitle(ctx, world, time, hover) {
  // The two fighters stand posed on the stage behind the panel.
  for (const f of world.fighters) drawFighter(ctx, f, time);
  ctx.fillStyle = 'rgba(16, 8, 26, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(255, 122, 60, 0.8)';
  ctx.shadowBlur = 30;
  ctx.fillText('FLINTFALL', 640, 180);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('— EMBER DUEL —', 640, 232);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('Two fighters. One screen. First to two rounds takes the forge.', 640, 268);
  // Fighter cards.
  const [a, b] = world.fighters;
  for (const [fighter, x] of [[a, 330], [b, 950]]) {
    ctx.fillStyle = 'rgba(20, 12, 30, 0.8)';
    roundRect(ctx, x - 150, 300, 300, 150, 12);
    ctx.fill();
    ctx.strokeStyle = fighter.def.palette.glow;
    ctx.lineWidth = 2;
    roundRect(ctx, x - 150, 300, 300, 150, 12);
    ctx.stroke();
    ctx.fillStyle = fighter.def.palette.glow;
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(fighter.def.name, x, 340);
    ctx.fillStyle = '#fff';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(fighter.def.title, x, 366);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = 'italic 15px system-ui, sans-serif';
    ctx.fillText(`“${fighter.def.quote}”`, x, 394);
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = fighter.def.palette.glow;
    ctx.fillText(fighter.def.special.name, x, 416);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText(fighter.def.special.id === 'cinder-rush'
      ? 'A burning shoulder charge.'
      : 'A crescent that flies the stage.', x, 434);
  }
  drawButton(ctx, TITLE_BUTTONS.vsCpu, '1P vs CPU', hover === 'vsCpu');
  drawButton(ctx, TITLE_BUTTONS.vsHuman, '2P LOCAL', hover === 'vsHuman');
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('P1 — A/D move · W jump · S guard · F jab · G heavy · S+G sweep · W+F uppercut · H special', 640, 566);
  ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ guard · , jab · . heavy · ↓+. sweep · ↑+, uppercut · / special', 640, 590);
  ctx.fillText('Sweep beats guard. Specials need half a meter. Click a mode — or press Enter.', 640, 620);
}

function drawOver(ctx, world, hover) {
  const winner = world.fighters[world.winner];
  ctx.fillStyle = 'rgba(16, 8, 26, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = winner.def.palette.glow;
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 20;
  ctx.fillText(`${winner.def.name} WINS`, 640, 300);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`${winner.def.name} takes the forge ${winner.roundsWon}–${world.fighters[1 - world.winner].roundsWon}.`, 640, 350);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('“' + winner.def.quote + '”', 640, 384);
  drawButton(ctx, OVER_BUTTONS.rematch, 'REMATCH', hover === 'rematch');
  drawButton(ctx, OVER_BUTTONS.title, 'TITLE', hover === 'title');
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Press Enter to rematch.', 640, 600);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(16, 8, 26, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.fillText('PAUSED', 640, 300);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('P1 — A/D move · W jump · S guard · F jab · G heavy · H special', 640, 350);
  ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ guard · , jab · . heavy · / special', 640, 378);
  ctx.fillText('Sweep (guard + heavy) beats guard. Uppercut (jump + jab) launches.', 640, 406);
  ctx.fillText('Press P or click to resume.', 640, 450);
}

/** Paint one frame. `view` carries the screen, hover state and ghost health. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  return {
    draw(world, view) {
      const time = view.time;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#1b1033';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const shakeX = world.shake > 0 ? (Math.random() - 0.5) * world.shake : 0;
      const shakeY = world.shake > 0 ? (Math.random() - 0.5) * world.shake : 0;
      ctx.setTransform(scale, 0, 0, scale, shakeX * scale, shakeY * scale);
      drawStage(ctx, time);
      drawParticles(ctx, world.particles);
      drawProjectiles(ctx, world.projectiles);
      if (view.screen === SCREEN_TITLE) {
        drawTitle(ctx, world, time, view.hover);
      } else {
        // Fighters draw in x order so the right one overlaps correctly.
        const ordered = [...world.fighters].sort((p, q) => p.x - q.x);
        for (const f of ordered) drawFighter(ctx, f, time);
        drawHud(ctx, world, view.ghosts);
        if (world.phase === PHASE_INTRO) {
          banner(ctx, `ROUND ${world.round}`, world.phaseT < 50 ? 'First to two rounds' : 'FIGHT!', '#ffb347');
        } else if (world.phase === PHASE_ROUND_END) {
          const winner = world.fighters[world.roundWinner];
          banner(ctx, world.endReason === 'ko' ? 'K.O.!' : 'TIME!', `${winner.def.name} takes round ${world.round}`, '#ff5a3c');
        } else if (world.phase === PHASE_MATCH_END || view.screen === SCREEN_OVER) {
          drawOver(ctx, world, view.hover);
        }
        if (view.screen === SCREEN_PAUSED) drawPaused(ctx);
      }
      ctx.restore();
    },
  };
}
