import { test, expect } from './support/fixtures'
import { type Locator, type Page } from '@playwright/test'
import { ensureAuthenticated } from './support/auth'
import { PROD } from './support/accounts'
import { sessionState } from './support/session'
import { LANE_GUTTER_PX } from './support/timeline-lanes'
import { stubProduct, stubProducts } from './support/timeline-stub'

/**
 * #599 — La bulle n'est jamais coupée, ne déplace aucun événement, suit le focus au clavier et
 * s'ouvre aussi sur le nom écrit à côté d'une barre.
 *
 * Seul un vrai navigateur montre ce que masquent les cadres, le défilement qu'une flèche
 * provoque et ce que le pointeur atteint (`pointer-events`). Le contenu et l'ouverture sont
 * dans `TimelineView.tooltip.test.tsx`.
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
/** Attente (ms) plus longue que le court délai de grâce de la bulle. */
const GRACE_OVER_MS = 600
/** Longueur du glissement (px), très au-delà du seuil de 5 px. */
const DRAG_PX = 200
/** Retrait des points sondés : l'arrondi des coins n'appartient pas à la bulle. */
const INSET_PX = 8

const NEAR = 'S599 Révision'
const FAR = 'S599 Renouvellement du bail'
const LONG = 'S599 Renouvellement du contrat d’assurance habitation de la résidence secondaire'
/** Aucune encre n'y est lisible : le nom s'écrit à côté de la barre. */
const OUTSIDE_LABEL_COLOR = '#787878'

