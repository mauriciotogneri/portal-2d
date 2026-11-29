# Chamber 2 (run 1, chamber 1.2)

Spoilers: the author reads this only after playing the chamber cold.

Status: redesigned for free aim on 2026-11-29. The first design (below), built for straight shots, played in 4 moves and 3 portals under free aim; the author found it "ok but a little bit too simple", asked for alternatives a little more complex, and picked this one, B, from the three drafted (https://claude.ai/artifact/YcQN8GeYXKJ3v6jdcE5Gr1; the other two are ideas 5 and 6 of `ideas.md`, "Portals (basics)"). Checked, independently reviewed and played through in the real game, then kept by the author the same day, their run its recorded solution. File: `src/chambers/chamber_2.json`, second in the play order; permanent id 2, kept from the first design, so stored progress and best times carry over.

## Entry

Run 1, chamber 2, test. Elements: walls, steel, a ditch, the exit. The player knows chamber 1. It should teach that a shot flies in a straight line, so where the subject stands decides which walls it can hit, and that either portal can be the way in. Designed for free movement and shots at any angle.

## Layout

7 × 7, the size of the first design. Four 2 × 2 rooms, two on each bank of a river: a column of five ditch tiles, x = 3, the chamber's full inner height. On each bank a row of steel (y = 3) splits the lower room from the upper one, so the river's middle tile, (3, 3), is the only gap between the chamber's lower and upper halves. Bottom left the start room, bottom right the lower right room, top left the upper left room, top right the exit room. Every wall is steel but five plain wall tiles, four faces' worth of rooms: the start room's floor (1, 0), the lower right room's right wall (6, 2), the upper left room's ceiling (1, 6) and (2, 6), and the exit room's right wall (6, 4), right under the exit (6, 5).

```
y6  ■ W W ■ ■ ■ ■
y5  ■ . . ~ . . E
y4  ■ . . ~ . . W
y3  ■ ■ ■ ~ ■ ■ ■
y2  ■ . . ~ . . W
y1  ■ S . ~ . . ■
y0  ■ W ■ ■ ■ ■ ■
    0 1 2 3 4 5 6
```

`■` steel, `W` plain wall, `~` open ditch, `S` the subject's start (facing right), `E` the exit.

The faces, named in the rest of these notes: **f**, the top face of (1, 0), the start room's floor; **r**, the west face of (6, 2), the lower right room's right wall; **c**, the bottom faces of (1, 6) and (2, 6), the upper left room's ceiling; **x**, the west face of (6, 4), the exit room's right wall. Each plain tile has exactly one side facing floor.

Who sees what, from every point of every tile (the free-aim search under Checks, whole tiles): the start room sees f and r; the lower right room sees f, r and, from its river column (4, 1) and (4, 2) and from (5, 1), c, but never x, and from (5, 2), where it is entered, not c; the upper left room sees c and x; the exit room sees f, c and x.

## Idea

The exit room's only plain face looks left, across the river, at the upper left room, whose ceiling is seen only from the lower right room's river edge, up through the river's middle, so the subject crosses right, then back up left over the start, then right again into the exit room.

## Purpose

Reinforcing: chamber 1's crossing used on purpose three times, each set up from where the last left the subject, with the second going back away from the exit. Under free aim the steel decides which faces each room sees, so the order (right, back up left, right) is read off the layout, not stumbled on. It plants the hop from island to island, sending on the portal left behind, that chamber 1.4 builds on.

Gem, a gentle one: one key step, the second crossing (from the river's edge in the lower right room, a shot up through the river's middle to the upper left room's ceiling), with two plain crossings around it.

## Intended route

1. In the start room, shoot one colour across the river onto r and the other down onto f.
2. Walk down into f; come out in the lower right room at (5, 2), facing left. A held key carries the body on, left, to the river's edge at (4, 2).
3. From the river's edge, shoot the colour left on f up and to the left, through the river's middle (3, 3), onto the upper left room's ceiling (about 126°, (1, 6) or (2, 6)).
4. Walk back right into r; come out in the upper left room under the ceiling portal, facing down.
5. Shoot the colour left on r right, across the river, onto x.
6. Walk up into the ceiling portal; come out in the exit room at (5, 4), facing left; walk up and right out through the exit (6, 5).

Either colour can go on either face (guideline 31), either ceiling tile serves, and the step 3 shot works from anywhere in the lower right room's river column or from (5, 1). In step 3 or 5 the portal come out of can be sent on instead; the other is then shot onto the room's own face again (one more portal, as in the first design). Free-aim search: 7 moves and 4 portals, both the fewest; this route is 7 moves and 4 portals.

## Lure and where the player should get stuck

The exit room is in view from the start, and so, through the river's middle, is part of it: the line from the start room's river-side corner up the river lands on the exit room's steel ceiling, (4, 6) or (5, 6). The lower right room sits right under the exit room, with x two tiles above r, the face the subject comes out of, so the natural plan is "cross to the room under the exit, then go up". It fails at once and plainly: every shot up from the lower right room lands on the steel row under the exit room, and no line from there reaches x.

Where the player should get stuck: at the river's edge in the lower right room, where the held key leaves them. The only new plain face in view is the upper left room's ceiling, up through the river's middle, back over the start room, away from the exit; the player has to see that x faces that room across the river before the hop back makes sense. The same line, mirrored, is the one they may have tried from the start, which ended on the exit room's steel ceiling.

## Restrictions

| # | Restriction | What it blocks |
|---|-------------|----------------|
| 1 | The river, five ditch tiles in column 3 | Walking between the banks: every hop is a crossing |
| 2 | The steel rows (1, 3) to (2, 3) and (4, 3) to (5, 3) | Walking between the lower and upper rooms, and every line from the start room into the upper left room and from the lower right room into the exit room: the start can't reach c, the lower right room can't reach x, so each room sees only the next room's face (guideline 7: the rooms' shape, not patches) |
| 3 | The river's middle (3, 3) a ditch, not steel | Nothing: it is the one window between the halves, carrying the key line (lower right room to c) and its mirror (start room to the exit room's ceiling). A copy with it steel is unsolvable |
| 4 | The exit room's ceiling steel | The start room crossing straight into the exit room along the mirror of the key line, which would skip both later crossings |
| 5 | The river's top (3, 6) and bottom (3, 0) steel | A portal facing a ditch tile, which the steep lines up and down the river reach: a crossing onto the ditch is refused (cut 2.1's lesson, the idea pool) |
| 6 | x on the exit room's right wall, facing left | Every line to it from the lower rooms: it is seen only across the river from the upper left room |
| 7 | c on the upper left room's ceiling, both tiles | Nothing: the only faces of that room any line from the lower right room reaches; both tiles plain so that where the walk stops at the river's edge, (4.3, 2.5), the window is 9.9° (121.0° to 130.9°); (2, 6) alone gave 2.3° there (variant 1) |
| 8 | f on the start room's floor, its left wall steel | The first crossing as a copy of chamber 1's, two faces facing each other along a row (guideline 113) |
| 9 | Every other face steel (the lower right room's floor, the left walls, the exit room's ceiling and floor) | Nothing: faces the idea doesn't use (guideline 56); the lower right room's floor would be in view from the upper left room through the river's middle |
| 10 | The rooms 2 × 2 | Nothing: four rooms of one size read at a glance, as the first design's three did, and the river column of the lower right room is where the key shot is made |

