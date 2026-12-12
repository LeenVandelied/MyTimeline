import { type Page, type Route } from '@playwright/test'
import { expect, test } from './support/fixtures'
import { PROD } from './support/accounts'
import { sessionState } from './support/session'
import { ensureAuthenticated } from './support/auth'
import { neutralizeDevToolingPointerEvents } from './support/dev-tooling'

/**
 * #807 — La touche F sans événement affiché est ANNONCÉE dans la région `aria-live` de la
 * frise (avant : silence total, ce qui pénalise les lecteurs d'écran).
 *
 * État « un compte sans événement » : le compte PROD est partagé avec d'autres specs, on
 * stubbe donc le listing produits (GET seul) avec un produit SANS événement, motif de
 * `timeline.spec.ts#stubProductsList`. Un produit est nécessaire : sans produit, l'écran
 * rend `timeline-empty` et la frise (donc la région d'annonces) n'est pas montée.
 *
 * Contrepartie : la région est vide au chargement (pas d'annonce parasite) et la touche T,
 * qui agit, ne produit aucune annonce d'impossibilité.
 *
 * CE QUE CETTE SPEC NE PROUVE PAS : la lecture par un vrai lecteur d'écran, ni hors Chromium.
 */

test.use({ storageState: sessionState(PROD), viewport: { width: 1280, height: 900 } })

const PRODUCTS_LIST_RE = /\/api\/users\/[^/]+\/products(\?.*)?$/
const FIRST_NAV_BUDGET = 60_000
const EMPTY_PRODUCT_ID = '3a1f0000-0000-4000-8000-000000000807'
const EMPTY_CATEGORY_ID = '3a1f0000-0000-4000-8000-000000000808'
const NOTHING_TO_FIT_FR = 'Aucun événement affiché : rien à recadrer.'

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

test.describe('#807 — annonce vocale des touches sans effet', () => {
  test('pressingFOnAnEmptyTimelineFillsTheLiveRegion', async ({ page }) => {
    test.setTimeout(120_000)
    await neutralizeDevToolingPointerEvents(page)
    await stubProductWithoutEvent(page)
    await ensureAuthenticated(page)
    await page.goto('/fr/timeline', { waitUntil: 'domcontentloaded', timeout: FIRST_NAV_BUDGET })
    await expect(page.getByTestId('timeline-view')).toBeVisible({ timeout: FIRST_NAV_BUDGET })

    const live = page.getByTestId('timeline-live-region')
    await expect(live).toHaveAttribute('aria-live', 'polite')
    await expect(live, 'aucune annonce parasite au chargement').toHaveText('')

    // Contrepartie : une touche qui agit (T, « aujourd'hui ») n'annonce aucune impossibilité.
    await page.keyboard.press('t')
    await expect(live).not.toHaveText(NOTHING_TO_FIT_FR)

    await page.keyboard.press('f')
    await expect(live).toHaveText(NOTHING_TO_FIT_FR)
  })
})
