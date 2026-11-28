import type {PositionData} from '@/game/chamber_data'
import {DELTAS, type Direction} from '@/game/direction'
import {GameEvent} from '@/game/game_event'
import {PortalPassage} from '@/game/portal_passage'
import {PORTAL_COLORS, PortalColor} from '@/game/rules/portal_color'
import type {RulesState} from '@/game/rules/rules_state'
import {OPPOSITES} from '@/game/rules/portals'
import type {SlideLeg} from '@/game/rules/step'
import {legUnits, slideUnits, type StepTransition} from '@/game/step_animation'
import type {ClipSide} from '@/game/tile_painter'

/**
 * The body drawn a second time, out of the other portal, while it passes
 * through one: where it lies and how it is turned through the crossing, shown
 * only on the room's side of the exit portal's line.
 */
export type SubjectCopy = {
  readonly x: number // Column of its tile, part way between two, as for the pose
  readonly y: number // Row of its tile
  readonly angle: number // The angle it is drawn at, in radians clockwise on the canvas from facing up
  readonly shown: ClipSide // The side of the exit portal's oval's middle line it is shown on
}

/** How far from a portal's oval line the body's middle can be and still reach it with the sprite, in tiles: half a tile, the sprite's square, a little past the body's radius, which the portal gun's muzzle passes */
const SPLIT_REACH = 0.5

/** How far past the oval line the middle may be and still count as in front, in tiles, so the rounding of a crossing doesn't hide the body's copy */
const LINE_SLACK = 1e-6

/** No sides to show the body on: it is shown whole */
const NO_SIDES: readonly ClipSide[] = []

/** No copies: nothing of the body is through a portal */
const NO_COPIES: readonly SubjectCopy[] = []

/**
 * Where the subject is drawn in a frame: its tile, part way between two
 * while a step is being drawn, the way it faces, the one tile it shows
 * inside while it slides through a portal, and how many portals it still
 * has to pass through, so its turn (SubjectTurn) can tell coming out of a
 * portal from turning, and, while the live game's body is at a portal, the
 * sides of the portal ovals' lines it is shown on and its copies out of the
 * other portals.
 */
export type SubjectPose = {
  readonly x: number // Column, part way between two while it glides
  readonly y: number // Row, part way between two while it glides
  readonly facing: Direction // The way it faces
  readonly clip: PositionData | null // The tile it shows only inside, or null to show it whole
  readonly portalsAhead: number // The portals it has yet to come out of in the step being drawn: 0 at rest
  readonly sides: readonly ClipSide[] // The sides of the portal ovals' lines the body itself is shown on, one for each portal it is at, none when it is shown whole
  readonly copies: readonly SubjectCopy[] // The body drawn again out of the other portal of each portal it is at, none when it is at none
}

/**
 * Where the live game has the subject's body, and the angle it is drawn at.
 */
export type SubjectPlacement = {
  readonly x: number // Its middle, in tiles from the chamber's left edge
  readonly y: number // Its middle, in tiles from the chamber's bottom edge
  readonly angle: number // The angle it is drawn at, in radians counter-clockwise from right, in the chamber
}

/**
 * Where the subject is drawn in a frame. In the live game it stands where
 * its body is, but along a slide, through a portal and walking out of the
 * chamber. Through a portal, it slides into the entry portal, shown only
 * inside the tile it left, then out of the exit portal, shown only inside the
 * tile it reached, each half one tile's travel at the pace of a glide. Along a
 * slide, it goes the same way leg by leg, gliding onto each tile and passing
 * through each portal on its path, off the line along the tiles by as far as
 * its body stood off it when the slide started, which eases to 0 over the
 * first leg. Walking out of the chamber, it goes on from where its body was
 * onto the exit, eased onto the line the same way, and on past the exit the
 * way it walks out. The distance still to go, or gone past the exit, is
 * rounded to whole canvas pixels, so its edges stay sharp. Every other step,
 * and a frame drawing no step, shows it where it stands.
 * @param state - The state drawn
 * @param transition - The step being drawn, ending on the state drawn, or null
 * @param tileSize - Side of a tile, in canvas pixels
 * @param placement - Where the live game has its body, or null (the default) to stand it on its tile
 * @returns The pose
 */
