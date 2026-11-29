import {existsSync, readFileSync} from 'node:fs'
import {isDeepStrictEqual} from 'node:util'
import type {PositionData} from '@/game/chamber_data'
import {GameEvent} from '@/game/game_event'
import {CHAMBER_FIELDS} from '@/game/rules/chamber_parser'
import {formatChamberProblem} from '@/game/rules/chamber_problem'
import {CompiledChamber, type LinkTarget, NO_ELEMENT, type PlacedKind} from '@/game/rules/compiled_chamber'
import type {ElementDefinition} from '@/game/rules/element_definition'
import {CORE_STEP_EVENTS, ELEMENT_REGISTRY} from '@/game/rules/element_registry'
import {loadChamber, readChamber} from '@/game/rules/load_chamber'
import {CHAMBERS} from '@/services/chamber_catalogue'
import {CHAMBER_HINTS, type HintElement, splitHintText} from '@/services/hint_catalogue'
import {PLAYGROUND_LAYOUTS} from '@/services/playground_catalogue'
import {CHAMBER_FILES, CHAMBERS_DIRECTORY, chamberFileName, listChamberFiles, listPlaygroundFiles, PLAYGROUND_DIRECTORY, PLAYGROUND_FILES, playgroundFileName} from '@scripts/chamber_files'
import {listFixtureChambers} from '@scripts/fixtures/fixtures'
import {CHAMBER_CASES, type ChamberCase, FORMAT_V2_EXAMPLE} from '@scripts/fixtures/format_examples'

// Loads every chamber file the way the game does (every field read, the
// layout checked). Every chamber in src/chambers and every playground chamber in
// src/dev/playground must load without an error. The play order
// (src/services/chamber_catalogue.ts) must give every chamber an id that is a
// whole number of 1 or more, used once, whose file, chamber_<id>.json, holds
// exactly the layout the game loads for it, and the playground list
// (src/services/playground_catalogue.ts) must list every playground file, the
// one at place N being playground_N.json. The hint list
// (src/services/hint_catalogue.ts) must name only chambers in the play order,
// each hint's id used once in its chamber, its lit tile holding its element
// (a box's start tile for a box), its trigger tile inside the chamber, a
// timer hint waiting more than 0 seconds and naming a cancelling event, and
// every name its text writes between braces a move key's or interact's.
// Each case in scripts/fixtures/format_examples.ts must report exactly
// the problems pinned for it. The format 2 example, compiled, must reach
// exactly the pinned links (its link group expanded) and refuse portals for
// good on exactly the pinned walls. Every chamber file, every playground chamber, every fixture
// chamber and the format 2 example, compiled, must answer wall, no portals and no element on
// the ring of tiles just outside its edge. Then checks the element registry
// against the format: every element's field is one the parser accepts and
// is registered once, and every game event has one owner. Prints one line
// per chamber, case, compiled example and registry check, then any problem
// below it, and exits non-zero on any failure

/** What each button's, switch's and receiver's links reach in the compiled format 2 example: its group stands for the door and the linked blocked wall, in that order, the button also turns the arrow, and the receiver switches the emitter */
const EXAMPLE_LINKS: readonly string[] = [
  'button 0: door 0, blockedWall 0, arrow 0',
  'switch 0: door 0, blockedWall 0, exit 0',
  'receiver 0: emitter 0',
]

/** The wall tiles of the compiled format 2 example that refuse portals for good, row by row from the bottom: the emitter (0, 2), the blocked wall in the middle and the receiver (6, 2), which take none on any face, and the top row but its linked tile (3, 4), which can take portals once unblocked */
const EXAMPLE_WALLS_REFUSING_PORTALS: readonly string[] = [
  '(0, 2)',
  '(3, 2)',
  '(6, 2)',
  '(0, 4)',
  '(1, 4)',
  '(2, 4)',
  '(4, 4)',
  '(5, 4)',
  '(6, 4)',
]

/** The registry's element definitions, read through the plain definition type */
const DEFINITIONS: readonly ElementDefinition[] = ELEMENT_REGISTRY

