import { type Locator, type Page, type Route } from '@playwright/test'
import { expect, test } from './support/fixtures'
import { SHARED } from './support/accounts'
import { sessionState } from './support/session'
import { ensureAuthenticated } from './support/auth'
import { neutralizeDevToolingPointerEvents } from './support/dev-tooling'
import {
  EPS,
  MIN_TARGET,
  expectAllTouchable,
  expectClickableBox,
  expectHitbox,
} from './support/touch-targets'

/**
 * #837 (Sprint 117) — CIBLES TACTILES RESTANTES : tiroir mobile du tableau de bord et
 * `⋯` de la frise PAYSAGE. Suite de #767 (`sprint-112-touch-targets.spec.ts`).
 *
 * MESURER D'ABORD (PAT-S99-001) : cette spec est l'oracle, les chiffres relevés avant
 * correction sont dans `docs/memory/sprints/sprint-117/issue-837-done.md`.
 *
 * SURFACES :
 *  1. TIROIR (`dashboard-mobile-drawer`, 375 px) : TOUS ses contrôles (fermer,
 *     langue, thème, déconnexion) par requête DOM, profil complet (`expectAllTouchable`).
 *     Le bouton de déconnexion est un `<Button>` sans `size` (cva `h-9` = 36 px) : il
 *     reçoit `TOUCH_TARGET_BUTTON` (`max-md:h-11`). Garde desktop : le même tiroir,
 *     viewport élargi à 1024 px, rend la déconnexion à 36 px (le `max-md:` est inerte).
 *  2. `⋯` DE LA FRISE PAYSAGE (`TimelineMobileLandscape`, 844×390) : la boîte fait 44×44
 *     (`.mt-tlm__evt-more`) mais la lane dense n'en fait que 34 — elle déborde de 5 px de
 *     chaque côté, et la lane SUIVANTE (`position:relative`, plus loin dans le DOM) se
 *     peint par-dessus le débordement bas (PIT-S91-003). `expectClickableBox` sonde 8
 *     points de bord par `elementFromPoint` : la boîte seule ne verrait rien. Mesuré sur
 *     un PONCTUEL (wrap `--pin`, déjà en `z-index:1` depuis #594) ET sur une DURÉE, chacun
 *     suivi d'une lane — sans lane au-dessous la mesure serait vacante.
 *
 * DONNÉES. Tiroir : compte `SHARED`, aucune action (on ne bascule ni thème ni langue,
 * on ne se déconnecte pas). Frise : listing produits STUBBÉ (motif `sprint-91-event-pin`),
 * aucune écriture sur le compte.
 *
 * CE QUE LA SPEC NE PROUVE PAS : deux `⋯` À LA MÊME DATE dans deux lanes paysage
 * adjacentes (pas de 34 px pour deux cibles de 44) se chevauchent forcément de 10 px —
 * limite géométrique de la densité paysage, pas un recouvrement par la lane.
 */

const TOUCH = { tag: '#837' } as const
const BUDGET = 30_000

test.describe('#837 — tiroir mobile du tableau de bord (375 px)', () => {
  test.use({ viewport: { width: 375, height: 812 }, storageState: sessionState(SHARED) })

  async function openDrawer(page: Page): Promise<Locator> {
    await neutralizeDevToolingPointerEvents(page)
    await ensureAuthenticated(page)
    await page.goto('/fr/dashboard', { waitUntil: 'domcontentloaded', timeout: BUDGET })
    await expect(page.getByTestId('dashboard')).toBeVisible({ timeout: BUDGET })
    const hamburger = page.getByTestId('dashboard-mobile-menu-button')
    const drawer = page.getByTestId('dashboard-mobile-drawer')
    await expect(hamburger).toBeVisible()
    // Ouvrir est IDEMPOTENT : le réessai absorbe un premier clic perdu avant hydratation
    // (motif `sprint-111-theme-toggle-unified`).
    await expect(async () => {
      if (!(await drawer.isVisible())) await hamburger.click()
      await expect(drawer).toBeVisible({ timeout: 2_000 })
    }).toPass({ timeout: BUDGET })
    return drawer
  }

  test('tous les contrôles du tiroir >= 44×44', async ({ page }) => {
    const drawer = await openDrawer(page)
    await expect(drawer.getByTestId('dashboard-mobile-drawer-logout')).toBeVisible()
    // fermer + déclencheur de langue + bascule de thème + déconnexion.
    await expectAllTouchable('tiroir', drawer, 4, TOUCH)
    // Le déclencheur de langue n'atteint 44 px que par son `::before` (compté par le
    // profil complet) : sa zone CLIQUABLE se prouve à part, un ancêtre pourrait la rogner.
    await expectHitbox(
      'tiroir — langue',
      drawer.getByRole('button', { name: 'Changer de langue' }),
      TOUCH,
    )
  })

  test('desktop : la déconnexion du tiroir garde la hauteur de la cva (36 px)', async ({
    page,
  }) => {
    const drawer = await openDrawer(page)
    // Le tiroir ne s'ouvre que sous 768 px (hamburger `md:hidden`) : on l'élargit APRÈS
    // ouverture pour prouver que `max-md:h-11` ne change rien au-dessus de 768 px.
    await page.setViewportSize({ width: 1024, height: 768 })
    const logout = drawer.getByTestId('dashboard-mobile-drawer-logout')
    await expect(logout).toBeVisible()
    await expect.poll(async () => (await logout.boundingBox())?.height).toBe(36)
  })
})

