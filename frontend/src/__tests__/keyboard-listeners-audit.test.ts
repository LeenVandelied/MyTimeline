import { describe, expect, it } from 'vitest'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

/**
 * #729 — INVENTAIRE AUDITÉ des écouteurs clavier GLOBAUX (posés sur la fenêtre ou le
 * document). Un écouteur global agit même quand une couche modale ou un menu est ouvert
 * au-dessus : chacun doit donc porter un verdict (concerné ou non, et pourquoi).
 *
 * Le test parcourt le code source et rougit dès qu'un écouteur global apparaît sans
 * entrée ici, ou qu'une entrée ne correspond plus au code (déplacée, supprimée). Il
 * lit du TEXTE : liste FERMÉE de formes (`addEventListener` de `keydown`, `keyup` ou
 * `keypress` sur `window`, `document`, `document.body` ou `globalThis`). Il ne voit pas
 * un écouteur posé via une autre API ou une cible calculée, et les `onKeyDown` posés
 * sur un élément sont locaux, hors périmètre.
 */

type Verdict = 'concerned' | 'not-concerned'

interface Audit {
  /** Nombre d'écouteurs globaux dans le fichier. */
  count: number
  verdict: Verdict
  reason: string
}

/** Clé : chemin relatif à `frontend/`, séparateur `/`. */
const AUDIT: Record<string, Audit> = {
  'src/components/timeline/TimelineView.tsx': {
    count: 1,
    verdict: 'concerned',
    reason:
      'Raccourcis et Échap de la frise : suspendus sous un dialogue, un menu ou une liste ouverts hors de la frise (isOverlayLayerOpen).',
  },
  'src/components/timeline/useEventTooltip.ts': {
    count: 1,
    verdict: 'not-concerned',
    reason:
      'Note la dernière touche (navigation ou non) pour la bulle des événements : aucune action, rien à suspendre sous une couche ouverte.',
  },
  'src/components/timeline/TimelineBottomSheet.tsx': {
    count: 1,
    verdict: 'concerned',
    reason: 'Échap ferme la feuille : ignoré quand une couche superposée l’a déjà consommé.',
  },
  'src/components/timeline/TimelineActionSheet.tsx': {
    count: 1,
    verdict: 'concerned',
    reason: 'Échap ferme la feuille : ignoré quand une couche superposée l’a déjà consommé.',
  },
  'src/components/timeline/TimelineLandscapeDrawer.tsx': {
    count: 1,
    verdict: 'concerned',
    reason: 'Échap ferme le tiroir : ignoré quand une couche superposée l’a déjà consommé.',
  },
  'src/components/timeline/useFocusTrap.ts': {
    count: 1,
    verdict: 'concerned',
    reason: 'Échap et Tab du piège de focus : Échap déjà consommé ignoré (#618).',
  },
}

const ROOT = process.cwd()
const SCAN_DIRS = [join(ROOT, 'src'), join(ROOT, 'app')]
const SKIP_DIRS = new Set(['node_modules', '.next', 'dist', 'coverage'])
const SOURCE = /\.(ts|tsx)$/
const NOT_SOURCE = /\.(test|stories)\.(ts|tsx)$/

const GLOBAL_KEY_LISTENER =
  /\b(?:window|document(?:\.body)?|globalThis)\.addEventListener\(\s*['"`](?:keydown|keyup|keypress)['"`]/g

function walk(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue
    const full = join(dir, name)
    if (statSync(full).isDirectory()) walk(full, out)
    else if (SOURCE.test(name) && !NOT_SOURCE.test(name)) out.push(full)
  }
  return out
}

/** Nombre d'écouteurs globaux par fichier, commentaires de ligne exclus. */
function scan(): Record<string, number> {
  const found: Record<string, number> = {}
  for (const dir of SCAN_DIRS) {
    for (const file of walk(dir)) {
      const code = readFileSync(file, 'utf8')
        .split(/\r?\n/)
        .filter((line) => !/^\s*(\/\/|\/?\*)/.test(line))
        .join('\n')
      const count = (code.match(GLOBAL_KEY_LISTENER) ?? []).length
      if (count > 0) found[relative(ROOT, file).split('\\').join('/')] = count
    }
  }
  return found
}

describe('#729 inventaire des écouteurs clavier globaux', () => {
  it("tout écouteur clavier global du code a un verdict d'audit", () => {
    const found = scan()
    const unaudited = Object.keys(found).filter((file) => !(file in AUDIT))
    expect(unaudited, 'écouteur clavier global sans verdict dans AUDIT').toEqual([])

    const stale = Object.keys(AUDIT).filter((file) => !(file in found))
    expect(stale, 'entrée AUDIT sans écouteur correspondant dans le code').toEqual([])

    for (const [file, audit] of Object.entries(AUDIT)) {
      expect(found[file], `nombre d'écouteurs de ${file}`).toBe(audit.count)
      expect(['concerned', 'not-concerned']).toContain(audit.verdict)
      expect(audit.reason.trim().length, `raison de ${file}`).toBeGreaterThan(0)
    }
  })
})
