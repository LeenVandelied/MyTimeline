import { type Locator, type Page } from '@playwright/test'
import { PROD } from './support/accounts'
import { ensureAuthenticated, openSettingsChapter, openSettingsPage } from './support/auth'
import { expect, test } from './support/fixtures'
import {
  formatRing,
  measureRing,
  THEMES,
  type Ring,
  type RingOptions,
  type Theme,
} from './support/focus-ring'
import {
  MEASURED_SELECTOR_LOCATIONS,
  type SelectorLocationId,
} from './support/language-selector-locations'
import { WCAG_NON_TEXT } from './support/pixel'
import { getUserId, seedCategory, seedProduct, unique } from './support/products'
import { sessionState } from './support/session'

/**
 * #419 — L'indicateur de focus clavier sur des surfaces jamais mesurées : réglages sur
 * téléphone, sept emplacements du sélecteur de langue, contraste forcé, densités 1,25 et 2.
 *
 * Le trait est lu par différence de pixels (`support/focus-ring.ts`), jamais dans le
 * style déclaré. Chaque commande est atteinte par de vrais `Tab` et mesurée en clair et
 * en sombre. Résultats et limites : `docs/audit/focus-surfaces-419.md`.
 *
 * SESSION PARTAGÉE : lecture seule, aucune déconnexion, et la feuille de suppression de
 * compte n'est qu'ouverte puis refermée.
 */

// Multiples de 4 : voir `support/focus-ring.ts`.
const PHONE = { width: 376, height: 812 }
const DESKTOP = { width: 1280, height: 800 }

type Rings = Record<Theme, Ring>

async function tabTo(page: Page, target: Locator, maxTabs = 80): Promise<void> {
  for (let i = 0; i < maxTabs; i += 1) {
    await page.keyboard.press('Tab')
    if (await target.evaluate((el) => document.activeElement === el)) return
  }
  throw new Error(`commande non atteinte après ${maxTabs} tabulations`)
}

/** Atteint `trigger` au clavier et l'active jusqu'à voir `opened` (hydratation comprise). */
async function openWithKeyboard(page: Page, trigger: Locator, opened: Locator): Promise<void> {
  await expect(async () => {
    await tabTo(page, trigger)
    await page.keyboard.press('Enter')
    await expect(opened).toBeVisible({ timeout: 3_000 })
  }).toPass()
}

async function measure(
  page: Page,
  label: string,
  target: Locator,
  opts?: RingOptions,
): Promise<Rings> {
  const rings = await measureRing(page, target, opts)
  for (const theme of THEMES) console.log(`[#419] ${label} (${theme}) ${formatRing(rings[theme])}`)
  return rings
}

/** Les quatre côtés portent un trait d'au moins `minPx`, à 3:1 ou plus. */
function expectRing(label: string, rings: Rings, minPx: number): void {
  for (const theme of THEMES) {
    for (const [side, s] of Object.entries(rings[theme])) {
      const message = `${label} (${theme}), côté ${side} — ${formatRing(rings[theme])}`
      expect
        .soft(s.ratio, `contraste du contour : ${message}`)
        .toBeGreaterThanOrEqual(WCAG_NON_TEXT)
      expect.soft(s.thicknessPx, `épaisseur du contour : ${message}`).toBeGreaterThanOrEqual(minPx)
    }
  }
}

/** Sans densité réellement appliquée, la mesure serait celle d'un écran ordinaire. */
async function expectDensity(page: Page, density: number): Promise<void> {
  expect(await page.evaluate(() => window.devicePixelRatio), "densité d'écran").toBe(density)
}

async function measureMobileSettings(
  page: Page,
  minPx: number,
  mode: string,
  density = 1,
): Promise<void> {
  await page.setViewportSize(PHONE)
  await openSettingsPage(page)
  await expectDensity(page, density)
  const check = async (label: string, target: Locator): Promise<void> => {
    await tabTo(page, target)
    expectRing(label, await measure(page, `${mode} ${label}`, target), minPx)
  }
  await check('rangée de chapitre', page.getByTestId('settings-index-profile'))

  const detail = page.getByTestId('mobile-settings-detail-account')
  await openWithKeyboard(page, page.getByTestId('settings-index-account'), detail)
  await check('bouton retour', page.getByTestId('mobile-settings-back'))

  const sheet = page.getByTestId('delete-account-sheet')
  await openWithKeyboard(page, page.getByTestId('delete-account-open'), sheet)
  await check('croix de la feuille de suppression', page.getByTestId('delete-account-sheet-close'))
  await page.keyboard.press('Escape')
  await expect(sheet).toHaveCount(0)
}

