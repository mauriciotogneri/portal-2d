<script setup lang="ts">
/**
 * Editor screen, in development builds only: a sketchpad for chambers. The
 * rail holds the sketch's dimensions, the palette of items, drawn with the
 * game's sprites and grouped by the layer of a tile they lie on, and the
 * actions; the stage shows the sketch, drawn as the chamber screen would size
 * it, with the controls along its foot. The tile under the pointer shows,
 * faded, how it would look with the selected item placed; a left click places
 * it and a right click takes the tile's topmost item off, each on every tile
 * the pointer then crosses while its button is held; R (Shift+R the other
 * way) or the mouse wheel over the stage turns the selected item. Nothing
 * here is a chamber: the sketch is never checked or played, only kept in the
 * browser (Saved data), so it survives leaving and reloading, and exported
 * to or imported from a file of its own. Clear sketch, and importing over a
 * sketch that isn't empty, ask first; Escape or Back to menu goes home.
 */
import {computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef} from 'vue'
import {useRouter} from 'vue-router'
import ConfirmDialog from '@/components/confirm_dialog.vue'
import {rememberEditorLeft} from '@/dev/editor/editor_visit'
import {Sketch, SKETCH_MAX_SIZE, SKETCH_MIN_SIZE} from '@/dev/editor/sketch'
import {SKETCH_ITEMS, type SketchItem, type SketchItemInfo, type SketchLayer, turnItem} from '@/dev/editor/sketch_items'
import {SketchPainter} from '@/dev/editor/sketch_painter'
import {Direction} from '@/game/direction'
import {loadEditorSession, readSketchFile, saveEditorSession, sketchFileText} from '@/services/editor_sketch_storage'
import {previousEntryIs} from '@/services/page_history'
import {playMusic} from '@/services/settings'

/** The palette's items of one layer, under its heading. */
type ItemGroup = {
  layer: SketchLayer // The layer
  label: string // Its heading
  items: readonly SketchItemInfo[] // Its items, in the palette's order
}

/** The confirmation showing, if any: clearing the sketch, or replacing it with an imported one. */
type EditorDialog = 'none' | 'clear' | 'import'

/** A tile of the sketch, from its top left. */
type TilePlace = {
  column: number // Column, from 0 at the left
  row: number // Row, from 0 at the top
}

/** A point over the sketch, in tiles from its top left corner, which may lie outside it. */
type SketchPoint = {
  x: number // Across, 1 for each tile
  y: number // Down, 1 for each tile
}

/** A pointer's place on the page, as its events give it. */
type PagePoint = Pick<PointerEvent, 'clientX' | 'clientY'>

/** What a drag over the sketch does to each tile it crosses: places the selected item, or takes the topmost item off. */
type StrokeAction = 'place' | 'remove'

/** The space a stage leaves for the sketch, in page pixels. */
type StageSize = {
  width: number // Width, inside its padding
  height: number // Height, inside its padding
}

const MINIMUM_TILES = 16 // The tiles are sized as if the sketch were at least this many tiles each way, as the chamber screen sizes a chamber's

const EXPORT_ADDRESS_LIFETIME = 10_000 // Milliseconds an exported file's temporary address stays valid, as a downloaded solution's

// The bit each drag's button, the left one or the right one, sets in a pointer event's held buttons
const STROKE_BUTTONS: Readonly<Record<StrokeAction, number>> = {
  place: 1,
  remove: 2,
}

const WHEEL_PAUSE_MILLISECONDS = 150 // How long the wheel must rest before its next movement turns the item again, so a trackpad's stream of small scrolls turns it once

const GROUP_LABELS: Readonly<Record<SketchLayer, string>> = {
  ground: 'Ground',
  piece: 'Pieces',
  top: 'On top',
}

const GROUPS: readonly ItemGroup[] = ([
  'ground',
  'piece',
  'top',
] as const).map((layer) => ({
  layer: layer,
  label: GROUP_LABELS[layer],
  items: SKETCH_ITEMS.filter((info) => info.layer === layer),
}))

const router = useRouter()

const session = loadEditorSession() // The sketch, the item selected and each item's way; never reactive, saved after every change
const selected = ref<SketchItem>(session.selected)
const widthField = ref(session.sketch.width)
const heightField = ref(session.sketch.height)
const dialog = ref<EditorDialog>('none')
const importProblem = ref('') // Why the last file picked couldn't be imported, or nothing

