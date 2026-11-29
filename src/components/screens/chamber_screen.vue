<script setup lang="ts">
/**
 * Chamber screen: plays one chamber on the game canvas, with the timer and the
 * controls legend beside it and the pause, settings, confirmation and
 * completion dialogs and the tutorial hints on top. The game objects live outside Vue's reactivity; this screen only
 * creates, pauses, reloads and disposes them, and reads the game's clock. It
 * also plays the playground chambers, which save nothing and send no chamber events.
 */
import {computed, defineAsyncComponent, onBeforeUnmount, onMounted, ref, useTemplateRef} from 'vue'
import {onBeforeRouteLeave, onBeforeRouteUpdate, useRouter} from 'vue-router'
import type {RouteLocationNormalized} from 'vue-router'
import AudioSettingsDialog from '@/components/audio_settings_dialog.vue'
import ChamberLegend from '@/components/chamber_legend.vue'
import ChamberSign from '@/components/chamber_sign.vue'
import CompletionDialog from '@/components/completion_dialog.vue'
import ConfirmDialog from '@/components/confirm_dialog.vue'
import type {PictogramKind} from '@/components/element_pictogram.vue'
import HintSpotlight from '@/components/hint_spotlight.vue'
import type {PageRect} from '@/components/hint_spotlight.vue'
import PauseDialog from '@/components/pause_dialog.vue'
import type {PauseAction} from '@/components/pause_dialog.vue'
import type {PerformanceViewHandle} from '@/components/performance_view.vue'
import {FrameStats} from '@/game/frame_stats'
import type {GameEvent} from '@/game/game_event'
import {Level} from '@/game/level'
import type {StepReport} from '@/game/level'
import type {ReplayData} from '@/game/replay_data'
import {Sound} from '@/game/sound'
import {trackChamberAbandon, trackChamberComplete, trackChamberQuit, trackChamberRestart, trackChamberStart, trackHintShown} from '@/services/analytics'
import type {RunProgress} from '@/services/analytics'
import {findChamber} from '@/services/chamber_catalogue'
import type {ChamberEntry, ChamberList} from '@/services/chamber_catalogue'
import {ELEMENT_NAMES} from '@/services/element_names'
import {findHints} from '@/services/hint_catalogue'
import type {Hint} from '@/services/hint_catalogue'
import {keyBindings} from '@/services/key_bindings'
import {formatTime} from '@/services/format_time'
import {rememberChamber} from '@/services/last_chamber'
import {historyPosition, previousEntryIs} from '@/services/page_history'
import {findPlaygroundChamber} from '@/services/playground'
import {bestTime, hasSeenHint, isCompleted, markChamberCompleted, markHintSeen, recordTime, startAttempt} from '@/services/progress'
import {startChamberMusic} from '@/services/settings'

/** Which dialog is open over the chamber; a hint counts as one. */
type ChamberDialog = 'none' | 'pause' | 'settings' | 'confirm-reset' | 'confirm-exit' | 'completed' | 'hint'

// The dialog each of the pause menu's actions opens, but Continue, which closes it
const PAUSE_ACTION_DIALOGS: Readonly<Record<Exclude<PauseAction, 'continue'>, ChamberDialog>> = {
  settings: 'settings',
  reset: 'confirm-reset',
  exit: 'confirm-exit',
}

/** A tutorial hint as shown: the element it explains, the tile it lights and what it says. */
type HintCard = {
  kind: PictogramKind // The element the hint is about
  x: number // The lit tile's column, counted from the chamber's left edge
  y: number // The lit tile's row, counted from the chamber's bottom row
  text: string // What the hint says
}

/** Where the shown hint's tile and the stage are on the page. */
type HintPlace = {
  tile: PageRect // The lit tile
  stage: PageRect // The stage, which the hint's card stays inside
}

/** How a finished run went, for the completion dialog. */
type CompletedRun = {
  time: number // The run's time, in hundredths of a second
  bestTime: number // The chamber's best time after the run, in hundredths of a second
  newBest: boolean // Whether the run set the best time
}

