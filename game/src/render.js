/**
 * render.js — TUMBLEWORKS canvas drawing.
 *
 * One job: paint the world. Sky, sun, hills, textured ground, every part in
 * its material (wood grain, riveted steel, rope, balloon cloth), the crate,
 * the shelf, flags and targets, plus floating dust. No physics, no input.
 */

const SKY_TOP = '#7ec3ee';
const SKY_MID = '#bfe3f7';
const SKY_BOT = '#eef7e2';

function woodGrain(ctx, x0, y0, x1, y1, w) {
  // a beam is a thick line; grain is two thin darker lines along it
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * w * 0.28;
  const ny = (dx / len) * w * 0.28;
  ctx.strokeStyle = 'rgba(90, 52, 14, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x0 + nx, y0 + ny);
  ctx.lineTo(x1 + nx, y1 + ny);
  ctx.moveTo(x0 - nx, y0 - ny);
  ctx.lineTo(x1 - nx, y1 - ny);
  ctx.stroke();
}

function rivets(ctx, x0, y0, x1, y1) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const steps = Math.max(2, Math.floor(len / 22));
  ctx.fillStyle = 'rgba(30, 38, 46, 0.85)';
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    ctx.beginPath();
    ctx.arc(x0 + dx * t, y0 + dy * t, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    ctx.beginPath();
    ctx.arc(x0 + dx * t - 0.7, y0 + dy * t - 0.7, 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSky(ctx, W, H, time) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, SKY_TOP);
  g.addColorStop(0.55, SKY_MID);
  g.addColorStop(1, SKY_BOT);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // sun with a soft halo
  const sx = W - 150;
  const sy = 90;
  const halo = ctx.createRadialGradient(sx, sy, 8, sx, sy, 90);
  halo.addColorStop(0, 'rgba(255, 236, 150, 0.9)');
  halo.addColorStop(1, 'rgba(255, 236, 150, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sx - 90, sy - 90, 180, 180);
  ctx.fillStyle = '#ffdf5e';
  ctx.beginPath();
  ctx.arc(sx, sy, 30, 0, Math.PI * 2);
  ctx.fill();
  // drifting clouds
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 317 + time * 0.06) % (W + 260)) - 130;
    const cy = 60 + i * 38;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 6, 36, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 36, cy + 7, 30, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // far hills
  ctx.fillStyle = '#9ccb8e';
  ctx.beginPath();
  ctx.moveTo(0, 560);
  for (let x = 0; x <= W; x += 40) {
    ctx.lineTo(x, 560 - Math.sin(x * 0.006 + 1.2) * 46 - 20);
  }
  ctx.lineTo(W, 640);
  ctx.lineTo(0, 640);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7fb377';
  ctx.beginPath();
  ctx.moveTo(0, 590);
  for (let x = 0; x <= W; x += 40) {
    ctx.lineTo(x, 590 - Math.sin(x * 0.004 + 4.0) * 34 - 12);
  }
  ctx.lineTo(W, 640);
  ctx.lineTo(0, 640);
  ctx.closePath();
  ctx.fill();
}

function drawGround(ctx, world) {
  for (const seg of world.ground) {
    if (seg.kind === 'shelf') continue; // shelves are drawn as platforms in drawProps
    // dirt body
    ctx.fillStyle = '#8a6b45';
    ctx.fillRect(seg.x0, seg.y, seg.x1 - seg.x0, 400);
    // grass lip
    ctx.fillStyle = '#5da24a';
    ctx.fillRect(seg.x0, seg.y - 4, seg.x1 - seg.x0, 12);
    ctx.fillStyle = '#6fb457';
    ctx.fillRect(seg.x0, seg.y - 4, seg.x1 - seg.x0, 4);
    // dirt speckles
    ctx.fillStyle = 'rgba(60, 38, 18, 0.35)';
    for (let x = seg.x0 + 8; x < seg.x1; x += 26) {
      const yy = seg.y + 18 + ((x * 7) % 40);
      ctx.fillRect(x, yy, 5, 3);
      ctx.fillRect(x + 12, yy + 26, 4, 3);
    }
  }
}

function drawStick(ctx, s) {
  if (s.broken) return;
  const a = s.a;
  const b = s.b;
  if (s.kind === 'rope') {
    ctx.strokeStyle = '#a9834f';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    return;
  }
  if (s.kind === 'spoke') {
    ctx.strokeStyle = '#55555e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    return;
  }
  ctx.strokeStyle = '#8a5a24';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
}

