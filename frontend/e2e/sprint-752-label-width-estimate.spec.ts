import { test, expect } from './support/fixtures'
import { type Page, type Route } from '@playwright/test'
import { ensureAuthenticated } from './support/auth'
import { PROD } from './support/accounts'
import { sessionState } from './support/session'

/**
 * #752 — L'ESTIMATION DE LARGEUR DES LIBELLÉS (`label-reserve.ts`) CONTRE LA LARGEUR RÉELLE.
 *
 * L'estimation (0,525 em de chasse moyenne, glyphe de série `↻ ` compté pour 3 caractères)
 * a été calibrée sur 12 titres en minuscules. Ni la largeur réelle du glyphe ni celle de
 * titres en CAPITALES n'avaient été mesurées. Cette spec les mesure dans un vrai
 * navigateur, avec la police réellement appliquée aux libellés de la frise (jsdom ne
 * mesure aucun texte), et les compare à l'estimation :
 *  1. le glyphe de série `↻ ` mesuré reste proche des 3 caractères comptés ;
 *  2. chaque titre en capitales (fr, de, en, es) tient dans sa place réservée
 *     (`--mt-label-max`), et la place réservée ne dépasse pas sa largeur mesurée de plus
 *     du seuil en moyenne ;
 *  3. aucun libellé qui tient dans 240 px n'est coupé par une ellipse.
 *
 * SEUIL RETENU (décision du plan de sprint) : régler les constantes dès qu'un titre
 * mesuré est plus large que sa place réservée, ou que la place réservée dépasse la
 * largeur mesurée de plus de 10 % en moyenne sur l'échantillon.
 *
 * Constantes recopiées de `label-reserve.ts` (et non importées : le module tire `@/…` à
 * l'exécution) — à tenir alignées. Aucune écriture sur le compte : listing STUBBÉ.
 */

test.use({ storageState: sessionState(PROD) })

const PRODUCTS_LIST_RE = /\/api\/users\/[^/]+\/products(\?.*)?$/
/** `LABEL_CHAR_WIDTH_PX.desktop` (12 px × 0,525). */
const CHAR_WIDTH_PX = 6.3
/** `RECURRENCE_PREFIX_CHARS` : largeur comptée pour `↻ `, en caractères moyens. */
const RECURRENCE_PREFIX_CHARS = 3
/** `LABEL_MAX_WIDTH_PX` : plafond de largeur d'un libellé. */
const LABEL_MAX_WIDTH_PX = 240
/** Seuil retenu : écart relatif toléré entre place réservée et largeur mesurée. */
const GAP_THRESHOLD = 0.1

/** Titres en capitales, quatre langues. */
const UPPERCASE_TITLES = [
  'RENOUVELLEMENT ASSURANCE HABITATION',
  'CONTRÔLE TECHNIQUE',
  'GARANTIE LAVE-LINGE',
  'KFZ-HAFTPFLICHTVERSICHERUNG',
  'STEUERERKLÄRUNG ABGEBEN',
  'CAR INSURANCE RENEWAL',
  'BOILER ANNUAL SERVICE',
  'REVISIÓN TÉCNICA DEL VEHÍCULO',
  'RENOVACIÓN DEL SEGURO DE HOGAR',
]
/** Titre de la série récurrente (le glyphe `↻ ` le précède). */
const RECURRING_TITLE = 'Contrôle technique'