const stage = useTemplateRef<HTMLElement>('stage')
const board = useTemplateRef<HTMLElement>('board')
const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
const hover = useTemplateRef<HTMLElement>('hover')
const hoverPreview = useTemplateRef<HTMLCanvasElement>('hoverPreview')
const clearButton = useTemplateRef<HTMLButtonElement>('clearButton')
const importButton = useTemplateRef<HTMLButtonElement>('importButton')
const importInput = useTemplateRef<HTMLInputElement>('importInput')

const previewCanvases = new Map<SketchItem, HTMLCanvasElement>() // Each palette item's canvas, by item

let painter: SketchPainter | null = null // Draws the sketch on the stage's canvas, once mounted
let hoverPainter: SketchPainter | null = null // Draws the preview on the tile under the pointer, once mounted
let hoveredTile: TilePlace | null = null // The tile under the pointer, or null off the sketch
let pendingImport: Sketch | null = null // The sketch read from a file, while its confirmation shows
let resizeObserver: ResizeObserver | null = null // Refits the sketch when the stage changes size
let densityQuery: MediaQueryList | null = null // Matches the screen's current pixel density, to notice a change
let lastWheelMove = -Infinity // When the wheel last moved over the stage, in milliseconds on the page clock
let strokePointer: number | null = null // The pointer whose button is held down over the sketch, acting on every tile it crosses, or null
let strokeAction: StrokeAction = 'place' // What that drag does: the left button places the selected item, the right one takes the topmost item off
let strokeLastSeen: PagePoint | null = null // Where that pointer was last seen on the page, read against the sketch as it is at the next move, so a resize meanwhile can't shift it
let strokeLastTile: TilePlace | null = null // The tile that drag last acted on, which a move starting there leaves alone, so turning the item mid-drag doesn't change it
const strokeTakenFrom = new Set<string>() // The tiles that drag has taken an item off, as "column,row", so each loses one item per drag

const selectedLabel = computed(() => SKETCH_ITEMS.find((info) => info.item === selected.value)?.label ?? '')

/**
 * The way an item faces in the palette, which it is placed facing.
 * @param item - The item
 * @returns Its way, up until it is turned
 */
function wayOf(item: SketchItem): Direction {
  return session.ways[item] ?? Direction.UP
}

/**
 * Measures the space inside the stage's padding.
 * @param element - The stage
 * @returns Its size, in page pixels
 */
function availableSize(element: HTMLElement): StageSize {
  const style = getComputedStyle(element)
  return {
    width: element.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight),
    height: element.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom),
  }
}

/**
 * Stores the session as it now is.
 */
function save(): void {
  session.selected = selected.value
  saveEditorSession(session)
}

/**
 * Draws the sketch at the screen's pixel density, so it stays sharp, and
 * sizes the canvas and its grid on the page to match.
 */
function drawSketch(): void {
  const canvasElement = canvas.value
  const boardElement = board.value
  if (painter === null || canvasElement === null || boardElement === null) {
    return
  }
  const pixelRatio = window.devicePixelRatio
  painter.draw(session.sketch)
  canvasElement.style.width = `${canvasElement.width / pixelRatio}px`
  canvasElement.style.height = `${canvasElement.height / pixelRatio}px`
  boardElement.style.setProperty('--tile-size', `${canvasElement.width / pixelRatio / session.sketch.width}px`)
}

/**
 * Draws a palette item alone on its tile, facing its way, the size of its canvas on the page.
 * @param item - The item
 */
function drawPreview(item: SketchItem): void {
  const previewCanvas = previewCanvases.get(item)
  if (previewCanvas === undefined) {
    return
  }
  const size = Math.round(previewCanvas.clientWidth * window.devicePixelRatio)
  const sketch = new Sketch(1, 1)
  sketch.place(0, 0, {
    item: item,
    way: wayOf(item),
  })
  new SketchPainter(previewCanvas, size, size, 1).draw(sketch)
}

/**
 * Draws every palette item.
 */
function drawPreviews(): void {
  for (const info of SKETCH_ITEMS) {
    drawPreview(info.item)
  }
}

/**
 * Keeps a palette item's canvas, drawn once the screen is mounted, since it
 * has no size on the page until then.
 * @param item - The item
 * @param element - Its canvas, or null as it goes
 */
function setPreviewCanvas(item: SketchItem, element: unknown): void {
  if (element instanceof HTMLCanvasElement) {
    previewCanvases.set(item, element)
  } else {
    previewCanvases.delete(item)
  }
}

/**
 * Refits the sketch to the stage at the screen's current pixel density and redraws it.
 */
