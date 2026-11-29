/**
 * A chamber sketched in the editor. Development only.
 */
import {itemInfo, type PlacedItem, type SketchItem} from '@/dev/editor/sketch_items'
import {Direction} from '@/game/direction'

/** What one tile of a sketch holds, each layer empty or holding one item, but for two lasers crossing. */
export type SketchTile = {
  readonly ground: PlacedItem | null // Floor, slide floor, a wall of any kind, a ditch or a grate, or nothing
  readonly pieces: readonly PlacedItem[] // What stands on the ground: none or one, or two lasers that cross
  readonly top: PlacedItem | null // A box or the subject, or nothing
}

/** The fewest tiles a sketch has each way */
export const SKETCH_MIN_SIZE = 3

/** The most tiles a sketch has each way */
export const SKETCH_MAX_SIZE = 32

/** A tile holding nothing */
const EMPTY_TILE: SketchTile = {
  ground: null,
  pieces: [],
  top: null,
}

/** Plain floor, put under a piece or top placed where there is none */
const FLOOR: PlacedItem = {
  item: 'floor',
  way: Direction.UP,
}

/** Grounds that hold nothing else: the walls of every kind, and the ditch, open or bridged by its grate */
const HOLDS_NOTHING_ELSE: ReadonlySet<SketchItem> = new Set<SketchItem>([
  'wall',
  'blockedWall',
  'emitter',
  'receiver',
  'ditch',
  'grate',
])

/** Pieces that never stand on slide floor */
const NOT_ON_SLIDE_FLOOR: ReadonlySet<SketchItem> = new Set<SketchItem>([
  'door',
  'exit',
  'arrow',
  'turnableArrow',
  'switch',
])

/** Items a sketch holds once at most, as a chamber holds one subject and one exit */
const ONLY_ONE: ReadonlySet<SketchItem> = new Set<SketchItem>([
  'subject',
  'exit',
])

/**
 * Whether two items are placed alike.
 * @param first - One item, or nothing
 * @param second - The other, or nothing
 * @returns True when both are the same item facing the same way, or both nothing
 */
function samePlaced(first: PlacedItem | null | undefined, second: PlacedItem | null | undefined): boolean {
  return first?.item === second?.item && first?.way === second?.way
}

/**
 * Whether two tiles hold the same.
 * @param first - One tile
 * @param second - The other
 * @returns True when every layer holds the same
 */
function sameTile(first: SketchTile, second: SketchTile): boolean {
  return samePlaced(first.ground, second.ground)
    && samePlaced(first.top, second.top)
    && first.pieces.length === second.pieces.length
    && first.pieces.every((piece, i) => samePlaced(piece, second.pieces[i]))
}

/**
 * Whether a piece or top needs plain floor put under it.
 * @param ground - The tile's ground
 * @param item - The piece or top placed
 * @returns True on a tile with no ground, a ground that holds nothing else, or slide floor under a piece that never stands on it
 */
function needsFloor(ground: PlacedItem | null, item: SketchItem): boolean {
  return ground === null || HOLDS_NOTHING_ELSE.has(ground.item) || (ground.item === 'slideFloor' && NOT_ON_SLIDE_FLOOR.has(item))
}

/**
 * Works out what a tile holds once an item is placed on it. The new item
 * always stays, taking out whatever the game wouldn't let share its tile
 * with it (docs/elements.md, "What shares a tile"): a ground that holds
 * nothing else clears the tile, slide floor drops the pieces that never
 * stand on it, a piece replaces the piece there (but a laser crossing
 * another) and takes away a box or the subject unless it is a button, and a
 * box or the subject drops every piece but a button. A piece or top placed
 * where there is no floor for it gets plain floor under it.
 * @param tile - What the tile holds
 * @param placed - The item placed
 * @returns What it holds then
 */
function placedOn(tile: SketchTile, placed: PlacedItem): SketchTile {
  const layer = itemInfo(placed.item).layer
  if (layer === 'ground') {
    if (HOLDS_NOTHING_ELSE.has(placed.item)) {
      return {
        ground: placed,
        pieces: [],
        top: null,
      }
    }
    return {
      ground: placed,
      pieces: placed.item === 'slideFloor' ? tile.pieces.filter((piece) => !NOT_ON_SLIDE_FLOOR.has(piece.item)) : tile.pieces,
      top: tile.top,
    }
  }
  const ground = needsFloor(tile.ground, placed.item) ? FLOOR : tile.ground
  if (layer === 'piece') {
    // Two lasers cross only when they run different ways, the new one put last
    const crossed = placed.item === 'laser' ? tile.pieces.filter((piece) => piece.item === 'laser' && piece.way !== placed.way) : []
    return {
      ground: ground,
      pieces: [
        ...crossed,
        placed,
      ],
      top: placed.item === 'button' ? tile.top : null,
    }
  }
  return {
    ground: ground,
    pieces: tile.pieces.filter((piece) => piece.item === 'button'),
    top: placed,
  }
}

