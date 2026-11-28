import {Direction, DELTAS} from '@/game/direction'
import {OVAL_INSET} from '@/game/portal_openings'

/**
 * One portal's face: the wall tile it is on and the side of the wall it opens
 * on, the way the rules report a portal.
 */
export type PortalFace = {
  readonly x: number // Column of the wall
  readonly y: number // Row of that wall
  readonly side: Direction // The side of the wall it opens on, the way out of it into the room
}

/**
 * A point on the chamber's plane, in tiles (tile (x, y) spans x to x + 1 and
 * y to y + 1, row 0 at the bottom).
 */
export type PassagePoint = {
  readonly x: number // Distance from the chamber's left edge
  readonly y: number // Distance from the chamber's bottom edge
}

/** How many quarter turns counter-clockwise from right each way is */
const QUARTER_TURNS: Readonly<Record<Direction, number>> = {
  [Direction.RIGHT]: 0,
  [Direction.UP]: 1,
  [Direction.LEFT]: 2,
  [Direction.DOWN]: 3,
}

/** The way a portal's face turned half way round */
const OPPOSITE_QUARTER_TURNS = 2

/** How many quarter turns make a full turn */
const FULL_TURN_QUARTERS = 4

/**
 * What walking into one portal and out of another does to the body: a turn
 * (never a mirroring) about the middle of each portal's oval, which lies
 * OVAL_INSET tiles inside the wall from the face's middle, where the body
 * goes in and comes out. A point or a heading maps to where it lies, and which
 * way it faces, on the other side of the same crossing, and back again: a
 * point still in front of the entry portal comes out behind the exit portal's
 * oval, inside its wall, and one already past the entry oval comes out in
 * front of the exit portal.
 */
export class PortalPassage {
  private readonly entryMiddle: PassagePoint // The middle of the entry portal's oval
  private readonly exitMiddle: PassagePoint // The middle of the exit portal's oval
  private readonly turns: number // Quarter turns counter-clockwise from the way into the entry portal to the way out of the exit portal, from 0 to 3

  /**
   * @param entry - The portal walked into
   * @param exit - The portal walked out of
   */
  constructor(entry: PortalFace, exit: PortalFace) {
    this.entryMiddle = PortalPassage.ovalMiddle(entry)
    this.exitMiddle = PortalPassage.ovalMiddle(exit)

    // Walking into a portal is walking against the way its face opens
    const wayIn = QUARTER_TURNS[entry.side] + OPPOSITE_QUARTER_TURNS
    const wayOut = QUARTER_TURNS[exit.side]

    this.turns = (((wayOut - wayIn) % FULL_TURN_QUARTERS) + FULL_TURN_QUARTERS) % FULL_TURN_QUARTERS
  }

  /**
   * The middle of a portal's oval.
   * @param face - The portal
   * @returns Its point
   */
  static ovalMiddle(face: PortalFace): PassagePoint {
    const delta = DELTAS[face.side]
    const reach = 0.5 - OVAL_INSET

    return {
      x: face.x + 0.5 + (delta.dx * reach),
      y: face.y + 0.5 + (delta.dy * reach),
    }
  }

  /**
   * How far in front of a portal's oval a point lies: its distance from the
   * line across the oval's middle, positive on the room's side of the line,
   * the way the portal opens, negative inside its wall.
   * @param face - The portal
   * @param x - Distance of the point from the chamber's left edge
   * @param y - Distance of the point from the chamber's bottom edge
   * @returns The distance, in tiles
   */
  static distanceInFront(face: PortalFace, x: number, y: number): number {
    const middle = PortalPassage.ovalMiddle(face)
    const delta = DELTAS[face.side]

    return ((x - middle.x) * delta.dx) + ((y - middle.y) * delta.dy)
  }

  /**
   * Turns a distance by quarter turns counter-clockwise, exactly.
   * @param dx - Horizontal distance
   * @param dy - Vertical distance
   * @param turns - Quarter turns, from 0 to 3
   * @returns The turned distance
   */
  static turn(dx: number, dy: number, turns: number): PassagePoint {
    switch (turns) {
      case 1:
        return {
          x: -dy,
          y: dx,
        }
      case 2:
        return {
          x: -dx,
          y: -dy,
        }
      case 3:
        return {
          x: dy,
          y: -dx,
        }
      default:
        return {
          x: dx,
          y: dy,
        }
    }
  }

  /**
   * How many quarter turns the exit portal's way out is turned from the way
   * into the entry portal, counter-clockwise.
   * @returns The turns: 0, 1, 2 or 3
   */
  get quarterTurns(): number {
    return this.turns
  }

  /**
   * How far the exit portal's way out is turned from the way into the entry
   * portal, in radians counter-clockwise.
   * @returns The turn: 0, a quarter, a half or three quarters of a turn
   */
  get rotation(): number {
    return this.turns * (Math.PI / 2)
  }

  /**
   * Where a point lies through the crossing: at the same distance from the
   * exit oval's middle as it is from the entry oval's, turned. A point in front
   * of the entry portal lands behind the exit's oval, and one past the entry
   * oval lands in front of the exit portal.
   * @param x - Distance of the point from the chamber's left edge
   * @param y - Distance of the point from the chamber's bottom edge
   * @returns The point's place through the exit portal
   */
  mapPoint(x: number, y: number): PassagePoint {
    const offset = PortalPassage.turn(x - this.entryMiddle.x, y - this.entryMiddle.y, this.turns)

    return {
      x: this.exitMiddle.x + offset.x,
      y: this.exitMiddle.y + offset.y,
    }
  }

  /**
   * Where a point lies through the crossing the other way: the reverse of
   * mapPoint, from the exit portal's side to the entry portal's.
   * @param x - Distance of the point from the chamber's left edge
   * @param y - Distance of the point from the chamber's bottom edge
   * @returns The point's place through the entry portal
   */
  mapPointBack(x: number, y: number): PassagePoint {
    const offset = PortalPassage.turn(x - this.exitMiddle.x, y - this.exitMiddle.y, FULL_TURN_QUARTERS - this.turns)

    return {
      x: this.entryMiddle.x + offset.x,
      y: this.entryMiddle.y + offset.y,
    }
  }

  /**
   * Which way a heading through the entry portal faces coming out of the exit
   * portal.
   * @param angle - The heading, in radians counter-clockwise from right
   * @returns The turned heading, in radians
   */
  mapHeading(angle: number): number {
    return angle + this.rotation
  }

  /**
   * Which way a heading out of the exit portal faced going into the entry
   * portal: the reverse of mapHeading.
   * @param angle - The heading, in radians counter-clockwise from right
   * @returns The turned heading, in radians
   */
  mapHeadingBack(angle: number): number {
    return angle - this.rotation
  }
}
