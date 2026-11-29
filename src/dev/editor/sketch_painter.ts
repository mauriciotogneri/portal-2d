/**
 * Draws the editor's sketches with the game's sprites. Development only.
 */
import type {Sketch} from '@/dev/editor/sketch'
import {itemInfo, type PlacedItem, type SketchItem} from '@/dev/editor/sketch_items'
import {Direction} from '@/game/direction'
import {glowStrength} from '@/game/element_drawings'
import {FizzlerField} from '@/game/fizzler_field'
import {LightBarrierBand} from '@/game/light_barrier_band'
import type {BeamOrientation} from '@/game/rules/compiled_chamber'
import {type SpriteName, STRIP_TILE, TILE_QUARTERS} from '@/game/sprite_set'
import {TilePainter} from '@/game/tile_painter'

/** An item drawn on a tile, with the tile's column and its row counted up from the bottom, as the painter counts them. */
type DrawnItem = {
  readonly placed: PlacedItem // The item
  readonly x: number // Column
  readonly y: number // Row, from 0 at the bottom
}

/** The grounds drawn as a wall, under what an emitter or receiver adds */
const WALL_GROUNDS: ReadonlySet<SketchItem> = new Set<SketchItem>([
  'wall',
  'blockedWall',
  'emitter',
  'receiver',
])

/** The pieces and tops drawn over the walls, in the game's drawing order (src/game/rules/draw_layer.ts and the element registry): blockers, fixtures, items, the subject */
const DRAWING_ORDER: readonly SketchItem[] = [
  'emitter',
  'lightBarrier',
  'ditch',
  'grate',
  'laser',
  'door',
  'exit',
  'button',
  'receiver',
  'switch',
  'box',
  'mirrorBox',
  'subject',
]

/** The sprites of the items drawn as one sprite turned the way they face */
const SINGLE_SPRITES: Partial<Readonly<Record<SketchItem, SpriteName>>> = {
  emitter: 'emitter_on',
  receiver: 'receiver_dark',
  grate: 'ditch_bridged',
  door: 'door_closed',
  exit: 'exit_closed',
  button: 'button_up',
  switch: 'switch',
  box: 'box',
  mirrorBox: 'box_mirror',
  subject: 'subject_holding_gun',
}

/** The end plates' sprites of the items drawn as a run, unlit and lit */
const END_PLATES: Partial<Readonly<Record<SketchItem, readonly [SpriteName, SpriteName]>>> = {
  laser: [
    'laser_end_off',
    'laser_end_on',
  ],
  lightBarrier: [
    'light_barrier_end_off',
    'light_barrier_end_on',
  ],
  fizzler: [
    'fizzler_end_off',
    'fizzler_end_on',
  ],
}

/** How an end plate is turned at each end of a run, by the way the run goes: left and right, or top and bottom (as in element_drawings.ts) */
const END_TURNS: Readonly<Record<BeamOrientation, readonly Direction[]>> = {
  H: [
    Direction.UP,
    Direction.DOWN,
  ],
  V: [
    Direction.RIGHT,
    Direction.LEFT,
  ],
}

/**
 * Which way an item that lies across or along runs.
 * @param way - The way it faces: up for across, right for along
 * @returns Left to right, or top to bottom
 */
function orientationOf(way: Direction): BeamOrientation {
  return way === Direction.RIGHT ? 'V' : 'H'
}

/**
 * Draws a sketch onto a canvas with the game's sprites, tile by tile, each
 * item on its own tile as it starts in a chamber: doors and the exit closed,
 * buttons up, emitters, lasers, fizzlers and light barriers on, receivers
 * dark. Walls and ditches are lone blocks that never join, a laser,
 * fizzler or light barrier is a run one tile long with its end plates at
 * both ends, and no ray or beam is traced across the room. Tiles are sized
 * as the chamber screen sizes them; an empty tile shows the chamber's
 * background.
 */
export class SketchPainter {
  private readonly painter: TilePainter // Paints the sprites
  private readonly fields = new FizzlerField() // Draws the fizzlers' fields

  /**
   * Takes over a canvas.
   * @param canvas - The canvas to draw on
   * @param screenWidth - Width available to the sketch, in canvas pixels
   * @param screenHeight - Height available to the sketch, in canvas pixels
   * @param minimumTiles - Fewest tiles the tiles are sized for each way, as for a chamber
   */
  constructor(canvas: HTMLCanvasElement, screenWidth: number, screenHeight: number, minimumTiles: number) {
    this.painter = new TilePainter(canvas, screenWidth, screenHeight, minimumTiles)
  }

  /**
   * Changes the area available to the sketch, taking effect on the next draw.
   * @param screenWidth - Width available, in canvas pixels
   * @param screenHeight - Height available, in canvas pixels
   */
  resize(screenWidth: number, screenHeight: number): void {
    this.painter.resize(screenWidth, screenHeight)
  }