function fitToStage(): void {
  const stageElement = stage.value
  if (painter === null || stageElement === null) {
    return
  }
  const pixelRatio = window.devicePixelRatio
  const size = availableSize(stageElement)
  painter.resize(size.width * pixelRatio, size.height * pixelRatio)
  handlePointerLeave()
  drawSketch()
}

/**
 * Waits for the screen's pixel density to change. Zooming also resizes the
 * stage, but moving the window to a screen with another density may not.
 */
function watchPixelRatio(): void {
  densityQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`)
  densityQuery.addEventListener('change', handlePixelRatioChange, {
    once: true,
  })
}

/**
 * Redraws the sketch and the palette at the new pixel density, then waits for the next change.
 */
function handlePixelRatioChange(): void {
  fitToStage()
  drawPreviews()
  watchPixelRatio()
}

/**
 * Finds where a place on the page lies over the sketch.
 * @param position - The place, such as a pointer event's
 * @returns Its place in tiles from the sketch's top left corner, inside it or not, or null while the canvas isn't mounted or has no size
 */
function pointUnder(position: PagePoint): SketchPoint | null {
  const canvasElement = canvas.value
  if (canvasElement === null) {
    return null
  }
  const rect = canvasElement.getBoundingClientRect()
  if (rect.width === 0 || rect.height === 0) {
    return null
  }
  return {
    x: (position.clientX - rect.left) / (rect.width / session.sketch.width),
    y: (position.clientY - rect.top) / (rect.height / session.sketch.height),
  }
}

/**
 * Finds the tile under the pointer.
 * @param event - Pointer event over the canvas
 * @returns The tile's column and row, from the top left, or null off the sketch
 */
function tileUnder(event: PointerEvent): TilePlace | null {
  const point = pointUnder(event)
  if (point === null) {
    return null
  }
  const column = Math.floor(point.x)
  const row = Math.floor(point.y)
  if (column < 0 || column >= session.sketch.width || row < 0 || row >= session.sketch.height) {
    return null
  }
  return {
    column: column,
    row: row,
  }
}

/**
 * Lists the tiles a straight line crosses, in the order it crosses them,
 * inside the sketch or not, so a quick drag between two pointer moves skips
 * none. At a corner it crosses exactly, it moves across first.
 * @param from - Where the line starts, its tile listed first
 * @param to - Where it ends, its tile listed last
 * @returns Each tile from the start's to the end's, every one sharing an edge with the one before
 */
function tilesCrossed(from: SketchPoint, to: SketchPoint): TilePlace[] {
  const endColumn = Math.floor(to.x)
  const endRow = Math.floor(to.y)
  const dx = to.x - from.x
  const dy = to.y - from.y
  let column = Math.floor(from.x)
  let row = Math.floor(from.y)
  // How far along the line, from 0 at its start to 1 at its end, the next column and row edges lie, and how far apart each kind lies
  const columnSpacing = Math.abs(1 / dx)
  const rowSpacing = Math.abs(1 / dy)
  let nextColumnEdge = (dx > 0 ? column + 1 - from.x : from.x - column) * columnSpacing
  let nextRowEdge = (dy > 0 ? row + 1 - from.y : from.y - row) * rowSpacing
  const tiles: TilePlace[] = [
    {
      column: column,
      row: row,
    },
  ]
  // Each step crosses one edge, and none goes past the end tile's column or row, so rounding can't lead the line astray
  while (column !== endColumn || row !== endRow) {
    if (row === endRow || (column !== endColumn && nextColumnEdge <= nextRowEdge)) {
      column += Math.sign(dx)
      nextColumnEdge += columnSpacing
    } else {
      row += Math.sign(dy)
      nextRowEdge += rowSpacing
    }
    tiles.push({
      column: column,
      row: row,
    })
  }
  return tiles
}

/**
 * Places the selected item, facing its way, on each tile in turn, leaving
 * out those outside the sketch, then draws and stores the sketch if it changed.
 * @param tiles - The tiles, in the order to place on them
 */
function placeSelected(tiles: readonly TilePlace[]): void {
  let changed = false
  for (const tile of tiles) {
    changed = session.sketch.place(tile.column, tile.row, {
      item: selected.value,
      way: wayOf(selected.value),
    }) || changed
  }
  if (changed) {
    drawSketch()
    drawHoverPreview()
    save()
  }
}

/**
 * Takes the topmost item off each tile in turn that the drag hasn't taken
 * one off yet, leaving out those outside the sketch, then draws and stores
 * the sketch if it changed.
 * @param tiles - The tiles, in the order the drag crosses them
 */
function removeTops(tiles: readonly TilePlace[]): void {
  let changed = false
  for (const tile of tiles) {
    const key = `${tile.column},${tile.row}`
    if (!strokeTakenFrom.has(key)) {
      strokeTakenFrom.add(key)
      changed = session.sketch.removeTop(tile.column, tile.row) || changed
    }
  }
  if (changed) {
    drawSketch()
    drawHoverPreview()
    save()
  }
}

/**
 * Does what the drag does to each tile in turn.
 * @param tiles - The tiles, in the order the drag crosses them
 */
function applyStroke(tiles: readonly TilePlace[]): void {
  if (strokeAction === 'place') {
    placeSelected(tiles)
  } else {
    removeTops(tiles)
  }
}

/**
 * Draws the tile under the pointer as it would look with the selected item
 * placed on it, from what it holds now, at the sketch's tile size; the page
 * shows it faded over the tile. Leaves out the subject or exit that placing
 * one would take from another tile.
 */
function drawHoverPreview(): void {
  const canvasElement = canvas.value
  const tile = hoveredTile === null ? null : session.sketch.tileAt(hoveredTile.column, hoveredTile.row)
  if (hoverPainter === null || canvasElement === null || tile === null) {
    return
  }
  const preview = new Sketch(1, 1)
  for (const placed of [
    tile.ground,
    ...tile.pieces,
    tile.top,
  ]) {
    if (placed !== null) {
      preview.place(0, 0, placed)
    }
  }
  preview.place(0, 0, {
    item: selected.value,
    way: wayOf(selected.value),
  })
  const size = canvasElement.width / session.sketch.width
  hoverPainter.resize(size, size)
  hoverPainter.draw(preview)
}

/**
 * Outlines the tile under the pointer, with the preview of the selected
 * item placed there, or hides them off the sketch. They are placed straight
 * on their element, as they follow every move, and the preview is drawn
 * again only when the pointer reaches another tile.
 * @param tile - The tile under the pointer, or null off the sketch
 */
function outlineTile(tile: TilePlace | null): void {
  const outline = hover.value
  const canvasElement = canvas.value
  if (outline === null || canvasElement === null) {
    return
  }
  if (tile === null) {
    handlePointerLeave()
    return
  }
  if (hoveredTile !== null && hoveredTile.column === tile.column && hoveredTile.row === tile.row) {
    return
  }
  hoveredTile = tile
  drawHoverPreview()
  const tileSize = canvasElement.getBoundingClientRect().width / session.sketch.width
  outline.hidden = false
  outline.style.width = `${tileSize}px`
  outline.style.height = `${tileSize}px`
  outline.style.transform = `translate(${tile.column * tileSize}px, ${tile.row * tileSize}px)`
}

/**
 * Follows the pointer with the outline and the preview, and while a drag
 * holds its button down, does what it does on every tile of the sketch the
 * pointer crossed since it was last seen. The canvas keeps the pointer
 * meanwhile, so a drag can leave the sketch and come back in elsewhere.
 * @param event - Pointer event over the canvas
 */
function handlePointerMove(event: PointerEvent): void {
  outlineTile(tileUnder(event))
  if (event.pointerId !== strokePointer || strokeLastSeen === null) {
    return
  }
  const from = pointUnder(strokeLastSeen)
  const to = pointUnder(event)
  strokeLastSeen = {
    clientX: event.clientX,
    clientY: event.clientY,
  }
  // The drag lasts until every button is let go, so with its own button let go and the other still held it does nothing. The
  // tile it starts from is acted on too, unless the drag last acted on it, as the sketch may have been resized under the pointer
  if (from !== null && to !== null && (event.buttons & STROKE_BUTTONS[strokeAction]) !== 0) {
    const tiles = tilesCrossed(from, to)
    const first = tiles[0]
    const actedOn = first !== undefined && strokeLastTile !== null && first.column === strokeLastTile.column && first.row === strokeLastTile.row
    applyStroke(actedOn ? tiles.slice(1) : tiles)
    strokeLastTile = tiles.at(-1) ?? strokeLastTile
  }
}

/**
 * Hides the outline and the preview as the pointer leaves the sketch, or the sketch changes size.
 */
function handlePointerLeave(): void {
  hoveredTile = null
  if (hover.value !== null) {
    hover.value.hidden = true
  }
}

/**
 * A left press places the selected item on the tile, a right press takes the
 * tile's topmost item off, and either keeps the pointer, so dragging does
 * the same on every tile crossed until the button is let go, taking off one
 * item per tile per drag.
 * @param event - Pointer event over the canvas
 */
function handlePointerDown(event: PointerEvent): void {
  const tile = tileUnder(event)
  const canvasElement = canvas.value
  if (tile === null || canvasElement === null || (event.button !== 0 && event.button !== 2)) {
    return
  }
  canvasElement.setPointerCapture(event.pointerId)
  strokePointer = event.pointerId
  strokeAction = event.button === 0 ? 'place' : 'remove'
  strokeLastSeen = {
    clientX: event.clientX,
    clientY: event.clientY,
  }
  strokeLastTile = tile
  strokeTakenFrom.clear()
  applyStroke([tile])
}

/**
 * Ends the drag as the canvas lets go of its pointer, which it does when the
 * button is released or the browser cancels the press.
 * @param event - Pointer event over the canvas
 */
function handleLostPointerCapture(event: PointerEvent): void {
  if (event.pointerId === strokePointer) {
    strokePointer = null
    strokeLastSeen = null
    strokeLastTile = null
    strokeTakenFrom.clear()
  }
}

/**
 * Selects a palette item, which a left click then places.
 * @param item - The item
 */
function selectItem(item: SketchItem): void {
  selected.value = item
  drawHoverPreview()
  save()
}

/**
 * Turns the selected item a step through the ways it can face, in the palette and for every placement after.
 * @param steps - +1 to turn it clockwise, -1 the other way
 */
function turnSelected(steps: number): void {
  const turned = turnItem({
    item: selected.value,
    way: wayOf(selected.value),
  }, steps)
  if (turned.way === wayOf(selected.value)) {
    return
  }
  session.ways[selected.value] = turned.way
  drawPreview(selected.value)
  drawHoverPreview()
  save()
}

/**
 * The wheel over the stage turns the selected item, down clockwise, as it
 * starts moving after a rest, so once per notch or per trackpad scroll.
 * With Ctrl or Meta held it is left to the browser, which zooms (a trackpad
 * pinch comes as the wheel with Ctrl held).
 * @param event - Wheel event
 */
function handleWheel(event: WheelEvent): void {
  if (event.ctrlKey || event.metaKey) {
    return
  }
  event.preventDefault()
  const rested = event.timeStamp - lastWheelMove >= WHEEL_PAUSE_MILLISECONDS
  lastWheelMove = event.timeStamp
  if (rested && event.deltaY !== 0) {
    turnSelected(event.deltaY > 0 ? 1 : -1)
  }
}

/**
 * Takes a size typed in, kept within the sketch's limits, and resizes the
 * sketch to it, keeping its top left corner.
 */
function applySize(): void {
  const clamp = (value: number, fallback: number): number => Number.isInteger(value) ? Math.min(Math.max(value, SKETCH_MIN_SIZE), SKETCH_MAX_SIZE) : fallback
  const width = clamp(widthField.value, session.sketch.width)
  const height = clamp(heightField.value, session.sketch.height)
  widthField.value = width
  heightField.value = height
  if (width === session.sketch.width && height === session.sketch.height) {
    return
  }
  session.sketch.resize(width, height)
  handlePointerLeave()
  drawSketch()
  save()
}

/**
 * Asks whether to clear the sketch.
 */
function openClearDialog(): void {
  dialog.value = 'clear'
}

/**
 * Closes the confirmation showing, forgetting a file waiting to be
 * imported, and gives the keyboard back to the button that opened it, once
 * the rail is no longer out of reach behind it.
 */
function closeDialog(): void {
  const opener = dialog.value === 'import' ? importButton : clearButton
  dialog.value = 'none'
  pendingImport = null
  void nextTick(() => {
    opener.value?.focus()
  })
}

/**
 * Empties every tile of the sketch, keeping its size, then closes the confirmation.
 */
function confirmClear(): void {
  session.sketch.clear()
  drawSketch()
  save()
  closeDialog()
}

/**
 * Downloads the sketch as a file of its own, named after its size, such as
 * sketch_24x14.json, which Import reads back.
 */
function exportSketch(): void {
  const file = new Blob([sketchFileText(session.sketch)], {
    type: 'application/json',
  })
  const address = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = address
  link.download = `sketch_${session.sketch.width}x${session.sketch.height}.json`
  link.click()
  // Some browsers read the file after the click returns, so it is released a little later
  window.setTimeout(() => {
    URL.revokeObjectURL(address)
  }, EXPORT_ADDRESS_LIFETIME)
}

/**
 * Opens the browser's file picker for a sketch to import.
 */
function pickImportFile(): void {
  importInput.value?.click()
}

/**
 * Puts an imported sketch in place of the one on screen, its size and all.
 * @param sketch - The sketch read from the file
 */
function useImportedSketch(sketch: Sketch): void {
  session.sketch = sketch
  widthField.value = sketch.width
  heightField.value = sketch.height
  handlePointerLeave()
  drawSketch()
  save()
}

/**
 * Reads the file picked: a sketch replaces the one on screen at once when
 * that one is empty, or after its confirmation; anything else is refused,
 * saying so in the rail.
 */
async function handleImportFile(): Promise<void> {
  const input = importInput.value
  const file = input?.files?.[0]
  if (input === null || file === undefined) {
    return
  }
  // Picking the same file again must still be noticed
  input.value = ''
  const sketch = readSketchFile(await file.text())
  if (sketch === null) {
    importProblem.value = `${file.name} isn't an editor sketch. Pick a file saved with Export sketch.`
    return
  }
  importProblem.value = ''
  if (session.sketch.isEmpty) {
    useImportedSketch(sketch)
    return
  }
  pendingImport = sketch
  dialog.value = 'import'
}

