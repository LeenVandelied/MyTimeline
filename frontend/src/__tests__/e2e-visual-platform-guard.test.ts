// @vitest-environment node
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

/**
 * #548 — hors Linux, les 10 tests de comparaison d'images sont ignorés (skipped) et ne
 * comptent pas comme des échecs.
 *
 * Les références `*-chromium-linux.png` n'existent que pour Linux (CI). On constate donc le
 * comportement À L'EXÉCUTION : Playwright joue la seule spec visuelle (projet `chromium`,
 * `--no-deps` pour éviter le provisioning des comptes) avec le rapporteur JSON, et on lit
 * le statut de chaque test. Le test lui-même ne tourne que hors Linux : sous Linux (CI) les
 * comparaisons sont censées s'exécuter, ce que couvre la spec elle-même.
 *
 * Prérequis local : un site servi sur `PLAYWRIGHT_BASE_URL` (défaut http://localhost:3000).
 * Il vit ici et non sous `e2e/` : Vitest exclut `e2e/**` et Playwright prendrait un
 * `*.test.ts` sous son `testDir` pour une spec.
 */

const FRONTEND_DIR = resolve(__dirname, '../..')
const PLAYWRIGHT_CLI = join(FRONTEND_DIR, 'node_modules/@playwright/test/cli.js')
const SPEC = 'sprint-77-theme-visual'
const CAPTURE_TESTS = 10

interface JsonTest {
  status: string
}
interface JsonSpec {
  title: string
  tests: JsonTest[]
}
interface JsonSuite {
  specs?: JsonSpec[]
  suites?: JsonSuite[]
}
interface JsonReport {
  stats: { expected: number; unexpected: number; flaky: number; skipped: number }
  suites: JsonSuite[]
}

function collect(suites: JsonSuite[]): JsonSpec[] {
  return suites.flatMap((s) => [...(s.specs ?? []), ...collect(s.suites ?? [])])
}

describe.skipIf(process.platform === 'linux')(
  `#548 — comparaisons d'images ignorées hors Linux (plateforme : ${process.platform})`,
  () => {
    let dir = ''
    let exitStderr = ''
    let report: JsonReport

    beforeAll(() => {
      dir = mkdtempSync(join(tmpdir(), 'pw-548-'))
      const out = join(dir, 'report.json')
      const run = spawnSync(
        process.execPath,
        [PLAYWRIGHT_CLI, 'test', SPEC, '--project=chromium', '--no-deps', '--reporter=json'],
        {
          cwd: FRONTEND_DIR,
          encoding: 'utf8',
          env: {
            ...process.env,
            PLAYWRIGHT_JSON_OUTPUT_NAME: out,
            PLAYWRIGHT_BASE_URL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3000',
          },
          timeout: 170_000,
        },
      )
      exitStderr = `${run.stderr ?? ''}`.slice(-2000)
      report = JSON.parse(readFileSync(out, 'utf8')) as JsonReport
    }, 180_000)

    afterAll(() => {
      if (dir) rmSync(dir, { recursive: true, force: true })
    })

    it('aucun test de la spec visuelle n’est en échec', () => {
      expect(
        report.stats.unexpected,
        `des tests de comparaison échouent hors Linux au lieu d'être ignorés\n${exitStderr}`,
      ).toBe(0)
      expect(report.stats.flaky).toBe(0)
    })

    it(`les ${CAPTURE_TESTS} tests de capture sont ignorés (skipped)`, () => {
      const captures = collect(report.suites).filter((s) =>
        s.title.includes('capture de référence'),
      )
      expect(captures).toHaveLength(CAPTURE_TESTS)

      const statuses = captures.flatMap((s) => s.tests.map((t) => t.status))
      expect(statuses).toHaveLength(CAPTURE_TESTS)
      expect(statuses.filter((s) => s !== 'skipped')).toEqual([])
    })

    it('le contrôle négatif, qui lit les mêmes références, est ignoré lui aussi', () => {
      const all = collect(report.suites)
      expect(all.length).toBeGreaterThan(CAPTURE_TESTS)
      expect(
        all.flatMap((s) => s.tests.map((t) => t.status)).filter((s) => s !== 'skipped'),
      ).toEqual([])
    })
  },
)
