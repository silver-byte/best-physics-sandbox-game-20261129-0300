// Deterministic screenshot scenes behind ?shot=build|collapse|play|tools. Each one resets a
// fresh world, builds a preset, plays it forward a fixed number of steps (seeded, so the same
// seed always gives the same frame), and returns how long to run and when to fire an explosion.
export function stageShot(name, world) {
  world.reset();
  if (name === 'build') {
    // Tower mid-construction: the base levels are in, a couple of parts are still in the air.
    world.buildPreset('tower');
    spawnFallingParts(world, 2);
    return { seconds: 1.1, explodeAt: -1 };
  }
  if (name === 'collapse') {
    world.buildPreset('tower');
    return { seconds: 2.4, explodeAt: 0.5 };
  }
  if (name === 'play') {
    world.buildPreset('bridge');
    return { seconds: 6.0, explodeAt: -1 };
  }
  if (name === 'tools') {
    world.buildPreset('pyramid');
    // A wheel set rolling to show the toolset and motion together.
    world.addPart('wheel', -8, 3, 0.3, { colour: 0x3c3f45 });
    return { seconds: 3.0, explodeAt: -1 };
  }
  world.buildPreset('pyramid');
  return { seconds: 3.0, explodeAt: -1 };
}

// Drop a few parts from just above the tower so the build frame shows parts in motion.
function spawnFallingParts(world, count) {
  for (let i = 0; i < count; i += 1) {
    const x = (i - (count - 1) / 2) * 3 + (Math.random() - 0.5);
    const p = world.addPart('box', x, 15 + i * 1.5, 0);
    p.body.vy = -1;
  }
}
