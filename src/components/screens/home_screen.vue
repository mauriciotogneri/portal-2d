<script setup lang="ts">
/**
 * Home screen: a menu in up to three columns on the room's wall. The first
 * lists the sections (Play, Settings and About); moving through it changes
 * nothing else. Opening a section with Enter, Right or a click shows its
 * chambers, settings or About rows in the second column, starting level with
 * the section's row, Play's on the first chamber not yet completed (the first
 * chamber when all are). Play lists the chambers from the first up to the one
 * after the furthest completed, so a first visit lists Chamber 1 alone and
 * each completion adds the next; Play's and Playground's rows scroll on their own, so
 * the logo, the sections and the map stay put. Until any chamber has been opened on this device, Enter
 * or a click on Play starts the tutorial instead, and only Right opens its
 * list. The third column follows the highlight there: Play shows the
 * chamber's map, About shows a list of pages or the changelog, and Settings'
 * Controls row the layouts of controls, Default and Custom, level with it,
 * the one in use lit. About's Valve's Portal and Feedback rows show nothing
 * there: picking one opens its page in a new tab, or the mail app.
 * Right, Enter or a click steps from an About row into its pages or changelog,
 * or from Controls into its layouts. Up and Down move the highlight (or scroll
 * the changelog) in the column that has the keyboard, Left, Escape and
 * Backspace step back a column, closing the section from the second. Every
 * move of the highlight clicks. Settings starts with the sound effects and
 * music volumes, where Left and Right turn the volume down or up instead,
 * down to Off. Picking a layout puts it in use; picking
 * Custom also opens its dialog, where each key is set. Settings ends with
 * Reset progress, which asks first in a dialog. While either dialog is open the menu ignores
 * the keyboard and Escape closes it, with a click. In development the first
 * column starts with Playground, highlighted on the first arrival, a section
 * like Play listing the playground chambers, chambers for trying elements and
 * ideas, with the highlighted one's map; they keep no progress, so their rows
 * show no best time and no figure. Production builds leave the row out, so
 * their playground chambers are reached only by their addresses. Also in
 * development only, the first column ends with Editor, which opens no column:
 * Enter, Right or a click on it opens the editor's screen, and back from there
 * the menu shows only the sections, with Editor highlighted.
 */
import {computed, nextTick, onBeforeUnmount, onMounted, ref, useId, useTemplateRef, watch} from 'vue'
import {useRouter} from 'vue-router'
import ChamberMap from '@/components/chamber_map.vue'
import ChamberRow from '@/components/chamber_row.vue'
import ChamberScroller from '@/components/chamber_scroller.vue'
import ChangelogList from '@/components/changelog_list.vue'
import ConfirmDialog from '@/components/confirm_dialog.vue'
import CustomControlsDialog from '@/components/custom_controls_dialog.vue'
import LayoutRow from '@/components/layout_row.vue'
import LinkRow from '@/components/link_row.vue'
import PortalLogo from '@/components/portal_logo.vue'
import VolumeRow from '@/components/volume_row.vue'
import {takeEditorLeft} from '@/dev/editor/editor_visit'
import {Sound} from '@/game/sound'
import {trackChangelogOpen, trackFeedbackOpen, trackLinkOpen, trackProgressReset} from '@/services/analytics'
import {CHAMBERS} from '@/services/chamber_catalogue'
import {chooseControlLayout, ControlLayout, controlLayout} from '@/services/key_bindings'
import {lastChamber} from '@/services/last_chamber'
import {PLAYGROUND_CHAMBERS} from '@/services/playground'
import {bestTime, hasStartedAnyChamber, isCompleted, resetProgress} from '@/services/progress'
import {AUDIO_VOLUMES, playMusic, setVolume, VOLUME_MAX, VOLUME_STEP} from '@/services/settings'

/** A section listed in the first column, Playground and Editor only in development; Editor opens its screen instead of a column. */
type MenuSection = 'play' | 'settings' | 'about' | 'playground' | 'editor'

/** The column that has the keyboard: the sections, the open section's items, or the third column (About's pages or changelog, or the controls). */
type MenuColumn = 'sections' | 'items' | 'details'

/** A section's row in the first column. */
type SectionEntry = {
  section: MenuSection // Which section the row opens
  label: string // Name on the row
}

/** A layout of controls listed in the Controls column. */
type LayoutEntry = {
  layout: ControlLayout // The layout the row puts in use
  label: string // Name on the row
}

/** A page outside the game, listed in the third column and opened in a new tab. */
type LinkEntry = {
  label: string // Name on the row
  url: string // Address the row opens
}

/** A row listed under About: what the third column shows while it is highlighted, or what picking it does. */
type AboutEntry =
  | {
    kind: 'changelog' // Shows the changelog
    label: string // Name on the row
  }
  | {
    kind: 'links' // Lists pages to open
    label: string
    links: LinkEntry[] // The pages, in the order listed
  }
  | {
    kind: 'link' // Opens one page in a new tab, straight from the row
    label: string
    url: string // Address the row opens
  }
  | {
    kind: 'mail' // Opens the player's mail app
    label: string
    url: string // The mailto: address
  }

const SECTIONS: SectionEntry[] = [
  // Development only: lists the playground chambers; production builds leave the row out
  ...(import.meta.env.DEV ? [
    {
      section: 'playground' as const,
      label: 'Playground',
    },
  ] : []),
  {
    section: 'play',
    label: 'Play',
  },
  {
    section: 'settings',
    label: 'Settings',
  },
  {
    section: 'about',
    label: 'About',
  },
  // Development only: opens the editor's screen; production builds leave the row out
  ...(import.meta.env.DEV ? [
    {
      section: 'editor' as const,
      label: 'Editor',
    },
  ] : []),
]

const ABOUT: AboutEntry[] = [
  {
    kind: 'links',
    label: 'More games',
    links: [
      {
        label: 'Tension Tunnel',
        url: 'https://tensiontunnel.com/',
      },
      {
        label: 'Hextrategic',
        url: 'https://hextrategic.com/',
      },
      {
        label: 'Tension Grid',
        url: 'https://tensiongrid.com/',
      },
      {
        label: 'Coliseum',
        url: 'https://coliseum-game.web.app/',
      },
      {
        label: 'Meme IQ',
        url: 'https://meme-iq.web.app/',
      },
      {
        label: 'God Luck With That',
        url: 'https://god-luck-with-that.web.app/',
      },
    ],
  },
  {
    kind: 'changelog',
    label: 'Changelog',
  },
  {
    kind: 'link',
    label: 'Valve\'s Portal',
    url: 'https://store.steampowered.com/developer/valve/list/9/',
  },
  {
    kind: 'mail',
    label: 'Feedback',
    url: 'mailto:contact@atomicinstinct.com',
  },
]