/** Space available to the chamber, in page pixels. */
type StageSize = {
  width: number
  height: number
}

export interface ChamberScreenProps {
  list: ChamberList // The list the chamber is in: the campaign, or the playground chambers, which keep no progress and send no chamber events
  chamberNumber: number // Which chamber in that list, counted from 1
}

const props = defineProps<ChamberScreenProps>()

const SOLUTION_ADDRESS_LIFETIME = 10_000 // Milliseconds a downloaded solution's temporary address stays valid

const router = useRouter()
const stage = useTemplateRef<HTMLElement>('stage')
const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
const playground = computed(() => props.list === 'playground') // Whether this is a playground chamber
const chamber = computed(() => props.list === 'campaign' ? findChamber(props.chamberNumber) : undefined) // The campaign chamber, whose progress is kept; undefined for a playground chamber
const listed = computed(() => props.list === 'playground' ? findPlaygroundChamber(props.chamberNumber) : chamber.value) // The chamber in its list
const hints = computed(() => chamber.value === undefined ? [] : findHints(chamber.value)) // The chamber's tutorial hints, in order; none for a playground chamber
const layout = computed(() => listed.value?.data) // What the game plays
const nextChamber = computed(() => props.list === 'playground' ? findPlaygroundChamber(props.chamberNumber + 1) : findChamber(props.chamberNumber + 1)) // The chamber after this one in its list; undefined after the last
const chamberName = computed(() => listed.value?.name ?? '') // What the player sees it called, such as "Chamber 2" or "Playground 3"
const dialog = ref<ChamberDialog>('none')
const pauseFocus = ref<PauseAction>('continue') // The pause menu's action that takes focus when it opens: the one the settings or a confirmation was opened from, on coming back, or Continue
const timeReadout = useTemplateRef<HTMLElement>('timeReadout')
const timerStarted = ref(false) // Whether the clock has started; changes only on the first move key, portal press or interact, and on reset
const completedRun = ref<CompletedRun | null>(null) // The run the completion dialog reports
const solutionFailed = ref(false) // Whether the last solution download was refused, because the run doesn't replay the same way
const shownHint = ref<HintCard | null>(null) // The hint over the chamber while the dialog is 'hint'
const hintPlace = ref<HintPlace | null>(null) // Where that hint is on the page, measured again whenever the chamber is refitted
const hintsOpened = ref(0) // Hints shown so far, the spotlight's key, so a hint shown as the one before it closes gets a spotlight of its own
const frameStats = import.meta.env.DEV ? new FrameStats() : null // Development only: measures the level's frame loop for the performance view at the foot of the rail
// Development only: loaded on demand, so production builds leave it out
const PerformanceView = import.meta.env.DEV ? defineAsyncComponent(() => import('@/components/performance_view.vue')) : null
const performanceView = useTemplateRef<PerformanceViewHandle>('performanceView')

let level: Level | null = null // Running game; created on mount, disposed on unmount
let resizeObserver: ResizeObserver | null = null // Refits the chamber when the window changes size
let densityQuery: MediaQueryList | null = null // Matches the screen's current pixel density, to notice it changing
let leaveConfirmed = false // Set once the player has confirmed leaving, so the route guard lets them go
let pendingRoute: string | null = null // Where browser Back was heading when the exit confirmation opened
let pendingPosition: number | null = null // Where in the browser history that move was heading, as the router numbers its entries
let readoutFrameId: number | null = null // The pending animation frame request that refreshes the timer
let shownTime = '' // The text now in the timer, so the element is only written when it changes
let attempt = 0 // The current run's attempt number at this chamber, counted on this device across visits
let abandonReported = false // Whether the page going away has already been reported for this attempt
let pauses = 0 // Times the pause menu was opened during this attempt, for analytics
const attemptEvents = new Set<GameEvent>() // What the rules reported during this attempt, for the hints' cancelling events
let waitingHints: Hint[] = [] // Hints set off but not shown yet, in the order they show
let listedHint: Hint | null = null // The list's hint shown last, stored as seen when closed; null for one shown from the console
let stepCompleted = false // Whether a step has completed the chamber since the last load, after which no hint is set off

