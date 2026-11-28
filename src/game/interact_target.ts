import type {PositionData} from '@/game/chamber_data'
import {DELTAS, Direction} from '@/game/direction'
import {PALETTE} from '@/game/palette'
import type {RulesState} from '@/game/rules/rules_state'
import {canInteract, canInteractInPlace, putDownTile} from '@/game/rules/step'
import type {TilePainter} from '@/game/tile_painter'

/** The outline's width, as a share of a tile: 2 px on a 56 px tile, chosen on the aim cue mixer */
const OUTLINE_WIDTH = 2 / 56

/**
 * The tile the interact key would act on now, beside the subject's the way
 * it faces (the aim snapped to four ways): where a carried box would be put
 * down, or the tile faced when it can't be; otherwise the tile faced while a
 * box lies in reach there. None while something on the subject's own tile
 * takes the key (a switch), which acts there instead, and none while nothing
 * is in reach.
 * @param state - The state now
 * @returns The tile, or null when none is marked
 */
export function findInteractTarget(state: RulesState): PositionData | null {
  const x = state.subjectX
  const y = state.subjectY
  const facing = state.facing
  const faced = {
    x: x + DELTAS[facing].dx,
    y: y + DELTAS[facing].dy,
  }

  if (canInteractInPlace(state, x, y)) {
    return null
  }

  if (state.isCarrying) {
    return putDownTile(state, x, y, facing) ?? faced
  }

  return canInteract(state, x, y, facing) ? faced : null
}

/**
 * Draws a faint square on a tile's edge, inside the tile, over a box lying
 * there.
 * @param painter - Paints on the canvas
 * @param tile - The tile
 */
export function drawInteractTarget(painter: TilePainter, tile: PositionData): void {
  // A frame on the tile's top-left corner, with x to the right and y down
  painter.drawInFrame(tile.x, tile.y + 1, Direction.UP, (ctx, tileSize) => {
    const width = Math.max(OUTLINE_WIDTH * tileSize, 1)

    ctx.strokeStyle = PALETTE.interactOutline
    ctx.lineWidth = width
    ctx.lineJoin = 'miter'
    ctx.strokeRect(width / 2, width / 2, tileSize - width, tileSize - width)
  })
}