// The changelog may run as far down as the longest list of pages, which reaches below the About rows
const ABOUT_DETAIL_END = Math.max(...ABOUT.map((entry, index) => index + (entry.kind === 'links' ? entry.links.length : 1)))

const CHANGELOG_SCROLL_PIXELS = 48 // How far Up or Down scrolls the changelog

const settings = AUDIO_VOLUMES // The volumes, first under Settings

const CONTROLS_INDEX = settings.length // The Controls row comes after the volumes
const RESET_PROGRESS_INDEX = settings.length + 1 // Reset progress comes last

// The rows of the Controls column
const LAYOUTS: LayoutEntry[] = [
  {
    layout: ControlLayout.DEFAULT,
    label: 'Default',
  },
  {
    layout: ControlLayout.CUSTOM,
    label: 'Custom',
  },
]

const CUSTOM_LAYOUT_INDEX = LAYOUTS.findIndex((entry) => entry.layout === ControlLayout.CUSTOM) // The Custom row, which the keyboard goes back to when its dialog closes

const TUTORIAL_ID = 1 // The tutorial's permanent chamber id, which Play opens straight away until any chamber has been opened

const router = useRouter()
const menuId = useId()
const itemColumnId = `${menuId}-items`
const detailColumnId = `${menuId}-details`

// The chambers Play lists: the first up to the one after the furthest completed, so all of them once
// the last is; a gap (a chamber skipped through its address, or remade under a new id) never hides
// one already completed
const availableChambers = computed(() => {
  const furthestCompleted = CHAMBERS.reduce((furthest, chamber, index) => (isCompleted(chamber) ? index : furthest), -1)
  return CHAMBERS.slice(0, furthestCompleted + 2)
})
// The chamber Play highlights as it opens: the first one not yet completed, or the first when all
// are; always among the chambers Play lists
const nextChamberIndex = computed(() => Math.max(CHAMBERS.findIndex((chamber) => !isCompleted(chamber)), 0))

// Back from a chamber, Play (or in development Playground, back from a playground chamber) is
// open with that chamber highlighted, or with the first not yet completed when Play doesn't list
// it (opened by its address), and the keyboard in the second column; on the first arrival,
// and in production builds back from a playground chamber, reached only by its address, only the
// sections show, with Play highlighted and nothing open, or Playground in development
const remembered = lastChamber()
const rememberedChamber = remembered?.list === 'campaign' ? CHAMBERS.findIndex((chamber) => chamber.number === remembered.number) : -1
const rememberedPlayground = remembered?.list === 'playground' ? PLAYGROUND_CHAMBERS.findIndex((entry) => entry.number === remembered.number) : -1
// Back from the editor (development only), only the sections show, with Editor highlighted
const returningFromEditor = import.meta.env.DEV && takeEditorLeft()
const returningSection = findReturningSection()

const highlightedSection = ref<MenuSection>(returningSection ?? (returningFromEditor ? 'editor' : (import.meta.env.DEV ? 'playground' : 'play')))
const openSection = ref<MenuSection | null>(returningSection)
const activeColumn = ref<MenuColumn>(returningSection === null ? 'sections' : 'items')
const highlightedChamber = ref(rememberedChamber !== -1 && rememberedChamber < availableChambers.value.length ? rememberedChamber : nextChamberIndex.value)
const highlightedPlayground = ref(Math.max(rememberedPlayground, 0)) // The playground chamber highlighted under Playground, which keeps it while closed
const highlightedSetting = ref(0)
const highlightedAbout = ref(0)
const highlightedLink = ref(0)
const highlightedLayout = ref(layoutInUseIndex())
const resetDialogOpen = ref(false)
const controlsDialogOpen = ref(false) // Whether the Custom controls dialog is open
const controlStatus = ref('') // What the Controls column last did, read aloud by screen readers

let pointerSection: MenuSection | null = null // Section row under the pointer, so only moving onto a row takes the keyboard
let pointerItem: number | null = null // Item row under the pointer, so moving within an About or Controls row just clicked leaves the keyboard in its third column

const sectionColumn = useTemplateRef<HTMLElement>('sectionColumn')
const itemColumn = useTemplateRef<HTMLElement>('itemColumn')
const detailColumn = useTemplateRef<HTMLElement>('detailColumn')
const changelogScroller = useTemplateRef<HTMLElement>('changelogScroller')
const chamberScroller = useTemplateRef<InstanceType<typeof ChamberScroller>>('chamberScroller')

// Whether the open section lists chambers, Play's or the playground's, whose list scrolls on its own
const chamberListOpen = computed(() => openSection.value === 'play' || openSection.value === 'playground')

const highlightedItem = computed(() => {
  if (openSection.value === 'play') {
    return highlightedChamber.value
  }
  if (openSection.value === 'playground') {
    return highlightedPlayground.value
  }
  if (openSection.value === 'about') {
    return highlightedAbout.value
  }
  return highlightedSetting.value
})
// The chamber whose map the third column shows, under Play or Playground
const highlightedChamberEntry = computed(() => openSection.value === 'playground' ? PLAYGROUND_CHAMBERS[highlightedPlayground.value] : CHAMBERS[highlightedChamber.value])
const highlightedAboutEntry = computed(() => ABOUT[highlightedAbout.value])

const controlsShown = computed(() => openSection.value === 'settings' && highlightedSetting.value === CONTROLS_INDEX)
const changelogShown = computed(() => openSection.value === 'about' && highlightedAboutEntry.value?.kind === 'changelog')

// The third column takes the keyboard only for About's pages and changelog and for the controls; Play's map is just shown
const detailTakesKeyboard = computed(() => {
  const kind = highlightedAboutEntry.value?.kind
  return controlsShown.value || (openSection.value === 'about' && (kind === 'links' || kind === 'changelog'))
})
const highlightedLinks = computed(() => {
  const entry = highlightedAboutEntry.value
  return openSection.value === 'about' && entry?.kind === 'links' ? entry.links : []
})
// The third column's rows: About's pages, or the layouts
const detailRowCount = computed(() => controlsShown.value ? LAYOUTS.length : highlightedLinks.value.length)
const highlightedDetail = computed(() => controlsShown.value ? highlightedLayout.value : highlightedLink.value)