/** The element types the compiled chamber finds by tile, in registry order */
const PLACED_KINDS: readonly PlacedKind[] = ELEMENT_REGISTRY
  .map((definition) => definition.kind)
  .filter((kind): kind is PlacedKind => (kind !== 'wall') && (kind !== 'box'))

/** Wrong answers listed for one chamber before the rest are only counted */
const LISTED_MISMATCHES = 5

/**
 * What loading a chamber file reported, as the check prints it.
 */
type LoadReport = {
  readonly loaded: boolean // Whether it loaded without an error
  readonly problems: readonly string[] // Every problem, one line each
}

/**
 * How many problems, in words.
 * @param count - The number of problems
 * @returns Such as "1 problem" or "3 problems"
 */
function countProblems(count: number): string {
  return (count === 1) ? '1 problem' : `${count} problems`
}

/**
 * Loads a chamber file and lists what it reports.
 * @param data - The file as parsed JSON
 * @returns Whether it loaded, and every problem as the check prints it
 */
function loadAndDescribe(data: unknown): LoadReport {
  const result = loadChamber(data)

  return {
    loaded: result.chamber !== null,
    problems: result.problems.map(formatChamberProblem),
  }
}

/**
 * Loads one of the chamber files the game plays.
 * @param file - Its file name
 * @returns Whether it loaded without an error
 */
function checkChamberFile(file: string): boolean {
  const data = CHAMBER_FILES[file]

  if (data === undefined) {
    console.error(`${file} FAILED: not in the play order (src/services/chamber_catalogue.ts)`)

    return false
  }

  return checkChamberData(file, data)
}

/**
 * Loads one of the playground chambers' files.
 * @param file - Its file name
 * @returns Whether it loaded without an error
 */
function checkPlaygroundFile(file: string): boolean {
  const data = PLAYGROUND_FILES[file]

  if (data === undefined) {
    console.error(`${file} FAILED: not in the playground list (src/services/playground_catalogue.ts)`)

    return false
  }

  return checkChamberData(file, data)
}

/**
 * Reads a chamber file as raw JSON, as it is on disk.
 * @param file - Its file name
 * @param directory - The folder it is in, src/chambers unless given
 * @returns Its contents, or undefined when there is no such file
 */
function readChamberFile(file: string, directory: URL = CHAMBERS_DIRECTORY): unknown {
  const location = new URL(file, directory)

  if (!existsSync(location)) {
    return undefined
  }

  return JSON.parse(readFileSync(location, 'utf8')) as unknown
}

/**
 * Checks the play order against the chamber files: every chamber's id a
 * whole number of 1 or more, used by no earlier chamber, and its file,
 * chamber_<id>.json, holding exactly the layout the game loads for it, since
 * the id names its files and keys its progress, analytics and recorded
 * solution. A chamber file missing from the play order has already failed
 * on its own line.
 * @returns Whether the play order passed
 */
function checkCatalogue(): boolean {
  const problems: string[] = []
  const seenIds = new Set<number>()

  for (const chamber of CHAMBERS) {
    const label = `chamber ${chamber.number} (id ${chamber.id})`

    if (!Number.isInteger(chamber.id) || chamber.id < 1) {
      problems.push(`${label}: its id is not a whole number of 1 or more`)
    } else if (seenIds.has(chamber.id)) {
      problems.push(`${label}: its id is already used by an earlier chamber`)
    } else {
      const file = chamberFileName(chamber.id)
      const contents = readChamberFile(file)

      if (contents === undefined) {
        problems.push(`${label}: src/chambers/${file} doesn't exist`)
      } else if (!isDeepStrictEqual(contents, chamber.data)) {
        problems.push(`${label}: its layout isn't the one in src/chambers/${file}`)
      }
    }

    seenIds.add(chamber.id)
  }

  if (problems.length === 0) {
    console.log(`play order OK: ${CHAMBERS.length} chambers, each id used once and naming the file that holds its layout`)

    return true
  }

  console.error(`play order FAILED: ${countProblems(problems.length)}`)

  for (const problem of problems) {
    console.error(`  ${problem}`)
  }

  return false
}

