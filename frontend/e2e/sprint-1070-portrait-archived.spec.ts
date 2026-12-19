import { type Locator, type Page, type Route } from '@playwright/test'
import { expect, test } from './support/fixtures'
import { SHARED } from './support/accounts'
import { sessionState } from './support/session'
import { ensureAuthenticated } from './support/auth'
import { neutralizeDevToolingPointerEvents } from './support/dev-tooling'
import { MIN_TARGET } from './support/touch-targets'

/**
 * #1070 — BARRE DE DURÉE ARCHIVÉE EN PORTRAIT (390×844). Même défaut que #1069 en paysage :
 * le grisage (`filter`) refait de la barre le bloc conteneur du pseudo de zone tactile,
 * que `overflow:hidden` rogne alors à la boîte de la barre. Une barre archivée doit se
 * toucher sur 44 px comme une barre active (spec `sprint-117-touch-targets`, #1070).
 *
 *  - T1 : même mesure `elementFromPoint` que #877, sur une barre archivée, avec une rangée
 *    en dessous (la lane s'allonge, la zone ne peut pas être rognée par la fin de la frise).
 *  - T2 : la barre reste grisée (`grayscale(1)` sur la barre ou un ancêtre) et garde son
 *    contour en pointillés, porté par un élément de même hauteur qu'avant (28 px, mesurée
 *    sur la base avant correctif), pas par un calque de zone tactile.
 *  - T3 : le `⋯` n'est pas grisé (ni lui ni un ancêtre).
 *
 * Listing produits STUBBÉ (événements `archived: true`), aucune écriture sur le compte.
 * La frise globale masque les archivés : la barre se mesure sur la fiche du produit.
 */
const BUDGET = 30_000
const HIT_STEP = 0.5
const HIT_RANGE = 40
// Hauteur de la boîte visible d'une barre portrait, mesurée avant correction.
const BAR_VISIBLE_HEIGHT = 28
const PRODUCTS_LIST_RE = /\/api\/users\/[^/]+\/products(\?.*)?$/
const ARCHIVED_TITLE =
  'S1070 Durée archivée au libellé volontairement très long pour être tronqué par la barre'