/**
 * Finds the section the menu comes back to, open, from the chamber just left.
 * @returns Play, after a chamber of the campaign; Playground, after a playground chamber in development; or null on the first arrival, back from the editor, and after a playground chamber in production builds, which have no Playground row
 */
function findReturningSection(): MenuSection | null {
  if (returningFromEditor) {
    return null
  }
  if (rememberedChamber !== -1) {
    return 'play'
  }
  if (import.meta.env.DEV && rememberedPlayground !== -1) {
    return 'playground'
  }
  return null
}

/**
 * Finds the layout in use in the Controls column.
 * @returns Its row's index
 */
function layoutInUseIndex(): number {
  return Math.max(LAYOUTS.findIndex((entry) => entry.layout === controlLayout.value), 0)
}

/**
 * Counts the rows of the open section.
 * @returns How many chambers, settings (with Reset progress) or About rows it lists, or 0 with no section open
 */
function itemCount(): number {
  if (openSection.value === 'play') {
    return availableChambers.value.length
  }
  if (openSection.value === 'playground') {
    return PLAYGROUND_CHAMBERS.length
  }
  if (openSection.value === 'settings') {
    return settings.length + 2
  }
  if (openSection.value === 'about') {
    return ABOUT.length
  }
  return 0
}

/**
 * Builds the id of a section's row, which its item column is labelled by.
 * @param section - The section
 * @returns The row's id
 */
function sectionRowId(section: MenuSection): string {
  return `${menuId}-${section}`
}

/**
 * Builds the id of an About row, which its third column is labelled by.
 * @param index - The row's index in the second column
 * @returns The row's id
 */
function aboutRowId(index: number): string {
  return `${menuId}-about-${index}`
}

/**
 * Builds the id of a Settings row, which its third column is labelled by.
 * @param index - The row's index in the second column
 * @returns The row's id
 */
function settingRowId(index: number): string {
  return `${menuId}-settings-${index}`
}

/**
 * Finds a section's position in the first column.
 * @param section - The section
 * @returns Its index
 */
function sectionIndex(section: MenuSection): number {
  return SECTIONS.findIndex((entry) => entry.section === section)
}

/**
 * Highlights an item of the open section.
 * @param index - The item's index in the second column
 */
function highlightItem(index: number): void {
  if (openSection.value === 'play') {
    highlightedChamber.value = index
  } else if (openSection.value === 'playground') {
    highlightedPlayground.value = index
  } else if (openSection.value === 'about') {
    // Another About row brings another list into the third column, which starts at its top
    if (index !== highlightedAbout.value) {
      highlightedLink.value = 0
    }
    highlightedAbout.value = index
  } else {
    // Coming back to Controls starts on the layout in use
    if (index !== highlightedSetting.value) {
      highlightedLayout.value = layoutInUseIndex()
    }
    highlightedSetting.value = index
  }
}

/**
 * Highlights a row of the third column: a page under About, or a layout under Controls.
 * @param index - The row's index in the third column
 */
function highlightDetail(index: number): void {
  if (controlsShown.value) {
    highlightedLayout.value = index
  } else {
    highlightedLink.value = index
  }
}

/**
 * Lists a column's rows in visual order.
 * @param column - The column
 * @returns Its rows
 */
function rowElements(column: MenuColumn): HTMLElement[] {
  const containers: Record<MenuColumn, HTMLElement | null> = {
    sections: sectionColumn.value,
    items: itemColumn.value,
    details: detailColumn.value,
  }
  return Array.from(containers[column]?.querySelectorAll<HTMLElement>('.menu-row') ?? [])
}

/**
 * Gives a row the keyboard.
 * @param column - The row's column
 * @param index - The row's index in that column
 * @param preventScroll - True to leave the page where it is, for focus that follows the pointer
 */
function focusRow(column: MenuColumn, index: number, preventScroll = false): void {
  rowElements(column)[index]?.focus({
    preventScroll: preventScroll,
  })
}

/**
 * Gives a row of the open section the keyboard. A chamber list scrolls itself
 * to the row instead of the browser, keeping one more row in view beyond it.
 * @param index - The row's index in the second column
 * @param glide - True for a chamber list to glide to the row (a key moving the highlight), false to jump (the list appearing)
 */
function focusItem(index: number, glide: boolean): void {
  if (!chamberListOpen.value) {
    focusRow('items', index)
    return
  }
  focusRow('items', index, true)
  chamberScroller.value?.reveal(index, glide)
}

/**
 * Gives the third column the keyboard: the highlighted page or layout, or the changelog.
 */
function focusDetail(): void {
  if (changelogShown.value) {
    changelogScroller.value?.focus()
  } else {
    focusRow('details', highlightedDetail.value)
  }
}

/**
 * Moves the highlight up or down the active column, wrapping around, with a
 * click. In the first column the other columns stay as they are; in the
 * changelog Up and Down scroll it instead, silently.
 * @param offset - +1 for down, -1 for up
 */
function moveHighlight(offset: number): void {
  if (activeColumn.value === 'details') {
    if (changelogShown.value) {
      changelogScroller.value?.scrollBy({
        top: offset * CHANGELOG_SCROLL_PIXELS,
      })
      return
    }
    const rowCount = detailRowCount.value
    if (rowCount === 0) {
      return
    }
    const nextRow = (highlightedDetail.value + offset + rowCount) % rowCount
    if (nextRow !== highlightedDetail.value) {
      highlightDetail(nextRow)
      Sound.MENU_MOVE.play()
    }
    focusRow('details', nextRow)
    return
  }
  if (activeColumn.value === 'sections') {
    const nextIndex = (sectionIndex(highlightedSection.value) + offset + SECTIONS.length) % SECTIONS.length
    const nextSection = SECTIONS[nextIndex]
    if (nextSection === undefined) {
      return
    }
    if (nextSection.section !== highlightedSection.value) {
      highlightedSection.value = nextSection.section
      Sound.MENU_MOVE.play()
    }
    focusRow('sections', nextIndex)
    return
  }
  const count = itemCount()
  if (count === 0) {
    return
  }
  const nextIndex = (highlightedItem.value + offset + count) % count
  if (nextIndex !== highlightedItem.value) {
    highlightItem(nextIndex)
    Sound.MENU_MOVE.play()
  }
  focusItem(nextIndex, true)
}