/**
 * Whether a tile of a chamber holds an element of a kind: a box's start tile
 * for a box, a placed element on the tile for the others.
 * @param chamber - The chamber, compiled
 * @param element - The kind of element
 * @param tile - The tile
 * @returns True when the tile holds one
 */
function holdsElement(chamber: CompiledChamber, element: HintElement, tile: PositionData): boolean {
  if (element === 'box') {
    return chamber.boxStarts.some((start) => (start.x === tile.x) && (start.y === tile.y))
  }

  return chamber.elementAt(element, tile.x, tile.y) !== NO_ELEMENT
}

/**
 * Checks the hint list against the chambers, since a chamber edit can move
 * an element away from its hint's lit tile or shrink the chamber past a
 * trigger tile: every chamber it names in the play order, each hint's id
 * used once in its chamber, its lit tile holding its element, its trigger
 * tile inside the chamber, a timer hint waiting more than 0 seconds and
 * naming a cancelling event, and every name its text writes between braces
 * a move key's or interact's. A chamber that doesn't load has already failed
 * on its own line.
 * @returns Whether the hint list passed
 */
function checkHints(): boolean {
  const problems: string[] = []
  let hintCount = 0
  let chamberCount = 0

  for (const [
    id,
    hints,
  ] of Object.entries(CHAMBER_HINTS)) {
    const chamber = CHAMBERS.find((entry) => String(entry.id) === id)

    if (chamber === undefined) {
      problems.push(`hints of chamber id ${id}: no chamber in the play order has this id`)
      continue
    }

    const loaded = loadChamber(chamber.data)

    if (loaded.chamber === null) {
      continue
    }

    const compiled = new CompiledChamber(loaded.chamber)
    const seenIds = new Set<string>()

    chamberCount++

    for (const hint of hints) {
      const label = `chamber ${chamber.number} (id ${chamber.id}), hint ${hint.id}`
      const trigger = hint.trigger

      hintCount++

      if (seenIds.has(hint.id)) {
        problems.push(`${label}: its id is already used by an earlier hint of the chamber`)
      }

      seenIds.add(hint.id)

      if (!holdsElement(compiled, hint.element, hint.tile)) {
        problems.push(`${label}: its lit tile (${hint.tile.x}, ${hint.tile.y}) holds no ${hint.element}`)
      }

      if (splitHintText(hint.text).some((part) => ('words' in part) && /[{}]/.test(part.words))) {
        problems.push(`${label}: its text has braces that name neither a move key nor interact`)
      }

      if ('seconds' in trigger) {
        if (!(trigger.seconds > 0)) {
          problems.push(`${label}: its timer waits ${trigger.seconds} seconds, not more than 0`)
        }

        if (hint.cancelledBy === undefined) {
          problems.push(`${label}: it is a timer hint with no cancelling event`)
        }
      } else if ((trigger.x < 0) || (trigger.y < 0) || (trigger.x >= compiled.width) || (trigger.y >= compiled.height)) {
        problems.push(`${label}: its trigger tile (${trigger.x}, ${trigger.y}) is outside the ${compiled.width} × ${compiled.height} chamber`)
      }
    }
  }

  if (problems.length === 0) {
    const hintWord = (hintCount === 1) ? 'hint' : 'hints'
    const chamberWord = (chamberCount === 1) ? 'chamber' : 'chambers'

    console.log(`hint list OK: ${hintCount} ${hintWord} in ${chamberCount} ${chamberWord}, each lighting its element and set off inside its chamber`)

    return true
  }

  console.error(`hint list FAILED: ${countProblems(problems.length)}`)

  for (const problem of problems) {
    console.error(`  ${problem}`)
  }

  return false
}

/**
 * Checks the playground list against the playground files: the layout at
 * place N must be exactly the one in playground_N.json, since the number
 * names its file and its address. A playground file missing from the list
 * has already failed on its own line.
 * @returns Whether the playground list passed
 */
