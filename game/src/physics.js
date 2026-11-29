// The custom 2D rigid-body engine in the vertical play plane. Bodies are circles or oriented
// boxes; collisions are found with SAT, resolved with impulses (friction, restitution), and
// settled bodies fall asleep. Nothing here draws or knows about three.js.
import { FIELD, PHYS } from './config.js';

// Ground is a static box with its top surface at y=0, spanning the whole field.
const GROUND = { x: 0, y: -2, halfW: FIELD.half + 4, halfH: 2, angle: 0, static: true, invMass: 0, invInertia: 0, vx: 0, vy: 0, av: 0, restitution: 0.2, friction: 0.6 };

// Four corners of an oriented box.
function boxCorners(x, y, halfW, halfH, angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [
    { x: x + c * halfW - s * halfH, y: y + s * halfW + c * halfH },
    { x: x - c * halfW - s * halfH, y: y - s * halfW + c * halfH },
    { x: x - c * halfW + s * halfH, y: y - s * halfW - c * halfH },
    { x: x + c * halfW + s * halfH, y: y + s * halfW - c * halfH },
  ];
}

// The two edge-normal axes of an oriented box.
function boxAxes(angle) {
  return [
    { x: Math.cos(angle), y: Math.sin(angle) },
    { x: -Math.sin(angle), y: Math.cos(angle) },
  ];
}

function projectOnAxis(points, axis) {
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < points.length; i += 1) {
    const d = points[i].x * axis.x + points[i].y * axis.y;
    if (d < min) min = d;
    if (d > max) max = d;
  }
  return { min, max };
}

// Closest point on a polygon's edge to a circle centre.
function closestPointOnPoly(points, center) {
  let best = null;
  let bestDistSq = Infinity;
  for (let i = 0; i < points.length; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const apx = center.x - a.x;
    const apy = center.y - a.y;
    const lenSq = abx * abx + aby * aby;
    let t = lenSq === 0 ? 0 : (apx * abx + apy * aby) / lenSq;
    t = Math.max(0, Math.min(1, t));
    const px = a.x + abx * t;
    const py = a.y + aby * t;
    const dx = center.x - px;
    const dy = center.y - py;
    const dSq = dx * dx + dy * dy;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      best = { x: px, y: py };
    }
  }
  return { point: best, distSq: bestDistSq };
}

// Corners of a body if it is a box, else null.
function bodyPoints(b) {
  if (b.type === 'circle') return null;
  return boxCorners(b.x, b.y, b.halfW, b.halfH, b.angle);
}

// Broad-phase overlap so far-apart bodies never run the narrowphase.
function broad(a, b) {
  const ar = a.type === 'circle' ? a.radius : Math.max(a.halfW, a.halfH);
  const br = b.type === 'circle' ? b.radius : Math.max(b.halfW, b.halfH);
  return Math.abs(a.x - b.x) < ar + br && Math.abs(a.y - b.y) < ar + br;
}