/**
 * Opens the highlighted section and steps into its items, with a click, or
 * opens the editor's screen from Editor. Does nothing with the keyboard
 * already in the items or the third column.
 * @param click - The click to play: the move sound for Right, the accept sound for Enter, Space or a click
 */
function openHighlightedSection(click: Sound): void {
  if (activeColumn.value !== 'sections') {
    return
  }
  if (highlightedSection.value === 'editor') {
    click.play()
    void router.push({
      name: 'editor',
    })
    return
  }
  openSection.value = highlightedSection.value
  activeColumn.value = 'items'
  if (openSection.value === 'play') {
    highlightedChamber.value = nextChamberIndex.value
  }
  // The item rows are new, so none has had the pointer on it yet
  pointerItem = null
  click.play()
  // The item rows are only drawn once the section is open
  void nextTick(() => {
    focusItem(highlightedItem.value, false)
  })
}

/**
 * Enter, Space or a click on the highlighted section: opens it, except Play
 * on a device where no chamber has been opened yet, which starts the tutorial
 * instead. Right always just opens the section.
 */
function pressHighlightedSection(): void {
  const tutorial = CHAMBERS.find((chamber) => chamber.id === TUTORIAL_ID)
  if (activeColumn.value !== 'sections' || highlightedSection.value !== 'play' || hasStartedAnyChamber() || tutorial === undefined) {
    openHighlightedSection(Sound.MENU_ACCEPT)
    return
  }
  Sound.START.play()
  void router.push({
    name: 'chamber',
    params: {
      number: String(tutorial.number),
    },
  })
}

/**
 * Closes the open section, hiding the second and third columns, and gives the
 * keyboard back to its row in the first column, with a click.
 */
function closeSection(): void {
  if (openSection.value === null) {
    return
  }
  openSection.value = null
  activeColumn.value = 'sections'
  Sound.MENU_MOVE.play()
  focusRow('sections', sectionIndex(highlightedSection.value))
}

/**
 * Steps from the highlighted About row into its pages or changelog in the
 * third column, or from Controls into its layouts, with a click. Does nothing
 * anywhere else, or for Valve's Portal and Feedback, which have nothing there.
 * @param click - The click to play: the move sound for Right, the accept sound for Enter, Space or a click
 */
function openDetail(click: Sound): void {
  if (activeColumn.value !== 'items' || !detailTakesKeyboard.value) {
    return
  }
  activeColumn.value = 'details'
  click.play()
  if (changelogShown.value) {
    trackChangelogOpen()
  }
  // A row clicked has only just been highlighted, so its third column may not be drawn yet
  void nextTick(focusDetail)
}

/**
 * Steps into the third column of an About or Controls row picked with the
 * mouse (or Space), with the accept click. The row is highlighted first,
 * silently, as a section picked is, since some browsers (Safari) don't focus a
 * clicked button, which would otherwise have done it.
 * @param index - The row's index in the second column
 */
function chooseDetailRow(index: number): void {
  activeColumn.value = 'items'
  highlightItem(index)
  openDetail(Sound.MENU_ACCEPT)
}

/**
 * Right opens the highlighted section from the first column, or steps into the
 * third column from an About row that has pages or the changelog there, or from Controls.
 */
function stepIn(): void {
  if (activeColumn.value === 'sections') {
    openHighlightedSection(Sound.MENU_MOVE)
  } else {
    openDetail(Sound.MENU_MOVE)
  }
}

/**
 * Left, Escape and Backspace step back from the third column to its About or
 * Controls row, with a click, or close the open section.
 */
function stepBack(): void {
  if (activeColumn.value !== 'details') {
    closeSection()
    return
  }
  activeColumn.value = 'items'
  Sound.MENU_MOVE.play()
  focusRow('items', highlightedItem.value)
}

/**
 * Presses a section picked with the mouse (or Space), just like Enter: opens
 * it, or starts the tutorial from Play on a first visit.
 * @param section - The section picked
 */
function chooseSection(section: MenuSection): void {
  highlightedSection.value = section
  activeColumn.value = 'sections'
  pressHighlightedSection()
}

/**
 * Keeps the state in step when a section row gets the keyboard, such as through
 * Tab, clicking when that moves the highlight.
 * @param section - The row's section
 */
function handleSectionFocus(section: MenuSection): void {
  if (activeColumn.value === 'sections' && highlightedSection.value === section) {
    return
  }
  highlightedSection.value = section
  activeColumn.value = 'sections'
  Sound.MENU_MOVE.play()
}

/**
 * Keeps the state in step when an item row gets the keyboard, such as through
 * Tab, clicking when that moves the highlight.
 * @param index - The row's index in the second column
 */
function handleItemFocus(index: number): void {
  if (activeColumn.value === 'items' && highlightedItem.value === index) {
    return
  }
  activeColumn.value = 'items'
  highlightItem(index)
  Sound.MENU_MOVE.play()
}

/**
 * Highlights the section under a moving pointer, with a click. Only real
 * movement onto a row counts, so moving off a row just clicked, on the way to
 * its items, leaves the keyboard there. The open section, if any, stays open.
 * @param section - The row's section
 * @param event - Pointer event
 */
function handleSectionPointerMove(section: MenuSection, event: PointerEvent): void {
  if (event.movementX === 0 && event.movementY === 0) {
    return
  }
  if (pointerSection === section) {
    return
  }
  pointerSection = section
  if (activeColumn.value === 'sections' && highlightedSection.value === section) {
    return
  }
  highlightedSection.value = section
  activeColumn.value = 'sections'
  Sound.MENU_MOVE.play()
  focusRow('sections', sectionIndex(section), true)
}

/**
 * Remembers the section row a press lands on, even one that appeared under a
 * still pointer, so moving off it after the click leaves the keyboard in its items.
 * @param section - The row's section
 */
function handleSectionPointerDown(section: MenuSection): void {
  pointerSection = section
}

/**
 * Forgets the section row the pointer was on, so moving back onto it takes the keyboard again.
 */
function handleSectionPointerLeave(): void {
  pointerSection = null
}

