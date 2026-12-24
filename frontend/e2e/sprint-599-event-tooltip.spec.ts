import { test, expect } from './support/fixtures'
import { type Locator, type Page } from '@playwright/test'
import { ensureAuthenticated } from './support/auth'
import { PROD } from './support/accounts'
import { sessionState } from './support/session'
import { LANE_GUTTER_PX } from './support/timeline-lanes'
import { stubProduct, stubProducts } from './support/timeline-stub'

/**
 * #599 — La bulle de survol n'est jamais coupée et ne déplace aucun événement.
 *
 * La zone de défilement et le cadre de la frise masquent ce qui dépasse : seule la géométrie
 * réelle le montre. Le contenu et l'ouverture sont dans `TimelineView.tooltip.test.tsx`.
 */

test.use({ storageState: sessionState(PROD) })

const VIEWPORT = { width: 1440, height: 900 }
const FIRST_LANE = 'S599 Première ligne'
const FIRST = 'S599 Contrôle technique'
const EDGE = 'S599 Location de matériel'
/** Partie de la barre laissée visible au bord (px). */
const VISIBLE_PX = 40
/** Durée sans défilement (ms) après laquelle le geste est fini. */
const SCROLL_QUIET_MS = 400
/** Retrait des points sondés : l'arrondi des coins n'appartient pas à la bulle. */
const INSET_PX = 8

const PRODUCTS = [
  stubProduct(1, FIRST_LANE, [{ title: FIRST, type: 'duration', offset: 2, days: 10 }]),
  stubProduct(2, 'S599 Deuxième ligne', [{ title: EDGE, type: 'duration', offset: 2, days: 20 }]),
  // Bornes lointaines : la frise peut défiler de part et d'autre.
  stubProduct(3, 'S599 Bornes', [
    { title: 'S599 Borne passé', type: 'duration', offset: -300, days: 1 },
    { title: 'S599 Borne futur', type: 'duration', offset: 300, days: 1 },
  ]),
]

const eventLocator = (page: Page, title: string): Locator =>
  page.locator(`[data-testid="timeline-event"][data-event-title="${title}"]`)

async function boxOf(target: Locator) {
  const box = await target.boundingBox()
  expect(box, 'élément peint').not.toBeNull()
  return box!
}

async function twoFrames(page: Page): Promise<void> {
  await page.evaluate(
    () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null)))),
  )
}

/**
 * Fait défiler la frise pour que l'abscisse `from` de la page arrive en `to`, puis attend la
 * fin du geste : la bulle reste fermée tant que la frise défile.
 */
async function scrollPoint(page: Page, from: number, to: number): Promise<void> {
  await page.getByTestId('timeline-scroll').evaluate(
    (el, { by, quietMs }) =>
      new Promise<void>((resolve) => {
        let timer = setTimeout(resolve, quietMs)
        el.addEventListener('scroll', () => {
          clearTimeout(timer)
          timer = setTimeout(resolve, quietMs)
        })
        el.scrollBy({ left: by, behavior: 'instant' })
      }),
    { by: from - to, quietMs: SCROLL_QUIET_MS },
  )
}

/** Boîtes de tous les événements montés, par nom. */
function eventBoxes(page: Page): Promise<Record<string, number[]>> {
  return page.getByTestId('timeline-event').evaluateAll((pills) =>
    Object.fromEntries(
      pills.map((el) => {
        const { x, y, width, height } = el.getBoundingClientRect()
        return [el.getAttribute('data-event-title') ?? '', [x, y, width, height]]
      }),
    ),
  )
}

/**
 * Points de la bulle (coins et milieux des bords) où ce n'est pas elle qui est peinte :
 * coupée par un cadre, hors de la fenêtre ou recouverte, elle n'y répond pas.
 */