/** Bornes lointaines : la frise peut défiler de part et d'autre. */
const BOUNDS = stubProduct(3, 'S599 Bornes', [
  { title: 'S599 Borne passé', type: 'duration', offset: -300, days: 1 },
  { title: 'S599 Borne futur', type: 'duration', offset: 300, days: 1 },
])
const PRODUCTS = [
  stubProduct(1, FIRST_LANE, [{ title: FIRST, type: 'duration', offset: 2, days: 10 }]),
  stubProduct(2, 'S599 Deuxième ligne', [{ title: EDGE, type: 'duration', offset: 2, days: 20 }]),
  BOUNDS,
]
const KEYBOARD_PRODUCTS = [
  stubProduct(1, FIRST_LANE, [
    { title: NEAR, type: 'duration', offset: 2, days: 5 },
    { title: FAR, type: 'duration', offset: 150, days: 5 },
  ]),
  BOUNDS,
]
const longNamed = stubProduct(1, FIRST_LANE, [
  { title: LONG, type: 'duration', offset: 2, days: 5 },
])
const LONG_NAME_PRODUCTS = [
  {
    ...longNamed,
    events: longNamed.events.map((event) => ({ ...event, color: OUTSIDE_LABEL_COLOR })),
  },
  BOUNDS,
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

/** Attend que la frise ne défile plus. */
async function scrollQuiet(page: Page): Promise<void> {
  await page.getByTestId('timeline-scroll').evaluate(
    (el, quietMs) =>
      new Promise<void>((resolve) => {
        let timer = setTimeout(resolve, quietMs)
        el.addEventListener('scroll', () => {
          clearTimeout(timer)
          timer = setTimeout(resolve, quietMs)
        })
      }),
    SCROLL_QUIET_MS,
  )
}

/**
 * Fait défiler la frise pour que l'abscisse `from` de la page arrive en `to`, puis attend la
 * fin du geste : la bulle reste fermée tant que la frise défile.
 */
async function scrollPoint(page: Page, from: number, to: number): Promise<void> {
  await page
    .getByTestId('timeline-scroll')
    .evaluate((el, by) => el.scrollBy({ left: by, behavior: 'instant' }), from - to)
  await scrollQuiet(page)
}

function scrollLeft(page: Page): Promise<number> {
  return page.getByTestId('timeline-scroll').evaluate((el) => el.scrollLeft)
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

/** La bulle est entière dans la fenêtre et rien ne la coupe ni ne la recouvre. */
async function expectUncut(bubble: Locator, where: string): Promise<void> {
  const shown = await boxOf(bubble)
  expect(shown.x, `[${where}] bord gauche`).toBeGreaterThanOrEqual(0)
  expect(shown.y, `[${where}] bord haut`).toBeGreaterThanOrEqual(0)
  expect(shown.x + shown.width, `[${where}] bord droit`).toBeLessThanOrEqual(VIEWPORT.width)
  expect(shown.y + shown.height, `[${where}] bord bas`).toBeLessThanOrEqual(VIEWPORT.height)
  expect(await hiddenPoints(bubble), `[${where}] points coupés de la bulle`).toEqual([])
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

  await expectUncut(bubble, where)
  expect(await eventBoxes(page), `[${where}] événements immobiles`).toEqual(before)

  // Pointeur hors de la frise : l'événement suivant repart sans bulle.
  await page.mouse.move(0, 0)
  await expect(bubble).toHaveCount(0)
}

/** Ouvre la frise large sur ces produits, `title` monté ; rend les bords de la piste visible. */
async function openTimeline(
  page: Page,
  products: unknown[],
  title: string,
): Promise<{ left: number; right: number }> {
  await page.setViewportSize(VIEWPORT)
  await stubProducts(page, products)
  await ensureAuthenticated(page)
  await page.goto('/fr/timeline', { waitUntil: 'domcontentloaded' })
  await expect(page.getByTestId('timeline-view')).toHaveAttribute('data-layout', 'screen')
  await expect(eventLocator(page, title)).toHaveCount(1)
  await page.mouse.move(0, 0)

  const scrollBox = await boxOf(page.getByTestId('timeline-scroll'))
  return {
    left: scrollBox.x + LANE_GUTTER_PX,
    right: Math.min(scrollBox.x + scrollBox.width, VIEWPORT.width),
  }
}

/** Textes de la bulle coupés par leur propre boîte (ellipse, hauteur bornée). */
function cutTexts(bubble: Locator): Promise<string[]> {
  return bubble.evaluate((root) =>
    [root, ...root.querySelectorAll('*')]
      .filter(
        (el) =>
          getComputedStyle(el).overflow !== 'visible' &&
          (el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight),
      )
      .map((el) => el.textContent ?? ''),
  )
}

/** Note dans la page toute disparition de la bulle ; la fonction rendue en donne le nombre. */
async function watchBubble(page: Page): Promise<() => Promise<number>> {
  const watch = await page.evaluateHandle(() => {
    const seen = { gone: 0 }
    new MutationObserver(() => {
      if (!document.querySelector('[data-testid="timeline-event-tooltip"]')) seen.gone += 1
    }).observe(document.body, { childList: true, subtree: true })
    return seen
  })
  return () => watch.evaluate((seen) => seen.gone)
}

test.describe('#599 — bulle de survol de la frise large', () => {
  test('bubble stays fully visible on the first lane and at the edges without moving pills', async ({
    page,
  }) => {
    const visible = await openTimeline(page, PRODUCTS, EDGE)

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

  test('opens on keyboard focus and closes on blur: an arrow scrolls to an event out of view', async ({
    page,
  }) => {
    const visible = await openTimeline(page, KEYBOARD_PRODUCTS, NEAR)
    const bubble = page.getByTestId('timeline-event-tooltip')
    const near = eventLocator(page, NEAR)
    const far = eventLocator(page, FAR)

    const focused = () => near.evaluate((el) => el === document.activeElement)
    for (let i = 0; i < 60 && !(await focused()); i++) await page.keyboard.press('Tab')
    await expect(near, 'événement atteint avec Tab').toBeFocused()
    await expect(bubble, 'bulle au focus clavier').toBeVisible()
    await expect(bubble).toContainText(NEAR)
    await scrollQuiet(page)

    // Hors de la vue : au-delà du bord droit, ou pas même monté.
    const farLeft = (await eventBoxes(page))[FAR]?.[0] ?? Infinity
    expect(farLeft, 'événement suivant hors de la vue').toBeGreaterThan(visible.right)
    const before = await scrollLeft(page)
    await page.keyboard.press('ArrowRight')
    await expect(far, 'événement atteint avec une flèche').toBeFocused()
    await scrollQuiet(page)
    expect(await scrollLeft(page), 'la flèche fait défiler la frise').toBeGreaterThan(before)

    await expect(bubble, 'bulle après le défilement de la flèche').toBeVisible()
    await expect(bubble).toContainText(FAR)
    await expect(bubble).not.toContainText(NEAR)
    await expectUncut(bubble, 'flèche')
    const shown = await boxOf(bubble)
    const target = await boxOf(far)
    expect(shown.x, 'bulle au droit de son événement').toBeLessThan(target.x + target.width)
    expect(shown.x + shown.width, 'bulle au droit de son événement').toBeGreaterThan(target.x)

    await page.keyboard.press('Tab')
    await expect(far).not.toBeFocused()
    await expect(bubble).toHaveCount(0)
  })

  test('leaves the full title to the bubble, without native title attribute', async ({ page }) => {
    const visible = await openTimeline(page, LONG_NAME_PRODUCTS, LONG)
    const bubble = page.getByTestId('timeline-event-tooltip')
    const bar = eventLocator(page, LONG)
    const name = page.getByTestId('timeline-event-outside-label').filter({ hasText: LONG })
    await scrollPoint(page, (await boxOf(bar)).x, (visible.left + visible.right) / 2)
    expect(
      await name.evaluate((el) => el.scrollWidth > el.clientWidth),
      'nom coupé à côté de la barre',
    ).toBe(true)
    const nameBox = await boxOf(name)
    const barBox = await boxOf(bar)
    const onName = { x: nameBox.x + nameBox.width / 2, y: nameBox.y + nameBox.height / 2 }

    await page.mouse.move(onName.x, onName.y)
    await expect(bubble, 'bulle au survol du nom').toBeVisible()
    await expect(bubble).toHaveCount(1)
    await expect(bubble).toContainText(LONG)
    expect(await cutTexts(bubble), 'textes coupés dans la bulle').toEqual([])
    await expectUncut(bubble, 'nom long')
    const nativeTitles = await name.evaluate((el) => {
      const titles: string[] = []
      const root = el.closest('[data-testid="timeline-view"]')
      for (let node: Element | null = el; node; node = node === root ? null : node.parentElement) {
        const title = node.getAttribute('title')
        if (title !== null) titles.push(title)
      }
      return titles
    })
    expect(nativeTitles, 'info-bulle native sur le nom ou ses parents').toEqual([])

    // Du nom à la barre du même événement : la bulle ne se ferme à aucun moment.
    const timesGone = await watchBubble(page)
    await page.mouse.move(barBox.x + barBox.width / 2, onName.y, { steps: 20 })
    await page.waitForTimeout(GRACE_OVER_MS)
    await expect(bubble, 'bulle en passant du nom à la barre').toBeVisible()
    await expect(bubble).toContainText(LONG)
    expect(await timesGone(), 'disparitions entre le nom et la barre').toBe(0)
    await page.mouse.move(0, 0)
    await expect(bubble).toHaveCount(0)

    // Tirer la frise en partant du nom.
    await page.mouse.move(onName.x, onName.y)
    await expect(bubble).toBeVisible()
    const before = await scrollLeft(page)
    await page.mouse.down()
    await page.mouse.move(onName.x - DRAG_PX, onName.y, { steps: 10 })
    await expect
      .poll(async () => Math.abs((await scrollLeft(page)) - before - DRAG_PX), {
        message: 'la frise suit la souris (écart en px)',
      })
      .toBeLessThanOrEqual(2)
    await expect(page.getByTestId('timeline-scroll')).toHaveAttribute('data-panning', 'true')
    await expect(bubble, 'bulle pendant le glissement').toHaveCount(0)
    await page.waitForTimeout(GRACE_OVER_MS)
    await expect(bubble, 'bulle pendant le glissement, souris immobile').toHaveCount(0)
    await page.mouse.up()
  })
})
