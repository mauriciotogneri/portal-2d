<script setup lang="ts">
/**
 * Editor screen, in development builds only: a sketchpad for chambers. The
 * rail holds the sketch's size, the palette of items, drawn with the game's
 * sprites and grouped by the layer of a tile they lie on, and the controls;
 * the stage shows the sketch, drawn as the chamber screen would size it.
 * A left click on a tile places the selected item, a right click takes the
 * tile's topmost item off; R (Shift+R the other way) or the mouse wheel over
 * the stage turns the selected item. Nothing here is a chamber: the sketch is
 * never checked, played or exported, only kept in the browser (Saved data),
 * so it survives leaving and reloading. Clear sketch asks first; Escape or
 * Back to menu goes home.
 */
import {computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef} from 'vue'
import {useRouter} from 'vue-router'
import ConfirmDialog from '@/components/confirm_dialog.vue'
import {rememberEditorLeft} from '@/dev/editor/editor_visit'
import {Sketch, SKETCH_MAX_SIZE, SKETCH_MIN_SIZE} from '@/dev/editor/sketch'
import {SKETCH_ITEMS, type SketchItem, type SketchItemInfo, type SketchLayer, turnItem} from '@/dev/editor/sketch_items'
import {SketchPainter} from '@/dev/editor/sketch_painter'
import {Direction} from '@/game/direction'
import {loadEditorSession, saveEditorSession} from '@/services/editor_sketch_storage'
import {previousEntryIs} from '@/services/page_history'
import {playMusic} from '@/services/settings'

/** The palette's items of one layer, under its heading. */
type ItemGroup = {
  layer: SketchLayer // The layer
  label: string // Its heading
  items: readonly SketchItemInfo[] // Its items, in the palette's order
}

/** The space a stage leaves for the sketch, in page pixels. */
type StageSize = {
  width: number // Width, inside its padding
  height: number // Height, inside its padding
}

const MINIMUM_TILES = 16 // The tiles are sized as if the sketch were at least this many tiles each way, as the chamber screen sizes a chamber's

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
const clearDialogOpen = ref(false)

const stage = useTemplateRef<HTMLElement>('stage')
const board = useTemplateRef<HTMLElement>('board')
const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
const hover = useTemplateRef<HTMLElement>('hover')
const clearButton = useTemplateRef<HTMLButtonElement>('clearButton')

const previewCanvases = new Map<SketchItem, HTMLCanvasElement>() // Each palette item's canvas, by item

let painter: SketchPainter | null = null // Draws the sketch on the stage's canvas, once mounted
let resizeObserver: ResizeObserver | null = null // Refits the sketch when the stage changes size
let densityQuery: MediaQueryList | null = null // Matches the screen's current pixel density, to notice a change
let lastWheelMove = -Infinity // When the wheel last moved over the stage, in milliseconds on the page clock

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
 * Finds the tile under the pointer.
 * @param event - Pointer event over the canvas
 * @returns The tile's column and row, from the top left, or null off the sketch
 */
function tileUnder(event: PointerEvent): {column: number,
  row: number} | null {
  const canvasElement = canvas.value
  if (canvasElement === null) {
    return null
  }
  const rect = canvasElement.getBoundingClientRect()
  const column = Math.floor((event.clientX - rect.left) / (rect.width / session.sketch.width))
  const row = Math.floor((event.clientY - rect.top) / (rect.height / session.sketch.height))
  if (column < 0 || column >= session.sketch.width || row < 0 || row >= session.sketch.height) {
    return null
  }
  return {
    column: column,
    row: row,
  }
}

/**
 * Outlines the tile under the pointer, or hides the outline off the sketch.
 * The outline is placed straight on its element, as it follows every move.
 * @param event - Pointer event over the canvas
 */
function handlePointerMove(event: PointerEvent): void {
  const outline = hover.value
  const canvasElement = canvas.value
  if (outline === null || canvasElement === null) {
    return
  }
  const tile = tileUnder(event)
  if (tile === null) {
    outline.hidden = true
    return
  }
  const tileSize = canvasElement.getBoundingClientRect().width / session.sketch.width
  outline.hidden = false
  outline.style.width = `${tileSize}px`
  outline.style.height = `${tileSize}px`
  outline.style.transform = `translate(${tile.column * tileSize}px, ${tile.row * tileSize}px)`
}

