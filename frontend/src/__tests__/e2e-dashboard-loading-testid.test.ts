// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * #823 — la page du tableau de bord n'a plus d'écran de chargement propre
 * (`dashboard-loading`) : le shell garde la session. Les scénarios qui attendaient sa
 * disparition ne vérifiaient plus rien. Ils attendent l'indicateur de `loading.tsx` réellement
 * affiché à leur taille d'écran. Garde statique, lit les sources sans les exécuter.
 *
 * Partie 1 : aucun fichier de `e2e/` ne cible le testid exact `dashboard-loading`.
 * Partie 2 : l'attente de fin de chargement (toHaveCount(0), toBeHidden, waitFor hidden ou
 * detached) vise un indicateur visible à chaque taille d'écran déclarée par le fichier.
 */
const frontendRoot = resolve(__dirname, '..', '..')
const e2eRoot = resolve(frontendRoot, 'e2e')

// Seuils de `lib/breakpoints.ts` : md = 768 px, paysage du tableau de bord = paysage et
// hauteur <= 500 px (`DASHBOARD_LANDSCAPE_QUERY`).
const MD_PX = 768
const LANDSCAPE_MAX_HEIGHT_PX = 500

// Indicateurs de `loading.tsx` visibles par mise en page. En bureau, la mise en page porte
// le squelette (`dashboard-loading-skeleton`) : les deux sont visibles. En portrait et en
// paysage, le squelette est dans la mise en page bureau masquée.
const VISIBLE_BY_LAYOUT = {
  desktop: ['dashboard-loading-layout', 'dashboard-loading-skeleton'],
  portrait: ['dashboard-loading-portrait'],
  landscape: ['dashboard-loading-landscape'],
} as const

// Scénarios qui assertent le squelette lui-même (sa structure), pas la fin du chargement
// d'un autre scénario : leur taille d'écran n'a pas à correspondre à l'indicateur attendu.
const SKELETON_OWN_SPECS = new Set([
  'e2e/dashboard-loading-skeleton.spec.ts',
  'e2e/sprint-106-product-detail.spec.ts',
])

const REMOVED_TESTID = /['"`]dashboard-loading['"`]/
const LOADING_TESTID = /^dashboard-loading(-[a-z-]+)?$/

// Formes d'attente de disparition, après `getByTestId('x')`.
const GONE = String.raw`(?:toHaveCount\(\s*0|toBeHidden|not\s*\.\s*toBeVisible|not\s*\.\s*toBeAttached|toBeDetached)`
const DIRECT_WAIT = new RegExp(
  String.raw`getByTestId\(\s*['"\`]([\w-]+)['"\`]\s*\)\s*\)\s*\.\s*${GONE}` +
    String.raw`|getByTestId\(\s*['"\`]([\w-]+)['"\`]\s*\)\s*\.\s*waitFor\(\s*\{[^}]*state:\s*['"\`](?:hidden|detached)['"\`]`,
  'g',
)
// Attente indirecte : `getByTestId(screen.loading)` alimenté par la propriété `loading:`.
const TABLE_WAIT = new RegExp(
  String.raw`getByTestId\(\s*\w+\.loading\s*\)\s*\)\s*\.\s*${GONE}`,
)
const TABLE_ENTRY = /\bloading\s*:\s*(\{[^}]*\}|\[[^\]]*\]|[^,\n]+)/g
const VIEWPORT_PAIR = /width:\s*(\d+)\s*,\s*height:\s*(\d+)/g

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

function layoutAt(width: number, height: number): keyof typeof VISIBLE_BY_LAYOUT {
  if (width > height && height <= LANDSCAPE_MAX_HEIGHT_PX) return 'landscape'
  return width < MD_PX ? 'portrait' : 'desktop'
}

/** Testids `dashboard-loading*` dont le fichier attend la disparition. */
function waitedLoadingTestIds(code: string): Set<string> {
  const ids = new Set<string>()
  for (const m of code.matchAll(DIRECT_WAIT)) {
    const id = m[1] ?? m[2]
    if (LOADING_TESTID.test(id)) ids.add(id)
  }
  if (TABLE_WAIT.test(code)) {
    for (const entry of code.matchAll(TABLE_ENTRY)) {
      for (const lit of entry[1].matchAll(/['"`]([\w-]+)['"`]/g)) {
        if (LOADING_TESTID.test(lit[1])) ids.add(lit[1])
      }
    }
  }
  return ids
}

const sources = e2eFiles(e2eRoot).map((full) => {
  const file = relative(frontendRoot, full).split('\\').join('/')
  return { file, code: stripComments(readFileSync(full, 'utf8')) }
})

describe('#823 — scénarios du tableau de bord et indicateur de chargement', () => {
  it('noE2eSpecWaitsForRemovedDashboardLoadingTestId', () => {
    // Partie 1 : tous les fichiers de e2e/, pas de liste fermée.
    expect(sources.length, 'aucun fichier e2e balayé').toBeGreaterThan(0)
    for (const { file, code } of sources) {
      expect(code, `${file} cible l'ancien indicateur dashboard-loading`).not.toMatch(
        REMOVED_TESTID,
      )
    }

    // Partie 2 : l'attente vise l'indicateur affiché à la taille d'écran du scénario.
    const waiting = sources.filter(
      ({ file, code }) => !SKELETON_OWN_SPECS.has(file) && waitedLoadingTestIds(code).size > 0,
    )
    expect(waiting.length, 'aucun scénario n’attend le chargement du tableau de bord').toBeGreaterThan(
      0,
    )
    for (const { file, code } of waiting) {
      const waited = waitedLoadingTestIds(code)
      const layouts = new Set(
        [...code.matchAll(VIEWPORT_PAIR)].map((m) => layoutAt(Number(m[1]), Number(m[2]))),
      )
      expect(layouts.size, `${file} ne déclare aucune taille d'écran`).toBeGreaterThan(0)

      for (const layout of layouts) {
        const visible: readonly string[] = VISIBLE_BY_LAYOUT[layout]
        expect(
          [...waited].some((id) => visible.includes(id)),
          `${file} : à la taille ${layout}, l'attente vise [${[...waited].join(', ')}] ` +
            `alors que l'indicateur affiché est [${visible.join(' ou ')}]`,
        ).toBe(true)
      }
      for (const id of waited) {
        const shown = [...layouts].some((layout) =>
          (VISIBLE_BY_LAYOUT[layout] as readonly string[]).includes(id),
        )
        expect(
          shown,
          `${file} : l'attente vise ${id}, jamais affiché aux tailles [${[...layouts].join(', ')}]`,
        ).toBe(true)
      }
    }
  })
})
