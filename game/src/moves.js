// The move table: every attack in the game, with its startup, active and
// recovery frames, reach, damage and knockback. Reach and recovery are the
// whole match-up: a jab is quick and short, a heavy is slow and long, a sweep
// is low and knocks down, an uppercut launches, and a special spends meter.
export const MOVES = {
  jab: {
    id: 'jab',
    name: 'Jab',
    startup: 6,
    active: 3,
    recovery: 9,
    range: 0, // filled in per fighter from jabRange
    damage: 5,
    hitstun: 11,
    blockstun: 7,
    knockback: 60,
    hitstop: 4,
    height: 'mid',
    launch: 0,
  },
  heavy: {
    id: 'heavy',
    name: 'Heavy',
    startup: 13,
    active: 4,
    recovery: 18,
    range: 0,
    damage: 11,
    hitstun: 17,
    blockstun: 11,
    knockback: 220,
    hitstop: 7,
    height: 'mid',
    launch: 0,
  },
  sweep: {
    id: 'sweep',
    name: 'Sweep',
    startup: 11,
    active: 4,
    recovery: 20,
    range: 0,
    damage: 8,
    hitstun: 22,
    blockstun: 10,
    knockback: 160,
    hitstop: 5,
    height: 'low',
    launch: 0,
    knockdown: true,
  },
  uppercut: {
    id: 'uppercut',
    name: 'Uppercut',
    startup: 9,
    active: 5,
    recovery: 20,
    range: 0,
    damage: 9,
    hitstun: 20,
    blockstun: 11,
    knockback: 120,
    hitstop: 6,
    height: 'mid',
    launch: 560,
  },
  special: {
    id: 'special',
    name: 'Special',
    startup: 12,
    active: 18,
    recovery: 22,
    range: 0,
    damage: 14,
    hitstun: 24,
    blockstun: 14,
    knockback: 320,
    hitstop: 8,
    height: 'mid',
    launch: 0,
  },
};

/** Total frames of a move: startup + active + recovery. */
export function moveTotal(move) {
  return move.startup + move.active + move.recovery;
}

/** Which phase a move is in at frame `t` (0-based): startup, active or recovery. */
export function movePhase(move, t) {
  if (t < move.startup) return 'startup';
  if (t < move.startup + move.active) return 'active';
  return 'recovery';
}

/** A copy of a move with the fighter's own reach filled in. */
export function moveFor(fighter, id) {
  const base = MOVES[id];
  const move = { ...base };
  if (id === 'jab') move.range = fighter.jabRange;
  else if (id === 'heavy') move.range = fighter.heavyRange;
  else if (id === 'sweep') move.range = fighter.heavyRange - 12;
  else if (id === 'uppercut') move.range = fighter.jabRange - 6;
  else if (id === 'special') move.range = fighter.special.range;
  move.damage = Math.round(move.damage * fighter.damage);
  return move;
}
