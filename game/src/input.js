/**
 * input.js — TUMBLEWORKS pointer + keyboard input.
 *
 * One job: turn mouse/touch/keyboard into game actions — place a part on
 * click, drag a part to nudge it while paused, erase on click, detonate a
 * keg on click while running. It owns the snap grid and the ghost preview.
 * It never owns game state; it calls back into main.js.
 */

export const GRID = 14;

export function createInput(canvas, hooks) {
  const input = {
    mouse: { x: 0, y: 0, down: false, inside: false },
    ghost: null, // {kind, x, y, angle, ok} — preview while hovering
    dragPart: null,
    dragOffset: { x: 0, y: 0 },
    angle: 0, // rotation of the next placed part
  };

  function toWorld(e) {
    const r = canvas.getBoundingClientRect();
    const scaleX = canvas.width / r.width;
    const scaleY = canvas.height / r.height;
    return {
      x: (e.clientX - r.left) * scaleX,
      y: (e.clientY - r.top) * scaleY,
    };
  }

  function snap(v) {
    return Math.round(v / GRID) * GRID;
  }

  canvas.addEventListener('pointermove', (e) => {
    const p = toWorld(e);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.inside = true;
    if (input.dragPart) {
      hooks.onDragPart(input.dragPart, snap(p.x) - input.dragOffset.x, snap(p.y) - input.dragOffset.y);
      return;
    }
    const tool = hooks.getTool();
    if (tool && tool !== 'erase') {
      input.ghost = { kind: tool, x: snap(p.x), y: snap(p.y), angle: input.angle, ok: hooks.canPlace(tool, snap(p.x), snap(p.y)) };
    } else {
      input.ghost = null;
    }
  });

  canvas.addEventListener('pointerleave', () => {
    input.mouse.inside = false;
    input.ghost = null;
  });

  canvas.addEventListener('pointerdown', (e) => {
    const p = toWorld(e);
    input.mouse.down = true;
    const tool = hooks.getTool();
    if (hooks.isRunning()) {
      // while running, a click only detonates kegs
      if (hooks.onDetonateAt(p.x, p.y)) return;
    }
    if (tool === 'erase') {
      hooks.onEraseAt(p.x, p.y);
      return;
    }
    // paused: try to grab an existing part first (drag to nudge)
    const grabbed = hooks.onGrabAt(p.x, p.y);
    if (grabbed) {
      input.dragPart = grabbed;
      input.dragOffset = { x: snap(p.x) - grabbed.x, y: snap(p.y) - grabbed.y };
      return;
    }
    if (tool) hooks.onPlace(tool, snap(p.x), snap(p.y), input.angle);
  });

  window.addEventListener('pointerup', () => {
    input.mouse.down = false;
    if (input.dragPart) {
      hooks.onDropPart(input.dragPart);
      input.dragPart = null;
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT')) return;
    if (e.code === 'Space') {
      e.preventDefault();
      hooks.onToggleRun();
    } else if (e.key === 'r' || e.key === 'R') {
      input.angle = (input.angle + Math.PI / 12) % (Math.PI * 2);
      hooks.onRotate();
    } else if (e.key >= '1' && e.key <= '9') {
      hooks.onSelectToolByKey(e.key);
    } else if (e.key === '0') {
      hooks.onSelectTool('erase');
    } else if (e.key === 'Escape') {
      hooks.onEscape();
    }
  });

  return input;
}

/** Draw the ghost preview of the part about to be placed. */
export function drawGhost(ctx, ghost) {
  if (!ghost) return;
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.translate(ghost.x, ghost.y);
  ctx.rotate(ghost.angle);
  ctx.fillStyle = ghost.ok ? '#2e7d32' : '#b3261e';
  ctx.strokeStyle = ghost.ok ? '#1b5e20' : '#7a1410';
  ctx.lineWidth = 2;
  switch (ghost.kind) {
    case 'beam':
      ctx.fillRect(-42, -5, 84, 10);
      ctx.strokeRect(-42, -5, 84, 10);
      break;
    case 'plank':
      ctx.fillRect(-46, -5, 92, 10);
      ctx.strokeRect(-46, -5, 92, 10);
      break;
    case 'wheel':
    case 'motor':
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    case 'rope':
      ctx.beginPath();
      ctx.moveTo(-42, 0);
      ctx.quadraticCurveTo(0, 12, 42, 0);
      ctx.stroke();
      break;
    case 'balloon':
      ctx.beginPath();
      ctx.ellipse(0, -12, 15, 19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    case 'weight':
      ctx.fillRect(-13, -13, 26, 26);
      ctx.strokeRect(-13, -13, 26, 26);
      break;
    case 'anchor':
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    case 'bomb':
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    default:
      break;
  }
  ctx.restore();
  // snap crosshair
  ctx.strokeStyle = 'rgba(40, 60, 40, 0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(ghost.x - 8, ghost.y);
  ctx.lineTo(ghost.x + 8, ghost.y);
  ctx.moveTo(ghost.x, ghost.y - 8);
  ctx.lineTo(ghost.x, ghost.y + 8);
  ctx.stroke();
}