function hiddenPoints(bubble: Locator): Promise<string[]> {
  return bubble.evaluate((el, inset) => {
    const r = el.getBoundingClientRect()
    const xs = { gauche: r.left + inset, milieu: r.left + r.width / 2, droite: r.right - inset }
    const ys = { haut: r.top + inset, milieu: r.top + r.height / 2, bas: r.bottom - inset }
    const hidden: string[] = []
    for (const [yName, y] of Object.entries(ys)) {
      for (const [xName, x] of Object.entries(xs)) {
        if (!el.contains(document.elementFromPoint(x, y))) hidden.push(`${yName} ${xName}`)
      }
    }
    return hidden
  }, INSET_PX)
}

/** Survole la partie visible de l'événement : bulle entière, événements immobiles. */
async function expectWholeBubble(
  page: Page,
  title: string,
  where: string,
  visible: { left: number; right: number },
): Promise<void> {
  const box = await boxOf(eventLocator(page, title))
  const left = Math.max(box.x, visible.left)
  const right = Math.min(box.x + box.width, visible.right)
  expect(right - left, `[${where}] partie visible de l'événement`).toBeGreaterThan(VISIBLE_PX / 2)
  const before = await eventBoxes(page)

  await page.mouse.move((left + right) / 2, box.y + box.height / 2)
  const bubble = page.getByTestId('timeline-event-tooltip')
  await expect(bubble, `[${where}] bulle au survol`).toBeVisible()
  await expect(bubble).toContainText(title)
  await twoFrames(page)

  const shown = await boxOf(bubble)
  expect(shown.x, `[${where}] bord gauche`).toBeGreaterThanOrEqual(0)
  expect(shown.y, `[${where}] bord haut`).toBeGreaterThanOrEqual(0)
  expect(shown.x + shown.width, `[${where}] bord droit`).toBeLessThanOrEqual(VIEWPORT.width)
  expect(shown.y + shown.height, `[${where}] bord bas`).toBeLessThanOrEqual(VIEWPORT.height)
  expect(await hiddenPoints(bubble), `[${where}] points coupés de la bulle`).toEqual([])
  expect(await eventBoxes(page), `[${where}] événements immobiles`).toEqual(before)

  // Pointeur hors de la frise : l'événement suivant repart sans bulle.
  await page.mouse.move(0, 0)
  await expect(bubble).toHaveCount(0)
}

test.describe('#599 — bulle de survol de la frise large', () => {
  test('bubble stays fully visible on the first lane and at the edges without moving pills', async ({
    page,
  }) => {
    await page.setViewportSize(VIEWPORT)
    await stubProducts(page, PRODUCTS)
    await ensureAuthenticated(page)
    await page.goto('/fr/timeline', { waitUntil: 'domcontentloaded' })
    await expect(page.getByTestId('timeline-view')).toHaveAttribute('data-layout', 'screen')
    await expect(eventLocator(page, EDGE)).toHaveCount(1)
    await page.mouse.move(0, 0)

    const scrollBox = await boxOf(page.getByTestId('timeline-scroll'))
    const visible = {
      left: scrollBox.x + LANE_GUTTER_PX,
      right: Math.min(scrollBox.x + scrollBox.width, VIEWPORT.width),
    }

    await expect(
      page.getByTestId('timeline-resource-row').first(),
      'la première ligne porte le premier événement',
    ).toContainText(FIRST)
    const first = await boxOf(eventLocator(page, FIRST))
    await scrollPoint(page, first.x, (visible.left + visible.right) / 2)
    await expectWholeBubble(page, FIRST, 'première ligne', visible)

    const atRight = await boxOf(eventLocator(page, EDGE))
    await scrollPoint(page, atRight.x, visible.right - VISIBLE_PX)
    await expectWholeBubble(page, EDGE, 'bord droit', visible)

    const atLeft = await boxOf(eventLocator(page, EDGE))
    await scrollPoint(page, atLeft.x + atLeft.width, visible.left + VISIBLE_PX)
    await expectWholeBubble(page, EDGE, 'bord gauche', visible)
  })
})