/**
 * Replaces the sketch with the one read from the file, then closes the confirmation.
 */
function confirmImport(): void {
  if (pendingImport !== null) {
    useImportedSketch(pendingImport)
  }
  closeDialog()
}

/**
 * Goes back to the home screen the editor was opened from, or home in its
 * place, without adding a history entry.
 */
function leaveEditor(): void {
  if (previousEntryIs(router.resolve({
    name: 'home',
  }).fullPath, router.options.history.state)) {
    router.back()
  } else {
    void router.replace({
      name: 'home',
    })
  }
}

/**
 * Escape closes the confirmation, or goes home; R turns the selected item
 * clockwise, Shift+R the other way.
 * @param event - Keyboard event
 */
function handleKeydown(event: KeyboardEvent): void {
  if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) {
    return
  }
  if (event.key === 'Escape') {
    if (dialog.value === 'none') {
      leaveEditor()
    } else {
      closeDialog()
    }
    return
  }
  if (event.code === 'KeyR' && dialog.value === 'none' && !(event.target instanceof HTMLInputElement)) {
    event.preventDefault()
    turnSelected(event.shiftKey ? -1 : 1)
  }
}

onMounted(() => {
  const stageElement = stage.value
  const canvasElement = canvas.value
  playMusic('menu')
  window.addEventListener('keydown', handleKeydown)
  drawPreviews()
  if (stageElement === null || canvasElement === null) {
    return
  }
  const pixelRatio = window.devicePixelRatio
  const size = availableSize(stageElement)
  painter = new SketchPainter(canvasElement, size.width * pixelRatio, size.height * pixelRatio, MINIMUM_TILES)
  if (hoverPreview.value !== null) {
    hoverPainter = new SketchPainter(hoverPreview.value, 0, 0, 1)
  }
  drawSketch()
  resizeObserver = new ResizeObserver(fitToStage)
  resizeObserver.observe(stageElement)
  watchPixelRatio()
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
  resizeObserver?.disconnect()
  densityQuery?.removeEventListener('change', handlePixelRatioChange)
  rememberEditorLeft()
})
</script>