export function subjectPose(state: RulesState, transition: StepTransition | null, tileSize: number, placement: SubjectPlacement | null = null): SubjectPose {
  const rest: SubjectPose = {
    x: (placement === null) ? state.subjectX : placement.x - 0.5,
    y: (placement === null) ? state.subjectY : placement.y - 0.5,
    facing: state.facing,
    clip: null,
    portalsAhead: 0,
    ...splitAt(state, placement),
  }

  if ((transition === null) || (transition.to !== state)) {
    return rest
  }

  if ((transition.walkOut !== null) && (transition.beyond > 0)) {
    return walkOutPose(state, transition.walkOut, transition.beyond, tileSize)
  }

  const from = transition.from

  if (transition.path.length > 0) {
    return slidePose(from, transition.path, transition.progress * slideUnits(transition.path), tileSize, transition.offsetX, transition.offsetY) ?? rest
  }

  if (transition.events.includes(GameEvent.CROSSED)) {
    return crossingPose(from, state, transition.progress, tileSize) ?? rest
  }

  // Walking onto the exit and on out of the chamber, from where the body was: the exit's tile is one tile on
  if (transition.walkOut !== null) {
    const walking = glidePose(from, state, 1 - transition.progress, tileSize)

    return (walking === null) ? rest : {
      ...walking,
      x: walking.x + toWholePixels(transition.offsetX, tileSize),
      y: walking.y + toWholePixels(transition.offsetY, tileSize),
    }
  }

  // The body walks on its own
  return rest
}

/**
 * Where the live game's body is shown at the portals it is at, and its copies
 * out of their other portals: for each open portal, with the other open too,
 * whose oval's middle line the body's middle is in front of, within the
 * sprite's reach of it and within the portal's width, the body itself is
 * shown only on the room's side of that line, and drawn again as it lies
 * through the portal pair, turned, shown only on the room's side of the
 * other portal's line. Before and after the middle crosses its line, and for
 * two portals facing one tile, the two halves meet on the seam between the
 * portals. The line, not the wall tile, bounds them, so a copy never shows
 * on the walls beside the other portal.
 * @param state - The state drawn
 * @param placement - Where the live game has the body, or null when there is none (nothing is shown through a portal)
 * @returns The sides the body is shown on and its copies, both empty when it is at no portal
 */
function splitAt(state: RulesState, placement: SubjectPlacement | null): Pick<SubjectPose, 'sides' | 'copies'> {
  if (placement === null) {
    return {
      sides: NO_SIDES,
      copies: NO_COPIES,
    }
  }

  const sides: ClipSide[] = []
  const copies: SubjectCopy[] = []

  for (const entryColor of PORTAL_COLORS) {
    const exitColor = (entryColor === PortalColor.BLUE) ? PortalColor.ORANGE : PortalColor.BLUE
    const entrySide = state.portalSide(entryColor)
    const exitSide = state.portalSide(exitColor)

    if ((entrySide === null) || (exitSide === null)) {
      continue
    }

    const entry = {
      x: state.portalX(entryColor),
      y: state.portalY(entryColor),
      side: entrySide,
    }
    const exit = {
      x: state.portalX(exitColor),
      y: state.portalY(exitColor),
      side: exitSide,
    }
    const depth = PortalPassage.distanceInFront(entry, placement.x, placement.y)
    const middle = PortalPassage.ovalMiddle(entry)
    // Across the way the portal opens, from the middle of its oval: the portal is as wide as its wall tile
    const across = Math.abs(((placement.x - middle.x) * DELTAS[entrySide].dy) - ((placement.y - middle.y) * DELTAS[entrySide].dx))

    if ((depth < -LINE_SLACK) || (depth >= SPLIT_REACH) || (across >= 0.5)) {
      continue
    }

    const passage = new PortalPassage(entry, exit)
    const mapped = passage.mapPoint(placement.x, placement.y)
    const exitMiddle = PortalPassage.ovalMiddle(exit)

    sides.push({
      x: middle.x,
      y: middle.y,
      side: entrySide,
    })
    copies.push({
      x: mapped.x - 0.5,
      y: mapped.y - 0.5,
      angle: (Math.PI / 2) - passage.mapHeading(placement.angle),
      shown: {
        x: exitMiddle.x,
        y: exitMiddle.y,
        side: exitSide,
      },
    })
  }

  return {
    sides: sides,
    copies: copies,
  }
}

