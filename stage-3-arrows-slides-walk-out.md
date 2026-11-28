# Free movement, stage 3: arrow lanes, slides and the walk-out

Tick a box when the step is implemented and verified.
Stage 3 of 5, after stage-2-portal-walking.md, before stage-4-controls-screen.md

## Goal and scope

When this stage is done, arrows and slide floors play as lanes: on an arrow only the key for its way moves the subject, which slides to the lane's middle and aims the arrow's way; on slide floor the subject is carried from where its body is, centred, to the tile it stops on, with no shooting or interacting meanwhile; and reaching the exit walks the subject out from where its body is. The old one-tile glide is removed.

The whole plan replaces the game's tile-by-tile movement with free movement: the subject walks anywhere while W/A/S/D are held, faces the mouse pointer, shoots portals where it aims with the mouse buttons and walks through portals continuously; the rules stay discrete, and the live game turns what the body does into the rules' existing actions.

## Out of scope

- Ice or conveyor physics: slides keep the rules' tile-by-tile path.
- Free aim on arrows.
- The controls legend, the custom controls dialog and the crosshair cursor (stage 4).
- Removing `src/game/subject_turn.ts`, the detail mixer pages, the performance pass (stage 5).
- Changing any rule; redesigning chambers.

## Decisions

- **Same rules, played as lanes.** Arrow: entered only moving its way; on it only that way's key moves; aim locks to its way (so shots fly that way). Slide floor: the subject is carried along the row or column at a set pace, centred, with no shooting or interacting until it stops centred on a tile.
- **A turnable arrow turning under the subject turns the lane with it** (the rules already turn the subject).
- **Walk-out:** when a move completes the chamber, the walk-out runs from the body's position along the move's way, 180 ms per tile, one tile past the exit, the sideways offset eased out; the completion dialog waits for it.
- **Reduced motion:** slides jump straight to their stop and there is no walk-out (as before); walking and aiming still work.
- **Moves keep their meaning:** a whole slide counts as one move.
- **Docs:** this stage fixes the lines its work makes untrue.
- **Work on `main`**, no branch; commit only when the author asks. **Don't deploy** until the author says so.

## Facts checked in the code

Read on 2026-11-28 at commit `d795f6a`, before stages 1 and 2; re-check, since both change `src/game/level.ts`.