// Is a point inside a convex polygon given by its corner points?
function pointInPoly(p, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
    const xi = poly[i].x, yi = poly[i].y;
    const xj = poly[j].x, yj = poly[j].y;
    const intersect = (yi > p.y) !== (yj > p.y) && p.x < (xj - xi) * (p.y - yi) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

// Push the points where A's edges cross B's edges onto the feature list.
function edgeCrossings(aPts, bPts, out) {
  for (let i = 0; i < aPts.length; i += 1) {
    const a1 = aPts[i], a2 = aPts[(i + 1) % aPts.length];
    for (let j = 0; j < bPts.length; j += 1) {
      const b1 = bPts[j], b2 = bPts[(j + 1) % bPts.length];
      const p = segIntersect(a1, a2, b1, b2);
      if (p) out.push(p);
    }
  }
}

// Intersection point of two segments, or null.
function segIntersect(p1, p2, p3, p4) {
  const d1x = p2.x - p1.x, d1y = p2.y - p1.y;
  const d2x = p4.x - p3.x, d2y = p4.y - p3.y;
  const denom = d1x * d2y - d1y * d2x;
  if (Math.abs(denom) < 1e-9) return null;
  const t = ((p3.x - p1.x) * d2y - (p3.y - p1.y) * d2x) / denom;
  const u = ((p3.x - p1.x) * d1y - (p3.y - p1.y) * d1x) / denom;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return { x: p1.x + t * d1x, y: p1.y + t * d1y };
}

function collidePolyPoly(a, b, aPts, bPts) {
  const axes = boxAxes(a.angle).concat(boxAxes(b.angle));
  let normal = null;
  let minDepth = Infinity;
  for (let i = 0; i < axes.length; i += 1) {
    const axis = axes[i];
    const pa = projectOnAxis(aPts, axis);
    const pb = projectOnAxis(bPts, axis);
    const depth = Math.min(pa.max - pb.min, pb.max - pa.min);
    if (depth < 0) return null;
    if (depth < minDepth) {
      minDepth = depth;
      normal = axis;
    }
  }
  const mid = { x: a.x - b.x, y: a.y - b.y };
  if (mid.x * normal.x + mid.y * normal.y < 0) normal = { x: -normal.x, y: -normal.y };
  // Build a single contact point from the feature points of the overlap: the
  // vertices of A inside B, of B inside A, and the crossing points of their edges.
  // Averaging them keeps a flat face-to-face stack on a stable, centred contact.
  const points = [];
  for (const p of aPts) if (pointInPoly(p, bPts)) points.push(p);
  for (const p of bPts) if (pointInPoly(p, aPts)) points.push(p);
  edgeCrossings(aPts, bPts, points);
  if (points.length === 0) points.push(aPts[0]);
  let sx = 0, sy = 0;
  for (const p of points) { sx += p.x; sy += p.y; }
  const contact = { x: sx / points.length, y: sy / points.length };
  return { a, b, normal, depth: minDepth, contact };
}

function collideCircleCircle(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const r = a.radius + b.radius;
  if (dist >= r || dist === 0) return null;
  const normal = { x: dx / dist, y: dy / dist };
  const depth = r - dist;
  const contact = { x: a.x + normal.x * (a.radius - depth * 0.5), y: a.y + normal.y * (a.radius - depth * 0.5) };
  return { a, b, normal, depth, contact };
}

function collideCirclePoly(circle, poly, polyPts) {
  const near = closestPointOnPoly(polyPts, { x: circle.x, y: circle.y });
  const dist = Math.sqrt(near.distSq);
  if (dist >= circle.radius || dist === 0) return null;
  const normal = { x: (circle.x - near.point.x) / dist, y: (circle.y - near.point.y) / dist };
  const depth = circle.radius - dist;
  return { a: circle, b: poly, normal, depth, contact: near.point };
}

// Detect and return the contact between two bodies (a circle or a box each), or null.
function collide(a, b) {
  const aPts = bodyPoints(a);
  const bPts = bodyPoints(b);
  if (aPts && bPts) return collidePolyPoly(a, b, aPts, bPts);
  if (aPts && !bPts) return collideCirclePoly(b, a, aPts);
  if (!aPts && bPts) return collideCirclePoly(a, b, bPts);
  return collideCircleCircle(a, b);
}

function wake(body) {
  if (body.sleep) {
    body.sleep = false;
    body.sleepTimer = 0;
  }
}

export function createPhysics() {
  const bodies = [];

  function addBody(desc, x, y, angle) {
    const b = {
      type: desc.type,
      x, y, vx: 0, vy: 0,
      angle: angle ?? 0, av: 0,
      density: desc.density,
      restitution: desc.restitution,
      friction: desc.friction,
      thickness: desc.thickness,
      sleep: false, sleepTimer: 0, asleep: false, contacted: 0, prevX: 0, prevY: 0, prevAngle: 0,
    };
    if (desc.type === 'circle') {
      b.radius = desc.radius;
      b.mass = Math.PI * desc.radius * desc.radius * desc.density;
      b.inertia = 0.5 * b.mass * desc.radius * desc.radius;
    } else {
      b.halfW = desc.halfW;
      b.halfH = desc.halfH;
      b.mass = 4 * desc.halfW * desc.halfH * desc.density;
      b.inertia = b.mass * (desc.halfW * desc.halfW + desc.halfH * desc.halfH) / 3;
    }
    b.invMass = 1 / b.mass;
    b.invInertia = 1 / b.inertia;
    bodies.push(b);
    return b;
  }

  function groundPoints() {
    return boxCorners(GROUND.x, GROUND.y, GROUND.halfW, GROUND.halfH, 0);
  }

  // Advance one sub-step of the simulation.
  function step(dt, gravity) {
    for (const b of bodies) {
      if (b.sleep) continue;
      b.contacted = 0;
      b.prevX = b.x; b.prevY = b.y; b.prevAngle = b.angle;
      b.vy -= gravity * dt;
      b.vx *= (1 - PHYS.linearDamping);
      b.vy *= (1 - PHYS.linearDamping);
      b.av *= (1 - PHYS.angularDamping);
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.angle += b.av * dt;
    }

    for (let pass = 0; pass < 11; pass += 1) {
      let active = 0;
      for (let i = 0; i < bodies.length; i += 1) {
        const a = bodies[i];
        if (a.sleep) continue;
        for (let j = i + 1; j < bodies.length; j += 1) {
          const b = bodies[j];
          if (b.sleep || !broad(a, b)) continue;
          const c = collide(a, b);
          if (c) { resolve(a, b, c); active += 1; }
        }
        const gp = groundPoints();
        if (a.type === 'circle') {
          const near = closestPointOnPoly(gp, { x: a.x, y: a.y });
          const dist = Math.sqrt(near.distSq);
          if (dist < a.radius && dist > 0) {
            const c = {
              a, b: GROUND,
              normal: { x: (a.x - near.point.x) / dist, y: (a.y - near.point.y) / dist },
              depth: a.radius - dist,
              contact: near.point,
            };
            resolve(a, GROUND, c);
            active += 1;
          }
        } else {
          const c = collidePolyPoly(a, GROUND, bodyPoints(a), gp);
          if (c) { resolve(a, GROUND, c); active += 1; }
        }
      }
      if (active === 0) break;
    }

    for (const b of bodies) {
      if (b.sleep) continue;
      const dx = Math.abs(b.x - b.prevX);
      const dy = Math.abs(b.y - b.prevY);
      const da = Math.abs(b.angle - b.prevAngle);
      const calm = Math.abs(b.vx) < PHYS.sleepVelocity && Math.abs(b.vy) < PHYS.sleepVelocity && Math.abs(b.av) < PHYS.sleepAngular;
      const still = dx < 0.004 && dy < 0.004 && da < 0.004;
      if (calm && still && b.contacted) {
        b.sleepTimer += dt;
        if (b.sleepTimer > PHYS.sleepTime) { b.sleep = true; b.asleep = true; }
      } else {
        b.sleepTimer = 0;
      }
    }
  }

  // Apply the normal impulse, tangential (friction) impulse, and separate the bodies.
  function resolve(a, b, c) {
    const n = c.normal;

    const r1 = { x: c.contact.x - a.x, y: c.contact.y - a.y };
    const r2 = { x: c.contact.x - b.x, y: c.contact.y - b.y };
    const rv = {
      x: (a.vx - b.vx) - (r1.y * a.av - r2.y * b.av),
      y: (a.vy - b.vy) + (r1.x * a.av - r2.x * b.av),
    };
    const vn = rv.x * n.x + rv.y * n.y;
    c.impact = Math.abs(vn);

    if (vn < 0) {
      const e = Math.min(a.restitution, b.restitution);
      const invMass = a.invMass + b.invMass;
      const rn1 = r1.x * n.y - r1.y * n.x;
      const rn2 = r2.x * n.y - r2.y * n.x;
      const denom = invMass + a.invInertia * rn1 * rn1 + b.invInertia * rn2 * rn2;
      let j = -(1 + e) * vn / denom;

      // Friction along the tangent.
      const t = { x: rv.x - n.x * vn, y: rv.y - n.y * vn };
      const tLen = Math.hypot(t.x, t.y);
      if (tLen > 1e-6) {
        const tn = { x: t.x / tLen, y: t.y / tLen };
        const vt = rv.x * tn.x + rv.y * tn.y;
        const rn1t = r1.x * tn.y - r1.y * tn.x;
        const rn2t = r2.x * tn.y - r2.y * tn.x;
        const tDenom = invMass + a.invInertia * rn1t * rn1t + b.invInertia * rn2t * rn2t;
        const mu = Math.sqrt(a.friction * b.friction);
        let jt = -vt / tDenom;
        const maxF = mu * Math.abs(j);
        if (jt > maxF) jt = maxF;
        if (jt < -maxF) jt = -maxF;
        a.vx += jt * a.invMass * tn.x;
        a.vy += jt * a.invMass * tn.y;
        a.av += jt * a.invInertia * rn1t;
        b.vx -= jt * b.invMass * tn.x;
        b.vy -= jt * b.invMass * tn.y;
        b.av -= jt * b.invInertia * rn2t;
      }

      a.vx += j * a.invMass * n.x;
      a.vy += j * a.invMass * n.y;
      a.av += j * a.invInertia * rn1;
      b.vx -= j * b.invMass * n.x;
      b.vy -= j * b.invMass * n.y;
      b.av -= j * b.invInertia * rn2;
    }

    // Positional correction (Baumgarte) keeps boxes from sinking into each other.
    const percent = PHYS.positionCorrection;
    const slop = PHYS.slop;
    const correction = Math.max(c.depth - slop, 0) / (a.invMass + b.invMass) * percent;
    const cx = n.x * correction;
    const cy = n.y * correction;
    a.x += cx * a.invMass;
    a.y += cy * a.invMass;
    b.x -= cx * b.invMass;
    b.y -= cy * b.invMass;
    // Only break sleep on a real impact; gentle resting contacts leave sleeping
    // bodies asleep so a settled stack stays asleep.
    a.contacted = 1;
    if (b.static) { b.contacted = 1; }
    else { b.contacted += 1; }
    if (c.impact > 0.15) {
      if (b.static) wake(a);
      else { wake(a); wake(b); }
    }
  }

  // A radial impulse at (cx, cy): wakes bodies, flings them away, and reports those moved.
  function applyExplosion(cx, cy, force, radius) {
    const affected = [];
    for (const b of bodies) {
      const dx = b.x - cx;
      const dy = b.y - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > radius) continue;
      const falloff = 1 - dist / radius;
      const mag = force * falloff;
      if (dist > 0.001) {
        b.vx += (dx / dist) * mag;
        b.vy += (dy / dist) * mag;
      }
      b.av += (b.vx * 0.15) * (dist > 0.001 ? 1 : 0) * falloff * 1.6;
      wake(b);
      affected.push(b);
    }
    return affected;
  }

  function allBodies() { return bodies; }

  function clear() {
    bodies.length = 0;
  }

  function sleepCount() {
    let n = 0;
    for (const b of bodies) if (b.sleep) n += 1;
    return n;
  }

  function standingCount() {
    let n = 0;
    for (const b of bodies) if (b.sleep && b.y > 1) n += 1;
    return n;
  }

  return { addBody, step, applyExplosion, allBodies, clear, sleepCount, standingCount };
}
