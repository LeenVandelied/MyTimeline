import { test, expect } from './support/fixtures'
import { type Locator, type Page } from '@playwright/test'
import { ensureAuthenticated } from './support/auth'
import { PROD } from './support/accounts'
import { sessionState } from './support/session'
import { getUserId, seedCategory, seedProduct, unique } from './support/products'
import { LANE_GUTTER_PX, revealSeededLane } from './support/timeline-lanes'

/**
 * #598 — Frise de bureau déplacée à la souris.
 *
 * Seul un vrai navigateur montre sur quoi tombe le clic émis au relâchement, une fois le
 * pointeur capturé, et quel curseur est calculé. Le seuil et les exclusions sont dans
 * `TimelineView.pan.test.tsx`.
 */

test.use({ storageState: sessionState(PROD) })

/** Longueur du glissement, très au-delà du seuil de 5 px. */
const DRAG_PX = 200
/** `scrollLeft` et les positions du pointeur s'arrondissent au pixel. */
const TOLERANCE_PX = 2

interface Point {
  x: number
  y: number
}

/** Sème un ponctuel daté d'aujourd'hui, ouvre la frise et rend sa rangée et son pin. */
async function openSeededTimeline(
  page: Page,
): Promise<{ category: string; row: Locator; pin: Locator }> {
  await page.setViewportSize({ width: 1600, height: 900 })
  const userId = await getUserId(page)
  const category = unique('S598 Pan Cat')
  const cat = await seedCategory(page, category)
  const product = await seedProduct(page, {
    userId,
    name: unique('S598 Pan Prod'),
    categoryId: cat.id,
  })

  await ensureAuthenticated(page)
  await page.goto('/fr/timeline', { waitUntil: 'domcontentloaded' })
  await expect(page.getByTestId('timeline-screen')).toBeVisible()
  await revealSeededLane(page, { category, product: product.name })

  const pin = page.locator(`[data-testid="timeline-event"][data-event-title="${product.name}"]`)
  await expect(pin).toBeVisible()
  const row = page.getByTestId('timeline-resource-row').filter({ has: pin })
  return { category, row, pin }
}

function scrollLeft(page: Page): Promise<number> {
  return page.getByTestId('timeline-scroll').evaluate((el) => el.scrollLeft)
}

async function centerOf(target: Locator): Promise<Point> {
  const box = await target.boundingBox()
  expect(box, 'la cible du pointeur doit être peinte').not.toBeNull()
  return { x: box!.x + box!.width / 2, y: box!.y + box!.height / 2 }
}

/** Curseur calculé de l'élément réellement sous le point. */
function cursorAt(page: Page, point: Point): Promise<string> {
  return page.evaluate(({ x, y }) => {
    const el = document.elementFromPoint(x, y)
    return el ? getComputedStyle(el).cursor : 'aucun élément sous le pointeur'
  }, point)
}

test.describe('#598 — frise déplacée à la souris', () => {
  test('dragging from an event pans without opening the drawer', async ({ page }) => {
    const { pin } = await openSeededTimeline(page)
    const scroll = page.getByTestId('timeline-scroll')
    const drawer = page.getByTestId('timeline-drawer')
    const start = await centerOf(pin)
    const before = await scrollLeft(page)

    await page.mouse.move(start.x, start.y)
    await page.mouse.down()
    await page.mouse.move(start.x - DRAG_PX, start.y, { steps: 10 })
    await expect
      .poll(async () => Math.abs((await scrollLeft(page)) - before - DRAG_PX), {
        message: `la frise doit avancer de ${DRAG_PX} px avec le pointeur (écart en px)`,
      })
      .toBeLessThanOrEqual(TOLERANCE_PX)
    await expect(scroll).toHaveAttribute('data-panning', 'true')

    // La frise a suivi : le relâchement tombe sur le même événement.
    const moved = await centerOf(pin)
    expect(Math.abs(moved.x - (start.x - DRAG_PX))).toBeLessThanOrEqual(TOLERANCE_PX)
    await page.mouse.up()
    await expect(scroll).not.toHaveAttribute('data-panning', 'true')
    // Deux images : un tiroir ouvert par le clic du relâchement serait peint.
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    )
    await expect(drawer).toHaveCount(0)

    // Témoin : au même endroit, un simple clic ouvre bien la fiche.
    await page.mouse.click(moved.x, moved.y)
    await expect(drawer).toBeVisible()
  })

  test('shows grab and grabbing cursors and keeps the pointer on clickable items', async ({
    page,
  }) => {
    const { row, pin } = await openSeededTimeline(page)
    const scrollBox = await page.getByTestId('timeline-scroll').boundingBox()
    const pinCenter = await centerOf(pin)
    // Fond de la rangée semée, juste après la colonne des titres, loin du pin d'aujourd'hui.
    const background = {
      x: scrollBox!.x + LANE_GUTTER_PX + 250,
      y: (await centerOf(row)).y,
    }
    const pinBox = await pin.boundingBox()
    expect(background.x, 'le point choisi doit être hors du pin').toBeLessThan(pinBox!.x)

    await page.mouse.move(background.x, background.y)
    expect(await cursorAt(page, background), 'survol du fond').toBe('grab')

    await page.mouse.move(pinCenter.x, pinCenter.y)
    expect(await cursorAt(page, pinCenter), 'survol de l’événement').toBe('pointer')

    await page.mouse.move(background.x, background.y)
    await page.mouse.down()
    const dragged = { x: background.x - DRAG_PX, y: background.y }
    await page.mouse.move(dragged.x, dragged.y, { steps: 10 })
    await expect
      .poll(() => cursorAt(page, dragged), { message: 'pendant le glissement' })
      .toBe('grabbing')
    await page.mouse.up()
  })

  test('keeps the pointer cursor on category and product headers', async ({ page }) => {
    const { category, row } = await openSeededTimeline(page)
    const scrollBox = await page.getByTestId('timeline-scroll').boundingBox()
    const titles = {
      catégorie: page.getByTestId('timeline-group-head').filter({ hasText: category }),
      produit: row.getByTestId('timeline-resource-head'),
    }
    for (const [label, title] of Object.entries(titles)) {
      const box = await title.boundingBox()
      const point = { x: scrollBox!.x + LANE_GUTTER_PX / 2, y: box!.y + box!.height / 2 }
      await page.mouse.move(point.x, point.y)
      expect(await cursorAt(page, point), `survol du titre de ${label}`).toBe('pointer')
    }
  })
})
