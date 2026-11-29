# Chamber 7 (run 3, chamber 3.2)

Spoilers: the author reads this only after playing the chamber cold.

Status: redesigned for free aim on 2026-11-29 from a layout the author drew, so the author's play won't be cold. Checked, and played through in the real game, on 2026-11-29 (Checks); awaiting the author's play, whose run, on keep, becomes its recorded solution. File: `src/chambers/chamber_7.json`, sixth in the play order; permanent id 7, kept from the first design (below), so stored progress and best times carry over. The first design's recorded solution was deleted with the redesign. Designed first together with chamber 3.1 (id 6), both before the author played either (the author's call, 2026-11-23, as for 1.3 and 1.4). Chamber 3.1 was cut on 2026-11-29 and its put-down from beyond the button moved into chamber 2.4's free-aim redesign (`chamber_5.md`), so this chamber now comes straight after 2.4, which plants that move.

## Entry

Run 3, its only chamber, a combine, built as 3.2. Elements: two boxes, three buttons, a door, ditches, the exit two of the buttons link, three antlines; walls, steel and the exit are known from run 1. The player knows runs 1 and 2, the put-down from beyond a button in a one-tile passage included (chamber 2.4 since its free-aim redesign). It should teach that an element several buttons link, here the exit, opens only while all of them are held, each antline lighting as its own button goes down, and that a box bars the tile it rests on. Hint: none.

## Layout

10 × 9, the author's drawing. Three parts and a corridor:

- **The hall**, the open floor on the right, where the subject starts at (8, 2), facing up: four columns by four rows, x 5 to 8, y 1 to 4, and a passage two columns wide, x 5 and 6, running up from it to y 7. The store's button **O** (6, 3) is in it. Its right wall, (9, 1) to (9, 3), takes portals: **the hall's faces**, their west faces.
- **The island** (3 × 3, bottom left, x 1 to 3, y 1 to 3), box 1 in its middle (2, 2), cut off from the hall by a column of three open ditches, (4, 1) to (4, 3). Its left wall, (0, 1) to (0, 3), takes portals: **the island's faces**, their east faces.
- **The store** (3 × 3, top left, x 1 to 3, y 5 to 7), box 0 in its middle (2, 6), its door (4, 6) in its right wall, opening off the passage's top left tile (5, 6). O links the door.
- **The corridor**, one tile wide, up from the hall's top right tile **M** (8, 4): the near button **N** (8, 5), the far button **F** (8, 6), the tile beyond them **T** (8, 7), and the exit (8, 8) in the chamber's top wall. N and F link the exit, so it starts closed.

Every other wall is steel.

```
y8  ■ ■ ■ ■ ■ ■ ■ ■ E ■
y7  ■ . . . ■ . . ■ T ■
y6  ■ . a . D . . ■ F ■
y5  ■ . . . ■ . . ■ N ■
y4  ■ ■ ■ ■ ■ . . . M ■
y3  W . . . ~ . o . . W
y2  W . b . ~ . . . S W
y1  W . . . ~ . . . . W
y0  ■ ■ ■ ■ ■ ■ ■ ■ ■ ■
    0 1 2 3 4 5 6 7 8 9
```

`■` steel, `W` plain wall, `~` open ditch, `S` the subject's start (facing up), `a` box 0, `b` box 1, `o` the button O, linked to the door, `D` the door (starts closed), `N` and `F` the buttons, both linked to the exit, `M` floor, the corridor's mouth, `T` floor, `E` the exit (starts closed).

O's antline: (6, 3), (5, 3), (5, 6), (4, 6), left from O, up the passage's left column and into the door. N's: (8, 5), (7, 5), (7, 8), (8, 8), onto the steel left of N, up it and the top wall, and right into the exit. F's: (8, 6), (9, 6), (9, 8), (8, 8), the mirror on the right. Unlit, a line is cyan; lit, amber.

## Idea

The first design's catch, unchanged: the first box has to wait beyond both buttons, on T, while the second goes onto the near button from the far one, and is then fetched from beyond back onto the far button (the parking; the first design's sketch, below). The corridor now leads to the exit itself, which both buttons link, with T between F and the exit (guideline 59).

The redesign puts each box behind an errand from an earlier chamber. Box 1 waits on the island, past the ditches, reached only through a portal pair between the hall's faces and the island's (chambers 1.4 and 2.4), carried back through it with the portal keys silent. Box 0 waits in the store, behind a door O holds open (chamber 1.3), and the subject can't hold O while it is inside, so box 1 must hold it. That fixes the order of the errands: the island first, box 1 onto O, then the store. Either box can then be the one parked.

## Purpose

