import { test, expect } from './support/fixtures'
import { type Page, type Route } from '@playwright/test'
import { ensureAuthenticated } from './support/auth'
import { PROD } from './support/accounts'
import { sessionState } from './support/session'
import { INITIAL_PX_PER_DAY, scaleReadout } from './support/timeline-zoom'

/**
 * #876 — après `T`, `]` avance d'une période exacte et `[` recule d'une période exacte.
 *
 * `T` (appuyé deux fois : le 2e est celui que le centrage faussait) pose aujourd'hui AU BORD, juste après la colonne des lanes : la vue coïncide alors
 * avec `offsetDays × dayWidth`, la position dont `[` / `]` partent. Avec un centrage de
 * `T`, la vue affichée était à une demi-largeur d'écran de cette position : `T` puis `[`
 * ne reculait que de quelques pixels et `T` puis `]` avançait de plus d'une période.
 *
 * ORACLE : écart de `scrollLeft` avant / après la touche = pas de période en jours × px/jour
 * (30 j × 12 px/j au niveau mois), à 1 px près. Chaque mesure attend l'arrêt du défilement.
 *
 * FIXTURE : listing produits STUBBÉ (motif `sprint-117-period-zoom-no-drift`), étendue de
 * 931 j dont aujourd'hui est le jour 730 : ni `T`, ni la période suivante, ni la précédente
 * n'atteignent une borne du rail (prémisse assertée).
 */

test.use({ storageState: sessionState(PROD) })

const PRODUCTS_LIST_RE = /\/api\/users\/[^/]+\/products(\?.*)?$/
const PRODUCT_ID = '87687687-0000-4000-8000-000000000876'

/** Pas de `[` / `]` au niveau mois (`periodStepDaysForScale`) et échelle d'ouverture. */
const STEP_DAYS = 30
const DAY_WIDTH = INITIAL_PX_PER_DAY
const PERIOD_PX = STEP_DAYS * DAY_WIDTH
const TOLERANCE_PX = 1

function isoDay(offsetDays: number): string {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mm}-${dd}`
}

const event = (n: number, title: string, offsetDays: number) => ({
  id: `87687687-0000-4000-8000-000000000${String(n).padStart(3, '0')}`,
  title,
  type: 'single',
  startDate: isoDay(offsetDays),
  endDate: isoDay(offsetDays),
  productId: PRODUCT_ID,
  color: '#1D4ED8',
  archived: false,
})

const PRODUCTS = [
  {
    id: PRODUCT_ID,
    name: 'S876 Today Produit',
    color: '#1D4ED8',
    category: {
      id: '87687687-0000-4000-8000-000000000999',
      name: 'S876 Today Cat',
      color: '#1D4ED8',
    },
    events: [
      event(1, 'S876 Today A', -600),
      event(2, 'S876 Today B', -300),
      event(3, 'S876 Today C', 70),
    ],
  },
]

async function gotoTimeline(page: Page): Promise<void> {
  await page.setViewportSize({ width: 1600, height: 900 })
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
  await expect(page.getByTestId('timeline-group-head')).toHaveCount(1)
  await expect(page.getByTestId('timeline-zoom-level')).toHaveText(scaleReadout(DAY_WIDTH))
  // Centrage initial sur aujourd'hui posé (#449) : sans lui, la 1re touche partirait de 0.
  await expect.poll(async () => (await settledScroll(page)).scrollLeft).toBeGreaterThan(0)
}

/** Attend l'ARRÊT du défilement (deux lectures égales à 100 ms d'écart), puis le relit. */
async function settledScroll(page: Page): Promise<{ scrollLeft: number; maxScroll: number }> {
  const scroll = page.getByTestId('timeline-scroll')
  let previous = -1
  for (let i = 0; i < 40; i++) {
    const value = await scroll.evaluate((el) => el.scrollLeft)
    if (value === previous) break
    previous = value
    await page.waitForTimeout(100)
  }
  return scroll.evaluate((el) => ({
    scrollLeft: el.scrollLeft,
    maxScroll: el.scrollWidth - el.clientWidth,
  }))
}

async function pressAndSettle(page: Page, key: string) {
  await page.keyboard.press(key)
  return settledScroll(page)
}

test.describe('#876 /timeline — [ et ] après T avancent d’une période exacte', () => {
  for (const [key, sign] of [
    [']', 1],
    ['[', -1],
  ] as const) {
    test(`T puis ${key} : saut d'une période exacte (${sign * PERIOD_PX} px)`, async ({ page }) => {
      await gotoTimeline(page)
      // DEUX appuis : le 1er `T` pose `offsetDays`, dont l'effet écrit déjà le bord. Seul le
      // 2e (`offsetDays` inchangé, donc `scrollToToday` seul) montrait le défaut du centrage.
      await pressAndSettle(page, 't')
      const afterT = await pressAndSettle(page, 't')
      expect(
        afterT.scrollLeft + PERIOD_PX,
        `prémisse : T + une période reste dans le rail (maxScroll ${afterT.maxScroll} px)`,
      ).toBeLessThan(afterT.maxScroll)
      expect(afterT.scrollLeft - PERIOD_PX, 'prémisse : T − une période reste > 0').toBeGreaterThan(
        0,
      )

      const afterKey = await pressAndSettle(page, key)
      const delta = afterKey.scrollLeft - afterT.scrollLeft
      expect(
        Math.abs(delta - sign * PERIOD_PX),
        `T puis ${key} : scrollLeft ${afterT.scrollLeft} → ${afterKey.scrollLeft} px (écart ${delta} px), ` +
          `attendu ${sign * PERIOD_PX} px`,
      ).toBeLessThanOrEqual(TOLERANCE_PX)
    })
  }
})