/* ------------------------------------------------------------------------------- */

const PRODUCTS_LIST_RE = /\/api\/users\/[^/]+\/products(\?.*)?$/
const PIN_TITLE = 'S117 Ponctuel'
const BAR_TITLE = 'S117 Durée'

function isoDay(offsetDays: number): string {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mm}-${dd}`
}

const uuid = (prefix: string, n: number) =>
  `${prefix}-0000-4000-8000-${String(n).padStart(12, '0')}`

const CAT = { id: uuid('83700000', 1), name: 'S117 Cibles', color: '#1D4ED8' }

function product(
  n: number,
  name: string,
  events: Array<{ title: string; type: 'single' | 'duration'; offset: number; days: number }>,
) {
  const id = uuid('83710000', n)
  return {
    id,
    name,
    color: null,
    category: CAT,
    events: events.map((event, i) => ({
      id: uuid('83720000', n * 10 + i),
      title: event.title,
      type: event.type,
      startDate: isoDay(event.offset),
      endDate: isoDay(event.offset + event.days),
      productId: id,
      color: '#1D4ED8',
      archived: false,
    })),
  }
}

/**
 * Ordre des lanes = ordre du listing. Chaque lane mesurée a une lane EN DESSOUS (sinon
 * rien ne pourrait recouvrir son débordement bas). Dates distinctes (+5 j / +20 j) : les
 * deux `⋯` mesurés ne sont pas à l'aplomb l'un de l'autre. Bornes ±400 j : la piste
 * défile horizontalement, la cible peut être amenée hors de la colonne sticky.
 */
const PRODUCTS = [
  product(1, 'S117 Prod pin', [{ title: PIN_TITLE, type: 'single', offset: 5, days: 0 }]),
  product(2, 'S117 Prod barre', [{ title: BAR_TITLE, type: 'duration', offset: 20, days: 1 }]),
  product(3, 'S117 Prod dessous', [{ title: 'S117 Loin', type: 'duration', offset: -60, days: 1 }]),
  product(4, 'S117 Prod bornes', [
    { title: 'S117 Borne passé', type: 'duration', offset: -400, days: 1 },
    { title: 'S117 Borne futur', type: 'duration', offset: 400, days: 1 },
  ]),
]

async function stubProducts(page: Page, products: unknown[] = PRODUCTS): Promise<void> {
  await page.route(PRODUCTS_LIST_RE, async (route: Route) => {
    if (route.request().method() !== 'GET') {
      await route.continue()
      return
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(products),
    })
  })
}

/** `⋯` de l'événement `title` (frère du bouton événement dans `.mt-tlm__evt-wrap`). */
function eventMore(page: Page, title: string): Locator {
  return page
    .locator('.mt-tlm__evt-wrap')
    .filter({ has: page.locator(`[data-event-title="${title}"]`) })
    .getByTestId('timeline-event-more')
}

test.describe('#837 — frise mobile PAYSAGE (844×390) : `⋯` cliquable sur 44×44', () => {
  test.use({ viewport: { width: 844, height: 390 }, storageState: sessionState(SHARED) })

  for (const { name, title } of [
    { name: 'ponctuel', title: PIN_TITLE },
    { name: 'durée', title: BAR_TITLE },
  ] as const) {
    test(`⋯ d’un ${name}, lane suivante en dessous`, async ({ page }) => {
      await neutralizeDevToolingPointerEvents(page)
      await stubProducts(page)
      await ensureAuthenticated(page)
      await page.goto('/fr/timeline', { waitUntil: 'domcontentloaded' })
      await expect(page.getByTestId('timeline-mobile-landscape')).toBeVisible({ timeout: BUDGET })
      await expect(page.getByTestId('timeline-zoom-level')).toHaveText('Mois')
      // Prémisse : la lane paysage fait bien 34 px (sinon il n'y a rien à mesurer).
      const lane = page
        .getByTestId('timeline-resource-row')
        .filter({ has: page.locator(`[data-event-title="${title}"]`) })
      await expect(lane).toHaveCount(1)
      expect((await lane.boundingBox())?.height, 'hauteur de la lane paysage').toBeCloseTo(34, 0)
      await expectClickableBox(`timeline-event-more (${name})`, eventMore(page, title), TOUCH)
    })
  }
})

/* ------------------------------------------------------------------------------- */

/**
 * #877 (Sprint 117) — ZONE TACTILE DES BARRES DE DURÉE EN PAYSAGE. Le `::before` des
 * barres (`.mt-tlm--landscape .mt-tlm__evt::before`, top/bottom −10 px) vise 44 px, mais
 * la barre porte `overflow:hidden` (texte tronqué) : le pseudo est rogné à la boîte de
 * 24 px (PIT-S41-001). `getBoundingClientRect` de la barre ne le voit pas, d'où une
 * mesure par `elementFromPoint` le long de l'axe vertical de la barre.
 *
 *  - T1 : hauteur de la zone qui désigne la barre (balayage au demi-pixel autour du
 *    centre) >= 44 px. Une lane existe au-dessus ET au-dessous : sans voisine, un
 *    recouvrement par la lane suivante (PIT-S91-003) passerait inaperçu.
 *  - T2 : la mise en page ne bouge pas. Ligne 34 px, barre visible 24 px, `overflow:hidden`
 *    conservé, texte tronqué (ellipse + contenu plus large que sa boîte).
 */
const HIT_TAG = '#877'
const HIT_STEP = 0.5
const HIT_RANGE = 40
const LONG_TITLE = 'S877 Durée au libellé volontairement très long pour être tronqué par la barre'

const DURATION_PRODUCTS = [
  product(11, 'S877 Prod dessus', [
    { title: 'S877 Dessus', type: 'duration', offset: -60, days: 1 },
  ]),
  product(12, 'S877 Prod barre', [{ title: LONG_TITLE, type: 'duration', offset: 20, days: 3 }]),
  product(13, 'S877 Prod dessous', [
    { title: 'S877 Dessous', type: 'duration', offset: -60, days: 1 },
  ]),
]

test.describe('#877 — frise mobile PAYSAGE (844×390) : barre de durée', () => {
  test.use({ viewport: { width: 844, height: 390 }, storageState: sessionState(SHARED) })

  async function openLandscape(page: Page): Promise<{ bar: Locator; lane: Locator }> {
    await neutralizeDevToolingPointerEvents(page)
    await stubProducts(page, DURATION_PRODUCTS)
    await ensureAuthenticated(page)
    await page.goto('/fr/timeline', { waitUntil: 'domcontentloaded' })
    await expect(page.getByTestId('timeline-mobile-landscape')).toBeVisible({ timeout: BUDGET })
    await expect(page.getByTestId('timeline-zoom-level')).toHaveText('Mois')
    const bar = page.locator(`[data-testid="timeline-event"][data-event-title="${LONG_TITLE}"]`)
    await expect(bar).toHaveCount(1)
    await expect(bar).toBeVisible({ timeout: BUDGET })
    const lane = page
      .getByTestId('timeline-resource-row')
      .filter({ has: page.locator(`[data-event-title="${LONG_TITLE}"]`) })
    await expect(lane).toHaveCount(1)
    return { bar, lane }
  }

  test('landscape duration bar hitbox is at least 44px', async ({ page }) => {
    const { bar } = await openLandscape(page)
    // Amène la barre au centre du viewport (instant : pas de défilement animé).
    await bar.evaluate((el) =>
      el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }),
    )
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
        return {
          box: `${box.width.toFixed(1)}x${box.height.toFixed(1)}`,
          centerHit: hits(cy),
          // Zone touchable = étendue contiguë qui désigne la barre (un point = `step`).
          height: bottom - top + p.step,
          above: describe(top - p.step),
          below: describe(bottom + p.step),
        }
      },
      { step: HIT_STEP, range: HIT_RANGE },
    )
    console.log(
      `[${HIT_TAG} hitbox barre paysage] boîte=${m.box} zone touchable=${m.height}px (centre touché=${m.centerHit}) — au-dessus : ${m.above} ; au-dessous : ${m.below}`,
    )
    expect(m.centerHit, 'le centre de la barre désigne la barre').toBe(true)
    // Convention des bords : la mesure compte les DEUX bords (une boîte de 24 px rend
    // 24,5 px), le seuil est donc 44 + un pas, pas 44 − un pas.
    expect(m.height, 'hauteur de la zone qui réagit au toucher').toBeGreaterThanOrEqual(
      MIN_TARGET + HIT_STEP,
    )
  })

  test('landscape lane height stays 34px', async ({ page }) => {
    const { bar, lane } = await openLandscape(page)
    expect((await lane.boundingBox())?.height, 'hauteur de la ligne paysage').toBeCloseTo(34, 0)
    // Boîte de la barre : la zone étendue n'en fait pas partie, c'est la hauteur PEINTE.
    expect((await bar.boundingBox())?.height, 'hauteur visible de la barre').toBeCloseTo(24, 0)
    // Décision du plan (2026-12-11, spec.md « Décisions du plan ») : la barre GARDE sa
    // découpe `overflow:hidden` (elle tronque les textes longs), et la zone tactile est
    // portée par un élément non rogné. Retirer la découpe pour libérer le `::before`
    // est donc interdit ici.
    await expect(bar).toHaveCSS('overflow', 'hidden')
    const title = bar.locator('.mt-tlm__evt-title')
    await expect(title).toHaveCSS('text-overflow', 'ellipsis')
    await expect(title).toHaveCSS('white-space', 'nowrap')
    const overflowing = await title.evaluate((el) => el.scrollWidth - el.clientWidth)
    expect(overflowing, 'le libellé déborde de sa boîte (donc tronqué)').toBeGreaterThan(EPS)
  })
})

/* ------------------------------------------------------------------------------- */

/**
 * #1071 — ZONE TACTILE DES BARRES EN PAYSAGE : deux situations que #877 laissait hors
 * spec (LIMITES (1) du commentaire de `timeline.css`, `.mt-tlm--landscape .mt-tlm__evt`).
 *
 *  - T1 : deux barres de lanes voisines qui se chevauchent dans le temps. La bande de 5 px
 *    au-dessus de la barre du dessous appartient au `::after` de la barre du dessus
 *    (z-index 1) : un toucher y ouvre la barre du DESSUS, pas celle du dessous.
 *  - T2 : une barre au-dessus d'un pin. Le `::before` de la barre déborde de 5 px dans la
 *    lane du dessous, là où le pin (wrap en z-index 1) déborde de 5 px dans la sienne :
 *    sur la zone commune, c'est le PIN qui répond (le `::before` reste sans z-index).
 *
 * Mesure par `elementFromPoint` (la barre porte `overflow:hidden`, sa boîte ne dit rien
 * de la zone tactile). Listing produits STUBBÉ, aucune écriture sur le compte.
 */
const NEIGHBOUR_UPPER = 'S1071 Barre dessus'
const NEIGHBOUR_LOWER = 'S1071 Barre dessous'
const PIN_BAR = 'S1071 Barre au-dessus du pin'
const PIN_BELOW = 'S1071 Pin dessous'

const OVERLAP_PRODUCTS = [
  product(21, 'S1071 Prod dessus', [
    { title: NEIGHBOUR_UPPER, type: 'duration', offset: 18, days: 8 },
  ]),
  product(22, 'S1071 Prod dessous', [
    { title: NEIGHBOUR_LOWER, type: 'duration', offset: 20, days: 8 },
  ]),
]

const BAR_OVER_PIN_PRODUCTS = [
  product(23, 'S1071 Prod barre', [{ title: PIN_BAR, type: 'duration', offset: 18, days: 6 }]),
  product(24, 'S1071 Prod pin', [{ title: PIN_BELOW, type: 'single', offset: 20, days: 0 }]),
]

test.describe('#1071 — frise mobile PAYSAGE (844×390) : barres voisines et pin', () => {
  test.use({ viewport: { width: 844, height: 390 }, storageState: sessionState(SHARED) })

  async function openStubbed(page: Page, products: unknown[], centerOn: string): Promise<void> {
    await neutralizeDevToolingPointerEvents(page)
    await stubProducts(page, products)
    await ensureAuthenticated(page)
    await page.goto('/fr/timeline', { waitUntil: 'domcontentloaded' })
    await expect(page.getByTestId('timeline-mobile-landscape')).toBeVisible({ timeout: BUDGET })
    await expect(page.getByTestId('timeline-zoom-level')).toHaveText('Mois')
    const target = page.locator(`[data-testid="timeline-event"][data-event-title="${centerOn}"]`)
    await expect(target).toHaveCount(1)
    await expect(target).toBeVisible({ timeout: BUDGET })
    // Instant : pas de défilement animé pendant la mesure.
    await target.evaluate((el) =>
      el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }),
    )
  }

  test('landscape overlapping neighbour bars: touch in the 5px above the lower bar opens the upper bar', async ({
    page,
  }) => {
    await openStubbed(page, OVERLAP_PRODUCTS, NEIGHBOUR_LOWER)
    const m = await page.evaluate(
      ({ upper, lower, band }) => {
        const find = (title: string): Element => {
          const el = document.querySelector(
            `[data-testid="timeline-event"][data-event-title="${title}"]`,
          )
          if (!el) throw new Error(`barre introuvable : ${title}`)
          return el
        }
        const up = find(upper)
        const low = find(lower)
        const u = up.getBoundingClientRect()
        const l = low.getBoundingClientRect()
        // Colonne commune aux deux barres (chevauchement dans le temps).
        const overlap = Math.min(u.right, l.right) - Math.max(u.left, l.left)
        const x = (Math.max(u.left, l.left) + Math.min(u.right, l.right)) / 2
        const describe = (y: number): string => {
          const n = document.elementFromPoint(x, y)
          return n
            ? `${n.tagName}.${(n.getAttribute('class') ?? '').slice(0, 40)}[${n.getAttribute('data-event-title') ?? ''}]`
            : 'null'
        }
        const misses: string[] = []
        // Un point par demi-bande : de 0,5 px à 4,5 px au-dessus du bord haut de la barre du dessous.
        for (let d = 0.5; d < band; d += 1) {
          const y = l.top - d
          const hit = document.elementFromPoint(x, y)
          if (!(hit !== null && (hit === up || up.contains(hit)))) {
            misses.push(`y=${(-d).toFixed(1)}px : ${describe(y)}`)
          }
        }
        return { overlap, gap: l.top - u.bottom, misses }
      },
      { upper: NEIGHBOUR_UPPER, lower: NEIGHBOUR_LOWER, band: 5 },
    )
    // Prémisses : les barres se chevauchent dans le temps et leurs lanes sont voisines
    // (bandes de 5 px sous la lane du dessus + 5 px au-dessus de celle du dessous).
    expect(m.overlap, 'chevauchement horizontal des deux barres').toBeGreaterThan(EPS)
    expect(m.gap, 'écart vertical entre les deux barres').toBeCloseTo(10, 0)
    expect(m.misses, 'points de la bande de 5 px qui ne désignent pas la barre du dessus').toEqual(
      [],
    )
  })

  test('landscape bar above a pin: the pin wins the touch', async ({ page }) => {
    await openStubbed(page, BAR_OVER_PIN_PRODUCTS, PIN_BELOW)
    const m = await page.evaluate(
      ({ bar, pin }) => {
        const find = (title: string): Element => {
          const el = document.querySelector(
            `[data-testid="timeline-event"][data-event-title="${title}"]`,
          )
          if (!el) throw new Error(`élément introuvable : ${title}`)
          return el
        }
        const barEl = find(bar)
        const pinEl = find(pin)
        const wrap = pinEl.closest('.mt-tlm__evt-wrap')
        if (!wrap) throw new Error('wrap du pin introuvable')
        const b = barEl.getBoundingClientRect()
        const p = pinEl.getBoundingClientRect()
        // Le bouton du pin porte aussi son libellé : on vise le repère du pin, pas le milieu du bouton.
        const glyph = pinEl.querySelector('.mt-evt-pin')?.getBoundingClientRect()
        if (!glyph) throw new Error('repère du pin introuvable')
        const x = glyph.left + glyph.width / 2
        // Zone commune : du haut du pin (il déborde de 5 px sur la lane du dessus) au bas
        // de la zone tactile de la barre (son `::before` descend de 10 px sous la barre).
        const top = p.top
        const bottom = b.bottom + 10
        const describe = (y: number): string => {
          const n = document.elementFromPoint(x, y)
          return n
            ? `${n.tagName}.${(n.getAttribute('class') ?? '').slice(0, 40)}[${n.getAttribute('data-event-title') ?? ''}]`
            : 'null'
        }
        const misses: string[] = []
        let probed = 0
        for (let y = top + 0.5; y < bottom; y += 1) {
          probed += 1
          const hit = document.elementFromPoint(x, y)
          if (!(hit !== null && wrap.contains(hit))) {
            misses.push(`y=${(y - top).toFixed(1)}px sous le haut du pin : ${describe(y)}`)
          }
        }
        return { barSpansPin: b.left < x && x < b.right, zone: bottom - top, probed, misses }
      },
      { bar: PIN_BAR, pin: PIN_BELOW },
    )
    // Prémisses : la barre couvre l'aplomb du pin, et la zone commune existe (sinon rien à départager).
    expect(m.barSpansPin, 'la barre passe à l’aplomb du pin').toBe(true)
    expect(m.zone, 'hauteur de la zone commune barre/pin').toBeGreaterThan(EPS)
    expect(m.probed, 'points sondés dans la zone commune').toBeGreaterThan(0)
    expect(m.misses, 'points de la zone commune qui ne désignent pas le pin').toEqual([])
  })
})

/* ------------------------------------------------------------------------------- */

/**
 * #1069 — ZONE TACTILE D'UNE BARRE DE DURÉE ARCHIVÉE EN PAYSAGE. Le `::before` de 44 px
 * (#877) est rogné sur une barre archivée : elle n'offre que sa boîte de 24 px, alors
 * qu'une barre active en offre 44. Le grisage (#230) ne doit pas changer.
 *
 *  - T1 : même mesure `elementFromPoint` que #877 T3, sur une barre archivée.
 *  - T2 : la barre archivée reste grisée (`grayscale(1)` sur la barre ou un ancêtre, ou
 *    fond opaque sans teinte et aucune teinte restante chez les enfants) et garde son
 *    contour en pointillés, porté par un élément de 24 px (la boîte visible), pas par un
 *    calque de zone tactile. Mesure par styles calculés, sans figer l'élément qui grise.
 *
 * Listing produits STUBBÉ (événement de durée longue `archived: true`), aucune écriture.
 * La frise globale masque les archivés : la barre se mesure sur la fiche du produit.
 */
// Hauteur de la boîte visible d'une barre paysage (voir #877 T2), mesurée avant correction.
const BAR_VISIBLE_HEIGHT = 24
const ARCHIVED_TITLE =
  'S1069 Durée archivée au libellé volontairement très long pour être tronqué par la barre'

const ARCHIVED_BASE = product(32, 'S1069 Prod barre', [
  { title: ARCHIVED_TITLE, type: 'duration', offset: 20, days: 3 },
  // Chevauche la fin de la barre testée : elle passe en ligne dessous, qui allonge la lane,
  // et reste à droite du centre de la barre mesurée. Sans elle la frise s'arrête sous la
  // barre archivée et rogne sa zone tactile, active ou non (la fiche produit n'a qu'une lane).
  { title: 'S1069 Dessous', type: 'duration', offset: 22, days: 3 },
])
const ARCHIVED_PRODUCTS = [
  { ...ARCHIVED_BASE, events: ARCHIVED_BASE.events.map((e) => ({ ...e, archived: true })) },
]

test.describe('#1069 — frise mobile PAYSAGE (844×390) : barre de durée archivée', () => {
  test.use({ viewport: { width: 844, height: 390 }, storageState: sessionState(SHARED) })

  async function openArchived(page: Page): Promise<Locator> {
    await neutralizeDevToolingPointerEvents(page)
    await stubProducts(page, ARCHIVED_PRODUCTS)
    await ensureAuthenticated(page)
    // Un archivé s'affiche sur la fiche produit, onglet « tous » (#307).
    await page.goto(`/fr/products/${ARCHIVED_BASE.id}`, { waitUntil: 'domcontentloaded' })
    await page.getByTestId('product-detail-filter-all').click({ timeout: BUDGET })
    await expect(page.getByTestId('timeline-mobile-landscape')).toBeVisible({ timeout: BUDGET })
    await expect(page.getByTestId('timeline-zoom-level')).toHaveText('Mois')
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

  test('landscape archived duration bar hitbox is at least 44px', async ({ page }) => {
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
        return {
          box: `${box.width.toFixed(1)}x${box.height.toFixed(1)}`,
          centerHit: hits(cy),
          height: bottom - top + p.step,
          above: describe(top - p.step),
          below: describe(bottom + p.step),
        }
      },
      { step: HIT_STEP, range: HIT_RANGE },
    )
    console.log(
      `[#1069 hitbox barre archivée paysage] boîte=${m.box} zone touchable=${m.height}px (centre touché=${m.centerHit}) — au-dessus : ${m.above} ; au-dessous : ${m.below}`,
    )
    expect(m.centerHit, 'le centre de la barre archivée désigne la barre').toBe(true)
    // Même convention des bords que #877 : seuil = 44 + un pas.
    expect(m.height, 'hauteur de la zone qui réagit au toucher').toBeGreaterThanOrEqual(
      MIN_TARGET + HIT_STEP,
    )
  })

  test('landscape archived duration bar stays greyed out', async ({ page }) => {
    const bar = await openArchived(page)
    const m = await bar.evaluate(
      (el, p) => {
        // [r, g, b, alpha] d'une couleur calculée (`transparent` = alpha 0).
        const parse = (css: string): number[] => {
          const n = (css.match(/\d+(\.\d+)?/g) ?? []).map(Number)
          return n.length >= 3 ? [n[0], n[1], n[2], n.length > 3 ? n[3] : 1] : [0, 0, 0, 0]
        }
        const grey = (css: string): boolean => {
          const [r, g, b] = parse(css)
          return r === g && g === b
        }
        // Le grisage peut être porté par la barre ou un ancêtre (jusqu'à la frise).
        const chain: Element[] = []
        for (
          let n: Element | null = el;
          n !== null && n.getAttribute('data-testid') !== 'timeline-mobile-landscape';
          n = n.parentElement
        ) {
          chain.push(n)
        }
        const filters = chain.map((n) => getComputedStyle(n).filter)
        const parts = [el, ...Array.from(el.querySelectorAll('*'))]
        const own = getComputedStyle(el)
        // Sans filtre : fond de la barre opaque (alpha non nul) et sans teinte, et
        // aucune encre ni aucun fond visible, enfants compris, qui garde une teinte.
        const tinted = parts.filter((n) => {
          const s = getComputedStyle(n)
          return !grey(s.color) || (parse(s.backgroundColor)[3] > 0 && !grey(s.backgroundColor))
        })
        const greyColours =
          parse(own.backgroundColor)[3] > 0 && grey(own.backgroundColor) && tinted.length === 0
        // Pointillé : porté par un élément qui a la boîte visible de la barre (24 px),
        // pas par un calque plus haut (zone tactile de 44 px).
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
          bg: own.backgroundColor,
          ink: own.color,
          greyColours,
          dashedBoxes,
          dashedOnVisibleBox: dashedBoxes.some((h) => Math.abs(h - p.visible) <= 1),
          outline: `${own.outlineStyle} ${own.outlineWidth}`,
        }
      },
      { visible: BAR_VISIBLE_HEIGHT },
    )
    console.log(
      `[#1069 grisage barre archivée paysage] filtres=${JSON.stringify(m.filters)} fond=${m.bg} encre=${m.ink} contour=${m.outline} hauteurs des éléments en pointillés=${JSON.stringify(m.dashedBoxes)}`,
    )
    expect(m.greyFilter || m.greyColours, 'la barre archivée est grisée, enfants compris').toBe(
      true,
    )
    expect(
      m.dashedOnVisibleBox,
      `le pointillé est porté par un élément de ${BAR_VISIBLE_HEIGHT} px (boîte visible de la barre)`,
    ).toBe(true)
  })
})

