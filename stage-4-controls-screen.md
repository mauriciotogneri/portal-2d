# Free movement, stage 4: controls legend, custom controls and the cursor

Tick a box when the step is implemented and verified.
Stage 4 of 5, after stage-3-arrows-slides-walk-out.md, before stage-5-cleanup-and-finish.md

## Goal and scope

When this stage is done, the chamber screen's controls legend explains free movement (hold to walk, point to aim, click to shoot where you aim), the custom controls dialog says aiming is always the mouse, the pointer is the game's portal ring over the chamber while playing (built early, after stage 1), and the remaining comments that describe keyboard-only play are fixed.

The whole plan replaces the game's tile-by-tile movement with free movement: the subject walks anywhere while W/A/S/D are held, faces the mouse pointer, shoots portals where it aims with the mouse buttons and walks through portals continuously; the rules stay discrete, and the live game turns what the body does into the rules' existing actions.

## Out of scope

- Changing which keys Default uses or how they are stored (done before stage 1: W/A/S/D, left click blue, right click orange, Space; stored as `default`).
- The custom controls dialog's refusal to give a portal a key a move or interact holds while the portal is on a mouse button: it stays, with its existing explanation.
- A click on the legend's heading keeps shooting.
- Removing the custom controls or hiding the legend after a chamber (open questions in `TODO.md`; see Go/no-go points).
- Dead code, the detail mixer pages, the performance pass (stage 5).

## Decisions

- **Controls:** Default is W/A/S/D to move, the pointer to aim, left click blue, right click orange, Space to interact. The mouse is required; keyboard-only play is gone. Custom still rebinds any game key, one key per game key (moves to the arrows, a portal to a key, and so on).
- **Custom controls refusal kept:** a portal on a mouse button can't take a key a move or interact holds; the dialog already explains why.
- **The legend's heading click shoots**, like any bound mouse button anywhere in the window.
- **The first mouse press after the window lost focus shoots nothing** (built in stage 1).
- **UI work uses the `frontend-design` skill**, the project's design tokens (`src/assets/styles.css`), `rgba()` colours, sentence-case copy and the signage look (`docs/interface.md` "Look").
- **Docs:** this stage fixes the lines its work makes untrue.
- **Work on `main`**, no branch; commit only when the author asks. **Don't deploy** until the author says so.

## Facts checked in the code

Read on 2026-11-28 at commit `d795f6a`; re-check line numbers.

- **Legend** (`src/components/chamber_legend.vue`): header comment says "turning and moving" (about line 3); it lists the seven game keys, reading each key cap from the player's bindings (`legendKey`), so it already shows W, A, S and D in the inverted-T cluster (class `arrow-keys`, about lines 92–97, CSS about 329–360) and mouse glyphs on the portal rows. The move row reads "Move" / "Face that way, press again to step" (about lines 99–100); the portal rows "Shoot a blue portal" / "Shoot an orange portal" (about 116, 132); then Interact and Esc / Pause. Only Space is drawn wide. The heading has `@mousedown.prevent`.
- **Key caps:** `src/components/key_cap.vue` draws `MouseGlyph` for a mouse button (about line 154); `src/components/mouse_glyph.vue` fills the pressed button in the portal's colour (about 182–207); `src/services/key_labels.ts` labels keys and mouse buttons.
- **Custom controls dialog** (`src/components/custom_controls_dialog.vue`): rows Move up, Move down, Move left, Move right, Blue portal, Orange portal, Interact (about 32–68); intro "Pick an action, then press its new key. For a portal, click its row with a mouse button." (about 236); a mouse note only on the portal rows (about 95); refusals (about 153–163), the swap refusal among them; mouse binding on a mouse press over the waiting row (about 186–204); `src/components/control_row.vue` (about 37–45, 62).
- **Home screen** (`src/components/screens/home_screen.vue`): Settings › Controls lists `Default` and `Custom` (`LAYOUTS`, about 181–190; template about 1270–1297).
- **Chamber screen** (`src/components/screens/chamber_screen.vue`): the portal ring cursor on `.chamber-stage` (built early, after stage 1) and no pointer listener on the stage or the canvas; comments mention the "first key" starting the clock; the canvas is flex-centred in `.chamber-stage`; dialogs set `dialog` and make the rail and stage `inert`.
- **Comments describing keyboard-only play:** `src/services/device.ts` (about line 7, "played with a keyboard"), `src/components/desktop_only_notice.vue` (about line 3, "no keyboard to play with"), `src/services/hint_catalogue.ts` (about line 66, "the first press towards the exit presses the button").
- **`TODO.md`** in the project root lists, among the author's notes, "remove customizable controls?" and "remove controls legend after chamber 3?".

## What the user sees

1. In a chamber, the legend's first row shows W above A, S and D: "Move" / "Hold to walk".
2. A new row shows a plain mouse: "Aim" / "Point with the mouse".
3. The portal rows show the left and right mouse buttons: "Shoot a blue portal where you aim", and the orange one the same way.
4. Over the chamber the pointer is the portal ring; with a dialog open it is the normal pointer.
5. Settings › Controls › Custom opens the dialog, whose intro says aiming is always the mouse; rebinding the moves to the arrow keys and a portal to a key works in play.

