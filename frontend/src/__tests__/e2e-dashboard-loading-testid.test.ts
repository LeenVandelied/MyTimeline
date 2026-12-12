// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * #823 — la page du tableau de bord n'a plus d'écran de chargement propre
 * (`dashboard-loading`) : le shell garde la session. Les scénarios qui attendaient sa
 * disparition ne vérifiaient plus rien. Garde statique, lit les sources sans les exécuter :
 * aucun fichier de `e2e/` ne cible le testid exact `dashboard-loading`.
 */
const frontendRoot = resolve(__dirname, '..', '..')
const e2eRoot = resolve(frontendRoot, 'e2e')

const REMOVED_TESTID = /['"`]dashboard-loading['"`]/

function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
}

function e2eFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) return e2eFiles(full)
    return /\.(?:[cm]?[jt]sx?)$/.test(entry.name) ? [full] : []
  })
}

const sources = e2eFiles(e2eRoot).map((full) => ({
  file: relative(frontendRoot, full).split('\\').join('/'),
  code: stripComments(readFileSync(full, 'utf8')),
}))

describe('#823 — scénarios du tableau de bord et indicateur de chargement', () => {
  it('noE2eSpecWaitsForRemovedDashboardLoadingTestId', () => {
    expect(sources.length, 'aucun fichier e2e balayé').toBeGreaterThan(0)
    for (const { file, code } of sources) {
      expect(code, `${file} cible l'ancien indicateur dashboard-loading`).not.toMatch(
        REMOVED_TESTID,
      )
    }
  })
})