/**
 * Highlights the item under a moving pointer, with a click. Only real movement
 * counts, so a list that opens under a still pointer never pulls the keyboard
 * into it, and only movement onto a row once the keyboard is in the third
 * column, so moving off an About row just clicked leaves it there.
 * @param index - The row's index in the second column
 * @param event - Pointer event
 */
function handleItemPointerMove(index: number, event: PointerEvent): void {
  if (event.movementX === 0 && event.movementY === 0) {
    return
  }
  if (pointerItem === index && activeColumn.value === 'details') {
    return
  }
  pointerItem = index
  if (activeColumn.value === 'items' && highlightedItem.value === index) {
    return
  }
  activeColumn.value = 'items'
  highlightItem(index)
  Sound.MENU_MOVE.play()
  focusRow('items', index, true)
}

/**
 * Remembers the item row a press lands on, even one that appeared under a
 * still pointer, so moving off it after the click leaves the keyboard in its third column.
 * @param index - The row's index in the second column
 */
function handleItemPointerDown(index: number): void {
  pointerItem = index
}

/**
 * Forgets the item row the pointer was on, so moving back onto it takes the keyboard again.
 */
function handleItemPointerLeave(): void {
  pointerItem = null
}

/**
 * Keeps the state in step when a page or layout row in the third column gets
 * the keyboard, such as through Tab, clicking when that moves the highlight.
 * @param index - The row's index in the third column
 */
function handleDetailFocus(index: number): void {
  if (activeColumn.value === 'details' && highlightedDetail.value === index) {
    return
  }
  activeColumn.value = 'details'
  highlightDetail(index)
  Sound.MENU_MOVE.play()
}

/**
 * Highlights the page or layout row under a moving pointer, with a click. Only
 * real movement counts, so rows shown under a still pointer never pull the keyboard into them.
 * @param index - The row's index in the third column
 * @param event - Pointer event
 */
function handleDetailPointerMove(index: number, event: PointerEvent): void {
  if (event.movementX === 0 && event.movementY === 0) {
    return
  }
  if (activeColumn.value === 'details' && highlightedDetail.value === index) {
    return
  }
  activeColumn.value = 'details'
  highlightDetail(index)
  Sound.MENU_MOVE.play()
  focusRow('details', index, true)
}

/**
 * Keeps the state in step when the changelog gets the keyboard, through Tab or
 * a click on it, with a click.
 */
function handleChangelogFocus(): void {
  if (activeColumn.value === 'details') {
    return
  }
  activeColumn.value = 'details'
  Sound.MENU_MOVE.play()
  trackChangelogOpen()
}

/**
 * Puts the layout picked in the Controls column (Enter, Space or a click) in
 * use, with the accept click; picking Custom also opens its dialog. The row is
 * highlighted first, silently, as for a row stepped into, since some browsers
 * (Safari) don't focus a clicked button.
 * @param index - The row's index in the third column
 */
function chooseLayout(index: number): void {
  const entry = LAYOUTS[index]
  if (entry === undefined) {
    return
  }
  activeColumn.value = 'details'
  highlightDetail(index)
  chooseControlLayout(entry.layout)
  controlStatus.value = `Controls set to ${entry.label}`
  if (entry.layout === ControlLayout.CUSTOM) {
    controlsDialogOpen.value = true
  }
  Sound.MENU_ACCEPT.play()
}

/**
 * Closes the Custom controls dialog and gives the keyboard back to the Custom
 * row, once the menu is no longer out of reach behind it.
 */
function closeControlsDialog(): void {
  controlsDialogOpen.value = false
  void nextTick(() => {
    focusRow('details', CUSTOM_LAYOUT_INDEX)
  })
}

/**
 * Asks whether to reset the progress, with the accept click.
 */
function openResetDialog(): void {
  resetDialogOpen.value = true
  Sound.MENU_ACCEPT.play()
}

/**
 * Closes the reset confirmation and gives the keyboard back to the Reset
 * progress row, once the menu is no longer out of reach behind it.
 */
function closeResetDialog(): void {
  resetDialogOpen.value = false
  void nextTick(() => {
    focusRow('items', RESET_PROGRESS_INDEX)
  })
}

/**
 * Forgets every chamber's completion, best time, attempts and seen hints, then closes the confirmation.
 */
function confirmResetProgress(): void {
  resetProgress()
  trackProgressReset()
  closeResetDialog()
}

/**
 * Enter opens the highlighted section from the first column (or starts the
 * tutorial from Play on a first visit). In the second
 * and third columns the focused row handles it (starting the chamber, asking
 * to reset progress, stepping into About's third column or opening a page; a
 * volume does nothing); if the keyboard has left the rows, the highlighted row
 * is pressed instead.
 * @param event - Keyboard event
 */
function handleEnter(event: KeyboardEvent): void {
  // A held Enter, such as one carried over from the previous screen, must not start or flip anything
  if (event.repeat) {
    event.preventDefault()
    return
  }
  if (activeColumn.value === 'sections') {
    event.preventDefault()
    pressHighlightedSection()
    return
  }
  const row = activeColumn.value === 'items'
    ? rowElements('items')[highlightedItem.value]
    : rowElements('details')[highlightedDetail.value]
  if (row !== undefined && document.activeElement !== row) {
    event.preventDefault()
    row.click()
  }
}

/**
 * Left, Right, Home or End with a volume row highlighted while the keyboard
 * has left the rows, as after a click on the wall (the row takes the keys
 * itself while it has the keyboard): steps the volume, or turns it off or up
 * to the top, with a click when it changes, and gives the row the keyboard
 * back, as Up and Down do.
 * @param nextVolume - The volume asked for, from the current one
 * @returns Whether a volume row was highlighted, so the key was taken
 */
function changeHighlightedVolume(nextVolume: (volume: number) => number): boolean {
  if (activeColumn.value !== 'items' || openSection.value !== 'settings') {
    return false
  }
  const setting = settings[highlightedItem.value]
  if (setting === undefined) {
    return false
  }
  if (setVolume(setting.volume, nextVolume(setting.volume.value))) {
    void nextTick(() => {
      Sound.MENU_MOVE.play()
    })
  }
  focusRow('items', highlightedItem.value)
  return true
}

/**
 * Arrow keys, Enter, Escape and Backspace drive the menu, and Home and End a
 * highlighted volume, unless a dialog is open.
 * @param event - Keyboard event
 */
