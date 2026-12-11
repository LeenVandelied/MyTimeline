// @vitest-environment node
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * #686 — LES TRACES PLAYWRIGHT CONTIENNENT COOKIES DE SESSION ET MOTS DE PASSE.
 *
 * Décision du plan de sprint : ne plus enregistrer de trace en CI (les captures
 * d'écran restent) et ne rien désigner de trace dans l'étape d'envoi des artefacts
 * d'échec. Les traces atterrissent dans `test-results/` ; le rapport HTML embarque
 * les siennes dans `playwright-report/data/`.
 */
const repoRoot = resolve(__dirname, '..', '..', '..')

describe('#686 — e2e traces are not recorded nor published in CI', () => {
  const saved = { ci: process.env.CI, base: process.env.PLAYWRIGHT_BASE_URL }
  beforeEach(() => {
    process.env.CI = 'true'
    process.env.PLAYWRIGHT_BASE_URL = 'http://localhost:3000'
    vi.resetModules()
  })
  afterEach(() => {
    if (saved.ci === undefined) delete process.env.CI
    else process.env.CI = saved.ci
    if (saved.base === undefined) delete process.env.PLAYWRIGHT_BASE_URL
    else process.env.PLAYWRIGHT_BASE_URL = saved.base
  })

  it('Playwright config does not record traces in CI', async () => {
    const mod = await import('../../playwright.config')
    const trace = (mod.default as { use?: { trace?: unknown } }).use?.trace
    const mode =
      typeof trace === 'object' && trace !== null ? (trace as { mode?: string }).mode : trace
    expect(mode ?? 'off').toBe('off')
  })

  it('failure artifact step uploads no trace archive', () => {
    const ci = readFileSync(resolve(repoRoot, '.github/workflows/ci.yml'), 'utf8').replace(
      /\r\n/g,
      '\n',
    )
    const start = ci.indexOf('- name: Upload Playwright report (on failure)')
    expect(start).toBeGreaterThan(-1)
    const rest = ci.slice(start + 1)
    const next = rest.search(/\n {6}- name:/)
    const step = rest.slice(0, next === -1 ? undefined : next)
    const pathBlock = /path:\s*\|\n((?: {10,}\S.*\n?)+)/.exec(step)
    expect(pathBlock, 'bloc `path:` de l’étape').not.toBeNull()
    const patterns = (pathBlock as RegExpExecArray)[1]
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
    const excluded = patterns.filter((p) => p.startsWith('!')).map((p) => p.slice(1))
    const designatesTrace = (p: string) => /trace/i.test(p)
    // Un dossier qui reçoit des traces (`test-results/`, `playwright-report/`) ne peut
    // être publié que si une exclusion explicite écarte les archives de trace.
    const traceHolders = patterns.filter(
      (p) => !p.startsWith('!') && /(test-results|playwright-report)/.test(p),
    )
    const traceExcluded = excluded.some(designatesTrace)
    const offenders = [
      ...patterns.filter((p) => !p.startsWith('!') && designatesTrace(p)),
      ...(traceExcluded ? [] : traceHolders),
    ]
    expect(offenders).toEqual([])
  })
})
