import { test, expect } from '@playwright/test'
import { describeRendering, readAtRest, waitForFonts } from './support/contrast'

/**
 * #794 — Contraste du nom du produit (« Ma Timeline ») de la landing, en-tête et pied de
 * page, thèmes clair et sombre.
 *
 * Le nom passe en encre (plus d'accent) : cette spec vérifie qu'il reste lisible. Seuil =
 * seuil WCAG AA applicable à la taille rendue (`wcagThreshold`, 3:1 en grand texte, 4.5:1
 * sinon), PAS le plancher projet des CTA.
 *
 * Aucune authentification : la landing est publique. `next-themes` est en
 * `defaultTheme="system"` : l'émulation `colorScheme` suffit à poser `.dark`.
 */

const SCHEMES = ['light', 'dark'] as const

for (const scheme of SCHEMES) {
  test.describe(`Landing — nom du produit, thème ${scheme}`, () => {
    test.use({ colorScheme: scheme })

    test('wordmark contrast in header and footer, both themes', async ({ page }) => {
      await page.goto('/fr', { waitUntil: 'domcontentloaded' })
      await waitForFonts(page)

      const targets = [
        {
          name: 'en-tête',
          locator: page.locator('header').getByText('Ma Timeline', { exact: true }),
        },
        {
          name: 'pied de page',
          locator: page.locator('footer').getByText('Ma Timeline', { exact: true }),
        },
      ]
      for (const target of targets) {
        await expect(target.locator).toHaveCount(1)
        const rendering = await readAtRest(page, target.locator)
        const label = `${scheme} / ${target.name}`
        expect
          .soft(rendering.ratio, describeRendering(label, rendering))
          .toBeGreaterThanOrEqual(rendering.wcagThreshold)
      }
    })
  })
}