  /**
   * Sizes the canvas for a sketch and draws it: the floor, the walls over
   * their shared shadow, then the pieces and what stands on top in the
   * game's order, the fizzlers' fields over everything and the lasers' glow.
   * @param sketch - The sketch
   */
  draw(sketch: Sketch): void {
    const painter = this.painter
    const items = SketchPainter.itemsOf(sketch)

    painter.setSize(sketch.width, sketch.height)
    painter.clear()
    for (const drawn of items) {
      if (itemInfo(drawn.placed.item).layer === 'ground' && !WALL_GROUNDS.has(drawn.placed.item)) {
        painter.drawSprite('floor', drawn.x, drawn.y)
      }
      if (drawn.placed.item === 'slideFloor') {
        painter.drawSprite('slide_floor', drawn.x, drawn.y)
      }
    }
    for (const drawn of items) {
      if (drawn.placed.item === 'arrow') {
        painter.drawSprite('arrow', drawn.x, drawn.y, drawn.placed.way)
      } else if (drawn.placed.item === 'turnableArrow') {
        painter.drawSprite('turntable', drawn.x, drawn.y)
        painter.drawSprite('turntable_arrow', drawn.x, drawn.y, drawn.placed.way)
      }
    }

    const structure = painter.createLayer()
    for (const drawn of items) {
      if (WALL_GROUNDS.has(drawn.placed.item)) {
        SketchPainter.drawLoneBlock(structure, drawn.placed.item === 'blockedWall' ? 'blocked_wall' : 'wall', drawn.x, drawn.y)
      }
    }
    painter.drawLayer(structure, true)

    painter.drawShadowsFirst(() => {
      // A light barrier's band goes under its end plates
      for (const drawn of items) {
        if (drawn.placed.item === 'lightBarrier') {
          LightBarrierBand.drawLone(painter, drawn.x, drawn.y, orientationOf(drawn.placed.way))
        }
      }
      for (const item of DRAWING_ORDER) {
        for (const drawn of items) {
          if (drawn.placed.item === item) {
            this.drawItem(drawn)
          }
        }
      }
    })

    painter.drawShadowsFirst(() => {
      for (const drawn of items) {
        if (drawn.placed.item === 'fizzler') {
          this.fields.drawLone(painter, drawn.x, drawn.y, orientationOf(drawn.placed.way))
          this.drawEndPlates(drawn)
        }
      }
    })

    for (const drawn of items) {
      if (drawn.placed.item === 'laser') {
        painter.drawSpriteAdded('laser_glow', drawn.x, drawn.y, drawn.placed.way, glowStrength(null))
      }
    }
  }

  /**
   * Draws one item that goes over the walls, before the fizzlers' fields.
   * @param drawn - The item and its tile
   */
  private drawItem(drawn: DrawnItem): void {
    const {
      placed,
      x,
      y,
    } = drawn
    const sprite = SINGLE_SPRITES[placed.item]
    if (placed.item === 'ditch') {
      SketchPainter.drawLoneBlock(this.painter, 'ditch', x, y)
    } else if (placed.item === 'laser') {
      this.painter.drawSprite('laser_on', x, y, placed.way)
      this.drawEndPlates(drawn)
    } else if (placed.item === 'lightBarrier') {
      this.drawEndPlates(drawn)
    } else if (sprite !== undefined) {
      this.painter.drawSprite(sprite, x, y, placed.way)
    }
  }

  /**
   * Draws the end plates of a laser, fizzler or light barrier at both ends of its one-tile run, lit.
   * @param drawn - The item and its tile
   */
  private drawEndPlates(drawn: DrawnItem): void {
    const plates = END_PLATES[drawn.placed.item]
    if (plates === undefined) {
      return
    }
    for (const turn of END_TURNS[orientationOf(drawn.placed.way)]) {
      this.painter.drawSprite(plates[0], drawn.x, drawn.y, turn)
      this.painter.drawSprite(plates[1], drawn.x, drawn.y, turn)
    }
  }

  /**
   * Draws a tile of a joined mass, a wall or an open ditch, as a lone block, joined to nothing.
   * @param painter - Paints on the canvas, or on a layer
   * @param name - The strip's sprite
   * @param x - Column
   * @param y - Row, from 0 at the bottom
   */
  private static drawLoneBlock(painter: TilePainter, name: SpriteName, x: number, y: number): void {
    for (const tileQuarter of TILE_QUARTERS) {
      painter.drawStripQuarter(name, STRIP_TILE.lone, tileQuarter, x, y)
    }
  }

  /**
   * Lists every item in a sketch with its tile, rows counted up from the bottom.
   * @param sketch - The sketch
   * @returns Each tile's ground, pieces and top, tile by tile
   */
  private static itemsOf(sketch: Sketch): DrawnItem[] {
    const items: DrawnItem[] = []
    for (let row = 0; row < sketch.height; row++) {
      for (let column = 0; column < sketch.width; column++) {
        const tile = sketch.tileAt(column, row)
        if (tile === null) {
          continue
        }
        const y = sketch.height - 1 - row
        for (const placed of [
          tile.ground,
          ...tile.pieces,
          tile.top,
        ]) {
          if (placed !== null) {
            items.push({
              placed: placed,
              x: column,
              y: y,
            })
          }
        }
      }
    }
    return items
  }
}
