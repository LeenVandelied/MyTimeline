import { expect, test } from './support/fixtures'
import { type Locator, type Page } from '@playwright/test'
import { PROD } from './support/accounts'
import { sessionState } from './support/session'
import { ensureAuthenticated } from './support/auth'
import { neutralizeDevToolingPointerEvents } from './support/dev-tooling'
import {
  getUserId,
  gotoProducts,
  openCategoriesTab,
  seedCategory,
  seedProduct,
  unique,
} from './support/products'
import { EVENT_PALETTE } from '../src/lib/event-palette'

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * SPRINT 84 — #577 : UNE SEULE PALETTE, ET AUCUNE RÉÉCRITURE SILENCIEUSE
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Ce que les tests unitaires NE PEUVENT PAS prouver, et que cette spec prouve :
 *
 *  1. NON-RÉÉCRITURE DE BOUT EN BOUT (DEC-S84-001) — une catégorie stockée avec
 *     une ANCIENNE couleur (`#E5691E`, l'orange de l'ex-`CATEGORY_SWATCHES`)
 *     s'ouvre en « Personnalisé », et après un renommage enregistré, la couleur
 *     RELUE EN BASE est toujours `#E5691E`. Le test unitaire prouve le payload du
 *     composant ; seul ce parcours prouve que rien, entre le drawer et la base
 *     (hook de mutation, service, backend), ne la « ramène » à la palette.
 *
 *  2. LE FORMULAIRE D'ÉVÉNEMENT PEINT LA PALETTE DU HANDOFF — les 12 pastilles
 *     du drawer de création sont peintes par `var(--evt-*)` : on relit le
 *     `background-color` CALCULÉ et on le compare au miroir JS `EVENT_PALETTE`
 *     (lui-même verrouillé sur `colors.css` et sur le handoff par
 *     `src/lib/event-palette.test.ts`). jsdom ne résout aucun `var()`.
 *
 *  3. CLAVIER RÉEL — flèche droite depuis la pastille cochée : le focus ET la
 *     sélection avancent, et le champ hex suit (motif radiogroup APG).
 *
 * Le contraste PEINT du glyphe de coche sur les 12 couleurs, en clair et en
 * sombre, reste couvert par `sprint-73-model-vs-rendered.spec.ts` (pastilles du
 * `CategoryDrawer`, même composant `PaletteColorPicker`).
 *
 * NE PROUVE PAS : l'ordre de tabulation complet du formulaire, ni le picker libre
 * (`react-colorful`, piloté au pointeur — hors périmètre, comme au S73).
 */

test.use({ storageState: sessionState(PROD), viewport: { width: 1280, height: 900 } })

const CLICK_BUDGET = 15_000
const FIRST_NAV_BUDGET = 60_000

/** `#RRGGBB` → `rgb(r, g, b)`, la forme que rend `getComputedStyle` pour un token hex. */
function toRgbString(hex: string): string {
  const n = (i: number) => parseInt(hex.slice(i, i + 2), 16)
  return `rgb(${n(1)}, ${n(3)}, ${n(5)})`
}

async function paintedFill(locator: Locator): Promise<string> {
  return locator.evaluate((el) => getComputedStyle(el).backgroundColor)
}

/**
 * Ouvre le drawer de création d'événement sur un produit seedé.
 *
 * #702 — POURQUOI ON ATTEND LE RETOUR DU FOCUS SUR LE DÉCLENCHEUR. Le sélecteur
 * de produit est un `Select` Radix (`NewEventDrawer.tsx` l.214). À sa fermeture,
 * son `FocusScope` REND le focus au déclencheur, et il le fait de façon DIFFÉRÉE
 * (restitution au démontage du contenu, après l'animation de sortie). Mesuré à la
 * sonde `focusin` sur ce poste, `next build` + `next start`, 3 passes : la
 * restitution tombe à **t = 28-29 ms** après le clic sur l'option, exactement UNE
 * fois, et plus jamais ensuite.
 *
 * `expect(event-form).toBeVisible()` — le seul point d'attente qu'il y avait ici —
 * se résout à **t = 20-32 ms**, c'est-à-dire À CHEVAL sur cette restitution. Quand
 * il gagne la course, le test enchaîne `focus()` + `ArrowRight` sur une pastille,
 * puis la restitution différée atterrit PAR-DESSUS et ramène le focus au
 * déclencheur : `aria-checked` a bien avancé (le `onChange` a eu lieu), seul
 * `toBeFocused()` échoue. C'est la signature exacte de #702 — 6 échecs / 10
 * invocations séquentielles avant cette attente, 0 / 10 après.
 *
 * L'attente ci-dessous n'est donc ni un `waitForTimeout`, ni un assouplissement
 * d'assertion : c'est l'attente DÉTERMINISTE de l'événement réel qui manquait. Le
 * produit, lui, ne vole rien — une fois la restitution passée, le focus posé par
 * le clavier TIENT (oracle de durabilité dans le test clavier ci-dessous).
 */
