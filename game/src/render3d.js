// The three.js scene: camera, lights, sky, ground grid, scenery and the meshes that render each
// physics part with real volume, ground shadow and a distinct material colour. Exposes a camera
// that the input layer orbits and zooms, and a sync() that moves every mesh to its body.
import { FIELD, PART_COLOURS, PART_DARK, PALETTE } from './config.js';

export const COLOUR = PART_COLOURS;
export const DARK = PART_DARK;

// Build the sky-gradient texture for the scene background.
function skyTexture() {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 512;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(1, PALETTE.skyBottom);
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

// The shared materials for each part kind, created once.
function makeMaterials() {
  const mats = {};
  for (const key of Object.keys(COLOUR)) {
    mats[key] = new THREE.MeshStandardMaterial({
      color: COLOUR[key],
      roughness: 0.85,
      metalness: 0.05,
    });
    mats[key + 'Dark'] = new THREE.MeshStandardMaterial({
      color: DARK[key],
      roughness: 0.9,
      metalness: 0.05,
    });
  }
  return mats;
}

export function createRenderer(canvas) {
  const scene = new THREE.Scene();
  scene.background = skyTexture();
  scene.fog = new THREE.Fog(PALETTE.fog, 80, 220);

  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 400);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // Lights: a warm sun from one side and a soft fill from the other.
  const hemi = new THREE.HemisphereLight(0xf4e8d8, 0x3c4438, 0.95);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe0b8, 1.25);
  sun.position.set(-30, 55, 25);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 200;
  sun.shadow.camera.left = -40;
  sun.shadow.camera.right = 40;
  sun.shadow.camera.top = 40;
  sun.shadow.camera.bottom = -40;
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0x9cc4ff, 0.35);
  fill.position.set(25, 20, -30);
  scene.add(fill);

  // Ground: a wide dark plane with a grid on top so the play area reads clearly.
  const groundGeo = new THREE.PlaneGeometry(FIELD.half * 3, 60);
  const groundMat = new THREE.MeshStandardMaterial({ color: PALETTE.ground, roughness: 1 });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0;
  ground.receiveShadow = true;
  scene.add(ground);

  const grid = new THREE.GridHelper(FIELD.half * 2 + 4, 26, PALETTE.grid, 0x3d4a38);
  grid.position.y = 0.01;
  scene.add(grid);

  // Camera orbit state.
  const cam = { az: 0.5, el: 0.62, dist: 46, targetY: 6 };
  const meshes = new Map();
  const dust = [];

  // Build the three.js mesh for a part, shaped and tinted for its kind.
  function addPartMesh(part) {
    const key = part.key;
    const mat = new THREE.MeshStandardMaterial({
      color: part.meta.colour ?? COLOUR[key],
      roughness: 0.8,
      metalness: 0.08,
    });
    let mesh;
    if (key === 'ball') {
      mesh = new THREE.Mesh(new THREE.SphereGeometry(part.radius, 24, 18), mat);
    } else if (key === 'cylinder') {
      mesh = new THREE.Mesh(new THREE.CylinderGeometry(part.radius, part.radius, part.thickness * 2, 24), mat);
      mesh.rotation.z = Math.PI / 2;
    } else if (key === 'wheel') {
      const g = new THREE.TorusGeometry(part.radius * 0.62, part.radius * 0.34, 12, 20);
      mesh = new THREE.Mesh(g, mat);
      mesh.rotation.y = Math.PI / 2;
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(part.radius * 0.32, part.radius * 0.32, part.thickness, 16), new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.7 }));
      mesh.add(hub);
    } else {
      const w = (part.halfW ?? 1.2) * 2;
      const h = (part.halfH ?? 1.2) * 2;
      mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, part.thickness * 2), mat);
    }
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.position.z = 0;
    scene.add(mesh);
    meshes.set(part.id, mesh);
    return mesh;
  }

  function removePartMesh(part) {
    const mesh = meshes.get(part.id);
    if (mesh) {
      scene.remove(mesh);
      meshes.delete(part.id);
    }
  }

  // Dust puffs: a short-lived point at the part's position that floats up and fades.
  function spawnDust(part) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xdfc9a8, transparent: true });
    const geo = new THREE.SphereGeometry(0.25, 6, 6);
    for (let i = 0; i < part.dust.length; i += 1) {
      const d = new THREE.Mesh(geo, mat);
      d.position.set(part.body.x, part.body.y, (Math.random() - 0.5) * part.thickness);
      d.userData.life = part.dust[i] / 8;
      scene.add(d);
      dust.push(d);
    }
  }

  // Move every mesh to its body and update the dust + camera.
  function sync(world, dt) {
    for (const p of world.state.parts) {
      const mesh = meshes.get(p.id);
      if (!mesh) continue;
      mesh.position.x = p.body.x;
      mesh.position.y = p.body.y;
      if (p.key !== 'ball' && p.key !== 'cylinder') mesh.rotation.z = p.body.angle;
      if (p.dust.length) spawnDust(p);
    }
    for (let i = dust.length - 1; i >= 0; i -= 1) {
      const d = dust[i];
      d.userData.life -= dt;
      d.position.y += dt * 1.5;
      d.material.opacity = Math.max(0, d.userData.life);
      if (d.userData.life <= 0) {
        scene.remove(d);
        dust.splice(i, 1);
      }
    }
  }

  // Place the camera on its orbit and apply the explosion shake.
  function updateCamera(world) {
    const c = cam;
    const cp = new THREE.Vector3(
      Math.sin(c.az) * Math.cos(c.el) * c.dist,
      Math.sin(c.el) * c.dist + c.targetY,
      Math.cos(c.az) * Math.cos(c.el) * c.dist,
    );
    camera.position.copy(cp);
    camera.lookAt(0, c.targetY, 0);
    const s = world.state.shake;
    if (s > 0) {
      camera.position.x += (Math.random() - 0.5) * s * 0.9;
      camera.position.y += (Math.random() - 0.5) * s * 0.9;
    }
  }

  function render(world, dt) {
    sync(world, dt);
    updateCamera(world);
    renderer.render(scene, camera);
  }

  function resize(w, h) {
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }


  return { scene, camera, renderer, cam, meshes, dust, addPartMesh, removePartMesh, sync, render, resize };
}
