// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import postcss, { type Container, type Rule } from 'postcss'
import tailwind from '@tailwindcss/postcss'

/**
 * #822 — En allemand, les libellés mono capitales se détendent à `.02em` (motif de
 * `.mt-eyebrow` et `.mt-nav-label`, `ds/components/i18n.css`). Ce test couvre les clés du
 * tiroir de détail (`.mt-drawer__k`) et les badges (`.mt-badge`), plus la documentation
 * du code RTL sans consommateur. Les en-têtes de la liste de produits sont couverts par
 * `ProductsListView.test.tsx`.
 *
 * CE QUE CE TEST NE PROUVE PAS. Aucun rendu : il compile la vraie chaîne CSS et lit
 * l'AST. La lisibilité en allemand est une vérification manuelle (T5).
 */

const GLOBALS = fileURLToPath(new URL('../globals.css', import.meta.url))
const I18N_CSS = fileURLToPath(new URL('../ds/components/i18n.css', import.meta.url))

async function compile(): Promise<Container> {
  const result = await postcss([tailwind()]).process(readFileSync(GLOBALS, 'utf8'), {
    from: GLOBALS,
  })
  return result.root as unknown as Container
}

/** Règles dont un des sélecteurs mentionne EXACTEMENT la classe (pas ses modificateurs). */
function rulesFor(root: Container, className: string): Rule[] {
  const exact = new RegExp(`\\.${className}(?![\\w-])`)
  const hits: Rule[] = []
  root.walkRules((rule) => {
    if (exact.test(rule.selector)) hits.push(rule)
  })
  return hits
}

function letterSpacing(rule: Rule): string | undefined {
  let value: string | undefined
  rule.walkDecls('letter-spacing', (d) => {
    value = d.value.trim()
  })
  return value
}

/** Règle de base (sélecteur nu) et règle allemande (`[lang="de"]` / `:lang(de)`). */
function baseAndGerman(root: Container, className: string) {
  const rules = rulesFor(root, className)
  // `.mt-drawer__k` a une seconde règle de base (flex-shrink) sans interlettrage.
  // #813 groupe `.mt-drawer__k` avec l'alias `.mt-kv__k` : sélecteur groupé admis (décision de la personne, fusion du sprint 2).
  const base = rules.filter(
    (r) =>
      r.selectors.some((part) => part.trim() === `.${className}`) && letterSpacing(r) !== undefined,
  )
  const german = rules.filter(
    (r) => r.selector.includes('[lang="de"]') || r.selector.includes(':lang(de)'),
  )
  return { base, german }
}

describe('#822 — espacement des lettres détendu en allemand', () => {
  it('les clés du tiroir de détail passent de .06em à .02em en allemand', async () => {
    const { base, german } = baseAndGerman(await compile(), 'mt-drawer__k')
    expect(base).toHaveLength(1)
    expect(letterSpacing(base[0])).toBe('.06em')
    expect(german, 'aucune règle allemande pour `.mt-drawer__k`').toHaveLength(1)
    expect(letterSpacing(german[0])).toBe('.02em')
    // Alias neutre de la fiche produit (#813) : même interlettrage détendu.
    const kv = baseAndGerman(await compile(), 'mt-kv__k')
    expect(kv.german, 'aucune règle allemande pour `.mt-kv__k`').toHaveLength(1)
    expect(letterSpacing(kv.german[0])).toBe('.02em')
  })

  it('les badges passent de .06em à .02em en allemand, défaut inchangé', async () => {
    const { base, german } = baseAndGerman(await compile(), 'mt-badge')
    expect(base).toHaveLength(1)
    expect(letterSpacing(base[0])).toBe('.06em')
    expect(german, 'aucune règle allemande pour `.mt-badge`').toHaveLength(1)
    expect(letterSpacing(german[0])).toBe('.02em')
  })

  it('les trois classes RTL sans consommateur sont listées comme volontairement en attente, avec leur raison', () => {
    const header = readFileSync(I18N_CSS, 'utf8').split('*/')[0]
    const marker = header.indexOf('VOLONTAIREMENT DORMANTES')
    expect(marker, 'liste des styles volontairement en attente introuvable').toBeGreaterThan(-1)
    const dormant = header.slice(marker)
    for (const cls of ['.mt-timeline-ltr', '.mt-dir-icon', '.mt-sheet-accent']) {
      const at = dormant.indexOf(`\`${cls}\``)
      expect(at, `${cls} absent de la liste des styles volontairement en attente`).toBeGreaterThan(
        -1,
      )
    }
    // Une entrée de la liste (puce) nomme les trois classes et donne la raison (RTL).
    const bullets = dormant.split('•').slice(1)
    const entry = bullets.find((b) => b.includes('`.mt-timeline-ltr`'))
    expect(entry).toBeDefined()
    for (const cls of ['.mt-dir-icon', '.mt-sheet-accent']) {
      expect(entry, `${cls} doit figurer dans la même entrée`).toContain(`\`${cls}\``)
    }
    expect(entry).toMatch(/RTL/)
  })
})
