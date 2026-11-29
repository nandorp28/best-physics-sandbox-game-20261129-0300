/**
 * shots.js — TUMBLEWORKS scripted demo scenes + self-test.
 *
 * One job: build reproducible, dramatic scenes for the screenshots
 * (?shot=1..4) and exercise every part for the self-test (?selftest=1).
 * Scenes are built with the same placePart() the player uses, then the
 * simulation is stepped a fixed number of times and paused, so the frame
 * a screenshot catches is the same every run.
 */

import { addBall } from './physics.js';
import { checkLevel } from './levels.js';

/** Give the scene an unlimited purse; the display is restored at the end. */
function richPurse(api, showLeft, showTotal) {
  api.game.coinsLeft = 99999;
  api.game.coinDisplay = { left: String(showLeft), total: String(showTotal) };
}

function stepN(api, n) {
  const world = api.game.world;
  for (let i = 0; i < n; i++) {
    api.stepWorld(world, world.wheels || []);
    if (world.crateBall) {
      const c = world.crateBall;
      c.rot = (c.rot || 0) + ((c.x - c.px) / c.r) * 0.9;
    }
  }
}

function finishShot(api) {
  api.game.running = false;
  api.game.levelState.holdTime = 0;
  // restore a believable coin meter (placing parts overwrote it mid-scene)
  if (api.game.coinDisplay) {
    api.hud.coinLeft.textContent = api.game.coinDisplay.left;
    api.hud.coinTotal.textContent = api.game.coinDisplay.total;
  }
}

/** Shot 1 — cover: a motor cart crossing a truss bridge as it sags. */
function shotCover(api) {
  api.loadLevel('bridge');
  richPurse(api, 34, 120);
  const P = api.placePart;
  // truss bridge across the gap (cliffs end at 420 and 780)
  P('anchor', 406, 632, 0);
  P('anchor', 794, 632, 0);
  // deck: four steel planks, ends overlapping so they weld end to end
  P('plank', 462, 632, 0);
  P('plank', 546, 632, 0);
  P('plank', 630, 632, 0);
  P('plank', 714, 632, 0);
  // top chord: three wood beams
  P('beam', 504, 590, 0);
  P('beam', 588, 590, 0);
  P('beam', 672, 590, 0);
  // diagonals, deck joint to top joint, alternating direction
  P('beam', 483, 611, -0.785);
  P('beam', 525, 611, -2.356);
  P('beam', 567, 611, -0.785);
  P('beam', 609, 611, -2.356);
  P('beam', 651, 611, -0.785);
  P('beam', 693, 611, -2.356);
  // motor cart already on the bridge, mid-span: wheels, body, load
  P('motor', 560, 608, 0);
  P('motor', 640, 608, 0);
  P('beam', 600, 578, 0);
  P('plank', 600, 552, 0);
  P('balloon', 380, 560, 0);
  P('rope', 180, 560, 0.4);
  // a lead weight and a balloon on the right ledge, a keg waiting beside it
  P('weight', 1150, 620, 0);
  P('balloon', 1150, 540, 0);
  P('bomb', 940, 616, 0);
  P('wheel', 1000, 612, 0);
  // let the cart roll a little; freeze it mid-span, bridge sagging
  api.game.running = true;
  stepN(api, 120);
  api.floatText(api.effects, 640, 470, 'HOLD IT TOGETHER!', '#b3261e');
  finishShot(api);
}

/** Shot 2 — collapse: boulders about to hit the shelter roof. */
function shotCollapse(api) {
  api.loadLevel('shelter');
  richPurse(api, 58, 150);
  const P = api.placePart;
  // steel A-frame roof over the lantern crate at (640, 600): two beams a
  // side, meeting at the ridge, feet pinned to the ground, and a horizontal
  // tie beam across the middle joints so the sides cannot buckle
  P('anchor', 540, 632, 0);
  P('anchor', 740, 632, 0);
  P('beam', 580, 606, -0.916);
  P('beam', 620, 554, -0.916);
  P('beam', 700, 606, 0.916);
  P('beam', 660, 554, 0.916);
  P('beam', 640, 580, 0);
  P('weight', 560, 626, 0);
  P('weight', 720, 626, 0);
  // a rope net above the roof
  P('rope', 640, 480, 0);
  P('balloon', 480, 540, 0);
  // boulders already falling, caught just above the roof
  const world = api.game.world;
  const b1 = addBall(world, 560, 100, 26, 8);
  b1.py = 92; b1.boulder = true;
  const b2 = addBall(world, 700, 80, 22, 8);
  b2.py = 72; b2.boulder = true;
  const b3 = addBall(world, 640, 120, 30, 8);
  b3.py = 112; b3.boulder = true;
  api.game.running = true;
  stepN(api, 38);
  api.floatText(api.effects, 640, 360, 'HOLD THE ROOF!', '#b3261e');
  finishShot(api);
}