- **Arrows today:** the tile gate (`src/game/tile_gate.ts`) already keeps the body from leaving an arrow tile any way but the arrow's and from entering one against its way, since it asks the rules' plain move. On the arrow the body can still drift sideways within the tile. `Level.heldWayOf(state)` returns the facing on a one-way tile, and `SubjectAim.angleAt(aimAngle, heldWay, ...)` already eases the drawn angle onto it at 100 ms per quarter turn; `turnToAim` skips turns the rules refuse there (`turnRefusedOn`). Shots from an arrow already go its way (stage 1).
- **Slides today:** when a plain move returns a non-empty `path`, `Level.applyStep` starts `StepAnimation` (`src/game/step_animation.ts`) and `followBody` places the body on the slide's stop tile at once; `updateBody` and `turnToAim` do nothing while `animation.running`. The slide is drawn by `subjectPose`'s `slidePose` from the middle of the tile it started on, so it jumps about half a tile back at the start. A portal or interact press during a slide plays what the slide still has waiting, ends the drawing at once and plays the action (the old rule); it isn't ignored.
- **Slide timing:** 60 ms per unit (a tile, or half a portal crossing), the last unit eased over 120 ms (`SLIDE_UNIT_MILLISECONDS`); what happens on each tile plays as the subject gets there (`queueSlideBeats`, `playSlideBeats`); a carried box breaking up mid-slide breaks up on the leg's tile.
- **Walk-out today:** `Level.walkOutWay` finds the way out; `StepAnimation` walks out at 180 ms per tile (`WALK_OUT_TILE_MILLISECONDS`), carried one tile past the exit (`WALK_OUT_TILES`), starting from the tile before the exit (`walkOutPose`, `glidePose`), so the subject jumps back about half a tile when the walk-out starts. The completion waits (`completionTime`).
- **The one-tile glide:** `glidePose` in `src/game/subject_pose.ts` and `STEP_MILLISECONDS` in `src/game/step_animation.ts`; the live game no longer starts a plain step's animation, only `tools/detail_mixer/engine/entry.ts` (not type-checked, fixed in stage 5) still relies on it.
- **Reduced motion:** `Level` reads `prefers-reduced-motion`; with it, no step animation starts, so a slide's body is placed on the stop tile at once.
- **Playground 1** (`src/dev/playground/playground_1.json`): the slide room in the bottom left corner (slide floor throughout, a fizzler field across it held off by a button on the slide floor that the room's box can hold down) and the middle room's four arrows, one turned by its own button below it.

## What the user sees

1. Walking onto an arrow, the subject slides to the middle of the arrow's lane while moving, faces the arrow's way, and only the key for that way moves it on.
2. A turnable arrow turning under the subject turns the subject and its lane.
3. Stepping onto slide floor, the subject is carried from where it stood, drifting to the row's middle, tile after tile, and stops centred; clicks and Space do nothing until it stops.
4. A slide that would loop through two portals feels like a wall.
5. Reaching the exit, the subject walks on out of the chamber from where it is, then the completion dialog opens.
6. With reduced motion, slides jump to their end and there is no walk-out.

## Phase 1 — Arrow lanes

On an arrow the subject moves only its way, centred in the lane.

- [ ] **Lane movement.** `src/game/subject_body.ts` and `src/game/level.ts`: on a one-way tile, only the held key for the arrow's way moves the body; while it moves, its sideways offset eases to the lane's middle. A turnable arrow turning under the subject turns the lane (the next frame reads the new way).
- [ ] **Verify.** `npm run lint:fix`, `npm run build`; browser on Playground 1's arrows: entering from the side or against the arrow is solid; on it the other keys do nothing and the aim locks; the turnable arrow turns the lane.

## Phase 2 — Slides from the body

A slide starts where the body is and ends centred on the stop tile.

- [ ] **Carried slide.** `src/game/step_animation.ts` and `src/game/subject_pose.ts`: a slide starts from the body (half a unit into its first tile, since the middle is at its edge) with the sideways offset eased to 0 over the first leg, and ends with the body centred on the stop tile; crossings inside a slide keep today's slide-crossing drawing.
- [ ] **No shots or interact while carried.** `src/game/level.ts`: while a slide carries the subject, portal and interact presses are dropped without a sound (and the aim line, from stage 1, stays hidden).
- [ ] **Verify.** Browser on Playground 1's slide room: the button on the slide floor, the fizzler across it, a slide through portals (from stage 2), a slide stopping before a box, a refused slide loop acting as a wall; frame strips of a slide start show no jump.

## Phase 3 — The walk-out

Reaching the exit walks the subject out from its body's position.

- [ ] **Walk-out from the body.** `src/game/step_animation.ts` and `src/game/subject_pose.ts`: the walk-out starts from the body's position, along the move's way, at 180 ms per tile, one tile past the exit, its sideways offset eased out; the completion still waits for it.
- [ ] **Remove the glide.** Remove the one-tile glide (`glidePose`, and `STEP_MILLISECONDS` if nothing else uses it) and anything only it used.
- [ ] **Verify.** Browser: finish a chamber; the walk-out has no jump; the dialog opens after it; with reduced motion emulated (DevTools rendering, or `matchMedia` overridden before Start) slides jump and there is no walk-out.

## Phase 4 — Docs and stage check

Docs describe lanes, carried slides and the walk-out, and the stage is reviewed.

- [ ] **Docs.** `docs/elements.md` "A slide" (the refused loop's wording: the facing it leaves) and the arrows paragraph (about line 211: the game holds the subject in the arrow's lane); `docs/sprites.md` "Steps" (no glide; a slide from the body; the walk-out from the body; it says only a slide's last tile is eased out, while the code eases the last unit over 120 ms, twice a unit; its 0.42 s for a six-tile slide is right); `docs/game_summary.md` "Slide floors" and the arrows' lines; `docs/level_design.md` guidelines 67 and 86 (facing and arrows) and a `Should` guideline that arrows and slide floors still fix the subject's line; `docs/performance.md` if what is drawn per frame changed.
- [ ] **Review.** Run the `delta-review` skill on every file this stage changed; re-run the targeted checks after any fix.
- [ ] **Verify.** `npm run verify`; the browser cases in Tests; tell the author what was and wasn't tested.

## Tests

The project has no test suite by design: the checks are TypeScript, the lint rules and the engine checks.

- After each code change: `npm run lint:fix`, fix what's left, `npm run build`; at each phase's end `npm run verify`.
- Browser (Chrome tool, when connected): run `npm run dev -- --port 5199 --strictPort` in the background, open a new tab at `http://localhost:5199/playground/1` or `/chamber/N` (N is the play position), and after every page load, before pressing Start, mute it with `const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { this.muted = true; return play.call(this) }`. Hold keys by dispatching `keydown` / `keyup` on `window` with `code`; move the pointer with `pointermove` on `window`; the canvas is exactly the chamber (`getBoundingClientRect()`, row 0 at the bottom). Close the tab and stop the server afterwards.
- Frame strips: keep a key held while copying a crop of the canvas on every `requestAnimationFrame` for about 30 frames, draw the crops in a grid with their times onto a canvas shown as an `img` fixed over the page, take a screenshot and remove it.
- Cases: on an arrow, other keys and the aim (ignored, aim locked, shots its way); a turnable arrow turning under the subject (lane and aim turn); slide floor, a slide through portals, a slide stopping before a box (carried, centred, stops centred, no shots meanwhile); a slide that would loop through two portals (acts as a wall); reaching the exit (walk-out from the body, then the dialog); reduced motion (slides jump, no walk-out, walking and aiming still work); restart mid-slide (body at the start tile's middle).
- Never tell the author a campaign chamber's layout, key move or route (`docs/spoilers/`).

## Risks

- **Lane easing** could fight the player's keys or the push-out near walls; watch for jitter on arrows beside walls.
- **Dropping presses during slides** changes what a quick player could do before (a press used to end the slide drawing and act at once); the rules are the same, only the live game waits.
- **The detail mixer** breaks further when the glide is removed; stage 5 fixes it.

## Done when

- [ ] Arrows play as lanes, aim locked, and a turning arrow turns the lane.
- [ ] Slides start from the body, carry it centred and stop centred, with presses ignored meanwhile.
- [ ] The walk-out starts from the body; the completion dialog waits for it.
- [ ] Reduced motion: slides jump, no walk-out.
- [ ] The one-tile glide is gone; `npm run verify` passes.
- [ ] Docs describe lanes, slides and the walk-out; the `delta-review` skill ran.
