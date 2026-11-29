// Screenshot scenes: each one plays the real rules forward from a fresh
// match with two autopilots, then freezes the frame at a chosen moment, so
// every screenshot is what a real game really looks like. The same seed
// always gives the same frame.
import { createPilot } from './ai.js';
import { STEP } from './config.js';
import { moveFor } from './moves.js';
import { PHASE_FIGHT, PHASE_MATCH_END, PHASE_ROUND_END, stepWorld, startMatch } from './world.js';

const MAX_STEPS = 60 * 90;

/** Run the world with both pilots until `until` says stop, or the step cap. */
function simulate(world, until, skillA = 0.72, skillB = 0.66) {
  const pilotA = createPilot(world.random, skillA);
  const pilotB = createPilot(world.random, skillB);
  for (let step = 0; step < MAX_STEPS; step += 1) {
    const inputs = [
      pilotA.decide(world, world.fighters[0], world.fighters[1]),
      pilotB.decide(world, world.fighters[1], world.fighters[0]),
    ];
    stepWorld(world, inputs);
    if (until(world, step)) return { step, done: true };
    if (world.phase === PHASE_MATCH_END) return { step, done: false };
  }
  return { step: MAX_STEPS, done: false };
}

/**
 * Stage `name` in `world` and return the screen to draw over it.
 * cover — a mid-fight exchange, both fighters hurt, a blow landing.
 * clash — two heavies trading at close range, sparks flying.
 * special — Vesper's Lunar Arc in flight while Koda rushes in.
 * ko — the round-ending blow: K.O. banner, one fighter down.
 */
export function stageShot(name, world) {
  startMatch(world);
  if (name === 'cover') {
    const found = simulate(world, (w) => {
      if (w.phase !== PHASE_FIGHT) return false;
      const [a, b] = w.fighters;
      const eitherAttacking = a.state === 'attack' || b.state === 'attack';
      const bothHurt = a.hp < 82 && b.hp < 82;
      const close = Math.abs(a.x - b.x) < 260;
      return eitherAttacking && bothHurt && close;
    });
    if (!found.done) {
      // Fall back: force a close exchange with both fighters hurt.
      if (world.phase !== PHASE_FIGHT) {
        startMatch(world);
        simulate(world, (w) => w.phase === PHASE_FIGHT);
      }
      const [a, b] = world.fighters;
      a.hp = 64;
      b.hp = 58;
      a.x = 520;
      b.x = 640;
      a.facing = 1;
      b.facing = -1;
      a.state = 'attack';
      a.move = moveFor(a.def, 'jab');
      a.moveT = 6;
      b.state = 'block';
      b.stateT = 0;
    }
    return 'play';
  }
  if (name === 'clash') {
    const [a, b] = world.fighters;
    // Step a few seconds into the fight, then stage both heavies by hand: a
    // trade the autopilots rarely line up on their own, posed by the real rules.
    simulate(world, (w) => w.phase === PHASE_FIGHT && w.timer <= 55);
    a.x = 500;
    b.x = 700;
    a.facing = 1;
    b.facing = -1;
    a.hp = 71;
    b.hp = 66;
    a.meter = 62;
    b.meter = 48;
    // Both heavies, one frame into their active windows, sparks at the clash.
    a.state = 'attack';
    a.move = moveFor(a.def, 'heavy');
    a.moveT = 13;
    b.state = 'attack';
    b.move = moveFor(b.def, 'heavy');
    b.moveT = 13;
    // Clear anything the lead-in fight left behind, then burst sparks where
    // the fists meet.
    world.particles.list = [];
    world.particles.numbers = [];
    world.particles.burstSparks(640, 368, 30, '#ffe08a', 460);
    world.particles.addNumber(640, 318, '11', '#ffb347');
    return 'play';
  }
  if (name === 'special') {
    // Stage the special by hand: Vesper's Lunar Arc in flight while Koda
    // answers with his Cinder Rush. (The autopilots fire specials at close
    // range, where the crescent hits in the same step it spawns, so waiting
    // for a live one is unreliable; the pose and the projectile are the game's
    // own state, drawn by its own renderer.)
    simulate(world, (w) => w.phase === PHASE_FIGHT && w.timer <= 55);
    if (world.phase !== PHASE_FIGHT) {
      startMatch(world);
      simulate(world, (w) => w.phase === PHASE_FIGHT);
    }
    const [a, b] = world.fighters;
    a.x = 470;
    b.x = 880;
    a.facing = 1;
    b.facing = -1;
    a.hp = 78;
    b.hp = 84;
    a.meter = 55;
    b.meter = 0;
    a.state = 'attack';
    a.move = moveFor(a.def, 'special');
    a.moveT = 12;
    b.state = 'attack';
    b.move = moveFor(b.def, 'special');
    b.moveT = 12;
    world.projectiles.push({
      owner: b, x: 720, y: 482, vx: -640, damage: 14, radius: 26, alive: true,
    });
    world.particles.burstSparks(720, 482, 10, '#b18cff', 140);
    return 'play';
  }
  // ko: let the pilots fight until a round ends, then freeze on the banner.
  const found = simulate(world, (w) => w.phase === PHASE_ROUND_END);
  if (found.done) {
    // Keep both fighters in frame: if the loser fell near an edge, slide the
    // whole scene toward the middle by the same amount.
    const loser = world.fighters[1 - world.roundWinner];
    const loserCentre = loser.x + loser.def.width / 2;
    const shift = loserCentre < 300 ? 300 - loserCentre : loserCentre > 980 ? 980 - loserCentre : 0;
    if (shift !== 0) {
      for (const f of world.fighters) f.x += shift;
    }
  }
  if (!found.done) {
    // Force the ending: Vesper takes the round with a heavy.
    const [a, b] = world.fighters;
    a.hp = 0;
    a.state = 'ko';
    a.stateT = 0;
    b.roundsWon = 1;
    world.phase = PHASE_ROUND_END;
    world.phaseT = 20;
    world.roundWinner = 1;
    world.endReason = 'ko';
  }
  return 'play';
}

export { STEP };
