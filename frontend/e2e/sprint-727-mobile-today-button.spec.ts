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
  opts: { farFutureEvent?: boolean } = {},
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
  if (opts.farFutureEvent) {
    // Élargit la plage de défilement de la frise (données, pas code de production).
    const far = new Date()
    far.setFullYear(far.getFullYear() + 2)
    await seedProduct(page, {
      userId,
      name: unique('TL Far'),
      categoryId: cat.id,
      eventDate: far.toISOString().slice(0, 10),
    })
  }

  await page.goto('/fr/timeline', { waitUntil: 'domcontentloaded' })
  await expect(page.getByTestId('timeline-screen')).toBeVisible()
  await expect(page.getByTestId(`timeline-mobile-${variant}`)).toBeVisible()
  return { eventTitle: productName, category: cat.name }
}

/** Mesure l'événement du jour contre la colonne sticky et la zone visible (rectangles). */
function measureTodayEvent(evt: Locator) {
  return evt.evaluate((el) => {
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
}

/**
 * Fait défiler la frise vers la droite jusqu'à ce que l'événement du jour passe sous la
 * colonne sticky. Un événement posé loin dans le futur (données du test) élargit la plage,
 * sinon le défilement maximal en paysage ne suffit pas à le cacher.
 */
async function scrollTodayEventUnderStickyColumn(page: Page, evt: Locator): Promise<void> {
  const scroll = page.getByTestId('timeline-scroll')
  const before = await measureTodayEvent(evt)
  const delta = before.eventRight - before.labelRight + 24
  await scroll.evaluate((el, d) => {
    el.scrollTo({ left: el.scrollLeft + d, behavior: 'instant' })
  }, delta)
  await expect
    .poll(async () => (await measureTodayEvent(evt)).eventRight, {
      message: "précondition : l'événement du jour doit être caché sous la colonne sticky",
    })
    .toBeLessThanOrEqual(before.labelRight + 0.5)
  const hidden = await measureTodayEvent(evt)
  console.log(
    `[#727] précondition : événement du jour left=${hidden.eventLeft} right=${hidden.eventRight}, colonne sticky right=${hidden.labelRight}, zone visible right=${hidden.scrollRight}`,
  )
}

async function expectTodayEventClearOfStickyColumn(
  page: Page,
  variant: 'portrait' | 'landscape',
): Promise<void> {
  const { eventTitle, category } = await seedAndOpen(page, variant, { farFutureEvent: true })
  await revealSeededLane(page, { category })

  const evt = page.locator(`[data-testid="timeline-event"][data-event-title="${eventTitle}"]`)
  await expect(evt).toHaveCount(1)
  await scrollTodayEventUnderStickyColumn(page, evt)

  const button = todayButton(page)
  await expect(
    button,
    'le bouton « Aujourd’hui » doit exister dans la barre d’outils',
  ).toBeVisible()
  await button.click()

  // Vérification de la phrase : l'événement du jour réapparaît à droite de la colonne, dans la zone visible.
  await expect
    .poll(
      async () => {
        const g = await measureTodayEvent(evt)
        return g.eventLeft - g.labelRight
      },
      {
        timeout: 3000,
        message:
          "l'événement du jour doit commencer au bord droit de la colonne sticky (écart left - labelRight) ou après",
      },
    )
    .toBeGreaterThanOrEqual(-0.5)
  const geo = await measureTodayEvent(evt)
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