async function openNewEventForm(page: Page): Promise<void> {
  const userId = await getUserId(page)
  const cat = await seedCategory(page, unique('577 Cat'))
  const product = await seedProduct(page, {
    userId,
    name: unique('577 Prod'),
    categoryId: cat.id,
  })
  await ensureAuthenticated(page)
  await page.goto('/fr/dashboard', { waitUntil: 'domcontentloaded', timeout: FIRST_NAV_BUDGET })
  await page.getByTestId('shell-sidebar-new-event-button').click({ timeout: CLICK_BUDGET })
  await expect(page.getByTestId('shell-new-event-drawer')).toBeVisible({ timeout: CLICK_BUDGET })
  const productTrigger = page.getByTestId('shell-new-event-drawer-product-trigger')
  await productTrigger.click({ timeout: CLICK_BUDGET })
  await page.getByTestId(`product-option-${product.id}`).click({ timeout: CLICK_BUDGET })
  await expect(page.getByTestId('event-form')).toBeVisible()
  // La restitution de focus du `Select` a eu lieu : plus rien ne bougera derrière nous.
  await expect(productTrigger).toBeFocused({ timeout: CLICK_BUDGET })
}

test.describe('#577 — non-réécriture d’une couleur hors palette (DEC-S84-001)', () => {
  test('catégorie `#E5691E` : « Personnalisé » à l’ouverture, couleur intacte en base après renommage', async ({
    page,
  }) => {
    const LEGACY = '#E5691E'
    const original = unique('577 Legacy')
    const cat = await seedCategory(page, original, LEGACY)

    await openCategoriesTab(page)
    await page.getByTestId(`categories-card-${cat.id}`).click()
    await expect(page.getByTestId('category-drawer-form')).toBeVisible()

    // État d'ouverture : « Personnalisé » actif, aucune des 12 pastilles cochée.
    await expect(page.getByTestId('category-color-custom')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('radio', { checked: true })).toHaveCount(0)
    await expect(page.getByRole('radio')).toHaveCount(12)

    await page.getByTestId('category-name-input').fill(`${original} MAJ`)
    await page.getByTestId('category-submit').click()
    await expect(page.getByTestId('category-drawer-form')).toBeHidden()

    // Relecture EN BASE, pas dans l'UI : c'est la valeur stockée qui est en jeu.
    const res = await page.request.get('/api/categories')
    expect(res.ok(), `GET /api/categories (obtenu ${res.status()})`).toBeTruthy()
    const all = (await res.json()) as Array<{ id: string; name: string; color: string | null }>
    const stored = all.find((c) => c.id === cat.id)
    expect(stored, 'catégorie seedée introuvable après enregistrement').toBeDefined()
    expect(stored?.name).toBe(`${original} MAJ`)
    expect(
      stored?.color?.toUpperCase(),
      'la couleur hors palette a été réécrite par l’enregistrement',
    ).toBe(LEGACY)
  })
})

/** Relit le produit auprès du serveur (`GET /api/users/{userId}/products/{id}`), pas dans l'UI. */
async function readStoredProduct(
  page: Page,
  userId: string,
  productId: string,
): Promise<{ name: string; color: string | null }> {
  const res = await page.request.get(`/api/users/${userId}/products/${productId}`)
  expect(res.ok(), `GET produit (obtenu ${res.status()})`).toBeTruthy()
  return (await res.json()) as { name: string; color: string | null }
}

