/**
 * What the editor's sketches are made of: every item the palette offers,
 * the layer of a tile it lies on, and the ways it can face. Development only.
 */
import {Direction} from '@/game/direction'

/** Something the editor can place on a tile. */
export type SketchItem =
  | 'floor'
  | 'slideFloor'
  | 'wall'
  | 'blockedWall'
  | 'emitter'
  | 'receiver'
  | 'ditch'
  | 'grate'
  | 'button'
  | 'switch'
  | 'door'
  | 'exit'
  | 'arrow'
  | 'turnableArrow'
  | 'laser'
  | 'fizzler'
  | 'lightBarrier'
  | 'box'
  | 'mirrorBox'
  | 'subject'

/** Where an item lies on its tile: the ground, a piece standing on it, or a box or the subject on top. */
export type SketchLayer = 'ground' | 'piece' | 'top'

/** An item as placed on a tile: which it is and the way it faces. */
export type PlacedItem = {
  readonly item: SketchItem // The item
  readonly way: Direction // The way it faces; up for an item that doesn't turn, up or right (across or along) for one that turns two ways
}

/** What the editor knows of an item. */
export type SketchItemInfo = {
  readonly item: SketchItem // The item
  readonly label: string // Its name in the palette
  readonly layer: SketchLayer // The layer of a tile it lies on
  readonly ways: readonly Direction[] // The ways it can face, in turning order, clockwise; up alone for one that doesn't turn
}

/** The ways an item that faces any way turns through, clockwise */
const FOUR_WAYS: readonly Direction[] = [
  Direction.UP,
  Direction.RIGHT,
  Direction.DOWN,
  Direction.LEFT,
]

/** The ways an item that lies across or along turns through: up for across (left to right, or '/' for a mirror), right for along (top to bottom, or '\') */
const TWO_WAYS: readonly Direction[] = [
  Direction.UP,
  Direction.RIGHT,
]

/** The way of an item that doesn't turn */
const ONE_WAY: readonly Direction[] = [Direction.UP]

/** Every item, in the palette's order: the ground, then the pieces, then what goes on top */
export const SKETCH_ITEMS: readonly SketchItemInfo[] = [
  {
    item: 'floor',
    label: 'Floor',
    layer: 'ground',
    ways: ONE_WAY,
  },
  {
    item: 'slideFloor',
    label: 'Slide floor',
    layer: 'ground',
    ways: ONE_WAY,
  },
  {
    item: 'wall',
    label: 'Wall',
    layer: 'ground',
    ways: ONE_WAY,
  },
  {
    item: 'blockedWall',
    label: 'Blocked wall',
    layer: 'ground',
    ways: ONE_WAY,
  },
  {
    item: 'emitter',
    label: 'Emitter',
    layer: 'ground',
    ways: FOUR_WAYS,
  },
  {
    item: 'receiver',
    label: 'Receiver',
    layer: 'ground',
    ways: FOUR_WAYS,
  },
  {
    item: 'ditch',
    label: 'Ditch',
    layer: 'ground',
    ways: ONE_WAY,
  },
  {
    item: 'grate',
    label: 'Grate',
    layer: 'ground',
    ways: ONE_WAY,
  },
  {
    item: 'button',
    label: 'Button',
    layer: 'piece',
    ways: ONE_WAY,
  },
  {
    item: 'switch',
    label: 'Switch',
    layer: 'piece',
    ways: ONE_WAY,
  },
  {
    item: 'door',
    label: 'Door',
    layer: 'piece',
    ways: TWO_WAYS,
  },
  {
    item: 'exit',
    label: 'Exit',
    layer: 'piece',
    ways: TWO_WAYS,
  },
  {
    item: 'arrow',
    label: 'Arrow',
    layer: 'piece',
    ways: FOUR_WAYS,
  },
  {
    item: 'turnableArrow',
    label: 'Turnable arrow',
    layer: 'piece',
    ways: FOUR_WAYS,
  },
  {
    item: 'laser',
    label: 'Laser',
    layer: 'piece',
    ways: TWO_WAYS,
  },
  {
    item: 'fizzler',
    label: 'Fizzler',
    layer: 'piece',
    ways: TWO_WAYS,
  },
  {
    item: 'lightBarrier',
    label: 'Light barrier',
    layer: 'piece',
    ways: TWO_WAYS,
  },
  {
    item: 'box',
    label: 'Box',
    layer: 'top',
    ways: ONE_WAY,
  },
  {
    item: 'mirrorBox',
    label: 'Mirror box',
    layer: 'top',
    ways: TWO_WAYS,
  },
  {
    item: 'subject',
    label: 'Subject',
    layer: 'top',
    ways: FOUR_WAYS,
  },
]

/**
 * Finds what the editor knows of an item.
 * @param item - The item
 * @returns Its entry in SKETCH_ITEMS
 * @throws Error for an item missing from SKETCH_ITEMS, which the type rules out
 */
export function itemInfo(item: SketchItem): SketchItemInfo {
  const info = SKETCH_ITEMS.find((entry) => entry.item === item)
  if (info === undefined) {
    throw new Error(`No sketch item ${item}`)
  }
  return info
}

/**
 * Finds an item by its name, as stored.
 * @param name - The stored name
 * @returns The item, or null for a name no item has
 */
export function findItem(name: unknown): SketchItem | null {
  return SKETCH_ITEMS.find((entry) => entry.item === name)?.item ?? null
}

/**
 * Turns an item a step through the ways it can face.
 * @param placed - The item and the way it faces
 * @param steps - +1 to turn it clockwise, -1 the other way
 * @returns The item facing its next way; the same for an item that doesn't turn
 */
export function turnItem(placed: PlacedItem, steps: number): PlacedItem {
  const ways = itemInfo(placed.item).ways
  const index = Math.max(ways.indexOf(placed.way), 0)
  return {
    item: placed.item,
    way: ways[(index + steps + ways.length) % ways.length] ?? Direction.UP,
  }
}
