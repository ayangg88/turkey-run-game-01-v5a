// Keyboard and mouse state, kept in one place so the game loop only ever
// asks "is this key down right now" or "was it just pressed".
const held = new Set();
const pressed = new Set();
let mouse = { x: 0, y: 0, clicked: false };

const ALIASES = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ShiftLeft: 'sneak', ShiftRight: 'sneak',
  Space: 'dash',
  Enter: 'confirm',
  KeyR: 'restart',
  KeyM: 'mute',
  KeyP: 'pause',
  Escape: 'escape',
};

export function bindInput(canvas) {
  window.addEventListener('keydown', (event) => {
    const name = ALIASES[event.code];
    if (!name) return;
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
    if (!event.repeat) pressed.add(name);
    held.add(name);
  });
  window.addEventListener('keyup', (event) => {
    const name = ALIASES[event.code];
    if (name) held.delete(name);
  });
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
    mouse.clicked = true;
  });
  window.addEventListener('blur', () => held.clear());
}

export function isHeld(name) {
  return held.has(name);
}

export function wasPressed(name) {
  return pressed.has(name);
}

export function mouseState() {
  return mouse;
}

// Called once per frame after the game has read the presses.
export function endFrame() {
  pressed.clear();
  mouse.clicked = false;
}

// Movement direction from the held keys, normalised to length 1.
export function moveVector() {
  let x = 0;
  let y = 0;
  if (isHeld('left')) x -= 1;
  if (isHeld('right')) x += 1;
  if (isHeld('up')) y -= 1;
  if (isHeld('down')) y += 1;
  if (x === 0 && y === 0) return { x: 0, y: 0 };
  const len = Math.hypot(x, y);
  return { x: x / len, y: y / len };
}
