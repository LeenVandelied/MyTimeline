import { type CDPSession, type Locator, type Page, type Route } from '@playwright/test'
import { expect, test } from './support/fixtures'
import { PROD } from './support/accounts'
import { ensureAuthenticated } from './support/auth'
import { sessionState } from './support/session'
import { measureHitSpan } from './support/touch-targets'

/**
 * #671 — Repli d'une catégorie sur téléphone : ce que ne couvre pas
 * `sprint-85-timeline-group-head.spec.ts` (hauteur, alignement des traits, glissement).
 *  1. Virtualisation verticale ACTIVE (88 lanes) : replier déplace les lanes suivantes, le
 *     modèle vertical doit le savoir, sinon une cale vide apparaît à l'écran.
 *  2. Zone qui réagit au toucher, mesurée par `elementFromPoint` : les événements des lanes
 *     voisines débordent sur l'en-tête en paysage.
 *  3. Pincement parti d'un en-tête (CDP, motif de `sprint-750-mobile-pinch-zoom-anchor`).
 *
 * DONNÉES : listing produits STUBBÉ, aucune écriture sur le compte PROD.
 */

test.use({ storageState: sessionState(PROD), hasTouch: true })

const PRODUCTS_LIST_RE = /\/api\/users\/[^/]+\/products(\?.*)?$/

const PHONES = [
  {
    name: 'portrait',
    testId: 'timeline-mobile-portrait',
    viewport: { width: 390, height: 844 },
    laneHeight: 44,
  },
  {
    name: 'paysage',
    testId: 'timeline-mobile-landscape',
    viewport: { width: 844, height: 390 },
    laneHeight: 34,
  },
] as const

type Category = { id: string; name: string; color: string }

const uuid = (prefix: string, n: number) =>
  `${prefix}-0000-4000-8000-${String(n).padStart(12, '0')}`

