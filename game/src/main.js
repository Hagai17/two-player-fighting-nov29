// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between four screens: title, play, paused and match over.
//
// ?shot=cover|clash|special|ko (with &seed=N) stages that scene instead of
// running the loop, paints it twice and sets window.__shotReady, so a
// screenshot is a real render of the game's own code at a chosen moment.
// ?selftest=1 runs a headless logic check and writes the result into the page.
import { STEP, VIEW } from './config.js';
import { createRandom } from './random.js';
import { createSoundBank } from './audio.js';
import { createPilot } from './ai.js';
import { createWorld, PHASE_MATCH_END, stepWorld, startMatch } from './world.js';
import { createInput } from './input.js';
import {
  OVER_BUTTONS, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE,
  TITLE_BUTTONS, createRenderer,
} from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 7;
const selftest = params.get('selftest') === '1';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const sounds = createSoundBank();
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function playEvents(events) {
  for (const event of events) {
    if (event === 'hit-light') sounds.hit(true);
    else if (event === 'hit-heavy') sounds.hit(false);
    else if (event === 'block') sounds.block();
    else if (event === 'whiff') sounds.whiff();
    else if (event === 'jump') sounds.jump();
    else if (event === 'special') sounds.special();
    else if (event === 'knockdown') sounds.knockdown();
    else if (event === 'bell') sounds.bell();
    else if (event === 'ko') sounds.ko();
  }
}

function inRect(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w
    && point.y >= rect.y && point.y <= rect.y + rect.h;
}

function runShot(name) {
  stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, {
      screen: SCREEN_PLAY,
      time: 3.2,
      hover: null,
      ghosts: [world.fighters[0].hp, world.fighters[1].hp],
    });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

/** Headless logic check: a full AI match must end with a winner, no errors. */
function runSelfTest() {
  const pilotA = createPilot(world.random, 0.7);
  const pilotB = createPilot(world.random, 0.65);
  startMatch(world);
  const log = [];
  let steps = 0;
  let koSeen = false;
  let specialSeen = false;
  try {
    for (steps = 0; steps < 60 * 240; steps += 1) {
      const inputs = [
        pilotA.decide(world, world.fighters[0], world.fighters[1]),
        pilotB.decide(world, world.fighters[1], world.fighters[0]),
      ];
      const events = stepWorld(world, inputs);
      if (events.includes('ko')) koSeen = true;
      if (events.includes('special')) specialSeen = true;
      if (world.phase === PHASE_MATCH_END) break;
    }
    const [a, b] = world.fighters;
    log.push(`steps=${steps} phase=${world.phase} koSeen=${koSeen} specialSeen=${specialSeen}`);
    log.push(`winner=${world.winner} rounds=${a.roundsWon}-${b.roundsWon} hp=${a.hp}-${b.hp}`);
    log.push(`projectiles=${world.projectiles.length} particles=${world.particles.list.length}`);
    log.push(world.phase === PHASE_MATCH_END && koSeen ? 'SELFTEST PASS' : 'SELFTEST INCOMPLETE');
  } catch (err) {
    log.push(`SELFTEST ERROR ${err.message}`);
  }
  document.title = log.join(' | ');
  const pre = document.createElement('pre');
  pre.id = 'selftest';
  pre.textContent = log.join('\n');
  document.body.appendChild(pre);
  window.__shotReady = true;
}

if (selftest) {
  runSelfTest();
} else if (shot) {
  runShot(shot);
} else {
  runGame();
}

function runGame() {
  const input = createInput(canvas);
  const pilot = createPilot(world.random, 0.68);
  let screen = SCREEN_TITLE;
  let mode = 'cpu'; // 'cpu' (1P vs CPU) or 'human' (2P local)
  let ghosts = [100, 100];
  let accumulator = 0;
  let last = performance.now();
  let time = 0;

  function start(modeName) {
    mode = modeName;
    sounds.unlock();
    sounds.select();
    startMatch(world);
    ghosts = [100, 100];
    screen = SCREEN_PLAY;
  }

  function hoverButton(mouse) {
    if (screen === SCREEN_TITLE) {
      if (inRect(mouse, TITLE_BUTTONS.vsCpu)) return 'vsCpu';
      if (inRect(mouse, TITLE_BUTTONS.vsHuman)) return 'vsHuman';
    } else if (screen === SCREEN_OVER) {
      if (inRect(mouse, OVER_BUTTONS.rematch)) return 'rematch';
      if (inRect(mouse, OVER_BUTTONS.title)) return 'title';
    }
    return null;
  }

  function frame(now) {
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    time += elapsed;
    const mouse = input.mouse();
    const hover = hoverButton(mouse);

    if (screen === SCREEN_TITLE) {
      // Attract mode: the two pilots spar behind the title panel.
      const inputs = [
        pilot.decide(world, world.fighters[0], world.fighters[1]),
        pilot.decide(world, world.fighters[1], world.fighters[0]),
      ];
      accumulator += elapsed;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        stepWorld(world, inputs);
        if (world.phase === PHASE_MATCH_END) startMatch(world);
      }
      if (mouse.clicked) {
        if (hover === 'vsCpu') start('cpu');
        else if (hover === 'vsHuman') start('human');
      } else if (input.confirmPressed()) {
        start('cpu');
      }
    } else if (screen === SCREEN_PLAY) {
      if (input.pausePressed()) {
        screen = SCREEN_PAUSED;
        input.clearPressed();
      } else {
        const intents = input.read();
        if (mode === 'cpu') {
          intents[1] = pilot.decide(world, world.fighters[1], world.fighters[0]);
        }
        accumulator += elapsed;
        while (accumulator >= STEP) {
          accumulator -= STEP;
          playEvents(stepWorld(world, intents));
        }
        if (world.phase === PHASE_MATCH_END && world.phaseT > 40) screen = SCREEN_OVER;
      }
    } else if (screen === SCREEN_PAUSED) {
      if (input.pausePressed() || mouse.clicked) {
        screen = SCREEN_PLAY;
        input.clearPressed();
      }
    } else if (screen === SCREEN_OVER) {
      if (mouse.clicked) {
        if (hover === 'rematch') {
          sounds.select();
          startMatch(world);
          ghosts = [100, 100];
          screen = SCREEN_PLAY;
        } else if (hover === 'title') {
          screen = SCREEN_TITLE;
          startMatch(world);
        }
      } else if (input.confirmPressed()) {
        sounds.select();
        startMatch(world);
        ghosts = [100, 100];
        screen = SCREEN_PLAY;
      }
    }

    // Ghost health drains slowly toward real health, so damage reads at a glance.
    for (let i = 0; i < 2; i += 1) {
      const target = world.fighters[i].hp;
      if (ghosts[i] > target) ghosts[i] = Math.max(target, ghosts[i] - elapsed * 26);
      else ghosts[i] = target;
    }
    renderer.draw(world, { screen, time, hover, ghosts });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
