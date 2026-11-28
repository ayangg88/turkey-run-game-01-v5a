// Screenshot mode for the dossier: ?shot=start|play|end&seed=N.
// Each shot builds the same deterministic scene every time — the title
// screen, a tense mid-stealth moment with the flashlight cone on the
// turkey, or the escaped screen — and freezes the world so the frame the
// browser captures is stable. Real play never passes ?shot.
import { WORLD } from './config.js';

export function applyShot(game, name) {
  if (name === 'start') {
    game.status = 'title';
    game.time = 4;
    return { freeze: true };
  }
  if (name === 'play') {
    game.status = 'playing';
    game.time = 42;
    game.timeLeft = 96;
    game.score = 350;
    game.keysHeld = 1;
    game.keys[0].taken = true;
    game.corn[0].taken = true;
    game.corn[1].taken = true;
    game.spotted = 46;
    // Turkey crouched at the edge of a haystack, farmer sweeping toward it.
    game.turkey.x = 470;
    game.turkey.y = 330;
    game.turkey.facing = Math.PI / 4;
    game.turkey.sneaking = true;
    game.farmer.x = 560;
    game.farmer.y = 220;
    game.farmer.facing = Math.PI * 0.72;
    game.farmer.mode = 'patrol';
    game.farmer.pause = 1.4;
    game.dog.x = 640;
    game.dog.y = 380;
    game.dog.facing = Math.PI * 0.85;
    game.messages = [{ text: 'Hoot! The farmer is turning…', color: '#ffd28a', life: 2.2 }];
    return { freeze: true };
  }
  if (name === 'end') {
    game.status = 'escaped';
    game.time = 118;
    game.timeLeft = 32;
    game.score = 1480;
    game.keysHeld = 3;
    game.keys.forEach((k) => { k.taken = true; });
    game.corn[0].taken = true;
    game.corn[1].taken = true;
    game.corn[2].taken = true;
    game.stats.cornEaten = 3;
    game.timesSpotted = 1;
    game.dashes = 3;
    game.turkey.x = WORLD.gate.x + WORLD.gate.w / 2;
    game.turkey.y = 30;
    game.spotted = 0;
    return { freeze: true };
  }
  return { freeze: false };
}