function isoDay(offsetDays: number): string {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mm}-${dd}`
}

const uuid = (prefix: string, n: number) =>
  `${prefix}-0000-4000-8000-${String(n).padStart(12, '0')}`

const CATEGORY = { id: uuid('752a0752', 1), name: 'S752 Largeur', color: '#1D4ED8' }

function product(n: number, title: string, recurring: boolean) {
  const id = uuid('752b0752', n)
  return {
    id,
    name: `S752 Lane ${String(n).padStart(2, '0')}`,
    color: null,
    category: CATEGORY,
    events: [
      {
        id: uuid('752c0752', n),
        title,
        type: 'single',
        startDate: isoDay(2),
        endDate: isoDay(2),
        productId: id,
        color: CATEGORY.color,
        archived: false,
        ...(recurring ? { isRecurring: true, recurrenceUnit: 'MONTH' } : {}),
      },
    ],
  }
}

const PRODUCTS = [
  ...UPPERCASE_TITLES.map((title, i) => product(i + 1, title, false)),
  product(UPPERCASE_TITLES.length + 1, RECURRING_TITLE, true),
]

async function openTimeline(page: Page): Promise<void> {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.route(PRODUCTS_LIST_RE, async (route: Route) => {
    if (route.request().method() !== 'GET') {
      await route.continue()
      return
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(PRODUCTS),
    })
  })
  await ensureAuthenticated(page)
  await page.goto('/fr/timeline', { waitUntil: 'domcontentloaded' })
  await expect(page.getByTestId('timeline-view')).toHaveAttribute('data-layout', 'screen')
  await expect(page.getByTestId('timeline-resource-row')).toHaveCount(PRODUCTS.length)
  await expect(page.getByTestId('timeline-event')).toHaveCount(PRODUCTS.length, {
    timeout: 15_000,
  })
  await page.evaluate(() => document.fonts.ready)
}

type LabelReading = {
  title: string
  /** Largeur réservée au libellé (`--mt-label-max`, calculée par l'estimation). */
  reservedPx: number
  /** Largeur naturelle du libellé, sans plafond, glyphe de série compris. */
  naturalPx: number
  /** Texte coupé par l'ellipse dans le rendu réel. */
  clipped: boolean
  /** Largeur du glyphe de série `↻ ` (0 sans série). */
  glyphPx: number
}

/** Relève chaque libellé de pin de l'échantillon, dans la police réellement rendue. */
async function readLabels(page: Page, titles: string[]): Promise<LabelReading[]> {
  return page.getByTestId('timeline-scroll').evaluate((el, titles) => {
    return titles.map((title) => {
      const pill = el.querySelector(`[data-testid="timeline-event"][data-event-title="${title}"]`)
      const label = pill?.querySelector<HTMLElement>('.mt-evt-pin__label')
      if (!label) throw new Error(`libellé de pin « ${title} » introuvable`)
      const reservedPx = parseFloat(getComputedStyle(label).maxWidth)
      const clipped = label.scrollWidth > label.clientWidth
      // Largeur naturelle : plafond levé le temps de la lecture, puis restitué.
      const previous = label.style.maxWidth
      label.style.maxWidth = 'none'
      const naturalPx = label.getBoundingClientRect().width
      label.style.maxWidth = previous
      const glyph = label.querySelector<HTMLElement>('.mt-evt-pin__recur')
      return {
        title,
        reservedPx,
        naturalPx,
        clipped,
        glyphPx: glyph ? glyph.getBoundingClientRect().width : 0,
      }
    })
  }, titles)
}

test.describe('#752 estimation de largeur des libellés contre la police réelle', () => {
  test('le symbole de série mesuré dans le navigateur reste proche des 3 caractères moyens comptés par l’estimation', async ({
    page,
  }) => {
    await openTimeline(page)
    const [reading] = await readLabels(page, [RECURRING_TITLE])
    const counted = RECURRENCE_PREFIX_CHARS * CHAR_WIDTH_PX
    console.log(`[#752] glyphe de série : mesuré ${reading.glyphPx} px, compté ${counted} px`)
    expect(reading.glyphPx, 'le glyphe de série est rendu').toBeGreaterThan(0)
    expect(Math.abs(reading.glyphPx - counted) / counted).toBeLessThanOrEqual(GAP_THRESHOLD)
  })

  test('des titres en capitales en quatre langues mesurés dans le navigateur ne dépassent pas leur place réservée', async ({
    page,
  }) => {
    await openTimeline(page)
    const readings = await readLabels(page, UPPERCASE_TITLES)
    for (const r of readings) {
      console.log(
        `[#752] ${r.title} : mesuré ${r.naturalPx.toFixed(1)} px, réservé ${r.reservedPx} px, ` +
          `estimé ${Math.ceil(Array.from(r.title).length * CHAR_WIDTH_PX)} px`,
      )
    }
    // Au-delà de 240 px le plafond coupe quoi que fasse l'estimation : hors de la phrase.
    const fitting = readings.filter((r) => r.naturalPx <= LABEL_MAX_WIDTH_PX)
    // Prémisse : l'échantillon contient bien des titres qui tiennent (non vacant).
    expect(fitting.length).toBeGreaterThan(0)
    for (const r of fitting) {
      expect(
        r.naturalPx,
        `« ${r.title} » mesuré ${r.naturalPx} px pour ${r.reservedPx} px réservés`,
      ).toBeLessThanOrEqual(r.reservedPx)
    }
    // Écart moyen entre place réservée et largeur mesurée, sur ces mêmes titres.
    const gaps = fitting.map((r) => (r.reservedPx - r.naturalPx) / r.naturalPx)
    const meanGap = gaps.reduce((a, b) => a + b, 0) / gaps.length
    console.log(`[#752] écart moyen réservé / mesuré : ${(meanGap * 100).toFixed(1)} %`)
    expect(meanGap).toBeLessThanOrEqual(GAP_THRESHOLD)
  })

  test('aucun titre de l’échantillon qui tient dans 240 px n’est coupé par des points de suspension', async ({
    page,
  }) => {
    await openTimeline(page)
    const readings = await readLabels(page, [...UPPERCASE_TITLES, RECURRING_TITLE])
    const fitting = readings.filter((r) => r.naturalPx <= LABEL_MAX_WIDTH_PX)
    // Prémisse : l'échantillon contient bien des titres qui tiennent (non vacant).
    expect(fitting.length).toBeGreaterThan(0)
    for (const r of fitting) {
      expect(r.clipped, `« ${r.title} » (${r.naturalPx} px) coupé pour ${r.reservedPx} px`).toBe(
        false,
      )
    }
  })
})