/**
 * Hides the outline as the pointer leaves the sketch.
 */
function handlePointerLeave(): void {
  if (hover.value !== null) {
    hover.value.hidden = true
  }
}

/**
 * A left click places the selected item on the tile, a right click takes the
 * tile's topmost item off; each press acts once, so items go down one by one.
 * @param event - Pointer event over the canvas
 */
function handlePointerDown(event: PointerEvent): void {
  const tile = tileUnder(event)
  if (tile === null) {
    return
  }
  let changed = false
  if (event.button === 0) {
    changed = session.sketch.place(tile.column, tile.row, {
      item: selected.value,
      way: wayOf(selected.value),
    })
  } else if (event.button === 2) {
    changed = session.sketch.removeTop(tile.column, tile.row)
  }
  if (changed) {
    drawSketch()
    save()
  }
}

/**
 * Selects a palette item, which a left click then places.
 * @param item - The item
 */
function selectItem(item: SketchItem): void {
  selected.value = item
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
  clearDialogOpen.value = true
}

/**
 * Closes the confirmation and gives the keyboard back to Clear sketch, once
 * the rail is no longer out of reach behind it.
 */
function closeClearDialog(): void {
  clearDialogOpen.value = false
  void nextTick(() => {
    clearButton.value?.focus()
  })
}

/**
 * Empties every tile of the sketch, keeping its size, then closes the confirmation.
 */
function confirmClear(): void {
  session.sketch.clear()
  drawSketch()
  save()
  closeClearDialog()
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
    if (clearDialogOpen.value) {
      closeClearDialog()
    } else {
      leaveEditor()
    }
    return
  }
  if (event.code === 'KeyR' && !clearDialogOpen.value && !(event.target instanceof HTMLInputElement)) {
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
    <!-- While the confirmation is open, the rail and the stage behind it are out of reach of the keyboard -->
    <aside class="editor-rail" :inert="clearDialogOpen">
      <div class="editor-sign">
        <h1 class="editor-title">Editor</h1>
        <div class="editor-sign-rule"></div>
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
      </div>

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

      <div class="editor-actions">
        <button class="button button-quiet" type="button" @click="leaveEditor">Back to menu</button>
        <button
          ref="clearButton"
          class="button button-caution"
          type="button"
          @click="openClearDialog"
        >
          Clear sketch
        </button>
      </div>
    </aside>

    <div
      ref="stage"
      class="editor-stage"
      :inert="clearDialogOpen"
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
        ></canvas>
        <div ref="hover" class="editor-hover" hidden></div>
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
      v-if="clearDialogOpen"
      title="Clear sketch?"
      message="Every tile will be emptied."
      confirm-label="Clear"
      @confirm="confirmClear"
      @cancel="closeClearDialog"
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

/* The plate, framed as the chamber sign is: the screen's name in the sign face's light weight,
   a heavy rule, then the sketch's size as two sign numbers to type into */
.editor-sign {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
  margin-bottom: 0.25rem;
  padding: 1.125rem 1.25rem;
  border: 0.125rem solid var(--color-ink-muted);
  background: var(--color-white);
  box-shadow: 0 0.375rem 1rem rgba(var(--color-ink-rgb), 0.12);
}

.editor-title {
  margin-left: -0.05em;
  font-family: var(--font-display);
  font-size: 3.5rem;
  font-weight: 300;
  letter-spacing: 0.01em;
  line-height: 0.85;
  text-transform: uppercase;
}

.editor-sign-rule {
  height: 0.125rem;
  background: var(--color-ink);
}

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
  background: var(--color-panel);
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

.editor-actions {
  display: flex;
  gap: 0.75rem;
  margin-top: auto;
}

.editor-actions .button {
  flex: 1;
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
  border: 0.125rem solid rgba(var(--color-white-rgb), 0.5);
  pointer-events: none;
}

.editor-hover[hidden] {
  display: none;
}
</style>