## Facts that must never be possible

- A portal on c or x from the start room. Checked: the free-aim search's table, whole tiles, every point of all four start room tiles: only f and r.
- A portal on x from the lower right room. Checked: the same table: f, r and c only.
- Reaching the exit room without crossing through the upper left room (the key move). Checked: copies with c steel and with the river's middle steel are unsolvable from the free-aim search (whole tiles) and from the solver.
- Reaching the lower right room without r, or leaving the start room without f. Checked: copies with r steel and with f steel are unsolvable the same way.
- Reaching the exit room without x. Checked: the copy with x steel is unsolvable the same way.
- A shot a route needs only through a sliver. Checked: windows, from where the player stands: r from the start room 13.8° to 18.6°; f from the start room 41.9° and up; c from the lower right room's river edge 9.9° to 12.3°; x from the upper left room 13.8° to 18.6°. The only window under 2° in body mode is (5, 1) onto (2, 6), 0.3°, the edge of the plain ceiling whose other tile it sees at 4.7°.
- A state from which the chamber can't be finished. Checked: all 764 reachable states (body mode and `--anywhere`) can still be finished.

## Guidelines broken on purpose

None. Guideline 109 holds as in the first design: "either portal can be the way in" is offered at every hop as colours, never forced (as faces, each later crossing walks into the portal just come out of).

Guideline 78 (a way back) holds: every room sees the face of the room it leads to, so moving the portal that led back never strands the subject; the upper left room sees only c and x, both its way on.

## Near misses and wrong tries

None is a dead end: no box, link, arrow or anything one-way, and every room keeps its way on in view.

