/**
 * Application routes.
 * History mode — firebase.json rewrites all paths to /index.html.
 * The home and chamber screens and the chamber lists are loaded on demand so
 * the loading screen mounts without waiting for them, then preloaded while the
 * loading bar runs (preloadScreens).
 */
import {createRouter, createWebHistory, isNavigationFailure} from 'vue-router'
import type {RouteComponent, RouteLocationNormalized} from 'vue-router'
import {isTouchFirst} from '@/services/device'
import {rememberFirstEntry} from '@/services/page_history'

/** A dynamically imported Vue screen module. */
type ScreenModule = {
  default: RouteComponent
}

const GAME_TITLE = 'Portal 2D' // The page title on every screen but a chamber's, and the end of a chamber's
const RELOAD_STORAGE_KEY = 'portal-2d.screen-reload' // Kept in this tab's sessionStorage from a reload for a screen that failed to load until a navigation works, so the page reloads once
const titlesByRoute = new WeakMap<RouteLocationNormalized, string>() // Resolved tab title for each chamber navigation, read in afterEach
const failedLoads = new WeakSet<object>() // Errors thrown by a file the router loads on demand, the only errors a reload can help with

let startPressed = false // Whether the player has pressed Start, after which a navigation that fails leaves the page blank

/**
 * Marks an error thrown by a file the router loads on demand, so the error
 * handler can tell it from any other error, then passes it on.
 * @param error - What loading the file threw
 * @returns Never: the error is thrown again
 */
function noteLoadFailure(error: unknown): never {
  if (typeof error === 'object' && error !== null) {
    failedLoads.add(error)
  }
  throw error
}

/**
 * Whether an error came from a file the router loads on demand.
 * @param error - The error the router reported
 * @returns True when loading such a file threw it
 */
function isLoadFailure(error: unknown): boolean {
  return typeof error === 'object' && error !== null && failedLoads.has(error)
}

/**
 * Loads the home screen's bundle on demand.
 * @returns The home screen component module
 */
function loadHomeScreen(): Promise<ScreenModule> {
  return import('@/components/screens/home_screen.vue').catch(noteLoadFailure)
}

/**
 * Loads the chamber screen's bundle on demand.
 * @returns The chamber screen component module
 */
function loadChamberScreen(): Promise<ScreenModule> {
  return import('@/components/screens/chamber_screen.vue').catch(noteLoadFailure)
}

/**
 * Looks up a campaign chamber's name by its number, loading the catalogue on demand.
 * @param chamberNumber - Chamber number, counted from 1
 * @returns The chamber's name, or undefined when no chamber has that number
 */
async function findChamberName(chamberNumber: number): Promise<string | undefined> {
  const catalogue = await import('@/services/chamber_catalogue').catch(noteLoadFailure)
  return catalogue.findChamber(chamberNumber)?.name
}

/**
 * Looks up a playground chamber's name by its number, loading the playground list on demand.
 * @param playgroundNumber - Playground chamber number, counted from 1
 * @returns The chamber's name, or undefined when no chamber has that number
 */
async function findPlaygroundChamberName(playgroundNumber: number): Promise<string | undefined> {
  const playground = await import('@/services/playground').catch(noteLoadFailure)
  return playground.findPlaygroundChamber(playgroundNumber)?.name
}

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: loadHomeScreen,
    },
    {
      path: '/chamber/:number(\\d+)',
      name: 'chamber',
      component: loadChamberScreen,
      props: (route) => ({
        list: 'campaign' as const,
        chamberNumber: Number(route.params.number),
      }),
      // An address for a chamber that does not exist falls back to the chamber list
      beforeEnter: async (to) => (await findChamberName(Number(to.params.number)) === undefined ? {
        name: 'home',
      } : true),
    },
    // The playground chambers, outside the campaign; in production builds this address is the only
    // way in, as the home menu lists them in development only
    {
      path: '/playground/:number(\\d+)',
      name: 'playground',
      component: loadChamberScreen,
      props: (route) => ({
        list: 'playground' as const,
        chamberNumber: Number(route.params.number),
      }),
      beforeEnter: async (to) => (await findPlaygroundChamberName(Number(to.params.number)) === undefined ? {
        name: 'home',
      } : true),
    },
    // Development only: the editor, for sketching chambers; production builds leave it out, so its
    // address goes home, and its code never ships
    ...(import.meta.env.DEV ? [
      {
        path: '/editor',
        name: 'editor',
        component: () => import('@/components/screens/editor_screen.vue').catch(noteLoadFailure),
      },
    ] : []),
    {
      path: '/:pathMatch(.*)*',
      redirect: {
        name: 'home',
      },
    },
  ],
})