/* ------------------------------------------------------------------------------- */

/**
 * #1070 — ZONE TACTILE DES BARRES DE DURÉE EN PORTRAIT (390×844). Même défaut que #877 en
 * paysage : le `::before` de `.mt-tlm__evt` (top/bottom −8 px) vise 44 px, mais la barre
 * porte `overflow:hidden` et ne mesure que 28 px, le pseudo est rogné à la boîte de la
 * barre. La lane portrait fait 44 px : la zone tactile doit pouvoir la remplir sans en
 * sortir.
 *
 *  - T1 : hauteur de la zone qui désigne la barre (balayage au demi-pixel autour du
 *    centre) >= 44 px, même seuil que #877. Une lane existe au-dessus ET au-dessous.
 *  - T2 : deux lanes qui se suivent, barres à la même date. Aucun point de la lane du
 *    dessous ne désigne la barre du dessus, et inversement.
 *  - T3 : un `⋯` de barre et un pin voisins de barres gardent leur cible de 44 px, sans
 *    barre par-dessus (`expectClickableBox`). Le `⋯` est dans le même wrap que la barre :
 *    un pseudo ancré sur le wrap le recouvrirait.
 *
 * Mesure par `elementFromPoint` (la boîte d'une barre ne dit rien de sa zone tactile).
 * Listing produits STUBBÉ, aucune écriture sur le compte.
 */
