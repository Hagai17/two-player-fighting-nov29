// FLINTFALL — Ember Duel: every tunable number of the game in one place.
// A two-player fighting game on one screen: two fighters, health bars, a round
// timer, rounds that end with a winner, and moves with distinct reach and recovery.
export const VIEW = { width: 1280, height: 720 };
export const STAGE = { floorY: 600, left: 48, right: 1232 };
export const STEP = 1 / 60;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HEALTH = 100;
export const MAX_METER = 100;
export const SPECIAL_COST = 50;
export const GRAVITY = 2600;
export const WALK_SPEED = 260;
export const DASH_SPEED = 620;
export const JUMP_SPEED = 950;

// Frame counts are in 1/60 s steps. hitstop freezes both fighters for a few
// frames when a blow lands, so hits feel heavy; blockstun and hitstun decide
// who can act next.
export const HITSTOP_LIGHT = 4;
export const HITSTOP_HEAVY = 7;
export const HITSTOP_KO = 26;
export const SHAKE_HIT = 7;
export const SHAKE_KO = 16;

// Keyboard map. P1 on the left hand (A/D/W/S + F/G/H), P2 on arrows + , . /
// so two people share one keyboard; the mouse starts the match and rematches.
export const KEYS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', jab: 'KeyF', heavy: 'KeyG', special: 'KeyH' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', jab: 'Comma', heavy: 'Period', special: 'Slash' },
};
export const PAUSE_KEY = 'KeyP';
export const CONFIRM_KEYS = ['Enter', 'Space'];

// Palette of the dusk valley the fight happens in.
export const PALETTE = {
  skyTop: '#1b1033',
  skyMid: '#57244a',
  skyLow: '#c65a3c',
  sunCore: '#ffd9a0',
  sunGlow: '#ff7a3c',
  farRidge: '#3a1f45',
  nearRidge: '#241430',
  platformTop: '#4a3a52',
  platformFace: '#2c2138',
  platformEdge: '#ffb347',
  ember: '#ff9a3c',
  emberHot: '#ffe08a',
};
