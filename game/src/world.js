// The night farmyard itself: where everyone stands, how the farmer and the
// dog patrol and chase, how the spotted meter fills and drains, and what
// happens when the turkey is caught, finds a key, or reaches the gate.
// Pure logic — nothing here draws anything.
import {
  WORLD, WALLS, HIDES, KEYS, CORN, FARMER_PATROL, DOG_PATROL, TUNE,
} from './config.js';
import { makeRng, range } from './random.js';
import * as audio from './audio.js';

export function angleTo(ax, ay, bx, by) {
  return Math.atan2(by - ay, bx - ax);
}

export function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function circleHitsWalls(x, y, r) {
  for (const w of WALLS) {
    const cx = clamp(x, w.x, w.x + w.w);
    const cy = clamp(y, w.y, w.y + w.h);
    if ((x - cx) ** 2 + (y - cy) ** 2 < r * r) return true;
  }
  return false;
}

// Move a circle against the walls and the fence, sliding along edges.
function moveBody(body, dx, dy) {
  const r = body.r;
  const nx = body.x + dx;
  if (!circleHitsWalls(nx, body.y, r) && nx > 14 + r && nx < WORLD.width - 14 - r) body.x = nx;
  const ny = body.y + dy;
  if (!circleHitsWalls(body.x, ny, r) && ny > 14 + r && ny < WORLD.height - 14 - r) body.y = ny;
}

function insideCone(ox, oy, facing, rangeLen, halfAngle, tx, ty) {
  const dx = tx - ox;
  const dy = ty - oy;
  const dist = Math.hypot(dx, dy);
  if (dist > rangeLen) return false;
  return Math.abs(angleDiff(Math.atan2(dy, dx), facing)) < halfAngle;
}

function hideAt(x, y) {
  for (const h of HIDES) {
    if (Math.hypot(x - h.x, y - h.y) < h.r + TUNE.hideRadiusBoost) return h;
  }
  return null;
}

function inOvenHeat(x, y) {
  const o = WORLD.oven;
  return x > o.x - o.heat && x < o.x + o.w + o.heat
    && y > o.y - o.heat && y < o.y + o.h + o.heat;
}

function knifePosition(t) {
  const k = WORLD.knife;
  const span = k.x1 - k.x0;
  const phase = (Math.sin(t * 0.9) + 1) / 2;
  return { x: k.x0 + phase * span, y: k.y };
}

export function newGame(seed) {
  const rng = makeRng(seed);
  const fireflies = [];
  for (let i = 0; i < 26; i++) {
    fireflies.push({
      x: range(rng, 30, WORLD.width - 30),
      y: range(rng, 30, WORLD.height - 30),
      phase: range(rng, 0, Math.PI * 2),
      speed: range(rng, 0.4, 1.1),
    });
  }
  const grass = [];
  for (let i = 0; i < 90; i++) {
    grass.push({
      x: range(rng, 24, WORLD.width - 24),
      y: range(rng, 24, WORLD.height - 24),
      lean: range(rng, -0.4, 0.4),
      len: range(rng, 7, 13),
    });
  }
  return {
    seed,
    time: 0,
    status: 'title', // title | playing | caught | escaped | dawn
    turkey: {
      x: WORLD.spawn.x, y: WORLD.spawn.y, r: 15,
      facing: -Math.PI / 2, moving: false, sneaking: false,
      dashLeft: 0, dashCooldown: 0, noise: 0,
    },
    farmer: {
      x: FARMER_PATROL[0].x, y: FARMER_PATROL[0].y, r: 16,
      facing: 0, waypoint: 1, pause: 0, mode: 'patrol', chaseLeft: 0,
      scanDir: 1, scanAngle: 0,
    },
    dog: {
      x: DOG_PATROL[0].x, y: DOG_PATROL[0].y, r: 12,
      facing: Math.PI / 2, waypoint: 1, barkCooldown: 0, alerted: 0,
    },
    keys: KEYS.map((k) => ({ ...k, taken: false })),
    corn: CORN.map((c) => ({ ...c, taken: false })),
    score: 0,
    keysHeld: 0,
    lives: WORLD.startLives,
    spotted: 0,
    timesSpotted: 0,
    dashes: 0,
    timeLeft: WORLD.dawnSeconds,
    invulnerable: 0,
    caughtReason: '',
    stats: { cornEaten: 0, bestDistance: 0 },
    fireflies,
    grass,
    particles: [],
    owl: { x: 60, y: 60, hootCooldown: 6 },
    messages: [],
  };
}