| # | Wrong try | What the game shows |
|---|-----------|---------------------|
| 1 | From the start room, aiming up the river through its middle | A miss ripple on the exit room's steel ceiling: the exit room is in line, but not its face |
| 2 | From the start room, aiming at the upper left room's ceiling | A miss ripple on the steel row between the left rooms |
| 3 | From the lower right room, shooting up at the exit room | A miss ripple on the steel row under it |
| 4 | From (5, 2), where the subject comes out, aiming up and to the left | A miss ripple on steel at (4, 3) or (2, 3): one step left, to the river's edge, opens the line |
| 5 | Shooting steeply up or down the river | A miss ripple on the river's steel end, (3, 6) or (3, 0) |
| 6 | At a hop, sending on the portal come out of | The other is left out of reach; shooting this room's own face again fixes it (one more portal). Watch for a player who thinks the way is lost (guideline 28) |
| 7 | Walking back into the portal come out of before moving one | Back to the room before: harmless |
| 8 | Walking into the river | The subject stops at its edge, silently |
| 9 | Walking into a portal while only one is open | Nothing, silently, as in chamber 1 |

## Variants tried

- 1: the ceiling face (2, 6) alone (7 moves, 4 portals, 470 states, none dead). Cut: from where the walk stops at the river's edge the window onto it was 2.3°, the rest landing on steel (1, 6); (5, 1) saw it through a 0.5° sliver.
- 1a: the ceiling face (1, 6) alone. Cut: windows of 5.6° to 7.3° from the river's edge.
- 2: 7 × 6, the upper rooms one row tall (ledges), the exit in the exit room's ceiling at (5, 5) (6 moves, 4 portals, 374 states, none dead, no sliver). Cut: the upper rooms read as ledges beside the lower rooms, (5, 1) also saw the ceiling well, so the river's edge mattered less, and 6 moves sits under the target.
- A staircase of rooms, each up and to the right of the last (not built). Cut: every room sees the next one's face from where it is entered, the first design's collapse under free aim with one more hop and no key step.
- The first design's notes cut "four rooms around a cross of ditches" for two equal routes; here the steel rows leave one window between the halves, and one route.

## Checks

The free-aim search: a scratch script, not in the repo, that explores every state the rules reach with moves, turns, straight shots and aimed shots, sampled every 0.1° from a 9 × 9 grid of points of the subject's tile, either only the points the body's middle can reach in play or the whole tile (what the rules accept). It reports the fewest moves and portals, every dead state, and for each floor tile every face it can open a portal on with the widest window of angles. `npm run solve` tries straight shots only (`docs/solver.md`), and this chamber's key shot is diagonal, so the search stands in for it (guideline 101).

- Free-aim search, body points and whole tiles: 764 states, 12 completed, 0 dead ends; fewest portals 4 (7 moves), fewest moves 7 (4 portals).
- Key copies, free-aim search on whole tiles, all unsolvable: c steel (144 states), the river's middle steel (144), x steel (400), r steel (48), f steel (48).
- `npm run solve -- --baseline --par`: the chamber loads (5 portal wall sides, key 13 bits) and is unsolvable with straight shots, both searches, since the key shot is diagonal. Every key copy is unsolvable from it too.
- The repo's solver check logic (`scripts/check_solver.ts`, run from a scratch copy on this file with the designer's route as its solution): key 13 bits, 100,013 states survive it; 352 moves and turns agree with the walk graph, 352 shots with the shot lines, 253 skips change nothing, 44 tiles agree with the regions.
- The designer's route replays to completion through the rules' step: 7 moves, 4 portals. Each shot's margin before it lands elsewhere: r ±6.0°, f ±45°, c 2.6° to the other ceiling tile (also plain) and 4.9° to steel, x ±6.0°.
- `npm run chamber:check`, `npm run smoke:engine`, `npm run random:walk` and `npm run build` pass; with the author's run recorded, `npm run replay:check` (9 moves, 4 portals) and `npm run solver:check` (key 13 bits, 100,030 states) pass too.
- An independent check (a fresh agent with only the file and the plan's entry, no notes) named the key step and found no `Must` breached, no shortcut (its own copy with the river's middle steel: 144 states, none completed; by hand, no point of the start room reaches c or x) and no dead end (764 states). Its notes, answered:
  - The key shot: about 12.5° from the middle of (4, 1), about 10° from where the walk out of r stops at the river's edge, none from the middles of (5, 2), (5, 1) and (4, 2), so where the subject stands matters within the room too. It is the first angled shot any route needs (chamber 1 plays with straight shots) and a steep one: watch it in the cold play. Kept: it is what the redesign is for.
  - "Either portal can be the way in": forced as faces, twice (each later crossing walks into the portal just come out of, since neither room can walk into another face), only offered as colours, one more shot per crossing for a player who keeps one colour as the way in. Guideline 109 says walls and ditches can't force more. Kept; the entry stands.
  - Windows under 2° onto faces no route needs from there: (2, 6) from (5, 1), 1.85°, and f from the right-hand rooms, 4° to 9°. Both only open ways back: harmless.
  - The first crossing is chamber 1's move, a pair across a ditch, both faces in view from the start; with the steel row, its gap and the three crossings it reads as a primer (guideline 48), not a copy (guideline 113). Nothing resembles chamber 4.
  - The handbook's other checks pass: no face that takes portals looks onto a ditch, the exit is off the corner with a straight way in, four kinds of element in 7 × 7, every plain face used, and the odd tiles (the gap and the two-tile ceiling) are where the answer is.
