import type { APIResponse, Page, Route } from '@playwright/test'

/**
 * #890 — Porte sur le chunk JavaScript CLIENT d'une page, reconnu par son CONTENU.
 *
 * Avant #890, les specs de squelettes (`sprint-90-first-contact`, `sprint-106-product-detail`)
 * reconnaissaient ce chunk à son CHEMIN webpack (`/_next/static/chunks/app/…/page-<hash>.js`).
 * Sous Turbopack (`next build` sans `--webpack`), les chunks sont plats et nommés par hash
 * (`/_next/static/chunks/<hash>.js`) : l'expression ne matchait plus rien, la porte ne
 * s'armait jamais et les specs attendaient `held` jusqu'au timeout.
 *
 * Le chunk propre à la page se reconnaît désormais à un MARQUEUR : un `data-testid` rendu par
 * la page et absent de son `loading.tsx` comme des layouts (mesuré sur la table
 * `entryJSFiles` du manifeste client, Sprint 120). Indépendant du bundler et du mode
 * (`next dev` comme `next build`).
 *
 * ⚠ Le chunk `loading` du même segment ne doit PAS contenir le marqueur : c'est lui qui doit
 * arriver pour peindre le fallback. Si un marqueur migre un jour dans un composant partagé
 * avec le `loading`, le squelette ne se peint plus et la spec rougit (pas de faux vert).
 */
export const PAGE_CHUNK_MARKERS = {
  dashboard: 'dashboard-product-list',
  timeline: 'timeline-screen',
  products: 'products-page',
  settings: 'settings-page',
  productDetail: 'product-detail-page',
} as const

export type PageChunkMarker = (typeof PAGE_CHUNK_MARKERS)[keyof typeof PAGE_CHUNK_MARKERS]

export interface ChunkGate {
  /** Résolue quand un chunk portant le marqueur a été intercepté et retenu. */
  held: Promise<void>
  /** Libère le(s) chunk(s) retenu(s). Idempotent. */
  release: () => void
}

const JS_CHUNK_PATH_RE = /\/_next\/static\/chunks\/.+\.js$/

/** En-têtes à ne pas recopier : le corps rendu est déjà décodé et sa longueur change. */
const DROPPED_HEADERS = new Set(['content-encoding', 'content-length', 'transfer-encoding'])

const READ_ATTEMPTS = 3

/** Une erreur de route sur une page fermée est attendue ; sur une page vivante, elle remonte. */
function ignoreIfPageClosed(page: Page): (error: unknown) => void {
  return (error) => {
    if (!page.isClosed()) throw error
  }
}

/**
 * Retient tout chunk JS dont le contenu porte `marker` (entre guillemets) tant que
 * `release()` n'est pas appelé. Les autres chunks passent, après lecture. `armed` permet de
 * n'armer la porte qu'à partir d'un moment donné (les chunks chargés avant passent).
 */
export async function gatePageChunk(
  page: Page,
  marker: PageChunkMarker,
  armed: () => boolean = () => true,
): Promise<ChunkGate> {
  let release: () => void = () => {}
  const opened = new Promise<void>((resolve) => {
    release = resolve
  })
  let markHeld: () => void = () => {}
  const held = new Promise<void>((resolve) => {
    markHeld = resolve
  })
  const markerRe = new RegExp(`["'\`]${marker}["'\`]`)

  await page.route(
    (url) => JS_CHUNK_PATH_RE.test(url.pathname),
    async (route: Route) => {
      if (!armed()) {
        await route.continue()
        return
      }
      // `fetch()` puis `text()` peuvent lever « Response has been disposed » quand le contexte
      // est libéré pendant la lecture. On relit alors le chunk (la porte reste efficace tant
      // que la page vit), puis on laisse le navigateur le charger lui-même.
      let response: APIResponse | undefined
      let body = ''
      let lastError: unknown
      for (let attempt = 0; attempt < READ_ATTEMPTS && !response; attempt++) {
        if (page.isClosed()) return
        try {
          const fetched = await route.fetch()
          body = await fetched.text()
          response = fetched
        } catch (error) {
          lastError = error
        }
      }
      if (!response) {
        // Sans trace, un dépassement de délai de `gate.held` ne dit pas que la porte a décroché.
        console.warn(
          `[page-chunk-gate] lecture impossible après ${READ_ATTEMPTS} essais, chunk laissé passer : ` +
            `${route.request().url()} (${String(lastError)})`,
        )
        await route.continue().catch(ignoreIfPageClosed(page))
        return
      }
      if (markerRe.test(body)) {
        markHeld()
        await opened
      }
      const headers = Object.fromEntries(
        Object.entries(response.headers()).filter(([k]) => !DROPPED_HEADERS.has(k.toLowerCase())),
      )
      // Playwright 1.61 (Chromium) avale les erreurs de protocole d'une requête annulée par une
      // navigation (`catchDisallowedErrors`) : `fulfill` ne lève pas dans ce cas. Seule une page
      // fermée (cible fermée) lève, d'où la garde.
      await route
        .fulfill({ status: response.status(), headers, body })
        .catch(ignoreIfPageClosed(page))
    },
  )
  return { held, release: () => release() }
}