function addMessage(game, text, color) {
  game.messages.push({ text, color: color || '#ffe9a8', life: 2.2 });
}

function burst(game, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 30 + Math.random() * 70;
    game.particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + Math.random() * 0.4, color,
    });
  }
}

function respawn(game) {
  game.turkey.x = WORLD.spawn.x;
  game.turkey.y = WORLD.spawn.y;
  game.turkey.dashLeft = 0;
  game.spotted = 0;
  game.invulnerable = TUNE.invulnerableSeconds;
  game.farmer.mode = 'patrol';
  game.farmer.chaseLeft = 0;
  game.farmer.x = FARMER_PATROL[0].x;
  game.farmer.y = FARMER_PATROL[0].y;
  game.farmer.waypoint = 1;
  game.dog.alerted = 0;
}

function loseLife(game, reason) {
  game.lives -= 1;
  audio.playCaught();
  burst(game, game.turkey.x, game.turkey.y, '#ff6b5e', 22);
  if (game.lives <= 0) {
    game.status = 'caught';
    game.caughtReason = reason;
  } else {
    addMessage(game, reason + ' — a life lost!', '#ff9d94');
    respawn(game);
  }
}

function stepPatrol(body, waypoints, speed, dt, onArrive) {
  const target = waypoints[body.waypoint];
  const dx = target.x - body.x;
  const dy = target.y - body.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 8) {
    body.waypoint = (body.waypoint + 1) % waypoints.length;
    if (onArrive) onArrive();
    return;
  }
  const step = Math.min(dist, speed * dt);
  body.x += (dx / dist) * step;
  body.y += (dy / dist) * step;
  body.facing = Math.atan2(dy, dx);
}

