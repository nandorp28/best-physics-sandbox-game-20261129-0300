/**
 * parts.js — TUMBLEWORKS buildable parts.
 *
 * One job: turn a toolbar choice + a placement (x, y, angle) into points and
 * sticks inside the world, and remember which points belong to which part so
 * the eraser can take a whole part back out. Every part is original art
 * drawn from these same points by render.js.
 */

import { makePoint, makeStick, addBall, removePoints } from './physics.js';

export const PART_DEFS = {
  beam:   { name: 'Wood Beam',   cost: 10, key: '1', blurb: 'Light pine beam. Snaps under heavy loads.', color: '#b07a3e' },
  plank:  { name: 'Steel Plank', cost: 18, key: '2', blurb: 'Heavy riveted steel. Holds a bridge together.', color: '#7d8a96' },
  wheel:  { name: 'Wheel',       cost: 22, key: '3', blurb: 'A rolling wheel. Add a motor to drive it.', color: '#3d3d46' },
  motor:  { name: 'Motor Wheel', cost: 34, key: '4', blurb: 'A wheel with its own engine. It drives itself.', color: '#c94f2e' },
  rope:   { name: 'Rope',        cost: 8,  key: '5', blurb: 'Sags, swings, holds. Pulls but never pushes.', color: '#c9a86a' },
  balloon:{ name: 'Balloon',     cost: 16, key: '6', blurb: 'Lifts whatever it is tied to. Pops if stretched.', color: '#d94f6a' },
  weight: { name: 'Lead Weight', cost: 12, key: '7', blurb: 'A heavy anchor block. Pins things down.', color: '#4a4a55' },
  anchor: { name: 'Ground Pin',  cost: 6,  key: '8', blurb: 'Nails one joint to the ground. Foundations start here.', color: '#8a6d3b' },
  bomb:   { name: 'Powder Keg',  cost: 14, key: '9', blurb: 'Place it, then click it to blow it up. Fun first.', color: '#2e2a26' },
};

export const PART_ORDER = ['beam', 'plank', 'wheel', 'motor', 'rope', 'balloon', 'weight', 'anchor', 'bomb'];

let nextPartId = 1;
let nextPointId = 1;

function pid() { return nextPointId++; }

/** Rotate a local offset by angle (radians) and add it to the origin. */
function place(x, y, angle, lx, ly) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [x + lx * c - ly * s, y + lx * s + ly * c];
}

function registerPart(world, kind, points, sticks, extra = {}) {
  const part = { id: nextPartId++, kind, points, sticks, ...extra };
  for (const p of points) world.points.push(p);
  for (const s of sticks) world.sticks.push(s);
  return part;
}

/**
 * Build one part at (x, y) rotated by `angle`. Returns the part record, or
 * null when the spot is off the build area. `world.parts` is maintained by
 * the caller (main.js keeps the list); this module only creates the physics.
 */
