import { test, expect } from './support/fixtures'
import { type Page, type Route } from '@playwright/test'
import { ensureAuthenticated } from './support/auth'
import { PROD } from './support/accounts'
import { sessionState } from './support/session'
import { LABEL_MAX_WIDTH_PX } from '../src/components/timeline/label-reserve'

/**
 * #874 — UN TITRE EN MINUSCULES DE 31 CARACTÈRES CONTRE SA PLACE RÉSERVÉE, SOUS LINUX.
 *
 * L'estimation de largeur (`label-reserve.ts`, 6,3 px par caractère) a été calibrée sur un
 * rendu macOS. Sous Linux la chasse de la police des libellés est plus large : un titre de
 * 31 caractères mesure environ 205 px pour 196 px réservés (`ceil(31 × 6,3)`) et risque
 * d'être coupé par des points de suspension alors qu'il tient dans 240 px.
 *
 * Cette spec mesure ce titre dans un vrai navigateur, avec la police réellement appliquée
 * (jsdom ne mesure aucun texte) :
 *  1. le libellé n'est pas coupé par une ellipse ;
 *  2. la largeur naturelle mesurée est consignée à côté de la largeur réservée, et ne la
 *     dépasse pas.
 *
 * Elle ne rougit que sous le rendu Linux (CI, conteneur Playwright). Aucune écriture sur le
 * compte : listing STUBBÉ.
 */

test.use({ storageState: sessionState(PROD) })

const PRODUCTS_LIST_RE = /\/api\/users\/[^/]+\/products(\?.*)?$/

/** Titre en minuscules de 31 caractères. */
const TITLE = 'renouvellement assurance maison'

function isoDay(offsetDays: number): string {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mm}-${dd}`
}

const uuid = (prefix: string, n: number) =>
  `${prefix}-0000-4000-8000-${String(n).padStart(12, '0')}`

const CATEGORY = { id: uuid('874a0874', 1), name: 'S874 Largeur', color: '#1D4ED8' }
const PRODUCT_ID = uuid('874b0874', 1)

const PRODUCTS = [
  {
    id: PRODUCT_ID,
    name: 'S874 Lane 01',
    color: null,
    category: CATEGORY,
    events: [
      {
        id: uuid('874c0874', 1),
        title: TITLE,
        type: 'single',
        startDate: isoDay(2),
        endDate: isoDay(2),
        productId: PRODUCT_ID,
        color: CATEGORY.color,
        archived: false,
      },
    ],
  },
]

async function openTimeline(page: Page): Promise<void> {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.route(PRODUCTS_LIST_RE, async (route: Route) => {
    if (route.request().method() !== 'GET') {
      await route.continue()
      return
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(PRODUCTS),
    })
  })
  await ensureAuthenticated(page)
  await page.goto('/fr/timeline', { waitUntil: 'domcontentloaded' })
  await expect(page.getByTestId('timeline-view')).toHaveAttribute('data-layout', 'screen')
  await expect(page.getByTestId('timeline-resource-row')).toHaveCount(PRODUCTS.length)
  await expect(page.getByTestId('timeline-event')).toHaveCount(PRODUCTS.length, {
    timeout: 15_000,
  })
  await page.evaluate(() => document.fonts.ready)
}

type LabelReading = {
  /** Largeur réservée au libellé (`--mt-label-max`, calculée par l'estimation). */
  reservedPx: number
  /** Largeur naturelle du libellé, sans plafond. */
  naturalPx: number
  /** Texte coupé par l'ellipse dans le rendu réel. */
  clipped: boolean
}

/** Relève le libellé de pin du titre, dans la police réellement rendue. */
async function readLabel(page: Page): Promise<LabelReading> {
  return page.getByTestId('timeline-scroll').evaluate((el, title) => {
    const pill = el.querySelector(`[data-testid="timeline-event"][data-event-title="${title}"]`)
    const label = pill?.querySelector<HTMLElement>('.mt-evt-pin__label')
    if (!label) throw new Error(`libellé de pin « ${title} » introuvable`)
    const reservedPx = parseFloat(getComputedStyle(label).maxWidth)
    const clipped = label.scrollWidth > label.clientWidth
    // Largeur naturelle : plafond levé le temps de la lecture, puis restitué.
    const previous = label.style.maxWidth
    label.style.maxWidth = 'none'
    const naturalPx = label.getBoundingClientRect().width
    label.style.maxWidth = previous
    return { reservedPx, naturalPx, clipped }
  }, TITLE)
}

test.describe('#874 titre de 31 caractères en minuscules contre sa place réservée', () => {
  test('a 31-character lowercase title is not clipped by an ellipsis', async ({ page }) => {
    expect(Array.from(TITLE).length).toBe(31)
    await openTimeline(page)
    const r = await readLabel(page)
    // Prémisse : le titre tient dans 240 px, donc une coupure vient de l'estimation.
    expect(r.naturalPx).toBeLessThanOrEqual(LABEL_MAX_WIDTH_PX)
    expect(
      r.clipped,
      `« ${TITLE} » (${r.naturalPx} px) coupé pour ${r.reservedPx} px réservés`,
    ).toBe(false)
  })

  test('measures and logs the natural width of a 31-character lowercase title against the reserved width', async ({
    page,
  }) => {
    await openTimeline(page)
    const r = await readLabel(page)
    console.log(
      `[#874] « ${TITLE} » : mesuré ${r.naturalPx.toFixed(1)} px, réservé ${r.reservedPx} px`,
    )
    expect(
      r.naturalPx,
      `« ${TITLE} » mesuré ${r.naturalPx} px pour ${r.reservedPx} px réservés`,
    ).toBeLessThanOrEqual(r.reservedPx)
  })
})