const PORTRAIT_TAG = '#1070'
const PORTRAIT_BAR = 'S1070 Durée'
const PORTRAIT_BAR_UPPER = 'S1070 Durée dessus'
const PORTRAIT_BAR_LOWER = 'S1070 Durée dessous'
const PORTRAIT_PIN = 'S1070 Ponctuel'
const PORTRAIT_BAR_ABOVE_PIN = 'S1070 Durée au-dessus du ponctuel'
const PORTRAIT_BAR_BELOW_PIN = 'S1070 Durée sous le ponctuel'

const PORTRAIT_SINGLE_PRODUCTS = [
  product(31, 'S1070 Prod dessus', [
    { title: 'S1070 Voisine dessus', type: 'duration', offset: -60, days: 1 },
  ]),
  product(32, 'S1070 Prod barre', [{ title: PORTRAIT_BAR, type: 'duration', offset: 20, days: 3 }]),
  product(33, 'S1070 Prod dessous', [
    { title: 'S1070 Voisine dessous', type: 'duration', offset: -60, days: 1 },
  ]),
]

const PORTRAIT_STACKED_PRODUCTS = [
  product(34, 'S1070 Prod haut', [
    { title: PORTRAIT_BAR_UPPER, type: 'duration', offset: 20, days: 3 },
  ]),
  product(35, 'S1070 Prod bas', [
    { title: PORTRAIT_BAR_LOWER, type: 'duration', offset: 20, days: 3 },
  ]),
]

