import { test, expect } from './support/fixtures'
import { type CDPSession, type Page } from '@playwright/test'
import { ensureAuthenticated } from './support/auth'
import { PROD } from './support/accounts'
import { sessionState } from './support/session'
import { stubProduct, stubProducts } from './support/timeline-stub'

/**
 * Frises mobiles : gestes qui partent d'un événement, ou pincent à la verticale.
 *
 * GESTE : vrais points tactiles (CDP `Input.dispatchTouchEvent`, contexte `hasTouch`).
 * Listing produits stubbé, sans écriture.
 */

test.use({ storageState: sessionState(PROD), hasTouch: true })

const DRAG_PX = 150
const DRAG_STEPS = 10
const MIN_SCROLL_PX = 80
/** Au-delà de `LONG_PRESS_MS` (500 ms) : un appui long encore armé aurait ouvert sa feuille. */
const HOLD_MS = 700
const PINCH_NEAR_PX = 100
const PINCH_FAR_PX = 140
const PINCH_STEPS = 4
/** Colonne sticky des noms de lane (`MOBILE_LANE_TRACK_OFFSET_PX`). */
const GUTTER_PX = 120

// Une lane par produit, un événement autour d'aujourd'hui. Les bornes élargissent la piste.
const PRODUCTS = Array.from({ length: 30 }, (_, i) =>
  stubProduct(i + 1, `Gestes ${i + 1}`, [
    { title: `Passé ${i + 1}`, type: 'duration', offset: -400, days: 5 },
    { title: `Courant ${i + 1}`, type: 'duration', offset: -5, days: 20 },
    { title: `Futur ${i + 1}`, type: 'duration', offset: 400, days: 5 },
  ]),
)

interface Point {
  x: number
  y: number
}

const pageTop = (page: Page) => page.evaluate(() => document.scrollingElement!.scrollTop)

const scrollRoom = (page: Page) =>
  page.evaluate(() => {
    const el = document.scrollingElement!
    return el.scrollHeight - el.clientHeight - el.scrollTop
  })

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

/** Point visible le plus bas qui touche réellement un événement, sous `minY`. */
async function eventPoint(page: Page, minY: number): Promise<Point> {
  const point = await page.getByTestId('timeline-scroll').evaluate(
    (el, { gutter, min }) => {
      const frise = el.getBoundingClientRect()
      let best: { x: number; y: number } | null = null
      for (const event of el.querySelectorAll('[data-testid="timeline-event"]')) {
        const r = event.getBoundingClientRect()
        const left = Math.max(r.left, frise.left + gutter)
        const right = Math.min(r.right, frise.right, window.innerWidth)
        const x = (left + right) / 2
        const y = r.top + r.height / 2
        if (right <= left || y <= min || y >= window.innerHeight - 10) continue
        const hit = document.elementFromPoint(x, y)
        if (hit?.closest('[data-testid="timeline-event"]') !== event) continue
        if (!best || y > best.y) best = { x, y }
      }
      return best
    },
    { gutter: GUTTER_PX, min: minY },
  )
  expect(point, 'un événement visible sous le doigt').not.toBeNull()
  return point as Point
}

async function touch(
  cdp: CDPSession,
  type: 'touchStart' | 'touchMove' | 'touchEnd',
  points: Point[] = [],
): Promise<void> {
  await cdp.send('Input.dispatchTouchEvent', {
    type,
    touchPoints: points.map((p, i) => ({ ...p, id: i + 1 })),
  })
}

async function expectNoDetail(page: Page): Promise<void> {
  await expect(page.getByTestId('timeline-sheet')).toHaveCount(0)
  await expect(page.getByTestId('timeline-actionsheet')).toHaveCount(0)
  await expect(page.getByTestId('timeline-landscape-drawer')).toHaveCount(0)
}

async function openTimeline(page: Page, variant: string): Promise<void> {
  await stubProducts(page, PRODUCTS)
  await ensureAuthenticated(page)
  await page.goto('/fr/timeline', { waitUntil: 'domcontentloaded' })
  await expect(page.getByTestId(`timeline-mobile-${variant}`)).toBeVisible()
  await expect(page.getByTestId('timeline-resource-row').first()).toBeVisible()
  await settle(page)
}

