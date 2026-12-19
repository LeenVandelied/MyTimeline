import { type Locator, type Page } from '@playwright/test'
import { expect, test } from './support/fixtures'
import { SHARED } from './support/accounts'
import { sessionState } from './support/session'
import { ensureAuthenticated } from './support/auth'
import { neutralizeDevToolingPointerEvents } from './support/dev-tooling'
import { stubProduct, stubProducts } from './support/timeline-stub'
import { measureBoxCoverage } from './support/touch-targets'

/**
 * #1070 — ZONE TACTILE DES BARRES PORTRAIT ET VOISINS (390×844). La zone de 44 px d'une barre
 * (`::before`, plus `::after` sous la lane) ne doit rien voler à ses voisins : chaque point de
 * la boîte d'un pin ou d'une barre doit désigner ce pin ou cette barre.
 *
 *  - pin en rangée 0, barre en rangée 1 qui le chevauche en x, dans la MÊME lane : la zone de
 *    la barre ne couvre pas le bas du pin ;
 *  - deux barres qui se chevauchent dans la même lane : le `::after` de la barre du dessus
 *    ne vole pas de bande à la barre de la rangée 1 ;
 *  - barre dans la lane du dessus, pin à l'aplomb dans la lane du dessous : le `::after` de
 *    la barre ne couvre pas le haut du pin.
 *
 * Mesure par `elementFromPoint` (`measureBoxCoverage`). Listing STUBBÉ, aucune écriture.
 */
const BUDGET = 30_000
const PIN = 'S1070 Pin rangée 0'
const BAR_UNDER_PIN = 'S1070 Barre rangée 1'
const BAR_A = 'S1070 Barre rangée 0'
const BAR_B = 'S1070 Barre chevauchante'
const BAR_LANE_ABOVE = 'S1070 Barre lane dessus'
const PIN_LANE_BELOW = 'S1070 Pin lane dessous'

const PIN_OVER_BAR = [
  // Le ponctuel démarre le premier (rangée 0), la barre commence un jour plus tard dans
  // l'emprise de son libellé : rangée 1, et elle passe sous le pin en x.
  stubProduct(51, 'S1070 Prod pin et barre', [
    { title: PIN, type: 'single', offset: 20, days: 0 },
    { title: BAR_UNDER_PIN, type: 'duration', offset: 21, days: 10 },
  ]),
]
const BAR_OVER_BAR = [
  stubProduct(52, 'S1070 Prod deux barres', [
    { title: BAR_A, type: 'duration', offset: 20, days: 8 },
    { title: BAR_B, type: 'duration', offset: 21, days: 8 },
  ]),
]
const BAR_OVER_PIN = [
  stubProduct(53, 'S1070 Prod barre dessus', [
    { title: BAR_LANE_ABOVE, type: 'duration', offset: 18, days: 8 },
  ]),
  stubProduct(54, 'S1070 Prod pin dessous', [
    { title: PIN_LANE_BELOW, type: 'single', offset: 20, days: 0 },
  ]),
]

test.describe('#1070 — frise mobile PORTRAIT (390×844) : zone tactile et voisins', () => {
  test.use({ viewport: { width: 390, height: 844 }, storageState: sessionState(SHARED) })

  async function open(page: Page, products: unknown[], centerOn: string): Promise<void> {
    await neutralizeDevToolingPointerEvents(page)
    await stubProducts(page, products)
    await ensureAuthenticated(page)
    await page.goto('/fr/timeline', { waitUntil: 'domcontentloaded' })
    await expect(page.getByTestId('timeline-mobile-portrait')).toBeVisible({ timeout: BUDGET })
    const target = event(page, centerOn)
    await expect(target).toHaveCount(1)
    await expect(target).toBeVisible({ timeout: BUDGET })
    // Instant : pas de défilement animé pendant la mesure.
    await target.evaluate((el) =>
      el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }),
    )
  }

  const event = (page: Page, title: string): Locator =>
    page.locator(`[data-testid="timeline-event"][data-event-title="${title}"]`)

  test('portrait pin above an overlapping bar in the same lane keeps its whole box', async ({
    page,
  }) => {
    await open(page, PIN_OVER_BAR, PIN)
    const m = await measureBoxCoverage(event(page, PIN), event(page, BAR_UNDER_PIN))
    console.log(
      `[#1070 pin au-dessus d'une barre] colonne commune=${m.overlap.toFixed(1)}px points sondés=${m.probed} volés=${m.stolen.length}${m.stolen.length ? ` — ${m.stolen.slice(0, 4).join(' ; ')}` : ''}`,
    )
    // Prémisses : le pin et la barre sont dans la même lane et se chevauchent en x.
    const sameLane = await page.evaluate(
      ([a, b]) => {
        const lane = (t: string) =>
          document
            .querySelector(`[data-event-title="${t}"]`)
            ?.closest('[data-testid="timeline-resource-row"]')
        return lane(a) !== null && lane(a) === lane(b)
      },
      [PIN, BAR_UNDER_PIN],
    )
    expect(sameLane, 'le pin et la barre sont dans la même lane').toBe(true)
    expect(m.overlap, 'colonne commune au pin et à la barre').toBeGreaterThan(10)
    expect(m.stolen, 'points du pin qui désignent autre chose').toEqual([])
  })

  test('portrait stacked bars: the lower row bar is not covered by the upper bar zone', async ({
    page,
  }) => {
    await open(page, BAR_OVER_BAR, BAR_B)
    const m = await measureBoxCoverage(event(page, BAR_B), event(page, BAR_A))
    console.log(
      `[#1070 barres empilées] colonne commune=${m.overlap.toFixed(1)}px points sondés=${m.probed} volés=${m.stolen.length}${m.stolen.length ? ` — ${m.stolen.slice(0, 4).join(' ; ')}` : ''}`,
    )
    const lane = await event(page, BAR_B).evaluate(
      (el) =>
        el.closest('[data-testid="timeline-resource-row"]')?.getBoundingClientRect().height ?? 0,
    )
    expect(lane, 'la lane est empilée (plus de 44 px)').toBeGreaterThan(44)
    expect(m.overlap, 'colonne commune aux deux barres').toBeGreaterThan(10)
    expect(m.stolen, 'points de la barre de la rangée 1 qui désignent autre chose').toEqual([])
  })

  test('portrait bar above a pin in the lane below: the pin keeps its whole box', async ({
    page,
  }) => {
    await open(page, BAR_OVER_PIN, PIN_LANE_BELOW)
    const m = await measureBoxCoverage(event(page, PIN_LANE_BELOW), event(page, BAR_LANE_ABOVE))
    console.log(
      `[#1070 barre au-dessus d'un pin] colonne commune=${m.overlap.toFixed(1)}px points sondés=${m.probed} volés=${m.stolen.length}${m.stolen.length ? ` — ${m.stolen.slice(0, 4).join(' ; ')}` : ''}`,
    )
    expect(m.overlap, 'colonne commune à la barre et au pin').toBeGreaterThan(10)
    expect(m.stolen, 'points du pin qui désignent autre chose').toEqual([])
  })
})