const PORTRAIT_PIN_PRODUCTS = [
  product(36, 'S1070 Prod barre haut', [
    { title: PORTRAIT_BAR_ABOVE_PIN, type: 'duration', offset: 18, days: 6 },
  ]),
  product(37, 'S1070 Prod pin', [{ title: PORTRAIT_PIN, type: 'single', offset: 20, days: 0 }]),
  product(38, 'S1070 Prod barre bas', [
    { title: PORTRAIT_BAR_BELOW_PIN, type: 'duration', offset: 18, days: 6 },
  ]),
]

test.describe('#1070 — frise mobile PORTRAIT (390×844) : barre de durée', () => {
  test.use({ viewport: { width: 390, height: 844 }, storageState: sessionState(SHARED) })

  async function openPortrait(page: Page, products: unknown[], centerOn: string): Promise<Locator> {
    await neutralizeDevToolingPointerEvents(page)
    await stubProducts(page, products)
    await ensureAuthenticated(page)
    await page.goto('/fr/timeline', { waitUntil: 'domcontentloaded' })
    await expect(page.getByTestId('timeline-mobile-portrait')).toBeVisible({ timeout: BUDGET })
    const target = page.locator(`[data-testid="timeline-event"][data-event-title="${centerOn}"]`)
    await expect(target).toHaveCount(1)
    await expect(target).toBeVisible({ timeout: BUDGET })
    // Instant : pas de défilement animé pendant la mesure.
    await target.evaluate((el) =>
      el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }),
    )
    return target
  }

  test('portrait duration bar hitbox is at least 44px', async ({ page }) => {
    const bar = await openPortrait(page, PORTRAIT_SINGLE_PRODUCTS, PORTRAIT_BAR)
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
          // Zone touchable = étendue contiguë qui désigne la barre (un point = `step`).
          height: bottom - top + p.step,
          above: describe(top - p.step),
          below: describe(bottom + p.step),
        }
      },
      { step: HIT_STEP, range: HIT_RANGE },
    )
    console.log(
      `[${PORTRAIT_TAG} hitbox barre portrait] boîte=${m.box} lane=${m.lane}px zone touchable=${m.height}px (centre touché=${m.centerHit}) — au-dessus : ${m.above} ; au-dessous : ${m.below}`,
    )
    // Prémisse : la lane portrait fait 44 px, la zone peut la remplir.
    expect(m.lane, 'hauteur de la lane portrait').toBeCloseTo(44, 0)
    expect(m.centerHit, 'le centre de la barre désigne la barre').toBe(true)
    // Même convention des bords que #877 : seuil 44 + un pas.
    expect(m.height, 'hauteur de la zone qui réagit au toucher').toBeGreaterThanOrEqual(
      MIN_TARGET + HIT_STEP,
    )
  })

  test('portrait duration bar hitbox stays inside its own lane', async ({ page }) => {
    await openPortrait(page, PORTRAIT_STACKED_PRODUCTS, PORTRAIT_BAR_LOWER)
    const m = await page.evaluate(
      ({ upper, lower, edge }) => {
        const find = (title: string): Element => {
          const el = document.querySelector(
            `[data-testid="timeline-event"][data-event-title="${title}"]`,
          )
          if (!el) throw new Error(`barre introuvable : ${title}`)
          return el
        }
        const laneOf = (el: Element): Element => {
          const lane = el.closest('[data-testid="timeline-resource-row"]')
          if (!lane) throw new Error('lane introuvable')
          return lane
        }
        const up = find(upper)
        const low = find(lower)
        const u = up.getBoundingClientRect()
        const l = low.getBoundingClientRect()
        const upLane = laneOf(up).getBoundingClientRect()
        const lowLane = laneOf(low).getBoundingClientRect()
        // Colonne commune aux deux barres (mêmes dates).
        const overlap = Math.min(u.right, l.right) - Math.max(u.left, l.left)
        const x = (Math.max(u.left, l.left) + Math.min(u.right, l.right)) / 2
        const describe = (y: number): string => {
          const n = document.elementFromPoint(x, y)
          return n
            ? `${n.tagName}.${(n.getAttribute('class') ?? '').slice(0, 40)}[${n.getAttribute('data-event-title') ?? ''}]`
            : 'null'
        }
        const inside = (host: Element, y: number): boolean => {
          const hit = document.elementFromPoint(x, y)
          return hit !== null && (hit === host || host.contains(hit))
        }
        const strays: string[] = []
        let probed = 0
        // Un point par pixel sur toute la hauteur de chaque lane : la lane du dessous ne
        // doit jamais désigner la barre du dessus, ni la lane du dessus celle du dessous.
        for (let y = lowLane.top + 0.5; y < lowLane.bottom; y += 1) {
          probed += 1
          if (inside(up, y))
            strays.push(`lane du dessous y=${(y - lowLane.top).toFixed(1)}px : ${describe(y)}`)
        }
        for (let y = upLane.top + 0.5; y < upLane.bottom; y += 1) {
          probed += 1
          if (inside(low, y))
            strays.push(`lane du dessus y=${(y - upLane.top).toFixed(1)}px : ${describe(y)}`)
        }
        return {
          overlap,
          gap: lowLane.top - upLane.bottom,
          probed,
          upperCenter: inside(up, (u.top + u.bottom) / 2),
          lowerCenter: inside(low, (l.top + l.bottom) / 2),
          // Juste à l'intérieur de chaque lane, côté du bord partagé : 1,5 px sous le bord
          // haut de la lane du dessous, 1,5 px au-dessus du trait de séparation (1 px) de
          // celle du dessus.
          upperEdge: inside(up, upLane.bottom - 1 - edge),
          lowerEdge: inside(low, lowLane.top + edge),
          upperEdgeHit: describe(upLane.bottom - 1 - edge),
          lowerEdgeHit: describe(lowLane.top + edge),
          strays,
        }
      },
      { upper: PORTRAIT_BAR_UPPER, lower: PORTRAIT_BAR_LOWER, edge: 1.5 },
    )
    // Prémisses : barres à l'aplomb l'une de l'autre, lanes contiguës, centres touchés.
    expect(m.overlap, 'colonne commune aux deux barres').toBeGreaterThan(EPS)
    expect(Math.abs(m.gap), 'écart entre les deux lanes').toBeLessThanOrEqual(2)
    expect(m.upperCenter, 'le centre de la barre du dessus désigne la barre du dessus').toBe(true)
    expect(m.lowerCenter, 'le centre de la barre du dessous désigne la barre du dessous').toBe(true)
    expect(m.probed, 'points sondés').toBeGreaterThan(0)
    expect(m.strays, 'points qui désignent la barre de la lane voisine').toEqual([])
    // Partie positive, symétrique : un toucher juste dans sa lane désigne la barre de cette
    // lane (ou un descendant), pas le fond de lane.
    expect(
      m.lowerEdge,
      `un toucher juste sous le bord haut de la lane du dessous désigne sa barre (reçu : ${m.lowerEdgeHit})`,
    ).toBe(true)
    expect(
      m.upperEdge,
      `un toucher juste au-dessus du bord bas de la lane du dessus désigne sa barre (reçu : ${m.upperEdgeHit})`,
    ).toBe(true)
  })

  test('portrait more button and pin keep their 44px target next to a duration bar', async ({
    page,
  }) => {
    await openPortrait(page, PORTRAIT_PIN_PRODUCTS, PORTRAIT_PIN)
    // Un ponctuel entre deux lanes de barres, et le `⋯` de chacune des barres : le `⋯`
    // partage le wrap de sa barre, le pin est à l'aplomb de la barre du dessus.
    await expectClickableBox(
      'timeline-event-more (barre du dessus)',
      eventMore(page, PORTRAIT_BAR_ABOVE_PIN),
      { tag: PORTRAIT_TAG },
    )
    await expectClickableBox(
      'timeline-event (ponctuel)',
      page.locator(`[data-testid="timeline-event"][data-event-title="${PORTRAIT_PIN}"]`),
      { tag: PORTRAIT_TAG },
    )
    await expectClickableBox(
      'timeline-event-more (barre du dessous)',
      eventMore(page, PORTRAIT_BAR_BELOW_PIN),
      { tag: PORTRAIT_TAG },
    )
  })
})
