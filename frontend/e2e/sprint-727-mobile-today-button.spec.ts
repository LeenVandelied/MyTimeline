import { test, expect } from './support/fixtures'
import { type Locator, type Page } from '@playwright/test'
import { PROD } from './support/accounts'
import { sessionState } from './support/session'
import { ensureAuthenticated } from './support/auth'
import { getUserId, seedCategory, seedProduct, todayIsoDate, unique } from './support/products'
import { revealSeededLane } from './support/timeline-lanes'
import { expectClickableBox } from './support/touch-targets'

/**
 * #727 — bouton « Aujourd'hui » de la frise mobile (portrait et paysage).
 *
 * Après un appui, l'événement du jour ne doit pas être peint sous la colonne sticky
 * des noms de lanes (même oracle que #706 : comparaison de rectangles, le hit-test
 * est aveugle car `.mt-tlm__lane-label` a `pointer-events:none`). La zone d'appui du
 * bouton mesure au moins 44 px.
 *
 * Le bouton se trouve par son rôle et son nom accessible (libellé fr « Aujourd'hui »,
 * clé `common.buttons.today`), comme le bouton de la frise ordinateur.
 *
 * Auth : compte fixe PROD. Viewport posée par `test.use` AVANT `goto`, sinon la
 * variante desktop est montée.
 * PRÉREQUIS RUNTIME : backend Spring + Postgres migré + front Next.
 */

const PORTRAIT = { width: 390, height: 844 }
const LANDSCAPE = { width: 844, height: 520 }
const TODAY_LABEL = /Aujourd.hui/

function todayButton(page: Page): Locator {
  return page.getByRole('button', { name: TODAY_LABEL })
}

async function seedAndOpen(
  page: Page,
  variant: 'portrait' | 'landscape',
): Promise<{ eventTitle: string; category: string }> {
  await ensureAuthenticated(page)

  const userId = await getUserId(page)
  const productName = unique('TL Today')
  const cat = await seedCategory(page, unique('TL Today Cat'))
  await seedProduct(page, {
    userId,
    name: productName,
    categoryId: cat.id,
    eventDate: todayIsoDate(),
  })

  await page.goto('/fr/timeline', { waitUntil: 'domcontentloaded' })
  await expect(page.getByTestId('timeline-screen')).toBeVisible()
  await expect(page.getByTestId(`timeline-mobile-${variant}`)).toBeVisible()
  return { eventTitle: productName, category: cat.name }
}

/** Fait défiler la frise loin de la date du jour (extrême droit de la piste). */
async function scrollAwayFromToday(page: Page): Promise<number> {
  const scroll = page.getByTestId('timeline-scroll')
  await scroll.evaluate((el) => {
    el.scrollTo({ left: el.scrollWidth, behavior: 'instant' })
  })
  await expect.poll(() => scroll.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0)
  return scroll.evaluate((el) => el.scrollLeft)
}

async function expectTodayEventClearOfStickyColumn(
  page: Page,
  variant: 'portrait' | 'landscape',
): Promise<void> {
  const { eventTitle, category } = await seedAndOpen(page, variant)
  await revealSeededLane(page, { category })

  const awayLeft = await scrollAwayFromToday(page)

  const button = todayButton(page)
  await expect(
    button,
    'le bouton « Aujourd’hui » doit exister dans la barre d’outils',
  ).toBeVisible()
  await button.click()

  // Condition, pas délai : la frise s'est bien déplacée depuis la position éloignée.
  await expect
    .poll(() => page.getByTestId('timeline-scroll').evaluate((el) => el.scrollLeft))
    .not.toBe(awayLeft)

  const evt = page.locator(`[data-testid="timeline-event"][data-event-title="${eventTitle}"]`)
  await expect(evt).toHaveCount(1)
  const geo = await evt.evaluate((el) => {
    const lane = el.closest('.mt-tlm__lane') as HTMLElement
    const label = lane.querySelector('.mt-tlm__lane-label') as HTMLElement
    const scroll = el.closest('.mt-tlm__scroll') as HTMLElement
    return {
      eventLeft: el.getBoundingClientRect().left,
      eventRight: el.getBoundingClientRect().right,
      labelRight: label.getBoundingClientRect().right,
      scrollRight: scroll.getBoundingClientRect().right,
    }
  })
  expect(
    geo.eventLeft,
    `l'événement du jour (left=${geo.eventLeft}) doit commencer au bord droit de la colonne sticky (right=${geo.labelRight}) ou après`,
  ).toBeGreaterThanOrEqual(geo.labelRight - 0.5)
  expect(
    geo.eventRight,
    "l'événement du jour doit rester dans la zone visible",
  ).toBeLessThanOrEqual(geo.scrollRight + 0.5)
}

test.describe('#727 — bouton Aujourd’hui mobile (portrait)', () => {
  test.use({ storageState: sessionState(PROD), viewport: PORTRAIT })

  test('portrait: event of today is not under the sticky column after today press', async ({
    page,
  }) => {
    await expectTodayEventClearOfStickyColumn(page, 'portrait')
  })
})

test.describe('#727 — bouton Aujourd’hui mobile (paysage)', () => {
  test.use({ storageState: sessionState(PROD), viewport: LANDSCAPE })

  test('landscape: event of today is not under the sticky column after today press', async ({
    page,
  }) => {
    await expectTodayEventClearOfStickyColumn(page, 'landscape')
  })
})

test.describe('#727 — bouton Aujourd’hui mobile (cible tactile)', () => {
  test.use({ storageState: sessionState(PROD), viewport: PORTRAIT })

  test('today button touch target is at least 44px in portrait and landscape', async ({ page }) => {
    await seedAndOpen(page, 'portrait')
    await expectClickableBox('bouton Aujourd’hui (portrait)', todayButton(page), {
      tag: 'sprint-727',
    })

    await page.setViewportSize(LANDSCAPE)
    await expect(page.getByTestId('timeline-mobile-landscape')).toBeVisible()
    await expectClickableBox('bouton Aujourd’hui (paysage)', todayButton(page), {
      tag: 'sprint-727',
    })
  })
})