/**
 * Measures the space the chamber may fill inside the stage.
 * @param element - The stage element
 * @returns Available width and height in page pixels, excluding padding
 */
function availableSize(element: HTMLElement): StageSize {
  const style = getComputedStyle(element)
  return {
    width: element.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight),
    height: element.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom),
  }
}

/**
 * Sets the canvas's size on the page to its drawn size divided by the pixel
 * ratio, so each canvas pixel covers one device pixel.
 * @param canvasElement - The game canvas
 * @param pixelRatio - Canvas pixels per page pixel
 */
function setCanvasPageSize(canvasElement: HTMLCanvasElement, pixelRatio: number): void {
  canvasElement.style.width = `${canvasElement.width / pixelRatio}px`
  canvasElement.style.height = `${canvasElement.height / pixelRatio}px`
}

/**
 * Copies a place on the page into a plain object, which Vue can make
 * reactive (a DOMRect's getters fail when read through a reactive proxy).
 * @param rect - The place, as the browser measures it
 * @returns The same place
 */
function pageRect(rect: DOMRect): PageRect {
  return {
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
  }
}

/**
 * Measures where the shown hint's tile and the stage are on the page, from
 * the canvas, which is exactly the chamber. Called once the canvas has its size.
 */
function placeHint(): void {
  const hint = shownHint.value
  const stageElement = stage.value
  const canvasElement = canvas.value
  if (dialog.value !== 'hint' || hint === null || level === null || stageElement === null || canvasElement === null || level.chamberWidth === 0) {
    return
  }
  const canvasRect = canvasElement.getBoundingClientRect()
  const tileSize = canvasRect.width / level.chamberWidth
  hintPlace.value = {
    tile: {
      left: canvasRect.left + hint.x * tileSize,
      // Rows count up from the bottom, the page down from the top
      top: canvasRect.top + (level.chamberHeight - 1 - hint.y) * tileSize,
      width: tileSize,
      height: tileSize,
    },
    stage: pageRect(stageElement.getBoundingClientRect()),
  }
}

/**
 * Fits the chamber to the stage at the screen's current pixel density, so it
 * stays sharp, and redraws it; a hint showing follows its tile.
 */
