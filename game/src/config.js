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
  box: 0xf29a45,
  ball: 0x39a9e8,
  cylinder: 0x86d94f,
  plank: 0xc9834a,
  wheel: 0x4a4d57,
};
export const PART_DARK = {
  box: 0xb0691f,
  ball: 0x1f6fa8,
  cylinder: 0x54962e,
  plank: 0x94592c,
  wheel: 0x2a2c32,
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
  explodeForce: 62,
  explodeRadius: 11,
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
  skyTop: '#1a3563',
  skyBottom: '#ffd9a8',
  ground: '#54624b',
  grid: '#7d9a63',
  fog: '#c8d8dc',
  panel: 'rgba(16,24,36,0.86)',
  panelBorder: '#3a4d63',
  text: '#eef3f7',
  muted: '#93a7b8',
  accent: '#ffc857',
  good: '#7be08a',
  bad: '#ff7b6b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