function handleKeydown(event: KeyboardEvent): void {
  // While a dialog is open its rows and buttons have the keyboard, and Escape closes it (a Custom
  // controls row waiting for a key takes Escape before it gets here; a held Escape that just
  // cancelled the wait must not close the dialog too)
  if (resetDialogOpen.value || controlsDialogOpen.value) {
    if (event.key === 'Escape' && !event.repeat) {
      if (resetDialogOpen.value) {
        closeResetDialog()
      } else {
        closeControlsDialog()
      }
      Sound.MENU_MOVE.play()
    }
    return
  }
  // With a modifier the keys are browser shortcuts (Alt+Left goes back), so leave them alone
  if (event.altKey || event.ctrlKey || event.metaKey) {
    return
  }
  switch (event.key) {
    case 'ArrowUp':
      event.preventDefault()
      moveHighlight(-1)
      break
    case 'ArrowDown':
      event.preventDefault()
      moveHighlight(1)
      break
    case 'ArrowRight':
      event.preventDefault()
      if (!changeHighlightedVolume((volume) => volume + VOLUME_STEP)) {
        stepIn()
      }
      break
    case 'ArrowLeft':
      event.preventDefault()
      if (!changeHighlightedVolume((volume) => volume - VOLUME_STEP)) {
        stepBack()
      }
      break
    case 'Home':
    case 'End': {
      // Taken only with a volume highlighted, elsewhere scrolling as usual; held, it acts once, as on the row itself
      const target = event.key === 'Home' ? 0 : VOLUME_MAX
      if (changeHighlightedVolume((volume) => event.repeat ? volume : target)) {
        event.preventDefault()
      }
      break
    }
    case 'Escape':
      // A held Escape that just closed a dialog must not close the section too
      if (!event.repeat) {
        stepBack()
      }
      break
    case 'Backspace':
      // Steps back like Escape, once per press, and never sends the browser back a page
      event.preventDefault()
      if (!event.repeat) {
        stepBack()
      }
      break
    case 'Enter':
      handleEnter(event)
      break
    case ' ':
      // Chamber, Feedback and page rows are links, which Space doesn't press; keep it from scrolling the room instead
      if ((activeColumn.value === 'items' && (openSection.value === 'play' || openSection.value === 'playground')) || document.activeElement instanceof HTMLAnchorElement) {
        event.preventDefault()
      }
      break
  }
}

