// @vitest-environment node
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * #823 — la page du tableau de bord n'a plus d'écran de chargement propre
 * (`dashboard-loading`) : le shell garde la session. Les scénarios qui attendaient sa
 * disparition ne vérifiaient plus rien. Ils attendent le squelette réel de la route
 * (`dashboard-loading-skeleton`, `loading.tsx`). Garde statique, lit les sources sans
 * les exécuter.
 */
const frontendRoot = resolve(__dirname, '..', '..')

// Liste fermée : les scénarios qui attendaient la fin du chargement du tableau de bord.
const SPECS = [
  'e2e/dashboard-landscape-rail-logout.spec.ts',
  'e2e/dashboard-mobile.spec.ts',
  'e2e/sprint-100-fab-clearance.spec.ts',
  'e2e/sprint-101-fab-landscape.spec.ts',
] as const

const REMOVED_TESTID = /['"`]dashboard-loading['"`]/
const REAL_TESTID = /['"`]dashboard-loading-skeleton['"`]/

function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
}

describe('#823 — scénarios du tableau de bord et indicateur de chargement', () => {
  it('noE2eSpecWaitsForRemovedDashboardLoadingTestId', () => {
    for (const file of SPECS) {
      const code = stripComments(readFileSync(resolve(frontendRoot, file), 'utf8'))
      expect(code, `${file} cible l'ancien indicateur dashboard-loading`).not.toMatch(
        REMOVED_TESTID,
      )
      expect(code, `${file} n'attend pas le squelette réel`).toMatch(REAL_TESTID)
    }
  })
})
