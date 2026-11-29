// Scene state, presets and challenge logic, with no drawing. The world owns the parts list
// (each part pairs a physics body with its spawn metadata), the spawn tool and gravity, the
// two scored challenges)Skip, and the live score. It advances the physics engine each step
// and reports events so the UI and renderer can react.
import { BASE_GRAVITY, CHALLENGES, FIELD, PHYS, TOOLS } from './config.js';
import { createPhysics } from './physics.js';

let nextId = 1;

function bodyDesc(key) {
  for (const t of TOOLS) if (t.key === key) return t.body;
  return TOOLS[0].body;
}

export function createWorld(random) {
  const physics = createPhysics();
  const parts = [];
  const state = {
    parts,
    tool: 'box',
    gravityMult: 1,
    gravity: BASE_GRAVITY,
    score: 0,
    partsPlaced: 0,
    standing: 0,
    challenge: { bridge: { state: 'idle', hold: 0 }, topple: { state: 'idle' } },
    events: [],
    shake: 0,
  };

  function reset() {
    physics.clear();
    parts.length = 0;
    state.score = 0;
    state.partsPlaced = 0;
    state.standing = 0;
    state.events.length = 0;
    state.shake = 0;
    state.challenge.bridge = { state: 'idle', hold: 0 };
    state.challenge.topple = { state: 'idle' };
    spawnScenery();
  }

  // A few static scenery props so the scene looks built, not dumped.
  function spawnScenery() {
    addPart('box', -27, 1.3, 0, { static: true, scenery: true, colour: 0x8a7a5a });
    addPart('box', -25.6, 1.3, 0, { static: true, scenery: true, colour: 0x6f5f48 });
    addPart('box', 26, 1.3, 0, { static: true, scenery: true, colour: 0x7a6a52 });
    addPart('box', 27.6, 1.3, 0, { static: true, scenery: true, colour: 0x8f7f5f });
  }

  // Spawn a part at (x, y); meta can add velocity, a tint colour, or mark it static/scenery.
  function addPart(key, x, y, angle, meta) {
    const desc = bodyDesc(key);
    const body = physics.addBody(desc, x, y, angle);
    const part = {
      id: nextId,
      key,
      body,
      angle: angle ?? 0,
      kind: desc.type,
      thickness: desc.thickness,
      radius: desc.radius,
      halfW: desc.halfW,
      halfH: desc.halfH,
      meta: meta ?? {},
      dust: [],
    };
    nextId += 1;
    parts.push(part);
    if (!part.meta.scenery) state.partsPlaced += 1;
    return part;
  }

  function partForBody(body) {
    for (const p of parts) if (p.body === body) return p;
    return null;
  }

  function removePart(body) {
    for (let i = 0; i < parts.length; i += 1) {
      if (parts[i].body === body) {
        const p = parts[i];
        parts.splice(i, 1);
        const bi = physics.allBodies().indexOf(body);
        if (bi >= 0) physics.allBodies().splice(bi, 1);
        if (!p.meta.scenery) state.partsPlaced = Math.max(0, state.partsPlaced - 1);
        return p;
      }
    }
    return null;
  }

  function setTool(key) {
    state.tool = key;
  }

  function setGravityMult(mult) {
    state.gravityMult = mult;
    state.gravity = BASE_GRAVITY * mult;
  }

  function explode(x, y) {
    const affected = physics.applyExplosion(x, y, PHYS.explodeForce, PHYS.explodeRadius);
    state.shake = 1;
    for (const body of affected) {
      const p = partForBody(body);
      if (p) p.dust.push(8 + random() * 12);
    }
    state.events.push({ type: 'explode', x, y, count: affected.length });
    return affected;
  }

  // ---- Presets: one-click builds using stable, stepped shapes. ----
  function buildPreset(name) {
    if (name === 'tower') buildTower();
    else if (name === 'bridge') buildBridge();
    else if (name === 'pyramid') buildPyramid();
    state.challenge.bridge = { state: 'idle', hold: 0 };
    state.challenge.topple = { state: 'idle' };
  }

  function buildTower() {
    const w = 2.4;
    const levels = [[7, 0], [5, 0], [3, 0], [1, 0]];
    for (let r = 0; r < levels.length; r += 1) {
      const n = levels[r][0];
      const y = 1.2 + r * 2.4;
      for (let c = 0; c < n; c += 1) {
        const x = -((n - 1) * w) / 2 + c * w;
        addPart('box', x, y, 0);
      }
    }
    // A red flag block on the top is the topple-challenge target.
    addPart('box', 0, 1.2 + levels.length * 2.4, 0, { colour: 0xff6b6b });
  }

  function buildBridge() {
    const ch = CHALLENGES.bridge;
    // Two piers, one on each side of the gap.
    const mid = (ch.gapFrom + ch.gapTo) / 2;
    const pierX = [mid - 6, mid + 6];
    for (const px of pierX) {
      for (let i = 0; i < 5; i += 1) {
        addPart('box', px, 1.2 + i * 2.4, 0);
      }
    }
    // The deck: planks spanning the gap, resting on the piers.
    const deckY = 1.2 + 5 * 2.4 + 0.3;
    for (let i = 0; i < 6; i += 1) {
      const x = ch.gapFrom - 1 + i * 3.4;
      addPart('plank', x, deckY, 0, { colour: 0xb07842 });
    }
  }

  function buildPyramid() {
    const w = 2.4;
    const rows = [[7, 0], [5, 0], [3, 0], [1, 0]];
    for (let r = 0; r < rows.length; r += 1) {
      const n = rows[r][0];
      const y = 1.2 + r * 2.4;
      for (let c = 0; c < n; c += 1) {
        const x = -((n - 1) * w) / 2 + c * w;
        addPart('box', x, y, 0);
      }
    }
  }

  // Advance the sim one fixed step, then update challenges and score.
  function step(dt) {
    state.events.length = 0;
    physics.step(dt, state.gravity);
    for (const p of parts) {
      if (p.dust.length) {
        for (let i = 0; i < p.dust.length; i += 1) p.dust[i] -= dt * 2;
        p.dust = p.dust.filter((t) => t > 0);
      }
    }
    updateChallenges();
    updateScore();
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 2);
  }

  function updateChallenges() {
    updateBridge(state.challenge.bridge);
    updateTopple(state.challenge.topple);
  }

  function updateBridge(bridge) {
    const goal = CHALLENGES.bridge;
    const spanning = deckSpansGap();
    if (!spanning) {
      bridge.state = 'idle';
      bridge.hold = 0;
      return;
    }
    if (bridge.state === 'idle') bridge.state = 'testing';
    if (state.gravityMult > 0) bridge.hold += 1 / 60;
    if (bridge.hold >= goal.holdTime) bridge.state = 'holds';
  }

  // True when a chain of deck parts covers the whole gap in x (a bridge is laid).
  function deckSpansGap() {
    const goal = CHALLENGES.bridge;
    const intervals = [];
    for (const p of parts) {
      if (p.key !== 'plank' && p.key !== 'box') continue;
      const half = p.halfW ?? 1.2;
      intervals.push({ left: p.body.x - half, right: p.body.x + half });
    }
    if (intervals.length === 0) return false;
    intervals.sort((a, b) => a.left - b.left);
    let coverLeft = intervals[0].left;
    let coverRight = intervals[0].right;
    for (let i = 1; i < intervals.length; i += 1) {
      const it = intervals[i];
      if (it.left <= coverRight + 0.6) coverRight = Math.max(coverRight, it.right);
      else {
        if (coverLeft <= goal.gapFrom && coverRight >= goal.gapTo) return true;
        coverLeft = it.left;
        coverRight = it.right;
      }
    }
    return coverLeft <= goal.gapFrom && coverRight >= goal.gapTo;
  }

  function updateTopple(topple) {
    if (topple.state === 'won') return;
    const goal = CHALLENGES.topple;
    for (const p of parts) {
      if (p.meta.colour !== 0xff6b6b) continue;
      if (p.body.y < goal.pedestalTop) {
        topple.state = 'won';
        return;
      }
    }
  }

  function updateScore() {
    state.standing = 0;
    for (const p of parts) {
      if (p.meta.scenery) continue;
      if (p.body.sleep && p.body.y > 0.5) state.standing += 1;
    }
    let bonus = 0;
    if (state.challenge.bridge.state === 'holds') bonus += 250;
    if (state.challenge.topple.state === 'won') bonus += 150;
    state.score = state.partsPlaced * 10 + state.standing * 5 + bonus;
  }

  return { state, reset, addPart, removePart, partForBody, setTool, setGravityMult, explode, buildPreset, step };
}
