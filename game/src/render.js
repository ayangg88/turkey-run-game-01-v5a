// Everything the player sees: the moonlit yard, the flashlight cones, the
// turkey, the farmer, the dog, the HUD, and the title / caught / escaped
// screens. All art is drawn with canvas shapes — no images, no network.
import { WORLD, WALLS, HIDES, TUNE } from './config.js';
import { angleDiff, knifeNow, hideAtPoint, inOvenHeatPoint, stealthRating } from './world.js';

const NIGHT_TOP = '#0d1533';
const NIGHT_BOTTOM = '#1d2b4a';
const GROUND = '#233a2b';
const GROUND_DARK = '#1b2f23';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCone(ctx, x, y, facing, rangeLen, halfAngle, color) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const grad = ctx.createRadialGradient(x, y, 10, x, y, rangeLen);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'rgba(255, 220, 120, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.arc(x, y, rangeLen, facing - halfAngle, facing + halfAngle);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawTurkey(ctx, x, y, facing, t, opts) {
  const o = opts || {};
  const bob = o.moving ? Math.sin(t * 14) * 1.5 : Math.sin(t * 3) * 0.8;
  const blink = o.invulnerable && Math.floor(t * 10) % 2 === 0;
  ctx.save();
  ctx.translate(x, y + bob * 0.4);
  if (blink) ctx.globalAlpha = 0.35;
  ctx.rotate(facing + Math.PI / 2);
  // tail fan
  ctx.fillStyle = '#8a5a2b';
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.rotate(i * 0.35);
    ctx.beginPath();
    ctx.ellipse(0, -16, 5, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#a06a35';
  for (let i = -1; i <= 1; i++) {
    ctx.save();
    ctx.rotate(i * 0.5);
    ctx.beginPath();
    ctx.ellipse(0, -14, 3.5, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // body
  ctx.fillStyle = '#7c4f24';
  ctx.beginPath();
  ctx.ellipse(0, 0, 12, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#96622e';
  ctx.beginPath();
  ctx.ellipse(0, 3, 9, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  // wing
  ctx.fillStyle = '#5d3a1a';
  ctx.beginPath();
  ctx.ellipse(-9, 2, 4.5, 8, 0.4, 0, Math.PI * 2);
  ctx.fill();
  // head
  ctx.fillStyle = '#7c4f24';
  ctx.beginPath();
  ctx.arc(0, -13, 6.5, 0, Math.PI * 2);
  ctx.fill();
  // wattle + beak
  ctx.fillStyle = '#d23b2e';
  ctx.beginPath();
  ctx.ellipse(0, -8.5, 2.4, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2a541';
  ctx.beginPath();
  ctx.moveTo(-3, -15);
  ctx.lineTo(3, -15);
  ctx.lineTo(0, -10.5);
  ctx.closePath();
  ctx.fill();
  // eye
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(2.5, -15, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(3, -15, 0.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFarmer(ctx, x, y, facing, t, chasing) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(facing + Math.PI / 2);
  const bob = Math.sin(t * 8) * 1.2;
  // legs
  ctx.fillStyle = '#2c3a55';
  ctx.fillRect(-7, 4 + bob, 5, 12);
  ctx.fillRect(2, 4 - bob, 5, 12);
  // overalls
  ctx.fillStyle = '#3a6ea5';
  roundRect(ctx, -11, -8, 22, 18, 5);
  ctx.fill();
  // shirt
  ctx.fillStyle = '#c94f3d';
  roundRect(ctx, -11, -8, 22, 8, 4);
  ctx.fill();
  // arms, one holding the flashlight forward
  ctx.fillStyle = '#c94f3d';
  ctx.fillRect(-14, -6, 5, 12);
  ctx.fillRect(9, -6, 5, 12);
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(11, -14, 4, 0, Math.PI * 2);
  ctx.fill();
  // head + hat
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(0, -14, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a5c2e';
  ctx.beginPath();
  ctx.ellipse(0, -19, 10, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-6, -27, 12, 8);
  // angry eyes when chasing
  ctx.fillStyle = chasing ? '#ff2e1f' : '#222';
  ctx.beginPath();
  ctx.arc(-3, -15, 1.4, 0, Math.PI * 2);
  ctx.arc(3, -15, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDog(ctx, x, y, facing, t, alerted) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(facing + Math.PI / 2);
  const run = Math.sin(t * 12) * 2;
  ctx.fillStyle = '#5a4632';
  ctx.beginPath();
  ctx.ellipse(0, 0, 10, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6b563e';
  ctx.beginPath();
  ctx.ellipse(0, -11, 6, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // ears
  ctx.fillStyle = '#3d2f21';
  ctx.beginPath();
  ctx.ellipse(-5, -15, 2.5, 4.5, -0.3, 0, Math.PI * 2);
  ctx.ellipse(5, -15, 2.5, 4.5, 0.3, 0, Math.PI * 2);
  ctx.fill();
  // tail
  ctx.strokeStyle = '#5a4632';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 12);
  ctx.quadraticCurveTo(6, 16 + run, 8, 12 + run);
  ctx.stroke();
  // eye
  ctx.fillStyle = alerted > 0 ? '#ff3b2d' : '#111';
  ctx.beginPath();
  ctx.arc(2.5, -12, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawKey(ctx, x, y, t) {
  const bob = Math.sin(t * 3 + x) * 2;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-4, 0, 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(1, 0);
  ctx.lineTo(11, 0);
  ctx.moveTo(8, 0);
  ctx.lineTo(8, 4);
  ctx.moveTo(11, 0);
  ctx.lineTo(11, 4);
  ctx.stroke();
  ctx.restore();
}

function drawCorn(ctx, x, y, t) {
  const bob = Math.sin(t * 4 + y) * 1.5;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = '#ffcf5e';
  ctx.beginPath();
  ctx.ellipse(0, 0, 5, 8, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a93d';
  for (let i = -1; i <= 1; i++) {
    ctx.fillRect(-3 + i * 2.4, -6, 1.2, 12);
  }
  ctx.fillStyle = '#5d8a3c';
  ctx.beginPath();
  ctx.ellipse(-4, 6, 4, 2, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHaystack(ctx, x, y, r, t) {
  ctx.save();
  ctx.translate(x, y);
  const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 4, 0, 0, r);
  grad.addColorStop(0, '#e8c268');
  grad.addColorStop(1, '#b98f3a');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a6a24';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + Math.sin(t * 0.5 + i) * 0.05;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.35, Math.sin(a) * r * 0.35);
    ctx.lineTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBush(ctx, x, y, r, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#2e5230';
  for (const [ox, oy, orad] of [[-r * 0.4, r * 0.15, r * 0.6], [r * 0.4, r * 0.2, r * 0.55], [0, -r * 0.3, r * 0.65]]) {
    ctx.beginPath();
    ctx.arc(ox, oy, orad, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#3d6b40';
  ctx.beginPath();
  ctx.arc(-r * 0.2, -r * 0.25, r * 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 12, 28, 0.72)';
  roundRect(ctx, 8, 8, 832, 44, 8);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`SCORE ${game.score}`, 22, 30);
  ctx.fillStyle = '#ffd76a';
  let kx = 170;
  for (let i = 0; i < WORLD.keysNeeded; i++) {
    ctx.globalAlpha = i < game.keysHeld ? 1 : 0.3;
    ctx.beginPath();
    ctx.arc(kx + 8, 30, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(kx + 12, 28, 12, 4);
    kx += 30;
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ff6b5e';
  for (let i = 0; i < WORLD.startLives; i++) {
    const hx = 290 + i * 26;
    ctx.globalAlpha = i < game.lives ? 1 : 0.25;
    ctx.beginPath();
    ctx.moveTo(hx, 36);
    ctx.bezierCurveTo(hx - 9, 26, hx - 14, 32, hx, 40);
    ctx.bezierCurveTo(hx + 14, 32, hx + 9, 26, hx, 36);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // spotted meter
  const mx = 380;
  ctx.fillStyle = '#0a0f22';
  roundRect(ctx, mx, 18, 200, 16, 8);
  ctx.fill();
  const frac = game.spotted / 100;
  const mColor = frac < 0.5 ? '#7fd07a' : frac < 0.75 ? '#ffb347' : '#ff4d3d';
  ctx.fillStyle = mColor;
  if (frac > 0.02) {
    roundRect(ctx, mx + 2, 20, 196 * frac, 12, 6);
    ctx.fill();
  }
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('SPOTTED', mx + 4, 26);
  // dawn timer
  const mins = Math.floor(game.timeLeft / 60);
  const secs = Math.floor(game.timeLeft % 60);
  ctx.fillStyle = game.timeLeft < 30 ? '#ff8a7a' : '#cfe3ff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`DAWN ${mins}:${String(secs).padStart(2, '0')}`, 828, 30);
  ctx.textAlign = 'left';
  // distance to the gate
  const g = WORLD.gate;
  const dist = Math.hypot(game.turkey.x - (g.x + g.w / 2), game.turkey.y - (g.y + g.h / 2));
  ctx.fillStyle = '#9db8d9';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(`GATE ${Math.max(0, Math.round(dist))} px`, 620, 30);
  ctx.restore();
}

function drawMessages(ctx, game) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 18px system-ui, sans-serif';
  let y = 70;
  for (const m of game.messages) {
    ctx.globalAlpha = Math.min(1, m.life);
    ctx.fillStyle = m.color;
    ctx.fillText(m.text, WORLD.width / 2, y);
    y += 24;
  }
  ctx.restore();
}

function dimOverlay(ctx, alpha) {
  ctx.fillStyle = `rgba(6, 8, 20, ${alpha})`;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10, 14, 32, 0.88)';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function button(ctx, x, y, w, h, label, hover) {
  ctx.fillStyle = hover ? '#ffd76a' : '#e8b93d';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.fillStyle = '#1a1206';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
}

export function render(ctx, game) {
  const t = game.time;
  // night sky gradient over the whole yard
  const sky = ctx.createLinearGradient(0, 0, 0, WORLD.height);
  sky.addColorStop(0, NIGHT_TOP);
  sky.addColorStop(1, NIGHT_BOTTOM);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  // moon — high over the west yard, clear of the farmhouse and the gate
  ctx.save();
  const moon = ctx.createRadialGradient(180, 70, 6, 180, 70, 60);
  moon.addColorStop(0, 'rgba(255, 248, 214, 0.9)');
  moon.addColorStop(0.35, 'rgba(255, 244, 200, 0.28)');
  moon.addColorStop(1, 'rgba(255, 244, 200, 0)');
  ctx.fillStyle = moon;
  ctx.beginPath();
  ctx.arc(180, 70, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff6d2';
  ctx.beginPath();
  ctx.arc(180, 70, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(210, 200, 160, 0.5)';
  ctx.beginPath();
  ctx.arc(172, 64, 5, 0, Math.PI * 2);
  ctx.arc(190, 78, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // ground
  ctx.fillStyle = GROUND;
  ctx.beginPath();
  ctx.ellipse(WORLD.width / 2, WORLD.height / 2 + 40, 560, 330, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = GROUND_DARK;
  ctx.beginPath();
  ctx.ellipse(300, 460, 260, 110, 0, 0, Math.PI * 2);
  ctx.fill();
  // grass tufts
  ctx.strokeStyle = 'rgba(120, 170, 100, 0.5)';
  ctx.lineWidth = 1.5;
  for (const g of game.grass) {
    ctx.beginPath();
    ctx.moveTo(g.x, g.y);
    ctx.lineTo(g.x + g.lean, g.y - g.len);
    ctx.stroke();
  }
  // dirt path from coop to gate
  ctx.strokeStyle = 'rgba(190, 160, 110, 0.35)';
  ctx.lineWidth = 26;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(120, 500);
  ctx.bezierCurveTo(320, 470, 420, 330, 560, 300);
  ctx.bezierCurveTo(700, 270, 800, 220, 880, 60);
  ctx.stroke();
  ctx.lineCap = 'butt';

  // farmhouse + glowing oven window
  const h = WORLD.house;
  ctx.fillStyle = '#4a3220';
  roundRect(ctx, h.x, h.y, h.w, h.h, 6);
  ctx.fill();
  ctx.fillStyle = '#5d4028';
  ctx.fillRect(h.x, h.y, h.w, 14);
  ctx.fillStyle = '#3a2617';
  ctx.beginPath();
  ctx.moveTo(h.x - 8, h.y + 14);
  ctx.lineTo(h.x + h.w / 2, h.y - 22);
  ctx.lineTo(h.x + h.w + 8, h.y + 14);
  ctx.closePath();
  ctx.fill();
  const o = WORLD.oven;
  const heat = ctx.createRadialGradient(o.x + o.w / 2, o.y + o.h / 2, 6, o.x + o.w / 2, o.y + o.h / 2, o.w / 2 + o.heat);
  heat.addColorStop(0, 'rgba(255, 140, 40, 0.55)');
  heat.addColorStop(1, 'rgba(255, 140, 40, 0)');
  ctx.fillStyle = heat;
  ctx.fillRect(o.x - o.heat, o.y - o.heat, o.w + o.heat * 2, o.h + o.heat * 2);
  ctx.fillStyle = '#ff9a2e';
  roundRect(ctx, o.x, o.y, o.w, o.h, 4);
  ctx.fill();
  ctx.fillStyle = '#ffcf7a';
  roundRect(ctx, o.x + 8, o.y + 8, o.w - 16, o.h - 16, 3);
  ctx.fill();
  ctx.fillStyle = '#7a3c10';
  ctx.fillRect(o.x + 8, o.y + o.h / 2 - 2, o.w - 16, 4);
  ctx.fillStyle = '#2c1c10';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('OVEN', o.x + o.w / 2, o.y + o.h + 14);

  // coop
  const c = WORLD.coop;
  ctx.fillStyle = '#6b4423';
  roundRect(ctx, c.x, c.y, c.w, c.h, 6);
  ctx.fill();
  ctx.fillStyle = '#54331a';
  ctx.beginPath();
  ctx.moveTo(c.x - 6, c.y + 16);
  ctx.lineTo(c.x + c.w / 2, c.y - 18);
  ctx.lineTo(c.x + c.w + 6, c.y + 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2c1c10';
  roundRect(ctx, c.x + c.w / 2 - 16, c.y + c.h - 42, 32, 42, 4);
  ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('COOP', c.x + c.w / 2, c.y + 30);

  // fences (walls) — the farmhouse block is drawn separately above, so
  // skip it here by value; it shares the WALLS list for collision only.
  ctx.fillStyle = '#8a6a3a';
  for (const w of WALLS) {
    if (w.x === h.x && w.y === h.y && w.w === h.w && w.h === h.h) continue;
    if (w.w > w.h) {
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.fillStyle = '#a5844a';
      ctx.fillRect(w.x, w.y, w.w, 4);
      ctx.fillStyle = '#8a6a3a';
    } else {
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.fillStyle = '#a5844a';
      ctx.fillRect(w.x, w.y, 4, w.h);
      ctx.fillStyle = '#8a6a3a';
    }
  }

  // outer fence with the gate gap at the top right
  ctx.strokeStyle = '#8a6a3a';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(5, 5);
  ctx.lineTo(WORLD.gate.x - 4, 5);
  ctx.moveTo(WORLD.gate.x + WORLD.gate.w + 4, 5);
  ctx.lineTo(WORLD.width - 5, 5);
  ctx.lineTo(WORLD.width - 5, WORLD.height - 5);
  ctx.lineTo(5, WORLD.height - 5);
  ctx.lineTo(5, 5);
  ctx.stroke();
  // the gate itself
  const g = WORLD.gate;
  const gateOpen = game.keysHeld >= WORLD.keysNeeded;
  ctx.fillStyle = gateOpen ? '#7fd07a' : '#c9a24a';
  roundRect(ctx, g.x, g.y, g.w, g.h, 5);
  ctx.fill();
  ctx.fillStyle = '#1a1206';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(gateOpen ? 'OPEN' : 'LOCKED', g.x + g.w / 2, g.y + 17);

  // hiding spots
  for (const hd of HIDES) {
    if (hd.kind === 'hay') drawHaystack(ctx, hd.x, hd.y, hd.r, t);
    else drawBush(ctx, hd.x, hd.y, hd.r, t);
  }

  // keys and corn
  for (const k of game.keys) if (!k.taken) drawKey(ctx, k.x, k.y, t);
  for (const cn of game.corn) if (!cn.taken) drawCorn(ctx, cn.x, cn.y, t);

  // the sweeping carving knife on the porch
  const knife = knifeNow(game);
  ctx.save();
  ctx.translate(knife.x, knife.y);
  ctx.rotate(Math.sin(t * 0.9) * 0.25);
  ctx.fillStyle = '#dfe6ee';
  ctx.beginPath();
  ctx.moveTo(-16, -4);
  ctx.lineTo(14, -4);
  ctx.lineTo(18, 0);
  ctx.lineTo(14, 4);
  ctx.lineTo(-16, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5a3a1a';
  ctx.fillRect(-24, -3, 9, 6);
  ctx.restore();
  ctx.fillStyle = '#ff8a7a';
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CARVING KNIFE', knife.x, knife.y + 26);

  // fireflies
  for (const f of game.fireflies) {
    const glow = 0.35 + 0.65 * Math.abs(Math.sin(t * f.speed + f.phase));
    const fx = f.x + Math.sin(t * 0.4 + f.phase) * 8;
    const fy = f.y + Math.cos(t * 0.3 + f.phase) * 6;
    ctx.save();
    ctx.globalAlpha = glow;
    ctx.fillStyle = '#ffe98a';
    ctx.beginPath();
    ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = glow * 0.25;
    ctx.beginPath();
    ctx.arc(fx, fy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // vision cones (under the characters, above the ground)
  const f = game.farmer;
  const d = game.dog;
  drawCone(ctx, f.x, f.y, f.facing, TUNE.farmerConeRange, TUNE.farmerConeHalfAngle,
    f.mode === 'chase' ? 'rgba(255, 90, 60, 0.30)' : 'rgba(255, 214, 110, 0.22)');
  drawCone(ctx, d.x, d.y, d.facing, TUNE.dogConeRange, TUNE.dogConeHalfAngle,
    d.alerted > 0 ? 'rgba(255, 90, 60, 0.28)' : 'rgba(255, 214, 110, 0.16)');

  // characters, dog under farmer under turkey
  drawDog(ctx, d.x, d.y, d.facing, t, d.alerted);
  drawFarmer(ctx, f.x, f.y, f.facing, t, f.mode === 'chase');
  const tk = game.turkey;
  const hidingNow = hideAtPoint(tk.x, tk.y);
  if (hidingNow) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    drawTurkey(ctx, tk.x, tk.y, tk.facing, t, {
      moving: tk.moving, invulnerable: game.invulnerable > 0,
    });
    ctx.restore();
    ctx.fillStyle = '#cfe3ff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HIDDEN', tk.x, tk.y - 28);
  } else {
    drawTurkey(ctx, tk.x, tk.y, tk.facing, t, {
      moving: tk.moving, invulnerable: game.invulnerable > 0,
    });
  }
  if (tk.noise > 0) {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 220, 130, ${0.7 * tk.noise})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(tk.x, tk.y, TUNE.dashNoiseRadius * (1 - tk.noise * 0.5), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  // oven heat warning ring
  if (inOvenHeatPoint(tk.x, tk.y)) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 120, 40, 0.8)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(tk.x, tk.y, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // particles
  for (const p of game.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life * 2);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // owl on the fence, top left
  ctx.save();
  ctx.translate(game.owl.x, game.owl.y);
  ctx.fillStyle = '#7a6a55';
  ctx.beginPath();
  ctx.ellipse(0, 0, 9, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(-3.5, -3, 2.6, 0, Math.PI * 2);
  ctx.arc(3.5, -3, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(-3.5, -3, 1.2, 0, Math.PI * 2);
  ctx.arc(3.5, -3, 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2a541';
  ctx.beginPath();
  ctx.moveTo(-2, 0);
  ctx.lineTo(2, 0);
  ctx.lineTo(0, 3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // darkness vignette: the yard is dark except near the moon and the cones
  const vig = ctx.createRadialGradient(
    WORLD.width / 2, WORLD.height / 2, 180,
    WORLD.width / 2, WORLD.height / 2, 720,
  );
  vig.addColorStop(0, 'rgba(4, 6, 18, 0)');
  vig.addColorStop(1, 'rgba(4, 6, 18, 0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);

  drawHud(ctx, game);
  drawMessages(ctx, game);
}

function drawTitle(ctx, game, hover) {
  dimOverlay(ctx, 0.45);
  panel(ctx, 180, 90, 600, 420);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText('MIDNIGHT COOP', 480, 160);
  ctx.fillText('BREAKOUT', 480, 208);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('A stealth turkey escape — sneak out before dawn,', 480, 248);
  ctx.fillText('or end up as Thanksgiving dinner.', 480, 272);
  ctx.fillStyle = '#cfe3ff';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('WASD / arrows — move      SHIFT — sneak (slow, quiet, hard to spot)', 480, 312);
  ctx.fillText('SPACE — dash (fast + loud)      M — mute', 480, 336);
  ctx.fillText('Hide in haystacks and bushes. Grab 3 keys, dodge the', 480, 366);
  ctx.fillText('flashlight, the guard dog, the oven heat and the knife.', 480, 390);
  ctx.fillText('Escape through the gate before dawn breaks.', 480, 414);
  button(ctx, 380, 436, 200, 46, 'START SNEAKING', hover);
  ctx.fillStyle = '#9db8d9';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Click or press Enter — headphones on for the heartbeat', 480, 500);
}

function drawEnd(ctx, game, title, lines, rating, hover) {
  dimOverlay(ctx, 0.55);
  panel(ctx, 200, 100, 560, 400);
  ctx.textAlign = 'center';
  ctx.fillStyle = title === 'ESCAPED!' ? '#7fd07a' : '#ff8a7a';
  ctx.font = 'bold 46px system-ui, sans-serif';
  ctx.fillText(title, 480, 170);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '17px system-ui, sans-serif';
  let y = 214;
  for (const line of lines) {
    ctx.fillText(line, 480, y);
    y += 26;
  }
  if (rating) {
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText(rating, 480, y + 8);
  }
  button(ctx, 380, 436, 200, 46, 'PLAY AGAIN  (R)', hover);
}

export function renderScreen(ctx, game, hoverButton) {
  render(ctx, game);
  if (game.status === 'title') {
    drawTitle(ctx, game, hoverButton);
  } else if (game.status === 'escaped') {
    const used = WORLD.dawnSeconds - game.timeLeft;
    const mins = Math.floor(used / 60);
    const secs = Math.floor(used % 60);
    drawEnd(ctx, game, 'ESCAPED!', [
      `You slipped out of the coop and into the night.`,
      `Time: ${mins}:${String(secs).padStart(2, '0')}   •   Score: ${game.score}`,
      `Keys: ${game.keysHeld}/3   •   Corn eaten: ${game.stats.cornEaten}`,
      `Times spotted: ${game.timesSpotted}   •   Dashes: ${game.dashes}`,
    ], stealthRating(game), hoverButton);
  } else if (game.status === 'caught' || game.status === 'dawn') {
    const used = WORLD.dawnSeconds - game.timeLeft;
    const mins = Math.floor(used / 60);
    const secs = Math.floor(used % 60);
    drawEnd(ctx, game, game.status === 'dawn' ? 'DAWN BROKE' : 'CAUGHT!', [
      game.caughtReason,
      `Survived: ${mins}:${String(secs).padStart(2, '0')}   •   Score: ${game.score}`,
      `Keys: ${game.keysHeld}/3   •   Corn eaten: ${game.stats.cornEaten}`,
      `Best run toward the gate: ${Math.round(game.stats.bestDistance * 100)}%`,
    ], null, hoverButton);
  }
}

// Button hit-test shared with main.js.
export function startButtonRect() {
  return { x: 380, y: 436, w: 200, h: 46 };
}
