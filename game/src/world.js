// The match itself: two fighters, their physics, hit resolution, the round
// timer, rounds and the win. Everything the renderer draws comes from here,
// and every screenshot scene is staged by stepping this world forward.
import {
  GRAVITY, HITSTOP_HEAVY, HITSTOP_KO, HITSTOP_LIGHT, JUMP_SPEED, MAX_HEALTH,
  MAX_METER, ROUND_TIME, ROUNDS_TO_WIN, SHAKE_HIT, SHAKE_KO, SPECIAL_COST,
  STAGE, STEP, VIEW, WALK_SPEED,
} from './config.js';
import { createFighterPair } from './fighters.js';
import { moveFor, movePhase, moveTotal } from './moves.js';
import { createParticles } from './particles.js';

export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

const INTRO_FRAMES = 100;
const ROUND_END_FRAMES = 170;
const KNOCKDOWN_FRAMES = 48;
const BODY_PUSH = 0.5;

/** A fighter's live state: position, health, meter, what it is doing, for how long. */
function createFighter(def, x, facing) {
  return {
    def,
    x,
    y: STAGE.floorY - def.height,
    vx: 0,
    vy: 0,
    facing,
    onGround: true,
    hp: MAX_HEALTH,
    meter: 0,
    roundsWon: 0,
    state: 'idle',
    stateT: 0,
    move: null,
    moveT: 0,
    hasHit: false,
    airborneAttack: false,
  };
}

export function createWorld(random) {
  const [defA, defB] = createFighterPair();
  const world = {
    random,
    particles: createParticles(random),
    fighters: [
      createFighter(defA, 400, 1),
      createFighter(defB, 880, -1),
    ],
    projectiles: [],
    round: 1,
    timer: ROUND_TIME,
    timerAcc: 0,
    phase: PHASE_INTRO,
    phaseT: 0,
    hitstop: 0,
    shake: 0,
    slowmo: 0,
    winner: null,
    roundWinner: null,
    endReason: '',
    events: [],
    emberAcc: 0,
  };
  return world;
}

/** Put both fighters back on their marks for a new round. Meter carries over. */
function resetPositions(world) {
  const [a, b] = world.fighters;
  a.x = 400;
  b.x = 880;
  for (const f of world.fighters) {
    f.y = STAGE.floorY - f.def.height;
    f.vx = 0;
    f.vy = 0;
    f.onGround = true;
    f.hp = MAX_HEALTH;
    f.state = 'idle';
    f.stateT = 0;
    f.move = null;
    f.moveT = 0;
    f.hasHit = false;
  }
  a.facing = 1;
  b.facing = -1;
  world.projectiles = [];
  world.timer = ROUND_TIME;
  world.timerAcc = 0;
}

function startRound(world) {
  resetPositions(world);
  world.phase = PHASE_INTRO;
  world.phaseT = 0;
  world.roundWinner = null;
  world.endReason = '';
  world.events.push('bell');
}

function endRound(world, winnerIndex, reason) {
  const loser = world.fighters[1 - winnerIndex];
  const winner = world.fighters[winnerIndex];
  world.roundWinner = winnerIndex;
  world.endReason = reason;
  world.phase = PHASE_ROUND_END;
  world.phaseT = 0;
  world.hitstop = HITSTOP_KO;
  world.slowmo = 42;
  world.shake = SHAKE_KO;
  if (reason === 'ko') {
    loser.state = 'ko';
    loser.stateT = 0;
    world.events.push('ko');
  }
  winner.state = 'win';
  winner.stateT = 0;
  winner.roundsWon += 1;
  if (winner.roundsWon >= ROUNDS_TO_WIN) {
    world.winner = winnerIndex;
  }
}

