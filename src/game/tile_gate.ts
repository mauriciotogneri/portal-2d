import {DELTAS, Direction} from '@/game/direction'
import {GameEvent} from '@/game/game_event'
import {Action} from '@/game/rules/action'
import type {CompiledChamber} from '@/game/rules/compiled_chamber'
import {portalEntrance} from '@/game/rules/portals'
import type {RulesState} from '@/game/rules/rules_state'
import {boxBlocksEntry, canEnter, step} from '@/game/rules/step'
import {DIRECTIONS} from '@/game/rules/state_layout'

/** The plain move each way, which turns and steps at once */
export const PLAIN_MOVES: Readonly<Record<Direction, Action>> = {
  [Direction.UP]: Action.UP,
  [Direction.DOWN]: Action.DOWN,
  [Direction.LEFT]: Action.LEFT,
  [Direction.RIGHT]: Action.RIGHT,
}

/**
 * What a side neighbour is as a portal's wall.
 */
type PortalFace = 'none' | 'crossable' | 'refused'

/**
 * Named values of PortalFace.
 */
const PortalFace = {
  NONE: 'none',
  CROSSABLE: 'crossable',
  REFUSED: 'refused',
} as const

/**
 * Which of the tiles around the subject's tile its body may reach into, read
 * from the rules on one state, so the body's collisions never disagree with
 * them. A side neighbour is open exactly when the plain move that way would
 * take the subject off its tile: the rules' step is run on the state and its
 * result thrown away, which judges walls, closed doors and exits, lasers and
 * light barriers that are on, open ditches, resting boxes, arrows (the one
 * being left and the one entered) and slides that would loop exactly as a
 * move will. A wall is solid, but where it holds a portal on its side
 * facing the subject and the plain move into it crosses, which is open: the
 * body may reach into it as far as the portal's oval. A portal the move into
 * is refused (the other side is blocked) is a solid wall, told apart from a
 * plain wall. A diagonal neighbour, whose corner alone the body can touch, is
 * solid only when nothing could ever walk onto it now: a wall, a resting
 * box, or a tile no way into is allowed; and, while a portal on a side
 * neighbour can be crossed, the tiles beside that portal's wall, so the body
 * can only go in through the opening, never round the end of a wall.
 */
export class TileGate {
  readonly state: RulesState // The state it was read from
  readonly x: number // Column of the subject's tile
  readonly y: number // Row of the subject's tile
  private readonly solid: readonly boolean[] // Whether each tile of the three by three around the subject's is solid, row by row from the bottom left
  private readonly faces: Readonly<Record<Direction, PortalFace>> // What each side neighbour is, as a portal's wall

  /**
   * Reads the tiles around the subject's tile from the rules.
   * @param chamber - The chamber being played
   * @param state - The state now
   */
  constructor(chamber: CompiledChamber, state: RulesState) {
    const solid: boolean[] = []

    this.state = state
    this.x = state.subjectX
    this.y = state.subjectY
    this.faces = {
      [Direction.UP]: TileGate.faceAt(chamber, state, Direction.UP),
      [Direction.DOWN]: TileGate.faceAt(chamber, state, Direction.DOWN),
      [Direction.LEFT]: TileGate.faceAt(chamber, state, Direction.LEFT),
      [Direction.RIGHT]: TileGate.faceAt(chamber, state, Direction.RIGHT),
    }

    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        solid.push(this.isSolidAt(chamber, state, dx, dy))
      }
    }

    this.solid = solid
  }

  /**
   * Whether the side neighbour one way holds a portal the subject can cross
   * into: the plain move that way crosses.
   * @param way - The way from the subject's tile
   * @returns True when it does
   */
  isCrossable(way: Direction): boolean {
    return this.faces[way] === PortalFace.CROSSABLE
  }

  /**
   * Whether the side neighbour one way holds a portal the subject could walk
   * into, but the plain move that way is refused (the far side is blocked), so
   * it is a solid wall that answers a push with an error.
   * @param way - The way from the subject's tile
   * @returns True when it does
   */
  isRefused(way: Direction): boolean {
    return this.faces[way] === PortalFace.REFUSED
  }

  /**
   * Whether a tile is solid to the body.
   * @param x - Column
   * @param y - Row
   * @returns True for a solid tile of the three by three around the subject's, or any tile beyond it; the subject's own tile never is
   */
  isSolid(x: number, y: number): boolean {
    const dx = x - this.x
    const dy = y - this.y

    if ((Math.abs(dx) > 1) || (Math.abs(dy) > 1)) {
      return true
    }

    return this.solid[(dx + 1) + ((dy + 1) * 3)] ?? true
  }

  /**
   * What the side neighbour one way is as a portal's wall, read from the
   * rules' plain move into it.
   * @param chamber - The chamber being played
   * @param state - The state now
   * @param way - The way from the subject's tile
   * @returns Crossable when the move crosses, refused when it enters a portal and is refused, none for anything else
   */
  private static faceAt(chamber: CompiledChamber, state: RulesState, way: Direction): PortalFace {
    const x = state.subjectX + DELTAS[way].dx
    const y = state.subjectY + DELTAS[way].dy

    if (!chamber.isWall(x, y) || (portalEntrance(state, x, y, way) === null)) {
      return PortalFace.NONE
    }

    const events = step(chamber, state, PLAIN_MOVES[way]).events

    if (events.includes(GameEvent.CROSSED)) {
      return PortalFace.CROSSABLE
    }

    return events.includes(GameEvent.REFUSED) ? PortalFace.REFUSED : PortalFace.NONE
  }

  /**
   * Whether one tile next to the subject's, or the subject's own, is solid.
   * @param chamber - The chamber being played
   * @param state - The state now
   * @param dx - Column step from the subject's tile, from -1 to 1
   * @param dy - Row step from the subject's tile, from -1 to 1
   * @returns True when solid
   */
  private isSolidAt(chamber: CompiledChamber, state: RulesState, dx: number, dy: number): boolean {
    const x = state.subjectX + dx
    const y = state.subjectY + dy

    if ((dx === 0) && (dy === 0)) {
      return false
    }

    const way = DIRECTIONS.find((direction) => (DELTAS[direction].dx === dx) && (DELTAS[direction].dy === dy))

    if (way === undefined) {
      // A diagonal tile lies along the wall of the side neighbour across its column and of the one across its row
      const alongPortal = this.isCrossable((dx > 0) ? Direction.RIGHT : Direction.LEFT) || this.isCrossable((dy > 0) ? Direction.UP : Direction.DOWN)

      return chamber.isWall(x, y) || alongPortal || boxBlocksEntry(state, x, y) || DIRECTIONS.every((direction) => !canEnter(state, x, y, direction))
    }

    // A wall is solid, but for one holding a portal that the move crosses into
    if (chamber.isWall(x, y)) {
      return this.faces[way] !== PortalFace.CROSSABLE
    }

    const moved = step(chamber, state, PLAIN_MOVES[way]).state

    return (moved.subjectX === state.subjectX) && (moved.subjectY === state.subjectY)
  }
}
