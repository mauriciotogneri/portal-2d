# Free movement, stage 5: cleanup, performance and final checks

Tick a box when the step is implemented and verified.
Stage 5 of 5, after stage-4-controls-screen.md

## Goal and scope

When this stage is done, the code the old turn-by-turn movement needed is gone, the development pages (the sprite gallery and the detail mixer) work again, the game holds 60 frames per second while walking, aiming, crossing portals and sliding, no doc describes the old movement, the bundle-size baseline is re-recorded, and the whole change has had a final review and browser pass.

The whole plan replaces the game's tile-by-tile movement with free movement: the subject walks anywhere while W/A/S/D are held, faces the mouse pointer, shoots portals where it aims with the mouse buttons and walks through portals continuously; the rules stay discrete, and the live game turns what the body does into the rules' existing actions.

## Out of scope

- Redesigning or re-checking campaign chambers, re-recording their solutions and fixing the solver: the author does this after play-testing.
- New behaviour: this stage only removes, fixes, measures and checks.
- The changelog, the version number and the chamber notes in `docs/spoilers/`.
- Deploying: the author decides when.

## Decisions

- **Free movement replaces grid movement game-wide;** chambers may break; the solver keeps modelling straight shots and tile moves, and its verdicts no longer describe what a player can do.
- **Bundle size:** re-record the baseline at the end of this stage (the growth is accepted).
- **Docs:** each stage fixed the lines its own work made untrue; this stage sweeps for anything left.
- **Recorded solutions are not re-recorded;** they keep replaying.
- **No version bump and no changelog entry.**
- **Work on `main`**, no branch; commit only when the author asks.
- **When done, ask the author whether to delete the five stage files;** what lasts belongs in `docs/`.
- **Performance is measured in live play** with the chamber screen's performance view, driving each case from the browser tool, since the render profile only redraws Playground 4's settled start with no effects; the render profile is also run once again as the still baseline (author, 2026-11-29).
- **The detail mixer's missed-shot ripple is fixed too:** stage 1 made the ripple take the shot's traced path, so the mixer traces the recorded straight shot from the tile's middle along the facing, which the replay check proves gives the same step (author, 2026-11-29).
- **The detail mixer draws plain steps as jumps:** nothing replaces the one-tile glide; the subject is drawn on its tile after each step, turns snap, and slides and walk-outs still animate, since the mixers are records of past choices (author, 2026-11-29).
- **Stage 1's two open boxes** (Download solution after angled shots) are ticked once case 27 passes, so every stage file is complete before the author decides on deleting them (author, 2026-11-29).

## Facts checked in the code

Read on 2026-11-28 at commit `d795f6a`, before stages 1 to 4; re-check, since they change most of these files.

- **Dead code after the earlier stages:** `src/game/subject_turn.ts` (`SubjectTurn`, the old turning drawn on a clock) is no longer used by the game; it is still imported by `tools/detail_mixer/engine/entry.ts` and still named in both ban lists in `eslint.config.js` and in `AGENTS.md`. Other leftovers to look for: press-to-turn handling and unused exports in `src/game/level.ts`, `src/game/step_animation.ts`, `src/game/subject_pose.ts` (`crossingPose` if stage 2 replaced it for walking but slides still use it — keep what slides use), `src/game/rules/action.ts` (keep every rules action; `MOVEMENTS` is used by the rules and the solver).
- **Development pages:** `src/dev/gallery_layouts.ts` (about lines 313–334) and `src/dev/sprite_gallery.ts` (about 359, 409) build states with rules actions and call `renderer.render(state)`; `src/dev/render_profile.ts` calls `renderer.render(state, null, frameTime)`.
- **Detail mixer** (`tools/detail_mixer/`, never shipped, not linted or type-checked; its `README.md` explains how to build and open it): `engine/entry.ts` imports `SubjectTurn`, keeps `new SubjectTurn()` (about line 377) and passes it as the ninth argument of `renderer.render` (about line 491), where the renderer now expects the subject's placement `{x, y, angle}` or null; it also uses `StepAnimation` (about lines 56, 370–491) for plain one-tile steps, whose glide stage 3 removes. Until fixed, its replay preview draws the subject at the canvas's corner and drops the last run of a ray the subject stops.
- **Performance:** `docs/performance.md` explains the render profile (`src/dev/render_profile.ts`) and the 60 fps checks. The rays' glow is painted on its own layer, kept while the rays' runs stay the same (`rayGlowOf` in `src/game/renderer.ts`); since a ray stopped by the subject ends at the body's edge, the glow is painted again on every frame the body moves inside a ray.
- **Bundle:** `npm run bundle:baseline` builds and records `scripts/bundle_baseline.json`; the check fails when a kind grows by more than both 10% and 10 KB.

Re-checked on 2026-11-29 at commit `a0be40e`, after stages 1 to 4:

