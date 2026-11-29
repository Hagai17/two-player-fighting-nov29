// The two fighters of FLINTFALL. Each one is an original character with its own
// silhouette, colours, reach and temperament; the move table in moves.js gives
// them shared moves, and the overrides here make the match-up asymmetric:
// Koda hits harder and reaches further up close, Vesper is quicker, jumps
// higher, and her special is a projectile instead of a rush.
export const FIGHTERS = {
  koda: {
    id: 'koda',
    name: 'KODA',
    title: 'the Ember Smith',
    // A broad-shouldered smith with a horned helm and fists of cinder.
    palette: {
      skin: '#c98a5a',
      cloth: '#b3402a',
      clothDark: '#7e2418',
      trim: '#ffb347',
      glow: '#ff7a3c',
      metal: '#8a8f9a',
      dark: '#2b1a12',
    },
    width: 132,
    height: 252,
    walkSpeed: 1.0,
    jumpSpeed: 1.0,
    damage: 1.15,
    jabRange: 108,
    heavyRange: 150,
    special: {
      id: 'cinder-rush',
      name: 'CINDER RUSH',
      blurb: 'A burning shoulder charge that carries Koda across the stage.',
      range: 320,
    },
    quote: 'The forge never cools.',
  },
  vesper: {
    id: 'vesper',
    name: 'VESPER',
    title: 'the Moth Duelist',
    // A slender duelist with moth wings and a crescent sickle that catches moonlight.
    palette: {
      skin: '#e8c9a8',
      cloth: '#6a4fa3',
      clothDark: '#3f2a6e',
      trim: '#7fe3d0',
      glow: '#b18cff',
      metal: '#cfd6e4',
      dark: '#1c1430',
    },
    width: 118,
    height: 244,
    walkSpeed: 1.12,
    jumpSpeed: 1.12,
    damage: 0.92,
    jabRange: 98,
    heavyRange: 134,
    special: {
      id: 'lunar-arc',
      name: 'LUNAR ARC',
      blurb: 'A crescent of moonlight that flies the length of the stage.',
      range: 999,
    },
    quote: 'The night answers first.',
  },
};

/** The fighter standing on the left (player one) and the one on the right. */
export function createFighterPair() {
  return [FIGHTERS.koda, FIGHTERS.vesper];
}
