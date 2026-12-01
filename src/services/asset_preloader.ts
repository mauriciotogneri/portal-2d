/**
 * Downloads every audio and image file in src/assets before the first screen
 * opens, but the chamber playlist's streamed tracks (src/assets/audio/music/streamed/).
 * The music, megabytes where every other file is kilobytes, starts once every
 * image has arrived, so the loading screen's own images aren't held up sharing
 * the connection with it. Each audio file is handed to the game's players as a
 * copy in memory: their own requests ask the host for a different encoding, so they would miss the browser
 * cache and download the file again. Images are drawn from CSS, which reads the
 * browser cache these downloads fill, except the chamber sprites, which are
 * handed to the game decoded before the preload resolves. The host keeps the
 * files cached for a year (firebase.json), so later visits read them from disk.
 * A file that fails is skipped and loads on demand later, as it would without
 * the preload; a chamber sprite that fails isn't drawn for the rest of the
 * visit. Once nothing has arrived from any file for a while, every file not yet
 * downloaded fails, so a stalled download can't hold the preload open.
 * Each file that fails is reported to analytics.
 */
import {useAudioFile} from '@/game/audio_sources'
import {useSpriteFile} from '@/game/sprite_sources'
import {preloadScreens} from '@/router'
import {trackAssetFailed} from '@/services/analytics'
import type {AssetFailure, AssetKind} from '@/services/analytics'

/** One file being downloaded. */
interface FileDownload {
  url: string // Address of the file
  name: string // Where the file sits in src/assets, such as images/chamber/box.webp; a build turns a small file into a data URL, whose address names nothing
  size: number | null // Size the server announced; null until it answers, or when it doesn't say
  received: number // Bytes downloaded so far
  answered: boolean // True once the server has answered or the request has failed
  finished: boolean // True once the file has downloaded or failed
}

// Every audio and image file, with its path in the source, found at build time, so a new asset is preloaded without a list to update;
// but the chamber playlist's tracks after its first (src/game/music_playlist.ts), far too large to download before Start, which each download as the one before them plays
const AUDIO_FILES = Object.entries(import.meta.glob<string>([
  '@/assets/audio/**/*',
  '!@/assets/audio/music/streamed/**',
], {
  eager: true,
  import: 'default',
  query: '?url',
}))
const IMAGE_FILES = Object.entries(import.meta.glob<string>('@/assets/images/**/*', {
  eager: true,
  import: 'default',
  query: '?url',
}))

// Where the paths the glob finds start
const ASSETS_FOLDER = '/src/assets/'

// Where the music sits in src/assets, as a download names it
const MUSIC_FOLDER = 'audio/music/'

// Milliseconds the preload waits with nothing arriving from any file before every file not yet downloaded fails;
// measured across all files, so a file that is only waiting its turn behind others is never cut off
const STALL_TIME = 15000

// The font faces index.html requests from Google Fonts; keep the two in step
const FONT_FACES = [
  '300 1rem "Oxanium"',
  '600 1rem "Oxanium"',
  '700 1rem "Oxanium"',
  '400 1rem "Chakra Petch"',
  '500 1rem "Chakra Petch"',
  '600 1rem "Chakra Petch"',
  'italic 400 1rem "Chakra Petch"',
  'italic 600 1rem "Chakra Petch"',
]

/**
 * Works out how much of the preload is done. Stays at 0 until every server has
 * answered, so the total is known up front and the share never moves backwards.
 * @param downloads - Every file being downloaded
 * @returns Share downloaded, from 0 to 1
 */
function downloadedShare(downloads: FileDownload[]): number {
  if (downloads.some((download) => !download.answered)) {
    return 0
  }

  let done = 0
  let total = 0
  for (const download of downloads) {
    if (download.finished) {
      const size = download.size ?? download.received
      done += size
      total += size
    } else if (download.size !== null) {
      // A file of unknown size counts only once it has finished
      done += Math.min(download.received, download.size)
      total += download.size
    }
  }

  return total === 0 ? 0 : done / total
}

/**
 * Starts tracking a file that is about to be downloaded.
 * @param path - The file's path in the source, as the glob found it
 * @param url - Address of the file
 * @returns The file's download, with nothing received yet
 */