/**
 * A chamber sketched in the editor: a grid of tiles, counted from the top
 * left, row 0 at the top, as on the screen, each holding a ground, what
 * stands on it, and a box or the subject on top. Items are placed one at a
 * time, on the rules of placedOn(), and taken off from the top down; a
 * sketch holds one subject and one exit at most, so placing either again
 * moves it. Never checked against the rules of a chamber beyond that: its
 * edge need not be walled, and it needs no subject or exit.
 */
export class Sketch {
  private columns: number // Width, in tiles
  private rows: number // Height, in tiles
  private tiles: SketchTile[] // Every tile, row by row from the top, each from the left

  /**
   * Makes an empty sketch.
   * @param width - Width, in tiles
   * @param height - Height, in tiles
   */
  constructor(width: number, height: number) {
    this.columns = width
    this.rows = height
    this.tiles = Array.from({
      length: width * height,
    }, () => EMPTY_TILE)
  }

  /**
   * Width, in tiles.
   */
  get width(): number {
    return this.columns
  }

  /**
   * Height, in tiles.
   */
  get height(): number {
    return this.rows
  }

  /**
   * Whether every tile is empty.
   */
  get isEmpty(): boolean {
    return this.tiles.every((tile) => tile.ground === null && tile.pieces.length === 0 && tile.top === null)
  }

  /**
   * Reads what a tile holds.
   * @param column - The tile's column, from 0 at the left
   * @param row - The tile's row, from 0 at the top
   * @returns What it holds, or null for a tile outside the sketch
   */
  tileAt(column: number, row: number): SketchTile | null {
    if (column < 0 || column >= this.columns || row < 0 || row >= this.rows) {
      return null
    }
    return this.tiles[(row * this.columns) + column] ?? null
  }

  /**
   * Places an item on a tile, taking out what can't share the tile with it,
   * and the subject or exit from anywhere else when it is one.
   * @param column - The tile's column, from 0 at the left
   * @param row - The tile's row, from 0 at the top
   * @param placed - The item and the way it faces
   * @returns Whether the sketch changed
   */
  place(column: number, row: number, placed: PlacedItem): boolean {
    const tile = this.tileAt(column, row)
    if (tile === null) {
      return false
    }
    const next = placedOn(tile, placed)
    if (sameTile(tile, next)) {
      return false
    }
    if (ONLY_ONE.has(placed.item)) {
      this.removeEverywhere(placed.item)
    }
    this.tiles[(row * this.columns) + column] = next
    return true
  }

  /**
   * Takes the topmost item off a tile: the box or the subject, else the last
   * piece placed, else the ground.
   * @param column - The tile's column, from 0 at the left
   * @param row - The tile's row, from 0 at the top
   * @returns Whether the sketch changed, false for an empty tile
   */
  removeTop(column: number, row: number): boolean {
    const tile = this.tileAt(column, row)
    if (tile === null) {
      return false
    }
    let next: SketchTile
    if (tile.top !== null) {
      next = {
        ...tile,
        top: null,
      }
    } else if (tile.pieces.length > 0) {
      next = {
        ...tile,
        pieces: tile.pieces.slice(0, -1),
      }
    } else if (tile.ground !== null) {
      next = EMPTY_TILE
    } else {
      return false
    }
    this.tiles[(row * this.columns) + column] = next
    return true
  }

  /**
   * Changes the sketch's size, keeping its top left corner where it is:
   * tiles added are empty, and what falls outside is dropped.
   * @param width - The new width, in tiles
   * @param height - The new height, in tiles
   */
  resize(width: number, height: number): void {
    const tiles: SketchTile[] = []
    for (let row = 0; row < height; row++) {
      for (let column = 0; column < width; column++) {
        tiles.push(this.tileAt(column, row) ?? EMPTY_TILE)
      }
    }
    this.columns = width
    this.rows = height
    this.tiles = tiles
  }

  /**
   * Empties every tile, keeping the size.
   */
  clear(): void {
    this.tiles.fill(EMPTY_TILE)
  }

  /**
   * Takes an item off every tile that holds it.
   * @param item - The item, one held on the piece or top layer
   */
  private removeEverywhere(item: SketchItem): void {
    this.tiles = this.tiles.map((tile) => ({
      ground: tile.ground,
      pieces: tile.pieces.filter((piece) => piece.item !== item),
      top: tile.top?.item === item ? null : tile.top,
    }))
  }
}