function isoDay(offsetDays: number): string {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mm}-${dd}`
}

/** Un événement = [décalage de début en jours, durée en jours (0 = ponctuel)]. */
function product(n: number, name: string, category: Category, spans: Array<[number, number]>) {
  const id = uuid('85b67100', n)
  return {
    id,
    name,
    color: null,
    category,
    events: spans.map(([start, days], i) => ({
      id: uuid('85c67100', n * 100 + i),
      title: `${name} · ${i + 1}`,
      type: days === 0 ? 'single' : 'duration',
      startDate: isoDay(start),
      endDate: isoDay(start + days),
      productId: id,
      color: '#1D4ED8',
      archived: false,
    })),
  }
}

const CAT = {
  top: { id: uuid('85a67100', 1), name: 'S671 Haut', color: '#1D4ED8' },
  middle: { id: uuid('85a67100', 2), name: 'S671 Milieu', color: '#15803D' },
  bottom: { id: uuid('85a67100', 3), name: 'S671 Bas', color: '#7E22CE' },
} as const satisfies Record<string, Category>

async function gotoTimeline(
  page: Page,
  products: unknown[],
  testId: string,
  heads: number,
): Promise<void> {
  await page.route(PRODUCTS_LIST_RE, async (route: Route) => {
    if (route.request().method() !== 'GET') return route.continue()
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(products),
    })
  })
  await ensureAuthenticated(page)
  await page.goto('/fr/timeline', { waitUntil: 'domcontentloaded' })
  await expect(page.getByTestId(testId)).toBeVisible()
  await expect(page.getByTestId('timeline-group-head')).toHaveCount(heads)
}

const head = (page: Page, category: Category): Locator =>
  page.locator(`[data-testid="timeline-group-head"][data-category="${category.name}"]`)
const cell = (page: Page, category: Category): Locator =>
  head(page, category).locator('.mt-tlm__group-cell')
const lane = (page: Page, title: string): Locator =>
  page.getByTestId('timeline-resource-title').filter({ hasText: title })

async function box(locator: Locator) {
  const b = await locator.boundingBox()
  expect(b, 'élément mesurable').not.toBeNull()
  return b!
}

/* ---------------------------------------------------------------------------
 * 1. Virtualisation verticale active.
 * ------------------------------------------------------------------------- */

/**
 * 88 lanes. Le haut replié, il en reste 68 : la virtualisation reste active (seuil 60).
 * 20 lanes repliées font 880 px en portrait et 680 px en paysage, plus que la marge de
 * rendu (`OVERSCAN_Y_PX` = 320) : un modèle qui ignore le repli laisse un vide visible.
 */
const TOP_LANES = 20
const MIDDLE_LANES = 60
const BOTTOM_LANES = 8
const middleTitle = (n: number) => `S671 M${String(n).padStart(2, '0')}`
const LARGE = [
  ...Array.from({ length: TOP_LANES }, (_, i) =>
    product(100 + i, `S671 H${String(i).padStart(2, '0')}`, CAT.top, [[i % 5, 1]]),
  ),
  ...Array.from({ length: MIDDLE_LANES }, (_, i) =>
    product(200 + i, middleTitle(i), CAT.middle, [[i % 7, 1]]),
  ),
  ...Array.from({ length: BOTTOM_LANES }, (_, i) =>
    product(300 + i, `S671 B${String(i).padStart(2, '0')}`, CAT.bottom, [[i % 3, 2]]),
  ),
]

/**
 * Points de l'écran où la frise ne peint ni lane ni en-tête (cale vide), tous les 10 px sur
 * la hauteur visible de la frise, sous sa règle. `probed` évite un résultat vide sans mesure.
 */
async function emptySpots(page: Page): Promise<{ probed: number; empty: string[] }> {
  return page.evaluate(() => {
    const scroll = document
      .querySelector('[data-testid="timeline-scroll"]')!
      .getBoundingClientRect()
    const ruler = document.querySelector('[data-testid="timeline-ruler"]')!.getBoundingClientRect()
    const empty: string[] = []
    let probed = 0
    const bottom = Math.min(window.innerHeight, scroll.bottom)
    for (let y = Math.max(ruler.bottom, 0) + 2; y < bottom - 2; y += 10) {
      probed += 1
      const el = document.elementFromPoint(scroll.left + 200, y)
      const row = el?.closest(
        '[data-testid="timeline-resource-row"], [data-testid="timeline-group-head"]',
      )
      if (!row) empty.push(`${y.toFixed(0)}:${el?.getAttribute('data-testid') ?? el?.tagName}`)
    }
    return { probed, empty }
  })
}

async function expectNoEmptySpot(page: Page, where: string): Promise<void> {
  await expect
    .poll(async () => (await emptySpots(page)).empty, { message: `${where} : aucune zone vide` })
    .toEqual([])
  expect((await emptySpots(page)).probed, `${where} : points sondés`).toBeGreaterThan(10)
}

/** Chaque lane montée est à « bas de l'en-tête + (rang − 1) × hauteur de lane ». */
async function expectLanesInPlace(page: Page, category: Category, height: number): Promise<void> {
  const rows = await head(page, category).evaluate((headEl) => {
    const headBottom = headEl.getBoundingClientRect().bottom
    return Array.from(
      headEl.parentElement!.querySelectorAll('[data-testid="timeline-resource-row"]'),
    ).map((row) => ({
      rank: Number(row.getAttribute('aria-posinset')),
      top: row.getBoundingClientRect().top - headBottom,
    }))
  })
  expect(rows.length, `${category.name} : des lanes sont montées`).toBeGreaterThan(0)
  for (const { rank, top } of rows) {
    expect(
      Math.abs(top - (rank - 1) * height),
      `${category.name} : lane ${rank} à sa place`,
    ).toBeLessThanOrEqual(1)
  }
}

/** Le milieu est trop long pour être monté en entier : la virtualisation est active. */
async function expectVirtualized(page: Page): Promise<void> {
  const mounted = await page.getByTestId('timeline-resource-row').count()
  expect(mounted, 'des lanes sont montées').toBeGreaterThan(0)
  expect(mounted, 'toutes les lanes ne sont pas montées').toBeLessThan(MIDDLE_LANES)
}

for (const phone of PHONES) {
  test.describe(`#671 frise mobile ${phone.name}`, () => {
    test.use({ viewport: phone.viewport })

    test(`88 lanes, en haut de la frise (${phone.name}) : replier puis déplier, aucune zone vide`, async ({
      page,
    }) => {
      await gotoTimeline(page, LARGE, phone.testId, 3)
      const top = head(page, CAT.top)
      await expectVirtualized(page)
      await expectNoEmptySpot(page, 'à l’ouverture')

      await cell(page, CAT.top).tap()
      await expect(top).toHaveAttribute('aria-expanded', 'false')
      await expectNoEmptySpot(page, 'repliée')
      await expectVirtualized(page)
      const folded = await box(top)
      const next = await box(head(page, CAT.middle))
      expect(
        Math.abs(next.y - (folded.y + folded.height)),
        'la catégorie suivante remonte sous l’en-tête replié',
      ).toBeLessThanOrEqual(1)
      await expectLanesInPlace(page, CAT.middle, phone.laneHeight)

      await cell(page, CAT.top).tap()
      await expect(top).toHaveAttribute('aria-expanded', 'true')
      await expectNoEmptySpot(page, 'dépliée')
      await expectVirtualized(page)
      await expectLanesInPlace(page, CAT.top, phone.laneHeight)
      const reopened = await box(top)
      const pushed = await box(head(page, CAT.middle))
      expect(
        Math.abs(pushed.y - (reopened.y + reopened.height + TOP_LANES * phone.laneHeight)),
        'la catégorie suivante redescend de la hauteur des lanes',
      ).toBeLessThanOrEqual(1)
    })

    test(`88 lanes, après défilement (${phone.name}) : replier puis déplier au-dessus de l’écran, aucune zone vide`, async ({
      page,
    }) => {
      await gotoTimeline(page, LARGE, phone.testId, 3)
      const top = head(page, CAT.top)
      await expect(lane(page, middleTitle(40)), 'pas encore montée').toHaveCount(0)
      // Amène la lane M30 au milieu de l'écran (défilement de PAGE).
      const middle = await box(head(page, CAT.middle))
      await page.evaluate(
        (y) => window.scrollBy({ top: y - window.innerHeight / 2, behavior: 'instant' }),
        middle.y + middle.height + 30.5 * phone.laneHeight,
      )
      await expect(lane(page, middleTitle(30))).toBeInViewport()
      // Repère : M40, montée avant comme après. Sans ancrage de défilement, retirer 20 lanes
      // fait sortir M30 par le haut de la bande rendue, ce qui est normal.
      const landmark = lane(page, middleTitle(40))
      await expect(top).not.toBeInViewport()
      await expectNoEmptySpot(page, 'après défilement')

      // Hors écran : au clavier et sans défilement, un toucher ramènerait l'en-tête à l'écran.
      const removed = TOP_LANES * phone.laneHeight
      for (const expanded of [false, true]) {
        const state = expanded ? 'dépliée' : 'repliée'
        const before = (await box(landmark)).y
        await top.evaluate((el: HTMLElement) => el.focus({ preventScroll: true }))
        await page.keyboard.press('Enter')
        await expect(top).toHaveAttribute('aria-expanded', String(expanded))
        await expectNoEmptySpot(page, state)
        await expectVirtualized(page)
        await expectLanesInPlace(page, CAT.middle, phone.laneHeight)
        await expect(landmark).toHaveCount(1)
        // Le navigateur peut compenser le retrait par ancrage de défilement : 0.
        const shift = Math.abs((await box(landmark)).y - before)
        expect(
          [0, removed].some((d) => Math.abs(shift - d) <= 1),
          `${state} : M40 décalée de ${shift} px, attendu 0 ou ${removed}`,
        ).toBe(true)
      }
    })

    test(`pincement parti d’un en-tête (${phone.name}) : zoome sans rien replier`, async ({
      page,
    }) => {
      await gotoTimeline(page, NEIGHBOURS, phone.testId, 2)
      const target = head(page, CAT.middle)
      await target.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
      const level = page.getByTestId('timeline-zoom-level')
      await expect(level).toHaveText('Mois')
      // Compte TOUTE bascule : deux doigts posés pourraient replier puis déplier.
      await page.evaluate(() => {
        const w = window as unknown as { __toggles: number }
        w.__toggles = 0
        const observer = new MutationObserver((records) => (w.__toggles += records.length))
        document
          .querySelectorAll('[data-testid="timeline-group-head"]')
          .forEach((el) => observer.observe(el, { attributeFilter: ['aria-expanded'] }))
      })
      const toggles = () =>
        page.evaluate(() => (window as unknown as { __toggles: number }).__toggles)

      const scroller = await box(page.getByTestId('timeline-scroll'))
      const b = await box(target)
      const center = { x: scroller.x + scroller.width / 2, y: b.y + b.height / 2 }
      const onHead = await target.evaluate(
        (el, xs) => xs.x.every((x) => el.contains(document.elementFromPoint(x, xs.y))),
        { x: [center.x - 50, center.x + 50], y: center.y },
      )
      expect(onHead, 'les deux doigts se posent sur l’en-tête').toBe(true)

      const cdp = await page.context().newCDPSession(page)
      await pinch(cdp, center, 100, 140)
      await expect(level, 'le pincement zoome').toHaveText('Semaine')
      // Un clic tardif (fin de geste) se verrait ici.
      await page.waitForTimeout(600)
      expect(await toggles(), 'aucune bascule pendant ni après le pincement').toBe(0)

      // Contrôle du compteur : un toucher simple, lui, replie.
      await cell(page, CAT.middle).tap()
      await expect(target).toHaveAttribute('aria-expanded', 'false')
      expect(await toggles(), 'le compteur voit une bascule').toBe(1)
    })
  })
}