function drawPart(ctx, part) {
  const pts = part.points;
  if (part.kind === 'beam' && pts.length >= 4) {
    // wood body: quad through the four corners, then grain
    const [a, b, c, d] = pts;
    ctx.fillStyle = '#b07a3e';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(d.x, d.y);
    ctx.lineTo(c.x, c.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#7c4f1d';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    woodGrain(ctx, (a.x + c.x) / 2, (a.y + c.y) / 2, (b.x + d.x) / 2, (b.y + d.y) / 2, 8);
  } else if (part.kind === 'plank' && pts.length >= 4) {
    const [a, b, c, d] = pts;
    const grad = ctx.createLinearGradient(a.x, a.y, c.x, c.y);
    grad.addColorStop(0, '#9aa7b2');
    grad.addColorStop(1, '#6b7a86');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(d.x, d.y);
    ctx.lineTo(c.x, c.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#3d4a55';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    rivets(ctx, (a.x + c.x) / 2, (a.y + c.y) / 2, (b.x + d.x) / 2, (b.y + d.y) / 2);
  } else if ((part.kind === 'wheel' || part.kind === 'motor') && pts.length >= 2) {
    const hub = pts[0];
    const rim = pts.slice(1);
    // tyre
    ctx.fillStyle = part.kind === 'motor' ? '#c94f2e' : '#3d3d46';
    ctx.beginPath();
    ctx.arc(hub.x, hub.y, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#23232a';
    ctx.beginPath();
    ctx.arc(hub.x, hub.y, 17, 0, Math.PI * 2);
    ctx.fill();
    // spokes
    ctx.strokeStyle = '#c8c8d0';
    ctx.lineWidth = 2;
    for (const r of rim) {
      ctx.beginPath();
      ctx.moveTo(hub.x, hub.y);
      ctx.lineTo(r.x, r.y);
      ctx.stroke();
    }
    // hub cap + motor bolt
    ctx.fillStyle = part.kind === 'motor' ? '#ffd24d' : '#8a8a96';
    ctx.beginPath();
    ctx.arc(hub.x, hub.y, 6, 0, Math.PI * 2);
    ctx.fill();
    if (part.kind === 'motor') {
      ctx.fillStyle = '#7a2c12';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('M', hub.x, hub.y + 0.5);
    }
  } else if (part.kind === 'balloon' && pts.length >= 4) {
    const [tie, top, left, right] = pts;
    // string
    ctx.strokeStyle = '#7a5a30';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(tie.x, tie.y);
    ctx.lineTo(top.x, top.y);
    ctx.stroke();
    // envelope
    const cx = (top.x + left.x + right.x) / 3;
    const cy = (top.y + left.y + right.y) / 3;
    const grad = ctx.createRadialGradient(cx - 6, cy - 10, 2, cx, cy, 24);
    grad.addColorStop(0, '#ff8ba0');
    grad.addColorStop(1, '#d94f6a');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 17, 21, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a83a52';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(cx - 6, cy - 9, 4, 7, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (part.kind === 'weight' && pts.length >= 4) {
    const [a, b, c, d] = pts;
    ctx.fillStyle = '#4a4a55';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(d.x, d.y);
    ctx.lineTo(c.x, c.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#2c2c34';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#c9c9d4';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('10t', (a.x + b.x + c.x + d.x) / 4, (a.y + b.y + c.y + d.y) / 4);
  } else if (part.kind === 'anchor' && pts.length >= 1) {
    const p = pts[0];
    ctx.fillStyle = '#8a6d3b';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5e4718';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5e4718';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x - 11, p.y + 8);
    ctx.lineTo(p.x + 11, p.y + 8);
    ctx.stroke();
  }
  // joints
  for (const p of pts) {
    if (part.kind === 'balloon') continue;
    ctx.fillStyle = '#2e2113';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBoulder(ctx, ball) {
  const grad = ctx.createRadialGradient(ball.x - ball.r * 0.35, ball.y - ball.r * 0.4, 2, ball.x, ball.y, ball.r);
  grad.addColorStop(0, '#9a9aa2');
  grad.addColorStop(1, '#5c5c64');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3d3d44';
  ctx.lineWidth = 2;
  ctx.stroke();
  // cracks + speckles
  ctx.strokeStyle = 'rgba(40, 40, 46, 0.7)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(ball.x - ball.r * 0.5, ball.y - ball.r * 0.2);
  ctx.lineTo(ball.x, ball.y + ball.r * 0.2);
  ctx.lineTo(ball.x + ball.r * 0.4, ball.y - ball.r * 0.1);
  ctx.stroke();
  ctx.fillStyle = 'rgba(30, 30, 36, 0.5)';
  ctx.beginPath();
  ctx.arc(ball.x + ball.r * 0.45, ball.y + ball.r * 0.4, 2.5, 0, Math.PI * 2);
  ctx.arc(ball.x - ball.r * 0.55, ball.y + ball.r * 0.45, 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawBall(ctx, ball, lantern) {
  // a free ball: boulder, keg or the payload crate
  if (ball.keg) {
    ctx.fillStyle = '#2e2a26';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r - 3, 0, Math.PI * 2);
    ctx.stroke();
    // fuse + spark star
    ctx.strokeStyle = '#d8c08a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ball.x, ball.y - ball.r);
    ctx.quadraticCurveTo(ball.x + 6, ball.y - ball.r - 8, ball.x + 10, ball.y - ball.r - 4);
    ctx.stroke();
    ctx.fillStyle = '#ffd24d';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rr = i % 2 === 0 ? 6 : 2.5;
      const sx = ball.x + Math.cos(a) * rr;
      const sy = ball.y + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fill();
    return;
  }
  if (lantern) {
    // the precious lantern crate: warm glowing box
    const glow = ctx.createRadialGradient(ball.x, ball.y, 4, ball.x, ball.y, 34);
    glow.addColorStop(0, 'rgba(255, 214, 110, 0.55)');
    glow.addColorStop(1, 'rgba(255, 214, 110, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(ball.x - 34, ball.y - 34, 68, 68);
  }
  ctx.save();
  ctx.translate(ball.x, ball.y);
  ctx.rotate(ball.rot || 0);
  ctx.fillStyle = lantern ? '#c98f2e' : '#a9713a';
  ctx.fillRect(-ball.r, -ball.r, ball.r * 2, ball.r * 2);
  ctx.strokeStyle = '#6e4413';
  ctx.lineWidth = 2;
  ctx.strokeRect(-ball.r, -ball.r, ball.r * 2, ball.r * 2);
  ctx.beginPath();
  ctx.moveTo(-ball.r, -ball.r);
  ctx.lineTo(ball.r, ball.r);
  ctx.moveTo(ball.r, -ball.r);
  ctx.lineTo(-ball.r, ball.r);
  ctx.stroke();
  if (lantern) {
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawProps(ctx, level, world) {
  for (const prop of level.props || []) {
    if (prop.kind === 'shelf') {
      ctx.fillStyle = '#5da24a';
      ctx.fillRect(prop.x, prop.y, prop.w, prop.h);
      ctx.fillStyle = '#4a8340';
      ctx.fillRect(prop.x, prop.y + prop.h, 8, 26);
      ctx.fillRect(prop.x + prop.w - 8, prop.y + prop.h, 8, 26);
      ctx.fillStyle = '#2e5c24';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SHELF', prop.x + prop.w / 2, prop.y - 8);
    } else if (prop.kind === 'target') {
      ctx.strokeStyle = '#d94f6a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(prop.x, prop.y, prop.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(prop.x, prop.y, prop.r * 0.55, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#d94f6a';
      ctx.beginPath();
      ctx.arc(prop.x, prop.y, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'flag') {
      const gy = world.groundY;
      const fx = prop.x;
      const fy = prop.y === 640 ? 640 : prop.y;
      ctx.strokeStyle = '#5e4718';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx, fy - 52);
      ctx.stroke();
      ctx.fillStyle = '#d94f6a';
      ctx.beginPath();
      ctx.moveTo(fx, fy - 52);
      ctx.lineTo(fx + 34, fy - 44);
      ctx.lineTo(fx, fy - 36);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3d2c10';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(prop.label, fx + 6, fy + 18);
    }
  }
}

/** Paint one frame. `view` carries camera shake offsets. */
export function renderWorld(ctx, W, H, world, parts, level, effects, view) {
  ctx.save();
  ctx.translate(view.shakeX || 0, view.shakeY || 0);
  drawSky(ctx, W, H, world.time);
  drawGround(ctx, world);
  drawProps(ctx, level, world);
  // sticks first (under the part bodies)
  for (const s of world.sticks) drawStick(ctx, s);
  for (const part of parts) drawPart(ctx, part);
  for (const b of world.balls) {
    if (b.keg) drawBall(ctx, b, false);
    else if (b.boulder) drawBoulder(ctx, b);
  }
  // the payload crate is a ball too, drawn with its lantern flag
  if (world.crateBall) drawBall(ctx, world.crateBall, world.crateLantern);
  effects.draw(ctx);
  ctx.restore();
}

/** Small label drawn above a point — used for the hold timer. */
export function drawHoldLabel(ctx, x, y, secondsLeft) {
  ctx.fillStyle = 'rgba(20, 30, 20, 0.8)';
  ctx.beginPath();
  ctx.roundRect(x - 52, y - 44, 104, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`HOLD ${secondsLeft.toFixed(1)}s`, x, y - 32);
}
