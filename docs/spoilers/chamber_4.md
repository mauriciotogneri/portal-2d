# Chamber 4 (run 1, chamber 1.4)

Spoilers: the author reads this only after playing the chamber cold.

Status: redesigned again on 2026-11-29 from a second layout the author drew, after the door layout (below) was kept the same day. The door is gone, and the exit, right above the button, is linked to the button itself, as in chamber 1.3; the exit room is three rows tall, and the ledge three tiles wide, with the box at its far end and its plain wall over its near end. The author checked it for dead ends and shortcuts themselves and asked for no checks of them ("no need to check for dead ends, shortcuts and things like that. i already checked it"), so none ran (Checks). The author then played it through the same day, their run its recorded solution (Playtests). File: `src/chambers/chamber_4.json`, fourth in the play order; permanent id 4, kept from the first design (below), so stored progress and best times carry over. The door layout's recorded solution, the author's run, was replaced.

## Entry

Run 1, chamber 4, combine, and the tutorial run's last chamber. Elements: a box, a button, the exit it links, a ditch; walls, steel and the exit are known from chambers 1.1 to 1.3. The player knows chambers 1 to 3: portals, crossing over a ditch and steel taking no portal (1.1), that a shot flies in a straight line, so where the subject stands decides which walls it can hit (1.2), and that a button opens what its antline leads to while something stands on it, which a box carried there holds for the subject (1.3, where it opens the exit, as here). It should teach carrying a box through portals, and that the portal keys don't shoot while a box is carried. Hint: none. Designed for free movement and shots at any angle.

## Layout

9 × 5, the first design's frame. Three parts round a steel column:

- The exit room (3 × 3, left), where the subject starts. The button is in the middle of its bottom row, and the exit straight above it, in the top wall.
- The island (3 × 1, bottom right).
- The ledge (3 × 1, over the island), with the box on its right end.

Ditches split the parts: one tile between the exit room's bottom row and the island, and a row of three under the ledge. A steel column at (4, 2) and (4, 3), under the top wall's steel, stands between them. Every wall is steel but three plain wall tiles, one per part: the exit room's left wall at (0, 1), the island's right wall at (8, 1), facing each other along the bottom row, and the ledge's top wall at (5, 4), over its left end. An antline runs from the button straight up to the exit.

```
y4  ■ ■ E ■ ■ W ■ ■ ■
y3  ■ . . . ■ . . b ■
y2  ■ . . . ■ ~ ~ ~ ■
y1  W S o . ~ . . . W
y0  ■ ■ ■ ■ ■ ■ ■ ■ ■
    0 1 2 3 4 5 6 7 8
```

`■` steel, `W` plain wall, `~` open ditch, `S` the subject's start (facing right), `o` the button, `b` the box, `E` the exit (linked to the button, so it starts closed).

Changes from the door layout (below): the door at (2, 3) and the steel at (1, 3), (3, 3) and (5, 3) are now floor; the exit is linked to the button instead of the door; the box moved from (6, 3) to (7, 3); and the ledge's plain wall moved from (7, 4) to (5, 4). The start, the button, the ditches, s and r are unchanged.

The faces, named in the rest of these notes:

- **s**, the east face of (0, 1), the exit room's only face.
- **r**, the west face of (8, 1), the island's only face.
- **b**, the south face of (5, 4), the ledge's only face.

Each part is entered and left only through its own face, the only plain one it can walk into.

What each part sees was reasoned, not searched (Checks). The island sees all three faces: s and r along the bottom row, and b straight up from (5, 1), over the ditch. A line from the exit room to b, or from the ledge to s, crosses the steel column's width between heights 2 and 4, so the column stops it: the exit room doesn't see b, nor the ledge s.

## Idea

The ledge sees no face of the exit room, and the exit room none of the ledge, so the portal pair that fetches the box brings it back only to the island. There the subject, which can't shoot while carrying it, puts the box down, shoots the exit room's face, picks it up again and crosses.