## Phase 1 — Legend

The legend explains free movement.

- [ ] **Rows and copy.** `src/components/chamber_legend.vue`: the move row "Move" / "Hold to walk"; a new "Aim" row with a plain mouse glyph, "Point with the mouse"; the portal rows "Shoot a blue portal where you aim" / "Shoot an orange portal where you aim"; the header comment. If needed, `src/components/key_cap.vue` and `src/components/mouse_glyph.vue` draw a plain mouse with no button filled. Use the `frontend-design` skill.
- [ ] **Verify.** `npm run lint:fix`, `npm run build`; browser: the legend at the chamber screen's sizes, folded and open, with Default and with Custom keys.

## Phase 2 — Custom controls dialog and Settings

The dialog and Settings describe the new controls.

- [ ] **Dialog copy.** `src/components/custom_controls_dialog.vue` (and `src/components/control_row.vue` if needed): the intro says aiming is always the mouse; rows unchanged; the refusal and its message unchanged.
- [ ] **Settings comment.** `src/components/screens/home_screen.vue`: the Controls row's comments describe the new Default.
- [ ] **Verify.** Browser: Settings › Controls shows Default chosen; Custom: rebind the four moves to the arrow keys and the blue portal to a key, then play with them; trying to put a portal on W while it is on a mouse button shows the existing refusal.

## Phase 3 — Cursor check and comments

The pointer reads as an aim over the chamber, and no comment says the game is keyboard-only.

- [x] **Cursor.** Built early, after stage 1: the portal ring over the chamber stage, picked on the cursor mixer (https://claude.ai/artifact/S8fjuCrgaHhfsJoCney8fb, `cursor option=C ring=26 opacity=1 edge=0 dot=1,white-edge`), drawn from the favicon into `src/assets/images/cursor_ring.png` (32 px) and `cursor_ring_2x.png` (64 px), clicking at its middle, `crosshair` as its fallback; every dialog and the hint card lie over the whole window, so they keep the normal pointer.
- [ ] **Comments.** `src/components/screens/chamber_screen.vue`: fix the comments that say the "first key" starts the clock (any move key, shot or interact).
- [ ] **Comments.** `src/services/device.ts`, `src/components/desktop_only_notice.vue` (keyboard and mouse), `src/services/hint_catalogue.ts` ("the first move towards the exit").
- [ ] **Verify.** Browser: the ring over the stage, the normal pointer over the rail and with the pause dialog open; a right click shoots orange and opens no browser menu; a click on the legend's heading shoots and selects no text.

## Phase 4 — Docs and stage check

Docs describe the legend and the dialog, and the stage is reviewed.

- [ ] **Docs.** `docs/interface.md`: Chamber screen's legend (about line 66), Dialogs (about 76–77, the custom controls dialog about 87–92), Keys (the glyphs), Look (about 221, 226: the legend's rows); `docs/game_summary.md` "Screens" (about 149–150).
- [ ] **Review.** Run the `delta-review` skill on every file this stage changed; re-run the targeted checks after any fix.
- [ ] **Verify.** `npm run verify`; the browser cases in Tests; tell the author what was and wasn't tested.

## Tests

The project has no test suite by design: the checks are TypeScript, the lint rules and the engine checks.

- After each code change: `npm run lint:fix`, fix what's left, `npm run build`; at the end `npm run verify`.
- Browser (Chrome tool, when connected): run `npm run dev -- --port 5199 --strictPort` in the background, open a new tab at `http://localhost:5199/`, `/playground/1` or `/chamber/N`, and after every page load, before pressing Start, mute it with `const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { this.muted = true; return play.call(this) }`. Screenshots at the chamber screen's usual sizes; close the tab and stop the server afterwards.
- Cases: Settings › Controls shows Default; the legend with Default and with Custom keys; the custom dialog rebinds moves to the arrows and a portal to a key, and both work in play; the ring cursor; a right click shoots without the browser menu; a click on the legend's heading shoots and selects nothing.
- Never tell the author a campaign chamber's layout, key move or route (`docs/spoilers/`).

## Risks

- **Legend width:** a new row and longer portal copy could wrap or crowd the rail at small sizes; check folded and open.
- **Cursor:** settled when it was built: every dialog and the hint card lie over the whole window, so the ring never shows over one.

## Done when

- [ ] The legend shows Move (hold to walk), Aim (point with the mouse) and the portal rows shooting where you aim.
- [ ] The custom controls dialog's intro says aiming is always the mouse; rebinding works in play.
- [x] The ring cursor shows over the stage only while playing.
- [ ] No comment says the game is played with a keyboard alone.
- [ ] `npm run verify` passes; docs updated; the `delta-review` skill ran.

## Go/no-go points

- `TODO.md` asks whether to remove the customizable controls and whether to hide the legend after chamber 3. If the author decides to remove the custom controls, skip phase 2's dialog work; if the legend goes away after a chamber, phase 1 still applies to the chambers that show it.