/**
 * Where the subject is drawn part way along a slide: on the leg it has got
 * to, gliding onto that leg's tile from the one before it, or passing
 * through a portal onto it (crossingPose), with the portals of the legs
 * after it still ahead.
 * @param from - The state before the step
 * @param path - Each tile the slide entered, in order, at least one
 * @param travelled - How far along the path the drawing has gone, in units (legUnits)
 * @param tileSize - Side of a tile, in canvas pixels
 * @param offsetX - How far right of the line along the slide's tiles it is drawn, in tiles
 * @param offsetY - How far up from that line it is drawn, in tiles
 * @returns The pose, or null when a leg doesn't follow on from the tile before it
 */
function slidePose(from: RulesState, path: readonly SlideLeg[], travelled: number, tileSize: number, offsetX: number, offsetY: number): SubjectPose | null {
  let before = from
  let unitsBefore = 0

  for (const [
    index,
    leg,
  ] of path.entries()) {
    const units = legUnits(leg)

    if ((travelled < (unitsBefore + units)) || (index === (path.length - 1))) {
      const along = Math.min(Math.max(travelled - unitsBefore, 0), units)
      const pose = leg.crossed ? crossingPose(before, leg.state, along / units, tileSize) : glidePose(before, leg.state, units - along, tileSize)
      const portalsAfter = path.slice(index + 1).filter((later) => later.crossed).length

      return (pose === null) ? null : {
        ...pose,
        x: pose.x + toWholePixels(offsetX, tileSize),
        y: pose.y + toWholePixels(offsetY, tileSize),
        portalsAhead: pose.portalsAhead + portalsAfter,
      }
    }

    unitsBefore += units
    before = leg.state
  }

  return null
}

/**
 * Where the subject is drawn part way through gliding one tile, from where
 * it stands in one state to where it stands in the next, facing the way it
 * faces there.
 * @param from - The state it glides from
 * @param to - The state it glides to, on the next tile
 * @param remaining - How much of the tile it still has to go, from 0 to 1
 * @param tileSize - Side of a tile, in canvas pixels
 * @returns The pose, or null when the two tiles aren't next to each other
 */
function glidePose(from: RulesState, to: RulesState, remaining: number, tileSize: number): SubjectPose | null {
  const dx = to.subjectX - from.subjectX
  const dy = to.subjectY - from.subjectY

  if ((Math.abs(dx) + Math.abs(dy)) !== 1) {
    return null
  }

  const behind = toWholePixels(remaining, tileSize)

  return {
    x: to.subjectX - (dx * behind),
    y: to.subjectY - (dy * behind),
    facing: to.facing,
    clip: null,
    portalsAhead: 0,
    sides: NO_SIDES,
    copies: NO_COPIES,
  }
}

/**
 * Where the subject is drawn walking on out of the chamber past the exit
 * after the step that put it there: from the exit's tile on the way it walks
 * out, facing it, shown whole, since the canvas ends at the chamber's edge.
 * @param state - The state after the step, the subject on the exit
 * @param way - The way it walks out
 * @param beyond - How far past the exit's tile it has gone, in tiles
 * @param tileSize - Side of a tile, in canvas pixels
 * @returns The pose
 */
function walkOutPose(state: RulesState, way: Direction, beyond: number, tileSize: number): SubjectPose {
  const out = DELTAS[way]
  const ahead = toWholePixels(beyond, tileSize)

  return {
    x: state.subjectX + (out.dx * ahead),
    y: state.subjectY + (out.dy * ahead),
    facing: way,
    clip: null,
    portalsAhead: 0,
    sides: NO_SIDES,
    copies: NO_COPIES,
  }
}

