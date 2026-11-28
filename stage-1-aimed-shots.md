# Free movement, stage 1: aimed shots, aim line and interact highlight

Tick a box when the step is implemented and verified.
Stage 1 of 5, before stage-2-portal-walking.md

## Goal and scope

When this stage is done, a portal shot in play flies exactly where the mouse aims, a faint aim line shows where it would stop, and a faint outline marks the tile the interact key acts on. This stage also clears the leftovers of the work already built: it re-records the bundle-size baseline, ignores the click that brings the game window back into focus, and brings every doc up to date with the free walking and the new Default controls.

The whole plan replaces the game's tile-by-tile movement with free movement: the subject walks anywhere while W/A/S/D are held, faces the mouse pointer, shoots portals where it aims with the mouse buttons and walks through portals continuously; the rules stay discrete, and the live game turns what the body does into the rules' existing actions.

## Out of scope

- Walking through portals (stage 2); until then a portal's wall is solid to the body.
- Arrow lanes, slides starting from the body and the walk-out from the body (stage 3).
- The controls legend's wording, the custom controls dialog's text and the crosshair cursor (stage 4).
- Removing `src/game/subject_turn.ts` and other dead code, the detail mixer pages, the performance pass (stage 5).
- Redesigning or re-checking campaign chambers, re-recording their solutions, fixing the solver: the author does this later, after play-testing.
- A click on the controls legend's heading keeps shooting (a bound mouse button counts anywhere in the window).
- The custom controls dialog's refusal stays as it is (see Decisions).
- The changelog (`src/services/changelog.ts`), the version number and the chamber notes in `docs/spoilers/`.

## Decisions

- **Free movement replaces grid movement game-wide**, campaign included. Chambers may become easier, unsolvable or broken; the author play-tests and fixes them later.
- **Only the subject leaves the grid.** Boxes rest on tiles, rays run along rows and columns, every element works per tile, and a shot at any angle opens its portal on the whole face of the wall tile it enters. Chamber files and element rules stay.
- **Aim cue:** a faint aim line from the gun to where a shot would stop now, with a small mark on that face; on a corner miss it ends at the corner point with no mark. It does not say whether the face takes a portal (no valid or invalid colouring). It shows only when a click would fire: hidden while carrying a box and while standing in a fizzler that is on.
- **Interact target:** the neighbour tile the aim points to, the aim snapped to four ways, shown with a faint outline. Box rules are unchanged; diagonal tiles are never targets. The outline shows only while a box is in reach on that tile, or while the subject carries a box.
- **Shots leave from the body's middle.** A shot passing exactly between two blocking tiles that touch at a corner is a miss; grazing one tile's corner passes; entering a wall exactly through its corner is a miss (already built in the rules).
- **On an arrow, shots fly the arrow's way** (the rules already do this for an aimed shot fired from an arrow tile).
- **The rules' four-way facing follows the aim**, snapped, so walking backwards while aiming forwards is allowed (already built).
- **Rays and buttons react to the tile under the body's middle**, as before (already built).
- **Bundle size:** re-record the baseline at the start of this stage (the growth so far is accepted) and again at the end of stage 5.
- **The first mouse press after the game window lost focus** only brings the window back and shoots nothing: a press is ignored when the page has no focus yet, or got it back within about 100 ms before the press, so it works whichever order Chrome sends the window's `focus` and the `mousedown` in. A window brought back by the keyboard (Alt+Tab) or a tab brought back through the tab strip still shoots on its first click.
- **Custom controls:** a portal still can't take a key that a move or interact holds while the portal is on a mouse button (the swap would hand that action a mouse button it can't take); the custom controls dialog already explains the refusal. No change.
- **Docs:** each stage fixes the lines its own work makes untrue; stage 5 sweeps for anything left.
- **Recorded solutions are not re-recorded:** they keep replaying, since no existing action's rules change.
- **No version bump and no changelog entry.**
- **Work on `main`**, no branch; commit only when the author asks.
- **Don't deploy** until the author says so: `npm run deploy` ships `main`, and until stage 2 most campaign chambers can't be finished.

## Facts checked in the code

Read on 2026-11-28 at commit `d795f6a`. Line numbers drift; re-check before editing.

