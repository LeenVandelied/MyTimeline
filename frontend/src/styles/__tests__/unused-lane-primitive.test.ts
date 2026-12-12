// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join, relative } from 'node:path'

/**
 * #808 — Famille de classes de ligne du design system (`.mt-lane`) sans consommateur.
 * Liste fermée des six classes : le bloc, ses trois éléments, la piste et la variante
 * alternée. Les classes propres à la frise (`mt-tlv__lane*`, `mt-tlm__lane*`) et la
 * variable `--mt-lane-extra` ne font pas partie de la famille.
 */

const FRONTEND = fileURLToPath(new URL('../../../', import.meta.url))
const STYLESHEET = fileURLToPath(new URL('../ds/components/timeline.css', import.meta.url))
const THIS_FILE = fileURLToPath(import.meta.url)

const FAMILY = ['', '__head', '__name', '__cat', '__track', '--alt'].map((s) => `mt-lane${s}`)
// Une classe entière : ni préfixée par `-` ou un mot, ni suivie d'un tiret ou d'un mot.
const FAMILY_TOKEN = new RegExp(`(?<![\\w-])(?:${FAMILY.join('|')})(?![\\w-])`)

const SCANNED_ROOTS = ['src', 'app', 'e2e', '.storybook']
const SKIPPED_DIRS = new Set(['node_modules', '.next', 'storybook-static'])
const SCANNED_EXT = /\.(?:tsx?|mdx?|jsx?|mjs|cjs)$/

function sourceFiles(dir: string): string[] {
  const files: string[] = []
  for (const name of readdirSync(dir)) {
    if (SKIPPED_DIRS.has(name)) continue
    const path = join(dir, name)
    if (statSync(path).isDirectory()) files.push(...sourceFiles(path))
    else if (SCANNED_EXT.test(name) && path !== THIS_FILE) files.push(path)
  }
  return files
}

describe('#808 — famille de classes de ligne du design system', () => {
  it('noSourceFileUsesTheUnusedLaneClassFamily', () => {
    const offenders: string[] = []
    for (const root of SCANNED_ROOTS) {
      let files: string[]
      try {
        files = sourceFiles(join(FRONTEND, root))
      } catch {
        continue
      }
      for (const file of files) {
        const match = readFileSync(file, 'utf8').match(FAMILY_TOKEN)
        if (match) offenders.push(`${relative(FRONTEND, file)} : ${match[0]}`)
      }
    }
    expect(offenders).toEqual([])
  })

  it('designSystemStylesheetNoLongerDefinesTheUnusedLaneClassFamily', () => {
    const css = readFileSync(STYLESHEET, 'utf8')
    // Un sélecteur est tout ce qui précède une accolade ouvrante, commentaires retirés.
    const selectors = css
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .split('{')
      .slice(0, -1)
      .map((chunk) => chunk.split('}').pop() ?? '')
    const defined = selectors.filter((selector) => FAMILY_TOKEN.test(selector))
    expect(defined).toEqual([])
  })
})