<template>
  <main class="editor-screen">
    <h1 class="visually-hidden">Editor</h1>

    <!-- While a confirmation is open, the rail and the stage behind it are out of reach of the keyboard -->
    <aside class="editor-rail" :inert="dialog !== 'none'">
      <section class="editor-group" aria-labelledby="editor-group-dimensions">
        <h2 id="editor-group-dimensions" class="editor-heading ruled-label">Dimensions</h2>
        <div class="editor-size">
          <label class="size-field">
            <span class="size-label">Width</span>
            <input
              v-model.number="widthField"
              class="size-input"
              type="number"
              :min="SKETCH_MIN_SIZE"
              :max="SKETCH_MAX_SIZE"
              step="1"
              @change="applySize"
            />
          </label>
          <span class="size-times" aria-hidden="true">×</span>
          <label class="size-field">
            <span class="size-label">Height</span>
            <input
              v-model.number="heightField"
              class="size-input"
              type="number"
              :min="SKETCH_MIN_SIZE"
              :max="SKETCH_MAX_SIZE"
              step="1"
              @change="applySize"
            />
          </label>
        </div>
      </section>

      <section
        v-for="group in GROUPS"
        :key="group.layer"
        class="editor-group"
        :aria-labelledby="`editor-group-${group.layer}`"
      >
        <h2 :id="`editor-group-${group.layer}`" class="editor-heading ruled-label">{{ group.label }}</h2>
        <div class="item-grid">
          <button
            v-for="info in group.items"
            :key="info.item"
            class="item-tile"
            :class="{
              'item-tile-selected': info.item === selected,
            }"
            type="button"
            :aria-pressed="info.item === selected"
            @click="selectItem(info.item)"
          >
            <canvas
              :ref="(element) => setPreviewCanvas(info.item, element)"
              class="item-preview"
              aria-hidden="true"
            ></canvas>
            <span class="item-label">{{ info.label }}</span>
          </button>
        </div>
      </section>

      <p v-if="importProblem !== ''" class="editor-problem" role="status">{{ importProblem }}</p>

      <div class="editor-actions">
        <button
          ref="importButton"
          class="button button-quiet"
          type="button"
          @click="pickImportFile"
        >
          Import sketch
        </button>
        <button class="button button-quiet" type="button" @click="exportSketch">Export sketch</button>
        <button class="button button-quiet" type="button" @click="leaveEditor">Back to menu</button>
        <button
          ref="clearButton"
          class="button button-caution"
          type="button"
          @click="openClearDialog"
        >
          Clear sketch
        </button>
        <input
          ref="importInput"
          class="visually-hidden"
          type="file"
          accept=".json,application/json"
          tabindex="-1"
          aria-hidden="true"
          @change="handleImportFile"
        />
      </div>
    </aside>

    <div
      ref="stage"
      class="editor-stage"
      :inert="dialog !== 'none'"
      @contextmenu.prevent
      @wheel="handleWheel"
    >
      <div ref="board" class="editor-board">
        <canvas
          ref="canvas"
          class="editor-canvas"
          @pointerdown="handlePointerDown"
          @pointermove="handlePointerMove"
          @pointerleave="handlePointerLeave"
          @lostpointercapture="handleLostPointerCapture"
        ></canvas>
        <div ref="hover" class="editor-hover" hidden>
          <canvas ref="hoverPreview" class="editor-hover-preview"></canvas>
        </div>
      </div>

      <dl class="editor-keys" aria-label="Controls">
        <div class="editor-key">
          <dt><kbd class="keycap">Left click</kbd></dt>
          <dd>Place {{ selectedLabel.toLowerCase() }}</dd>
        </div>
        <div class="editor-key">
          <dt><kbd class="keycap">Right click</kbd></dt>
          <dd>Remove the top item</dd>
        </div>
        <div class="editor-key">
          <dt><kbd class="keycap">R</kbd><kbd class="keycap">Wheel</kbd></dt>
          <dd>Turn it, Shift+R back</dd>
        </div>
        <div class="editor-key">
          <dt><kbd class="keycap">Esc</kbd></dt>
          <dd>Back to menu</dd>
        </div>
      </dl>
    </div>

    <ConfirmDialog
      v-if="dialog === 'clear'"
      title="Clear sketch?"
      message="Every tile will be emptied."
      confirm-label="Clear"
      @confirm="confirmClear"
      @cancel="closeDialog"
    />
    <ConfirmDialog
      v-else-if="dialog === 'import'"
      title="Replace sketch?"
      message="The sketch on screen will be replaced by the file's."
      confirm-label="Replace"
      @confirm="confirmImport"
      @cancel="closeDialog"
    />
  </main>