export function update(game, dt, move, actions) {
  game.time += dt;
  for (const p of game.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.92;
    p.vy *= 0.92;
    p.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  for (const m of game.messages) m.life -= dt;
  game.messages = game.messages.filter((m) => m.life > 0);
  game.owl.hootCooldown -= dt;

  if (game.status !== 'playing') return;

  game.timeLeft -= dt;
  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    game.status = 'dawn';
    game.caughtReason = 'Dawn broke over the farmyard — the farmer spotted you in the morning light.';
    audio.playCaught();
    return;
  }

  const t = game.turkey;
  if (game.invulnerable > 0) game.invulnerable -= dt;
  if (t.dashCooldown > 0) t.dashCooldown -= dt;
  if (t.noise > 0) t.noise -= dt;

  // --- turkey movement ---
  const sneaking = actions.sneak && (move.x !== 0 || move.y !== 0);
  let speed = sneaking ? TUNE.sneakSpeed : TUNE.walkSpeed;
  if (actions.dash && t.dashCooldown <= 0 && t.dashLeft <= 0 && (move.x !== 0 || move.y !== 0)) {
    t.dashLeft = TUNE.dashTime;
    t.dashCooldown = TUNE.dashCooldown;
    t.noise = 0.6;
    game.dashes += 1;
    audio.playRustle();
    burst(game, t.x, t.y, '#9dbb7a', 8);
  }
  if (t.dashLeft > 0) {
    t.dashLeft -= dt;
    speed = TUNE.dashSpeed;
  }
  t.moving = move.x !== 0 || move.y !== 0;
  t.sneaking = sneaking;
  if (t.moving) {
    t.facing = Math.atan2(move.y, move.x);
    moveBody(t, move.x * speed * dt, move.y * speed * dt);
  }

  const hiding = hideAt(t.x, t.y);
  const inHeat = inOvenHeat(t.x, t.y);

  // --- farmer ---
  const f = game.farmer;
  if (f.mode === 'chase') {
    f.chaseLeft -= dt;
    const a = angleTo(f.x, f.y, t.x, t.y);
    f.facing = a;
    const step = TUNE.farmerChase * dt;
    const nx = f.x + Math.cos(a) * step;
    const ny = f.y + Math.sin(a) * step;
    if (!circleHitsWalls(nx, f.y, f.r)) f.x = nx;
    if (!circleHitsWalls(f.x, ny, f.r)) f.y = ny;
    if (f.chaseLeft <= 0) {
      f.mode = 'patrol';
      f.pause = 1.2;
      // He lost the trail: the meter drops so the next sighting is a fresh
      // scare instead of an instant re-chase while he stands next to you.
      game.spotted = Math.min(game.spotted, 35);
      addMessage(game, 'The farmer lost you…', '#cfe3ff');
    }
  } else if (f.pause > 0) {
    // Standing still, sweeping the flashlight: the owl hoots a warning.
    f.pause -= dt;
    f.scanAngle += f.scanDir * 1.6 * dt;
    if (Math.abs(f.scanAngle) > 1.1) {
      f.scanDir *= -1;
      if (game.owl.hootCooldown <= 0) {
        audio.playHoot();
        game.owl.hootCooldown = 7;
        addMessage(game, 'Hoot! The farmer is turning…', '#ffd28a');
      }
    }
    f.facing += f.scanDir * 1.6 * dt;
  } else {
    stepPatrol(f, FARMER_PATROL, TUNE.farmerWalk, dt, () => { f.pause = 1.6; f.scanAngle = 0; });
  }

  // --- dog ---
  const d = game.dog;
  if (d.alerted > 0) {
    d.alerted -= dt;
    const a = angleTo(d.x, d.y, t.x, t.y);
    d.facing = a;
    const step = TUNE.dogWalk * 1.7 * dt;
    const nx = d.x + Math.cos(a) * step;
    const ny = d.y + Math.sin(a) * step;
    if (!circleHitsWalls(nx, d.y, d.r)) d.x = nx;
    if (!circleHitsWalls(d.x, ny, d.r)) d.y = ny;
  } else {
    stepPatrol(d, DOG_PATROL, TUNE.dogWalk, dt, null);
  }

  // --- noise pulls the dog and the farmer toward the sound ---
  if (t.noise > 0) {
    if (Math.hypot(d.x - t.x, d.y - t.y) < TUNE.dashNoiseRadius) {
      if (d.alerted <= 0) {
        d.alerted = 2.5;
        d.barkCooldown = 0;
      }
    }
    if (Math.hypot(f.x - t.x, f.y - t.y) < TUNE.dashNoiseRadius * 0.8 && f.mode !== 'chase') {
      f.facing = angleTo(f.x, f.y, t.x, t.y);
    }
  }

  // --- the spotted meter ---
  const seenByFarmer = !hiding && game.invulnerable <= 0
    && insideCone(f.x, f.y, f.facing, TUNE.farmerConeRange, TUNE.farmerConeHalfAngle, t.x, t.y);
  const seenByDog = !hiding && game.invulnerable <= 0
    && insideCone(d.x, d.y, d.facing, TUNE.dogConeRange, TUNE.dogConeHalfAngle, t.x, t.y);
  const wasSpotted = game.spotted;
  // Sneaking keeps a low profile: the cones fill the meter less than half
  // as fast, so slow and careful beats fast and seen.
  const sneakFactor = t.sneaking ? 0.45 : 1;
  if (seenByFarmer) game.spotted += TUNE.meterFillFarmer * sneakFactor * dt;
  if (seenByDog) {
    game.spotted += TUNE.meterFillDog * sneakFactor * dt;
    if (d.barkCooldown <= 0) {
      audio.playBark();
      d.barkCooldown = 1.4;
    }
  }
  if (inHeat && game.invulnerable <= 0) game.spotted += TUNE.meterFillOven * dt;
  if (!seenByFarmer && !seenByDog && !inHeat) {
    game.spotted -= (hiding ? TUNE.meterDrainHide : TUNE.meterDrainDark) * dt;
  }
  game.spotted = clamp(game.spotted, 0, 100);
  if (wasSpotted < 70 && game.spotted >= 70) {
    addMessage(game, 'SPOTTED! Break line of sight!', '#ff9d94');
  }
  if (game.spotted >= 100 && f.mode !== 'chase') {
    f.mode = 'chase';
    f.chaseLeft = TUNE.chaseSeconds;
    game.timesSpotted += 1;
    audio.playBark();
    addMessage(game, 'The farmer is coming for you!', '#ff9d94');
  }
  audio.updateHeartbeat(dt, game.spotted);

  // --- farmer catches the turkey ---
  if (f.mode === 'chase' && Math.hypot(f.x - t.x, f.y - t.y) < TUNE.catchRadius + 4
    && game.invulnerable <= 0) {
    loseLife(game, 'Caught by the farmer');
    return;
  }
  if (d.alerted > 0 && Math.hypot(d.x - t.x, d.y - t.y) < TUNE.catchRadius
    && game.invulnerable <= 0) {
    loseLife(game, 'The guard dog pounced');
    return;
  }

  // --- the sweeping carving knife on the kitchen porch ---
  const knife = knifePosition(game.time);
  if (Math.hypot(t.x - knife.x, t.y - knife.y) < 24 && game.invulnerable <= 0) {
    loseLife(game, 'Sliced by the carving knife');
    return;
  }

  // --- pickups ---
  for (const k of game.keys) {
    if (!k.taken && Math.hypot(t.x - k.x, t.y - k.y) < TUNE.pickupRadius) {
      k.taken = true;
      game.keysHeld += 1;
      game.score += TUNE.keyScore;
      audio.playKey();
      burst(game, k.x, k.y, '#ffd76a', 16);
      addMessage(game, game.keysHeld >= WORLD.keysNeeded
        ? 'All keys! The gate is open — RUN!'
        : `Key ${game.keysHeld} of ${WORLD.keysNeeded} — keep sneaking!`, '#ffd76a');
    }
  }
  for (const c of game.corn) {
    if (!c.taken && Math.hypot(t.x - c.x, t.y - c.y) < TUNE.pickupRadius) {
      c.taken = true;
      game.score += TUNE.cornScore;
      game.stats.cornEaten += 1;
      game.spotted = Math.max(0, game.spotted - 10);
      audio.playPickup();
      burst(game, c.x, c.y, '#ffcf5e', 8);
    }
  }

  // --- the gate ---
  const g = WORLD.gate;
  const gateDist = Math.hypot(t.x - (g.x + g.w / 2), t.y - (g.y + g.h / 2));
  game.stats.bestDistance = Math.max(game.stats.bestDistance, 1 - gateDist / 1000);
  if (t.y < g.h + 10 && t.x > g.x - 6 && t.x < g.x + g.w + 6) {
    if (game.keysHeld >= WORLD.keysNeeded) {
      game.status = 'escaped';
      game.score += Math.round(game.timeLeft) * TUNE.timeBonusPerSecond;
      audio.playEscape();
    } else if (game.owl.hootCooldown <= -8) {
      game.owl.hootCooldown = 0;
      addMessage(game, `Locked! You need ${WORLD.keysNeeded - game.keysHeld} more key(s).`, '#ffd76a');
    }
  }
}

export function stealthRating(game) {
  if (game.timesSpotted === 0 && game.dashes <= 2) return 'GHOST — never seen, barely heard';
  if (game.timesSpotted <= 1) return 'SHADOW SNEAK — almost invisible';
  if (game.timesSpotted <= 3) return 'CAREFUL GOBBLER — a few close calls';
  return 'LOUD GOBBLER — the whole farm heard you';
}

export function knifeNow(game) {
  return knifePosition(game.time);
}

export function hideAtPoint(x, y) {
  return hideAt(x, y);
}

export function inOvenHeatPoint(x, y) {
  return inOvenHeat(x, y);
}