function checkPlaygroundList(): boolean {
  const problems: string[] = []

  PLAYGROUND_LAYOUTS.forEach((layout, index) => {
    const file = playgroundFileName(index + 1)
    const contents = readChamberFile(file, PLAYGROUND_DIRECTORY)

    if (contents === undefined) {
      problems.push(`playground ${index + 1}: src/dev/playground/${file} doesn't exist`)
    } else if (!isDeepStrictEqual(contents, layout)) {
      problems.push(`playground ${index + 1}: its layout isn't the one in src/dev/playground/${file}`)
    }
  })

  if (problems.length === 0) {
    console.log(`playground list OK: ${PLAYGROUND_LAYOUTS.length} chambers, each at the place its file's number names`)

    return true
  }

  console.error(`playground list FAILED: ${countProblems(problems.length)}`)

  for (const problem of problems) {
    console.error(`  ${problem}`)
  }

  return false
}

/**
 * Loads a chamber the game plays, a chamber file or a playground chamber.
 * @param file - Its file name
 * @param data - The chamber JSON
 * @returns Whether it loaded without an error
 */
function checkChamberData(file: string, data: unknown): boolean {
  const result = loadAndDescribe(data)
  const summary = (result.problems.length > 0) ? `: ${countProblems(result.problems.length)}` : ''

  if (result.loaded) {
    console.log(`${file} OK${summary}`)
  } else {
    console.error(`${file} FAILED${summary}`)
  }

  for (const problem of result.problems) {
    console.log(`  ${problem}`)
  }

  return result.loaded
}

/**
 * Loads a case and compares what it reports with what is pinned.
 * @param chamberCase - The case
 * @returns Whether it reported exactly the pinned problems
 */
function checkCase(chamberCase: ChamberCase): boolean {
  const reported = loadAndDescribe(chamberCase.data).problems
  const expected = chamberCase.problems

  if (reported.join('\n') === expected.join('\n')) {
    console.log(`case ${chamberCase.name} OK: ${countProblems(reported.length)}, as pinned`)

    return true
  }

  console.error(`case ${chamberCase.name} FAILED: it reports something other than what is pinned`)

  for (const problem of reported.filter((line) => !expected.includes(line))) {
    console.error(`  not pinned: ${problem}`)
  }

  for (const problem of expected.filter((line) => !reported.includes(line))) {
    console.error(`  not reported: ${problem}`)
  }

  if (reported.every((line) => expected.includes(line)) && expected.every((line) => reported.includes(line))) {
    console.error('  the same problems, in another order')
  }

  return false
}

/**
 * Compiles a chamber, read without the layout checks, and asks about every
 * tile on the ring just outside its edge: each must be a wall that takes no
 * portals and holds no element.
 * @param label - What the chamber is, for the report
 * @param data - The chamber file as parsed JSON
 * @returns Whether every tile on the ring answered as it must
 */
function checkOutsideEdge(label: string, data: unknown): boolean {
  const read = readChamber(data)

  if (read.chamber === null) {
    console.error(`outside the edge of ${label} FAILED: it doesn't read: ${read.problems.map((problem) => problem.message).join('; ')}`)

    return false
  }

  const compiled = new CompiledChamber(read.chamber)
  const mismatches: string[] = []
  let tiles = 0

  for (let y = -1; y <= compiled.height; y++) {
    for (let x = -1; x <= compiled.width; x++) {
      if ((x >= 0) && (y >= 0) && (x < compiled.width) && (y < compiled.height)) {
        continue
      }

      tiles++

      if (!compiled.isWall(x, y)) {
        mismatches.push(`(${x}, ${y}) is not a wall`)
      }

      if (compiled.canTakePortals(x, y)) {
        mismatches.push(`(${x}, ${y}) can take portals`)
      }

      for (const kind of PLACED_KINDS) {
        if (compiled.elementAt(kind, x, y) !== NO_ELEMENT) {
          mismatches.push(`(${x}, ${y}) holds ${kind} ${compiled.elementAt(kind, x, y)}`)
        }
      }
    }
  }

  if (mismatches.length === 0) {
    console.log(`outside the edge of ${label} OK: ${tiles} tiles, each a wall that takes no portals and holds no element`)

    return true
  }

  const more = (mismatches.length > LISTED_MISMATCHES) ? `; and ${mismatches.length - LISTED_MISMATCHES} more` : ''

  console.error(`outside the edge of ${label} FAILED: ${mismatches.slice(0, LISTED_MISMATCHES).join('; ')}${more}`)

  return false
}