export function buildPart(world, kind, x, y, angle = 0) {
  const P = makePoint;
  switch (kind) {
    case 'beam': {
      const a = P(...place(x, y, angle, -42, 0), { id: pid(), radius: 4 });
      const b = P(...place(x, y, angle, 42, 0), { id: pid(), radius: 4 });
      const c = P(...place(x, y, angle, -42, 8), { id: pid(), radius: 4 });
      const d = P(...place(x, y, angle, 42, 8), { id: pid(), radius: 4 });
      const sticks = [
        makeStick(a, b, { breakAt: 1.6 }),
        makeStick(c, d, { breakAt: 1.6 }),
        makeStick(a, c, { breakAt: 1.6 }),
        makeStick(b, d, { breakAt: 1.6 }),
        makeStick(a, d, { breakAt: 1.7 }),
        makeStick(b, c, { breakAt: 1.7 }),
      ];
      return registerPart(world, kind, [a, b, c, d], sticks, { w: 84, h: 8 });
    }
    case 'plank': {
      const a = P(...place(x, y, angle, -46, 0), { id: pid(), radius: 4, mass: 2 });
      const b = P(...place(x, y, angle, 46, 0), { id: pid(), radius: 4, mass: 2 });
      const c = P(...place(x, y, angle, -46, 9), { id: pid(), radius: 4, mass: 2 });
      const d = P(...place(x, y, angle, 46, 9), { id: pid(), radius: 4, mass: 2 });
      const sticks = [
        makeStick(a, b, { stiffness: 1, breakAt: 2.4 }),
        makeStick(c, d, { stiffness: 1, breakAt: 2.4 }),
        makeStick(a, c, { breakAt: 2.4 }),
        makeStick(b, d, { breakAt: 2.4 }),
        makeStick(a, d, { breakAt: 2.6 }),
        makeStick(b, c, { breakAt: 2.6 }),
      ];
      return registerPart(world, kind, [a, b, c, d], sticks, { w: 92, h: 9 });
    }
    case 'wheel':
    case 'motor': {
      const hub = P(x, y, { id: pid(), radius: 6, mass: kind === 'motor' ? 2 : 1 });
      hub.hub = true; // a hub never merges — it must keep spinning
      const rim = [];
      const sticks = [];
      const R = 20;
      const N = 8;
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2;
        const r = P(x + Math.cos(a) * R, y + Math.sin(a) * R, {
          id: pid(), radius: 4, wheel: 0,
        });
        rim.push(r);
        sticks.push(makeStick(hub, r, { stiffness: 1, breakAt: 2.2, kind: 'spoke' }));
      }
      for (let i = 0; i < N; i++) {
        sticks.push(makeStick(rim[i], rim[(i + 1) % N], { stiffness: 0.9, breakAt: 2.2, kind: 'beam' }));
      }
      const part = registerPart(world, kind, [hub, ...rim], sticks, { w: R * 2, h: R * 2 });
      part.wheel = { hub, rim, motorOn: kind === 'motor', power: 0.8, direction: 1, id: part.id };
      return part;
    }
    case 'rope': {
      // a sagging chain of 6 short links; ends are free to tie onto things
      const pts = [];
      const sticks = [];
      const N = 6;
      const SEG = 14;
      for (let i = 0; i <= N; i++) {
        const lx = -SEG * N / 2 + i * SEG;
        const ly = Math.sin((i / N) * Math.PI) * 10; // gentle sag
        pts.push(P(...place(x, y, angle, lx, ly), { id: pid(), radius: 3, mass: 0.6 }));
      }
      for (let i = 0; i < N; i++) {
        sticks.push(makeStick(pts[i], pts[i + 1], { stiffness: 0.9, breakAt: 1.5, kind: 'rope' }));
      }
      return registerPart(world, kind, pts, sticks, { w: SEG * N, h: 20 });
    }
    case 'balloon': {
      const tie = P(x, y + 26, { id: pid(), radius: 4 });
      const top = P(x, y - 6, { id: pid(), radius: 4, balloon: true, mass: 0.4 });
      const left = P(x - 13, y + 2, { id: pid(), radius: 4, balloon: true, mass: 0.4 });
      const right = P(x + 13, y + 2, { id: pid(), radius: 4, balloon: true, mass: 0.4 });
      const sticks = [
        makeStick(tie, top, { stiffness: 0.7, breakAt: 1.9, kind: 'rope' }),
        makeStick(top, left, { stiffness: 0.8, breakAt: 2.0 }),
        makeStick(top, right, { stiffness: 0.8, breakAt: 2.0 }),
        makeStick(left, right, { stiffness: 0.8, breakAt: 2.0 }),
      ];
      return registerPart(world, kind, [tie, top, left, right], sticks, { w: 40, h: 62 });
    }
    case 'weight': {
      const a = P(...place(x, y, angle, -13, -13), { id: pid(), radius: 5, mass: 6 });
      const b = P(...place(x, y, angle, 13, -13), { id: pid(), radius: 5, mass: 6 });
      const c = P(...place(x, y, angle, -13, 13), { id: pid(), radius: 5, mass: 6 });
      const d = P(...place(x, y, angle, 13, 13), { id: pid(), radius: 5, mass: 6 });
      const sticks = [
        makeStick(a, b, { breakAt: 3 }), makeStick(c, d, { breakAt: 3 }),
        makeStick(a, c, { breakAt: 3 }), makeStick(b, d, { breakAt: 3 }),
        makeStick(a, d, { breakAt: 3 }), makeStick(b, c, { breakAt: 3 }),
      ];
      return registerPart(world, kind, [a, b, c, d], sticks, { w: 26, h: 26 });
    }
    case 'anchor': {
      const p = P(x, y, { id: pid(), radius: 5, fixed: true });
      return registerPart(world, kind, [p], [], { w: 10, h: 10 });
    }
    case 'bomb': {
      const ball = addBall(world, x, y, 13, 3);
      ball.keg = true;
      const part = { id: nextPartId++, kind, points: [], sticks: [], ball, w: 26, h: 26, keg: true };
      return part;
    }
    default:
      return null;
  }
}

