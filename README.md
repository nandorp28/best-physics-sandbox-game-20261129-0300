# TUMBLEWORKS — a physics sandbox game

[![make.fun](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/nandorp28/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/nandorp28/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)

**TUMBLEWORKS** is an original 2D physics sandbox game: build with wood beams,
steel planks, wheels, motor wheels, ropes, balloons, lead weights, ground pins
and powder kegs, then run the machine and watch it move — or break.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). No network, no accounts, no build step.

- **Build:** pick a part in the toolbar (keys `1`–`9`), click the yard to place
  it. Parts snap to a 14px grid; press `R` to rotate the next part 15°.
  Overlapping parts fuse at shared joints, so beams, planks and pins join
  into real structures — bridges, towers, cars, catapults.
- **Connect:** drop a rope or balloon end near another part and it welds on.
  Pins nail a joint to the ground. Wheel hubs get an axle stick, so wheels
  keep spinning while the frame they carry follows.
- **Run:** press `Space` or ▶ RUN and watch it move. Pause any time to
  rebuild. `Eraser` (key `0`) refunds half a part's cost. Click a powder keg
  while running to blow it up.
- **Drag** a placed part to nudge it while paused.

## Goals beyond free play

Three challenge levels, each with a coin budget and a star rating (finish
cheap for three stars):

1. **Bridge the Gap** — span the ravine and get the supply crate onto the far
   ledge, held for 3 seconds.
2. **Launch the Payload** — land the crate on the high target shelf.
3. **Survive the Collapse** — keep the lantern crate safe through a boulder
   storm.

Plus **Free Build**: an open yard, no goal, just build.

## Under the hood

A verlet-point physics engine written for this game (`game/src/physics.js`:
points, sticks, gravity, ground and ball collision, explosions), with one
file per job:

| File | Job |
|---|---|
| `game/src/physics.js` | verlet engine: points, sticks, collisions, explosions |
| `game/src/parts.js` | part definitions, building, joint fusion, eraser |
| `game/src/levels.js` | challenge levels, win rules, star ratings |
| `game/src/render.js` | canvas drawing: sky, textured materials, crates, boulders |
| `game/src/effects.js` | dust, splinters, explosions, screen shake, floating text |
| `game/src/sound.js` | tiny WebAudio synth: place, snap, win, boom |
| `game/src/toolbar.js` | DOM toolbar, HUD, level picker, banners, help card |
| `game/src/input.js` | pointer/keyboard input, snap grid, ghost preview |
| `game/src/shots.js` | scripted demo scenes for screenshots + headless self-test |
| `game/src/main.js` | game state, frame loop, wiring |

Open `game/index.html?selftest=1` in a browser to run the headless self-test
(places every part, runs the sim, erases, detonates, wins the bridge level);
the result is written into the page as `#selftest`.

## Screenshots

- `1-cover.jpg` — a motor cart crossing a truss bridge as it sags
- `2-collapse.jpg` — boulders pile onto the shelter roof
- `3-toolbar.jpg` — free build: tower, motor car with trailer, rope bridge
- `4-goal.jpg` — the crate lands on the target shelf, three stars

## Hand-in

`main.ts` (Node 22, stdlib only) copies `game/` and `screenshots/` to
`/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `/output/dossier.json`
with `buildDossier` from `vendor/makefun-game.ts`.

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see `LICENSE`.