/**
 * Lists the lines of one list that the other doesn't have, under a label.
 * @param label - What the lines are, such as "not pinned"
 * @param lines - The lines to look through
 * @param other - The lines to look for them in
 */
function printMissing(label: string, lines: readonly string[], other: readonly string[]): void {
  for (const line of lines.filter((candidate) => !other.includes(candidate))) {
    console.error(`  ${label}: ${line}`)
  }
}

/**
 * Compiles the format 2 example and compares its links and the walls that
 * refuse portals for good with what is pinned.
 * @returns Whether both are as pinned
 */
function checkCompiledExample(): boolean {
  const compiled = new CompiledChamber(FORMAT_V2_EXAMPLE)
  const describe = (targets: readonly LinkTarget[]): string => targets.map((target) => `${target.kind} ${target.index}`).join(', ')
  const links = [
    ...(FORMAT_V2_EXAMPLE.buttons ?? []).map((_, index) => `button ${index}: ${describe(compiled.linksOf('button', index))}`),
    ...(FORMAT_V2_EXAMPLE.switches ?? []).map((_, index) => `switch ${index}: ${describe(compiled.linksOf('switch', index))}`),
    ...(FORMAT_V2_EXAMPLE.receivers ?? []).map((_, index) => `receiver ${index}: ${describe(compiled.linksOf('receiver', index))}`),
  ]
  const refusing: string[] = []

  for (let y = 0; y < compiled.height; y++) {
    for (let x = 0; x < compiled.width; x++) {
      if (compiled.isWall(x, y) && (!compiled.canTakePortals(x, y))) {
        refusing.push(`(${x}, ${y})`)
      }
    }
  }

  const linksPinned = links.join('\n') === EXAMPLE_LINKS.join('\n')
  const wallsPinned = refusing.join('\n') === EXAMPLE_WALLS_REFUSING_PORTALS.join('\n')

  if (linksPinned && wallsPinned) {
    console.log(`compiled format_v2_example OK: ${links.length} link lists and ${refusing.length} walls refusing portals, as pinned`)

    return true
  }

  console.error('compiled format_v2_example FAILED: its links or the walls refusing portals differ from what is pinned')
  printMissing('links not pinned', links, EXAMPLE_LINKS)
  printMissing('links not reached', EXAMPLE_LINKS, links)
  printMissing('wall refusing portals, not pinned', refusing, EXAMPLE_WALLS_REFUSING_PORTALS)
  printMissing('wall pinned as refusing portals, but can take them', EXAMPLE_WALLS_REFUSING_PORTALS, refusing)

  return false
}

/**
 * Checks that the parser accepts every element's field.
 * @returns Whether every element's field is in the parser's field list
 */
function checkRegistryFields(): boolean {
  const notAccepted = DEFINITIONS.filter((definition) => !CHAMBER_FIELDS.includes(definition.fileKey))

  if (notAccepted.length === 0) {
    console.log('registry fields OK: the parser accepts every element\'s field')

    return true
  }

  console.error('registry fields FAILED: the parser doesn\'t accept some elements\' fields')

  for (const definition of notAccepted) {
    console.error(`  ${definition.kind}: ${definition.fileKey} is not in the parser's field list`)
  }

  return false
}

/**
 * Checks that no two elements share a field of the chamber file.
 * @returns Whether each element's field is registered once
 */