// Progress reset in another tab shortens Play's list: a highlight past its end moves to the first
// chamber not yet completed, taking the keyboard there while Play's rows have it, since the
// focused row is gone
watch(() => availableChambers.value.length, (length) => {
  if (highlightedChamber.value < length) {
    return
  }
  highlightedChamber.value = nextChamberIndex.value
  if (openSection.value === 'play' && activeColumn.value === 'items') {
    void nextTick(() => {
      focusItem(highlightedChamber.value, false)
    })
  }
})

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  playMusic('menu')
  // The focus handlers find the state already set, so arriving makes no click
  if (activeColumn.value === 'items') {
    focusItem(highlightedItem.value, false)
  } else {
    focusRow('sections', sectionIndex(highlightedSection.value))
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <main class="home-screen room">
    <!-- While a dialog is open, the menu behind it is out of reach of the keyboard; the status line
         below stays outside, so a change it reports as a dialog opens is still read out -->
    <div
      class="home-inner room-inner"
      :class="{
        'home-inner-fixed': chamberListOpen,
      }"
      :inert="resetDialogOpen || controlsDialogOpen"
    >
      <h1 class="room-title">
        <PortalLogo size="medium" />
      </h1>

      <div class="home-menu">
        <div
          ref="sectionColumn"
          class="home-column home-sections"
          role="group"
          aria-label="Main menu"
        >
          <!-- The active bar is declared after the faint one in styles.css, so it wins on a row with both -->
          <button
            v-for="entry in SECTIONS"
            :id="sectionRowId(entry.section)"
            :key="entry.section"
            class="menu-row"
            :class="{
              'menu-row-selected': entry.section === openSection,
              'menu-row-active': entry.section === highlightedSection && activeColumn === 'sections',
            }"
            type="button"
            :aria-expanded="entry.section === 'editor' ? undefined : entry.section === openSection"
            :aria-controls="entry.section === openSection ? itemColumnId : undefined"
            :tabindex="entry.section === highlightedSection ? 0 : -1"
            @pointerdown="handleSectionPointerDown(entry.section)"
            @mousedown.prevent
            @click="chooseSection(entry.section)"
            @focus="handleSectionFocus(entry.section)"
            @pointermove="handleSectionPointerMove(entry.section, $event)"
            @pointerleave="handleSectionPointerLeave"
          >
            <span class="menu-row-label">{{ entry.label }}</span>
          </button>
        </div>

        <section
          v-if="openSection !== null"
          :id="itemColumnId"
          ref="itemColumn"
          :key="`items-${openSection}`"
          class="home-column home-items"
          :class="{
            'home-items-scrolling': chamberListOpen,
          }"
          :style="{
            '--menu-cascade-rows': sectionIndex(openSection),
          }"
          :aria-labelledby="sectionRowId(openSection)"
        >
          <!-- A chamber list scrolls on its own, so the logo, the sections and the map stay put -->
          <ChamberScroller v-if="chamberListOpen" ref="chamberScroller" :active="activeColumn === 'items'">
            <ol v-if="openSection === 'play'" class="home-row-list">
              <li v-for="(chamber, index) in availableChambers" :key="chamber.number">
                <ChamberRow
                  list="campaign"
                  :chamber="chamber"
                  :completed="isCompleted(chamber)"
                  :best-time="bestTime(chamber)"
                  :class="{
                    'menu-row-selected': index === highlightedChamber,
                    'menu-row-active': index === highlightedChamber && activeColumn === 'items',
                  }"
                  :tabindex="index === highlightedChamber ? 0 : -1"
                  @focus="handleItemFocus(index)"
                  @pointermove="handleItemPointerMove(index, $event)"
                  @pointerleave="handleItemPointerLeave"
                />
              </li>
            </ol>
            <ol v-else class="home-row-list">
              <li v-for="(entry, index) in PLAYGROUND_CHAMBERS" :key="entry.number">
                <ChamberRow
                  list="playground"
                  :chamber="entry"
                  :completed="false"
                  :best-time="null"
                  :class="{
                    'menu-row-selected': index === highlightedPlayground,
                    'menu-row-active': index === highlightedPlayground && activeColumn === 'items',
                  }"
                  :tabindex="index === highlightedPlayground ? 0 : -1"
                  @focus="handleItemFocus(index)"
                  @pointermove="handleItemPointerMove(index, $event)"
                  @pointerleave="handleItemPointerLeave"
                />
              </li>
            </ol>
          </ChamberScroller>
          <ul v-else-if="openSection === 'settings'" class="home-row-list">
            <li v-for="(setting, index) in settings" :key="setting.label">
              <VolumeRow
                v-model="setting.volume.value"
                :label="setting.label"
                :class="{
                  'menu-row-selected': index === highlightedSetting,
                  'menu-row-active': index === highlightedSetting && activeColumn === 'items',
                }"
                :tabindex="index === highlightedSetting ? 0 : -1"
                @focus="handleItemFocus(index)"
                @pointermove="handleItemPointerMove(index, $event)"
                @pointerleave="handleItemPointerLeave"
              />
            </li>
            <li>
              <button
                :id="settingRowId(CONTROLS_INDEX)"
                class="menu-row"
                :class="{
                  'menu-row-selected': highlightedSetting === CONTROLS_INDEX,
                  'menu-row-active': highlightedSetting === CONTROLS_INDEX && activeColumn === 'items',
                }"
                type="button"
                :aria-controls="highlightedSetting === CONTROLS_INDEX ? detailColumnId : undefined"
                :tabindex="highlightedSetting === CONTROLS_INDEX ? 0 : -1"
                @click="chooseDetailRow(CONTROLS_INDEX)"
                @focus="handleItemFocus(CONTROLS_INDEX)"
                @pointerdown="handleItemPointerDown(CONTROLS_INDEX)"
                @pointermove="handleItemPointerMove(CONTROLS_INDEX, $event)"
                @pointerleave="handleItemPointerLeave"
              >
                <span class="menu-row-label">Controls</span>
              </button>
            </li>
            <li>
              <button
                class="menu-row"
                :class="{
                  'menu-row-selected': highlightedSetting === RESET_PROGRESS_INDEX,
                  'menu-row-active': highlightedSetting === RESET_PROGRESS_INDEX && activeColumn === 'items',
                }"
                type="button"
                aria-haspopup="dialog"
                :tabindex="highlightedSetting === RESET_PROGRESS_INDEX ? 0 : -1"
                @click="openResetDialog"
                @focus="handleItemFocus(RESET_PROGRESS_INDEX)"
                @pointermove="handleItemPointerMove(RESET_PROGRESS_INDEX, $event)"
                @pointerleave="handleItemPointerLeave"
              >
                <span class="menu-row-label">Reset progress</span>
              </button>
            </li>
          </ul>
          <ul v-else class="home-row-list">
            <li v-for="(entry, index) in ABOUT" :key="entry.label">
              <LinkRow
                v-if="entry.kind === 'mail'"
                :id="aboutRowId(index)"
                :label="entry.label"
                :url="entry.url"
                :new-tab="false"
                :class="{
                  'menu-row-selected': index === highlightedAbout,
                  'menu-row-active': index === highlightedAbout && activeColumn === 'items',
                }"
                :tabindex="index === highlightedAbout ? 0 : -1"
                @click="trackFeedbackOpen"
                @focus="handleItemFocus(index)"
                @pointerdown="handleItemPointerDown(index)"
                @pointermove="handleItemPointerMove(index, $event)"
                @pointerleave="handleItemPointerLeave"
              />
              <LinkRow
                v-else-if="entry.kind === 'link'"
                :id="aboutRowId(index)"
                :label="entry.label"
                :url="entry.url"
                :class="{
                  'menu-row-selected': index === highlightedAbout,
                  'menu-row-active': index === highlightedAbout && activeColumn === 'items',
                }"
                :tabindex="index === highlightedAbout ? 0 : -1"
                @click="trackLinkOpen(entry.label, entry.url)"
                @focus="handleItemFocus(index)"
                @pointerdown="handleItemPointerDown(index)"
                @pointermove="handleItemPointerMove(index, $event)"
                @pointerleave="handleItemPointerLeave"
              />
              <button
                v-else
                :id="aboutRowId(index)"
                class="menu-row"
                :class="{
                  'menu-row-selected': index === highlightedAbout,
                  'menu-row-active': index === highlightedAbout && activeColumn === 'items',
                }"
                type="button"
                :aria-controls="index === highlightedAbout ? detailColumnId : undefined"
                :tabindex="index === highlightedAbout ? 0 : -1"
                @click="chooseDetailRow(index)"
                @focus="handleItemFocus(index)"
                @pointerdown="handleItemPointerDown(index)"
                @pointermove="handleItemPointerMove(index, $event)"
                @pointerleave="handleItemPointerLeave"
              >
                <span class="menu-row-label">{{ entry.label }}</span>
              </button>
            </li>
          </ul>
        </section>

        <div v-if="openSection === 'play' || openSection === 'playground'" class="home-column home-detail">
          <div class="home-detail-frame">
            <ChamberMap v-if="highlightedChamberEntry !== undefined" :chamber="highlightedChamberEntry" />
          </div>
        </div>

        <!-- About's third column follows the highlighted row, starting level with it, and is
             drawn anew for each row so it slides out again -->
        <div
          v-else-if="openSection === 'about' && (highlightedAboutEntry?.kind === 'links' || highlightedAboutEntry?.kind === 'changelog')"
          :id="detailColumnId"
          ref="detailColumn"
          :key="`about-${highlightedAbout}`"
          class="home-column home-detail home-about-detail"
          :style="{
            '--menu-cascade-rows': sectionIndex('about') + highlightedAbout,
            '--menu-detail-rows': ABOUT_DETAIL_END - highlightedAbout,
          }"
        >
          <ul
            v-if="highlightedAboutEntry.kind === 'links'"
            class="home-row-list home-link-list"
            :aria-labelledby="aboutRowId(highlightedAbout)"
          >
            <li v-for="(link, index) in highlightedAboutEntry.links" :key="link.url">
              <LinkRow
                :label="link.label"
                :url="link.url"
                :class="{
                  'menu-row-selected': index === highlightedLink,
                  'menu-row-active': index === highlightedLink && activeColumn === 'details',
                }"
                :tabindex="index === highlightedLink ? 0 : -1"
                @click="trackLinkOpen(link.label, link.url)"
                @focus="handleDetailFocus(index)"
                @pointermove="handleDetailPointerMove(index, $event)"
              />
            </li>
          </ul>
          <div
            v-else
            ref="changelogScroller"
            class="home-changelog"
            :class="{
              'home-changelog-active': activeColumn === 'details',
            }"
            role="region"
            :aria-labelledby="aboutRowId(highlightedAbout)"
            tabindex="0"
            @focus="handleChangelogFocus"
          >
            <ChangelogList />
          </div>
        </div>

        <!-- The Controls column starts level with the Controls row -->
        <div
          v-else-if="controlsShown"
          :id="detailColumnId"
          ref="detailColumn"
          key="controls"
          class="home-column home-detail home-controls-detail"
          :style="{
            '--menu-cascade-rows': sectionIndex('settings') + CONTROLS_INDEX,
          }"
        >
          <ul class="home-row-list home-control-list" :aria-labelledby="settingRowId(CONTROLS_INDEX)">
            <li v-for="(entry, index) in LAYOUTS" :key="entry.layout">
              <LayoutRow
                :label="entry.label"
                :chosen="entry.layout === controlLayout"
                :class="{
                  'menu-row-selected': index === highlightedLayout,
                  'menu-row-active': index === highlightedLayout && activeColumn === 'details',
                }"
                :aria-haspopup="entry.layout === ControlLayout.CUSTOM ? 'dialog' : undefined"
                :tabindex="index === highlightedLayout ? 0 : -1"
                @click="chooseLayout(index)"
                @focus="handleDetailFocus(index)"
                @pointermove="handleDetailPointerMove(index, $event)"
              />
            </li>
          </ul>
        </div>
      </div>
    </div>

    <!-- Read aloud as the Controls column puts a layout in use -->
    <p class="visually-hidden" role="status">{{ controlStatus }}</p>

    <ConfirmDialog
      v-if="resetDialogOpen"
      title="Reset progress?"
      message="Every chamber goes back to not completed, and its figure turns grey again."
      confirm-label="Reset progress"
      @confirm="confirmResetProgress"
      @cancel="closeResetDialog"
    />
    <CustomControlsDialog v-if="controlsDialogOpen" @close="closeControlsDialog" />
  </main>