## Purpose

Teaching, as run 1's combine: the box carried through portals, twice, and the portal keys refused while it is carried, met at the one moment that needs a shot, with the answer (put the box down, shoot, pick it up) the only way on. It puts together 1.1's crossing over a ditch, 1.2's hop from part to part sending on the portal left behind, and 1.3's box on the button, opening the exit as there. The start faces the button one tile ahead, with the exit straight above it, so 1.3's mechanism is the first thing in view.

Gem, a gentle one: one key step, the put-down on the island to free the hands for the shot at s, with a short route around it.

## Intended route

1. From the start, shoot one colour straight ahead along the bottom row, over the button and the ditch, onto r. Turn and shoot the other colour onto s.
2. Walk left into s; come out of r on the island at (7, 1), facing left.
3. Walk left to (5, 1) and shoot the colour on s straight up onto b.
4. Walk right into r; come out of b on the ledge at (5, 3), facing down. Walk right to (6, 3) and pick up the box from (7, 3).
5. Walk back left and up into b; come out of r onto (7, 1), facing left, carrying the box.
6. Put the box down on (6, 1). Shoot the colour on b left, over the box, the ditch and the exit room, onto s. Pick the box up again.
7. Walk right into r; come out of s onto (1, 1), facing right, with the button right in front, and put the box down on it. The exit opens and its antline lights.
8. Walk up twice, right and up, out through the exit.

Either colour can go on either face, and either face of the first pair first (guideline 31). This route is 14 moves and 4 portals, all its shots straight (stepped on the rules, Checks); the fewest weren't searched on this layout.

## Lure and where the player should get stuck

The box is in view from the start, across the ditches on the ledge, and the obvious plan is to fetch it and carry it to the button in front of the start. The trip out works with a pair on the island's face and the ledge's. The trip back works too, through the same pair, and lands the subject on the island carrying the box, facing the exit room, with s in line. The natural next press is a shot at s. It is refused, whichever key and whichever way, with the error sound, no ripple and no aim line, which hides while the box is carried (played on the door layout). That is the lure (guideline 3): a plan built from real rules that walks the player into the catch, and fails at once and plainly (guideline 4).

Where the player should get stuck: on the island, carrying the box, working out that the hands must be free to shoot, and that the box can go down right there and come back up after the shot.

A player who thinks ahead meets the same catch from the other end. The ledge sees no face of the exit room, and the exit room none of the ledge, so a shot at s can come only once the box is back on the island. A shot at s from the ledge, or at b from the exit room, stops on the steel column at (4, 2) and (4, 3) with a miss ripple, the aim line showing where. So the refused shot isn't forced, as in the earlier designs (guideline 108): a player who puts the box down before shooting never hears it. What every route forces is putting the box down on the island to re-aim.

A player who steps right from the start meets 1.3's button again, opening the exit as there: the exit opens, its antline lights, and it shuts on the step off.

## Checks

On this layout, at the author's call, no search for dead ends or shortcuts ran, nor the solver's or the free-aim search: the author checked those themselves. What ran:

- The intended route, stepped on the rules from a scratch script (`runRulesReplay`, straight shots only): it completes the chamber in 14 moves and 4 portals. It was the recorded solution until the author's run replaced it the same day.
- `npm run chamber:check`, `npm run smoke:engine`, `npm run replay:check` (the author's run: 22 moves, 4 portals), `npm run solver:check` (key 18 bits, 100,053 states) and `npm run random:walk` (100,000 steps with 8 completions, and 20,000 with aimed shots, none) pass.

## Playtests

| # | Who | Date | What the run shows |
|---|-----|------|--------------------|
| 1 | The author, not cold (they drew the layout) | 2026-11-29 | The intended route with a few detours. Right over the button (the exit opened and shut) to (3, 1), up to (3, 2) and back. Blue right onto r from (3, 1), then a step back left onto the button and orange onto s. Left into s and out of r on the island, left to (5, 1), orange up onto b at about 98°. Through r onto the ledge, right to (6, 3), the box picked up from (7, 3), back left and up through b onto the island. One step left to (6, 1), the box put down on (5, 1), orange moved from b to s, the box picked up again. Right through r, out of s, the box put down on the button. Up, right and up twice, out through the exit. 22 moves and 4 portals, against the scripted route's 14 and 4. No shot was pressed while the box was carried, so the refused shot never sounded, as in both earlier designs' play. Recorded as `chamber_4.solution.json` |

Lesson (guideline 107): none for the handbook. As in both earlier designs, the author put the box down before trying to shoot, so their run doesn't show how a player meets the refused shot. Friends' cold play on the island will show that.

## Door layout (2026-11-29)

The first redesign for free aim, from a layout the author drew, kept by the author on 2026-11-29 after its checks and a play-through, their run its recorded solution (replaced with the layout above the same day). What follows was checked on it, not on the layout above.

```
y4  ■ ■ E ■ ■ ■ ■ W ■
y3  ■ ■ D ■ ■ ■ b . ■
y2  ■ . . . ■ ~ ~ ~ ■
y1  W S o . ~ . . . W
y0  ■ ■ ■ ■ ■ ■ ■ ■ ■
    0 1 2 3 4 5 6 7 8
```

`D` the door (linked to the button, so it starts closed), `E` the exit (open). The exit room was two rows tall, its button opening the door right in front of the exit, the ledge two tiles wide, with the box on (6, 3), and b was the south face of (7, 4), over the ledge's right tile; s, r and the rest as above. Its route was the one above but for the ledge (out of b at (7, 3), the box picked up from (6, 3)) and the way out through the door: 8 moves and 4 portals, both the fewest.

What each part could see, from the points of its tiles the body's middle can reach in play, over every reachable state (the free-aim search under its Checks):

- The exit room saw s and r from every tile, but not b.
- The island saw all three faces.
- The ledge saw b, and r at an angle, but not s.
- The doorway saw s. Past the open door there was no face that takes portals.

The only other sightline was rules-only: shots from anywhere in the tile also reached b from the bottom right corner of (3, 1), a point the body can't reach (its Checks).

### Restrictions

| # | Restriction | What it blocks |
|---|-------------|----------------|
| 1 | The ditches: the tile between the exit room and the island, and the row under the ledge | Walking between the parts: every trip is a crossing |
| 2 | The L: the ledge over the island, the exit room beside it, with the steel corner at (4, 2) between the ditches | A pair joining the ledge and the exit room, and so a trip with the box that needs no new shot: the key move. The steel corner blocks the angled lines: with a ditch there, the ledge saw s and the exit room saw b (Variants tried, A). Only from a corner of (3, 1) that the body can't reach do the rules still see b, a route the game can't play |
| 3 | One plain face per part, every other wall steel | A box left on the tile in front of a part's only face sealing that part off (guideline 67): with one face per part, the subject can leave a part only from that tile, so it can't leave while the box is there. No reachable state is dead |
| 4 | The island three tiles wide | Nothing under free aim: the subject faces any free tile, so two tiles would do. Kept from the first design, where it served the turn key (variant B, below) |
| 5 | The button on the exit room's bottom row, in front of s's tile | Nothing: the subject comes out of s facing it, so the box goes down at once, and the start faces it too |
| 6 | The door two tiles above the button, right in front of the exit | The shot through the open door (guideline 40, below), and stepping off the button onto the door's tile (guideline 59) |
| 7 | The exit room two rows tall | A door beside its button (guideline 59), and the box on the button barring the only way to the door. The second row is the way round the box to the door's column |
| 8 | The start at (1, 1), facing right | Nothing: the button, the door's column and r are straight ahead, and the first shot lands on r |

Guideline 40, the shot through the open door, is a cheat here, and nothing is left for it to hit. The button's tile sees up the door's column, but past the door there is only the open exit, which the shot leaves through, and the steel frame at (1, 3), (3, 3), (1, 4) and (3, 4). The walls beside a door or the exit take no portal anyway. Checked: no point of any tile, with the door open or shut, opens a portal past the door.

### Facts that must never be possible

- Reaching the exit without the box resting on the button. Checked: the copies with the box removed, with the button's link and antline removed, and with the button and antline removed are unsolvable in the free-aim search (both modes). No completed state has the box off the button.
- The box reaching the exit room without being put down to free the hands for a shot (the key move). Checked from the points the body reaches: no route completes when every shot fired after the first pick-up is refused while the box rests off the button, nor when every put-down but onto the button is refused. A copy with the island cut to the tile in front of r, where the box can't go down, is unsolvable. From whole tiles, one rules-only route skips it, from a corner of (3, 1) the body can't reach (Checks); the game can't play it.
- A crossing between the ledge and the exit room, either way, with or without the box. Checked: from the points the body reaches, every crossing joins the island to the ledge or to the exit room. From whole tiles, only that rules-only corner shot joins them.
- A portal on any face but s, r and b. Checked: the walk sees only those three open, and the solver counts 3 portal wall sides.
- The door open with nothing on the button, or shut with something on it; the subject in the shut doorway. Checked: every reachable state.
- The box in the doorway, or destroyed, or sent home (so guideline 65's case never arises). Checked: the box rests on 11 tiles, none the doorway, and no step reports `boxDestroyed`, `carriedBoxDestroyed` or `boxSentBack`.
- A state from which the chamber can't be finished. Checked: all 1,354 states reachable in play, and all 2,574 the rules reach from whole tiles, can still be finished.

### Guidelines broken on purpose

None.

Weighed, not broken:

- Guideline 127 (`Must`, check each face against every tile): checked at every point of every tile. The one sightline that skips the key move leaves from a point the body can't reach, and shots leave from the body's middle, so no route the game can play uses it.
- Guideline 49 (take the training wheels off at the end of a run): each part keeps a single plain face, the cue run 1 has used throughout, since more plain faces open dead ends (the first design's variant G). What the chamber drops is 1.3's box beside the exit it opens: here the box starts two crossings from its button.
- Guideline 9 (don't make a refused action look possible): shooting while carrying, which it names, is the lesson here. It is refused the same way each time, and the aim line hides while the box is carried.
- Guideline 109 (force which portal moves, and which is the way in): the ledge is left only through b, the portal come out of, as in the first design. Under free aim it also sees r at an angle, but r always holds the pair's other end while the subject stands there, since the ledge is reached only through r. So every shot from inside still misses.

### Near misses and wrong tries

None is a dead end: every reachable state can still be finished. Every part is reached only by portal once the subject has left it, and none can be left without a way back. The exit room and the island see their own face, and the ledge sees b from both tiles. A box put down in front of a part's only face, on (1, 1), (7, 1) or (7, 3), keeps the subject in that part until it picks the box up, so it never cuts the subject off from the box.

| # | Wrong try | What the game shows |
|---|-----------|---------------------|
| 1 | Stepping right from the start onto the button | The door opens and its antline lights; it shuts on the step off: 1.3's exit again, as a door (played) |
| 2 | Coming back to the island with the box and shooting at s | The error sound, no shot, no ripple, whichever colour: the lure (played) |
| 3 | Shooting while carrying the box on the ledge or in the exit room | The same refusal (played on the ledge) |
| 4 | From the ledge, before picking up the box, aiming at s | A miss ripple on the steel at (4, 2), the aim line stopping there (played, 192° to 199° from where a held key stops the body) |
| 5 | From the exit room's bottom row, aiming at b | A miss ripple on the steel at (4, 2) (played, 31° to 37° from the corner of (3, 1)) |
| 6 | Shooting on coming out of a portal, before the body is clear of its wall | The error sound and no shot, as in every chamber; a step on fixes it. The play-through met it on the island when the key was let go at the crossing |
| 7 | From the island, shooting b with the colour that is on r | r closes, so the island's face holds no portal and the subject can walk into none; shooting r again fixes it |
| 8 | From the ledge, shooting r | A miss: r already holds the pair's other end |
| 9 | Carrying the box onto the button | The door opens, held by the subject; the box can go down beside it, and the door shuts on the step off |
| 10 | Putting the box down facing a ditch or a wall | Refused, with the error sound |
| 11 | Carrying the box to (5, 1), facing the ditch, and pressing a portal key, then interact (or the other way round) | Both are refused with the same error sound: the shot because the box is carried, the put-down because the ditch is in front. Aiming at a free tile on the island lets the box go down |
| 12 | Putting the box down in front of r, s or b | It bars the one tile from which the subject can walk into that part's face, so the subject stays in the part until it picks the box up from beside it; nothing outside is cut off |
| 13 | Walking into a ditch | The body stops at its edge, silently |
| 14 | Walking into a portal while only one is open | Nothing, silently, as in chambers 1.1 and 1.2 |

### Variants tried

- A: a ditch at (4, 2), so one moat of ditches wraps the island, as the author drew it. Cut on 2026-11-29, the author's call after the checks: under free aim it opened two shots that skipped the key move.
  - From the ledge, before picking up the box, a shot reached s. The window was 8.2° from where a held key stops the body at the ditch's edge, and 2.6° from the middle of the tile. The box then went from the ledge straight to the exit room (7 moves, 4 portals).
  - From the exit room's (3, 1), a shot reached b: 4.3° from the corner the body reaches, 1.9° from the tile's middle, and a 0.5° sliver from the button's tile. The pair s and b then joined the exit room and the ledge, and r was never used (2 portals, 8 moves).
  - Both were played in the real game. The variant had 2,574 states, none dead, but the put-down was only offered, which breached guideline 38 (`Must`) and failed 108 and 128.
  - Steel at (4, 2) closes both lines in play: the door layout. It is the first design's corner variant E undone again, which with straight shots played the same as steel.
- The first design and its variants: below.

### Checks

The free-aim search is a scratch script, not in the repo, adapted from chamber 1.2's. It explores every state the rules reach with moves, turns, straight shots and aimed shots sampled every 0.1° from a 9 × 9 grid of points of the subject's tile. It runs in two modes: only the points the body's middle can reach in play (the body kept off walls, ditches and a resting box), or the whole tile (what the rules accept). Unlike chamber 1.2's, it keys each tile's shot outcomes on the door's state and the body's neighbours, since this chamber has a door and a box. It reports the fewest moves and portals, every dead state, and for each floor tile every face it can open a portal on, with the widest window. Run with filters, it checks the key moves.

- Free-aim search, body points: 1,354 states, 2 completed, 0 dead; fewest moves 8 (4 portals), fewest portals 4 (8 moves).
- Free-aim search, whole tiles: 2,574 states, 6 completed, 0 dead; fewest moves 8 (4 portals), fewest portals 2 (10 moves). The 2-portal route shoots b from (3.94, 1.06), the bottom right corner of (3, 1), with a 5.8° window, and joins the exit room to the ledge. The body's middle can't come within 0.3 of the ditch to the right or the steel below, so it never stands there, and the game can't play this route.
- Face windows, widest per tile, body points:
  - s: 25.6° to 104.3° from the exit room, 9.5° to 13.0° from the island, 18.7° from the doorway.
  - r: 8.3° to 13.0° from the exit room, 27.3° to 104.3° from the island, 12.6° to 15.3° from the ledge.
  - b: 16.9° to 23.7° from the island, 61.5° to 104.3° from the ledge.
  - From whole tiles, the only face added is b from (3, 1), 5.8°.
- Key moves, from the points the body reaches:
  - Refusing every crossing made while carrying the box: no completion (400 states), so carrying the box through portals is forced.
  - Refusing shots fired after the first pick-up while the box rests off the button: no completion (408 states).
  - Refusing every put-down but onto the button: no completion (288 states).
  - From whole tiles, the first finds no completion either (720 states). The other two complete only by the rules-only corner route (10 moves, 2 portals).
- Copies, free-aim search, body points, all unsolvable: the box removed (256 states), the button's link and antline removed (1,344), the button and antline removed (1,344), s steel (72), r steel (72), b steel (192), and the island cut to the tile in front of r (232). From whole tiles, all are unsolvable but r steel and the island cut, each solved only by the corner route.
- `npm run solve -- --baseline --par --max-states=40000000` (straight shots only): 8 moves and 4 portals in both searches, both pars; 17 tiles, 3 portal wall sides, key 18 bits. Its routes are the intended one.
- The first design under free aim (from git, the same search): see below.
- Engine checks:
  - `npm run smoke:engine` and `npm run chamber:check` pass.
  - `npm run random:walk` passes: 100,000 steps with 13 completions, and 20,000 with aimed shots, 2 completions.
  - With the author's run recorded, `npm run replay:check` (14 moves, 5 portals) and `npm run solver:check` (key 18 bits, 100,046 states) pass too.
- Played through in the real game, on this layout: headless Chrome via Playwright, a throwaway profile, the dev server on a port of its own, a 1600 × 900 window, sound muted, held keys, pointer aim and mouse clicks. No error or warning in the console.
  - The intended route, with wrong tries 1, 3 and 2 on the way, completed the chamber: 10 moves (two from the step on and off the button) and 4 portals. The refused shots gave the error sound with no ripple and no aim line, and the shot at s from (7, 1) flew over the box on (6, 1).
  - The two shots variant A allowed now miss. From the corner of (3, 1) the body reaches, (3.7, 1.3), blue at 31°, 33°, 35.4° and 37°: each a miss ripple on the bottom face of the steel at (4, 2), no portal. From the ledge at (7.5, 3.3), before the pick-up, blue at 192°, 194°, 195.5°, 197° and 199°: each a miss ripple on the east face of the steel at (4, 2), no portal.
  - On variant A, before the fix, the same harness played both shortcuts to completion (7 moves, 4 portals; and 10 moves, 2 portals).
- An independent check (a fresh agent with only the file and the plan's entry, no notes) ran on variant A. It named the key step as the put-down on the island to re-shoot s. Its counts matched the search here: 2,574 states with aimed shots and 1,354 with straight shots only, 0 dead in every mode, no refused crossing, and the box never destroyed or sent home. With aimed shots it found 7 moves and 4 portals, or 2 portals and 8 moves. Forbidding crossings while carrying left no route in any mode, while forbidding any shot after the first pick-up still completed in 7 moves. Its findings, answered:
  - Two aimed shots skipped the put-down, both over the ditch at (4, 2). From the ledge before the pick-up, 8° from (7.5, 3.3); from (3, 1) onto b, about 2.9° from (3.7, 1.5) and 4.3° from (3.7, 1.3). It verified the fix, steel at (4, 2): only straight-shot routes remain (8 moves, 4 portals), the put-down is forced and no state is dead. Fixed: the author chose that steel, and the search here confirms it from the points the body reaches.
  - Slivers: aimed at the middle of b from (3.7, 1.5), the shot clipped the steel corner at (5, 3) by about 0.2°. From the button's tile, a 0.1° to 0.8° sliver from its bottom right corner gave the 2-portal route. Both are gone with the steel at (4, 2).
  - Guideline 40 is decided: lines through the open doorway reach only the steel at (1, 3), (1, 4), (3, 3) and (3, 4), or leave by the open exit. Agreed, and unchanged by the fix.
  - Guidelines 59 and 60, 64 and 65, 67, 78 and 79 hold. Agreed.
  - Guideline 108 said 1.4 forces the put-down to shoot, untrue of variant A; with the fix it is true again, and the line says so. Guidelines 78 and 109 cite 1.4's ledge as a part that sees only the face it was entered by, which holds in neither design under free aim, since the ledge sees r at an angle. Done: both now cite the first design while shots flew only along rows and columns.
  - The shot at s from (7, 1) passes over the box put down on (6, 1): legal, and it is step 6 of the intended route (played).

### Playtests

| # | Who | Date | What the run shows |
|---|-----|------|--------------------|
| 1 | The author, not cold (they drew the layout) | 2026-11-29 | The intended idea with some detours. Right twice, over the button (the door opened and shut, wrong try 1) to (3, 1). From there, blue right onto r and orange left onto s, then back left into s and out of r on the island. Blue up onto b, which took the island's portal away (wrong try 7). Orange at 39° missed on the steel at (8, 2), just above r, then went onto r. Through r onto the ledge, the box picked up, back up through b onto the island. One step left to (6, 1), the box put down on (5, 1), blue moved from b to s, the box picked up again. Right through r, out of s, the box put down on the button. Up, right and up twice out through the exit. 14 moves and 5 portals, against the fewest 8 and 4. No shot was pressed while the box was carried, so the refused shot never sounded, as in the first design's play. "i like it". Recorded as `chamber_4.solution.json`; kept |

Lesson (guideline 107): none for the handbook. As in the first design, the author put the box down before trying to shoot, so their run doesn't show how a player meets the refused shot. Friends' cold play on the island will show that.

## First design (2026-11-23 to 2026-11-29)

Built for tile-by-tile movement and straight shots, and kept by the author on 2026-11-23, their cold run its recorded solution (deleted with the door layout). Replaced on 2026-11-29 by the door layout, then by the layout at the top. Its full notes are in git history (`docs/spoilers/chamber_4.md` before 2026-11-29); what the handbook and other notes still cite is kept here.

9 × 5, the door layout's three parts and faces, with the subject starting on the island under the box and the button one tile further right, at (3, 1):

```
y4  ■ ■ E ■ ■ ■ ■ W ■
y3  ■ ■ D ■ ■ ■ b . ■
y2  ■ . . . ■ ~ ~ ~ ■
y1  W . . o ~ . S . W
y0  ■ ■ ■ ■ ■ ■ ■ ■ ■
    0 1 2 3 4 5 6 7 8
```

The island saw all three faces (s and r along the bottom row, b up its right column). The exit room saw s and r, and the ledge, along its rows and columns, saw only b, the face it was entered by. So the ledge was left only through the portal the subject came out of, and every shot from inside it missed. The catch: the pair that fetched the box brought it back only to the island, where the subject, which can't shoot while carrying it, put it down, shot s, picked it up and crossed. The solver found 8 moves and 3 portals. All 1,318 reachable states could be finished, all 916 reached without the turn key could be finished without it, and refusing every shot while the box rested on the island, or every put-down but onto the button, left no completion.

Under free aim, it still worked in play. Run through the free-aim search from git, from body points: the same 1,318 states, none dead, 8 moves and 3 portals. Refusing shots after the first pick-up while the box rested off the button left no completion, and so did refusing every put-down but onto the button. Its ledge also saw r at an angle (12.6° to 15.3°), which was harmless: r held the pair's other end whenever the subject stood there, and the steel at (4, 2) kept s out of the ledge's sight and b out of the exit room's. Only from whole tiles did the rules reach b from the exit room: from the bottom right corner of (3, 1), at (3.94, 1.06), with 5.8°, a point the body can't reach. That gave 2,490 states, none dead, and a 12-move route with no put-down, which the game can't play.

The sketch it was built from, as it stood in the idea pool:

> **Run 1, chamber 4: the box beyond the ditch** (combine). The button, and the door it opens on the way to the exit, are on the subject's side; the box lies beyond a ditch, reached only by portal. The catch: carrying the box, the subject must cross by a portal it hasn't placed yet, and the portal keys don't shoot while a box is carried, so it puts the box down, shoots, picks it up and crosses (or places that portal before picking the box up). The lure: walk to the box, pick it up, head back. The layout must keep the portal pair that brought the subject over from being the way back with the box, or the catch never bites: portals work both ways, a carried box crosses with the subject, and run 1 has no arrow or switched wall to shut that way. One way with run 1's elements alone: the far side is two islands split by a second ditch, the box on the second, whose only face that takes portals is in line only from the first, so reaching the box moves one end of the pair and the subject's side is out of reach until a new shot. Plants: crossing and shots over a ditch (chambers 1 and 2), a box on a button (3). _Check:_ guideline 78 (a face to shoot back from), guideline 79 (a tile beyond the ditch to put the box down), guideline 40 (what the button's tile sees through the open door), guideline 66 (a run-up to the button, since turning in place is taught only in run 3), guideline 102 (no route brings the box back through the pair that brought the subject to it; check with `--par` or by hand, since `--solvable` misses routes that put a box down to shoot).

Its variants, all built for straight shots:

- A: the button on the exit room's top row, at (3, 2). Cut: the way out of s didn't point at it.
- B: the island two tiles wide (8 × 5, 8 moves). Cut: in a room two tiles long, stepping towards the other tile moves onto it, so a player without the turn key faced a free tile there only on coming out of r. 12 states reached without the turn key couldn't be finished without it: the walk of every state found them (guideline 104).
- C: the sketch's order, the subject starting in the exit room (8 moves, 4 portals). Cut: the first crossing only repeated chamber 1.1, the catch came later (guideline 34), and a restart replayed more (guideline 33). The redesign starts there again, at the author's call.
- D: the ledge three tiles wide. Cut: a ledge tile no route used (convention 6).
- E: the corner at (4, 2) a ditch, so one moat wraps the island (8 moves, the same states with straight shots). Not chosen then, for the look of three parts. The redesign's drawing took it again; under free aim it opened two shortcuts, so it was cut again (Variants tried, A).
- F: the box on the subject's side and the button beyond one ditch (7 moves, 2 portals). Cut: a player who shot before picking the box up never needed a free hand again.
- G: every wall plain, to take the training wheels off (guideline 49; 8 moves, 3 portals). Cut: the key move still held, but 3,192 states couldn't be finished. A box left in front of s or r while the subject left that part by another face sealed it off (guideline 67). And 2,542 states reached without the turn key couldn't be finished without it.

| # | Who | Date | What the run shows |
|---|-----|------|--------------------|
| 1 | The author, cold | 2026-11-23 | The intended route with no wasted press: right, blue onto r, up (a turn at the ditch), orange onto b, through r onto the ledge, the box picked up, back through b, the box put down on the island at once, orange moved from b to s, the box picked up again, through r, the box onto the button from (2, 1), then up three times out through the exit (8 moves, 3 portals, both the fewest). No shot missed, so the near miss beside b never fired: the third chamber with shots in a row where the author never shot steel. They put the box down before any shot, so the refused shot (the lure) never sounded, the case the lure section said isn't forced. Blue was the way in twice and orange once, the way back from the ledge, which its single face forced in every route, so chamber 1.2's lesson that either portal can be the way in was met here. Recorded as `chamber_4.solution.json`; kept |
| 2 | A friend, cold | 2026-11-23 | Played it through with the rest of run 1 and was fine with it: nothing confused them, by the author's account. Their route wasn't recorded |

Lesson (guideline 107): none for the handbook. The author knows the rules, so their run skipping the refused shot said little about players who don't. A friend's cold play raised no confusion, but with no route recorded it doesn't show whether they met the refused shot.