Combine, and the run's end: two boxes for two buttons on the exit (guideline 62's "all of them", met here first, and the first exit that starts closed, taught by its antlines), a box barring its tile (67, forced), chamber 2.4's put-down from beyond, twice, and, since the redesign, run 1's errands: carrying a box through portals over ditches (1.4), and a box holding a door open for the subject (1.3). What every route must do that no earlier one did (guideline 113): leave a box beyond both buttons, on T, before the other goes down, then come back for it. The parking is the pattern "Both orders fail" of the handbook's structures.

Gem: one key step, the parking, with a route around it whose other steps are earlier chambers'.

## Intended route

1. From the start, shoot one colour onto a hall's face (the right wall beside the subject) and the other across the ditches onto an island's face.
2. Walk into the hall's portal; come out on the island, in front of its portal, facing right. Pick up box 1.
3. Walk back into the island's portal, the colour come out of; come out in the hall.
4. Put box 1 down on O: the door opens, O's line lit.
5. Walk up the passage and left through the door into the store; pick up box 0.
6. Carry it out and round to M, up over N onto F; face up and put it down on T. F's line lights while the subject stands there; N's stays unlit and the exit shut.
7. Walk back down and pick box 1 up from O (the door shuts, harmless now).
8. Carry it up over N onto F; face down and put it on N. Both lines light and the exit opens, the subject holding F.
9. Face up and pick box 0 up from T. Step up onto T: F comes up and the exit shuts.
10. Face down and put box 0 on F: the exit opens. Walk up out through the exit.

Either colour can go on either face, and box 1 can be parked instead of box 0 (put box 0 down in the hall, fetch box 1 from O, park it, then box 0 onto N). Solver (straight shots): {{SOLVER}}.

## Lure and where the player should get stuck

The start shows everything: the closed exit up the corridor, both its lines lit by neither button, the island's box past the ditches, the store's door with O's line leading into it, and the plain walls on either side of the ditches. The errands come first and play as run 1 did: the portal pair, the box carried back, and O, which opens the door while the subject stands on it and shuts it on the step off (chamber 1.3).

The first lure of the redesign: box 1 straight to the corridor. With it there, the store can't be opened, since only a box can hold O while the subject is inside; fetching box 1 back to O undoes it.

Then the first design's three lures, at the corridor. Box onto N from M: N's line lights, the exit stays shut, and the box bars the corridor. Chamber 2.4's answer, a box carried past a button and put down on it from beyond: onto F from T, F's line lights, the exit stays shut, and the subject is beyond both buttons with the second box out in the hall; onto N from F, the exit opens while the subject stands on F and shuts on the step off onto T. Each is undone by picking the box up again, and each fails for the same reason, the order, which is the catch.

Where the player should get stuck: with one box in hand and the other on O or in the hall, seeing that a box can be left beyond both buttons, on T, and come back for later from F, once the second box is down.

## Restrictions

| # | Restriction | What it blocks |
|---|-------------|----------------|
| 1 | The exit linked to both N and F | Walking out, or out with one box: {{COPIES_BOX}} |
| 2 | The corridor one tile wide, N and F in a row along it | A way round a box resting on a button: each box on a button must seal the corridor, the catch |
| 3 | T, one tile between F and the exit | Guideline 59 (F beside the exit), and the only tile a box can wait on beyond F: {{NO_T}} |
| 4 | Every wall round the corridor and the store steel | A portal onto T, into the corridor or into the store: no route round the parking or the door |
| 5 | The store's door linked to O, in the hall | Box 0 only while a box holds O: {{COPY_LINK}} |
| 6 | The island behind three ditches, its only plain faces on its left wall, facing the hall's across them | Box 1 only through a portal pair: {{COPY_STEEL}} |
| 7 | The antlines of N and F over the steel either side of the corridor, O's up the passage's left column | Two lines on top of each other, and any line under T, where the parked box would hide it at the key moment (guideline 112) |

## Facts that must never be possible

{{FACTS}}

## Guidelines broken on purpose

{{BROKEN}}

## Near misses and wrong tries

None is a dead end: {{NO_DEAD}}. A box in the corridor always has a side the subject stands on, both boxes can never be shut in the store at once (one of them must hold O to let the other in), and the island can always be reached again by a new pair, since a carried box can be put down first.

