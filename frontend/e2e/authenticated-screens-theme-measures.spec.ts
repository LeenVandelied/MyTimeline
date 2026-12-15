import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { ensureAuthenticated, openSettingsChapter } from './support/auth'
import { SHARED } from './support/accounts'
import { WCAG_AA_NORMAL, readStable, waitForFonts } from './support/contrast'
import { sessionState } from './support/session'

/**
 * #658 : deux rendus des écrans connectés mesurés au navigateur, dans les deux
 * thèmes (jsdom n'applique aucune feuille de style, il ne peut pas les prouver).
 *
 *  - la date d'une session (`.mt-date--long`, 13px) à côté de l'IP (15px) ;
 *  - la pilule de la navigation active en thème sombre (`--color-primary`).
 *
 * Les assertions portent sur des valeurs calculées (getComputedStyle, contraste),
 * jamais sur des classes ni sur une comparaison d'image.
 *
 * PREUVES. Quand `E2E_EVIDENCE_DIR` est posé, chaque cas y écrit une capture
 * et un fichier de mesures. Sans cette variable, rien n'est écrit : les preuves
 * du ticket vivent hors du dépôt.
 *
 * THÈME. Posé par `colorScheme` du contexte (thème système), donc sans écriture
 * de préférence sur le compte partagé. Le thème effectif est contrôlé (classe
 * `.dark` sur `<html>`) avant toute mesure.
 *
 * PRÉREQUIS RUNTIME : backend Spring + Postgres, front Next avec le proxy `/api`.
 */

test.use({ storageState: sessionState(SHARED) })

const EVIDENCE_DIR = process.env.E2E_EVIDENCE_DIR

type Scheme = 'light' | 'dark'

async function expectTheme(page: Page, scheme: Scheme): Promise<void> {
  if (scheme === 'dark') await expect(page.locator('html')).toHaveClass(/\bdark\b/)
  else await expect(page.locator('html')).not.toHaveClass(/\bdark\b/)
}

async function fontSizePx(locator: Locator): Promise<number> {
  return locator.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
}

/** Écrit la capture et les mesures d'un cas dans le dossier de preuves, s'il est posé. */
async function saveEvidence(
  name: string,
  target: Locator,
  measures: Record<string, unknown>,
): Promise<void> {
  if (!EVIDENCE_DIR) return
  mkdirSync(EVIDENCE_DIR, { recursive: true })
  await target.screenshot({ path: join(EVIDENCE_DIR, `${name}.png`) })
  writeFileSync(join(EVIDENCE_DIR, `${name}.json`), JSON.stringify(measures, null, 2))
}

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`#658 date et IP d'une session, thème ${scheme}`, () => {
    test.use({ colorScheme: scheme })

    test(`session date is 13px and IP is 15px in the ${scheme} theme`, async ({ page }) => {
      await openSettingsChapter(page, 'security')
      await expectTheme(page, scheme)

      const current = page.getByTestId('session-item').filter({ hasText: 'Session actuelle' })
      await expect(current).toHaveCount(1)
      const date = current.locator('time')
      // Le paragraphe qui porte l'IP (nœud texte) et la date : sa taille est celle de l'IP.
      const ipLine = date.locator('xpath=..')
      await expect(date).toBeVisible()
      await waitForFonts(page)

      const dateSize = await fontSizePx(date)
      const ipSize = await fontSizePx(ipLine)
      await saveEvidence(`session-${scheme}`, current, { scheme, dateSize, ipSize })

      expect(dateSize, 'taille de la date de la session courante').toBe(13)
      expect(ipSize, "taille de l'IP de la session courante").toBe(15)
    })
  })
}

test.describe('#658 navigation active, thème sombre', () => {
  test.use({ colorScheme: 'dark' })

  test('active navigation pill uses the primary colour in the dark theme', async ({ page }) => {
    await ensureAuthenticated(page)
    await expectTheme(page, 'dark')

    const pill = page.getByTestId('shell-sidebar-nav').locator('[aria-current="page"]')
    await expect(pill).toHaveCount(1)
    await expect(pill).toBeVisible()
    await page.mouse.move(0, 0)
    await waitForFonts(page)

    const rendering = await readStable(pill)
    await saveEvidence('navigation-dark', page.getByTestId('shell-sidebar-nav'), {
      scheme: 'dark',
      background: rendering.background,
      ink: rendering.foreground,
      ratio: rendering.ratio,
    })

    expect(rendering.background, 'fond de la pilule active').toBe('#ecedef')
    expect(
      rendering.ratio,
      `encre ${rendering.foreground} sur ${rendering.background} = ${rendering.ratio.toFixed(2)}:1`,
    ).toBeGreaterThanOrEqual(WCAG_AA_NORMAL)
    // Encre foncée : plus sombre que le fond clair de la pilule.
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(rendering.foreground.slice(i, i + 2), 16))
    expect((r + g + b) / 3, `encre ${rendering.foreground} foncée`).toBeLessThan(80)
  })
})

test.describe('#658 navigation active, thème clair (preuve visuelle)', () => {
  test.use({ colorScheme: 'light' })

  // Pas d'assertion de ticket : ce cas ne sert qu'à la quatrième capture (T4).
  test('navigation capture in the light theme', async ({ page }) => {
    test.skip(!EVIDENCE_DIR, 'E2E_EVIDENCE_DIR non posé : aucune preuve à écrire')
    await ensureAuthenticated(page)
    await expectTheme(page, 'light')

    const pill = page.getByTestId('shell-sidebar-nav').locator('[aria-current="page"]')
    await expect(pill).toHaveCount(1)
    await page.mouse.move(0, 0)
    await waitForFonts(page)

    const rendering = await readStable(pill)
    await saveEvidence('navigation-light', page.getByTestId('shell-sidebar-nav'), {
      scheme: 'light',
      background: rendering.background,
      ink: rendering.foreground,
      ratio: rendering.ratio,
    })
  })
})
