/**
 * toolbar.js — TUMBLEWORKS build toolbar + HUD.
 *
 * One job: the DOM chrome around the canvas — the part buttons (with cost
 * and hotkey), the level picker, the run/pause/clear controls, the coin
 * budget meter, the goal banner and the win banner. It never touches the
 * physics; main.js hands it callbacks and reads its state.
 */

import { PART_DEFS, PART_ORDER } from './parts.js';

/** Small inline icons, drawn as text glyphs so no image files are needed. */
const ICONS = {
  beam: '▬', plank: '▭', wheel: '◉', motor: '⚙', rope: '〰',
  balloon: '◯', weight: '⬛', anchor: '⚓', bomb: '✹',
};

export function buildToolbar(root, hooks) {
  const bar = document.createElement('div');
  bar.id = 'toolbar';
  bar.className = 'toolbar';

  const buttons = {};
  for (const kind of PART_ORDER) {
    const def = PART_DEFS[kind];
    const b = document.createElement('button');
    b.className = 'tool';
    b.dataset.kind = kind;
    b.title = `${def.name} — ${def.blurb} (${def.cost} coins, key ${def.key})`;
    b.innerHTML = `<span class="icon">${ICONS[kind] || '•'}</span>` +
      `<span class="tname">${def.name}</span>` +
      `<span class="tcost">${def.cost}c · ${def.key}</span>`;
    b.addEventListener('click', () => hooks.onSelectTool(kind));
    bar.appendChild(b);
    buttons[kind] = b;
  }

  // eraser tool
  const erase = document.createElement('button');
  erase.className = 'tool erase';
  erase.dataset.kind = 'erase';
  erase.title = 'Eraser — click a part to remove it and refund half its cost (key 0)';
  erase.innerHTML = `<span class="icon">⌫</span><span class="tname">Eraser</span><span class="tcost">refund · 0</span>`;
  erase.addEventListener('click', () => hooks.onSelectTool('erase'));
  bar.appendChild(erase);
  buttons.erase = erase;

  root.appendChild(bar);
  return { bar, buttons };
}

export function buildHud(root, hooks) {
  const hud = document.createElement('div');
  hud.id = 'hud';
  hud.className = 'hud';
  hud.innerHTML = `
    <div class="hud-left">
      <div class="logo">TUMBLE<span>WORKS</span></div>
      <div class="level-name" id="levelName">Free Build</div>
    </div>
    <div class="hud-mid">
      <div class="goal" id="goalText"></div>
      <div class="hint" id="hintText"></div>
    </div>
    <div class="hud-right">
      <div class="coins" id="coinBox"><span class="coin-dot">●</span> <b id="coinLeft">999</b> / <span id="coinTotal">999</span> coins</div>
      <div class="sim" id="simState">⏸ BUILDING</div>
    </div>`;
  root.appendChild(hud);

  const controls = document.createElement('div');
  controls.className = 'controls';
  controls.innerHTML = `
    <button id="btnRun" class="ctl run">▶ RUN (Space)</button>
    <button id="btnClear" class="ctl">↺ Clear build</button>
    <button id="btnRotate" class="ctl">⟳ Rotate (R)</button>
    <button id="btnSound" class="ctl">♪ Sound on</button>
    <select id="levelPick" class="ctl" title="Pick a challenge"></select>
    <button id="btnHelp" class="ctl">? How to play</button>`;
  root.appendChild(controls);

  controls.querySelector('#btnRun').addEventListener('click', hooks.onToggleRun);
  controls.querySelector('#btnClear').addEventListener('click', hooks.onClear);
  controls.querySelector('#btnRotate').addEventListener('click', hooks.onRotate);
  controls.querySelector('#btnSound').addEventListener('click', hooks.onToggleSound);
  controls.querySelector('#btnHelp').addEventListener('click', hooks.onHelp);
  controls.querySelector('#levelPick').addEventListener('change', (e) => hooks.onLevel(e.target.value));

  const banner = document.createElement('div');
  banner.id = 'banner';
  banner.className = 'banner hidden';
  root.appendChild(banner);

  const help = document.createElement('div');
  help.id = 'helpCard';
  help.className = 'help hidden';
  help.innerHTML = `
    <h2>How to play TUMBLEWORKS</h2>
    <p><b>Build:</b> pick a part in the toolbar (keys 1–9), click the yard to place it.
    Parts snap to a 14px grid. Press <b>R</b> to rotate the next part 15°.</p>
    <p><b>Connect:</b> drop a rope or balloon end near another part and it welds on.
    Pins nail a joint to the ground.</p>
    <p><b>Run:</b> press <b>Space</b> or ▶ RUN and watch it move. Pause any time to
    rebuild. <b>Erase</b> (key 0) refunds half a part's cost.</p>
    <p><b>Win:</b> each challenge has a goal and a coin budget — finish cheap for
    three stars. Click a powder keg while running to blow it up.</p>
    <p><b>Drag</b> a placed part to nudge it while paused. <b>Scroll</b> zooms nothing —
    the whole yard fits on one screen by design.</p>
    <button id="helpClose">Got it — build something</button>`;
  root.appendChild(help);
  help.querySelector('#helpClose').addEventListener('click', () => help.classList.add('hidden'));

  return {
    hud, controls, banner, help,
    levelName: hud.querySelector('#levelName'),
    goalText: hud.querySelector('#goalText'),
    hintText: hud.querySelector('#hintText'),
    coinLeft: hud.querySelector('#coinLeft'),
    coinTotal: hud.querySelector('#coinTotal'),
    simState: hud.querySelector('#simState'),
    btnRun: controls.querySelector('#btnRun'),
    btnSound: controls.querySelector('#btnSound'),
    levelPick: controls.querySelector('#levelPick'),
  };
}

/** Highlight the selected tool button; dim tools the player cannot afford. */
export function refreshToolbar(buttons, selected, coinsLeft) {
  for (const [kind, b] of Object.entries(buttons)) {
    b.classList.toggle('selected', kind === selected);
    const def = PART_DEFS[kind];
    if (def) b.classList.toggle('poor', def.cost > coinsLeft);
  }
}

export function setLevelOptions(pick, levels, currentId) {
  pick.innerHTML = '';
  for (const lv of levels) {
    const o = document.createElement('option');
    o.value = lv.id;
    o.textContent = `${lv.name} — ${lv.budget === 999 ? '∞' : lv.budget + ' coins'}`;
    if (lv.id === currentId) o.selected = true;
    pick.appendChild(o);
  }
}

export function showBanner(banner, html, kind = 'win') {
  banner.className = `banner ${kind}`;
  banner.innerHTML = html;
}

export function hideBanner(banner) {
  banner.className = 'banner hidden';
  banner.innerHTML = '';
}