- `src/game/subject_turn.ts` is used only by the detail mixer; `SubjectPose.portalsAhead` (`src/game/subject_pose.ts`) is read only by it, so it goes too. `src/game/step_animation.ts` already has no glide (only slides and walk-outs are drawn over time); `src/game/level.ts` has no press-to-turn handling left, but its `onStep` comment still says "for a press"; `src/game/rules/action.ts` has nothing unused. `crossingPose` and `glidePose` stay: slides and walk-outs use them.
- The rules and solver ban lists already name every browser module of `src/game/` but the shared plain ones, the seven new ones included, and `AGENTS.md`'s list matches them in order.
- The development pages build states and call the renderer as described, and still type-check.
- The detail mixer's patches (`engine/patch_sources.py`) still match the game's files. Besides `SubjectTurn` (now line 57 and 377, the ninth argument at line 491), its replay calls `MissRipple.start(after, shot, time)`, but stage 1 made it `start(state, trace, color, time)`.
- The render profile draws only Playground 4's settled start, with no effects, so it can't measure play; the chamber screen's performance view can (`docs/performance.md`). Chamber 29 (16 × 12, with an emitter) is the largest campaign chamber.
- `stage-1-aimed-shots.md` keeps two boxes open (Download solution after angled shots), waiting for this stage's case 27.

## What the user sees

Nothing new: the game plays as after stage 4, at a steady 60 frames per second, and the development pages work again.

## Phase 1 — Remove what became obsolete

No code of the old turn-by-turn movement is left, and the development pages work.

