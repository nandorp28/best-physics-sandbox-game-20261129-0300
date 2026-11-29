/**
 * levels.js — TUMBLEWORKS goals beyond free play.
 *
 * One job: describe each challenge (terrain, starting props, win rule, star
 * rule) and judge whether the player has won it. The physics and the
 * rendering never look at levels; main.js asks `checkLevel` every second.
 */

export const LEVELS = [
  {
    id: 'free',
    name: 'Free Build',
    tagline: 'An open yard. Build anything, break everything.',
    goal: 'No goal — just build. Try a tower, a car, a flying machine.',
    budget: 999,
    ground: [
      { x0: -200, x1: 1400, y: 640 },
    ],
    props: [],
    hints: ['Drag parts from the toolbar onto the yard.', 'Press SPACE to run or pause the machine.', 'Click a powder keg to light it.'],
  },
  {
    id: 'bridge',
    name: 'Bridge the Gap',
    tagline: 'A crate must cross the ravine. Build it a road.',
    goal: 'Get the supply crate onto the far ledge and keep it there for 3 seconds.',
    budget: 120,
    ground: [
      { x0: -200, x1: 420, y: 640 },
      { x0: 780, x1: 1400, y: 640 },
    ],
    props: [
      { kind: 'crate', x: 150, y: 600, r: 16 }, // the payload, a heavy ball
      { kind: 'flag', x: 980, y: 640, label: 'DROP ZONE' },
    ],
    hints: ['Pins anchor your bridge to the cliff edges.', 'Steel planks hold more than wood — but cost more.', 'Triangles are strong. Squares wobble.'],
  },
  {
    id: 'launch',
    name: 'Launch the Payload',
    tagline: 'The high shelf is out of reach. Throw something at it.',
    goal: 'Land the crate on the high shelf (the green platform) and hold it 3 seconds.',
    budget: 140,
    ground: [
      { x0: -200, x1: 1400, y: 640 },
    ],
    props: [
      { kind: 'crate', x: 180, y: 600, r: 16 },
      { kind: 'shelf', x: 880, y: 430, w: 170, h: 14 },
      { kind: 'target', x: 965, y: 400, r: 26 },
      { kind: 'flag', x: 1060, y: 430, label: 'TARGET SHELF' },
    ],
    hints: ['Balloons lift. Motors push. Kegs throw.', 'A catapult is a beam, a pin and a keg.', 'The crate is heavy — give it a ramp, not a prayer.'],
  },
  {
    id: 'shelter',
    name: 'Survive the Collapse',
    tagline: 'Boulders are coming. Keep the lantern crate safe.',
    goal: 'Protect the lantern crate: after the boulder storm, it must still sit above the ground line, uncrushed, for 3 seconds.',
    budget: 150,
    ground: [
      { x0: -200, x1: 1400, y: 640 },
    ],
    props: [
      { kind: 'crate', x: 640, y: 600, r: 16, lantern: true },
      { kind: 'flag', x: 640, y: 640, label: 'KEEP IT SAFE' },
    ],
    storm: { count: 7, delay: 90, gap: 55, xMin: 480, xMax: 820, rMin: 18, rMax: 30 },
    hints: ['A roof of steel over the crate works wonders.', 'Pins make a shelter that cannot slide away.', 'Balloons can catch a boulder — briefly.'],
  },
];

/**
 * Judge a level. `state` carries the live world; returns null while the
 * level is unfinished, or { won, stars, reason } once decided.
 * - won: the goal held for 3 seconds
 * - stars: 3 when the player spent under 60% of budget, 2 under 85%, else 1
 */
export function checkLevel(level, state) {
  if (level.id === 'free') return null;
  const crate = state.crate;
  if (!crate) return null;

  let inside = false;
  let reason = '';
  if (level.id === 'bridge') {
    inside = crate.x > 800 && crate.x < 1180 && crate.y > 560 && crate.y < 640;
    reason = 'Crate on the far ledge';
  } else if (level.id === 'launch') {
    inside = crate.x > 880 && crate.x < 1050 && crate.y > 360 && crate.y < 432;
    reason = 'Crate on the target shelf';
  } else if (level.id === 'shelter') {
    // storm must be over, crate must still be whole and off the dirt
    const stormDone = state.stormDone;
    const safe = crate.y < 628 && crate.x > 480 && crate.x < 800;
    inside = stormDone && safe;
    reason = stormDone ? 'Lantern crate survived the storm' : 'Waiting for the boulder storm…';
  }

  if (!inside) {
    state.holdTime = 0;
    return null;
  }
  state.holdTime = (state.holdTime || 0) + 1;
  if (state.holdTime < 180) return null; // 3 seconds at 60 steps/s

  const spent = state.spent || 0;
  const frac = spent / level.budget;
  const stars = frac <= 0.6 ? 3 : frac <= 0.85 ? 2 : 1;
  return { won: true, stars, reason, spent };
}

/** Star thresholds, shown on the level card so the player can aim. */
export function starLine(level) {
  return `★★★ under ${Math.floor(level.budget * 0.6)} coins · ★★ under ${Math.floor(level.budget * 0.85)} · ★ any finish`;
}

/** Short result text for the win banner. */
export function winText(result, level) {
  const stars = '★'.repeat(result.stars) + '☆'.repeat(3 - result.stars);
  return `${stars}  ${result.reason} — ${result.spent} of ${level.budget} coins spent.`;
}
