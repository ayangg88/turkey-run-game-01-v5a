// Midnight Coop Breakout — entry point. Owns the canvas, the fixed-step
// loop, the screen state machine (title → playing → caught / escaped) and
// the buttons. All simulation lives in world.js, all drawing in render.js.
import { WORLD } from './config.js';
import { newGame, update } from './world.js';
import { renderScreen, render, startButtonRect } from './render.js';
import {
  bindInput, isHeld, wasPressed, moveVector, mouseState, endFrame,
} from './input.js';
import { ensureAudio, toggleMute } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = WORLD.width;
canvas.height = WORLD.height;

bindInput(canvas);

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 1) || 1;
let game = newGame(seed);
// Debug handle for automated playtests: read-only view of the live state.
Object.defineProperty(window, '__game', { get: () => game });
let frozen = false;
const shot = params.get('shot');
if (shot) {
  const result = applyShot(game, shot);
  frozen = result.freeze;
}

function pointInRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

function startGame() {
  ensureAudio();
  game = newGame(seed);
  game.status = 'playing';
}

function restart() {
  ensureAudio();
  game = newGame(seed);
  game.status = 'playing';
}

let last = performance.now();
let accumulator = 0;
const STEP = 1 / 60;

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.25) dt = 0.25;

  const mouse = mouseState();
  const btn = startButtonRect();
  const hovering = pointInRect(mouse.x, mouse.y, btn);

  if (wasPressed('mute')) toggleMute();

  if (game.status === 'title') {
    if (wasPressed('confirm') || mouse.clicked) {
      if (wasPressed('confirm') || hovering) startGame();
    }
  } else if (game.status === 'caught' || game.status === 'escaped' || game.status === 'dawn') {
    if (wasPressed('restart') || wasPressed('confirm') || (mouse.clicked && hovering)) restart();
  }

  if (game.status === 'playing' && !frozen) {
    accumulator += dt;
    while (accumulator >= STEP) {
      update(game, STEP, moveVector(), {
        sneak: isHeld('sneak'),
        dash: wasPressed('dash'),
      });
      accumulator -= STEP;
      if (game.status !== 'playing') break;
    }
  } else if (!frozen) {
    // Title and end screens still animate: fireflies, moonlight, cones.
    game.time += dt;
  }

  if (game.status === 'playing') render(ctx, game);
  else renderScreen(ctx, game, hovering);
  endFrame();
}

requestAnimationFrame(frame);
