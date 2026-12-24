import { test, expect } from './support/fixtures'
import { type CDPSession, type Page } from '@playwright/test'
import { ensureAuthenticated } from './support/auth'
import { PROD } from './support/accounts'
import { sessionState } from './support/session'
import { stubProduct, stubProducts } from './support/timeline-stub'

/**
 * Frises mobiles : un glissement vertical commencé sur la frise doit faire défiler la page.
 *
 * GESTE : vrais points tactiles (CDP `Input.dispatchTouchEvent`, contexte `hasTouch`), seuls
 * à faire arbitrer le défilement par le navigateur. Listing produits stubbé, sans écriture.
 */

test.use({ storageState: sessionState(PROD), hasTouch: true })

const DRAG_PX = 150
const DRAG_STEPS = 10
/** Seuil sous le défilement attendu (environ 135 px : le slop tactile est déduit). */
const MIN_SCROLL_PX = 80

// Une lane par produit : assez pour dépasser l'écran. Les bornes élargissent la piste.
const PRODUCTS = Array.from({ length: 30 }, (_, i) =>
  stubProduct(i + 1, `Défilement ${i + 1}`, [
    { title: `Passé ${i + 1}`, type: 'duration', offset: -400, days: 5 },
    { title: `Futur ${i + 1}`, type: 'duration', offset: 400, days: 5 },
  ]),
)

const pageTop = (page: Page) => page.evaluate(() => document.scrollingElement!.scrollTop)

const friseLeft = (page: Page) =>
  page.getByTestId('timeline-scroll').evaluate((el) => el.scrollLeft)

/** Attend la fin de l'inertie et des défilements programmés. */
async function settle(page: Page): Promise<void> {
  const read = async () => [await pageTop(page), await friseLeft(page)].join()
  await expect
    .poll(async () => {
      const before = await read()
      await page.evaluate(
        () =>
          new Promise<void>((resolve) => {
            let frames = 6
            const tick = () => (--frames ? requestAnimationFrame(tick) : resolve())
            requestAnimationFrame(tick)
          }),
      )
      return (await read()) === before
    })
    .toBe(true)
}

/** Point de départ d'un doigt : en bas de la partie visible de la frise, vérifié dedans. */
async function touchPoint(page: Page): Promise<{ x: number; y: number }> {
  const point = await page.getByTestId('timeline-scroll').evaluate((el) => {
    const r = el.getBoundingClientRect()
    const x = Math.round(r.left + r.width * 0.75)
    const y = Math.round(Math.min(r.bottom, window.innerHeight) - 30)
    const hit = document.elementFromPoint(x, y)
    return { x, y, inside: hit !== null && el.contains(hit) }
  })
  expect(point.inside, 'le doigt se pose dans la frise, à l’écran').toBe(true)
  expect(point.y, 'la course du doigt reste à l’écran').toBeGreaterThan(DRAG_PX)
  return { x: point.x, y: point.y }
}

async function drag(
  cdp: CDPSession,
  from: { x: number; y: number },
  dx: number,
  dy: number,
): Promise<void> {
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ ...from, id: 1 }],
  })
  for (let i = 1; i <= DRAG_STEPS; i++) {
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [
        { x: from.x + (dx * i) / DRAG_STEPS, y: from.y + (dy * i) / DRAG_STEPS, id: 1 },
      ],
    })
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
}

async function expectNoDetail(page: Page): Promise<void> {
  await expect(page.getByTestId('timeline-sheet')).toHaveCount(0)
  await expect(page.getByTestId('timeline-actionsheet')).toHaveCount(0)
  await expect(page.getByTestId('timeline-landscape-drawer')).toHaveCount(0)
}

for (const variant of [
  { name: 'portrait', label: 'portrait', viewport: { width: 390, height: 844 } },
  { name: 'landscape', label: 'paysage', viewport: { width: 844, height: 390 } },
] as const) {
  test.describe(`frise mobile ${variant.label}`, () => {
    test.use({ viewport: variant.viewport })

    test(`${variant.label} : un glissement vertical commencé sur la frise fait défiler la page`, async ({
      page,
    }) => {
      await stubProducts(page, PRODUCTS)
      await ensureAuthenticated(page)
      await page.goto('/fr/timeline', { waitUntil: 'domcontentloaded' })
      await expect(page.getByTestId(`timeline-mobile-${variant.name}`)).toBeVisible()
      await expect(page.getByTestId('timeline-resource-row').first()).toBeVisible()
      await settle(page)

      await expect
        .poll(
          () =>
            page.evaluate(() => {
              const el = document.scrollingElement!
              return el.scrollHeight - el.clientHeight
            }),
          { message: 'précondition : page plus haute que l’écran' },
        )
        .toBeGreaterThan(DRAG_PX * 2)

      const cdp = await page.context().newCDPSession(page)
      const topBefore = await pageTop(page)
      const leftBefore = await friseLeft(page)
      await drag(cdp, await touchPoint(page), 0, -DRAG_PX)
      await expect
        .poll(async () => (await pageTop(page)) - topBefore, {
          message: 'la page défile verticalement',
        })
        .toBeGreaterThan(MIN_SCROLL_PX)
      await settle(page)
      expect(await friseLeft(page), 'la frise ne bouge pas horizontalement').toBe(leftBefore)
      await expectNoDetail(page)

      const topAfter = await pageTop(page)
      await drag(cdp, await touchPoint(page), -DRAG_PX, 0)
      await expect
        .poll(async () => (await friseLeft(page)) - leftBefore, {
          message: 'la frise défile horizontalement',
        })
        .toBeGreaterThan(MIN_SCROLL_PX)
      await settle(page)
      expect(await pageTop(page), 'la page ne bouge pas verticalement').toBe(topAfter)
      await expectNoDetail(page)
    })
  })
}