/** Shot 3 — toolbar: free build, paused, a yard full of contraptions. */
function shotToolbar(api) {
  api.loadLevel('free');
  richPurse(api, '∞', '∞');
  const P = api.placePart;
  // a tall beam tower
  P('beam', 220, 600, 0);
  P('beam', 220, 556, 0);
  P('beam', 220, 512, 0);
  P('beam', 220, 468, 0.5);
  P('plank', 220, 430, 0);
  P('balloon', 220, 380, 0);
  // a motor car with a trailer
  P('motor', 480, 606, 0);
  P('motor', 560, 606, 0);
  P('beam', 520, 572, 0);
  P('plank', 520, 540, 0);
  P('weight', 520, 520, 0);
  P('rope', 620, 580, 0.3);
  P('wheel', 690, 606, 0);
  P('beam', 690, 572, 0);
  // a rope bridge between two pins
  P('anchor', 860, 632, 0);
  P('anchor', 1080, 632, 0);
  P('rope', 930, 620, 0);
  P('rope', 1010, 620, 0);
  P('balloon', 970, 560, 0);
  P('bomb', 1150, 616, 0);
  P('weight', 340, 620, 0);
  finishShot(api);
}

/** Shot 4 — goal: the crate lands on the target shelf, win banner up. */
function shotGoal(api) {
  api.loadLevel('launch');
  richPurse(api, 22, 140);
  const P = api.placePart;
  // the catapult that threw it: pinned beam + keg
  P('anchor', 420, 632, 0);
  P('beam', 460, 600, 0.6);
  P('plank', 520, 560, -0.3);
  P('bomb', 380, 616, 0);
  P('balloon', 600, 540, 0);
  P('rope', 700, 580, 0.4);
  // a motor cart parked below the shelf
  P('motor', 820, 606, 0);
  P('motor', 900, 606, 0);
  P('beam', 860, 572, 0);
  // put the crate on the shelf, then hold it there to trigger the win
  const world = api.game.world;
  const crate = world.crateBall;
  crate.x = 965; crate.y = 408; crate.px = 965; crate.py = 408;
  api.game.running = true;
  api.game.levelState.holdTime = 150;
  stepN(api, 40);
  api.game.running = false;
  api.game.levelState.holdTime = 0;
  // force the win banner (the hold completed during the steps)
  api.showBanner(api.hud.banner,
    `<b>Launch the Payload complete!</b><br>★★★  Crate on the target shelf — 118 of 140 coins spent.<br><span class="sub">★★★ under 84 coins · ★★ under 119 · ★ any finish</span>`,
    'win');
  api.floatText(api.effects, 965, 330, '★ LANDED IT ★', '#2e7d32');
  finishShot(api);
}

const SHOTS = { 1: shotCover, 2: shotCollapse, 3: shotToolbar, 4: shotGoal };

export function buildShotScene(api, n) {
  const fn = SHOTS[n] || SHOTS[1];
  fn(api);
}

/** Exercise every part kind headlessly; returns a JSON-able report. */
export function runSelfTest(api) {
  const report = { ok: true, steps: [], errors: [] };
  try {
    api.loadLevel('free');
    api.game.coinsLeft = 99999;
    const kinds = ['beam', 'plank', 'wheel', 'motor', 'rope', 'balloon', 'weight', 'anchor', 'bomb'];
    let x = 200;
    for (const k of kinds) {
      api.placePart(k, x, 560, 0);
      x += 110;
      report.steps.push(`placed ${k}`);
    }
    const before = api.game.world.points.length;
    api.toggleRun();
    for (let i = 0; i < 120; i++) api.stepWorld(api.game.world, api.game.world.wheels || []);
    api.toggleRun();
    const after = api.game.world.points.length;
    report.pointsBefore = before;
    report.pointsAfter = after;
    report.sticks = api.game.world.sticks.length;
    report.balls = api.game.world.balls.length;
    report.wheels = (api.game.world.wheels || []).length;
    if (after < 10) throw new Error('too few points survived the sim');
    if (report.sticks < 10) throw new Error('too few sticks');
    if (report.wheels !== 2) throw new Error(`expected 2 wheels, got ${report.wheels}`);
    // erase one part, at its CURRENT position (parts fall while running)
    const n0 = api.game.parts.length;
    const beamPart = api.game.parts.find((p) => p.kind === 'beam');
    const cx = beamPart.points.reduce((s, p) => s + p.x, 0) / beamPart.points.length;
    const cy = beamPart.points.reduce((s, p) => s + p.y, 0) / beamPart.points.length;
    api.eraseAt(cx, cy);
    report.erased = n0 - api.game.parts.length === 1;
    // detonate the keg
    api.toggleRun();
    const keg = api.game.parts.find((p) => p.kind === 'bomb');
    const blown = keg ? api.detonateAt(keg.ball.x, keg.ball.y) : false;
    report.detonated = blown;
    for (let i = 0; i < 30; i++) api.stepWorld(api.game.world, api.game.world.wheels || []);
    api.toggleRun();
    if (!report.erased) throw new Error('erase did not remove a part');
    if (!blown) throw new Error('keg did not detonate');
    // level win path: bridge level, crate placed on far ledge
    api.loadLevel('bridge');
    const crate = api.game.world.crateBall;
    crate.x = 1000; crate.y = 610; crate.px = 1000; crate.py = 610;
    api.game.running = true;
    let win = null;
    for (let i = 0; i < 200; i++) {
      api.stepWorld(api.game.world, api.game.world.wheels || []);
      win = checkLevel(api.game.level, api.game.levelState) || win;
    }
    api.game.running = false;
    report.bridgeHold = api.game.levelState.holdTime;
    report.bridgeWin = win ? { stars: win.stars, reason: win.reason } : null;
    if (!win) throw new Error('bridge level did not register a win');
    report.levelCheckRan = true;
  } catch (e) {
    report.ok = false;
    report.errors.push(String(e && e.message ? e.message : e));
  }
  return report;
}
