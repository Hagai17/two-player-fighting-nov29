// The autopilot that fights for a side: in attract mode it plays both
// fighters, in 1P mode it plays Vesper, and the screenshot scenes are staged
// by letting two autopilots fight. It reads the same intents a human sends —
// walk, jump, guard, and one attack — so its games are real games.
//
// Skill 0..1 sets how sharp it is: higher skill blocks more, picks the right
// move for the range more often, and wastes less meter.
import { SPECIAL_COST } from './config.js';

export function createPilot(random, skill) {
  return {
    random,
    skill,
    plan: 'approach',
    planT: 0,
    reactionT: 0,
    decide(world, me, foe) {
      const gap = Math.abs(foe.x - me.x) - me.def.width;
      const toward = foe.x > me.x ? 1 : -1;
      const foeAttacking = foe.state === 'attack' && foe.move !== null;
      const foeStartup = foeAttacking && foe.moveT < foe.move.startup;
      const input = { move: 0, jump: false, block: false, attack: null };

      this.planT -= 1;
      this.reactionT -= 1;
      if (this.planT <= 0) {
        const roll = this.random.next();
        if (me.state === 'hitstun' || me.state === 'blockstun') {
          this.plan = 'recover';
        } else if (foeStartup && this.random.next() < 0.35 + this.skill * 0.5) {
          this.plan = 'guard';
        } else if (me.meter >= SPECIAL_COST && gap < 420 && this.random.next() < 0.5) {
          this.plan = 'special';
        } else if (gap < 110 && roll < 0.62) {
          this.plan = 'attack';
        } else if (gap < 60 && roll < 0.75) {
          this.plan = 'retreat';
        } else if (gap > 300 && roll < 0.22) {
          this.plan = 'jumpin';
        } else {
          this.plan = 'approach';
        }
        this.planT = 6 + Math.floor(this.random.next() * 14);
      }

      if (me.state === 'attack' || me.state === 'hitstun' || me.state === 'blockstun' || me.state === 'knockdown') {
        return input;
      }
      switch (this.plan) {
        case 'approach':
          input.move = toward;
          if (gap < 110) this.planT = 0;
          break;
        case 'retreat':
          input.move = -toward;
          break;
        case 'guard':
          input.block = true;
          if (!foeAttacking) this.planT = 0;
          break;
        case 'jumpin':
          input.move = toward;
          if (me.onGround && this.reactionT <= 0) {
            input.jump = true;
            this.reactionT = 24;
            this.plan = 'approach';
          }
          break;
        case 'attack': {
          if (!me.onGround) {
            input.move = toward;
            break;
          }
          if (gap < 60) input.attack = this.random.next() < 0.3 ? 'sweep' : 'jab';
          else if (gap < 130) input.attack = this.random.next() < 0.55 ? 'heavy' : 'jab';
          else if (gap < 200 && this.random.next() < 0.4) input.attack = 'heavy';
          else this.plan = 'approach';
          this.planT = 0;
          break;
        }
        case 'special':
          if (me.meter >= SPECIAL_COST && me.onGround) {
            input.attack = 'special';
            if (me.def.id === 'koda' && gap > 320) input.move = toward;
          }
          this.planT = 0;
          break;
        default:
          input.move = toward;
          break;
      }
      // A sharper pilot sometimes answers a jump-in with an uppercut.
      if (foe.state === 'jump' && !foe.onGround && me.onGround && gap < 120
        && this.random.next() < this.skill * 0.3) {
        input.attack = 'uppercut';
      }
      return input;
    },
  };
}