for (const variant of [
  {
    name: 'portrait',
    label: 'portrait',
    viewport: { width: 390, height: 844 },
    detail: 'timeline-sheet',
  },
  {
    name: 'landscape',
    label: 'paysage',
    viewport: { width: 844, height: 390 },
    detail: 'timeline-landscape-drawer',
  },
] as const) {
  test.describe(`frise mobile ${variant.label}`, () => {
    test.use({ viewport: variant.viewport })

    test(`${variant.label} : un glissement vertical commencé sur un événement fait défiler la page sans rien ouvrir`, async ({
      page,
    }) => {
      await openTimeline(page, variant.name)
      await expect.poll(() => scrollRoom(page)).toBeGreaterThan(DRAG_PX * 2)

      const cdp = await page.context().newCDPSession(page)
      const topBefore = await pageTop(page)
      const start = await eventPoint(page, DRAG_PX)
      await touch(cdp, 'touchStart', [start])
      for (let i = 1; i <= DRAG_STEPS; i++) {
        await touch(cdp, 'touchMove', [{ x: start.x, y: start.y - (DRAG_PX * i) / DRAG_STEPS }])
      }
      await expect
        .poll(async () => (await pageTop(page)) - topBefore, {
          message: 'la page défile verticalement',
        })
        .toBeGreaterThan(MIN_SCROLL_PX)
      // Attente fixe voulue : on prouve une absence, l'appui long (500 ms) doit avoir eu
      // le temps de se déclencher, doigt toujours posé.
      await page.waitForTimeout(HOLD_MS)
      await expectNoDetail(page)
      await touch(cdp, 'touchEnd')
      await settle(page)
      await expectNoDetail(page)

      // Témoin : un toucher simple ouvre bien le détail, l'absence ci-dessus n'est pas vide.
      await touch(cdp, 'touchStart', [await eventPoint(page, 0)])
      await touch(cdp, 'touchEnd')
      await expect(page.getByTestId(variant.detail)).toBeVisible()
    })

    test(`${variant.label} : un pincement vertical avec un doigt fixe change le zoom`, async ({
      page,
    }) => {
      await openTimeline(page, variant.name)
      const level = page.getByTestId('timeline-zoom-level')
      await expect(level).toHaveText('Mois')
      const scroller = page.getByTestId('timeline-scroll')
      if (variant.name === 'landscape') {
        // En paysage la frise commence trop bas pour loger les deux doigts.
        await scroller.evaluate((el) => el.scrollIntoView({ block: 'start' }))
        await settle(page)
      }
      // Sans marge de défilement, « la page ne défile pas » serait vrai d'office.
      expect(await scrollRoom(page)).toBeGreaterThan(MIN_SCROLL_PX)

      const zone = await scroller.evaluate(
        (el, { gutter, far }) => {
          const r = el.getBoundingClientRect()
          const x = (r.left + gutter + r.right) / 2
          const y = Math.min(r.bottom, window.innerHeight) - 20
          const inside = [y, y - far / 2, y - far].every((py) =>
            el.contains(document.elementFromPoint(x, py)),
          )
          return { x, y, inside }
        },
        { gutter: GUTTER_PX, far: PINCH_FAR_PX },
      )
      expect(zone.inside, 'les deux doigts restent dans la frise, à l’écran').toBe(true)

      // Doigt du bas immobile ; celui du haut monte, le sens qui ferait descendre la page.
      const fingers = (gap: number) => [
        { x: zone.x, y: zone.y },
        { x: zone.x, y: zone.y - gap },
      ]
      const cdp = await page.context().newCDPSession(page)
      const topBefore = await pageTop(page)
      await touch(cdp, 'touchStart', fingers(PINCH_NEAR_PX))
      for (let i = 1; i <= PINCH_STEPS; i++) {
        const gap = PINCH_NEAR_PX + ((PINCH_FAR_PX - PINCH_NEAR_PX) * i) / PINCH_STEPS
        await touch(cdp, 'touchMove', fingers(gap))
      }
      await touch(cdp, 'touchEnd')
      await expect(level).toHaveText('Semaine')
      // La page seule : le zoom recale légitimement le défilement horizontal de la frise.
      await settle(page)
      expect(await pageTop(page), 'la page ne défile pas').toBe(topBefore)
    })
  })
}