function isoDay(offsetDays: number): string {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mm}-${dd}`
}

const uuid = (prefix: string, n: number) =>
  `${prefix}-0000-4000-8000-${String(n).padStart(12, '0')}`

const CAT = { id: uuid('10700000', 1), name: 'S1070 Cibles', color: '#1D4ED8' }
const PRODUCT_ID = uuid('10710000', 41)

// Deuxième événement : chevauche la fin de la barre testée, passe en rangée dessous et
// reste à droite du centre de la barre mesurée.
const EVENTS = [
  { title: ARCHIVED_TITLE, offset: 20, days: 3 },
  { title: 'S1070 Dessous', offset: 22, days: 3 },
]

const ARCHIVED_PRODUCTS = [
  {
    id: PRODUCT_ID,
    name: 'S1070 Prod archivé',
    color: null,
    category: CAT,
    events: EVENTS.map((event, i) => ({
      id: uuid('10720000', 410 + i),
      title: event.title,
      type: 'duration',
      startDate: isoDay(event.offset),
      endDate: isoDay(event.offset + event.days),
      productId: PRODUCT_ID,
      color: '#1D4ED8',
      archived: true,
    })),
  },
]

async function stubProducts(page: Page): Promise<void> {
  await page.route(PRODUCTS_LIST_RE, async (route: Route) => {
    if (route.request().method() !== 'GET') {
      await route.continue()
      return
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(ARCHIVED_PRODUCTS),
    })
  })
}

test.describe('#1070 — frise mobile PORTRAIT (390×844) : barre de durée archivée', () => {
  test.use({ viewport: { width: 390, height: 844 }, storageState: sessionState(SHARED) })

  async function openArchived(page: Page): Promise<Locator> {
    await neutralizeDevToolingPointerEvents(page)
    await stubProducts(page)
    await ensureAuthenticated(page)
    // Un archivé s'affiche sur la fiche produit, onglet « tous » (#307).
    await page.goto(`/fr/products/${PRODUCT_ID}`, { waitUntil: 'domcontentloaded' })
    await page.getByTestId('product-detail-filter-all').click({ timeout: BUDGET })
    await expect(page.getByTestId('timeline-mobile-portrait')).toBeVisible({ timeout: BUDGET })
    const bar = page.locator(`[data-testid="timeline-event"][data-event-title="${ARCHIVED_TITLE}"]`)
    await expect(bar).toHaveCount(1)
    await expect(bar).toBeVisible({ timeout: BUDGET })
    // Prémisse : la barre est bien archivée (sinon on mesurerait une barre active).
    await expect(bar).toHaveAttribute('data-archived', 'true')
    // Instant : pas de défilement animé pendant la mesure.
    await bar.evaluate((el) =>
      el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }),
    )
    return bar
  }

  test('portrait archived duration bar hitbox is at least 44px', async ({ page }) => {
    const bar = await openArchived(page)
    const m = await bar.evaluate(
      (el, p) => {
        const box = el.getBoundingClientRect()
        const x = box.left + box.width / 2
        const cy = box.top + box.height / 2
        const hits = (y: number): boolean => {
          const hit = document.elementFromPoint(x, y)
          return hit !== null && (hit === el || el.contains(hit))
        }
        let top = cy
        let bottom = cy
        if (hits(cy)) {
          while (top - p.step >= cy - p.range && hits(top - p.step)) top -= p.step
          while (bottom + p.step <= cy + p.range && hits(bottom + p.step)) bottom += p.step
        }
        const describe = (y: number): string => {
          const n = document.elementFromPoint(x, y)
          return n ? `${n.tagName}.${(n.getAttribute('class') ?? '').slice(0, 40)}` : 'null'
        }
        const lane = el.closest('[data-testid="timeline-resource-row"]')
        return {
          box: `${box.width.toFixed(1)}x${box.height.toFixed(1)}`,
          lane: lane ? lane.getBoundingClientRect().height : 0,
          centerHit: hits(cy),
          height: bottom - top + p.step,
          above: describe(top - p.step),
          below: describe(bottom + p.step),
        }
      },
      { step: HIT_STEP, range: HIT_RANGE },
    )
    console.log(
      `[#1070 hitbox barre archivée portrait] boîte=${m.box} lane=${m.lane}px zone touchable=${m.height}px (centre touché=${m.centerHit}) — au-dessus : ${m.above} ; au-dessous : ${m.below}`,
    )
    // Prémisse : la lane est allongée par la rangée du dessous (plus de 44 px).
    expect(m.lane, 'hauteur de la lane (une rangée dessous)').toBeGreaterThan(44)
    expect(m.centerHit, 'le centre de la barre archivée désigne la barre').toBe(true)
    // Même convention des bords que #877 : seuil = 44 + un pas.
    expect(m.height, 'hauteur de la zone qui réagit au toucher').toBeGreaterThanOrEqual(
      MIN_TARGET + HIT_STEP,
    )
  })

  test('portrait archived duration bar stays greyed out', async ({ page }) => {
    const bar = await openArchived(page)
    const m = await bar.evaluate(
      (el, p) => {
        // Le grisage peut être porté par la barre ou un ancêtre (jusqu'à la frise).
        const chain: Element[] = []
        for (
          let n: Element | null = el;
          n !== null && n.getAttribute('data-testid') !== 'timeline-mobile-portrait';
          n = n.parentElement
        ) {
          chain.push(n)
        }
        const filters = chain.map((n) => getComputedStyle(n).filter)
        const parts = [el, ...Array.from(el.querySelectorAll('*'))]
        const own = getComputedStyle(el)
        // Pointillé : porté par un élément qui a la boîte visible de la barre, pas par un
        // calque plus haut (zone tactile de 44 px).
        const dashedBoxes = parts
          .filter((n) => {
            const s = getComputedStyle(n)
            return (
              (s.outlineStyle === 'dashed' && parseFloat(s.outlineWidth) > 0) ||
              (s.borderStyle.includes('dashed') && parseFloat(s.borderTopWidth) > 0)
            )
          })
          .map((n) => n.getBoundingClientRect().height)
        return {
          filters,
          greyFilter: filters.some((f) => /grayscale\(1\)|grayscale\(100%\)/.test(f)),
          dashedBoxes,
          dashedOnVisibleBox: dashedBoxes.some((h) => Math.abs(h - p.visible) <= 1),
          outline: `${own.outlineStyle} ${own.outlineWidth}`,
        }
      },
      { visible: BAR_VISIBLE_HEIGHT },
    )
    console.log(
      `[#1070 grisage barre archivée portrait] filtres=${JSON.stringify(m.filters)} contour=${m.outline} hauteurs des éléments en pointillés=${JSON.stringify(m.dashedBoxes)}`,
    )
    expect(m.greyFilter, 'la barre archivée est grisée (elle ou un ancêtre)').toBe(true)
    expect(
      m.dashedOnVisibleBox,
      `le pointillé est porté par un élément de ${BAR_VISIBLE_HEIGHT} px (boîte visible de la barre)`,
    ).toBe(true)
  })

  test('portrait archived duration bar keeps its more button out of the grey filter', async ({
    page,
  }) => {
    const bar = await openArchived(page)
    const more = page
      .locator('.mt-tlm__evt-wrap')
      .filter({ has: page.locator(`[data-event-title="${ARCHIVED_TITLE}"]`) })
      .getByTestId('timeline-event-more')
    await expect(more).toBeVisible()
    // Prémisse : la barre, elle, est grisée (sinon le test serait vacant).
    const barGrey = await bar.evaluate((el) => {
      for (
        let n: Element | null = el;
        n !== null && n.getAttribute('data-testid') !== 'timeline-mobile-portrait';
        n = n.parentElement
      ) {
        if (/grayscale/.test(getComputedStyle(n).filter)) return true
      }
      return false
    })
    expect(barGrey, 'la barre archivée est grisée').toBe(true)
    const m = await more.evaluate((el) => {
      const filtered: string[] = []
      for (
        let n: Element | null = el;
        n !== null && n.getAttribute('data-testid') !== 'timeline-mobile-portrait';
        n = n.parentElement
      ) {
        const f = getComputedStyle(n).filter
        if (f !== 'none') filtered.push(`${n.tagName}.${n.getAttribute('class') ?? ''}=${f}`)
      }
      for (const n of Array.from(el.querySelectorAll('*'))) {
        const f = getComputedStyle(n).filter
        if (f !== 'none') filtered.push(`${n.tagName}=${f}`)
      }
      return { filtered }
    })
    console.log(`[#1070 ⋯ barre archivée portrait] éléments filtrés=${JSON.stringify(m.filtered)}`)
    expect(m.filtered, 'ni le ⋯, ni ses ancêtres, ni son icône ne portent de filtre').toEqual([])
  })
})