</template>

<style scoped>
/* The logo clear of the menu below it, and at least the window's height; content taller than the
   window grows it, so the room scrolls with its foot's padding still below */
.home-inner {
  display: flex;
  flex-direction: column;
  gap: 3rem;
  min-height: 100%;
}

/* While a chamber list is open, exactly the window's height, so the menu takes what the logo leaves
   and the list scrolls within it; a window too short for its three rows scrolls the room instead */
.home-inner-fixed {
  height: 100%;
}

.room-title {
  flex: none;
}

/* Three fixed tracks, so the sections stay put when the open section's items (wide enough for the
   longest volume's name beside its ramp) and, widest, Play's chamber map appear beside them. The
   sections' track is wide enough for the longest of them, the development-only Playground. One row
   as tall as the room leaves, which a chamber list fills */
.home-menu {
  --menu-row-gap: 0.25rem;

  display: grid;
  flex: 1 1 auto;
  grid-template-columns: minmax(16.5rem, 1fr) minmax(28rem, 1.7fr) 2.6fr;
  grid-template-rows: minmax(0, 1fr);
  align-items: start;
  min-height: 0;
  column-gap: 3rem;
}

.home-column {
  min-width: 0;
}

.home-sections {
  grid-column: 1;
}

.home-items {
  grid-column: 2;
}

/* A chamber list's column runs down to the room's foot, and its list takes what the cascade leaves */
.home-items-scrolling {
  display: flex;
  flex-direction: column;
  align-self: stretch;
  min-height: 0;
}

.home-detail {
  grid-column: 3;
}

/* Cascade: the open section's first item starts level with the section's own row, pushed down by
   one row and gap for every row above it (the count comes from the template); About's third
   column starts level with the About row it shows, and Controls' with the Controls row */
.home-items,
.home-about-detail,
.home-controls-detail {
  padding-top: calc(var(--menu-cascade-rows, 0) * (var(--menu-row-height) + var(--menu-row-gap)));
}

.home-sections,
.home-row-list {
  display: flex;
  flex-direction: column;
  gap: var(--menu-row-gap);
}

/* An opened section's columns slide out from the sections, showing where they came from */
.home-items,
.home-detail {
  animation: home-column-in 180ms var(--ease-out);
}

@keyframes home-column-in {
  from {
    opacity: 0;
    transform: translateX(-0.75rem);
  }
}

/* A fixed 4:3 frame, so the column keeps its height whichever chamber it shows.
   4:3 fits the wide chambers closely and shows the square one a little smaller */
.home-detail-frame {
  position: relative;
  aspect-ratio: 4 / 3;
}

/* Page and layout rows as wide as the second column's narrowest, so their arrows and lamps stay near the names */
.home-link-list,
.home-control-list {
  max-width: 28rem;
}

/* The changelog: text on the wall beside a thin rule, reaching at most as far down as the longest
   list of pages (the count comes from the template), then it scrolls (with Up and Down once it has
   the keyboard). The padding sets the first release number level with the Changelog row's name */
.home-changelog {
  max-width: 40rem;
  max-height: calc(var(--menu-detail-rows, 1) * (var(--menu-row-height) + var(--menu-row-gap)) - var(--menu-row-gap));
  padding: 0.75rem 1.25rem 0.5rem;
  border-left: 0.25rem solid rgba(var(--color-ink-rgb), 0.14);
  overflow-y: auto;
  scrollbar-color: rgba(var(--color-ink-rgb), 0.35) transparent;
  scrollbar-width: thin;
  scroll-behavior: smooth;
  transition: border-color 90ms ease;
}

/* With the keyboard the rule darkens like a row's bar, and is the focus mark */
.home-changelog-active {
  border-left-color: rgba(var(--color-ink-rgb), 0.5);
}

/* Transparent outline: hidden normally, but high-contrast mode, which paints both rules alike, shows it */
.home-changelog-active:focus-visible {
  outline-color: transparent;
}

@media (prefers-reduced-motion: reduce) {
  .home-changelog {
    scroll-behavior: auto;
  }
}
</style>
