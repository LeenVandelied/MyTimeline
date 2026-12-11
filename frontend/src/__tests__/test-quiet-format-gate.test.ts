// @vitest-environment node
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * #660 — `scripts/test-quiet.sh frontend` lance `npm run format:check` après le lint,
 * comme le job CI `frontend`. Garde par lecture statique du script, du workflow CI et
 * du README. Le cas « un fichier mal formaté fait échouer la portée » reste manuel.
 */
const frontendRoot = resolve(__dirname, '..', '..')
const repoRoot = resolve(frontendRoot, '..')
// Normalise les fins de ligne : le script est en CRLF sur les postes Windows.
const read = (rel: string) => readFileSync(resolve(repoRoot, rel), 'utf8').replace(/\r\n/g, '\n')

const script = read('scripts/test-quiet.sh')
const ci = read('.github/workflows/ci.yml')
const readme = read('README.md')

// Corps d'une fonction shell : de `name() {` à la première `}` en colonne 0.
function shellFunction(src: string, name: string): string {
  const start = src.indexOf(`\n${name}() {`)
  expect(start, `fonction ${name} introuvable dans test-quiet.sh`).toBeGreaterThan(-1)
  const end = src.indexOf('\n}\n', start)
  return src.slice(start, end)
}

const codeLines = (src: string) => src.split('\n').filter((l) => !/^\s*#/.test(l))

// Étapes du script, dans l'ordre : le helper npm porte le nom du script, Vitest est `test`.
function scriptSteps(): string[] {
  const body = codeLines(shellFunction(script, 'run_frontend')).join('\n')
  const steps: string[] = []
  for (const m of body.matchAll(/run_frontend_npm_step\s+(\S+)|run_frontend_unit\b/g)) {
    steps.push(m[1] ?? 'test')
  }
  return steps
}

// Étapes `npm run` du job CI `frontend`, dans l'ordre (installation exclue).
function ciSteps(): string[] {
  const start = ci.indexOf('\n  frontend:')
  expect(start, 'job frontend introuvable dans ci.yml').toBeGreaterThan(-1)
  const rest = ci.slice(start + 1)
  const next = rest.slice(1).search(/\n {2}[A-Za-z0-9_-]+:/)
  const job = next === -1 ? rest : rest.slice(0, next + 1)
  const steps: string[] = []
  for (const m of job.matchAll(/^\s+run:\s+npm run (\S+)/gm)) {
    steps.push(m[1] === 'test:coverage' ? 'test' : m[1])
  }
  return steps
}

describe('#660 — test-quiet.sh frontend runs the format check like the CI job', () => {
  it('frontend scope runs the format check step after lint, as in the CI job', () => {
    const steps = scriptSteps()
    expect(steps).toContain('format:check')
    expect(steps.indexOf('format:check')).toBeGreaterThan(steps.indexOf('lint'))
    expect(steps.at(-1)).toBe('format:check')
  })

  it('step order of the script matches the CI frontend job', () => {
    expect(ciSteps()).toEqual(['build', 'test', 'typecheck', 'lint', 'format:check'])
    expect(scriptSteps()).toEqual(ciSteps())
  })

  it('format step is declared required', () => {
    const call = codeLines(shellFunction(script, 'run_frontend')).find((l) =>
      l.includes('format:check'),
    )
    expect(call, 'aucun appel format:check dans run_frontend').toBeDefined()
    expect(call).toMatch(
      /run_frontend_npm_step\s+format:check\s+"[^"]+"\s+required\s+\|\|\s+return\s+\$\?/,
    )
  })

  it('header and README mention the format check', () => {
    const header = script.slice(0, script.indexOf('set -euo pipefail'))
    const headerFrontend = header.slice(
      header.indexOf('#   frontend '),
      header.indexOf('#   frontend-unit'),
    )
    expect(headerFrontend).toMatch(/format:check|prettier/i)

    const start = readme.indexOf('`test-quiet.sh frontend` exécute la vérification')
    expect(start, 'paragraphe test-quiet frontend introuvable dans README.md').toBeGreaterThan(-1)
    const para = readme.slice(start, readme.indexOf('`test-quiet.sh frontend-unit`', start))
    expect(para).toMatch(/format:check|prettier/i)

    const usage = readme.split('\n').find((l) => l.includes('./scripts/test-quiet.sh frontend '))
    expect(usage).toMatch(/format|prettier/i)
  })

  it('format failure message names npm run format', () => {
    const hintRe = /npm run format(?![:\w-])/
    const fn = codeLines(shellFunction(script, 'run_frontend'))
    const callAt = fn.findIndex((l) => l.includes('format:check'))
    expect(callAt, 'aucun appel format:check dans run_frontend').toBeGreaterThan(-1)
    // Chemin d'échec de l'étape : la suite de l'appel jusqu'au message final de succès,
    // ou, dans le helper, une ligne d'aide placée après une condition sur format:check.
    const afterCall = fn.slice(callAt)
    const okAt = afterCall.findIndex((l) => l.includes('✓ Frontend : OK'))
    const inRunFrontend = afterCall.slice(0, okAt === -1 ? undefined : okAt)
    const helper = codeLines(shellFunction(script, 'run_frontend_npm_step'))
    const helperHint = helper.findIndex((l) => hintRe.test(l))
    const helperGuard = helper.findIndex((l) => l.includes('format:check'))
    const onFormatFailure =
      inRunFrontend.some((l) => hintRe.test(l)) ||
      (helperHint > -1 && helperGuard > -1 && helperGuard < helperHint)
    expect(
      onFormatFailure,
      "aucune aide `npm run format` sur le chemin d'échec de format:check",
    ).toBe(true)
  })
})
