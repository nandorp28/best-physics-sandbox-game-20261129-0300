/**
 * physics.js — TUMBLEWORKS verlet physics core.
 *
 * One job: move points, keep sticks at their rest length, collide with the
 * world. No rendering, no game rules, no DOM. Everything the sandbox builds
 * is a bag of points joined by sticks; wheels, ropes and balloons are just
 * shapes of points with different stick patterns and per-point forces.
 */

export const GRAVITY = 0.55; // px per step^2, at 60 steps a second
export const AIR_DRAG = 0.999;
export const GROUND_FRICTION = 0.86;
export const BOUNCE = 0.28;

/** A single simulated mass. px/py remember last step for verlet velocity. */
export function makePoint(x, y, opts = {}) {
  return {
    x, y, px: x, py: y,
    mass: opts.mass ?? 1,
    fixed: !!opts.fixed,
    balloon: !!opts.balloon, // pulled upward
    wheel: opts.wheel ?? -1, // wheel id this point belongs to, -1 = none
    radius: opts.radius ?? 5,
    id: opts.id ?? 0,
  };
}

/** A distance constraint between two points. stiffness 1 = rigid. */
export function makeStick(a, b, opts = {}) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return {
    a, b,
    rest: opts.rest ?? Math.hypot(dx, dy),
    stiffness: opts.stiffness ?? 1,
    breakAt: opts.breakAt ?? Infinity, // stretch ratio that snaps it
    broken: false,
    kind: opts.kind ?? 'beam', // beam | rope | spoke | brace
  };
}

/** The world: points, sticks, circles (boulders / balls) and the ground. */
export function createWorld(width, height, groundY) {
  return {
    width, height, groundY,
    points: [],
    sticks: [],
    balls: [], // free circles: {x,y,px,py,r,mass}
    ground: [], // ground segments {x0,x1,y} — y may slope per segment
    wind: 0,
    time: 0,
    breaks: 0, // sticks broken this run
  };
}

export function addGroundSegment(world, x0, x1, y, kind = 'ground') {
  world.ground.push({ x0, x1, y, kind });
  return world.ground[world.ground.length - 1];
}

export function groundHeightAt(world, x) {
  for (const g of world.ground) {
    if (x >= g.x0 && x <= g.x1) return g.y;
  }
  return world.groundY;
}

export function addBall(world, x, y, r, mass = 4) {
  const ball = { x, y, px: x, py: y, r, mass };
  world.balls.push(ball);
  return ball;
}

function applyForces(world) {
  for (const p of world.points) {
    if (p.fixed) continue;
    // verlet velocity, damped by air drag
    const vx = (p.x - p.px) * AIR_DRAG;
    const vy = (p.y - p.py) * AIR_DRAG;
    p.px = p.x;
    p.py = p.y;
    p.x += vx + world.wind;
    p.y += vy + GRAVITY * p.mass;
    if (p.balloon) p.y -= 1.15; // lift beats gravity for light parts
  }
  for (const b of world.balls) {
    const vx = (b.x - b.px) * AIR_DRAG;
    const vy = (b.y - b.py) * AIR_DRAG;
    b.px = b.x;
    b.py = b.y;
    b.x += vx;
    b.y += vy + GRAVITY;
  }
}

/** Drive every wheel: spin its rim points around the hub. */
export function spinWheels(world, wheels) {
  for (const w of wheels) {
    if (!w.motorOn) continue;
    const hub = w.hub;
    const power = w.power * w.direction;
    for (const rim of w.rim) {
      const dx = rim.x - hub.x;
      const dy = rim.y - hub.y;
      const len = Math.hypot(dx, dy) || 1;
      // tangential push, scaled so heavy carts still roll
      rim.x += (-dy / len) * power;
      rim.y += (dx / len) * power;
    }
  }
}

function satisfySticks(world, iterations) {
  for (let it = 0; it < iterations; it++) {
    for (const s of world.sticks) {
      if (s.broken) continue;
      const a = s.a;
      const b = s.b;
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 0.0001;
      // snap check: a stick stretched far past its rest length breaks
      if (dist > s.rest * s.breakAt) {
        s.broken = true;
        world.breaks++;
        continue;
      }
      const diff = ((dist - s.rest) / dist) * 0.5 * s.stiffness;
      dx *= diff;
      dy *= diff;
      const aFree = a.fixed ? 0 : 1 / a.mass;
      const bFree = b.fixed ? 0 : 1 / b.mass;
      const sum = aFree + bFree;
      if (sum === 0) continue;
      const aShare = aFree / sum;
      const bShare = bFree / sum;
      if (!a.fixed) { a.x += dx * 2 * aShare; a.y += dy * 2 * aShare; }
      if (!b.fixed) { b.x -= dx * 2 * bShare; b.y -= dy * 2 * bShare; }
    }
  }
}