- [ ] **Remove.** Delete `src/game/subject_turn.ts`; remove the press-to-turn handling, the glide and any now-unused exports in `src/game/level.ts`, `src/game/step_animation.ts`, `src/game/subject_pose.ts` and `src/game/rules/action.ts` (keep every rules action): `SubjectPose.portalsAhead` and the comment naming `SubjectTurn`, and `Level.onStep`'s comment, which still says "for a press".
- [ ] **Lint bans.** `eslint.config.js`: remove `subject_turn` from the rules and solver ban lists; check every browser module added by the earlier stages is in both (`subject_aim`, `subject_body`, `tile_gate`, `pointer_aim`, `portal_passage`, `aim_line`, `interact_target`); `AGENTS.md`'s list matches.
- [ ] **Development pages.** `src/dev/gallery_layouts.ts` and `src/dev/sprite_gallery.ts` compile and show the same sprites.
- [ ] **Detail mixer.** Read `tools/detail_mixer/README.md`; in `tools/detail_mixer/engine/entry.ts` pass `null` (or a placement at the subject's tile middle) as the renderer's ninth argument, drop `SubjectTurn`, and replace what used the one-tile glide (nothing: plain steps jump, see Decisions); pass the missed-shot ripple the recorded straight shot's trace (`traceAimedShot` from the tile's middle at the facing's angle); build it as the README says and open its pages. Tell the author anything that no longer works there.
- [ ] **Verify.** `npm run lint:fix`, `npm run build`, `npm run verify`; the sprite gallery and the detail mixer pages load without console errors.

## Phase 2 — Performance

The game holds 60 frames per second in every new situation.

- [ ] **Measure.** Read the chamber screen's performance view (`docs/performance.md`) while walking, aiming (pointer moving), crossing portals, sliding and walking inside an emitter's ray, each driven from the browser tool, on Playground 1 and Chamber 29 (the largest campaign chambers); also run the render profile once as the still baseline. Record draw and step times and frame intervals.
- [ ] **Fix if needed.** If a case misses 60 fps: cache the aim trace per state and angle; keep the rays' glow cached by the rules' ends and draw only the core to the body's edge, or round the end so the glow repaints less often.
- [ ] **Docs.** `docs/performance.md` (frames drawn while moving and aiming, the numbers).
- [ ] **Verify.** The measurements meet 60 fps; report the numbers to the author.

## Phase 3 — Docs sweep

No doc describes the old movement.

- [ ] **Sweep.** Search `AGENTS.md`, `README.md`, `docs/` (but `docs/spoilers/`) and `todo/` for `press again`, `Face that way`, `turn action`, `a move key press`, `row or column the subject faces`, `pointer's movement`, `glides from tile`, `one action per frame`, `arrow keys`, `arrow-keys`, `subject_turn`, `SubjectTurn`, `keyboard-driven`, `grid-based`: each hit fixed or still true. Check `docs/level_design.md`'s guidelines still hold and the new ones are in.
- [ ] **Verify.** The search shows only hits that are still true.

## Phase 4 — Final checks

The whole change is reviewed, checked and reported.

- [ ] **Bundle baseline.** `npm run bundle:baseline`, then `npm run bundle:check` passes.
- [ ] **Full check.** `npm run verify` passes.
- [ ] **Review.** Run the `delta-review` skill on every file the free-movement work changed (compare with the commit before the work, `0bb5c76`, or with the commits since); re-run the targeted checks after any fix.
- [ ] **Browser pass.** A muted browser pass over Playground 1, Playground 11 and Chambers 1, 3 and 29, through the case table in Tests. Once case 27 passes, tick the two open boxes in `stage-1-aimed-shots.md`.
- [ ] **Report and clean up.** Report to the author: what changed, what was tested in the browser and what wasn't, and the open points in Risks. Ask whether to delete the five stage files.
- [ ] **Verify.** Every Done-when box below is ticked.

## Tests

The project has no test suite by design: the checks are TypeScript, the lint rules and the engine checks (`npm run verify`: lint, build, bundle check, assets check, `smoke:engine`, `replay:check`, `solver:check`, `random:walk`, `chamber:check`).

- Browser (Chrome tool, when connected): run `npm run dev -- --port 5199 --strictPort` in the background, open a new tab at `http://localhost:5199/playground/1` or `/chamber/N` (N is the play position), and after every page load, before pressing Start, mute it with `const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { this.muted = true; return play.call(this) }`. Hold keys by dispatching `keydown` / `keyup` on `window` with `code`; move the pointer with `pointermove` on `window`; the canvas is exactly the chamber (`getBoundingClientRect()`, row 0 at the bottom). To check Download solution without saving, replace `HTMLAnchorElement.prototype.click` with a function that fetches `this.href` into a page variable. Close the tab and stop the server afterwards.
- Final case table:

| # | Case | Expected |
|---|---|---|
| 1 | One-tile corridor, entered slightly off line | Slides in, no snag |
| 2 | Diagonal walk into a corner between two walls | Stops cleanly, no jitter |
| 3 | Two solid tiles touching at a corner | The body can't squeeze between them |
| 4 | The body's middle crosses a column and a row edge in one frame | Two moves, the column first, each judged by the rules |
| 5 | A door closing on a tile the body's edge overlaps | The body is pushed out; its middle's own tile never blocks it |
| 6 | A box put down on a tile the body overlaps | The body is nudged back |
| 7 | Walking into a box, a closed door, a laser that is on, an open ditch | Solid, silent |
| 8 | Entering an arrow from the side or against it | Solid |
| 9 | On an arrow: other keys, the aim | Ignored; aim locked; shots its way |
| 10 | A turnable arrow turns under the subject | Lane and aim turn with it |
| 11 | Slide floor, a slide through portals, a slide stopping before a box | Carried, centred, stops centred; no shots meanwhile |
| 12 | A slide that would loop through two portals | Acts as a wall |
| 13 | Crossing portals on the same wall, opposite walls, perpendicular walls, two portals facing one tile | Split drawing and mapping right, heading carried |
| 14 | Stopping half way through a portal, then shooting or interacting | Refused, error sound |
| 15 | A crossing refused (a box or a laser that is on in front of the exit) | The portal acts as a wall, error sound once per contact |
| 16 | A crossing that releases a button and turns a fizzler on | Portals close; the body ends on its middle's side |
| 17 | A shot exactly at 45° from a tile's middle | The corner rule, as the aim line shows |
| 18 | A shot along a row from a tile's middle | The same as the straight shot |
| 19 | A shot from inside a fizzler that is on; a shot while carrying | Nothing; refused |
| 20 | The pointer right over the subject | The aim keeps its angle |
| 21 | The window loses focus while a key is held | Keys let go, the body stops |
| 22 | Pause and resume while moving | The body stops; moves again only on a new key press |
| 23 | Reaching the exit | Walk-out from the body, then the dialog |
| 24 | Reduced motion | Slides jump; no walk-out; walking and aiming work |
| 25 | Restart mid-move or mid-crossing | The body at the start tile's middle, nothing left over |
| 26 | A tile hint's tile reached; timer hints | The tile hint fires as the body's middle enters, once; timer hints as before |
| 27 | Download solution after walking, crossings and angled shots | The replay check accepts it |
| 28 | A right click while playing | Shoots orange, no browser menu |
| 29 | A click on the legend's heading | Shoots, selects no text |
| 30 | A click that brings the window back into focus | Shoots nothing |

- Never tell the author a campaign chamber's layout, key move or route (`docs/spoilers/`).

## Risks

These are also the open points to report to the author at the end.

- **Puzzle balance:** angled shots reach faces that used to need a matching row or column, so chambers may be easier or have routes nobody intended; the author redesigns.
- **Feel:** speed (4 tiles per second), body size (0.6 tile), corner behaviour, the 5° snap margin, the 2 tiles per second push-out and the heading carry are first guesses; a detail mixer page could compare values if the author wants.
- **Solver:** it models only straight shots and tile moves; its "unsolvable" verdicts and fewest counts no longer describe what a player can do.
- **Keyboard-only players** can no longer play.
- **Logs grow:** every aim change across a diagonal logs a turn, so solution files from live play get longer.
- **Unverified:** on macOS a move key released while Cmd is held may send no keyup; check on a Mac.
- **Deploys:** `npm run deploy` ships `main`; the author decides when.

## Done when

- [ ] `src/game/subject_turn.ts` and the old turn handling are gone; the ban lists match the modules.
- [ ] The sprite gallery and the detail mixer pages work without console errors.
- [ ] 60 fps holds in every measured case, with the numbers reported.
- [ ] The docs sweep finds nothing stale.
- [ ] The bundle baseline is re-recorded and `npm run verify` passes.
- [ ] The `delta-review` skill ran on the whole change, and the browser pass covered the case table.
- [ ] The author has the report and has said whether to delete the stage files.