const SELECTOR = 'button[data-slot="dropdown-menu-trigger"]'

/** Amène chaque emplacement à l'écran et rend le bouton du sélecteur. */
const OPEN_LOCATION: Record<SelectorLocationId, (page: Page) => Promise<Locator>> = {
  register: (page) => openPublic(page, '/fr/register', 'register-form'),
  forgotPassword: (page) => openPublic(page, '/fr/forgot-password', 'forgot-form'),
  // Jeton factice : il n'est envoyé qu'à la soumission, que la spec ne fait pas.
  resetPassword: (page) => openPublic(page, '/fr/reset-password?token=issue-419', 'reset-form'),
  landingHeader: async (page) => {
    await page.setViewportSize(DESKTOP)
    await page.goto('/fr')
    return page.getByTestId('landing-header-bar').locator(SELECTOR)
  },
  landingMenu: async (page) => {
    await page.setViewportSize(PHONE)
    await page.goto('/fr')
    const menu = page.getByTestId('landing-header-menu')
    await openWithKeyboard(page, page.getByTestId('landing-header-menu-toggle'), menu)
    return menu.locator(SELECTOR)
  },
  sidebar: async (page) => {
    await page.setViewportSize(DESKTOP)
    await ensureAuthenticated(page)
    return page.getByTestId('shell-sidebar').locator(SELECTOR)
  },
  dashboardDrawer: async (page) => {
    await page.setViewportSize(PHONE)
    await ensureAuthenticated(page)
    const drawer = page.getByTestId('dashboard-mobile-drawer')
    await openWithKeyboard(page, page.getByTestId('dashboard-mobile-menu-button'), drawer)
    return drawer.locator(SELECTOR)
  },
}

async function openPublic(page: Page, url: string, readyTestId: string): Promise<Locator> {
  await page.setViewportSize(DESKTOP)
  await page.goto(url)
  await expect(page.getByTestId(readyTestId)).toBeVisible()
  return page.getByTestId('auth-corner-controls').locator(SELECTOR)
}

/** Ouvre la liste au clavier et rend la langue surlignée. */
async function openLanguages(page: Page, trigger: Locator): Promise<Locator> {
  const highlighted = page.locator('[role="menuitem"][data-highlighted]')
  await openWithKeyboard(page, trigger, highlighted)
  await expect(highlighted).toHaveCount(1)
  // Repère stable : `data-highlighted` disparaît quand la mesure retire le focus.
  return page.locator(`[role="menuitem"][href="${await highlighted.getAttribute('href')}"]`)
}

async function measureSelector(
  page: Page,
  id: SelectorLocationId,
  minPx: number,
  mode: string,
  density: number,
): Promise<void> {
  const trigger = await OPEN_LOCATION[id](page)
  await expectDensity(page, density)
  await tabTo(page, trigger)
  expectRing('bouton', await measure(page, `${mode} ${id} bouton`, trigger), minPx)
  const highlighted = await openLanguages(page, trigger)
  const item = await measure(page, `${mode} ${id} langue surlignée`, highlighted)
  expectRing('langue surlignée', item, minPx)
}

const LOCATION_IDS = Object.keys(MEASURED_SELECTOR_LOCATIONS) as SelectorLocationId[]
const APP_IDS: readonly SelectorLocationId[] = ['sidebar', 'dashboardDrawer']
const PUBLIC_IDS = LOCATION_IDS.filter((id) => !APP_IDS.includes(id))

/** Un test par emplacement, dans la session qui lui convient. */
function selectorTests(
  minPx: number,
  mode: string,
  { prepare, density = 1 }: { prepare?: (page: Page) => Promise<void>; density?: number } = {},
): void {
  const declare = (id: SelectorLocationId): void => {
    test(`sélecteur de langue : ${MEASURED_SELECTOR_LOCATIONS[id].label}`, async ({ page }) => {
      await prepare?.(page)
      await measureSelector(page, id, minPx, mode, density)
    })
  }
  PUBLIC_IDS.forEach(declare)
  test.describe('en session', () => {
    test.use({ storageState: sessionState(PROD) })
    APP_IDS.forEach(declare)
  })
}

