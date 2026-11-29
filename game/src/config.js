// Every tuning number, colour and rule in one place. The physics runs in a 2D vertical plane
// (x = across the ground, y = up, y=0 at the ground top) and the renderer gives that plane 3D
// thickness and an orbiting camera. Changing a number here changes the whole game.

// ---- Playfield / world scale (roughly metres) ----
export const FIELD = {
  half: 30,      // ground strip runs from -HALF to +HALF along x; top surface at y=0
  depth: 4,      // half-thickness in z of the play volume
  ceiling: 26,   // highest sensible build point
};

// ---- The fixed physics step, in seconds: 60 updates a second. ----
export const STEP = 1 / 60;
export const SUBSTEPS = 3;      // sub-steps per step; more gives sturdier stacks
export const MAX_FRAME = 0.25;  // longest frame the loop catches up on

// ---- Gravity ----
export const BASE_GRAVITY = 30; // units / s^2
export const GRAVITY_PRESETS = {
  'zero-g': 0,
  'moon': 0.16,
  '0.2x': 0.2,
  '0.5x': 0.5,
  '1x': 1.0,
  '1.5x': 1.5,
  '2x': 2.0,
};

// ---- Spawn tools: hotkey, label and a body descriptor. ----
export const TOOLS = [
  { key: 'box',      label: 'Box',      hotkey: '1', body: { type: 'box',   halfW: 1.2, halfH: 1.2, thickness: 1.7, density: 1, restitution: 0.12, friction: 0.5 } },
  { key: 'ball',     label: 'Ball',     hotkey: '2', body: { type: 'circle', radius: 1.0, thickness: 1.7, density: 1, restitution: 0.5,  friction: 0.35 } },
  { key: 'cylinder', label: 'Cylinder', hotkey: '3', body: { type: 'circle', radius: 1.1, thickness: 1.9, density: 1, restitution: 0.18, friction: 0.6 } },
  { key: 'plank',    label: 'Plank',    hotkey: '4', body: { type: 'box',   halfW: 3.0, halfH: 0.3, thickness: 1.7, density: 0.7, restitution: 0.06, friction: 0.6 } },
  { key: 'wheel',    label: 'Wheel',    hotkey: '5', body: { type: 'circle', radius: 0.8, thickness: 1.0, density: 1.1, restitution: 0.3,  friction: 0.9 } },
];

// ---- Body colours (the "material" of each part) ----
export const PART_COLOURS = {
  box: 0xe08a3c,
  ball: 0x4aa8e0,
  cylinder: 0x7bc950,
  plank: 0xb07842,
  wheel: 0x3c3f45,
};
export const PART_DARK = {
  box: 0x9c5f24,
  ball: 0x2e7cb5,
  cylinder: 0x4f8a2f,
  plank: 0x8a572e,
  wheel: 0x26282c,
};

// ---- Physics tuning for the solver ----
export const PHYS = {
  slop: 0.02,
  positionCorrection: 0.2,
  restitutionVelocity: 0.4,
  linearDamping: 0.02,
  angularDamping: 0.05,
  sleepVelocity: 0.2,
  sleepAngular: 0.1,
  sleepTime: 0.5,
  maxParts: 220,
  explodeForce: 40,
  explodeRadius: 7,
  explodeAway: 0.55,
};

// ---- Challenge goals ----
export const CHALLENGES = {
  bridge: {
    title: 'Bridge the Gap',
    gapFrom: 3,
    gapTo: 22,
    holdTime: 5,
    weightMass: 1.6,
  },
  topple: {
    title: 'Topple the Tower',
    pedestalX: -22,
    pedestalTop: 5.0,
    blockX: -22,
    blockTop: 7.6,
  },
};

// ---- UI palette ----
export const PALETTE = {
  skyTop: '#2e4a78',
  skyBottom: '#cfe6ef',
  ground: '#5b6a52',
  grid: '#87a06b',
  fog: '#9db9c4',
  panel: 'rgba(16,24,36,0.86)',
  panelBorder: '#3a4d63',
  text: '#eef3f7',
  muted: '#93a7b8',
  accent: '#ffc857',
  good: '#7be08a',
  bad: '#ff7b6b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