function checkRegistryElements(): boolean {
  const registered = DEFINITIONS.map((definition) => definition.fileKey)
  const registeredTwice = registered.filter((field, index) => registered.indexOf(field) !== index)

  if (registeredTwice.length === 0) {
    console.log(`registry elements OK: ${registered.length} elements, each field registered once`)

    return true
  }

  console.error('registry elements FAILED: some fields are registered twice')

  for (const field of registeredTwice) {
    console.error(`  registered twice: ${field}`)
  }

  return false
}

/**
 * Checks that each game event is reported by exactly one owner: an element
 * or the core step.
 * @returns Whether every event has one owner
 */
function checkRegistryEvents(): boolean {
  const events = Object.values(GameEvent)
  const wrong: string[] = []

  for (const event of events) {
    const owners = DEFINITIONS.filter((definition) => definition.events.includes(event)).map((definition) => definition.kind)

    if (CORE_STEP_EVENTS.includes(event)) {
      owners.push('the core step')
    }

    if (owners.length === 0) {
      wrong.push(`${event}: no owner`)
    } else if (owners.length > 1) {
      wrong.push(`${event}: ${owners.length} owners (${owners.join(', ')})`)
    }
  }

  if (wrong.length === 0) {
    console.log(`registry events OK: ${events.length} events, one owner each`)

    return true
  }

  console.error('registry events FAILED: some events don\'t have exactly one owner')

  for (const line of wrong) {
    console.error(`  ${line}`)
  }

  return false
}

/**
 * Checks that each element that blocks walking, shots, shooting or rays
 * only while blocked has a blocked flag, which the step reads; without one,
 * the step would never see it block.
 * @returns Whether every such element has a flag
 */
function checkRegistryFlags(): boolean {
  const unflagged = DEFINITIONS.filter((definition) => (definition.defaultBlocked === null) && (
    (definition.blocksWalking === 'whenBlocked') ||
    (definition.blocksShots === 'whenBlocked') ||
    (definition.stopsShootingFrom === 'whenBlocked') ||
    (definition.blocksRays === 'whenBlocked')
  ))

  if (unflagged.length === 0) {
    console.log('registry flags OK: every element that blocks only while blocked has a blocked flag')

    return true
  }

  console.error('registry flags FAILED: some elements block only while blocked but have no blocked flag')

  for (const definition of unflagged) {
    console.error(`  ${definition.kind}`)
  }

  return false
}

/**
 * Checks every chamber file in src/chambers, the play order, the hint list, every playground chamber and their list, every case, the
 * compiled format 2 example, the ring outside every chamber's edge and the
 * element registry.
 * @returns Whether all of them passed
 */
function runAll(): boolean {
  let passed = true

  for (const file of listChamberFiles()) {
    passed = checkChamberFile(file) && passed
  }

  passed = checkCatalogue() && passed
  passed = checkHints() && passed

  for (const file of listPlaygroundFiles()) {
    passed = checkPlaygroundFile(file) && passed
  }

  passed = checkPlaygroundList() && passed

  for (const chamberCase of CHAMBER_CASES) {
    passed = checkCase(chamberCase) && passed
  }

  passed = checkCompiledExample() && passed

  // A chamber file missing from the play order has already failed above
  for (const file of listChamberFiles()) {
    const data = CHAMBER_FILES[file]

    if (data !== undefined) {
      passed = checkOutsideEdge(file, data) && passed
    }
  }

  // A playground file missing from its list has already failed above
  for (const file of listPlaygroundFiles()) {
    const data = PLAYGROUND_FILES[file]

    if (data !== undefined) {
      passed = checkOutsideEdge(file, data) && passed
    }
  }

  for (const fixtureChamber of listFixtureChambers()) {
    passed = checkOutsideEdge(`fixture chamber of ${fixtureChamber.name}`, fixtureChamber.chamber) && passed
  }

  passed = checkOutsideEdge('format_v2_example', FORMAT_V2_EXAMPLE) && passed

  passed = checkRegistryFields() && passed
  passed = checkRegistryElements() && passed
  passed = checkRegistryEvents() && passed
  passed = checkRegistryFlags() && passed

  return passed
}

if (!runAll()) {
  process.exitCode = 1
}
