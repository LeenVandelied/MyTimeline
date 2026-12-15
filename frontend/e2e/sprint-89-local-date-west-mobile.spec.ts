import type { Page } from '@playwright/test'
import { test, expect } from './support/fixtures'
import { PROD } from './support/accounts'
import { sessionState } from './support/session'
import { ensureAuthenticated } from './support/auth'
import { getUserId, seedCategory, seedProduct, unique } from './support/products'
import { revealSeededLane } from './support/timeline-lanes'

/**
 * #694 — Les vues MOBILES nomment le BON jour civil à l'ouest de Greenwich.
 *
 * Suite de `sprint-89-local-date-west.spec.ts` (#652, vues bureau). Même défaut :
 * `new Date("2026-06-24")` est lue en UTC, et à New York minuit UTC tombe la veille au
 * soir. La CI tourne en temps universel, où ce défaut est invisible : seul un
 * `timezoneId` négatif le rend observable. Les vues mobiles n'étaient couvertes que
 * par des tests unitaires.
 *
 * CE QUE LA SPEC PROUVE (portrait 390 x 844, un événement semé pour DEMAIN à New York) :
 *  - frise : la feuille de détail nomme le jour semé pour le début et la fin ;
 *  - tableau de bord : la carte du produit du carrousel nomme le jour semé ;
 *  - tableau de bord : l'agenda compact range l'événement sous « Demain » et pas sous
 *    « Aujourd'hui ». Il n'affiche aucune date, le groupe est donc sa seule façon de
 *    nommer le jour.
 *
 * NON-VACANCE, vérifiée DANS le navigateur avant toute assertion : l'offset est
 * positif et la lecture naïve `new Date(iso)` y recule bien d'un jour.
 *
 * Budget rate-limit : AUCUN register/login/reset ajouté (compte PROD, `storageState`
 * partagé).
 */

const WEST_TZ = 'America/New_York'
const PORTRAIT = { width: 390, height: 844 }

test.use({
  storageState: sessionState(PROD),
  timezoneId: WEST_TZ,
  viewport: PORTRAIT,
  hasTouch: true,
})

/** Jour civil de test = aujourd'hui + `offsetDays` À NEW YORK, au format `YYYY-MM-DD`. */
function civilDateInWestTz(offsetDays: number): string {
  // `en-CA` formate en `YYYY-MM-DD`.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: WEST_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(Date.now() + offsetDays * 86_400_000)
}

/** Libellé attendu, calculé HORS fuseau (UTC épinglé sur le jour civil). */
function label(iso: string, options: Intl.DateTimeFormatOptions): string {
  const [y, m, d] = iso.split('-').map(Number)
  return new Intl.DateTimeFormat('fr', { ...options, timeZone: 'UTC' }).format(
    new Date(Date.UTC(y, m - 1, d)),
  )
}

async function assertWestTimezoneIsActive(page: Page, iso: string): Promise<void> {
  const probe = await page.evaluate((value) => {
    const [y, m, d] = value.split('-').map(Number)
    return {
      offset: new Date(y, m - 1, d).getTimezoneOffset(),
      naive: new Date(value).getDate(),
      civil: d,
    }
  }, iso)
  expect(probe.offset, 'fuseau navigateur à l’OUEST de Greenwich').toBeGreaterThan(0)
  expect(probe.naive, 'la lecture naïve `new Date(iso)` recule bien d’un jour ici').not.toBe(
    probe.civil,
  )
}

interface SeededTomorrow {
  civil: string
  eventId: string
  categoryName: string
  productId: string
  productName: string
}

/** Sème un produit dont l'unique événement tombe demain à New York, et vérifie le jour persisté. */
async function seedTomorrow(page: Page): Promise<SeededTomorrow> {
  const civil = civilDateInWestTz(1)
  const userId = await getUserId(page)
  const categoryName = unique('TZ Mob Cat')
  const cat = await seedCategory(page, categoryName)
  const productName = unique('TZ Mob Prod')
  const product = await seedProduct(page, {
    userId,
    name: productName,
    categoryId: cat.id,
    eventDate: civil,
  })

  // Source de vérité : le backend a bien persisté CE jour civil. Sans ce contrôle,
  // un seed décalé se déguiserait en défaut d'affichage (ou le masquerait).
  const res = await page.request.get(`/api/users/${userId}/products/${product.id}/events`)
  expect(res.ok(), `GET events doit réussir (obtenu ${res.status()})`).toBeTruthy()
  const events = (await res.json()) as Array<{ id: string; startDate: string }>
  expect(events).toHaveLength(1)
  expect(events[0].startDate).toBe(civil)

  return { civil, eventId: events[0].id, categoryName, productId: product.id, productName }
}

async function openMobileDashboard(page: Page, civil: string): Promise<void> {
  await ensureAuthenticated(page)
  await page.goto('/fr/dashboard', { waitUntil: 'domcontentloaded' })
  await expect(page.getByTestId('dashboard-mobile-portrait')).toBeVisible()
  await expect(page.getByTestId('dashboard-loading-portrait')).toHaveCount(0) // #823 : squelette portrait, l'ancien écran de chargement est retiré
  await assertWestTimezoneIsActive(page, civil)
}

test.describe('#694 — jour civil affiché sur mobile sous America/New_York', () => {
  test('mobile timeline bottom sheet names the seeded civil day under New York', async ({
    page,
  }) => {
    const { civil, categoryName, productName } = await seedTomorrow(page)

    await ensureAuthenticated(page)
    await page.goto('/fr/timeline', { waitUntil: 'domcontentloaded' })
    await expect(page.getByTestId('timeline-screen')).toBeVisible()
    await expect(page.getByTestId('timeline-mobile-portrait')).toBeVisible()
    await assertWestTimezoneIsActive(page, civil)
    await revealSeededLane(page, { category: categoryName, product: productName })

    const pill = page.locator(`[data-testid="timeline-event"][data-event-title="${productName}"]`)
    await expect(pill).toBeVisible()
    await pill.click()

    const sheetTimes = page.getByTestId('timeline-sheet').locator('time')
    await expect(sheetTimes).toHaveCount(2)
    const medium = label(civil, { dateStyle: 'medium' })
    for (const time of await sheetTimes.all()) {
      await expect(time).toHaveAttribute('datetime', civil)
      await expect(time).toHaveText(medium)
    }
  })

  test('mobile product carousel names the seeded civil day under New York', async ({ page }) => {
    const { civil, productId } = await seedTomorrow(page)

    await openMobileDashboard(page, civil)

    const card = page.getByTestId(`dashboard-product-carousel-card-${productId}`)
    await expect(card).toBeVisible()
    const nextTime = card.locator('time')
    await expect(nextTime).toHaveAttribute('datetime', civil)
    await expect(nextTime).toHaveText(label(civil, { day: 'numeric', month: 'short' }))
  })

  test('mobile compact agenda puts the seeded event under tomorrow not today under New York', async ({
    page,
  }) => {
    const { civil, eventId } = await seedTomorrow(page)

    await openMobileDashboard(page, civil)

    const row = `dashboard-compact-agenda-row-${eventId}`
    const tomorrow = page.getByTestId('dashboard-compact-agenda-tomorrow')
    await expect(tomorrow.getByTestId(row)).toBeVisible()
    await expect(page.getByTestId('dashboard-compact-agenda-today').getByTestId(row)).toHaveCount(0)
  })
})
