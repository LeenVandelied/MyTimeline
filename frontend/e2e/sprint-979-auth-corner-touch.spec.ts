import { type Page } from '@playwright/test'
import { expect, test } from './support/fixtures'

/**
 * #979 — sur téléphone, la carte d'authentification ne doit pas passer sous la ZONE TACTILE
 * du coin thème et langue, et pas seulement sous sa boîte visible.
 *
 * `sprint-96-auth-banner-overlap.spec.ts` (verrouillé) mesure la boîte de 36 px du coin
 * (haut 16 px, bas 52 px). Or chaque bouton porte une cible tactile de 44 px (`::before`
 * centré, `TOUCH_TARGET_HITBOX` de `src/lib/touchTarget.ts`) : son bas est à 34 + 22 = 56 px.
 * Une carte à 52 px passerait ce test tout en recouvrant 4 px de la cible. Ici le bas de la
 * zone est calculé depuis le centre vertical du bouton, sans bannière.
 */

/** Cible tactile des boutons du coin (`before:h-11`, 44 px), même valeur que la spec #656. */
const TOUCH_TARGET = 44
/** Tolérance de sous-pixel. Jamais un moyen d'absorber une dérive. */
const EPSILON = 1

const AUTH_PAGES = [
  { name: 'login', path: '/fr/login' },
  { name: 'register', path: '/fr/register' },
  { name: 'forgot-password', path: '/fr/forgot-password' },
  { name: 'reset-password', path: '/fr/reset-password?token=e2e-979-corner-touch' },
] as const

const PHONE_VIEWPORTS = [
  { width: 390, height: 844 },
  { width: 360, height: 640 },
] as const

type Box = { x: number; y: number; width: number; height: number }

async function box(page: Page, testId: string): Promise<Box> {
  const found = await page.getByTestId(testId).first().boundingBox()
  expect(found, `boîte introuvable pour ${testId}`).not.toBeNull()
  return found as Box
}

for (const vp of PHONE_VIEWPORTS) {
  test.describe(`#979 — carte vs zone tactile du coin (${vp.width}x${vp.height})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } })

    for (const authPage of AUTH_PAGES) {
      test(`${authPage.name} — haut de la carte sous la zone tactile`, async ({ page }) => {
        await page.goto(authPage.path)
        await expect(page.getByTestId('network-banner')).toHaveCount(0)

        const toggle = await box(page, 'auth-theme-toggle')
        const card = await box(page, 'auth-form-card')
        const touchBottom = toggle.y + toggle.height / 2 + TOUCH_TARGET / 2

        expect(
          card.y,
          `la carte (y=${Math.round(card.y)}) recouvre la zone tactile (bas à ${Math.round(touchBottom)})`,
        ).toBeGreaterThanOrEqual(touchBottom - EPSILON)
      })
    }
  })
}