</template>

<style scoped>
.editor-screen {
  display: grid;
  grid-template-columns: 23rem 1fr;
  height: 100%;
}

/* ============================================
   Rail
   ============================================ */

/* Side rail, as the chamber screen's: a light panel casting a soft shadow on the stage, scrolling
   with the wheel when the window is too short, never showing a scrollbar */
.editor-rail {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  padding: 1.375rem;
  border-right: 1px solid var(--color-rule);
  background: var(--color-panel);
  box-shadow: 0.25rem 0 1.5rem rgba(var(--color-ink-rgb), 0.12);
  overflow-y: auto;
  scrollbar-width: none;
}

/* The sketch's width and height, two sign numbers to type into */
.editor-size {
  display: flex;
  align-items: flex-end;
  gap: 0.75rem;
}

.size-field {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.size-label {
  color: var(--color-ink-muted);
  font-size: 0.8125rem;
  font-style: italic;
  font-weight: 600;
  letter-spacing: 0.2em;
  line-height: 1;
  text-transform: uppercase;
}

/* A sign number with a thin frame, so it reads as one to change */
.size-input {
  width: 5.5rem;
  padding: 0.25rem 0.5rem;
  border: 1px solid var(--color-rule);
  border-radius: 0.25rem;
  background: var(--color-white);
  color: var(--color-ink);
  font-family: var(--font-display);
  font-size: 2rem;
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  line-height: 1;
}

.size-input:hover {
  border-color: var(--color-ink);
}

.size-times {
  padding-bottom: 0.5rem;
  color: var(--color-ink-muted);
  font-family: var(--font-display);
  font-size: 1.5rem;
  line-height: 1;
}

.editor-group {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

/* Section sign, as the controls legend's: spaced capitals, then a rule */
.editor-heading {
  font-size: 0.9375rem;
  letter-spacing: 0.22em;
}

/* ============================================
   Palette
   ============================================ */

/* Five to a row, so the whole rail fits a laptop's window */
.item-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 0.25rem;
}

/* One item: its sprite on its tile in a framed square, its name under it */
.item-tile {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.375rem;
  margin: 0;
  padding: 0.375rem 0.125rem 0.5rem;
  border: 0.125rem solid transparent;
  border-radius: 0.25rem;
  background: transparent;
  cursor: pointer;
  transition: border-color 90ms ease, background-color 90ms ease;
}

.item-tile:hover {
  border-color: var(--color-rule);
}

/* The item a left click places, in the blue that marks interaction */
.item-tile-selected,
.item-tile-selected:hover {
  border-color: var(--color-blue);
  background: rgba(var(--color-blue-rgb), 0.1);
}

.item-tile:focus-visible {
  outline-offset: 0.0625rem;
}

.item-preview {
  display: block;
  width: 3rem;
  height: 3rem;
  outline: 0.09375rem solid var(--color-ink);
}

.item-label {
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.15;
  text-align: center;
}

.item-tile-selected .item-label {
  color: var(--color-blue-deep);
}

/* ============================================
   Actions
   ============================================ */

/* Why a file couldn't be imported, in plain ink over the actions */
.editor-problem {
  margin-top: auto;
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1.35;
}

/* Two by two: the file's actions, then leaving and clearing */
.editor-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
  margin-top: auto;
}

