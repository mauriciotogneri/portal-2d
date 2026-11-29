/**
 * The editor's sketch, kept in localStorage so it survives leaving the editor
 * and reloading the page: its size, what each tile holds, the item selected
 * and the way each item was last turned. Not synced between tabs: each tab
 * writes the sketch it shows after every change. Also the sketch's file, for
 * Export and Import: the same record without the palette's state.
 * Development only: only the editor screen, itself in development builds
 * alone, reads it.
 */
import {Sketch, SKETCH_MAX_SIZE, SKETCH_MIN_SIZE} from '@/dev/editor/sketch'
import {findItem, itemInfo, type PlacedItem, SKETCH_ITEMS, type SketchItem} from '@/dev/editor/sketch_items'
import type {Direction} from '@/game/direction'

/** What the editor shows: the sketch, the item selected and the way each item faces in the palette. */
export type EditorSession = {
  sketch: Sketch // The sketch
  selected: SketchItem // The item a left click places
  ways: Partial<Record<SketchItem, Direction>> // The way each item turned in the palette faces; up for one missing
}

/** What is stored: an item placed, as its name and its way. */
type StoredItem = [string, string]

/** A sketch's file, as exported: its size and what each tile holds. */
type SketchFile = {
  version: typeof EDITOR_SKETCH_VERSION // Format of the record
  width: number // Width, in tiles
  height: number // Height, in tiles
  tiles: StoredItem[][] // Each tile's items from the bottom up, ground, pieces then top, row by row from the top, each from the left
}

/** What is stored: the sketch's file, with the palette's state. */
type StoredSession = SketchFile & {
  selected: SketchItem // The item selected
  ways: Partial<Record<SketchItem, Direction>> // The way each turned item faces
}

const EDITOR_SKETCH_STORAGE_KEY = 'portal-2d.editor-sketch'

const EDITOR_SKETCH_VERSION = 1 // Format of the stored record; a record of any other version is ignored

const DEFAULT_WIDTH = 24 // A new sketch's width, in tiles

const DEFAULT_HEIGHT = 14 // A new sketch's height, in tiles

/**
 * Whether a parsed JSON value is an object of named values (not an array).
 * @param value - The parsed value
 * @returns True for an object
 */
function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Reads a stored size, kept within the sketch's limits.
 * @param value - The stored value
 * @param fallback - The size for a value that isn't a whole number
 * @returns The size, in tiles
 */
function readSize(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isInteger(value) ? Math.min(Math.max(value, SKETCH_MIN_SIZE), SKETCH_MAX_SIZE) : fallback
}

/**
 * Reads a stored item placed.
 * @param value - The stored value
 * @returns The item and its way, or null for anything else, or a way the item can't face
 */
function readPlaced(value: unknown): PlacedItem | null {
  if (!Array.isArray(value) || value.length !== 2) {
    return null
  }
  const item = findItem(value[0])
  if (item === null) {
    return null
  }
  const way = itemInfo(item).ways.find((entry) => entry === value[1])
  return way === undefined ? null : {
    item: item,
    way: way,
  }
}

/**
 * Reads the stored way of each item turned in the palette, keeping the ways each item can face.
 * @param value - The stored value
 * @returns The ways
 */
function readWays(value: unknown): Partial<Record<SketchItem, Direction>> {
  const ways: Partial<Record<SketchItem, Direction>> = {}
  if (!isPlainObject(value)) {
    return ways
  }
  for (const info of SKETCH_ITEMS) {
    const way = info.ways.find((entry) => entry === value[info.item])
    if (way !== undefined) {
      ways[info.item] = way
    }
  }
  return ways
}

/**
 * Makes a new session: an empty sketch of the default size, with floor selected.
 * @returns The session
 */
function newSession(): EditorSession {
  return {
    sketch: new Sketch(DEFAULT_WIDTH, DEFAULT_HEIGHT),
    selected: 'floor',
    ways: {},
  }
}

