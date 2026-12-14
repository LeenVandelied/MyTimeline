import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import * as ts from 'typescript'
import { describe, expect, it } from 'vitest'

import { countIn, topLevelFunctions, type Signature } from './support/e2e-rate-limit-contract'

/**
 * #691 — provenance du classificateur de retry, exercée sur des sources synthétiques.
 * Complète `e2e-rate-limit-budget.test.ts` (verrouillé) pour les contournements relevés en revue.
 */
const REGISTER: Signature = { uiSubmit: 'register-submit', apiPath: '/api/auth/register' }

const HELPER =
  `const ATTEMPTS = 3\n` +
  `const isRegisterPost = (response) => response.url().includes('/api/auth/register')\n` +
  `async function submit(page, observed) {\n` +
  `  const [response] = await Promise.all([\n` +
  `    page.waitForResponse(isRegisterPost, { timeout: 10000 }),\n` +
  `    page.getByTestId('register-submit').click({ timeout: 5000 }),\n` +
  `  ])\n` +
  `  return response.status()\n` +
  `}\n`

function loopSource(prelude: string, call = 'classifyRegisterResponse', wrapper = ''): string {
  return (
    `${prelude}\n${HELPER}` +
    `${wrapper}test('x', async ({ page }) => {\n  let outcome = 'retry'\n` +
    `  // rate-limit-budget: retry-on-request-failure\n` +
    `  for (let attempt = 1; attempt <= ATTEMPTS && outcome === 'retry'; attempt++) {\n` +
    `    outcome = ${call}(await submit(page, []))\n  }\n})\n`
  )
}

function count(text: string): number {
  const source = ts.createSourceFile('fake/x.spec.ts', text, ts.ScriptTarget.Latest, true)
  // Le `test(...)` est la dernière instruction : le helper `submit` n'est pas compté deux fois.
  return countIn(
    source.statements[source.statements.length - 1],
    REGISTER,
    new Map([['submit', 1]]),
  )
}

const SUPPORT_IMPORT = "import { classifyRegisterResponse } from './support/register-retry'"

describe('#691 — le classificateur de retry doit être celui du module de support', () => {
  it('accepte le vrai import sans alias, avec ou sans extension', () => {
    expect(count(loopSource(SUPPORT_IMPORT)), 'le vrai import doit rester accepté').toBe(1)
    expect(
      count(loopSource("import { classifyRegisterResponse } from './support/register-retry.ts'")),
      'le vrai import avec extension doit rester accepté',
    ).toBe(1)
  })

  it('refuse un module homonyme dans un autre dossier (chemin entier jugé)', () => {
    expect(
      () =>
        count(loopSource("import { classifyRegisterResponse } from './ailleurs/register-retry'")),
      "`./ailleurs/register-retry` n'est pas le module de support, même avec le même dernier segment",
    ).toThrow(/HORS CONTRAT : .*n'est pas celui du module de support/)
  })

  it('refuse un import par défaut', () => {
    expect(
      () => count(loopSource("import classifyRegisterResponse from './autre'")),
      'un import par défaut ne peut pas être le classificateur du support',
    ).toThrow(/HORS CONTRAT : .*importé par défaut/)
  })

  it("refuse un classificateur lu dans l'espace de noms d'un autre module", () => {
    expect(
      () => count(loopSource("import * as retry from './autre'", 'retry.classifyRegisterResponse')),
      "`x.classifyRegisterResponse` d'un autre module doit rougir le garde-fou",
    ).toThrow(/HORS CONTRAT : .*espace de noms/)
  })

  it('refuse un alias inverse vers le nom du classificateur', () => {
    expect(
      () =>
        count(
          loopSource(
            "import { autre as classifyRegisterResponse } from './support/register-retry'",
          ),
        ),
      'un autre export renommé en classifyRegisterResponse ne doit pas passer pour le vrai',
    ).toThrow(/HORS CONTRAT : .*alias/)
  })

  it('refuse la déstructuration de require()', () => {
    expect(
      () => count(loopSource("const { classifyRegisterResponse } = require('./autre')")),
      'un classificateur déstructuré de require() doit rougir le garde-fou',
    ).toThrow(/HORS CONTRAT : .*lié dans ce fichier/)
  })

  it('refuse la déstructuration de await import()', () => {
    expect(
      () => count(loopSource("const { classifyRegisterResponse } = await import('./autre')")),
      'un classificateur déstructuré de await import() doit rougir le garde-fou',
    ).toThrow(/HORS CONTRAT : .*lié dans ce fichier/)
  })

  it('refuse un paramètre de fonction qui masque le classificateur', () => {
    expect(
      () =>
        count(
          loopSource(
            SUPPORT_IMPORT,
            'classifyRegisterResponse',
            'function shadow(classifyRegisterResponse) {}\n',
          ),
        ),
      'un paramètre nommé classifyRegisterResponse masque le vrai et doit rougir le garde-fou',
    ).toThrow(/HORS CONTRAT : .*lié dans ce fichier/)
  })

  it('accepte le vrai `e2e/auth.setup.ts` (import sans alias du module de support)', () => {
    const file = join(__dirname, '../../e2e/auth.setup.ts')
    const source = ts.createSourceFile(
      file,
      readFileSync(file, 'utf8'),
      ts.ScriptTarget.Latest,
      true,
    )
    const emitting = new Map<string, number>()
    const fns = topLevelFunctions(source)
    for (let pass = 0; pass < fns.size; pass++)
      for (const [name, body] of fns) emitting.set(name, countIn(body, REGISTER, emitting))
    expect(
      () => countIn(fns.get('provision')!, REGISTER, emitting),
      'auth.setup.ts doit rester accepté',
    ).not.toThrow()
  })
})
