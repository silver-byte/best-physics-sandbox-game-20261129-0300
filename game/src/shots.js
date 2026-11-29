// Deterministic screenshot scenes behind ?shot=build|collapse|play|tools. Each one resets a
// fresh world, builds a scene, plays it forward a fixed number of steps (seeded, so the same
// seed always gives the same frame), and returns how long to run, when to fire an explosion,
// and the camera framing that best tells that shot's story.
export function stageShot(name, world) {
  world.reset();
  if (name === 'build') {
    // A tall, neat tower under construction: a settled upright stack, with a spare
    // block dropped beside it and the red flag on top showing a completed build.
    buildTallTower(world);
    world.addPart('box', -13, 3, 0, { colour: 0xf29a45 });
    return { seconds: 2.3, explodeAt: -1, camera: { az: 0.3, el: 0.33, dist: 34, targetY: 8 } };
  }
  if (name === 'collapse') {
    // A tall tower just blasted at its base: blocks mid-air, tilted, scattered, with debris.
    buildTallTower(world);
    return { seconds: 0.95, explodeAt: 0.35, explodeX: 0, explodeY: 1.2, camera: { az: 0.2, el: 0.3, dist: 31, targetY: 5 } };
  }
  if (name === 'play') {
    // A bridge holding a heavy test ball over the gap, the span clearly visible.
    world.buildPreset('bridge');
    world.addPart('ball', 12.5, 8, 0, { colour: 0x39a9e8 });
    return { seconds: 4.4, explodeAt: -1, camera: { az: 0.0, el: 0.42, dist: 30, targetY: 4.5 } };
  }
  if (name === 'tools') {
    // An explosion moment: a compact pyramid with a blast ripping through it, parts in flight.
    world.buildPreset('pyramid');
    return { seconds: 0.55, explodeAt: 0.2, explodeX: 0, explodeY: 1.2, camera: { az: 0.45, el: 0.26, dist: 29, targetY: 5 } };
  }
  world.buildPreset('pyramid');
  return { seconds: 2.0, explodeAt: -1, camera: { az: 0.45, el: 0.3, dist: 30, targetY: 5 } };
}

// A taller, five-level tower: a clean stable stack with a red flag block on top.
function buildTallTower(world) {
  const w = 2.4;
  const levels = [9, 7, 5, 3, 1];
  for (let r = 0; r < levels.length; r += 1) {
    const n = levels[r];
    const y = 1.2 + r * 2.4;
    for (let c = 0; c < n; c += 1) {
      const x = -((n - 1) * w) / 2 + c * w;
      world.addPart('box', x, y, 0);
    }
  }
  world.addPart('box', 0, 1.2 + levels.length * 2.4, 0, { colour: 0xff6b6b });
}