test.describe('#666 — palette dans le tiroir produit', () => {
  test('produit : la pastille choisie est la couleur enregistrée', async ({ page }) => {
    // Différente de la couleur de la catégorie seedée (`#3E63DD`) : sinon l'héritage passerait pour un succès.
    const CHOSEN = '#6C7BE0'
    const userId = await getUserId(page)
    const cat = await seedCategory(page, unique('666 Cat'))
    const product = await seedProduct(page, {
      userId,
      name: unique('666 Prod'),
      categoryId: cat.id,
    })

    await gotoProducts(page)
    await page.getByTestId(`products-edit-${product.id}`).click()
    await expect(page.getByTestId('product-drawer-form')).toBeVisible()

    await page.getByTestId(`product-swatch-${CHOSEN}`).click()
    await expect(page.getByTestId(`product-swatch-${CHOSEN}`)).toHaveAttribute(
      'aria-checked',
      'true',
    )
    await page.getByTestId('product-submit').click()
    await expect(page.getByTestId('product-drawer-form')).toBeHidden()

    const stored = await readStoredProduct(page, userId, product.id)
    expect(
      stored.color?.toUpperCase(),
      'la couleur enregistrée n’est pas la pastille cliquée',
    ).toBe(CHOSEN)
  })

  test('produit à couleur hors palette : mode Personnalisé actif, aucune pastille cochée', async ({
    page,
  }) => {
    const userId = await getUserId(page)
    const cat = await seedCategory(page, unique('666 Cat'))
    const product = await seedProduct(page, {
      userId,
      name: unique('666 Legacy'),
      categoryId: cat.id,
      color: '#E5691E',
    })

    await gotoProducts(page)
    await page.getByTestId(`products-edit-${product.id}`).click()
    await expect(page.getByTestId('product-drawer-form')).toBeVisible()

    await expect(page.getByTestId('product-color-custom')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('radio', { checked: true })).toHaveCount(0)
    await expect(page.getByRole('radio')).toHaveCount(12)
  })

  test('produit à couleur hors palette : couleur intacte en base après renommage', async ({
    page,
  }) => {
    const LEGACY = '#E5691E'
    const userId = await getUserId(page)
    const cat = await seedCategory(page, unique('666 Cat'))
    const original = unique('666 Legacy')
    const product = await seedProduct(page, {
      userId,
      name: original,
      categoryId: cat.id,
      color: LEGACY,
    })

    await gotoProducts(page)
    await page.getByTestId(`products-edit-${product.id}`).click()
    await expect(page.getByTestId('product-drawer-form')).toBeVisible()

    await page.getByTestId('product-name-input').fill(`${original} MAJ`)
    await page.getByTestId('product-submit').click()
    await expect(page.getByTestId('product-drawer-form')).toBeHidden()

    // Relecture EN BASE, pas dans l'UI : c'est la valeur stockée qui est en jeu.
    const stored = await readStoredProduct(page, userId, product.id)
    expect(stored.name).toBe(`${original} MAJ`)
    expect(
      stored.color?.toUpperCase(),
      'la couleur hors palette a été réécrite par l’enregistrement',
    ).toBe(LEGACY)
  })
})

test.describe('#577 — palette du handoff dans le formulaire d’événement', () => {
  test('12 pastilles peintes par les tokens `--evt-*`, dans l’ordre du handoff', async ({
    page,
  }) => {
    test.setTimeout(150_000)
    await neutralizeDevToolingPointerEvents(page)
    await openNewEventForm(page)

    const radios = page.getByTestId('event-form').getByRole('radio')
    await expect(radios).toHaveCount(12)
    for (const [i, entry] of EVENT_PALETTE.entries()) {
      const radio = radios.nth(i)
      await expect(radio).toHaveAttribute('data-testid', `event-form-swatch-${entry.hex}`)
      expect(await paintedFill(radio), `${entry.role} (${entry.token})`).toBe(
        toRgbString(entry.hex),
      )
    }
    await expect(page.getByTestId('event-form-color-custom')).toBeVisible()
  })

  test('clavier : flèche droite depuis la pastille cochée déplace focus ET sélection', async ({
    page,
  }) => {
    test.setTimeout(150_000)
    await neutralizeDevToolingPointerEvents(page)
    await openNewEventForm(page)

    // Couleur par défaut d'un nouvel événement = cobalt (`DEFAULT_COLOR`).
    const cobalt = page.getByTestId('event-form-swatch-#3B62D4')
    await expect(cobalt).toHaveAttribute('aria-checked', 'true')
    await cobalt.focus()
    await page.keyboard.press('ArrowRight')

    const periwinkle = page.getByTestId('event-form-swatch-#6C7BE0')
    await expect(periwinkle).toBeFocused()
    await expect(periwinkle).toHaveAttribute('aria-checked', 'true')
    await expect(cobalt).toHaveAttribute('aria-checked', 'false')
    await expect(page.getByTestId('event-form-color-input')).toHaveValue('#6C7BE0')

    // #702 — ORACLE DE DURABILITÉ, et garde-fou contre le masquage. Les assertions
    // ci-dessus RÉESSAIENT : un `toBeFocused()` vert ne dirait donc pas si le focus
    // a été repris une fraction de seconde plus tard. Ici, lecture UNIQUE et NON
    // réessayée de `document.activeElement` après une fenêtre de repos délibérée.
    // C'est ce qui distingue « le test a fini par verdir » de « le produit garde le
    // focus » : si un re-rendu du formulaire ou du drawer volait le focus au
    // clavier, cette lecture le verrait, là où l'attente ajoutée dans
    // `openNewEventForm` ne le masquerait pas.
    await page.waitForTimeout(600)
    const stillFocused = await page.evaluate(() =>
      document.activeElement?.getAttribute('data-testid'),
    )
    expect(stillFocused, 'le focus clavier a été repris après la flèche droite').toBe(
      'event-form-swatch-#6C7BE0',
    )
  })
})
