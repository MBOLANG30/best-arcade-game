// VOIDBREAKER — keyboard and mouse input.
// One clear job: turn raw DOM events into one tidy frame of intent
// (move vector, aim point, fire held, and single-press actions).
import { ARENA } from './config.js';

export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys,
    mouseX: ARENA.width / 2,
    mouseY: ARENA.height / 2 - 160,
    mouseDown: false,
    mouseSeen: false,
    pressed: new Set(),
    canvas,
  };

  const canvasPoint = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * ARENA.width,
      y: ((event.clientY - rect.top) / rect.height) * ARENA.height,
    };
  };

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.add(event.code);
    keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => {
    keys.clear();
    input.mouseDown = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const point = canvasPoint(event);
    input.mouseX = point.x;
    input.mouseY = point.y;
    input.mouseSeen = true;
  });
  canvas.addEventListener('mousedown', (event) => {
    const point = canvasPoint(event);
    input.mouseX = point.x;
    input.mouseY = point.y;
    input.mouseDown = true;
    if (!event.repeat) input.pressed.add('MouseClick');
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  return input;
}

export function moveVector(input) {
  let x = 0;
  let y = 0;
  if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) x -= 1;
  if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) x += 1;
  if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) y -= 1;
  if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) y += 1;
  if (x !== 0 && y !== 0) {
    const inv = 1 / Math.hypot(x, y);
    x *= inv;
    y *= inv;
  }
  return { x, y };
}

export function firingHeld(input) {
  return input.mouseDown || input.keys.has('Space');
}

export function wasPressed(input, code) {
  return input.pressed.has(code);
}

export function endFrameInput(input) {
  input.pressed.clear();
}
