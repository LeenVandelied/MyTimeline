// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import { basename, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as ts from 'typescript'
import { describe, expect, it } from 'vitest'

import {
  MEASURED_SELECTOR_LOCATIONS,
  PREVIOUSLY_MEASURED_LOCATIONS,
  type SelectorLocation,
} from '../../../e2e/support/language-selector-locations'

/**
 * #419 — Tout écran qui propose le sélecteur de langue doit figurer dans la table des
 * emplacements mesurés au clavier (`e2e/sprint-419-focus-surfaces.spec.ts`).
 *
 * On part du module du sélecteur et on remonte les imports de proche en proche
 * (statiques, `import()`, réexports, alias du `tsconfig`) jusqu'aux fichiers de route de
 * `app/`. Règle stricte : importer vaut monter, quel que soit le nom donné à l'import.
 * Seuls les imports de type, effacés à la compilation, ne comptent pas.
 *
 * NON VU : un `import()` dont le chemin est calculé, et un second montage du même
 * composant sur une route déjà dans la table.
 */

const ROOT = fileURLToPath(new URL('../../../', import.meta.url))
const SELECTOR = 'src/components/ui/language-selector.tsx'
const NO_ROUTE = 'aucune route'
/** Fichiers que Next.js rend de lui-même dans `app/`. */
const ROUTE_FILE =
  /^app\/(.*\/)?(page|layout|template|loading|error|not-found|default|forbidden|unauthorized|global-error|global-not-found)\.[jt]sx?$/

/** Chemin relatif à `frontend/`, à `/` comme dans la table, y compris sous Windows. */
const toPath = (file: string): string => relative(ROOT, file).split(sep).join('/')

const { options } = ts.parseJsonConfigFileContent(
  ts.readConfigFile(join(ROOT, 'tsconfig.json'), ts.sys.readFile).config,
  ts.sys,
  ROOT,
)

/** Modules locaux importés par un fichier, hors imports de type. */
function importsOf(file: string): string[] {
  const found: string[] = []
  const visit = (node: ts.Node): void => {
    let specifier: ts.Node | undefined
    if (ts.isImportDeclaration(node) && !node.importClause?.isTypeOnly) {
      specifier = node.moduleSpecifier
    } else if (ts.isExportDeclaration(node) && !node.isTypeOnly) {
      specifier = node.moduleSpecifier
    } else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      specifier = node.arguments[0]
    }
    if (specifier != null && ts.isStringLiteralLike(specifier)) {
      const target = ts.resolveModuleName(specifier.text, file, options, ts.sys).resolvedModule
      if (target != null && !target.isExternalLibraryImport) {
        found.push(toPath(target.resolvedFileName))
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true))
  return found
}

const SOURCES = ['app', 'src'].flatMap((dir) =>
  readdirSync(join(ROOT, dir), { recursive: true, withFileTypes: true })
    .filter(({ name }) => /\.[jt]sx?$/.test(name) && !/\.(test|spec|stories)\./.test(name))
    .map((entry) => join(entry.parentPath, entry.name)),
)

const importers = new Map<string, Set<string>>()
for (const file of SOURCES) {
  for (const target of importsOf(file)) {
    importers.set(target, (importers.get(target) ?? new Set()).add(toPath(file)))
  }
}

/** Fichiers de route atteints en remontant les imports depuis `module`, lui compris. */
function routesOf(module: string): string[] {
  const seen = new Set([module])
  for (const current of seen) importers.get(current)?.forEach((importer) => seen.add(importer))
  const routes = [...seen].filter((path) => ROUTE_FILE.test(path))
  return routes.length > 0 ? routes : [NO_ROUTE]
}

const line = (component: string, route: string): string => `${component} sur ${route}`

describe('LanguageSelector — emplacements mesurés au clavier (#419)', () => {
  it('lit bien les sources du frontend', () => {
    expect(SOURCES.length).toBeGreaterThan(100)
    expect(SOURCES.map((file) => basename(file))).toContain('language-selector.tsx')
  })

  it('lists every component mounting the language selector among the measured locations', () => {
    const mounted = [...(importers.get(SELECTOR) ?? [])].flatMap((component) =>
      routesOf(component).map((route) => line(component, route)),
    )
    const listed: readonly SelectorLocation[] = [
      ...Object.values(MEASURED_SELECTOR_LOCATIONS),
      ...PREVIOUSLY_MEASURED_LOCATIONS,
    ]
    expect(
      mounted.sort(),
      "emplacement du sélecteur de langue absent de la table des mesures (ou l'inverse) : " +
        'mettre à jour e2e/support/language-selector-locations.ts',
    ).toEqual(listed.map(({ component, route }) => line(component, route)).sort())
  })
})
