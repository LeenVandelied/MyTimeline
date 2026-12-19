import { type Locator, type Page } from '@playwright/test'
import { expect, test } from './support/fixtures'
import { SHARED } from './support/accounts'
import { sessionState } from './support/session'
import { ensureAuthenticated } from './support/auth'
import { neutralizeDevToolingPointerEvents } from './support/dev-tooling'
import { stubProduct, stubProducts } from './support/timeline-stub'
import { HIT_STEP, MIN_TARGET, measureHitSpan } from './support/touch-targets'

/**
 * #1070 — BARRE DE DURÉE ARCHIVÉE EN PORTRAIT (390×844). Même défaut que #1069 en paysage :
 * le grisage (`filter`) refait de la barre le bloc conteneur du pseudo de zone tactile,
 * que `overflow:hidden` rogne alors à la boîte de la barre. Une barre archivée doit se
 * toucher sur 44 px comme une barre active (spec `sprint-117-touch-targets`, #1070).
 *
 *  - T1 : même mesure `elementFromPoint` que #877, sur une barre archivée, avec une rangée
 *    en dessous (la lane s'allonge).
 *  - T1 bis : le cas RÉEL de la fiche produit, une lane, une barre archivée, rien dessous.
 *  - T2 : la barre reste grisée (`grayscale(1)` sur la barre ou un ancêtre) et garde son
 *    contour en pointillés, porté par un élément de même hauteur qu'avant (28 px, mesurée
 *    sur la base avant correctif), pas par un calque de zone tactile.
 *  - T3 : le `⋯` n'est pas grisé (ni lui ni un ancêtre).
 *
 * Listing produits STUBBÉ (événements `archived: true`), aucune écriture sur le compte.
 * La frise globale masque les archivés : la barre se mesure sur la fiche du produit.
 */
const BUDGET = 30_000
// Hauteur de la boîte visible d'une barre portrait, mesurée avant correction.
const BAR_VISIBLE_HEIGHT = 28
const ARCHIVED_TITLE =
  'S1070 Durée archivée au libellé volontairement très long pour être tronqué par la barre'

// Deuxième événement : chevauche la fin de la barre testée, passe en rangée dessous et
// reste à droite du centre de la barre mesurée.
const STACKED = stubProduct(41, 'S1070 Prod archivé', [
  { title: ARCHIVED_TITLE, type: 'duration', offset: 20, days: 3, archived: true },
  { title: 'S1070 Dessous', type: 'duration', offset: 22, days: 3, archived: true },
])
// Cas réel de la fiche produit : une lane, une rangée, rien dessous.
const ALONE = stubProduct(42, 'S1070 Prod archivé seul', [
  { title: ARCHIVED_TITLE, type: 'duration', offset: 20, days: 3, archived: true },
])

test.describe('#1070 — frise mobile PORTRAIT (390×844) : barre de durée archivée', () => {
  test.use({ viewport: { width: 390, height: 844 }, storageState: sessionState(SHARED) })

  async function openArchived(page: Page, prod: typeof STACKED): Promise<Locator> {
    await neutralizeDevToolingPointerEvents(page)
    await stubProducts(page, [prod])
    await ensureAuthenticated(page)
    // Un archivé s'affiche sur la fiche produit, onglet « tous » (#307).
    await page.goto(`/fr/products/${prod.id}`, { waitUntil: 'domcontentloaded' })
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
    const bar = await openArchived(page, STACKED)
    const m = await measureHitSpan(bar)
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

  test('portrait archived duration bar alone in its lane keeps a 44px hitbox', async ({ page }) => {
    const bar = await openArchived(page, ALONE)
    const m = await measureHitSpan(bar)
    console.log(
      `[#1070 hitbox barre archivée seule portrait] boîte=${m.box} lane=${m.lane}px zone touchable=${m.height}px (centre touché=${m.centerHit}) — au-dessus : ${m.above} ; au-dessous : ${m.below}`,
    )
    // Prémisse : une seule rangée, la lane garde sa hauteur de base.
    expect(m.lane, 'hauteur de la lane (une seule rangée)').toBeCloseTo(44, 0)
    expect(m.centerHit, 'le centre de la barre archivée désigne la barre').toBe(true)
    // Seuil = 44 px exacts (88 points au demi-pixel). Le seuil « 44 + un pas » des autres
    // cas demande un débordement sous la lane, que la frise rogne sous la dernière lane
    // (au-dessous : `.mt-tlm__minimap`) : il ne peut pas tenir ici.
    expect(m.height, 'hauteur de la zone qui réagit au toucher').toBeGreaterThanOrEqual(
      MIN_TARGET,
    )
  })

  test('portrait archived duration bar stays greyed out', async ({ page }) => {
    const bar = await openArchived(page, STACKED)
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
    const bar = await openArchived(page, STACKED)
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