/**
 * Reads a stored or imported sketch, placing each tile's items again, from
 * the bottom up, so the sketch keeps to its rules whatever was stored; an
 * item that can't be read is left out.
 * @param value - The parsed record
 * @returns The sketch, or null for a record that isn't a sketch of this version
 */
function readSketch(value: unknown): Sketch | null {
  if (!isPlainObject(value) || value.version !== EDITOR_SKETCH_VERSION || !Array.isArray(value.tiles)) {
    return null
  }
  const sketch = new Sketch(readSize(value.width, DEFAULT_WIDTH), readSize(value.height, DEFAULT_HEIGHT))
  // Tiles are found by the record's own width, so a hand-edited file wider than the limit is cropped, not shifted
  const rowLength = typeof value.width === 'number' && Number.isInteger(value.width) && value.width > 0 ? value.width : sketch.width
  value.tiles.forEach((stored: unknown, index) => {
    if (!Array.isArray(stored)) {
      return
    }
    for (const item of stored) {
      const placed = readPlaced(item)
      if (placed !== null) {
        sketch.place(index % rowLength, Math.floor(index / rowLength), placed)
      }
    }
  })
  return sketch
}

/**
 * Reads a stored session.
 * @param value - The parsed stored value
 * @returns The session, or a new one for a record that isn't one of this version
 */
function readSession(value: unknown): EditorSession {
  const sketch = readSketch(value)
  if (sketch === null || !isPlainObject(value)) {
    return newSession()
  }
  return {
    sketch: sketch,
    selected: findItem(value.selected) ?? 'floor',
    ways: readWays(value.ways),
  }
}

/**
 * Writes a sketch as its file's record.
 * @param sketch - The sketch
 * @returns Its size and each tile's items
 */
function sketchFile(sketch: Sketch): SketchFile {
  const tiles: StoredItem[][] = []
  for (let row = 0; row < sketch.height; row++) {
    for (let column = 0; column < sketch.width; column++) {
      const tile = sketch.tileAt(column, row)
      const placed = tile === null ? [] : [
        tile.ground,
        ...tile.pieces,
        tile.top,
      ]
      tiles.push(placed.filter((item) => item !== null).map((item) => [
        item.item,
        item.way,
      ]))
    }
  }
  return {
    version: EDITOR_SKETCH_VERSION,
    width: sketch.width,
    height: sketch.height,
    tiles: tiles,
  }
}

/**
 * Loads the stored session.
 * @returns The session, or a new one when nothing usable is stored
 */
export function loadEditorSession(): EditorSession {
  try {
    const text = localStorage.getItem(EDITOR_SKETCH_STORAGE_KEY)
    if (text === null) {
      return newSession()
    }
    const value: unknown = JSON.parse(text)
    return readSession(value)
  } catch (_error) {
    // Storage blocked or the text is not JSON
    return newSession()
  }
}

/**
 * Stores the session.
 * @param session - The session to store
 */
export function saveEditorSession(session: EditorSession): void {
  const stored: StoredSession = {
    ...sketchFile(session.sketch),
    selected: session.selected,
    ways: session.ways,
  }
  try {
    localStorage.setItem(EDITOR_SKETCH_STORAGE_KEY, JSON.stringify(stored))
  } catch (_error) {
    // Storage blocked: the sketch lasts while the editor is open
  }
}

/**
 * Writes a sketch's file, for Export.
 * @param sketch - The sketch
 * @returns The file's text: its record as JSON
 */
export function sketchFileText(sketch: Sketch): string {
  return `${JSON.stringify(sketchFile(sketch))}\n`
}

/**
 * Reads a sketch's file, for Import, as a stored sketch is read.
 * @param text - The file's text
 * @returns The sketch, or null for a file that isn't a sketch of this version
 */
export function readSketchFile(text: string): Sketch | null {
  try {
    return readSketch(JSON.parse(text))
  } catch (_error) {
    // Not JSON
    return null
  }
}
