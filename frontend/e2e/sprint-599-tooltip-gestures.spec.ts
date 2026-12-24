import { test, expect } from './support/fixtures'
import { type Locator, type Page } from '@playwright/test'
import { ensureAuthenticated } from './support/auth'
import { PROD } from './support/accounts'
import { sessionState } from './support/session'
import { stubProduct, stubProducts } from './support/timeline-stub'

/**
 * #599 (revue) — La bulle ne gêne pas ce qu'elle couvre et ne revient pas avec le focus.
 *
 * Seul un vrai navigateur dit sur quel élément tombe un clic une fois la bulle partie, et quand
 * il traite un focus rendu par le code comme un focus clavier.
 */

test.use({ storageState: sessionState(PROD), viewport: { width: 1440, height: 900 } })

const UPPER = 'S599 Contrat du dessus'
const LOWER = 'S599 Contrat du dessous'
/** Attente (ms) plus longue que le délai de grâce de la bulle. */
const GRACE_OVER_MS = 600

/** Même produit, dates qui se chevauchent : deux rangées d'une même lane. */
const PRODUCTS = [
  stubProduct(1, 'S599 Empilés', [
    { title: UPPER, type: 'duration', offset: 2, days: 20 },
    { title: LOWER, type: 'duration', offset: 3, days: 18 },
  ]),
]

const eventLocator = (page: Page, title: string): Locator =>
  page.locator(`[data-testid="timeline-event"][data-event-title="${title}"]`)

async function centerOf(target: Locator): Promise<{ x: number; y: number }> {
  const box = await target.boundingBox()
  expect(box, 'élément peint').not.toBeNull()
  return { x: box!.x + box!.width / 2, y: box!.y + box!.height / 2 }
}

async function openTimeline(page: Page): Promise<void> {
  await stubProducts(page, PRODUCTS)
  await ensureAuthenticated(page)
  await page.goto('/fr/timeline', { waitUntil: 'domcontentloaded' })
  await expect(page.getByTestId('timeline-view')).toHaveAttribute('data-layout', 'screen')
  await expect(eventLocator(page, LOWER)).toBeVisible()
  // Le centrage d'ouverture est un défilement : un survol n'ouvre rien juste après.
  await page.waitForTimeout(GRACE_OVER_MS)
}

/** Le focus est revenu sur l'événement, sans bulle. */
async function expectSilentReturn(page: Page, title: string): Promise<void> {
  await expect(eventLocator(page, title), 'focus rendu à l’événement').toBeFocused()
  await page.waitForTimeout(GRACE_OVER_MS)
  await expect(page.getByTestId('timeline-event-tooltip'), 'bulle au retour du focus').toHaveCount(
    0,
  )
}

test.describe('#599 — la bulle fermée le reste', () => {
  test('pressing the bubble lets the next click reach the event it covers', async ({ page }) => {
    await openTimeline(page)
    const bubble = page.getByTestId('timeline-event-tooltip')
    const drawer = page.getByTestId('timeline-drawer')
    const upper = await centerOf(eventLocator(page, UPPER))
    const lower = await centerOf(eventLocator(page, LOWER))
    expect(upper.y, 'événements empilés').toBeLessThan(lower.y)

    await page.mouse.move(upper.x, lower.y)
    await expect(bubble).toContainText(LOWER)
    await page.mouse.move(upper.x, upper.y, { steps: 5 })
    await page.waitForTimeout(GRACE_OVER_MS)
    await expect(bubble, 'maintenue au survol').toContainText(LOWER)
    expect(
      await bubble.evaluate((el, p) => el.contains(document.elementFromPoint(p.x, p.y)), upper),
      'la bulle couvre l’événement du dessus',
    ).toBe(true)

    await page.mouse.click(upper.x, upper.y)
    await expect(bubble, 'bulle après un appui dessus').toHaveCount(0)
    await expect(drawer, 'premier clic : la bulle seulement').toHaveCount(0)
    await page.mouse.click(upper.x, upper.y)
    await expect(drawer, 'second clic : le détail').toBeVisible()
    await expect(drawer).toContainText(UPPER)
  })

  test('focus given back by the detail or the edit form does not reopen the bubble', async ({
    page,
  }) => {
    await openTimeline(page)
    const bubble = page.getByTestId('timeline-event-tooltip')
    const drawer = page.getByTestId('timeline-drawer')
    const at = await centerOf(eventLocator(page, LOWER))

    await page.mouse.click(at.x, at.y)
    await expect(drawer).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(drawer).toHaveCount(0)
    await expectSilentReturn(page, LOWER)

    await page.mouse.click(at.x, at.y)
    await expect(page.getByTestId('timeline-drawer-close')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(drawer).toHaveCount(0)
    await expectSilentReturn(page, LOWER)

    // Le formulaire d'édition est monté hors de la frise, qui n'a vu qu'une flèche avant lui.
    await page.keyboard.press('ArrowUp')
    await expect(bubble).toContainText(UPPER)
    await page.mouse.click(at.x, at.y)
    await page.getByTestId('event-drawer-edit').click()
    const form = page.getByRole('dialog')
    await expect(form).toBeVisible()
    await expect(drawer).toHaveCount(0)
    await page.keyboard.press('Tab')
    await page.keyboard.press('Escape')
    await expect(form).toHaveCount(0)
    await expectSilentReturn(page, LOWER)

    // La navigation au clavier ouvre toujours la bulle, tout de suite après.
    await page.keyboard.press('ArrowUp')
    await expect(eventLocator(page, UPPER)).toBeFocused()
    await expect(bubble, 'bulle avec une flèche').toContainText(UPPER)
    await page.keyboard.press('Tab')
    await expect(bubble).toHaveCount(0)
    await page.keyboard.press('Shift+Tab')
    await expect(bubble, 'bulle avec Tab').toContainText(UPPER)
  })
})
