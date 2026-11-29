// Keyboard and mouse input. Each fighter gets one intent per step: which way
// to walk, whether jump or guard is held, and at most one attack pressed this
// frame. Edge detection (pressed this frame) lives here so the world only
// ever sees clean intents.
import { KEYS } from './config.js';

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let mouse = { x: 0, y: 0, clicked: false, hover: null };

  function onKeyDown(event) {
    if (event.repeat) return;
    held.add(event.code);
    pressed.add(event.code);
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
  }
  function onKeyUp(event) {
    held.delete(event.code);
  }
  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
  }
  function onMouseDown(event) {
    onMouseMove(event);
    mouse.clicked = true;
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);

  function fighterIntent(map) {
    const move = (held.has(map.right) ? 1 : 0) - (held.has(map.left) ? 1 : 0);
    let attack = null;
    const jumpHeld = held.has(map.jump);
    if (pressed.has(map.special)) attack = 'special';
    else if (pressed.has(map.heavy) && held.has(map.block)) attack = 'sweep';
    else if (pressed.has(map.heavy)) attack = 'heavy';
    else if (pressed.has(map.jab) && jumpHeld) attack = 'uppercut';
    else if (pressed.has(map.jab)) attack = 'jab';
    return {
      move,
      jump: pressed.has(map.jump),
      block: held.has(map.block),
      attack,
    };
  }

  return {
    /** One intent per fighter for this step; clears the pressed set. */
    read() {
      const intents = [fighterIntent(KEYS.p1), fighterIntent(KEYS.p2)];
      pressed.clear();
      return intents;
    },
    confirmPressed() {
      return ['Enter', 'Space'].some((code) => pressed.has(code));
    },
    pausePressed() {
      return pressed.has('KeyP') || pressed.has('Escape');
    },
    mouse() {
      const snapshot = { ...mouse };
      mouse.clicked = false;
      return snapshot;
    },
    clearPressed() {
      pressed.clear();
    },
  };
}
