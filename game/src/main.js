/**
 * main.js — TUMBLEWORKS bootstrap and game loop.
 *
 * One job: own the game state (world, parts, coins, level progress) and the
 * frame loop, and wire the modules together. Physics lives in physics.js,
 * parts in parts.js, drawing in render.js, input in input.js.
 */

import { createWorld, addGroundSegment, addBall, stepWorld, explode, kineticEnergy } from './physics.js';
import { buildPart, erasePart, partAt, weldNearby, PART_DEFS } from './parts.js';
import { LEVELS, checkLevel, starLine, winText } from './levels.js';
import { renderWorld, drawHoldLabel } from './render.js';
import { createEffects, dust, splinters, explosion as boomFx, floatText, addShake, updateEffects, drawEffects } from './effects.js';
import { createSound, soundPlace, soundSnap, soundErase, soundWin, soundBoom, soundClick, toggleMute } from './sound.js';
import { buildToolbar, buildHud, refreshToolbar, setLevelOptions, showBanner, hideBanner } from './toolbar.js';
import { createInput, drawGhost, GRID } from './input.js';
import { buildShotScene, runSelfTest } from './shots.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const SELFTEST = params.get('selftest') === '1';

const app = document.getElementById('app');
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const sound = createSound();
const effects = createEffects();
const view = { shakeX: 0, shakeY: 0 };

const game = {
  world: null,
  parts: [],
  level: LEVELS[0],
  levelState: null,
  coinsLeft: 999,
  spent: 0,
  running: false,
  tool: 'beam',
  won: false,
  hintIdx: 0,
  lastHintAt: 0,
  stormTimer: 0,
  stormSpawned: 0,
};

const toolbar = buildToolbar(app, { onSelectTool: selectTool });
const hud = buildHud(app, {
  onToggleRun: toggleRun,
  onClear: clearBuild,
  onRotate: () => { soundClick(sound); },
  onToggleSound: () => {
    const muted = toggleMute(sound);
    hud.btnSound.textContent = muted ? '♪ Sound off' : '♪ Sound on';
  },
  onHelp: () => hud.help.classList.toggle('hidden'),
  onLevel: (id) => loadLevel(id),
});
setLevelOptions(hud.levelPick, LEVELS, game.level.id);
// HUD belongs above the canvas; the toolbar and controls sit below it.
app.insertBefore(hud.hud, canvas);

const input = createInput(canvas, {
  getTool: () => game.tool,
  isRunning: () => game.running,
  canPlace: (kind, x, y) => canPlace(kind, x, y),
  onPlace: (kind, x, y, angle) => placePart(kind, x, y, angle),
  onEraseAt: (x, y) => eraseAt(x, y),
  onGrabAt: (x, y) => grabAt(x, y),
  onDragPart: (part, x, y) => dragPart(part, x, y),
  onDropPart: (part) => dropPart(part),
  onDetonateAt: (x, y) => detonateAt(x, y),
  onToggleRun: toggleRun,
  onRotate: () => {},
  onSelectTool: selectTool,
  onSelectToolByKey: (key) => {
    for (const [kind, def] of Object.entries(PART_DEFS)) {
      if (def.key === key) selectTool(kind);
    }
  },
  onEscape: () => { hud.help.classList.add('hidden'); },
});

/* ------------------------------------------------------------------ level */

function loadLevel(id) {
  const level = LEVELS.find((l) => l.id === id) || LEVELS[0];
  game.level = level;
  game.world = createWorld(VIEW_W, VIEW_H, 640);
  game.world.wheels = [];
  game.parts = [];
  game.spent = 0;
  game.coinsLeft = level.budget;
  game.running = false;
  game.won = false;
  game.stormTimer = 0;
  game.stormSpawned = 0;
  game.levelState = { holdTime: 0, spent: 0, stormDone: !level.storm, crate: null };
  effects.particles.length = 0;
  effects.floats.length = 0;
  effects.flashes.length = 0;

  for (const g of level.ground) addGroundSegment(game.world, g.x0, g.x1, g.y);
  for (const prop of level.props || []) {
    if (prop.kind === 'crate') {
      const ball = addBall(game.world, prop.x, prop.y, prop.r, 5);
      ball.rot = 0;
      game.world.crateBall = ball;
      game.world.crateLantern = !!prop.lantern;
      game.levelState.crate = ball;
    } else if (prop.kind === 'shelf') {
      addGroundSegment(game.world, prop.x, prop.x + prop.w, prop.y, 'shelf');
    }
  }

  hud.levelName.textContent = level.name;
  hud.goalText.textContent = `GOAL — ${level.goal}`;
  hud.hintText.textContent = level.hints[0] || '';
  hud.coinTotal.textContent = level.budget === 999 ? '∞' : String(level.budget);
  hud.coinLeft.textContent = level.budget === 999 ? '∞' : String(game.coinsLeft);
  hud.levelPick.value = level.id;
  hideBanner(hud.banner);
  refreshToolbar(toolbar.buttons, game.tool, game.coinsLeft);
  updateSimLabel();
}

