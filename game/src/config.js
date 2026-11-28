// Midnight Coop Breakout — farmyard layout and tuning.
// Everything the world, the farmer, the dog and the renderer need to agree on
// lives here: the size of the yard, where the walls, haystacks, bushes, keys
// and corn sit, how the patrols walk, and how fast the spotted meter moves.
export const WORLD = {
  width: 960,
  height: 600,
  dawnSeconds: 180,
  keysNeeded: 3,
  startLives: 3,
  // The gate sits on the top fence in open yard, clear of the farmhouse:
  // the house spans x 696..924, so a gate above it would be unreachable
  // (the turkey's radius cannot fit between the house top and the fence).
  gate: { x: 380, y: 0, w: 72, h: 26 },
  coop: { x: 36, y: 452, w: 168, h: 112 },
  spawn: { x: 120, y: 500 },
  house: { x: 696, y: 36, w: 228, h: 148 },
  oven: { x: 736, y: 58, w: 96, h: 56, heat: 46 },
  knife: { y: 196, x0: 716, x1: 856, speed: 130, w: 34 },
};

// Solid rectangles the turkey, farmer and dog cannot walk through.
// The outer fence is handled separately so the gate can stay open.
export const WALLS = [
  { x: 240, y: 84, w: 14, h: 136 },   // west fence run
  { x: 240, y: 300, w: 14, h: 120 },  // west fence run, lower half
  { x: 470, y: 60, w: 14, h: 120 },   // middle fence, upper half
  { x: 470, y: 270, w: 14, h: 100 },  // middle fence, lower half
  { x: 250, y: 396, w: 210, h: 14 },  // south fence run
  { x: 560, y: 396, w: 120, h: 14 },  // south fence run, east half
  { x: 696, y: 36, w: 228, h: 148 },  // farmhouse block
  { x: 36, y: 452, w: 168, h: 14 },   // coop roof edge
];

// Round hiding spots. Inside one the turkey cannot be spotted and the
// spotted meter drains fast. Haystacks rustle; bushes are silent cover.
export const HIDES = [
  { x: 308, y: 452, r: 40, kind: 'hay' },
  { x: 560, y: 300, r: 36, kind: 'hay' },
  { x: 716, y: 448, r: 38, kind: 'hay' },
  { x: 172, y: 210, r: 30, kind: 'hay' },
  { x: 420, y: 140, r: 28, kind: 'bush' },
  { x: 620, y: 150, r: 26, kind: 'bush' },
  { x: 330, y: 300, r: 26, kind: 'bush' },
];

export const KEYS = [
  { x: 150, y: 120 },
  { x: 836, y: 316 },
  { x: 492, y: 528 },
];

export const CORN = [
  { x: 210, y: 320 },
  { x: 360, y: 200 },
  { x: 540, y: 470 },
  { x: 660, y: 250 },
  { x: 800, y: 480 },
  { x: 110, y: 340 },
  { x: 420, y: 520 },
  { x: 880, y: 120 },
];

// Waypoints the farmer walks when he is not chasing. He pauses at each
// one and sweeps his flashlight around before moving on.
export const FARMER_PATROL = [
  { x: 300, y: 170 },
  { x: 600, y: 110 },
  { x: 700, y: 290 },
  { x: 420, y: 360 },
  { x: 250, y: 290 },
];

// The dog's loop around the middle of the yard.
export const DOG_PATROL = [
  { x: 350, y: 450 },
  { x: 650, y: 450 },
  { x: 650, y: 240 },
  { x: 350, y: 240 },
];

export const TUNE = {
  walkSpeed: 132,
  sneakSpeed: 62,
  dashSpeed: 265,
  dashTime: 0.22,
  dashCooldown: 1.1,
  dashNoiseRadius: 130,
  farmerWalk: 52,
  farmerChase: 118,
  farmerConeRange: 225,
  farmerConeHalfAngle: 0.46,
  dogWalk: 92,
  dogConeRange: 170,
  dogConeHalfAngle: 0.61,
  meterFillFarmer: 40,
  meterFillDog: 34,
  meterFillOven: 38,
  meterDrainDark: 34,
  meterDrainHide: 70,
  chaseSeconds: 2.6,
  invulnerableSeconds: 2.0,
  cornScore: 50,
  keyScore: 150,
  timeBonusPerSecond: 10,
  catchRadius: 26,
  pickupRadius: 26,
  hideRadiusBoost: 6,
};