/** The attack box of a fighter mid-swing, in world coordinates. */
function attackBox(fighter) {
  const move = fighter.move;
  const reach = move.range + fighter.def.width * 0.5;
  const front = fighter.x + (fighter.facing === 1 ? fighter.def.width : 0);
  const x = fighter.facing === 1 ? front : front - reach;
  const height = move.height === 'low' ? 70 : 118;
  const y = STAGE.floorY - (move.height === 'low' ? height : height + 60);
  return { x, y, w: reach, h: height };
}

function hurtBox(fighter) {
  const h = fighter.state === 'knockdown' || fighter.state === 'down' || fighter.state === 'ko'
    ? fighter.def.height * 0.45
    : fighter.def.height;
  return { x: fighter.x, y: STAGE.floorY - h, w: fighter.def.width, h };
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function gainMeter(fighter, amount) {
  fighter.meter = Math.min(MAX_METER, fighter.meter + amount);
}

/** Resolve one blow landing: block, chip and stun, or damage, launch and knockdown. */
function landHit(world, attacker, defender, move, hitX, hitY) {
  const blocking = defender.state === 'block' && defender.onGround && move.height !== 'low';
  const sparkColor = blocking ? '#7fe3d0' : attacker.def.palette.glow;
  world.particles.burstSparks(hitX, hitY, blocking ? 10 : 22, sparkColor, blocking ? 200 : 380);
  if (blocking) {
    defender.hp = Math.max(1, defender.hp - 1);
    defender.state = 'blockstun';
    defender.stateT = 0;
    defender.vx = attacker.facing * 130;
    gainMeter(defender, 4);
    gainMeter(attacker, 3);
    world.hitstop = Math.max(world.hitstop, 2);
    world.shake = Math.max(world.shake, 3);
    world.particles.addNumber(hitX, hitY - 26, 'BLOCK', '#7fe3d0');
    world.events.push('block');
    return;
  }
  defender.hp = Math.max(0, defender.hp - move.damage);
  gainMeter(attacker, 9);
  gainMeter(defender, 6);
  defender.move = null;
  defender.moveT = 0;
  world.hitstop = Math.max(world.hitstop, move.hitstop);
  world.shake = Math.max(world.shake, SHAKE_HIT);
  world.particles.addNumber(hitX, hitY - 26, String(move.damage), attacker.def.palette.trim);
  world.events.push(move.damage >= 10 ? 'hit-heavy' : 'hit-light');
  defender.vx = attacker.facing * move.knockback;
  if (move.launch > 0 && defender.onGround) {
    defender.vy = -move.launch;
    defender.onGround = false;
  }
  if (move.knockdown) {
    defender.state = 'knockdown';
    defender.stateT = 0;
    world.events.push('knockdown');
  } else {
    defender.state = 'hitstun';
    defender.stateT = 0;
    defender.stunFrames = move.hitstun;
  }
  if (defender.hp <= 0) {
    const winnerIndex = world.fighters[0] === attacker ? 0 : 1;
    endRound(world, winnerIndex, 'ko');
  }
}

function startAttack(world, fighter, moveId) {
  const move = moveFor(fighter.def, moveId);
  fighter.state = 'attack';
  fighter.stateT = 0;
  fighter.move = move;
  fighter.moveT = 0;
  fighter.hasHit = false;
  world.events.push('whiff');
  if (moveId === 'special') {
    world.events.push('special');
    if (fighter.def.id === 'vesper') {
      const front = fighter.x + (fighter.facing === 1 ? fighter.def.width : 0);
      world.projectiles.push({
        owner: fighter,
        x: front,
        y: STAGE.floorY - 118,
        vx: fighter.facing * 640,
        damage: move.damage,
        radius: 26,
        alive: true,
      });
    }
  }
}

/** One fighter's step: read intent, move, attack, recover. */
function stepFighter(world, fighter, foe, input) {
  const f = fighter;
  f.stateT += 1;
  if (f.state === 'ko' || f.state === 'win') return;
  if (f.state === 'hitstun') {
    if (f.stateT >= (f.stunFrames ?? 11)) {
      f.state = 'idle';
      f.stateT = 0;
    }
  } else if (f.state === 'blockstun') {
    if (f.stateT >= 8) {
      f.state = 'idle';
      f.stateT = 0;
    }
  } else if (f.state === 'knockdown') {
    if (f.stateT >= KNOCKDOWN_FRAMES) {
      f.state = 'idle';
      f.stateT = 0;
      f.y = STAGE.floorY - f.def.height;
    }
  } else if (f.state === 'attack') {    f.moveT += 1;
    const phase = movePhase(f.move, f.moveT);
    // Lunge forward through startup and active frames; Koda's rush carries far.
    const lunge = f.move.id === 'special' && f.def.id === 'koda' ? 560 : f.move.id === 'heavy' ? 120 : 40;
    if (phase !== 'recovery') f.vx = f.facing * lunge;
    else f.vx = 0;
    if (f.move.id === 'uppercut' && f.moveT === f.move.startup && f.onGround) {
      f.vy = -620;
      f.onGround = false;
    }
    if (phase === 'active' && !f.hasHit && !(f.move.id === 'special' && f.def.id === 'vesper')) {
      const box = attackBox(f);
      const foeBox = hurtBox(foe);
      if (boxesOverlap(box, foeBox)) {
        f.hasHit = true;
        const hitX = f.facing === 1 ? box.x + box.w : box.x;
        landHit(world, f, foe, f.move, hitX, box.y + box.h / 2);
      }
    }
    if (f.moveT >= moveTotal(f.move)) {
      f.state = 'idle';
      f.stateT = 0;
      f.move = null;
      f.vx = 0;
    }
  } else {
    // Free to act: face the foe, walk, jump, guard, or start an attack.
    if (f.onGround) f.facing = foe.x >= f.x ? 1 : -1;
    if (input.block && f.onGround) {
      f.state = 'block';
      f.stateT = 0;
      f.vx = 0;
    } else if (input.attack && f.onGround) {
      const id = input.attack;
      if (id === 'special' && f.meter < SPECIAL_COST) {
        // Not enough meter: the button does nothing, the meter flashes instead.
        f.state = 'idle';
      } else {
        if (id === 'special') f.meter -= SPECIAL_COST;
        startAttack(world, f, id);
      }
    } else if (input.jump && f.onGround) {
      f.vy = -JUMP_SPEED * f.def.jumpSpeed;
      f.onGround = false;
      f.state = 'jump';
      f.stateT = 0;
      world.events.push('jump');
      world.particles.burstDust(f.x + f.def.width / 2, STAGE.floorY, 6);
    } else if (f.onGround) {
      f.state = input.move !== 0 ? 'walk' : 'idle';
      f.vx = input.move * WALK_SPEED * f.def.walkSpeed;
    } else {
      // Air control: steer the jump a little without changing its arc much.
      f.vx = input.move * WALK_SPEED * f.def.walkSpeed * 0.8;
    }
  }

  // Gravity and the floor.
  if (!f.onGround) {
    f.vy += GRAVITY * STEP;
    if (f.state === 'jump') f.stateT += 0; // jump keeps its own timer
  }
  f.x += f.vx * STEP;
  f.y += f.vy * STEP;
  if (f.y >= STAGE.floorY - f.def.height) {
    if (!f.onGround && f.vy > 300) world.particles.burstDust(f.x + f.def.width / 2, STAGE.floorY, 5);
    f.y = STAGE.floorY - f.def.height;
    f.vy = 0;
    if (!f.onGround) {
      f.onGround = true;
      if (f.state === 'jump') {
        f.state = 'idle';
        f.stateT = 0;
      }
    }
  }
  f.x = Math.max(STAGE.left, Math.min(STAGE.right - f.def.width, f.x));
  // Friction on the ground when not walking.
  if (f.onGround && f.state !== 'walk' && f.state !== 'attack') f.vx *= 0.7;
}

/** Keep the two bodies from passing through each other. */
function separateBodies(world) {
  const [a, b] = world.fighters;
  const overlap = (a.x + a.def.width) - b.x;
  const overlapB = (b.x + b.def.width) - a.x;
  if (a.x < b.x && overlap > 0) {
    a.x -= overlap * BODY_PUSH;
    b.x += overlap * BODY_PUSH;
  } else if (b.x < a.x && overlapB > 0) {
    b.x -= overlapB * BODY_PUSH;
    a.x += overlapB * BODY_PUSH;
  }
  a.x = Math.max(STAGE.left, Math.min(STAGE.right - a.def.width, a.x));
  b.x = Math.max(STAGE.left, Math.min(STAGE.right - b.def.width, b.x));
}

function stepProjectiles(world) {
  for (const p of world.projectiles) {
    if (!p.alive) continue;
    p.x += p.vx * STEP;
    world.particles.burstSparks(p.x, p.y, 1, '#b18cff', 40);
    const foe = world.fighters.find((f) => f !== p.owner);
    const box = { x: p.x - p.radius, y: p.y - p.radius, w: p.radius * 2, h: p.radius * 2 };
    if (foe.state !== 'ko' && boxesOverlap(box, hurtBox(foe))) {
      p.alive = false;
      const move = moveFor(p.owner.def, 'special');
      landHit(world, p.owner, foe, move, p.x, p.y);
    }
    if (p.x < -40 || p.x > VIEW.width + 40) p.alive = false;
  }
  world.projectiles = world.projectiles.filter((p) => p.alive);
}

/** Advance the world one 1/60 s step. `inputs` is one intent per fighter. */
export function stepWorld(world, inputs) {
  world.events = [];
  // Ambient embers drift up from the stage the whole match.
  world.emberAcc += STEP;
  if (world.emberAcc > 0.12) {
    world.emberAcc = 0;
    world.particles.spawnEmber(VIEW.width, VIEW.height);
  }
  if (world.hitstop > 0) {
    world.hitstop -= 1;
    world.particles.step(STEP * 0.3);
    return world.events;
  }
  const timeScale = world.slowmo > 0 ? 0.35 : 1;
  if (world.slowmo > 0) world.slowmo -= 1;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - 0.6);

  world.phaseT += 1;
  if (world.phase === PHASE_INTRO) {
    if (world.phaseT >= INTRO_FRAMES) {
      world.phase = PHASE_FIGHT;
      world.phaseT = 0;
      world.events.push('bell');
    }
  } else if (world.phase === PHASE_FIGHT) {
    world.timerAcc += STEP * timeScale;
    if (world.timerAcc >= 1) {
      world.timerAcc -= 1;
      world.timer -= 1;
      if (world.timer <= 0) {
        const [a, b] = world.fighters;
        const winnerIndex = a.hp === b.hp ? -1 : a.hp > b.hp ? 0 : 1;
        if (winnerIndex === -1) {
          // A dead heat: replay the round with no pip.
          startRound(world);
        } else {
          endRound(world, winnerIndex, 'time');
        }
      }
    }
    const [a, b] = world.fighters;
    stepFighter(world, a, b, inputs[0]);
    stepFighter(world, b, a, inputs[1]);
    separateBodies(world);
    stepProjectiles(world);
  } else if (world.phase === PHASE_ROUND_END) {
    if (world.phaseT >= ROUND_END_FRAMES) {
      if (world.winner !== null) {
        world.phase = PHASE_MATCH_END;
        world.phaseT = 0;
        const winner = world.fighters[world.winner];
        winner.state = 'win';
        winner.stateT = 0;
      } else {
        world.round += 1;
        startRound(world);
      }
    }
  }
  world.particles.step(STEP * timeScale);
  return world.events;
}

/** Start a fresh match from the title screen. */
export function startMatch(world) {
  world.round = 1;
  world.winner = null;
  for (const f of world.fighters) {
    f.roundsWon = 0;
    f.meter = 0;
  }
  startRound(world);
}

export { HITSTOP_LIGHT };