/* ------------------------------------------------------------------ tools */

function selectTool(kind) {
  game.tool = kind;
  soundClick(sound);
  refreshToolbar(toolbar.buttons, kind, game.coinsLeft);
}

function canPlace(kind, x, y) {
  const def = PART_DEFS[kind];
  if (!def) return false;
  if (game.coinsLeft < def.cost) return false;
  if (y < 40 || y > 700 || x < 10 || x > VIEW_W - 10) return false;
  return true;
}

function placePart(kind, x, y, angle) {
  if (!canPlace(kind, x, y)) return;
  const def = PART_DEFS[kind];
  const part = buildPart(game.world, kind, x, y, angle);
  if (!part) return;
  game.parts.push(part);
  if (part.wheel) game.world.wheels.push(part.wheel);
  game.spent += def.cost;
  game.coinsLeft -= def.cost;
  game.levelState.spent = game.spent;
  weldNearby(game.world, part);
  dust(effects, x, y + 10, 5);
  soundPlace(sound);
  refreshToolbar(toolbar.buttons, game.tool, game.coinsLeft);
  hud.coinLeft.textContent = game.level.budget === 999 ? '∞' : String(game.coinsLeft);
}

function eraseAt(x, y) {
  const part = partAt(game.parts, x, y, 46);
  if (!part) return;
  const def = PART_DEFS[part.kind];
  erasePart(game.world, part, game.parts);
  game.parts = game.parts.filter((p) => p !== part);
  const refund = Math.floor(def.cost / 2);
  game.coinsLeft = Math.min(game.level.budget, game.coinsLeft + refund);
  game.spent = Math.max(0, game.spent - def.cost);
  game.levelState.spent = game.spent;
  splinters(effects, x, y, 6);
  soundErase(sound);
  refreshToolbar(toolbar.buttons, game.tool, game.coinsLeft);
  hud.coinLeft.textContent = game.level.budget === 999 ? '∞' : String(game.coinsLeft);
}

function grabAt(x, y) {
  if (game.running) return null;
  const part = partAt(game.parts, x, y, 34);
  if (!part || part.kind === 'anchor') return null;
  const cx = part.points.reduce((s, p) => s + p.x, 0) / part.points.length;
  const cy = part.points.reduce((s, p) => s + p.y, 0) / part.points.length;
  part.x = cx;
  part.y = cy;
  return part;
}

function dragPart(part, x, y) {
  const dx = x - part.x;
  const dy = y - part.y;
  for (const p of part.points) {
    p.x += dx; p.y += dy; p.px = p.x; p.py = p.y;
  }
  if (part.keg && part.ball) {
    part.ball.x += dx; part.ball.y += dy; part.ball.px = part.ball.x; part.ball.py = part.ball.y;
  }
  part.x = x;
  part.y = y;
}

function dropPart(part) {
  const made = weldNearby(game.world, part);
  if (made > 0) soundSnap(sound);
}

function detonateAt(x, y) {
  for (const part of [...game.parts]) {
    if (!part.keg || !part.ball) continue;
    if (Math.hypot(part.ball.x - x, part.ball.y - y) < 30) {
      const bx = part.ball.x;
      const by = part.ball.y;
      const i = game.world.balls.indexOf(part.ball);
      if (i >= 0) game.world.balls.splice(i, 1);
      game.parts = game.parts.filter((p) => p !== part);
      explode(game.world, bx, by, 150, 26);
      boomFx(effects, bx, by);
      soundBoom(sound);
      return true;
    }
  }
  return false;
}

function clearBuild() {
  for (const part of [...game.parts]) erasePart(game.world, part, game.parts);
  game.parts = [];
  game.world.wheels = [];
  game.spent = 0;
  game.coinsLeft = game.level.budget;
  game.levelState.spent = 0;
  hud.coinLeft.textContent = game.level.budget === 999 ? '∞' : String(game.coinsLeft);
  refreshToolbar(toolbar.buttons, game.tool, game.coinsLeft);
  soundErase(sound);
}