| # | Wrong try | What the game shows |
|---|-----------|---------------------|
| 1 | Standing on O and walking for the door | The door opens, its line lit, and shuts on the step off (chamber 1.3) |
| 2 | Box 1 straight to the corridor | The store stays shut; box 1 is needed on O. Picked up again |
| 3 | A box onto N from M | N's line lights, the exit stays shut, F's line unlit; the box bars the corridor. Picked up again from M |
| 4 | The first box onto F from T (2.4's move) | F's line lights, the exit stays shut, the subject is beyond both buttons and the second box is out in the hall. Picked up again from T |
| 5 | The first box onto N from F (2.4's move) | Both lines light and the exit opens while the subject stands on F; the step off onto T shuts it. Picked up again from F |
| 6 | Box 0 left in the open doorway, then box 1 lifted off O | The door shuts on box 0, which breaks up and flies home to the store; fetched again with box 1 back on O |
| 7 | Box 1 left in the open doorway, box 0 holding O, then box 0 lifted | The door shuts on box 1, which flies home to the island; fetched again through a pair |
| 8 | A portal key while carrying a box | Refused, with the error sound, as in chamber 1.4 |
| 9 | On T with a box, interact facing the shut exit | Refused, with the error sound: no box goes on the exit |
| 10 | A box put down on M | It bars the corridor's mouth; picked up again from the hall or from N |
| 11 | Shooting at steel | A miss ripple |

## Variants tried

None: the author's drawing, built as drawn, the start facing up as drawn.

## Checks

{{CHECKS}}

## Playtests

None yet of this design.

## First design (2026-11-23 to 2026-11-29)

Built for tile-by-tile movement and straight shots, and kept by the author on 2026-11-23, their cold run its recorded solution (deleted with this redesign). Replaced on 2026-11-29 by the layout above. Its full notes are in git history (`docs/spoilers/chamber_7.md` before 2026-11-29); what the handbook and other notes still cite is kept here.

8 × 5, every wall steel: a 2 × 3 room on the left, the subject starting in the middle of its left column, facing right, a box above it and a box below; from the room's middle row a one-tile corridor ran right over N (3, 2) and F (4, 2) to T (5, 2), the door (6, 2) both buttons linked, and the open exit behind it. N's line ran over the steel above the corridor and F's over the steel below it, each turning on the wall tile right beside its button (guideline 97 cites it).

```
y4  ■ ■ ■ ■ ■ ■ ■ ■
y3  ■ b . ■ ■ ■ ■ ■
y2  ■ S R N F T D E
y1  ■ b . ■ ■ ■ ■ ■
y0  ■ ■ ■ ■ ■ ■ ■ ■
    0 1 2 3 4 5 6 7
```

Its catch was the parking, as now. Solver: 12 moves and 0 portals; all 2,594 reachable states could be finished, none without leaving a box on T, none without turning in place twice. Its independent check judged guideline 113 passed only just, the two put-downs behind being chamber 3.1's move twice.

From the idea pool, where it was sketched before run 3's other chamber (guideline 51):

> **Run 3, chamber 2: the corridor two boxes seal** (combine; sketched 2026-11-23, its run detailed in `docs/campaign.md` the same day). The door to the exit stands at the end of a one-tile corridor, linked by two buttons in a row along it, so it opens only while both are held (guideline 62); the room before the corridor holds two boxes. The catch: a box resting on a button in the corridor bars it (guideline 67), so whichever button gets its box first shuts the subject off from the other. Put down from the room's side, it shuts the subject out of the corridor; carried past and put down from beyond, as chamber 3.1 teaches, it shuts the second box out. It resolves by the order (the patterns' "Both orders fail": park one part-way): the first box is carried past both buttons and left on the tile beyond the far one; the second goes onto the far button, where the subject turns and puts it down on the near one; then the subject, still on the far button, picks the first box up from beyond, steps onto its tile, turns, puts it down on the far button and walks out. One key move, leaving a box beyond its button before the other goes down; every put-down around it is chamber 3.1's. Handbook lesson to propose once the author has played it (it gives the move away): a resting box keeps the subject out and lets shots through, like the barriers guideline 74 lists, but the subject puts it there and can lift it, so it forces a portal only where no order of put-downs avoids the seal, and a free tile beyond a box's button often gives one.

| # | Who | Date | What the run shows |
|---|-----|------|--------------------|
| 1 | The author, cold | 2026-11-23 | Played after chamber 3.1. Took box 1 first: picked it up from (2, 1), carried it up through R and over both buttons, and put it down on T from F; fetched box 0 from (2, 3), walked back onto F, turned left and put it on N (the door opened), picked box 1 up from T, stepped onto T, turned and put it on F, and walked out (14 moves, 0 portals; the fewest are 12 and 0). The intended route with the boxes' order swapped; the recorded run met none of the wrong tries. Kept |
| 2 | Friends, cold | 2026-11-23 | Played it after chamber 3.1 and found it ok, by the author's account. Their routes, and how many friends played, weren't recorded (guideline 105) |
