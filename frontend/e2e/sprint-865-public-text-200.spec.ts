import { test, expect, type Page } from '@playwright/test'
import { waitForFonts } from './support/contrast'
import { expectNoTextOverflow } from './support/text-overflow'
import { applyTextX2 } from './support/text-zoom'

/**
 * #865 — WCAG 1.4.4 : les écrans publics hors accueil restent lisibles SANS défilement
 * horizontal à 200 % de texte, à 320 et 1024 px, dans les quatre langues. Les écrans sont
 * mesurés à leur ouverture : aucun formulaire n'est envoyé.
 *
 * Simulation : `support/text-zoom.ts`. Sonde : `support/text-overflow.ts`.
 */

const LOCALES = ['fr', 'en', 'es', 'de'] as const
const WIDTHS = [320, 1024] as const

interface Screen {
  name: string
  path: string
  /** Présent seulement sur l'écran attendu : sans lui, la sonde mesurerait autre chose. */
  ready: string
  /** Titre dont la taille calculée prouve que l'agrandissement a pris. */
  heading: string
}

const authScreen = (name: string, ready: string, query = ''): Screen => ({
  name,
  path: `${name}${query}`,
  ready: `[data-testid="${ready}"]`,
  heading: '[data-testid="auth-form-card"] h2',
})

const legalScreen = (name: string): Screen => ({
  name,
  path: name,
  ready: `[data-testid="${name}-toc"]`,
  heading: 'h1',
})

const SCREENS: readonly Screen[] = [
  authScreen('login', 'login-form'),
  authScreen('register', 'register-form'),
  authScreen('forgot-password', 'forgot-form'),
  // Jeton factice : le formulaire s'affiche sans appel serveur.
  authScreen('reset-password', 'reset-confirm-password', '?token=jeton-factice'),
  legalScreen('privacy'),
  legalScreen('terms'),
]

test.use({ contextOptions: { reducedMotion: 'reduce' } })

async function gotoScreenX2(page: Page, locale: string, screen: Screen): Promise<void> {
  await page.goto(`/${locale}/${screen.path}`, { waitUntil: 'domcontentloaded' })
  await waitForFonts(page)
  await expect(page.locator(screen.ready)).toBeVisible()

  const heading = page.locator(screen.heading)
  const fontSize = () => heading.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
  const before = await fontSize()
  await applyTextX2(page)
  await waitForFonts(page)
  // Précondition : la simulation a PRIS — sans elle, tout le reste est vacant.
  await expect.poll(fontSize, `${locale} ${screen.name} : texte doublé`).toBe(before * 2)
}

for (const width of WIDTHS) {
  for (const screen of SCREENS) {
    test(`${width} px, ${screen.name}, texte ×2, 4 langues : aucun débordement horizontal`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 })
      for (const locale of LOCALES) {
        await gotoScreenX2(page, locale, screen)
        await expectNoTextOverflow(
          page,
          { [screen.name]: 'body' },
          { minTextElements: 5, context: `${locale}, ${screen.name}, ${width} px`, soft: true },
        )
      }
    })
  }
}
