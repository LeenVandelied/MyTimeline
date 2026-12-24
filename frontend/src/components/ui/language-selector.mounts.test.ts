// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import { basename, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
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
 * Deux niveaux sont comparés : les composants qui montent `<LanguageSelector>`, et ceux
 * qui montent ces composants (le coin d'authentification sert quatre écrans).
 */

const ROOT = fileURLToPath(new URL('../../../', import.meta.url))

const SOURCES = ['app', 'src'].flatMap((dir) =>
  readdirSync(join(ROOT, dir), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /(?<!\.(test|stories))\.tsx$/.test(entry.name))
    .map((entry) => {
      const file = join(entry.parentPath, entry.name)
      // Chemins à `/` comme dans la table, y compris sous Windows.
      return {
        path: relative(ROOT, file).split(sep).join('/'),
        code: readFileSync(file, 'utf8'),
      }
    }),
)

const mountersOf = (component: string): string[] =>
  SOURCES.filter(({ code }) => new RegExp(`<${component}\\b`).test(code)).map(({ path }) => path)

const mounts = mountersOf('LanguageSelector').flatMap((component) =>
  mountersOf(basename(component, '.tsx')).map((mountedBy) => `${component} dans ${mountedBy}`),
)

const LOCATIONS: readonly SelectorLocation[] = [
  ...Object.values(MEASURED_SELECTOR_LOCATIONS),
  ...PREVIOUSLY_MEASURED_LOCATIONS,
]

describe('LanguageSelector — emplacements mesurés au clavier (#419)', () => {
  it('lit bien les sources du frontend', () => {
    expect(SOURCES.length).toBeGreaterThan(100)
  })

  it('lists every component mounting the language selector among the measured locations', () => {
    const components = new Set(LOCATIONS.map(({ component }) => component))
    expect(
      mountersOf('LanguageSelector').filter((path) => !components.has(path)),
      'composant qui monte le sélecteur de langue sans être mesuré : ' +
        "l'ajouter à e2e/support/language-selector-locations.ts",
    ).toEqual([])

    expect(
      [...mounts].sort(),
      "emplacement du sélecteur de langue absent de la table des mesures (ou l'inverse) : " +
        'mettre à jour e2e/support/language-selector-locations.ts',
    ).toEqual(LOCATIONS.map(({ component, mountedBy }) => `${component} dans ${mountedBy}`).sort())
  })
})