function toggleRun() {
  game.running = !game.running;
  if (game.running) {
    game.stormTimer = 0;
    if (game.level.storm) game.levelState.stormDone = false;
  }
  soundClick(sound);
  updateSimLabel();
}

function updateSimLabel() {
  hud.simState.textContent = game.running ? '▶ RUNNING' : '⏸ BUILDING';
  hud.btnRun.textContent = game.running ? '⏸ PAUSE (Space)' : '▶ RUN (Space)';
  hud.btnRun.classList.toggle('running', game.running);
}

/* ------------------------------------------------------------------ storm */

function updateStorm() {
  const storm = game.level.storm;
  if (!storm || !game.running || game.levelState.stormDone) return;
  game.stormTimer++;
  if (game.stormTimer > storm.delay && game.stormSpawned < storm.count) {
    if ((game.stormTimer - storm.delay) % storm.gap === 0) {
      const bx = storm.xMin + Math.random() * (storm.xMax - storm.xMin);
      const r = storm.rMin + Math.random() * (storm.rMax - storm.rMin);
      const b = addBall(game.world, bx, -30, r, 8);
      b.boulder = true;
      game.stormSpawned++;
      floatText(effects, bx, 60, 'BOULDER!', '#b3261e');
    }
  }
  if (game.stormSpawned >= storm.count && game.stormTimer > storm.delay + storm.count * storm.gap + 240) {
    game.levelState.stormDone = true;
  }
}

/* ------------------------------------------------------------------ loop */

let lastBreaks = 0;
let lastEnergy = 0;

function frame(now) {
  const world = game.world;
  if (game.running) {
    stepWorld(world, world.wheels || []);
    // crate spin for the drawing
    if (world.crateBall) {
      const c = world.crateBall;
      c.rot = (c.rot || 0) + ((c.x - c.px) / c.r) * 0.9;
    }
    // landing dust + break splinters
    const energy = kineticEnergy(world);
    if (world.breaks > lastBreaks) {
      for (const s of world.sticks) {
        if (s.broken && !s.splintered) {
          s.splintered = true;
          splinters(effects, (s.a.x + s.b.x) / 2, (s.a.y + s.b.y) / 2, 8);
          addShake(effects, 3);
          soundSnap(sound);
        }
      }
      lastBreaks = world.breaks;
    }
    if (energy > 260 && lastEnergy <= 260) addShake(effects, 2);
    lastEnergy = energy;
    updateStorm();
    // win check
    if (!game.won && game.level.id !== 'free') {
      const result = checkLevel(game.level, game.levelState);
      if (result) {
        game.won = true;
        soundWin(sound);
        showBanner(hud.banner, `<b>${game.level.name} complete!</b><br>${winText(result, game.level)}<br><span class="sub">${starLine(game.level)}</span>`, 'win');
        floatText(effects, VIEW_W / 2, 200, '★ LEVEL COMPLETE ★', '#2e7d32');
      }
    }
  }
  updateEffects(effects);
  view.shakeX = effects.shakeX;
  view.shakeY = effects.shakeY;

  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  renderWorld(ctx, VIEW_W, VIEW_H, world, game.parts, game.level, { draw: (c) => drawEffects(c, effects) }, view);
  drawGhost(ctx, game.running ? null : input.ghost);
  // hold timer above the crate
  if (game.levelState && game.levelState.holdTime > 0 && world.crateBall) {
    drawHoldLabel(ctx, world.crateBall.x, world.crateBall.y, 3 - game.levelState.holdTime / 60);
  }
  // hint rotation
  if (now - game.lastHintAt > 7000) {
    game.lastHintAt = now;
    game.hintIdx = (game.hintIdx + 1) % game.level.hints.length;
    hud.hintText.textContent = game.level.hints[game.hintIdx];
  }
  requestAnimationFrame(frame);
}

/* ------------------------------------------------------------------ boot */

loadLevel('free');
if (SELFTEST) {
  const report = runSelfTest({ game, loadLevel, placePart, stepWorld, explode, detonateAt, eraseAt, toggleRun });
  const div = document.createElement('div');
  div.id = 'selftest';
  div.textContent = JSON.stringify(report);
  document.body.appendChild(div);
  document.title = report.ok ? 'SELFTEST-OK' : 'SELFTEST-FAIL';
} else if (SHOT) {
  buildShotScene({ game, loadLevel, placePart, toggleRun, stepWorld, explode, boomFx, floatText, effects, showBanner, hud, winText, starLine }, SHOT);
  document.title = 'SHOT-READY';
}
requestAnimationFrame(frame);