test.describe('#419 — réglages sur téléphone', () => {
  test.use({ storageState: sessionState(PROD) })

  test('shows a painted focus indicator on the three mobile settings controls in light and dark', async ({
    page,
  }) => {
    test.setTimeout(90_000)
    await measureMobileSettings(page, 2, 'T1')
  })
})

test.describe('#419 — shows a focus indicator on the language selector trigger and highlighted item at every location', () => {
  test.setTimeout(90_000)
  selectorTests(1, 'T2')
})

test.describe('#419 — keeps the focus indicator painted under emulated forced colors', () => {
  test.setTimeout(90_000)

  const forceColors = async (page: Page): Promise<void> => {
    await page.emulateMedia({ forcedColors: 'active' })
    expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true)
  }
  selectorTests(1, 'T4', { prepare: forceColors })

  test('bouton, lien, champ et entrée de menu', async ({ page }) => {
    await forceColors(page)
    const selector = await openPublic(page, '/fr/login', 'login-form')
    for (const [label, target] of [
      ['bouton', page.getByTestId('auth-theme-toggle')],
      ['lien', page.locator('a[href="/fr/forgot-password"]')],
      ['champ', page.getByTestId('login-username')],
    ] as const) {
      await tabTo(page, target)
      expectRing(label, await measure(page, `T4 ${label}`, target), 1)
    }
    const item = await openLanguages(page, selector)
    expectRing('entrée de menu', await measure(page, 'T4 entrée de menu', item), 1)
  })

  test.describe('en session', () => {
    test.use({ storageState: sessionState(PROD) })

    test('réglages sur téléphone', async ({ page }) => {
      await forceColors(page)
      await measureMobileSettings(page, 1, 'T4')
    })

    test('onglet et liste déroulante', async ({ page }) => {
      await forceColors(page)
      await page.setViewportSize(DESKTOP)
      await openSettingsChapter(page, 'preferences')
      const tab = page.getByTestId('settings-tab-preferences')
      await tabTo(page, tab)
      // Seul contour rentrant du lot (`.mt-tablist-scroll`).
      expectRing('onglet', await measure(page, 'T4 onglet', tab, { insidePx: 4 }), 1)
      const select = page.getByTestId('pref-language')
      await tabTo(page, select)
      expectRing('liste déroulante', await measure(page, 'T4 liste déroulante', select), 1)
    })

    test('interrupteur', async ({ page }) => {
      await forceColors(page)
      await page.setViewportSize(DESKTOP)
      const userId = await getUserId(page)
      const category = await seedCategory(page, unique('419 Cat'))
      const product = await seedProduct(page, {
        userId,
        name: unique('419 Prod'),
        categoryId: category.id,
      })
      await page.goto(`/fr/products/${product.id}`, { waitUntil: 'domcontentloaded' })
      await page.getByTestId('timeline-event').first().click()
      await page.getByTestId('event-drawer-edit').click()
      await expect(page.getByTestId('event-form')).toBeVisible()
      const input = page.getByTestId('event-form-archived-toggle')
      const track = input.locator('xpath=following-sibling::span[1]')
      await expect(track).toBeVisible()
      await tabTo(page, input)
      const rings = await measure(page, 'T4 interrupteur', input, { visual: track })
      expectRing('interrupteur', rings, 1)
    })
  })
})

for (const deviceScaleFactor of [1.25, 2]) {
  test.describe(`#419 — paints the focus indicator at 3:1 or more at device scale factors 1.25 and 2 : ${deviceScaleFactor}`, () => {
    test.setTimeout(90_000)
    test.use({ deviceScaleFactor })
    selectorTests(1, `T5@${deviceScaleFactor}`, { density: deviceScaleFactor })

    test.describe('en session', () => {
      test.use({ storageState: sessionState(PROD) })
      test('réglages sur téléphone', async ({ page }) => {
        await measureMobileSettings(page, 1, `T5@${deviceScaleFactor}`, deviceScaleFactor)
      })
    })
  })
}
