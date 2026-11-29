// Boot and the one loop: reads input, advances the fixed-step simulation, syncs the renderer,
// and updates the UI. Also stages the deterministic screenshot scenes behind ?shot=....
import { MAX_FRAME, STEP, SUBSTEPS } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { createRenderer } from './render3d.js';
import { createInput } from './input.js';
import { createUI } from './ui.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const ui = createUI(actions());

let selectedPart = null;
let explodeArmed = false;
let muted = false;

const raycaster = new THREE.Raycaster();

function pickAt(sx, sy) {
  const ndc = screenToNdc(sx, sy);
  raycaster.setFromCamera(ndc, renderer.camera);
  let best = null;
  let bestDist = Infinity;
  for (const [id, mesh] of renderer.meshes) {
    const hits = raycaster.intersectObject(mesh, true);
    if (hits.length > 0 && hits[0].distance < bestDist) {
      bestDist = hits[0].distance;
      best = id;
    }
  }
  if (best == null) return null;
  return world.state.parts.find((p) => p.id === best) ?? null;
}

function screenToNdc(sx, sy) {
  const w = canvas.clientWidth || 1;
  const h = canvas.clientHeight || 1;
  return new THREE.Vector2((sx / w) * 2 - 1, -(sy / h) * 2 + 1);
}

function screenToPlane(sx, sy) {
  const ndc = screenToNdc(sx, sy);
  raycaster.setFromCamera(ndc, renderer.camera);
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const pt = new THREE.Vector3();
  if (raycaster.ray.intersectPlane(plane, pt)) return { x: pt.x, y: pt.y };
  return null;
}

// The action callbacks the input layer and the UI call. They mutate the world and the camera.
function actions() {
  return {
    selectTool(key) {
      explodeArmed = false;
      world.setTool(key);
      ui.setToolActive(key);
    },
    selectPart(part) {
      selectedPart = part;
    },
    spawnPart(x, y) {
      if (explodeArmed) { world.explode(x, y); explodeArmed = false; return; }
      const p = world.addPart(world.state.tool, x, y, 0);
      renderer.addPartMesh(p);
      selectedPart = p;
    },
    dragPart(part, x, y, thrown) {
      if (!part || part.meta.static) return;
      const b = part.body;
      const dx = x - b.x;
      const dy = y - b.y;
      b.x = x;
      b.y = y;
      if (thrown) {
        b.vx = dx * 60;
        b.vy = dy * 60;
        b.sleep = false;
      }
    },
    orbit(dx, dy) {
      renderer.cam.az -= dx * 0.008;
      renderer.cam.el = Math.min(1.2, Math.max(0.15, renderer.cam.el + dy * 0.004));
    },
    zoom(dir) {
      renderer.cam.dist = Math.min(90, Math.max(22, renderer.cam.dist + dir * 3));
    },
    rotateSelected() {
      if (!selectedPart) return;
      const b = selectedPart.body;
      b.angle += 0.15;
      b.av = 0;
      b.sleep = false;
      renderer.meshes.get(selectedPart.id)?.position;
    },
    deleteSelected() {
      if (!selectedPart) return;
      renderer.removePartMesh(selectedPart);
      world.removePart(selectedPart.body);
      selectedPart = null;
    },
    activateExplode() {
      explodeArmed = true;
    },
    buildPreset(name) {
      world.reset();
      for (const [, mesh] of renderer.meshes) renderer.scene.remove(mesh);
      renderer.meshes.clear();
      world.buildPreset(name);
      for (const p of world.state.parts) renderer.addPartMesh(p);
      selectedPart = null;
    },
    reset() {
      world.reset();
      for (const [, mesh] of renderer.meshes) renderer.scene.remove(mesh);
      renderer.meshes.clear();
      for (const p of world.state.parts) renderer.addPartMesh(p);
      selectedPart = null;
    },
    settle() {
      // Run the sim forward without input until everything rests or a cap is reached.
      for (let i = 0; i < 1200; i += 1) {
        for (let s = 0; s < SUBSTEPS; s += 1) world.step(STEP / SUBSTEPS);
        if (world.state.parts.every((p) => !p.meta.scenery && p.body.sleep)) break;
      }
    },
    setGravityMult(mult) {
      world.setGravityMult(mult);
    },
    toggleMute() {
      muted = !muted;
    },
    start() {
      ui.hideTitle();
    },
  };
}

// ---- The fixed-step loop ----

let accumulator = 0;
let last = performance.now();
let runSeconds = null;
let explodeAt = -1;
let explodeX = 0;
let explodeY = 12;
let started = shot !== null;

function frame(now) {
  requestAnimationFrame(frame);
  tick(now);
}

// 60fps frame budget (~16.67ms per frame): the fixed-step loop body.
function tick(now) {
  accumulator += Math.min((now - last) / 1000, MAX_FRAME);
  last = now;

  if (shot) {
    if (runSeconds !== null) {
      if (runSeconds <= 0) {
        // Finished the staged run: keep painting the settled frame so a capture at any
        // point is a real render, never a blank canvas.
        renderer.render(world, STEP);
        window.__shotReady = true;
        accumulator = 0;
        return;
      }
      const steps = Math.floor(accumulator / STEP);
      for (let i = 0; i < steps; i += 1) {
        runSeconds -= STEP;
        if (explodeAt >= 0 && runSeconds <= explodeAt) {
          world.explode(explodeX, explodeY);
          explodeAt = -1;
        }
        for (let s = 0; s < SUBSTEPS; s += 1) world.step(STEP / SUBSTEPS);
      }
      accumulator -= steps * STEP;
    }
    ui.update(world.state);
    renderer.render(world, STEP);
    return;
  }

  if (!started) {
    renderer.render(world, STEP);
    accumulator = 0;
    return;
  }

  const steps = Math.floor(accumulator / STEP);
  for (let i = 0; i < steps; i += 1) {
    for (let s = 0; s < SUBSTEPS; s += 1) world.step(STEP / SUBSTEPS);
    renderer.render(world, STEP);
  }
  accumulator -= steps * STEP;
  ui.update(world.state);
  renderer.render(world, STEP);
}

function runShot() {
  const plan = stageShot(shot, world);
  runSeconds = plan.seconds;
  explodeAt = plan.explodeAt;
  explodeX = plan.explodeX ?? 0;
  explodeY = plan.explodeY ?? 12;
  if (plan.camera) Object.assign(renderer.cam, plan.camera);
  for (const p of world.state.parts) renderer.addPartMesh(p);
  ui.hideTitle();
}

function boot() {
  const input = createInput(canvas, {
    screenToPlane,
    pickAt: (sx, sy) => pickAt(sx, sy),
    spawnPart: (x, y) => actions().spawnPart(x, y),
    toolHooksOnEmpty: () => true,
    dragPart: (p, x, y, t) => actions().dragPart(p, x, y, t),
    selectPart: (p) => actions().selectPart(p),
    orbit: (dx, dy) => actions().orbit(dx, dy),
    zoom: (d) => actions().zoom(d),
    rotateSelected: () => actions().rotateSelected(),
    deleteSelected: () => actions().deleteSelected(),
    activateExplode: () => actions().activateExplode(),
    selectTool: (k) => actions().selectTool(k),
    toggleMute: () => actions().toggleMute(),
  });
  renderer.resize(canvas.clientWidth, canvas.clientHeight);
  window.addEventListener('resize', () => renderer.resize(canvas.clientWidth, canvas.clientHeight));
  if (shot) runShot();
  else actions().selectTool(world.state.tool);
  requestAnimationFrame(frame);
}

boot();