- Played through in the real game (headless Chrome, a throwaway profile, the dev server on a port of its own, a 1600 × 813 window, held keys, pointer aim and mouse clicks): the intended route completes the chamber, in 9 moves and 4 portals (the key still held after the last crossing carried the body two tiles on, harmless). Holding the key through f, the body comes out of r and walks on to the river's edge, stopping at (4.3, 2.5), where the key shot at about 125° opens a portal on (1, 6). From there it lands only with the pointer on the left ceiling tile, roughly x 0.8 to 1.9: aimed at the middle of (2, 6) (114°) or at the seam between the two tiles (120°), it misses on the corner of (4, 3), the aim line stopping just above the subject. A player who aims at the right-hand plain tile misses once before finding the line: fair, since the ripple and the aim line show where it stops, but watch it in the cold play. Wrong tries 1 to 4 and 9 showed what the table says (ripples on steel at (4, 6), (2, 3), (5, 3) and (4, 3), and on the steel row under the exit room; the body stopping silently at a lone portal). No error or warning in the console.

## Playtests

| # | Who | Date | What the run shows |
|---|-----|------|--------------------|
| 1 | The author, not cold (they had seen the layout on the alternatives page) | 2026-11-29 | The intended route with no wasted press: from the start, blue down onto f and orange across onto r; down into blue, out of r and on left to the river's edge; a step down to (4, 1), then blue from its top edge, (4.34, 1.97), at 116.5°, onto (2, 6), the right-hand ceiling tile; back round to r and into it, out under the ceiling; orange across onto x; up into blue, out beside x, and up and right out through the exit (9 moves, 4 portals, every shot a hit). The key shot came from just below the river's edge, where the right-hand ceiling tile is in the window, so the miss the play-through found at the edge itself didn't happen. Blue was the way in once and orange twice. "i like it". Recorded as `chamber_2.solution.json`; kept |

Lesson (guideline 107): a chamber built for straight shots can lose its aiming lesson under free aim, and walls, steel and ditches alone bring it back with a gap: the handbook's guideline 132.

## First design (2026-11-22 to 2026-11-29)

Built for tile-by-tile movement and straight shots, kept by the author on 2026-11-22 (their cold run its recorded solution, deleted with this redesign), and replaced on 2026-11-29. Its full notes are in git history (`docs/spoilers/chamber_2.md` before 2026-11-29); what the handbook and other notes still cite is kept here.

7 × 7. Three 2 × 2 rooms in an L around a steel block: the start room (bottom left), the middle room (bottom right) and the exit room (top right, over the middle room), with a ditch between each two. Every wall steel but four plain faces: the start room's floor (two tiles), one tile of the middle room's right wall and one of the exit room's top wall.

```
y6  ■ ■ ■ ■ W ■ ■
y5  ■ ■ ■ ■ . . E
y4  ■ ■ ■ ■ . . ■
y3  ■ ■ ■ ■ ~ ~ ■
y2  ■ . . ~ . . W
y1  ■ S . ~ . . ■
y0  ■ W W ■ ■ ■ ■
    0 1 2 3 4 5 6
```

Idea: the exit room's only plain face, (4, 6), was in line only from the middle room's left column, so the subject crossed into the middle room first (from the start room's top row, the only row in line with (6, 2)), then sent the portal it left behind up that column and walked back into the one it came out of. Solver: 8 moves and 3 portals. Under free aim both faces are in view from wherever the subject already stands, so it plays in 4 moves and 3 portals and neither the row nor the column matters: the reason for the redesign.

| # | Who | Date | What the run shows |
|---|-----|------|--------------------|
| 1 | The author, cold | 2026-11-22 | Right, up to the start room's top row, blue across onto (6, 2), down, orange onto the floor at (2, 0), through it into the middle room; left to its left column, blue up onto (4, 6), which took the middle room's portal away, orange onto (6, 2) again, through it, then to the exit (9 moves, 4 portals). No shot missed, so neither near miss fired. They walked into orange both times and never into blue, so the half "either portal can be the way in" went unused, as its independent check foresaw. Kept |
| 2 | A friend, cold | 2026-11-23 | Played it through with the rest of run 1 and was fine with it, by the author's account. Their route wasn't recorded |

Lesson (guideline 107): a lesson a chamber only offers goes unlearned when the other way costs a single extra shot, which is guideline 27's point (force the opposite of a likely wrong belief); guideline 108 took it in.
