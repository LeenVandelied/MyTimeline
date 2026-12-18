import { type Page, type Route } from '@playwright/test'
import { expect, test } from './support/fixtures'
import { SHARED } from './support/accounts'
import { sessionState } from './support/session'
import { ensureAuthenticated } from './support/auth'
import { neutralizeDevToolingPointerEvents } from './support/dev-tooling'

/**
 * #1069 — UNE DURÉE ARCHIVÉE NE DOIT PAS RÉDUIRE LA ZONE TACTILE DE L'ÉVÉNEMENT AU-DESSUS.
 *
 * Fiche produit, paysage (844×390), zoom Mois : deux événements du même produit qui se
 * chevauchent dans le temps passent en rangées 0 et 1 de la même lane (rangées décalées
 * de 31 px, `::before` de 44 px). La zone tactile de l'événement de la rangée 0 est mesurée
 * par `elementFromPoint` dans la colonne commune, une fois avec une durée ACTIVE en rangée 1
 * (référence), une fois avec une durée ARCHIVÉE. Elle ne doit pas être plus petite avec
 * l'archivée : un z-index posé pour rendre la zone de l'archivée entière (#1069) couvrirait
 * le débordement de la rangée du dessus (#837).
 *
 *  - cas 1 : barre active en rangée 0 ;
 *  - cas 2 : pin en rangée 0.
 *
 * Listing produits STUBBÉ, aucune écriture. Mesure au pas de 0,5 px comme `sprint-117`.
 */
const BUDGET = 30_000
const STEP = 0.5
const RANGE = 60
const PRODUCTS_LIST_RE = /\/api\/users\/[^/]+\/products(\?.*)?$/

const UPPER = 'S1069 Rangée 0'
const LOWER = 'S1069 Rangée 1'
const PRODUCT_ID = '10690000-0000-4000-8000-000000000001'
const CAT = { id: '10690000-0000-4000-8000-0000000000c1', name: 'S1069 Cat', color: '#1D4ED8' }

function isoDay(offsetDays: number): string {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mm}-${dd}`
}

function listing(upperType: 'single' | 'duration', lowerArchived: boolean) {
  const ev = (
    i: number,
    title: string,
    type: 'single' | 'duration',
    offset: number,
    days: number,
    archived: boolean,
  ) => ({
    id: `10690000-0000-4000-8000-00000000010${i}`,
    title,
    type,
    startDate: isoDay(offset),
    endDate: isoDay(offset + days),
    productId: PRODUCT_ID,
    color: '#1D4ED8',
    archived,
  })
  return [
    {
      id: PRODUCT_ID,
      name: 'S1069 Prod',
      color: null,
      category: CAT,
      events: [
        ev(1, UPPER, upperType, 20, upperType === 'single' ? 0 : 8, false),
        ev(2, LOWER, 'duration', 20, 8, lowerArchived),
      ],
    },
  ]
}

async function open(page: Page, products: unknown[]): Promise<void> {
  await neutralizeDevToolingPointerEvents(page)
  await page.route(PRODUCTS_LIST_RE, async (route: Route) => {
    if (route.request().method() !== 'GET') {
      await route.continue()
      return
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(products),
    })
  })
  await ensureAuthenticated(page)
  await page.goto(`/fr/products/${PRODUCT_ID}`, { waitUntil: 'domcontentloaded' })
  await page.getByTestId('product-detail-filter-all').click({ timeout: BUDGET })
  await expect(page.getByTestId('timeline-mobile-landscape')).toBeVisible({ timeout: BUDGET })
  await expect(page.getByTestId('timeline-zoom-level')).toHaveText('Mois')
  const upper = page.locator(`[data-testid="timeline-event"][data-event-title="${UPPER}"]`)
  await expect(upper).toHaveCount(1)
  await expect(upper).toBeVisible({ timeout: BUDGET })
  await upper.evaluate((el) =>
    el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }),
  )
}

interface Zone {
  height: number
  lowerBelow: boolean
  xInBoth: boolean
}

/** Zone contiguë qui désigne l'événement du dessus, dans la colonne commune aux deux. */
async function measureUpper(page: Page): Promise<Zone> {
  return page.evaluate(
    ({ upper, lower, step, range }) => {
      const find = (title: string): Element => {
        const el = document.querySelector(
          `[data-testid="timeline-event"][data-event-title="${title}"]`,
        )
        if (!el) throw new Error(`introuvable : ${title}`)
        return el
      }
      const up = find(upper)
      const low = find(lower)
      const u = up.getBoundingClientRect()
      const l = low.getBoundingClientRect()
      // Colonne : 8 px après le bord gauche de la rangée 1 (dans les deux boîtes).
      const x = l.left + 8
      // Pas de `getBoundingClientRect` du bouton pour le centre d'un pin : sa boîte fait 44 px.
      const cy = u.top + u.height / 2
      const hits = (y: number): boolean => {
        const h = document.elementFromPoint(x, y)
        return h !== null && (h === up || up.contains(h))
      }
      let top = cy
      let bottom = cy
      if (hits(cy)) {
        while (top - step >= cy - range && hits(top - step)) top -= step
        while (bottom + step <= cy + range && hits(bottom + step)) bottom += step
      }
      return {
        height: bottom - top + step,
        lowerBelow: l.top + l.height / 2 > cy,
        xInBoth: x > u.left && x < u.right && x > l.left && x < l.right,
      }
    },
    { upper: UPPER, lower: LOWER, step: STEP, range: RANGE },
  )
}

test.describe('#1069 — fiche produit PAYSAGE (844×390) : durée archivée sous un événement actif', () => {
  test.use({ viewport: { width: 844, height: 390 }, storageState: sessionState(SHARED) })

  for (const [kind, label] of [
    ['duration', 'barre active'],
    ['single', 'pin'],
  ] as const) {
    test(`landscape archived duration below a ${label} does not shrink its touch zone`, async ({
      page,
    }) => {
      await open(page, listing(kind, false))
      const reference = await measureUpper(page)
      await page.unrouteAll({ behavior: 'ignoreErrors' })
      await open(page, listing(kind, true))
      const archived = await measureUpper(page)
      console.log(
        `[#1069 ${label} au-dessus] zone avec une durée active dessous=${reference.height}px ; avec une durée archivée dessous=${archived.height}px`,
      )
      // Prémisses : les deux événements se chevauchent, le second est en rangée 1.
      expect(reference.xInBoth, 'colonne commune (référence)').toBe(true)
      expect(archived.xInBoth, 'colonne commune (archivée)').toBe(true)
      expect(reference.lowerBelow, 'rangée 1 sous la rangée 0 (référence)').toBe(true)
      expect(archived.lowerBelow, 'rangée 1 sous la rangée 0 (archivée)').toBe(true)
      expect(reference.height, 'la référence a une zone mesurable').toBeGreaterThan(24)
      expect(
        archived.height,
        `zone du ${label} au-dessus d'une durée archivée`,
      ).toBeGreaterThanOrEqual(reference.height)
    })
  }
})