function createDownload(path: string, url: string): FileDownload {
  return {
    url: url,
    name: path.startsWith(ASSETS_FOLDER) ? path.slice(ASSETS_FOLDER.length) : path,
    size: null,
    received: 0,
    answered: false,
    finished: false,
  }
}

/**
 * Downloads one file to the end, so the browser cache holds all of it.
 * Never rejects: a file that fails is marked finished and left to load on demand.
 * @param download - The file to download, updated as it arrives
 * @param report - Called whenever the download moves forward
 * @param stalled - Aborted when the preload has stalled, failing the download
 * @returns The whole file, or null if it failed
 */
async function downloadFile(download: FileDownload, report: () => void, stalled: AbortSignal): Promise<Blob | null> {
  let file: Blob | null = null
  try {
    const response = await fetch(download.url, {
      signal: stalled,
    })
    if (response.ok && response.body !== null) {
      const length = Number(response.headers.get('Content-Length'))
      download.size = length > 0 ? length : null
      download.answered = true
      report()

      const reader = response.body.getReader()
      const chunks: Uint8Array<ArrayBuffer>[] = []
      let chunk = await reader.read()
      while (!chunk.done) {
        chunks.push(chunk.value)
        download.received += chunk.value.byteLength
        report()
        chunk = await reader.read()
      }
      file = new Blob(chunks, {
        type: response.headers.get('Content-Type') ?? '',
      })
    }
  } catch (_error) {
    // Offline, blocked or stalled: the file loads on demand later
  }

  download.answered = true
  download.finished = true
  report()
  return file
}

/**
 * Downloads one audio file and hands the game's players a copy of it in memory.
 * A file that fails leaves its players to fetch it when they first play.
 * @param download - The file to download, updated as it arrives
 * @param report - Called whenever the download moves forward
 * @param stalled - Aborted when the preload has stalled, failing the download
 * @returns Why the file can't be used, or null when it can
 */
async function preloadAudio(download: FileDownload, report: () => void, stalled: AbortSignal): Promise<AssetFailure | null> {
  const file = await downloadFile(download, report, stalled)
  if (file === null) {
    return 'download'
  }
  useAudioFile(download.url, URL.createObjectURL(file))
  return null
}

/**
 * Downloads one image, so the browser cache holds it for CSS, and hands it to
 * the game decoded when it is a chamber sprite. A sprite that fails isn't
 * drawn.
 * @param download - The file to download, updated as it arrives
 * @param report - Called whenever the download moves forward
 * @param stalled - Aborted when the preload has stalled, failing the download
 * @returns Why the file can't be used, or null when it can
 */
async function preloadImage(download: FileDownload, report: () => void, stalled: AbortSignal): Promise<AssetFailure | null> {
  const file = await downloadFile(download, report, stalled)
  if (file === null) {
    return 'download'
  }
  return (await useSpriteFile(download.url, file)) ? null : 'refused'
}

/**
 * Waits for the asynchronous Google Fonts stylesheet in index.html to apply so
 * document.fonts.load sees its @font-face rules. Resolves at once when the sheet
 * already applied, failed, isn't present or the preload has stalled.
 * @param stalled - Aborted when the preload has stalled
 * @returns True when the stylesheet is ready, false when it failed or stalled
 */
function waitForFontStylesheet(stalled: AbortSignal): Promise<boolean> {
  const link = document.querySelector<HTMLLinkElement>('link[data-fonts]')
  if (link === null) {
    return Promise.resolve(true)
  }
  if (link.dataset.fontsFailed !== undefined || stalled.aborted) {
    return Promise.resolve(false)
  }
  if (link.media === 'all') {
    return Promise.resolve(true)
  }
  if (link.sheet !== null) {
    link.media = 'all'
    return Promise.resolve(true)
  }

  return new Promise((resolve) => {
    /**
     * Detaches the listeners and resolves the wait.
     * @param ready - Whether the stylesheet applied
     */
    const finish = (ready: boolean): void => {
      link.removeEventListener('load', onLoad)
      link.removeEventListener('error', onFail)
      stalled.removeEventListener('abort', onFail)
      resolve(ready)
    }

    /**
     * Activates the downloaded stylesheet before resolving.
     */
    const onLoad = (): void => {
      link.media = 'all'
      finish(true)
    }

    /**
     * Ends the wait without loading font faces after a failure or stall.
     */
    const onFail = (): void => {
      finish(false)
    }

    link.addEventListener('load', onLoad)
    link.addEventListener('error', onFail)
    stalled.addEventListener('abort', onFail)
  })
}

