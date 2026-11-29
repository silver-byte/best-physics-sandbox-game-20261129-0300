// Mouse and keyboard tools. The input layer turns pointer events and keys into high-level
// actions (spawn, drag, orbit, zoom, rotate, delete, explode, presets) by asking main's helpers
// to map a screen point to the play plane and to pick the part under the cursor.
export function createInput(canvas, helpers) {
  const mouse = { sx: 0, sy: 0, down: false, button: 0, overPart: null, grabbed: null };
  const keys = new Set();

  function pointer(e) {
    const r = canvas.getBoundingClientRect();
    mouse.sx = e.clientX - r.left;
    mouse.sy = e.clientY - r.top;
  }

  canvas.addEventListener('mousemove', (e) => {
    pointer(e);
    if (mouse.grabbed) {
      const pt = helpers.screenToPlane(mouse.sx, mouse.sy);
      if (pt) helpers.dragPart(mouse.grabbed, pt.x, pt.y);
    } else if (mouse.down && mouse.button === 0) {
      const hit = helpers.pickAt(mouse.sx, mouse.sy);
      mouse.overPart = hit;
    }
  });

  canvas.addEventListener('mousedown', (e) => {
    pointer(e);
    mouse.down = true;
    mouse.button = e.button;
    if (e.button === 2) {
      mouse.orbiting = true;
      mouse.last = { x: mouse.sx, y: mouse.sy };
      return;
    }
    if (e.button === 0) {
      const hit = helpers.pickAt(mouse.sx, mouse.sy);
      if (hit) {
        mouse.grabbed = hit;
        mouse.overPart = hit;
        helpers.selectPart(hit);
      } else {
        // Empty space with the spawn tool drops a new part.
        if (helpers.toolHooksOnEmpty()) {
          const pt = helpers.screenToPlane(mouse.sx, mouse.sy);
          if (pt) helpers.spawnPart(pt.x, pt.y);
        }
        mouse.orbitCandidate = true;
        mouse.last = { x: mouse.sx, y: mouse.sy };
      }
    }
  });

  canvas.addEventListener('mousemove', (e) => {
    pointer(e);
    if (mouse.orbiting || mouse.orbitCandidate) {
      const dx = mouse.sx - (mouse.last?.x ?? mouse.sx);
      const dy = mouse.sy - (mouse.last?.y ?? mouse.sy);
      mouse.last = { x: mouse.sx, y: mouse.sy };
      if (mouse.orbiting || Math.abs(dx) + Math.abs(dy) > 3) {
        if (!mouse.grabbed) helpers.orbit(dx, dy);
      }
    }
  });

  window.addEventListener('mouseup', (e) => {
    if (mouse.grabbed) {
      const pt = helpers.screenToPlane(mouse.sx, mouse.sy);
      if (pt) helpers.dragPart(mouse.grabbed, pt.x, pt.y, true);
      mouse.grabbed = null;
    }
    mouse.down = false;
    mouse.orbiting = false;
    mouse.orbitCandidate = false;
  });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    helpers.zoom(e.deltaY > 0 ? 1 : -1);
  }, { passive: false });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    keys.add(k);
    if (k >= '1' && k <= '5') helpers.selectTool(k);
    else if (k === 'r') helpers.rotateSelected();
    else if (k === 'x') helpers.activateExplode();
    else if (k === 'm') helpers.toggleMute();
    else if (k === 'delete' || k === 'backspace') helpers.deleteSelected();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

  return { mouse, keys };
}
