import { type Page, type Route } from '@playwright/test'
import { expect, test } from './support/fixtures'
import { PROD } from './support/accounts'
import { sessionState } from './support/session'
import { ensureAuthenticated } from './support/auth'
import { neutralizeDevToolingPointerEvents } from './support/dev-tooling'

/**
 * #807 — Les touches + et - sans effet (butées de zoom) sont ANNONCÉES dans la région
 * `aria-live` de la frise. Complète `sprint-807-timeline-noop-announcements.spec.ts`
 * (touche F) avec les deux butées, sur ordinateur en fr.
 *
 * Même modèle que cette spec : produit sans événement stubbé (GET seul) pour que la frise
 * soit montée sur le compte PROD partagé.
 *
 * Le zoom annonce son niveau après un délai : on attend cette annonce avant la pression
 * sans effet, sinon elle écraserait l'annonce de butée (dernière écriture gagnante).
 *
 * CE QUE CETTE SPEC NE PROUVE PAS : la lecture par un vrai lecteur d'écran, ni hors Chromium.
 */

test.use({ storageState: sessionState(PROD), viewport: { width: 1280, height: 900 } })

const PRODUCTS_LIST_RE = /\/api\/users\/[^/]+\/products(\?.*)?$/
const FIRST_NAV_BUDGET = 60_000
const EMPTY_PRODUCT_ID = '3a1f0000-0000-4000-8000-000000000807'
const EMPTY_CATEGORY_ID = '3a1f0000-0000-4000-8000-000000000808'
const MAX_ZOOM_FR = 'Zoom maximal atteint.'
const MIN_ZOOM_FR = 'Zoom minimal atteint.'
const ZOOM_LEVEL_FR = 'Niveau de zoom'
// Plus de crans que la course du zoom : évite une boucle infinie si le bouton ne se désactive pas.
const MAX_PRESSES = 30

async function stubProductWithoutEvent(page: Page): Promise<void> {
  await page.route(PRODUCTS_LIST_RE, async (route: Route) => {
    if (route.request().method() !== 'GET') {
      await route.continue()
      return
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([
        {
          id: EMPTY_PRODUCT_ID,
          name: 'Produit sans événement 807',
          color: '#1D4ED8',
          category: { id: EMPTY_CATEGORY_ID, name: 'Catégorie 807', color: '#1D4ED8' },
          events: [],
        },
      ]),
    })
  })
}

async function openTimeline(page: Page): Promise<void> {
  await neutralizeDevToolingPointerEvents(page)
  await stubProductWithoutEvent(page)
  await ensureAuthenticated(page)
  await page.goto('/fr/timeline', { waitUntil: 'domcontentloaded', timeout: FIRST_NAV_BUDGET })
  await expect(page.getByTestId('timeline-view')).toBeVisible({ timeout: FIRST_NAV_BUDGET })
}

/** Appuie sur `key` jusqu'à la désactivation du bouton de zoom, puis une fois de plus. */
async function pressUntilBoundThenOnceMore(
  page: Page,
  key: '+' | '-',
  buttonTestId: 'timeline-zoom-in' | 'timeline-zoom-out',
): Promise<void> {
  const button = page.getByTestId(buttonTestId)
  const live = page.getByTestId('timeline-live-region')
  let steps = 0
  while (steps < MAX_PRESSES && (await button.isEnabled())) {
    await page.keyboard.press(key)
    steps++
  }
  await expect(button).toBeDisabled()
  // Laisse passer l'annonce différée du dernier cran de zoom.
  if (steps > 0) await expect(live).toContainText(ZOOM_LEVEL_FR)
  await page.keyboard.press(key)
}

test.describe('#807 — annonce vocale des butées de zoom', () => {
  test('pressingPlusAtMaxZoomFillsTheLiveRegion', async ({ page }) => {
    test.setTimeout(120_000)
    await openTimeline(page)
    await pressUntilBoundThenOnceMore(page, '+', 'timeline-zoom-in')
    await expect(page.getByTestId('timeline-live-region')).toHaveText(MAX_ZOOM_FR)
  })

  test('pressingMinusAtMinZoomFillsTheLiveRegion', async ({ page }) => {
    test.setTimeout(120_000)
    await openTimeline(page)
    await pressUntilBoundThenOnceMore(page, '-', 'timeline-zoom-out')
    await expect(page.getByTestId('timeline-live-region')).toHaveText(MIN_ZOOM_FR)
  })
})
