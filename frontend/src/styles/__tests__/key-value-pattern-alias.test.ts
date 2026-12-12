// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import postcss, { type Rule } from 'postcss'

/**
 * #813 — le motif ligne, clé et valeur du tiroir (`.mt-drawer__row/__k/__v`) porte aussi
 * la fiche d'inventaire du détail produit. Il a un alias de nom neutre (`.mt-kv__*`),
 * déclaré dans les MÊMES règles (sélecteurs groupés), sans recopie.
 *
 * CE QUE CE FICHIER PROUVE : la structure des règles de `timeline.css` (AST PostCSS).
 * CE QU'IL NE PROUVE PAS : le rendu, mesuré par `e2e/sprint-106-product-detail.spec.ts`.
 */

const TIMELINE_CSS = fileURLToPath(new URL('../ds/components/timeline.css', import.meta.url))

const PAIRS = [
  { legacy: '.mt-drawer__row', alias: '.mt-kv__row' },
  { legacy: '.mt-drawer__k', alias: '.mt-kv__k' },
  { legacy: '.mt-drawer__v', alias: '.mt-kv__v' },
] as const

// Liste fermée des déclarations que l'ancien nom doit porter (bloc d'origine + bloc #606).
const LEGACY_DECLARATIONS: Record<string, Record<string, string>> = {
  '.mt-drawer__row': {
    display: 'flex',
    'justify-content': 'space-between',
    gap: '12px',
    padding: '8px 0',
    'border-bottom': '1px solid var(--color-rule)',
    'font-size': '13px',
  },
  '.mt-drawer__k': {
    'font-family': 'var(--font-mono)',
    'font-size': '10px',
    'letter-spacing': '.06em',
    'text-transform': 'uppercase',
    color: 'var(--color-ink-muted)',
    'flex-shrink': '0',
  },
  '.mt-drawer__v': {
    color: 'var(--color-ink)',
    'text-align': 'right',
    'min-width': '0',
    'overflow-wrap': 'anywhere',
  },
}

function rulesFor(selector: string): Rule[] {
  const root = postcss.parse(readFileSync(TIMELINE_CSS, 'utf8'))
  const found: Rule[] = []
  root.walkRules((rule) => {
    if (rule.selectors.includes(selector)) found.push(rule)
  })
  return found
}

function propsOf(rules: Rule[]): string[] {
  return rules.flatMap((rule) =>
    rule.nodes.filter((n) => n.type === 'decl').map((d) => (d as { prop: string }).prop),
  )
}

describe('#813 — alias neutre du motif ligne, clé et valeur', () => {
  it('#813 — l’alias neutre est déclaré dans les mêmes règles que l’ancien nom, sans propriété écrite deux fois', () => {
    for (const { legacy, alias } of PAIRS) {
      const aliasRules = rulesFor(alias)
      expect(aliasRules.length, `${alias} doit être déclaré`).toBeGreaterThan(0)
      // Groupé : chaque règle qui cite l'alias cite aussi l'ancien nom.
      for (const rule of aliasRules) {
        expect(rule.selectors, `${alias} doit partager sa règle avec ${legacy}`).toContain(legacy)
      }
      // Pas de recopie : l'alias retrouve exactement les règles de l'ancien nom, et
      // aucune propriété n'y est posée deux fois.
      expect(aliasRules.length).toBe(rulesFor(legacy).length)
      const props = propsOf(aliasRules)
      expect(new Set(props).size, `${alias} : propriété répétée parmi ${props.join(', ')}`).toBe(
        props.length,
      )
    }
  })

  it('#813 — l’ancien nom du tiroir et des feuilles de la frise porte toujours toutes ses règles', () => {
    for (const { legacy } of PAIRS) {
      const rules = rulesFor(legacy)
      const declared: Record<string, string> = {}
      for (const rule of rules) {
        rule.walkDecls((decl) => {
          declared[decl.prop] = decl.value.replace(/\s+/g, ' ').trim()
        })
      }
      expect(declared, `${legacy}`).toEqual(LEGACY_DECLARATIONS[legacy])
    }
  })
})