function fitToStage(): void {
  const stageElement = stage.value
  const canvasElement = canvas.value
  if (level === null || stageElement === null || canvasElement === null) {
    return
  }
  const pixelRatio = window.devicePixelRatio
  const size = availableSize(stageElement)
  level.resize(size.width * pixelRatio, size.height * pixelRatio)
  setCanvasPageSize(canvasElement, pixelRatio)
  placeHint()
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
 * Refits the chamber to the new pixel density, then waits for the next change.
 */
function handlePixelRatioChange(): void {
  fitToStage()
  watchPixelRatio()
}

/**
 * Writes the game's clock into the timer, then asks for the next frame. The
 * text goes straight into the element because it changes every frame.
 */
function refreshTimer(): void {
  if (level !== null) {
    const text = formatTime(level.elapsedHundredths)
    if (text !== shownTime && timeReadout.value !== null) {
      timeReadout.value.textContent = text
      shownTime = text
    }
    timerStarted.value = level.started
    setOffTimerHints(level.elapsedHundredths)
    showWaitingHint()
  }
  readoutFrameId = requestAnimationFrame(refreshTimer)
}

/**
 * Freezes or resumes the game.
 * @param paused - True to freeze
 */
function setPaused(paused: boolean): void {
  if (level !== null) {
    level.paused = paused
  }
}

/**
 * Pauses the game and opens the pause dialog with a click.
 */
function openPause(): void {
  setPaused(true)
  pauseFocus.value = 'continue'
  dialog.value = 'pause'
  pauses += 1
  Sound.MENU_MOVE.play()
}

/**
 * Opens the settings or a confirmation from the pause menu, which comes back
 * with the action that opened it in focus.
 * @param action - The pause menu's action pressed
 */
function openFromPause(action: Exclude<PauseAction, 'continue'>): void {
  pauseFocus.value = action
  dialog.value = PAUSE_ACTION_DIALOGS[action]
}

/**
 * Closes every dialog and resumes the game.
 */
function resume(): void {
  dialog.value = 'none'
  setPaused(false)
}

/**
 * Pauses the game, the clock with it, and shows a hint over the chamber
 * until the player closes it.
 * @param card - What the hint shows
 * @param hint - The list's hint it shows, stored as seen once closed; null for one shown from the console
 */
function openHint(card: HintCard, hint: Hint | null): void {
  setPaused(true)
  listedHint = hint
  hintsOpened.value += 1
  shownHint.value = card
  dialog.value = 'hint'
  placeHint()
}

/**
 * Closes the hint once the player has pressed Continue, storing the list's
 * hint as seen so it never shows again, then shows the next waiting hint or
 * resumes the game.
 */
function closeHint(): void {
  if (listedHint !== null && chamber.value !== undefined) {
    markHintSeen(chamber.value, listedHint.id)
  }
  listedHint = null
  shownHint.value = null
  hintPlace.value = null
  resume()
  showWaitingHint()
}

/**
 * Whether a hint's cancelling event has been reported in this attempt.
 * @param hint - The hint
 * @returns True when it has, so the hint doesn't show
 */
function isCancelled(hint: Hint): boolean {
  return hint.cancelledBy !== undefined && attemptEvents.has(hint.cancelledBy)
}

/**
 * Whether a hint whose trigger is met may be set off: the player hasn't
 * seen it, it isn't already waiting, and its cancelling event hasn't been
 * reported in this attempt.
 * @param chamberEntry - The campaign chamber
 * @param hint - One of its hints
 * @returns True when it may
 */
function canSetOff(chamberEntry: ChamberEntry, hint: Hint): boolean {
  return !hasSeenHint(chamberEntry, hint.id) && !waitingHints.includes(hint) && !isCancelled(hint)
}

/**
 * Sets off, in list order, each timer hint whose seconds the chamber clock
 * has reached, while no dialog is open and no step has completed the chamber.
 * @param hundredths - The chamber clock, in hundredths of a second
 */
function setOffTimerHints(hundredths: number): void {
  const chamberEntry = chamber.value
  if (dialog.value !== 'none' || stepCompleted || chamberEntry === undefined) {
    return
  }
  for (const hint of hints.value) {
    if ('seconds' in hint.trigger && hundredths >= hint.trigger.seconds * 100 && canSetOff(chamberEntry, hint)) {
      waitingHints.push(hint)
    }
  }
}

/**
 * Shows the first waiting hint when no dialog is open, dropping first each
 * waiting hint whose cancelling event has been reported since it was set off.
 */
function showWaitingHint(): void {
  const chamberEntry = chamber.value
  if (dialog.value !== 'none' || chamberEntry === undefined) {
    return
  }
  waitingHints = waitingHints.filter((hint) => !isCancelled(hint))
  const hint = waitingHints.shift()
  if (hint === undefined) {
    return
  }
  trackHintShown(chamberEntry, attempt, hint.id)
  openHint({
    kind: hint.element,
    x: hint.tile.x,
    y: hint.tile.y,
    text: hint.text,
  }, hint)
}

/**
 * Called by the game after each step it takes: notes what happened in this
 * attempt, sets off, in list order, each tile hint whose trigger tile the
 * subject now stands on, and shows the first waiting one. The step that
 * completes the chamber sets off nothing, and no hint is set off after it.
 * @param report - Where the step left the subject and what happened
 */
function handleStep(report: StepReport): void {
  const chamberEntry = chamber.value
  if (chamberEntry === undefined) {
    return
  }
  if (report.completed) {
    stepCompleted = true
    return
  }
  for (const event of report.events) {
    attemptEvents.add(event)
  }
  for (const hint of hints.value) {
    if (!('seconds' in hint.trigger) && hint.trigger.x === report.x && hint.trigger.y === report.y && canSetOff(chamberEntry, hint)) {
      waitingHints.push(hint)
    }
  }
  showWaitingHint()
}

/**
 * Forgets what this attempt set off: the events reported, the hints
 * waiting and the completion. Hints already seen stay seen.
 */
function clearAttemptHints(): void {
  attemptEvents.clear()
  waitingHints = []
  stepCompleted = false
}

/**
 * Reads how far the current run has got, for analytics.
 * @returns The run's time, moves, portals, pauses and frame rate so far
 */
function runProgress(): RunProgress {
  return {
    hundredths: level?.elapsedHundredths ?? 0,
    moves: level?.moves ?? 0,
    portals: level?.portalsPlaced ?? 0,
    pauses: pauses,
    framesPerSecond: level?.framesPerSecond ?? null,
  }
}

/**
 * Counts a new attempt at the chamber, which the page going away may report
 * once, with no pauses yet.
 */
function beginAttempt(): void {
  if (chamber.value !== undefined) {
    attempt = startAttempt(chamber.value)
  }
  abandonReported = false
  pauses = 0
}

/**
 * Rebuilds the chamber from its starting layout and resumes play, leaving the music playing.
 */
function restartChamber(): void {
  if (level !== null && layout.value !== undefined) {
    clearAttemptHints()
    level.load(layout.value)
  }
  resume()
}

/**
 * Starts the chamber over once the player has confirmed Restart chamber.
 */
function confirmReset(): void {
  if (chamber.value !== undefined) {
    trackChamberRestart(chamber.value, attempt, runProgress())
  }
  // The restart ends this attempt; the run after it is the next one, with no chamber_start
  beginAttempt()
  restartChamber()
}

/**
 * Starts a new run of the chamber just completed, to the next track of the music.
 */
function playAgain(): void {
  beginAttempt()
  restartChamber()
  startChamberMusic()
  if (chamber.value !== undefined) {
    trackChamberStart(chamber.value, attempt)
  }
}

/**
 * Opens the chamber after the one just completed. It takes this chamber's
 * place in the browser history, so Back from there goes where Back from here would.
 */
function openNextChamber(): void {
  if (nextChamber.value === undefined) {
    return
  }
  void router.replace({
    name: props.list === 'playground' ? 'playground' : 'chamber',
    params: {
      number: String(nextChamber.value.number),
    },
  })
}

/**
 * Leaves the chamber for the home screen, or for wherever browser Back was
 * heading, without adding a history entry, so Back from there never comes back here.
 */
function leaveChamber(): void {
  leaveConfirmed = true
  const historyState = router.options.history.state
  if (pendingRoute === null) {
    // Exit chamber or Back to menu: back to the home screen the chamber was opened from, or home in its place
    if (previousEntryIs(router.resolve({
      name: 'home',
    }).fullPath, historyState)) {
      router.back()
    } else {
      void router.replace({
        name: 'home',
      })
    }
    return
  }
  // Browser Back, Forward or a jump through its history menu, which the guard undid: finished from here
  const currentPosition = historyPosition(historyState)
  if (pendingPosition !== null && currentPosition !== null && pendingPosition !== currentPosition) {
    router.go(pendingPosition - currentPosition)
    return
  }
  void router.push(pendingRoute)
}

/**
 * Leaves the chamber unfinished once the player has confirmed Exit chamber or browser Back.
 */
function confirmExit(): void {
  if (chamber.value !== undefined) {
    trackChamberQuit(chamber.value, attempt, runProgress())
  }
  leaveChamber()
}

/**
 * Backs out of the exit confirmation to the pause dialog.
 */
function cancelExit(): void {
  pendingRoute = null
  pendingPosition = null
  dialog.value = 'pause'
}

/**
 * Called by the game when the subject reaches the exit.
 */
function handleCompleted(): void {
  const time = level?.elapsedHundredths ?? 0
  let newBest = true
  let chamberBest = time
  if (chamber.value !== undefined) {
    // Read before marking it, so a first completion can be told from a repeat
    const firstCompletion = !isCompleted(chamber.value)
    markChamberCompleted(chamber.value)
    newBest = recordTime(chamber.value, time)
    chamberBest = bestTime(chamber.value) ?? time
    trackChamberComplete(chamber.value, attempt, runProgress(), firstCompletion, newBest)
  }
  completedRun.value = {
    time: time,
    bestTime: chamberBest,
    newBest: newBest,
  }
  solutionFailed.value = false
  setPaused(true)
  dialog.value = 'completed'
}

/**
 * Development only: saves the run just completed as the chamber's recorded
 * solution, chamber_N.solution.json, named after the chamber's file (whose
 * number is its permanent id). Refuses, and says so, when the run doesn't
 * replay the same way.
 */
function downloadSolution(): void {
  // Also lets the production build drop the rest of this function
  if (!import.meta.env.DEV || level === null || chamber.value === undefined) {
    return
  }
  let solution: ReplayData
  try {
    solution = level.createReplay()
  } catch (error) {
    console.error('Solution not saved:', error)
    solutionFailed.value = true
    return
  }
  solutionFailed.value = false
  const file = new Blob([`${JSON.stringify(solution, null, 4)}\n`], {
    type: 'application/json',
  })
  const address = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = address
  link.download = `chamber_${chamber.value.id}.solution.json`
  link.click()
  // Some browsers read the file after the click returns, so it is released a little later
  window.setTimeout(() => {
    URL.revokeObjectURL(address)
  }, SOLUTION_ADDRESS_LIFETIME)
}

/**
 * Reports the run abandoned when the page goes away (closed, reloaded or left
 * for another site) before the chamber is completed. Leaving within the game
 * never hides the page, so a confirmed exit sends only chamber_quit.
 */
function handlePageHide(): void {
  if (abandonReported || dialog.value === 'completed' || chamber.value === undefined) {
    return
  }
  // Once per attempt: a page restored from the back/forward cache can be hidden again
  abandonReported = true
  trackChamberAbandon(chamber.value, attempt, runProgress())
}

/**
 * Escape opens the pause dialog, closes it again, and steps back out of the
 * settings or a confirmation, each with a click. It does nothing on the
 * completion dialog, nor over a hint, which only Continue closes.
 * @param event - Keyboard event
 */
function handleKeydown(event: KeyboardEvent): void {
  if (event.key !== 'Escape' || event.repeat) {
    return
  }
  event.preventDefault()
  switch (dialog.value) {
    case 'none':
      openPause()
      break
    case 'pause':
      resume()
      Sound.MENU_MOVE.play()
      break
    case 'settings':
    case 'confirm-reset':
      dialog.value = 'pause'
      Sound.MENU_MOVE.play()
      break
    case 'confirm-exit':
      cancelExit()
      Sound.MENU_MOVE.play()
      break
    case 'completed':
    case 'hint':
      break
  }
}

/**
 * Lets navigation away from the chamber through only once the player has
 * confirmed it or finished the chamber; otherwise opens the exit confirmation.
 * @param to - Where the navigation was heading
 * @returns Whether the navigation may proceed
 */
function guardExit(to: RouteLocationNormalized): boolean {
  if (leaveConfirmed || dialog.value === 'completed') {
    return true
  }
  pendingRoute = to.fullPath
  // Read while the browser is still on the entry it was heading to, before the router undoes the move
  pendingPosition = historyPosition(router.options.history.state)
  setPaused(true)
  // Backing out of this confirmation opens the pause menu afresh, as no action of it opened this
  pauseFocus.value = 'continue'
  dialog.value = 'confirm-exit'
  return false
}

// Browser Back asks for the same confirmation as "Exit chamber"
onBeforeRouteLeave(guardExit)

// Jumping through browser history from one chamber straight to another is a
// route update, not a leave; app.vue keys the view so a confirmed jump remounts
onBeforeRouteUpdate(guardExit)

onMounted(() => {
  // The home screen picks this chamber out again on the way back
  rememberChamber(props.list, props.chamberNumber)
  const stageElement = stage.value
  const canvasElement = canvas.value
  const data = layout.value
  if (stageElement === null || canvasElement === null || data === undefined) {
    return
  }
  // Drawn in device pixels, so the chamber stays sharp on dense screens
  const pixelRatio = window.devicePixelRatio
  const size = availableSize(stageElement)
  // Stored before the first load, which runs a frame straight away and can already complete the chamber
  level = new Level(canvasElement, keyBindings.value, size.width * pixelRatio, size.height * pixelRatio)
  level.onCompleted = handleCompleted
  level.onStep = handleStep
  if (frameStats !== null) {
    frameStats.onSample = (sample) => {
      performanceView.value?.show(sample)
    }
    level.frameStats = frameStats
  }
  // Counted and sent before the load, whose first frame could already report the chamber completed
  beginAttempt()
  if (chamber.value !== undefined) {
    trackChamberStart(chamber.value, attempt)
  }
  clearAttemptHints()
  level.load(data)
  setCanvasPageSize(canvasElement, pixelRatio)
  refreshTimer()

  resizeObserver = new ResizeObserver(fitToStage)
  resizeObserver.observe(stageElement)
  watchPixelRatio()

  window.addEventListener('keydown', handleKeydown)
  window.addEventListener('pagehide', handlePageHide)
  // Every chamber opened moves the music on to its next track
  startChamberMusic()

  // Development only, defined here so production builds leave it out: shows a
  // hint from the browser console, such as showHint('box', 3, 2, 'Some text')
  if (import.meta.env.DEV) {
    window.showHint = (kind, x, y, text) => {
      const width = level?.chamberWidth ?? 0
      const height = level?.chamberHeight ?? 0
      if (dialog.value !== 'none' || !Object.hasOwn(ELEMENT_NAMES, kind) || !Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= width || y >= height || typeof text !== 'string') {
        console.warn(`showHint(kind, x, y, text) needs no dialog open, a kind among ${Object.keys(ELEMENT_NAMES).join(', ')}, a tile inside the ${width} × ${height} chamber, y counted from the bottom row, and a text`)
        return
      }
      openHint({
        kind: kind,
        x: x,
        y: y,
        text: text,
      }, null)
    }
  }
})

onBeforeUnmount(() => {
  if (import.meta.env.DEV) {
    delete window.showHint
  }
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('pagehide', handlePageHide)
  densityQuery?.removeEventListener('change', handlePixelRatioChange)
  densityQuery = null
  if (readoutFrameId !== null) {
    cancelAnimationFrame(readoutFrameId)
    readoutFrameId = null
  }
  resizeObserver?.disconnect()
  level?.dispose()
  level = null
})
</script>

<template>
  <main class="chamber-screen">
    <!-- While a dialog is open, the rail and the stage behind it are out of reach of the keyboard -->
    <aside class="chamber-rail" :inert="dialog !== 'none'">
      <ChamberSign :list="list" :chamber-number="chamberNumber" :layout="layout">
        <div
          class="sign-time"
          :class="{
            'sign-time-idle': !timerStarted,
          }"
          role="timer"
          aria-labelledby="sign-time-label"
        >
          <span class="sign-time-caption">
            <svg
              class="sign-time-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.75"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M9.5 2.5h5M12 2.5v3M18.5 6.5l1.25-1.25M12 10v4.25" />
              <circle cx="12" cy="14" r="7.5" />
            </svg>
            <span id="sign-time-label" class="sign-time-label">Time</span>
          </span>
          <span ref="timeReadout" class="sign-time-value">00:00.00</span>
        </div>
      </ChamberSign>
      <ChamberLegend />
      <PerformanceView v-if="PerformanceView !== null" ref="performanceView" />
    </aside>

    <div ref="stage" class="chamber-stage" :inert="dialog !== 'none'">
      <canvas ref="canvas" class="chamber-canvas"></canvas>
    </div>

    <PauseDialog
      v-if="dialog === 'pause'"
      :focused-action="pauseFocus"
      @continue="resume"
      @settings="openFromPause('settings')"
      @reset="openFromPause('reset')"
      @exit="openFromPause('exit')"
    />
    <AudioSettingsDialog v-else-if="dialog === 'settings'" @close="dialog = 'pause'" />
    <ConfirmDialog
      v-else-if="dialog === 'confirm-reset'"
      title="Restart chamber?"
      message="Your progress will be lost."
      confirm-label="Restart"
      @confirm="confirmReset"
      @cancel="dialog = 'pause'"
    />
    <ConfirmDialog
      v-else-if="dialog === 'confirm-exit'"
      title="Exit chamber?"
      message="Your progress will be lost."
      confirm-label="Exit"
      @confirm="confirmExit"
      @cancel="cancelExit"
    />
    <CompletionDialog
      v-else-if="dialog === 'completed'"
      :chamber-name="chamberName"
      :time="completedRun?.time ?? 0"
      :best-time="completedRun?.bestTime ?? 0"
      :new-best="completedRun?.newBest ?? false"
      :has-next-chamber="nextChamber !== undefined"
      :solution-failed="solutionFailed"
      :playground="playground"
      @next="openNextChamber"
      @menu="leaveChamber"
      @replay="playAgain"
      @download-solution="downloadSolution"
    />
    <HintSpotlight
      v-else-if="dialog === 'hint' && shownHint !== null && hintPlace !== null"
      :key="hintsOpened"
      :kind="shownHint.kind"
      :title="ELEMENT_NAMES[shownHint.kind]"
      :text="shownHint.text"
      :tile="hintPlace.tile"
      :stage="hintPlace.stage"
      @continue="closeHint"
    />
  </main>