function collidePoints(world) {
  for (const p of world.points) {
    if (p.fixed) continue;
    // walls
    if (p.x < p.radius) { p.x = p.radius; }
    if (p.x > world.width - p.radius) { p.x = world.width - p.radius; }
    if (p.y < p.radius) { p.y = p.radius; }
    // ground + shelves: land only when crossing the surface from above,
    // so a point under a shelf never teleports up through it
    for (const seg of world.ground) {
      if (p.x < seg.x0 || p.x > seg.x1) continue;
      const gy = seg.y - p.radius;
      if (p.y > gy && p.py <= gy) {
        p.y = gy;
        const vx = (p.x - p.px) * GROUND_FRICTION;
        p.px = p.x - vx;
        const vy = p.y - p.py;
        if (vy > 2) p.py = p.y + vy * BOUNCE;
        else p.py = p.y;
      }
    }
  }
  for (const b of world.balls) {
    if (b.x < b.r) b.x = b.r;
    if (b.x > world.width - b.r) b.x = world.width - b.r;
    if (b.y < b.r) b.y = b.r;
    for (const seg of world.ground) {
      if (b.x < seg.x0 || b.x > seg.x1) continue;
      const gy = seg.y - b.r;
      if (b.y > gy && b.py <= gy) {
        b.y = gy;
        const vy = b.y - b.py;
        if (vy > 2) b.py = b.y + vy * BOUNCE;
        else b.py = b.y;
        const vx = (b.x - b.px) * GROUND_FRICTION;
        b.px = b.x - vx;
      }
    }
  }
}

/** Push balls out of points and out of each other. */
function collideBalls(world) {
  for (const b of world.balls) {
    for (const p of world.points) {
      if (p.fixed) continue;
      const dx = p.x - b.x;
      const dy = p.y - b.y;
      const dist = Math.hypot(dx, dy) || 0.0001;
      const min = b.r + p.radius;
      if (dist < min) {
        const push = (min - dist) / dist;
        const w = p.mass / (p.mass + b.mass);
        p.x += dx * push * (1 - w);
        p.y += dy * push * (1 - w);
        b.x -= dx * push * w;
        b.y -= dy * push * w;
      }
    }
  }
  for (let i = 0; i < world.balls.length; i++) {
    for (let j = i + 1; j < world.balls.length; j++) {
      const a = world.balls[i];
      const c = world.balls[j];
      const dx = c.x - a.x;
      const dy = c.y - a.y;
      const dist = Math.hypot(dx, dy) || 0.0001;
      const min = a.r + c.r;
      if (dist < min) {
        const push = ((min - dist) / dist) * 0.5;
        a.x -= dx * push; a.y -= dy * push;
        c.x += dx * push; c.y += dy * push;
      }
    }
  }
}

/** One fixed simulation step. Wheels are driven by the caller beforehand. */
export function stepWorld(world, wheels = []) {
  applyForces(world);
  spinWheels(world, wheels);
  satisfySticks(world, 20);
  // balls push points first; the ground snap runs last, so a shove can
  // never leave a ball sunk below a surface it was resting on
  collideBalls(world);
  collidePoints(world);
  world.time++;
}

/** Explosion: fling everything near (x, y) outward, snap nearby sticks. */
export function explode(world, x, y, radius, power) {
  const victims = [];
  for (const p of world.points) {
    if (p.fixed) continue;
    const dx = p.x - x;
    const dy = p.y - y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < radius) {
      const f = (1 - d / radius) * power;
      p.x += (dx / d) * f;
      p.y += (dy / d) * f - f * 0.4;
      victims.push(p);
    }
  }
  for (const b of world.balls) {
    const dx = b.x - x;
    const dy = b.y - y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < radius) {
      const f = (1 - d / radius) * power;
      b.x += (dx / d) * f;
      b.y += (dy / d) * f - f * 0.3;
    }
  }
  // sticks caught in the blast snap
  for (const s of world.sticks) {
    if (s.broken) continue;
    const mx = (s.a.x + s.b.x) / 2;
    const my = (s.a.y + s.b.y) / 2;
    if (Math.hypot(mx - x, my - y) < radius * 0.55) {
      s.broken = true;
      world.breaks++;
    }
  }
  return victims.length;
}

/** Remove every point/stick that belongs to a part (used by the eraser). */
export function removePoints(world, points) {
  const set = new Set(points);
  world.points = world.points.filter((p) => !set.has(p));
  world.sticks = world.sticks.filter((s) => !set.has(s.a) && !set.has(s.b));
}

/** Total kinetic energy — a cheap "how chaotic is it" meter for the HUD. */
export function kineticEnergy(world) {
  let e = 0;
  for (const p of world.points) {
    const vx = p.x - p.px;
    const vy = p.y - p.py;
    e += (vx * vx + vy * vy) * p.mass;
  }
  return e;
}
