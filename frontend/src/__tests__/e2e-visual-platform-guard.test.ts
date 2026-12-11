// @vitest-environment node
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * #548 — hors Linux, les tests de comparaison d'images sont ignorés (skip), sans échec.
 *
 * Les références `*-chromium-linux.png` n'existent que pour Linux (CI). Sur une autre
 * plateforme, chaque `toHaveScreenshot` échoue sans cause applicative. Ce garde lit les
 * specs E2E (Node pur, sans navigateur ni serveur) et exige que toute spec qui compare une
 * capture porte une garde de plateforme, posée AVANT le premier test pour couvrir les 10
 * tests de comparaison (et le contrôle négatif qui lit les mêmes références).
 *
 * Il vit ici et non sous `e2e/` : Vitest exclut `e2e/**` et Playwright prendrait un
 * `*.test.ts` sous son `testDir` pour une spec.
 */

const E2E_DIR = resolve(__dirname, '../../e2e')

/** Retire les commentaires : `toHaveScreenshot` apparaît aussi dans des blocs de doc. */
function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1')
}

/** Source de la spec, plus celle de ses imports relatifs (une garde peut être mutualisée). */
function sourceWithRelativeImports(file: string): string {
  const own = stripComments(readFileSync(file, 'utf8'))
  const imported = [...own.matchAll(/from\s+['"](\.[^'"]+)['"]/g)]
    .map((m) => resolve(dirname(file), m[1]))
    .map((base) => [`${base}.ts`, join(base, 'index.ts')].find((p) => existsSync(p)))
    .filter((p): p is string => p !== undefined)
    .map((p) => stripComments(readFileSync(p, 'utf8')))
  return [own, ...imported].join('\n')
}

const SCREENSHOT_SPECS = readdirSync(E2E_DIR)
  .filter((name) => name.endsWith('.spec.ts'))
  .map((name) => join(E2E_DIR, name))
  .filter((file) => /\.toHaveScreenshot\(/.test(stripComments(readFileSync(file, 'utf8'))))

// Un `test.skip(<condition sur la plateforme ≠ linux>, <motif>)`, ou son équivalent `test.fixme`.
const PLATFORM_SKIP =
  /test\s*\.\s*(?:skip|fixme)\s*\(\s*(?:\(\s*\)\s*=>\s*)?[^;]*?(?:process\.platform|platform\s*\(\s*\))\s*(?:!==?|===?)\s*['"]linux['"]/

describe('#548 — comparaisons d’images ignorées hors Linux', () => {
  it('repère les specs de comparaison d’images (sprint-77-theme-visual au moins)', () => {
    expect(SCREENSHOT_SPECS.map((f) => f.split(/[\\/]/).pop())).toContain(
      'sprint-77-theme-visual.spec.ts',
    )
  })

  for (const file of SCREENSHOT_SPECS) {
    const name = file.split(/[\\/]/).pop()

    it(`${name} : une garde de plateforme ignore les tests hors Linux`, () => {
      const own = stripComments(readFileSync(file, 'utf8'))
      const guard = PLATFORM_SKIP.exec(sourceWithRelativeImports(file))

      expect(
        guard,
        `${name} compare des captures mais n'ignore pas ses tests hors Linux : sur Mac ou ` +
          `Windows, les 10 comparaisons échouent faute de référence (-chromium-linux.png seulement).`,
      ).not.toBeNull()

      // Garde de portée fichier : posée avant le premier test, elle couvre les 10 tests.
      const firstTest = own.search(/\btest(?:\s*\.\s*describe)?\s*\(/)
      // Garde mutualisée dans un import : seule sa présence est vérifiable ici.
      const guardInSpec = PLATFORM_SKIP.exec(own)
      if (guardInSpec !== null) {
        expect(
          guardInSpec.index,
          `${name} : la garde de plateforme doit précéder le premier test() pour couvrir toutes les comparaisons.`,
        ).toBeLessThan(firstTest === -1 ? Infinity : firstTest)
      }
    })
  }
})