/** Take a whole part out of the world (eraser, clear). Points shared with
 *  another part (a fused joint) stay — only this part's own points go. */
export function erasePart(world, part, allParts = []) {
  if (part.keg && part.ball) {
    const i = world.balls.indexOf(part.ball);
    if (i >= 0) world.balls.splice(i, 1);
  }
  const shared = new Set();
  for (const other of allParts) {
    if (other === part) continue;
    for (const p of other.points) shared.add(p);
  }
  removePoints(world, part.points.filter((p) => !shared.has(p)));
  if (part.wheel) {
    const wi = world.wheels ? world.wheels.indexOf(part.wheel) : -1;
    if (wi >= 0) world.wheels.splice(wi, 1);
  }
}

/** Find the part whose nearest point lies within `radius` of (x, y). */
export function partAt(parts, x, y, radius = 22) {
  let best = null;
  let bestD = radius;
  for (const part of parts) {
    for (const p of part.points) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { bestD = d; best = part; }
    }
    if (part.keg && part.ball) {
      const d = Math.hypot(part.ball.x - x, part.ball.y - y);
      if (d < bestD + 8) { bestD = d; best = part; }
    }
  }
  return best;
}

/** Count the live sticks on a point (a joint's load). */
function stickCount(world, p) {
  let n = 0;
  for (const s of world.sticks) if (!s.broken && (s.a === p || s.b === p)) n++;
  return n;
}

/**
 * Merge point p into point q: every stick that used p now uses q, their
 * rest lengths are re-measured to the shape as it stands, duplicate sticks
 * and self-sticks are dropped, and p leaves the world. The two parts then
 * share one joint — perfectly rigid, no stretch — which is what makes a
 * bridge hold instead of draping.
 */
function mergePoint(world, p, q) {
  for (const s of world.sticks) {
    if (s.a === p) s.a = q;
    if (s.b === p) s.b = q;
  }
  const seen = new Set();
  world.sticks = world.sticks.filter((s) => {
    if (s.a === s.b) return false;
    const key = s.a.id < s.b.id ? `${s.a.id}:${s.b.id}` : `${s.b.id}:${s.a.id}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  for (const s of world.sticks) {
    if (s.a === q || s.b === q) {
      s.rest = Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y);
    }
  }
  if (p.balloon) q.balloon = true;
  const i = world.points.indexOf(p);
  if (i >= 0) world.points.splice(i, 1);
}

/**
 * Weld a new part onto the world. Every one of its points that lands near
 * another part's point shares that joint (mergePoint), so overlapping
 * beams, planks and pins fuse into one structure and a bridge holds its
 * shape. A wheel's hub is the one exception: it must keep spinning, so a
 * hub gets an unbreakable axle stick instead of a merge.
 */
export function weldNearby(world, part, maxDist = 40) {
  let made = 0;
  for (let i = 0; i < part.points.length; i++) {
    const p = part.points[i];
    if (p.fixed) continue;
    if (p.wheel >= 0) continue; // a wheel's rim never fuses — it must roll
    for (const q of world.points) {
      if (q === p || part.points.includes(q)) continue;
      if (q.wheel >= 0) continue; // never fuse onto a rolling rim either
      if (Math.hypot(q.x - p.x, q.y - p.y) >= maxDist) continue;
      if (stickCount(world, p) > 8 || stickCount(world, q) > 8) continue;
      if (p.hub || q.hub) {
        // axle: an unbreakable stick, never a merge — the wheel must spin
        world.sticks.push(makeStick(p, q, { stiffness: 1, breakAt: Infinity, kind: 'rope' }));
        made++;
        break;
      }
      mergePoint(world, p, q);
      part.points[i] = q;
      if (part.wheel) {
        part.wheel.rim = part.wheel.rim.map((r) => (r === p ? q : r));
      }
      made++;
      break;
    }
  }
  return made;
}
