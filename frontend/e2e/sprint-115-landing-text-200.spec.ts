import { test, expect, type Page } from '@playwright/test'
import { waitForFonts } from './support/contrast'
import { expectNoTextOverflow } from './support/text-overflow'
import { applyTextX2 } from './support/text-zoom'

/**
 * #799, #865 — WCAG 1.4.4 : la landing reste lisible SANS défilement horizontal à 200 % de
 * texte, en `fr`, `en`, `es` et `de`, à 320, 375 et 1024 px.
 *
 * Simulation : tokens `--text-*` doublés (`support/text-zoom.ts`, PIT-S104-003 —
 * `html{font-size:200%}` ne change rien dans ce dépôt).
 *
 * Relevé AVANT correctif (macOS, Chromium Playwright, `next dev`) :
 *   - header 375 px : document à 504 px (`fr`) / 529 px (`de`) — logo + CTA + burger
 *     sur une ligne qui ne passait pas à la ligne ;
 *   - header 1024 px `de` : document à 1054 px (groupe langue/thème/CTA 534 px) ;
 *   - hero : `h1` 417 px pour 343 (375 px `de`), 537 / 679 px pour 396 (1024 px) —
 *     à 1024 px le texte débordait SUR la frise animée sans élargir le document ;
 *   - frise (1024 px) : `h3`/`p` de jalon à ~250 px pour une colonne de 227 ;
 *   - bandeau final (375 px) : bouton 389 px (`fr`), `h2` 398 px (`de`) pour 343 ;
 *   - pied de page : sain.
 *
 * La sonde (document, `body` et éléments porteurs de texte) et ses exclusions vivent dans
 * `support/text-overflow.ts`, partagée avec `sprint-865-public-text-200.spec.ts`.
 *
 * #865 — ajout de 320 px dans les quatre langues, et de `en` à 375 et 1024 px.
 */

const SECTIONS = {
  header: '[data-testid="landing-header-bar"]',
  hero: 'section:has([data-testid="landing-hero-cta-primary"])',
  frieze: '#how-it-works',
  finalCta: 'section:has([data-testid="landing-final-cta-register"])',
  footer: 'footer',
} as const

const FROZEN_SECTIONS_CSS =
  '.section-animation { opacity: 1 !important; transform: none !important; transition: none !important }'

test.use({ contextOptions: { reducedMotion: 'reduce' } })

async function gotoLandingX2(page: Page, locale: string): Promise<void> {
  await page.goto(`/${locale}`, { waitUntil: 'domcontentloaded' })
  await waitForFonts(page)
  await expect(page.getByTestId('landing-header-bar')).toBeVisible()
  await page.addStyleTag({ content: FROZEN_SECTIONS_CSS })

  const h1 = page.locator(SECTIONS.hero).locator('h1')
  const before = await h1.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
  const nominal = await applyTextX2(page)
  await waitForFonts(page)
  // Précondition : la simulation a PRIS — sans elle, tout le reste est vacant.
  await expect
    .poll(() => h1.evaluate((el) => parseFloat(getComputedStyle(el).fontSize)))
    .toBe(before * 2)
  expect(nominal['2xs'], 'échelle DS lue sur :root').toBeGreaterThan(0)
}

for (const locale of ['fr', 'en', 'es', 'de'] as const) {
  for (const width of [320, 375, 1024] as const) {
    test(`${width} px, ${locale}, texte ×2 — aucun débordement horizontal (5 sections)`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 })
      await gotoLandingX2(page, locale)

      // Chaque section doit exister : une section introuvable rendrait la sonde vacante.
      for (const [name, selector] of Object.entries(SECTIONS)) {
        await expect(page.locator(selector), `section ${name}`).toHaveCount(1)
      }

      await expectNoTextOverflow(page, SECTIONS, { minTextElements: 20 })
    })
  }
}