/**
 * Loads one font face. Never rejects: a face that fails leaves the page on the next font in its stack.
 * @param face - CSS font shorthand naming the face
 */
async function loadFont(face: string): Promise<void> {
  try {
    await document.fonts.load(face)
  } catch (_error) {
    // The next font in the stack stands in
  }
}

/**
 * Waits for the asynchronous font stylesheet, then loads every font face.
 * Skips loading the faces when the stylesheet failed or the preload stalled.
 * @param stalled - Aborted when the preload has stalled
 */
async function loadFonts(stalled: AbortSignal): Promise<void> {
  const ready = await waitForFontStylesheet(stalled)
  if (!ready) {
    return
  }
  await Promise.all(FONT_FACES.map((face) => loadFont(face)))
}

/**
 * Downloads every asset, loads the fonts and preloads the screen bundles.
 * Resolves once each one has loaded, failed or stalled; never rejects. Reports
 * each asset file that fails, once.
 * @param onProgress - Called with the share of the assets downloaded so far, from 0 to 1
 * @returns How many files didn't download or were refused
 */
export async function preloadAssets(onProgress: (share: number) => void): Promise<number> {
  const audioDownloads = AUDIO_FILES.map((file) => createDownload(...file))
  const imageDownloads = IMAGE_FILES.map((file) => createDownload(...file))
  const downloads = [
    ...audioDownloads,
    ...imageDownloads,
  ]

  // Aborted once nothing has arrived from any file for STALL_TIME, failing every download still running or yet to start
  const stall = new AbortController()
  let stallTimer: number | undefined = undefined // Aborts the downloads unless something arrives first

  /**
   * Starts the stall countdown again from now.
   */
  const watchForStall = (): void => {
    window.clearTimeout(stallTimer)
    stallTimer = window.setTimeout(() => {
      stall.abort()
    }, STALL_TIME)
  }

  /**
   * Passes the current share to the caller. Called whenever a download moves
   * forward, so it also restarts the stall countdown.
   */
  const report = (): void => {
    watchForStall()
    onProgress(downloadedShare(downloads))
  }

  // By address: byte-identical files share one, which is listed once per file
  const failedUrls = new Set<string>()

  /**
   * Reports a file that can't be used, the first time its address fails.
   * @param download - The file
   * @param kind - What kind of file it is
   * @param failure - Why it can't be used, or null when it can
   */
  const noteFailure = (download: FileDownload, kind: AssetKind, failure: AssetFailure | null): void => {
    if (failure === null || failedUrls.has(download.url)) {
      return
    }
    failedUrls.add(download.url)
    trackAssetFailed(download.name, kind, failure)
  }

  /**
   * Downloads one audio file and reports it if it can't be used.
   * @param download - The file
   */
  const loadAudio = async (download: FileDownload): Promise<void> => {
    noteFailure(download, 'audio', await preloadAudio(download, report, stall.signal))
  }

  watchForStall()

  // The music waits for the images; the sound effects and the fonts start with them
  const musicDownloads = audioDownloads.filter((download) => download.name.startsWith(MUSIC_FOLDER))
  const effectDownloads = audioDownloads.filter((download) => !musicDownloads.includes(download))
  const imagesLoaded = Promise.all(imageDownloads.map(async (download) => {
    noteFailure(download, 'image', await preloadImage(download, report, stall.signal))
  }))

  await Promise.all([
    ...effectDownloads.map(loadAudio),
    imagesLoaded.then(() => Promise.all(musicDownloads.map(loadAudio))),
    loadFonts(stall.signal),
    preloadScreens(stall.signal),
  ])
  window.clearTimeout(stallTimer)

  return failedUrls.size
}