/* ---------------------------------------------------------------------------
 * 2. Zone de toucher de l'en-tête, au nom et entre deux événements voisins.
 * ------------------------------------------------------------------------- */

/** Mêmes dates dans la lane au-dessus et dans la lane au-dessous de l'en-tête du milieu. */
const NEIGHBOURS = [
  product(1, 'S671 Dessus', CAT.top, [
    [-4, 5],
    [8, 0],
  ]),
  product(2, 'S671 Dessous', CAT.middle, [
    [-4, 5],
    [8, 0],
  ]),
]
/** Pas du balayage (px) : à 0,5 px, la mesure cachait une perte d'un pixel. C'est aussi la tolérance. */
const FINE_STEP = 0.1
/**
 * Planchers MESURÉS (px), rangée de 44 px calée sur un pixel entier. La valeur au nom sert de
 * témoin : sans aucun événement voisin, la rangée réagit sur 43 px et non 44, la lane du
 * dessous répond sur le dernier pixel. Cette perte n'est donc pas due aux événements, et
 * vaut aussi entre eux : 33 px en paysage, et non les 34 px que donne le calcul
 * (44 − 5,5 − 4,5 de débordement des voisins). Sa cause n'est pas établie.
 */
const NAME_FLOOR_PX = 43
const NEIGHBOURS_FLOOR_PX = { portrait: 42.5, paysage: 33 } as const