**Already built (rules):**
- `src/game/rules/aimed_shot.ts`: `AimedShot = {shot, x, y, angle}` (origin in tiles, row 0 at the bottom; angle in radians counter-clockwise from right), `RulesAction = Action | AimedShot`, `isAimedShot`, `parseRulesAction` (solution files accept the object form), `describeAction`.
- `src/game/rules/shot_trace.ts`: `traceShot(chamber, stops, x, y, angle)` returns `ShotTrace {kind: 'face' | 'corner', x, y, side, travel, hitX, hitY}`: the tile that stopped it, the side entered, the way it crossed into it, and the exact hit point (the corner point for a corner miss).
- `src/game/rules/step.ts`: `step` takes a `RulesAction`; exported `traceAimedShot(state, x, y, angle)` clamps the origin into the subject's tile (a millionth of a tile inside) and, on a one-way tile (an arrow), traces the straight shot from the tile's middle along the facing. The private `shootAimed` plays it with the same refusals as the straight shot.
- `src/game/direction.ts`: `AIM_ANGLES` (each way's angle in the chamber, counter-clockwise from right).
- Checks: `scripts/check_replays.ts` plays aimed shots on completed chambers and checks on every state of every recorded solution and behaviour fixture that a shot aimed from the tile's middle along the facing equals the straight shot; `scripts/random_walk.ts` adds a walk with aimed shots (a fifth of the steps). Ten fixtures named `aimed_*` / `no_aimed_shot_from_inside_fizzler` in `scripts/fixtures/fixtures.ts`; `docs/elements.md` "Shoot blue or orange" and change #23 `shots_at_any_angle` describe the rule.

**Already built (live game, `src/game/`):**
- `input.ts`: move keys count while held (first keydown, repeats ignored, keyup, cleared on window `blur`, page hidden and `reset()`); portals and interact are queued presses; `pointer` holds the last `pointermove` / `mousedown` place. `frame_input.ts` and `actionOfPress` were removed.
- `tile_gate.ts`: `TileGate(chamber, state)` reads the 3 by 3 tiles around the subject's tile: a side neighbour is open exactly when the rules' plain move that way takes the subject off its tile (the step is run and thrown away); a diagonal is solid only when nothing could walk onto it; every wall is solid, portal faces included. `PLAIN_MOVES` maps each way to its plain move.
- `subject_body.ts`: `SubjectBody` (radius 0.3, speed 4 tiles per second, a tile turning solid under its edge pushes it out at 2 tiles per second), `move(dx, dy, seconds, gate)` returns `{moved, pressedInto}`.
- `pointer_aim.ts`: `PointerAim` maps the pointer onto the canvas (which is exactly the chamber) and gives `angle` and the snapped `way` (5° past the halfway mark before switching; the angle holds while the pointer is within 0.1 tile of the body's middle). `angleBetween` is exported.
- `subject_aim.ts`: `SubjectAim.angleAt(aimAngle, heldWay, time, reducedMotion)` gives the drawn angle: the aim's, or eased onto an arrow's way.
- `level.ts`: each frame `update` → `updateBody` (aim, move the body, react to light barriers it presses into, `followBody` plays a plain move for each tile edge the body's middle crossed, columns first, `turnToAim` plays a turn when the facing differs from the snapped aim) → one queued press (`'blue'`, `'orange'` or `'interact'`, the straight shot along the snapped facing). A step after which the game is paused (a hint) ends the frame's play. Only slides and walk-outs start the step animation; walking isn't drawn as a step. `applyStep` treats a press as a shot only when the action is `'blue'` or `'orange'` (around line 793) and passes that colour to `playStep`.
- Effects that still recompute where a shot stopped from the subject's tile and facing: `miss_ripple.ts` (around lines 140–141), `fizzler_splashes.ts` (around lines 47 and 58), `light_barrier_reactions.ts` `startShot` (around line 54); `fizzler_flashes.ts` (around line 44) flashes from the subject's tile. They are started from `Level.playStep` (around lines 999–1001).
- `renderer.ts`: `render(state, transition, time, fizzle, changes, ripple, fall, openings, subject, returns, particles, flashes, reactions, splashes)`, positional; the ninth argument is `SubjectPlacement {x, y, angle}` (body middle, chamber angle). Layers come from `src/game/rules/draw_layer.ts` (floor, floorMarks, structure, blockers, portals, fixtures, items, subject, fields); glows, particles, fizzle, flights and ripple are drawn last.
- `palette.ts`: `PALETTE` holds only colours drawn by code, all `rgba()`.
- `eslint.config.js`: the rules and solver blocks ban `subject_aim`, `subject_body`, `tile_gate` and `pointer_aim` (and still `subject_turn`). `AGENTS.md`'s copy of that list doesn't name the four new ones yet.

**Controls (built):** `src/game/key_bindings.ts` `DEFAULT_BINDINGS`: `KeyW`, `KeyA`, `KeyS`, `KeyD`, `MouseLeft` (blue), `MouseRight` (orange), `Space`. `src/services/key_bindings.ts`: layout ids `default` and `custom`; any other stored id (the retired `arrow-keys`, `wasd-mouse`) falls back to Default. `src/services/analytics.ts` still sends `default`.

**Bundle:** JS 443,467 bytes against a baseline of 396,468 (+11.9%), so `npm run bundle:check`, and with it `npm run verify` and `npm run deploy`, fail. Before the free-movement work it was +9.8%.

**Docs still describing the old movement or keys** (sections, with lines read at an earlier commit; re-check): `AGENTS.md` line 3 ("keyboard-driven"), the "Game/Vue boundary" rule (presses as turns, one action per frame, the ban list), "Keyboard ownership" ("the pointer's movement is ignored"), "Desktop only" (the mouse is now required); `docs/interface.md` Home menu (Controls row, about line 46), Chamber screen (clock start about 56, hints 60–62), Keys (about 98–104), Saved data (layout ids, about 151–155), Analytics (about 175, 180); `docs/elements.md` "Move or turn" (the game's presses, about line 96), "Interact" (about 135–136), change #6 `one_action_per_step`; `docs/sprites.md` "Turning" (about 54–68), "Steps" (about 303–319), "The subject" (about 321–338), the rays' end at the subject; `docs/game_summary.md` "Turn by turn" (about 11–15), "The subject" (19–21), "Other details" (125), "Screens" (149–150); `docs/performance.md` (about 15, 21, 40: frames now drawn while moving and aiming); `docs/hints.md` decisions 8, 9, 15, 28, the hints table and "how to add a hint" step 1; `docs/campaign.md` (about 9, 33, 51, 71, 95, 111, 143–144, 158, 162, 200); `docs/level_design.md` guidelines 4, 24, 26, 29, 38, 66, 86; `README.md` (about 9–11).

## What the user sees

1. The game opens as before; Default controls are W/A/S/D to walk, the mouse to aim, left click for blue, right click for orange, Space to interact.
2. A faint line runs from the subject's gun to the spot on a wall (or a closed door, a fizzler that is on) where a shot would stop now, with a small mark across that face; it turns with the mouse.
3. A left click opens the blue portal on that exact face, at any angle; a miss ripples at the point the line ends; a shot squeezed through a corner misses.
4. Standing on an arrow, the line and the shots always go the arrow's way.
5. Facing a box (the aim within 45° of it), a faint outline marks its tile; carrying a box, the outline marks where Space would put it down.
6. Switching to another window and clicking back into the game shoots nothing; the next click does.

## Phase 1 — Baseline and the focus click

The full check passes again, and the click that refocuses the window is ignored.

- [x] **Re-record the bundle baseline.** Run `npm run bundle:baseline` (it builds and writes `scripts/bundle_baseline.json`). Check: `npm run bundle:check` passes.
- [x] **Ignore the click that brings the window back.** In `src/game/input.ts`, a mouse press that comes while the page has no focus (`document.hasFocus()` false), or within about 100 ms after the window's `focus` event, records the pointer but queues no press (and doesn't count for the clock). Check (the Chrome tool can't move real window focus, so simulate it): dispatch a window `focus` then click at once: no portal, clock unchanged; click again after half a second: it shoots; with `document.hasFocus` replaced by a function returning false, a click shoots nothing. The author then switches to another window and clicks back on the chamber by hand: no portal; a second click shoots.
- [x] **Docs for the focus click.** `docs/interface.md` "Keys" and `AGENTS.md` "Keyboard ownership" say the refocusing click doesn't play.
- [x] **Verify.** `npm run lint:fix`, then `npm run build`, then `npm run verify`; the simulated browser check above, and the author's check by hand.

## Phase 2 — Docs for what is already built

Every doc describes free walking, the pointer aim and the new Default controls.

- [x] **`AGENTS.md`.** Line 3 (keyboard and mouse, the subject walks freely); "Game/Vue boundary" (held move keys and the pointer; each frame the level moves the body, plays a plain move per tile edge crossed and a turn when the aim's snapped way changes, then one press, a portal or interact; `onStep` after each of those steps; a step that pauses ends the frame's play; it draws when the body moves or the aim turns; `moves` unchanged in meaning); the rules ban list (add `subject_aim`, `subject_body`, `tile_gate`, `pointer_aim`); "Keyboard ownership" (the pointer aims, held keys, cleared on blur); "Desktop only" (a mouse is required).
- [x] **`docs/interface.md`.** Keys (Default layout, held move keys, the pointer, which keys' browser defaults are suppressed, the right button's menu), Home menu's Controls row, Chamber screen (the clock starts on the first move key, shot or interact; tile hints fire when the body's middle enters the tile), Saved data (layout ids `default` and `custom`, other ids fall back to Default), Analytics (layout names).
- [x] **`docs/elements.md`.** "Move or turn": the game plays plain moves for the tile edges the body crosses and turns to follow the aim, while recorded solutions, fixtures and the solver play the actions directly; "Interact": the facing follows the snapped aim; rays (about line 176): the tile under the body's middle is the one that cuts a ray; change #6 `one_action_per_step`: the rules still take one action per step, while the game may take several steps in a frame; change #19 `box_blocks_its_tile` (walking into a box no longer turns the subject in play).
- [x] **`docs/sprites.md`.** "Turning" (the drawn angle follows the aim, easing onto an arrow's way; `SubjectAim`), "Steps" (walking isn't drawn as a step; only slides and the walk-out are), "The subject" (drawn at the body's middle at any angle), rays stopped by the subject end at the body's edge, a carried box breaks up from the subject's hands, a light barrier reacts when the body presses into it.
- [x] **`docs/game_summary.md` (every section about movement, the subject, the controls and the chambers' progress, about lines 11–21, 52, 81–82, 125, 134, 149–150), `docs/performance.md`, `docs/hints.md` (also about line 143 and the notes for building, about 157–158), `docs/level_design.md` (guidelines about turning and moving tile by tile: 4, 24, 26, 29, 38, 66, 86), `docs/campaign.md` (say plainly the chambers were designed for grid movement and await the author's play-test and redesign; decision 3, rules frozen, notes the movement change), `README.md`.** Fix each line now untrue; add `Must`/`Should` guidelines to `docs/level_design.md` for what free walking teaches: a one-tile corridor fits the body; a tile hint fires when the body's middle enters its tile.
- [x] **Verify.** Search the repo (`docs/`, `AGENTS.md`, `README.md`, `todo/`) for `press again`, `Face that way`, `turn action`, `a move key press`, `pointer's movement`, `glides from tile`, `one action per frame`, `arrow keys`, `arrow-keys`: each hit fixed or still true (the legend's own text in `src/components/chamber_legend.vue` waits for stage 4).

## Phase 3 — Shots at any angle in play

A click shoots where the mouse aims, and every effect is drawn where the rules stopped the shot.

- [x] **Play the aimed shot.** In `src/game/level.ts`, a portal press plays `{shot, x: body.x, y: body.y, angle: aim.angle}`; keep the trace of that shot (`traceAimedShot` on the state before the step) for the effects. In `applyStep`, an aimed shot counts as a shot (`isAimedShot(action)`), passing `action.shot` as the colour, so a miss plays the shot sound and ripples, and a refusal while carrying stays the error sound. Check: a click opens the portal on the face the line hits.
- [x] **Effects take the trace.** `src/game/miss_ripple.ts`, `src/game/fizzler_splashes.ts` and `src/game/light_barrier_reactions.ts` (`startShot`) take the trace (stop tile, side entered, travel way, hit point) instead of recomputing from the tile and facing; a corner miss ripples at the corner point. `src/game/fizzler_flashes.ts` keeps flashing from the subject's tile if that is still right. Check: a miss into a light barrier, a fizzler that is on and a plain wall each react at the hit point.
- [x] **Docs for shots in play.** `docs/elements.md` (the game plays the aimed shot; the straight shot is what recorded solutions, fixtures and the solver play; change #11 `no_shot_while_carrying`, whose note about turning away to put the box down and back to shoot no longer holds in play), `docs/sprites.md` "Miss", "Splash", "Light barrier reaction" (drawn at the hit point), `docs/game_summary.md` "Portals" and "Rays", `docs/solver.md` (it models only straight shots and tile moves: its unsolvable verdicts and fewest counts ignore angled shots), `docs/solving_by_hand.md` (about lines 160 and 204–206, "3. Map the sightlines", "Leapfrog", "Facing without turning", the worked example), `docs/level_design.md` (guidelines 31, 40, 54, 87, 98, 118, 120, 123, the five facts #3, Patterns › Portals #3, #9–#11, States to avoid; add `Must`/`Should` guidelines: a wall face is reachable from anywhere with a clear line, so restrict unwanted faces with walls that refuse portals; avoid shots that need a shallow, pixel-precise angle; arrows still fix the shot's way), `todo/creator_platform.md` (decision 2, A2.5, A3.6, A3.9, A3.10, A4.2, and about lines 72 and 78).
- [ ] **Verify.** `npm run lint:fix`, `npm run build`, `npm run verify`; browser: diagonal shots onto every side of a wall; the corner squeeze misses; a shot from an arrow goes its way; a shot while carrying is refused with the error sound; inside a fizzler that is on, a click does nothing; Download solution after angled shots is accepted.

## Phase 4 — Aim line and interact outline

The aim line and the interact outline are drawn, cheaply.

- [x] **Mixer page first.** Before writing anything into the game, build a mixer page in the scratchpad (with the `frontend-design` skill, following the author's artifact rules: Copy and Load, labelled options) that draws Playground 1 and Chamber 1 with the game's renderer at play size, with the aim line, its mark and the outline: sliders for their strength, width and the mark's size, and the outline's placement as options (painted over the box, under the subject; or corner brackets just outside the box's edge), since the box sprite may cover an outline drawn under it. The author picks; nothing in the repo changes until then. Published round 1: https://claude.ai/artifact/M1Pk9C8D9YivApQhAL2Wua (built in the scratchpad from the game's own renderer and rules). The author picked `aim-cues line=white,0.5,1.5 mark=14,2.5 outline=A,0.5,2` (sizes in px at a 56 px tile; the outline takes the line's colour).
- [x] **Colours.** `src/game/palette.ts`: `aimLine`, `aimMark`, `interactOutline`, each `rgba()`, as picked on the mixer page. Note them in `docs/sprites.md`'s palette list and in `AGENTS.md`'s palette sentence as colours with no CSS token, and give the mixer page's link in `docs/sprites.md`, as the light barrier band's section does.
- [x] **Aim line.** New `src/game/aim_line.ts` (one class or functions per the TypeScript rules in `AGENTS.md`): a thin faint line from the gun (the body's middle plus the gun's offset along the drawn angle, measured from the `subject_holding_gun` sprite) to the trace's hit point, and a small mark across that face; on a corner miss the line ends at the corner point with no mark. Hidden while carrying a box, while standing in a fizzler that is on (export a read-only check from `src/game/rules/step.ts`, as `canInteract` is, so the line follows the rules' own test for whether a shot leaves), while a slide is drawn, while paused and once completed. On an arrow it follows the arrow's way (`traceAimedShot` already does).
- [x] **Interact outline.** New `src/game/interact_target.ts`: a faint outline of the neighbour tile the snapped aim points to, shown while a box is in reach there (the exported `canInteract` / `canInteractInPlace`, so a switch underfoot shows none) or while carrying a box (where `putDownTile` would put it, or the faced tile when it can't).
- [x] **Draw them.** `src/game/renderer.ts`: the outline where the mixer page's pick puts it, the aim line after the fields and before the glows and effects; new arguments go at the end of `render`, so `chamber_preview.ts` and the dev gallery keep calling `render(state)`.
- [x] **Lint bans and docs.** Add `aim_line` and `interact_target` to both ban lists in `eslint.config.js` and to `AGENTS.md`'s list; add sections for the aim line and the interact outline to `docs/sprites.md`; `docs/interface.md` "Chamber screen" mentions both.
- [x] **Verify.** `npm run lint:fix`, `npm run build`, `npm run verify`; browser: the line follows the pointer and ends where the portal opens; it ends unmarked at a corner it would squeeze through; it hides while carrying, inside a fizzler that is on and during a slide; the outline shows facing a box and while carrying; frames stay at 60 per second while the pointer moves (the frame stats in the bottom left in development), or cache the trace per state and angle.

## Phase 5 — Stage check

The stage is reviewed and handed to the author.

- [x] **Review.** Run the `delta-review` skill on every file this stage changed; re-run the targeted checks after any fix it applies.
- [x] **Verify.** `npm run verify` passes; a muted browser pass over Playground 1 and Chambers 1 and 3 covering the cases in Tests; tell the author what was and wasn't tested.

## Tests

The project has no test suite by design: the checks are TypeScript, the lint rules and the engine checks.

- After each code change: `npm run lint:fix`, fix what's left, `npm run build`.
- `npm run verify`: lint, build, bundle check, assets check, `smoke:engine`, `replay:check` (recorded solutions, fixtures, the aimed-shot equivalence check), `solver:check`, `random:walk`, `chamber:check`.
- Browser (Chrome tool, when connected): run `npm run dev -- --port 5199 --strictPort` in the background (that port keeps the test's saved progress apart from the usual dev port's), open a new tab at `http://localhost:5199/playground/1` or `/chamber/N` (N is the play position), and after every page load, before pressing Start, mute it with `const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { this.muted = true; return play.call(this) }`. Press Start once loading has finished. Hold a key by dispatching `keydown` on `window` with its `code` (`KeyD`) and later a `keyup`; move the pointer by dispatching `pointermove` on `window` with `clientX` and `clientY`; real clicks come from the tool. The canvas is exactly the chamber: `document.querySelector('canvas').getBoundingClientRect()` maps tiles to the page, row 0 at the bottom. To check Download solution without saving a file, replace `HTMLAnchorElement.prototype.click` with a function that fetches `this.href` into a page variable. Close the tab and stop the server afterwards.
- Cases to check in this stage: a shot exactly at 45° from a tile's middle follows the corner rule the same way the aim line shows it; a shot along a row from the tile's middle matches the old straight shot; a shot from inside a fizzler that is on does nothing, a shot while carrying is refused; a right click shoots orange and opens no browser menu; a click on the legend's heading shoots and selects no text; the walking cases not yet checked in a browser: two solid tiles touching at a corner can't be squeezed through diagonally, the body's middle crossing a column and a row edge in one frame plays two moves, columns first, a door closing on the body's edge pushes it out, the pointer right over the subject keeps the angle.
- Never tell the author a campaign chamber's layout, key move or route (`docs/spoilers/`).

## Risks

- **Puzzle balance:** angled shots reach wall faces that used to need a matching row or column, so many chambers get easier or gain routes nobody intended. Expected; the author redesigns later.
- **Aim line cost:** tracing every frame the pointer moves could cost frame time on large chambers; watch the frame stats on Playground 1 and Chamber 29, and cache the trace per state and angle if needed.
- **Focus click detection:** the rule covers both event orders, but the 100 ms is a guess; if a slow machine sends the `focus` longer before the `mousedown`, the refocusing click shoots. The author's check by hand settles it; widen the window if needed.
- **Docs drift:** many docs mention turning; the phrase search in phase 2 is the safety net, and stage 5 sweeps again.
- **Unverified:** on macOS, a move key released while Cmd is held may send no keyup, leaving the subject walking until the window loses focus. Check on a Mac when one is available.

## Done when

- [x] `npm run verify` passes, the bundle check included.
- [x] A refocusing click shoots nothing; the next click shoots.
- [x] Shots open portals on the face the aim line hits, at any angle; misses ripple at the hit point.
- [x] The aim line and the interact outline show and hide as described.
- [ ] Download solution after angled shots is accepted. Waits for stage 2: no chamber can be finished until the body walks through portals; stage 5's checks cover it.
- [x] No doc line describes turning on a key press, the old Default keys or straight-only shots in play.
- [x] The `delta-review` skill ran on the stage's files.
