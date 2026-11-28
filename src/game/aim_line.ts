import {Direction} from '@/game/direction'
import {PALETTE} from '@/game/palette'
import type {RulesState} from '@/game/rules/rules_state'
import {type ShotTrace, ShotTraceKind} from '@/game/rules/shot_trace'
import {canShoot, traceAimedShot} from '@/game/rules/step'
import type {SubjectPlacement} from '@/game/subject_pose'
import type {TilePainter} from '@/game/tile_painter'

/**
 * Where the aim line runs: from the gun's muzzle to where a portal shot
 * fired now would stop.
 */
export type AimLine = {
  readonly fromX: number // The muzzle, in tiles from the chamber's left edge
  readonly fromY: number // The muzzle, in tiles from the chamber's bottom edge
  readonly towardsX: number // The way the subject is drawn facing, along the chamber's columns: the angle's cosine
  readonly towardsY: number // And along its rows: the angle's sine
  readonly trace: ShotTrace // Where the shot would stop (traceAimedShot)
}

/** How far ahead of the body's middle the gun's muzzle is, along the angle drawn, in tiles: the claw's prongs end 117 px above the middle of subject_holding_gun, 256 px across */
const MUZZLE_AHEAD = 117 / 256

/** How far to the right of the body's middle the muzzle is, in tiles, since the gun is held off-centre: the prongs are centred 56.75 px right of the sprite's middle */
const MUZZLE_RIGHT = 56.75 / 256

/** The line's width, as a share of a tile: 1.5 px on a 56 px tile, chosen on the aim cue mixer */
const LINE_WIDTH = 1.5 / 56

/** The mark's length across the face, as a share of a tile: 14 px on a 56 px tile */
const MARK_LENGTH = 14 / 56

/** The mark's width, as a share of a tile: 2.5 px on a 56 px tile */
const MARK_WIDTH = 2.5 / 56

/** Far enough past the canvas's edges, in pixels, that a clip this big leaves the whole canvas in it */
const CLIP_REACH = 100000

/**
 * The aim line the subject shows now: from its gun's muzzle, placed by the
 * angle it is drawn at, to where a portal shot fired from the body's middle
 * at the angle aimed would stop, as the rules trace it (on an arrow, the
 * arrow's way). None while a shot would not leave (canShoot): while the
 * subject carries a box or stands in a fizzler that is on.
 * @param state - The state now
 * @param subject - Where the body's middle is and the angle the subject is drawn at
 * @param aimAngle - The angle aimed, in radians counter-clockwise from right
 * @returns The line, or null when none is shown
 */
export function findAimLine(state: RulesState, subject: SubjectPlacement, aimAngle: number): AimLine | null {
  if (!canShoot(state)) {
    return null
  }

  const towardsX = Math.cos(subject.angle)
  const towardsY = Math.sin(subject.angle)

  // Ahead along the angle drawn, then to its right, a quarter turn clockwise
  return {
    fromX: subject.x + (MUZZLE_AHEAD * towardsX) + (MUZZLE_RIGHT * towardsY),
    fromY: subject.y + (MUZZLE_AHEAD * towardsY) - (MUZZLE_RIGHT * towardsX),
    towardsX: towardsX,
    towardsY: towardsY,
    trace: traceAimedShot(state, subject.x, subject.y, aimAngle),
  }
}

/**
 * Draws the aim line, faint: a thin line from the muzzle to where the shot
 * would stop, and a short mark across the face it would meet there; a shot
 * squeezed through a corner, a miss, gets no mark, and a stop nearer than the
 * muzzle (a wall just ahead) gets its mark alone. The line stops at the mark
 * rather than crossing it, so where they meet is no brighter.
 * @param painter - Paints on the canvas
 * @param line - The line
 */
export function drawAimLine(painter: TilePainter, line: AimLine): void {
  const trace = line.trace
  // How far past the muzzle the stop is, along the way the subject faces
  const ahead = ((trace.hitX - line.fromX) * line.towardsX) + ((trace.hitY - line.fromY) * line.towardsY)

  // A frame on the chamber's bottom-left corner, with x to the right and y down
  painter.drawInFrame(0, 0, Direction.UP, (ctx, tileSize) => {
    const toX = trace.hitX * tileSize
    const toY = -trace.hitY * tileSize

    if (trace.kind === ShotTraceKind.FACE) {
      const length = MARK_LENGTH * tileSize
      const width = Math.max(MARK_WIDTH * tileSize, 1)
      // A face entered from above or below runs along a row, so its mark lies along it too
      const alongRow = (trace.side === Direction.UP) || (trace.side === Direction.DOWN)
      const markWidth = alongRow ? length : width
      const markHeight = alongRow ? width : length
      const markLeft = toX - (markWidth / 2)
      const markTop = toY - (markHeight / 2)

      ctx.fillStyle = PALETTE.aimMark
      ctx.fillRect(markLeft, markTop, markWidth, markHeight)

      // Everything but the mark, so the line drawn next leaves it alone
      ctx.beginPath()
      ctx.rect(-CLIP_REACH, -CLIP_REACH, 2 * CLIP_REACH, 2 * CLIP_REACH)
      ctx.rect(markLeft, markTop, markWidth, markHeight)
      ctx.clip('evenodd')
    }

    if (ahead > 0) {
      ctx.strokeStyle = PALETTE.aimLine
      ctx.lineWidth = Math.max(LINE_WIDTH * tileSize, 1)
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(line.fromX * tileSize, -line.fromY * tileSize)
      ctx.lineTo(toX, toY)
      ctx.stroke()
    }
  })
}