</template>

<style scoped>
.chamber-screen {
  display: grid;
  grid-template-columns: 23rem 1fr;
  height: 100%;
}

/* Side rail: chamber sign and controls on a light panel, casting a soft shadow on the stage. It
   never shows a scrollbar; a window too short for it still scrolls it with the wheel */
.chamber-rail {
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

/* The clock, at the end of the chamber sign's number line: digits in the sign face, whose digits
   share one width, so the readout never shifts (the body face's digits vary and have no tabular
   form), under a stopwatch and a small caption; dimmed until the first move key, portal press or
   interact starts it. Only the digits are in the flow, so they sit on the number's baseline, their
   foot level with the number's; the caption rides above them, right-aligned */
.sign-time {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  transition: opacity 160ms ease;
}

.sign-time-idle {
  opacity: 0.55;
}

.sign-time-caption {
  position: absolute;
  right: 0;
  bottom: 100%;
  display: flex;
  align-items: center;
  gap: 0.375rem;
  margin-bottom: 0.375rem;
}

.sign-time-icon {
  flex: none;
  width: 1rem;
  height: 1rem;
  color: var(--color-ink-muted);
}

.sign-time-label {
  color: var(--color-ink-muted);
  font-size: 0.8125rem;
  font-style: italic;
  font-weight: 600;
  letter-spacing: 0.2em;
  line-height: 1;
  text-transform: uppercase;
}

.sign-time-value {
  font-family: var(--font-display);
  font-size: 1.125rem;
  font-variant-numeric: tabular-nums;
  font-weight: 700;
  letter-spacing: 0.04em;
  line-height: 1;
}

/* Stage holding the game canvas: a dark graphite room, so the chamber, its lasers and its portals
   stand out, lit a little in its middle, behind the chamber, and darkest at its edges */
.chamber-stage {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  min-height: 0;
  padding: 2rem;
  overflow: hidden;
  background:
    radial-gradient(ellipse closest-side at center, rgba(var(--color-white-rgb), 0.08), rgba(var(--color-white-rgb), 0) 50%),
    radial-gradient(ellipse closest-side at center, var(--color-ink) 50%, var(--color-stage-edge));
  /* The pointer aims over the stage, so it is the game's portal ring, clicking at its middle, sharp on a 2× screen where
     image-set() is read; every dialog, the hint's included, lies over the whole window and keeps the normal pointer */
  cursor: url('@/assets/images/cursor_ring.png') 16 16, crosshair;
  cursor: image-set(url('@/assets/images/cursor_ring.png') 1x, url('@/assets/images/cursor_ring_2x.png') 2x) 16 16, crosshair;
}

/* The script sets its size to the drawing alone. No border, so the open exit, which fades the canvas
   out, runs straight into the stage */
.chamber-canvas {
  display: block;
}
</style>