// The router's history has numbered the entry this page load starts on
rememberFirstEntry(router.options.history.state)

/**
 * Downloads the home and chamber screen bundles during the loading screen so
 * pressing Start opens them without waiting. Never rejects, and stops waiting
 * once the stall signal aborts so a stalled bundle can't keep Start from
 * appearing: a bundle that failed is requested again when its route opens, one
 * still downloading is waited for, and the page reloads once when it still
 * won't load (claimReload).
 * @param stalled - Aborted when the preload has stalled
 */
export function preloadScreens(stalled: AbortSignal): Promise<void> {
  if (stalled.aborted) {
    return Promise.resolve()
  }
  const downloads = Promise.all([
    loadHomeScreen().catch(() => undefined),
    loadChamberScreen().catch(() => undefined),
  ])
  return new Promise((resolve) => {
    /**
     * Stops waiting once every bundle settles or the preload stalls.
     */
    const finish = (): void => {
      stalled.removeEventListener('abort', finish)
      resolve()
    }
    stalled.addEventListener('abort', finish)
    void downloads.then(finish)
  })
}

/**
 * Re-runs the initial navigation when it failed or hasn't settled during the
 * loading screen, so pressing Start retries the route's bundle instead of
 * mounting an empty view. Called when the player presses Start: from then on a
 * navigation whose screen fails to load reloads the page once (claimReload).
 */
export function retryInitialNavigation(): void {
  startPressed = true
  if (router.currentRoute.value.matched.length === 0) {
    void router.replace(router.options.history.location).catch(() => undefined)
  }
}

/**
 * Notes in this tab's session storage that the page reloads for a screen that
 * failed to load, unless it already did since the last navigation that worked.
 * @returns True when the page may reload
 */
function claimReload(): boolean {
  try {
    if (sessionStorage.getItem(RELOAD_STORAGE_KEY) !== null) {
      return false
    }
    sessionStorage.setItem(RELOAD_STORAGE_KEY, '1')
    return true
  } catch (_error) {
    // Storage blocked: without the note the reload could repeat, so the page stays as it is
    return false
  }
}

/**
 * Forgets a reload for a screen that failed to load, so a later failure may reload again.
 */
function forgetReload(): void {
  try {
    sessionStorage.removeItem(RELOAD_STORAGE_KEY)
  } catch (_error) {
    // Storage blocked: nothing was noted
  }
}

// A screen whose file won't load leaves the page blank once Start is pressed, and some browsers keep
// the failure, so asking again can't help: the page reloads instead, once until a navigation works;
// any other error is only logged
router.onError((error) => {
  console.error(error)
  if (startPressed && isLoadFailure(error) && claimReload()) {
    window.location.reload()
  }
})

// A navigation that works ends the reload, so a later failure may reload again
router.afterEach((_, __, failure) => {
  if (!isNavigationFailure(failure)) {
    forgetReload()
  }
})

/**
 * The page title for a route: a chamber's name before the game's, so a tab
 * cut short still shows which chamber it is, and the game's alone elsewhere.
 * @param route - The route arrived at
 * @returns The title
 */
async function pageTitle(route: RouteLocationNormalized): Promise<string> {
  const chamberNumber = Number(route.params.number)
  const name = route.name === 'chamber'
    ? await findChamberName(chamberNumber)
    : route.name === 'playground' ? await findPlaygroundChamberName(chamberNumber) : undefined
  return name === undefined ? GAME_TITLE : `${name} · ${GAME_TITLE}`
}

// Resolves a chamber's tab title before navigation finishes so afterEach can apply it synchronously
router.beforeResolve(async (to) => {
  if (isTouchFirst || (to.name !== 'chamber' && to.name !== 'playground')) {
    return
  }
  titlesByRoute.set(to, await pageTitle(to))
})

// Each arrival names its page in the tab; a navigation that was stopped, such as a cancelled exit
// from a chamber, keeps the title of the page still shown, and the desktop-only notice keeps the game's
router.afterEach((to, _, failure) => {
  if (isNavigationFailure(failure) || isTouchFirst) {
    return
  }
  document.title = titlesByRoute.get(to) ?? GAME_TITLE
})

export default router