/**
 * Where the subject is drawn part way through a portal crossing: two tiles'
 * travel, the first into the entry portal's wall, facing it, the second out
 * of the exit portal's wall, facing as it does after the crossing: the way
 * it came out, or the new way of an arrow that turned it as the step
 * settled.
 * @param from - The state before the crossing
 * @param to - The state after it
 * @param progress - How far the drawing has gone, eased, from 0 to 1
 * @param tileSize - Side of a tile, in canvas pixels
 * @returns The pose, or null when the portals before the crossing don't match it
 */
function crossingPose(from: RulesState, to: RulesState, progress: number, tileSize: number): SubjectPose | null {
  const ways = crossingWays(from, to)

  if (ways === null) {
    return null
  }

  const travelled = progress * 2

  if (travelled < 1) {
    const into = DELTAS[ways.entry]
    const ahead = toWholePixels(travelled, tileSize)

    return {
      x: from.subjectX + (into.dx * ahead),
      y: from.subjectY + (into.dy * ahead),
      facing: ways.entry,
      clip: {
        x: from.subjectX,
        y: from.subjectY,
      },
      portalsAhead: 1,
      sides: NO_SIDES,
      copies: NO_COPIES,
    }
  }

  const out = DELTAS[ways.exit]
  const behind = toWholePixels(2 - travelled, tileSize)

  return {
    x: to.subjectX - (out.dx * behind),
    y: to.subjectY - (out.dy * behind),
    facing: to.facing,
    clip: {
      x: to.subjectX,
      y: to.subjectY,
    },
    portalsAhead: 0,
    sides: NO_SIDES,
    copies: NO_COPIES,
  }
}

/**
 * The ways a portal crossing went, read from the portals before it.
 */
type CrossingWays = {
  readonly entry: Direction // The way the subject moved into the entry portal
  readonly exit: Direction // The way it came out of the exit portal
}

/**
 * The ways a portal crossing went, read from the portals before it: the
 * exit portal opens in front of the tile the subject reached, and the entry
 * portal, the other one, is on the wall next to the tile it left, facing
 * that tile. The subject faces the way it came out after a crossing, which
 * tells the portals apart when both face its tile, unless an arrow turned it
 * as the step settled; only then are they matched on where they lie alone.
 * @param from - The state before the crossing
 * @param to - The state after it
 * @returns The ways, or null when no pair of portals matches
 */
function crossingWays(from: RulesState, to: RulesState): CrossingWays | null {
  return matchCrossing(from, to, true) ?? matchCrossing(from, to, false)
}

/**
 * Finds the pair of portals a crossing went through.
 * @param from - The state before the crossing
 * @param to - The state after it
 * @param facingOut - Whether the exit portal must open the way the subject faces after it
 * @returns The ways, or null when no pair of portals matches
 */
function matchCrossing(from: RulesState, to: RulesState, facingOut: boolean): CrossingWays | null {
  for (const exit of PORTAL_COLORS) {
    const entrance = (exit === PortalColor.BLUE) ? PortalColor.ORANGE : PortalColor.BLUE
    const exitSide = from.portalSide(exit)
    const entrySide = from.portalSide(entrance)

    if ((exitSide === null) || (entrySide === null) || (facingOut && (exitSide !== to.facing))) {
      continue
    }

    const out = DELTAS[exitSide]
    const entryWay = OPPOSITES[entrySide]
    const into = DELTAS[entryWay]
    const cameOut = ((from.portalX(exit) + out.dx) === to.subjectX) && ((from.portalY(exit) + out.dy) === to.subjectY)
    const wentIn = ((from.subjectX + into.dx) === from.portalX(entrance)) && ((from.subjectY + into.dy) === from.portalY(entrance))

    if (cameOut && wentIn) {
      return {
        entry: entryWay,
        exit: exitSide,
      }
    }
  }

  return null
}

/**
 * Rounds a distance in tiles to whole canvas pixels.
 * @param tiles - The distance, in tiles
 * @param tileSize - Side of a tile, in canvas pixels
 * @returns The distance, in tiles, a whole number of pixels long
 */
function toWholePixels(tiles: number, tileSize: number): number {
  // A canvas not yet sized for a chamber has no pixels to round to
  if (tileSize <= 0) {
    return tiles
  }

  return Math.round(tiles * tileSize) / tileSize
}
