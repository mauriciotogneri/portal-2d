# Free movement, stage 2: walking through portals

Tick a box when the step is implemented and verified.
Stage 2 of 5, after stage-1-aimed-shots.md, before stage-3-arrows-slides-walk-out.md

## Goal and scope

When this stage is done, the subject walks through a portal at walking speed, drawn half out of the other portal while it passes, and keeps moving the way it came out while the same keys stay held. A portal whose far side refuses the crossing acts as a wall and plays the error sound once per contact; shooting and interacting while half inside a portal are refused.

The whole plan replaces the game's tile-by-tile movement with free movement: the subject walks anywhere while W/A/S/D are held, faces the mouse pointer, shoots portals where it aims with the mouse buttons and walks through portals continuously; the rules stay discrete, and the live game turns what the body does into the rules' existing actions.

## Out of scope

- Arrow lanes, slides starting from the body and the walk-out from the body (stage 3). A slide that passes through portals keeps today's drawing.
- The controls legend, the custom controls dialog and the crosshair cursor (stage 4).
- Removing dead code, the detail mixer pages, the performance pass (stage 5).
- Changing any rule: the rules' plain move into a portal's wall already crosses.
- Redesigning or re-checking campaign chambers, re-recording solutions, fixing the solver.

## Decisions

- **Walk through at walking speed**, drawn split across both portals at the middle line of each portal's oval, which the portal sprite draws `OVAL_INSET` (23.5/256, about 0.09) tiles inside the wall (`src/game/portal_openings.ts`): the body goes in and comes out there, covering the oval's near half, and the subject's rules tile switches when the body's middle crosses that line, so the middle stands up to 0.09 tiles inside the portal's wall tile, which counts as the tile in front of it meanwhile (chosen 2026-11-28 on https://claude.ai/artifact/J1PqSqRoKXsqHtQkoSfJz3, round 2, option B). No snap-through animation.
- **Funnel into portals** (chosen 2026-11-28 on https://claude.ai/artifact/J1PqSqRoKXsqHtQkoSfJz3, round 1, option E): walking at an open portal from the tile in front of it, within the portal's width, the body is steered sideways towards the portal's centre by as far as it moves towards the face (strength 1), never past the centre; and the floor tiles next to the portal's wall along it are solid to the body while the portal can be crossed, so the body never goes past the face beside the opening (a portal at a wall's end, where those tiles are floor).
- **Heading carry:** a held key keeps moving the body the way it came out until the held keys change; no keys fixed to the screen after an exit through a turned portal. Another portal crossed while the carry holds adds its own turn to it; only a change of the held move keys drops it, never a portal press or interact.
- **Shooting and interacting while the body overlaps a portal's wall tile are refused** with the error sound, without calling the rules; the aim line and the interact outline hide meanwhile, as they do inside a fizzler that is on (decided 2026-11-28).
- **A new playground chamber, Playground 13,** holds the portal-walking cases no other chamber can set up (decided 2026-11-28): no wall facing a fizzler's field takes portals in Playground 1 to 12, and no blocked wall is linked to a button next to a wall.
- **A refused crossing** (a box, a laser that is on, an open ditch in front of the exit portal): the portal acts as a wall, and the error sound plays once per contact, not every frame.
- **A portal closing while the body straddles it** (a fizzler turning on), or the crossing back becoming refused: the body is pushed fully onto the side its middle is on by the body's existing push-out (a tile that turns solid under its edge eases it out at 2 tiles per second), not snapped; a middle left inside the portal's wall tile, up to the oval's line, still counts as the tile in front while it is eased out.
- **Only the subject leaves the grid:** portals cover a wall tile's whole face; every element works per tile.
- **Moves keep their meaning:** a crossing counts as one move when it puts the subject on another tile, as the chamber screen and the replay check count moves (by tile change); a crossing between two portals facing the same tile counts none.
- **Docs:** this stage fixes the lines its work makes untrue.
- **Work on `main`**, no branch; commit only when the author asks. **Don't deploy** until the author says so; once this stage works, campaign chambers can be finished again, and the author decides when to ship.

## Facts checked in the code

Read on 2026-11-28 at commit `d795f6a`, before stage 1, and re-checked after stage 1 at commit `6463ad0`: they still hold.

- **Rules:** a plain move into a wall tile holding a portal on the face toward the subject crosses (`crossPortal` in `src/game/rules/step.ts`, private): the subject comes out on the tile in front of the other portal, facing away from it, `crossed`; if it can't arrive there (box, blocking element, wrong-way arrow), `refused` and it stays. `portalExit(state, wallX, wallY, way)` and `portalEntrance` in `src/game/rules/portals.ts` are exported. Two portals can face the same tile. A crossing that lands on slide floor slides on.
- **`src/game/tile_gate.ts`:** `TileGate` probes each side neighbour with the rules' plain move and throws the result away, but treats every wall tile as solid first (`chamber.isWall`), so a portal's wall is solid to the body today. A probe whose move lands elsewhere than the neighbour (a crossing, a slide) still counts as open for floor tiles.
- **`src/game/subject_body.ts`:** `SubjectBody.move(dx, dy, seconds, gate)` pushes the body out of solid tiles around the tile it started on, never deeper than it already was, easing out at 2 tiles per second; returns `{moved, pressedInto}` (`pressedInto` lists the solid side neighbours pressed into, by way). `place(x, y)` and `keepInTile(x, y)` exist.
- **`src/game/level.ts` `followBody`:** for each tile edge the body's middle crossed (columns, then rows) it plays the plain move; when the rules leave the subject elsewhere than the next tile it calls `body.place` on the rules tile (meant for slides), which would teleport the body after a crossing. `updateBody` keeps the body on the rules tile (places it there if not). Presses (portals, interact) are taken in `update` after `updateBody`.
- **Drawing:** `src/game/subject_pose.ts` `subjectPose(state, transition, tileSize, placement)` returns the body's position unless a slide, a crossing or a walk-out is being drawn by `StepAnimation`; `crossingPose` draws today's two-half crossing clipped to one tile. The comment above `subjectPose` says each half of a crossing is one tile's travel at the pace of a glide; outside a slide a crossing actually covered two tiles in the same 120 ms; don't carry that comment over. Walking doesn't start the step animation (only slides and walk-outs do). `src/game/tile_painter.ts` has `drawClippedToTile(tile, draw)` (clips to one tile, shadow included) and `drawSpriteRotated` (any angle, fractional position, rounded to whole pixels). The renderer's ninth argument is `SubjectPlacement {x, y, angle}`.
- **Light barrier walk-in:** `LightBarrierReactions.startWalkIn(before, after, movement, time)` in `src/game/light_barrier_reactions.ts` picks the band's face from the subject's tile and the move's way; `startPressedInto(state, way, time)` reacts where the body pressed into a band, on the tile beside the subject's that way.
- **Sound:** `Sound.play()` restarts one shared element with no throttle, so a refusal every frame would restart the error sound every frame.
- **Coordinates:** tile (x, y) spans x to x + 1 and y to y + 1, row 0 at the bottom; angles are radians counter-clockwise from right (`AIM_ANGLES` in `src/game/direction.ts`); the canvas turns clockwise from up, so the renderer draws at π/2 minus the angle.

## What the user sees

1. With both portals open, the subject walks into one portal; walking in off-centre, it is steered to the portal's centre, even at a wall's end. As it reaches the portal's oval, the part that has gone in shows coming out of the other portal's oval.
2. Its middle crosses the oval's middle line and it is now on the other side, still walking; the part still in the first portal shows there until it is through.
3. Holding the same key, it keeps walking straight out of the exit portal, even when that portal faces another way; changing keys moves it by the keys again.
4. Walking into a portal whose exit is blocked feels like a wall, with one error sound.
5. Stopping half way in and clicking plays the error sound and shoots nothing; Space does nothing but the error sound. The aim line and the interact outline are hidden until the body is clear of the portal.
6. Stepping off a button so a fizzler turns on while half through: the portals close and the body slides back onto the side its middle was on.

## Phase 1 — The mapping between two portals

The rotation between any two portals maps points and headings both ways, between the middle lines of their ovals.

- [x] **Portal passage.** New `src/game/portal_passage.ts`: from two portal faces (wall tile and side), the rotation R that turns the way into the entry face into the way out of the exit face (no mirroring), and functions mapping a point (its offset from the middle of the entry portal's oval, `OVAL_INSET` tiles inside the wall from the face's middle, rotated by R, placed at the middle of the exit portal's oval) and a heading through it, both ways. Add it to both ban lists in `eslint.config.js` and to `AGENTS.md`'s list.
- [x] **Verify.** `npm run lint:fix`, `npm run build`; a throwaway script in the scratchpad (never committed) mapping points and headings for each pair of sides (same wall, opposite walls, perpendicular walls, two portals facing one tile) and back again gives the original values.

## Phase 2 — Crossing with the body

The body is funnelled into a portal's wall, the rules cross when its middle crosses the oval's middle line, and it comes out the other side.

- [x] **Gate.** `src/game/tile_gate.ts`: a wall tile holding a portal on the face toward the subject's tile is open through that face exactly when the plain move into it crosses (the probe's events include `crossed`); when it reports `refused`, mark it as a refused portal face. Its neighbours along the wall are diagonals of the subject's tile: solid when they are walls, and made solid while the portal can be crossed when they are floor (a portal at a wall's end), so the body can only go in through the opening.
- [x] **Funnel.** `src/game/level.ts` or `src/game/subject_body.ts`: while the subject's tile is in front of an open portal that can be crossed, the body's middle is within the portal's width and the move has a part towards the face, add a sideways move towards the portal's centre as long as that part (strength 1), never past the centre. Check: off-centre, the body turns into the portal smoothly, at a wall's end and at an ordinary wall.
- [x] **Crossing.** `src/game/level.ts` (`followBody`, and `updateBody`'s check that the body stands on the subject's tile) and `src/game/subject_body.ts`: while the middle is inside a portal's wall tile no deeper than the oval's middle line, from the tile in front of it, it counts as on that tile; when it crosses the line, play the plain move (the rules cross) and move the body through the mapping instead of placing it on the tile's middle; a crossing that leaves the subject on its own tile (two portals facing it) is a crossing, not a refusal: tell them apart by the `crossed` event, not by the tile; stop handling other edges that frame; remember the held move keys and R for the heading carry: while the same move keys stay held, the movement is R applied to the keys' screen direction; another crossing meanwhile turns R by its own rotation; only a change of the held move keys drops it, never a portal press or interact. A crossing that lands on slide floor is a slide: keep today's slide handling.
- [x] **Refusals and guards.** Play the error sound once when the body first presses into a refused portal face (`pressedInto` plus the gate's refused faces), again only after contact ends. While the body overlaps any portal's wall tile, a portal press or interact plays the error sound and calls no rules, and the aim line and the interact outline hide (where `src/game/level.ts` decides whether to show them). After any step, a face the body overlaps that turned solid (a portal closed, the crossing back refused) pushes it onto its middle's side through the body's existing push-out, at 2 tiles per second; check that a middle inside the wall tile is eased out, not snapped back by the edge handling.
- [x] **Light barrier walk-in.** `src/game/light_barrier_reactions.ts` and `src/game/level.ts`: a crossing refused by a light barrier in front of the exit portal reacts on the band's face toward the exit portal. A refused portal is solid to the body, so the move is never played and the walk-in reaction never starts: start it where the level hands the ways the body pressed into to `startPressedInto`, when that way is a refused portal.
- [x] **Playground 13.** New `src/dev/playground/playground_13.json` (format 2, edited by hand), listed at the end of `src/services/playground_catalogue.ts`: small rooms for walking through portals, each with its antlines: a button next to a blocked wall it links, so crossing off the button through a portal on that wall closes it under the body; a fizzler's field with a wall across it that takes portals, the field held off by a button next to another wall, so crossing off the button into the field turns it on and closes both portals while the body straddles the exit. `AGENTS.md` ("Chambers": N from 1 to 13, what Playground 13 is for), `docs/interface.md` (the Playground section's rows, 1 to 13), `docs/sprites.md` (the gallery's list, Playground 1 to 13). Check: `npm run chamber:check`, `npm run smoke:engine`, `npm run random:walk`; it opens at `/playground/13`.
- [x] **Verify.** `npm run lint:fix`, `npm run build`, `npm run verify`; browser: walk through portal pairs on the same wall, opposite walls and perpendicular walls; the aim line and the interact outline hide while the body overlaps a portal's wall tile; the moves add one per crossing onto another tile and none for one between two portals facing the same tile; Download solution after crossings is accepted.

## Phase 3 — Split drawing

The body is drawn on both sides while it straddles a portal.

- [x] **Painter.** `src/game/tile_painter.ts`: a way to run a drawing clipped to one side of a line (a half-plane), shadow included.
- [x] **Pose and renderer.** `src/game/subject_pose.ts` and `src/game/renderer.ts`: for every open portal whose oval's middle line is within the body's radius (0.3 tile) of its middle, on the middle's side, also draw the body mapped through that portal pair at the mapped angle, clipped to the room's side of the exit portal's line; draw the real body clipped to the room's side of its own portal's line. Clipping at the line, not at the wall tile, keeps a copy off the walls beside the exit portal when the body is off-centre. Works before and after the middle crosses and when two portals face one tile. A carried box and its mirror stroke go with each copy. The home menu's map (`render(state)` with no placement) is unchanged.
- [x] **Verify.** Browser frame strips (see Tests) of a crossing for each orientation pair: no gap, no doubled body, no copy outside its side.

## Phase 4 — Docs and stage check

Docs describe walking through portals, and the stage is reviewed.

- [ ] **Docs.** `docs/elements.md` "Crossing a portal" (how the game plays it: the body is funnelled to the portal's centre and the crossing happens as its middle crosses the oval's middle line) and "Move or turn" (the body is no longer stopped at a wall holding a portal it can cross, so in play the subject crosses portals walking too, not only along a slide), `docs/sprites.md` (a section for the split drawing at the oval's middle line; "The subject"), `docs/game_summary.md` "Portals", `docs/interface.md` "Sounds" (the error sound once per contact with a refused portal) and "Chamber screen" (the aim line and the interact outline hide while the body is half inside a portal), `docs/sprites.md` "Aim line" and "Interact outline" (the same), `docs/level_design.md` (a `Should` guideline: while a portal at a wall's end is open, the floor tiles beside its wall block the body, so the diagonal shortcut round that wall's end is closed; and one about the heading carry through turned portals if play shows it matters), `AGENTS.md` (ban list; "Game/Vue boundary": the body is funnelled into a portal it can cross, its middle may stand inside the portal's wall tile up to the oval's middle line, and crossing that line plays the plain move into the wall, carrying the body through to the other portal).
- [ ] **Review.** Run the `delta-review` skill on every file this stage changed; re-run the targeted checks after any fix.
- [ ] **Verify.** `npm run verify`; the browser cases in Tests; tell the author what was and wasn't tested.

## Tests

The project has no test suite by design: the checks are TypeScript, the lint rules and the engine checks.

- After each code change: `npm run lint:fix`, fix what's left, `npm run build`; at each phase's end `npm run verify`.
- Browser (Chrome tool, when connected): run `npm run dev -- --port 5199 --strictPort` in the background, open a new tab at `http://localhost:5199/playground/1` or `/chamber/N` (N is the play position), and after every page load, before pressing Start, mute it with `const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { this.muted = true; return play.call(this) }`. Hold keys by dispatching `keydown` / `keyup` on `window` with `code`; move the pointer with `pointermove` on `window`; the canvas is exactly the chamber (`getBoundingClientRect()`, row 0 at the bottom). To check Download solution without saving, replace `HTMLAnchorElement.prototype.click` with a function that fetches `this.href` into a page variable. Close the tab and stop the server afterwards.
- Frame strips: in the page, keep a key held while copying a crop of the canvas into a list on every `requestAnimationFrame` for about 30 frames, then draw the crops in a grid with their times onto a canvas, show it as an `img` fixed over the page, take a screenshot and remove it.
- Cases: walking into a portal off-centre, at a wall's end (Playground 1's gap left of the start room, a portal on the wall above or below it) and at an ordinary wall (funnelled in, never past the face beside the opening); walking into a portal on the same wall, opposite walls, perpendicular walls, two portals facing the same tile (split drawing right, mapping right, heading carried); stopping half way and shooting or pressing Space (refused, error sound); a crossing refused by a box or a laser that is on in front of the exit (acts as a wall, error sound once per contact); on Playground 13, a crossing off a button that closes a blocked wall's portal, and one that turns a fizzler on (portals close, body pushed onto its middle's side); a crossing onto slide floor (slides on); restart mid-crossing (body at the start tile's middle, no copy left).
- Never tell the author a campaign chamber's layout, key move or route (`docs/spoilers/`).

## Risks

- **Split drawing** at any offset and rotation is the hardest drawing work; check every orientation pair with frame strips.
- **Desync:** the body must never stand somewhere the rules don't have the subject, but for its middle inside a portal's wall tile, up to the oval's middle line, which counts as the tile in front; `updateBody` places the body on the rules tile when they disagree, which would show as a jump. Watch for jumps around crossings.
- **Heading carry** may feel wrong; the author judges after play-testing.
- **Sound spam:** a refusal must not replay every frame.
- **Unverified:** whether a slide that loops through two portals still acts as a wall when walked into (the probe refuses it today); check in the browser.

## Done when

- [ ] The body is funnelled into portals, never past the face beside the opening, walks through every orientation pair, drawn split at the ovals, and keeps its heading while the keys stay held.
- [ ] Refused crossings act as walls with one error sound per contact.
- [ ] Shots and interact are refused, and the aim line and the interact outline hidden, while the body overlaps a portal's wall tile.
- [ ] A portal closing mid-crossing leaves the body whole on its middle's side.
- [ ] Download solution after crossings is accepted; `npm run verify` passes.
- [ ] Docs describe walking through portals; the `delta-review` skill ran.

## Go/no-go points

- If the author's play-test finds the heading carry confusing, stage 3 can switch it to keys fixed to the screen after an exit (a small change in `src/game/level.ts`).
