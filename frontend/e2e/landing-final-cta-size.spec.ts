import { test, expect, type Page } from '@playwright/test'

/**
 * #801 — Le bouton du bandeau final suit le gabarit large du DS (`cta-lg`), comme le
 * bouton principal du bloc principal : hauteur minimale 46 px, texte 14 px, marges
 * horizontales 22 px. Mesuré sur les styles calculés, à 375 et 1280 px, aux 4 locales.
 *
 * Landing publique : aucun `storageState` requis.
 */

const LOCALES = ['fr', 'en', 'es', 'de'] as const
const WIDTHS = [375, 1280] as const
const HERO_ID = 'landing-hero-cta-primary'
const FINAL_ID = 'landing-final-cta-register'

interface Metrics {
  minHeight: string
  fontSize: string
  paddingLeft: string
  paddingRight: string
}

async function metrics(page: Page, id: string): Promise<Metrics> {
  const el = page.getByTestId(id)
  await el.scrollIntoViewIfNeeded()
  await expect(el).toBeVisible()
  return el.evaluate((node) => {
    const s = getComputedStyle(node)
    return {
      minHeight: s.minHeight,
      fontSize: s.fontSize,
      paddingLeft: s.paddingLeft,
      paddingRight: s.paddingRight,
    }
  })
}

test.describe('#801 — bouton du bandeau final et gabarit large', () => {
  for (const width of WIDTHS) {
    test.describe(`à ${width} px`, () => {
      test.use({ viewport: { width, height: 900 } })

      for (const locale of LOCALES) {
        test(`${locale} : final banner button metrics equal the hero button metrics`, async ({
          page,
        }) => {
          await page.goto(`/${locale}`, { waitUntil: 'domcontentloaded' })
          await page.evaluate(() => document.fonts.ready)
          const hero = await metrics(page, HERO_ID)
          const final = await metrics(page, FINAL_ID)
          console.log(
            `[#801] ${width} ${locale} hero=${JSON.stringify(hero)} final=${JSON.stringify(final)}`,
          )

          expect(hero).toEqual({
            minHeight: '46px',
            fontSize: '14px',
            paddingLeft: '22px',
            paddingRight: '22px',
          })
          expect(final).toEqual(hero)
        })
      }
    })
  }
})