.editor-problem + .editor-actions {
  margin-top: 0;
}

/* ============================================
   Stage
   ============================================ */

/* The chamber screen's graphite stage, lit a little behind the sketch, with room left at its foot
   for the controls */
.editor-stage {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  min-height: 0;
  padding: 2rem 2rem 5.5rem;
  overflow: hidden;
  background:
    radial-gradient(ellipse closest-side at center, rgba(var(--color-white-rgb), 0.08), rgba(var(--color-white-rgb), 0) 50%),
    radial-gradient(ellipse closest-side at center, var(--color-ink) 50%, var(--color-stage-edge));
}

/* The sketch with its grid laid over it: a faint line along each tile's top and left edge, and
   the board's own right and bottom edge, each tile the canvas's tile size on the page */
.editor-board {
  position: relative;
  cursor: crosshair;
}

.editor-board::after {
  content: '';
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(to right, rgba(var(--color-white-rgb), 0.12) 1px, rgba(var(--color-white-rgb), 0) 1px),
    linear-gradient(to bottom, rgba(var(--color-white-rgb), 0.12) 1px, rgba(var(--color-white-rgb), 0) 1px);
  background-size: var(--tile-size) var(--tile-size);
  box-shadow: inset -1px -1px 0 rgba(var(--color-white-rgb), 0.12);
  pointer-events: none;
}

.editor-canvas {
  display: block;
}

/* The controls along the stage's foot: each key with what it does, in faint white on the graphite */
.editor-keys {
  position: absolute;
  right: 2rem;
  bottom: 1.5rem;
  left: 2rem;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.75rem 2rem;
}

.editor-key {
  display: flex;
  align-items: center;
  gap: 0.625rem;
}

.editor-key dt {
  display: flex;
  gap: 0.375rem;
}

.editor-key .keycap {
  height: 2rem;
  padding: 0 0.625rem;
  font-size: 0.875rem;
}

.editor-key dd {
  color: rgba(var(--color-white-rgb), 0.75);
  font-size: 0.9375rem;
  font-weight: 500;
}

/* The tile under the pointer, outlined as the game outlines the tile interact would act on */
.editor-hover {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 1;
  pointer-events: none;
}

.editor-hover::after {
  content: '';
  position: absolute;
  inset: 0;
  border: 0.125rem solid rgba(var(--color-white-rgb), 0.5);
}

/* The tile as the selected item would leave it, faded over the tile as it is */
.editor-hover-preview {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  opacity: 0.6;
}

.editor-hover[hidden] {
  display: none;
}
</style>