/** Cale le haut de la rangée sur un pixel entier (la page la pose à une fraction de pixel). */
async function alignToPixel(target: Locator): Promise<void> {
  const top = await target.evaluate((el) => {
    el.scrollIntoView({ block: 'center', behavior: 'instant' })
    const { top } = el.getBoundingClientRect()
    document.body.style.paddingTop = `${Math.ceil(top) - top}px`
    return el.getBoundingClientRect().top
  })
  expect(Math.abs(top - Math.round(top)), 'rangée sur un pixel entier').toBeLessThan(0.01)
}

for (const phone of PHONES) {
  test.describe(`#671 zone de toucher de l’en-tête, ${phone.name}`, () => {
    test.use({ viewport: phone.viewport })

    test(`au nom et entre deux événements (${phone.name})`, async ({ page }) => {
      await gotoTimeline(page, NEIGHBOURS, phone.testId, 2)
      const target = head(page, CAT.middle)
      await alignToPixel(target)
      const headBox = await box(target)
      const measure = async (spot: string, x: number) => {
        const m = await measureHitSpan(target, x - headBox.x, FINE_STEP)
        console.log(
          `[#671 zone ${phone.name}] ${spot} : ${m.height.toFixed(1)} px (dessus ${m.above}, dessous ${m.below})`,
        )
        expect(m.centerHit, `${spot} : le centre désigne l’en-tête`).toBe(true)
        return m
      }

      const nameBox = await box(cell(page, CAT.middle))
      const name = await measure('nom', nameBox.x + nameBox.width / 2)
      expect.soft(name.height, 'au nom').toBeGreaterThanOrEqual(NAME_FLOOR_PX - FINE_STEP)

      for (const [kind, n] of [
        ['durée', 1],
        ['ponctuel', 2],
      ] as const) {
        const [above, below] = ['Dessus', 'Dessous'].map((p) =>
          page.locator(`[data-testid="timeline-event"][data-event-title="S671 ${p} · ${n}"]`),
        )
        const a = await box(above)
        const b = await box(below)
        expect(Math.abs(a.x - b.x), `${kind} : même abscisse des deux côtés`).toBeLessThanOrEqual(1)
        const m = await measure(kind, b.x + Math.min(b.width / 2, 40))
        expect
          .soft(m.height, `${kind} : zone de toucher`)
          .toBeGreaterThanOrEqual(NEIGHBOURS_FLOOR_PX[phone.name] - FINE_STEP)
      }
    })
  })
}

/* ---------------------------------------------------------------------------
 * 3. Geste de pincement.
 * ------------------------------------------------------------------------- */

const PINCH_STEPS = 8

/** Deux doigts symétriques autour de `center`, écart `from` → `to` px. */
async function pinch(
  cdp: CDPSession,
  center: { x: number; y: number },
  from: number,
  to: number,
): Promise<void> {
  const points = (gap: number) => [
    { x: center.x - gap / 2, y: center.y, id: 1 },
    { x: center.x + gap / 2, y: center.y, id: 2 },
  ]
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points(from) })
  for (let i = 1; i <= PINCH_STEPS; i++) {
    const gap = from + ((to - from) * i) / PINCH_STEPS
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: points(gap) })
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
}
