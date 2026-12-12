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
const SCANNED_EXT = /\.(?:tsx?|jsx?|mjs|cjs|mdx)$/

// Liste fermée des formes d'usage en classe : un attribut `className=` ou `class=` (chaîne ou
// expression entre accolades) et tout appel à un assembleur de classes. Seules les chaînes
// littérales de ces formes comptent : commentaires, constantes isolées et sélecteurs E2E non.
const CLASS_ATTRIBUTE = /\b(?:className|class)\s*=\s*/g
const CLASS_CALL = /\b(?:cn|clsx|classNames|twMerge|cva)\s*\(/g

const CLOSERS: Record<string, string> = { '{': '}', '(': ')' }

/** Parcourt une expression jusqu'à son délimiteur fermant et rend ses chaînes littérales. */
function literalsFrom(
  src: string,
  start: number,
  closer: string,
): { literals: string[]; end: number } {
  const literals: string[] = []
  let depth = 1
  let i = start
  while (i < src.length) {
    const c = src[i]
    if (src.startsWith('//', i)) {
      i = src.indexOf('\n', i)
      if (i < 0) break
    } else if (src.startsWith('/*', i)) {
      const end = src.indexOf('*/', i + 2)
      i = end < 0 ? src.length : end + 2
    } else if (c === '"' || c === "'" || c === '`') {
      let j = i + 1
      let text = ''
      while (j < src.length && src[j] !== c) {
        if (src[j] === '\\') j++
        else if (c === '`' && src.startsWith('${', j)) {
          const inner = literalsFrom(src, j + 2, '}')
          literals.push(...inner.literals)
          j = inner.end
          continue
        } else text += src[j]
        j++
      }
      literals.push(text)
      i = j + 1
    } else {
      if (c === '{' || c === '(' || c === '[') depth++
      else if (c === '}' || c === ')' || c === ']') depth--
      if (depth === 0 && c === closer) return { literals, end: i + 1 }
      i++
    }
  }
  return { literals, end: src.length }
}

/** Les chaînes littérales posées dans un attribut de classe ou un assembleur de classes. */
function classUsageLiterals(src: string): string[] {
  const literals: string[] = []
  for (const m of src.matchAll(CLASS_ATTRIBUTE)) {
    const at = m.index + m[0].length
    const c = src[at]
    if (c === '"' || c === "'") {
      const end = src.indexOf(c, at + 1)
      literals.push(src.slice(at + 1, end < 0 ? src.length : end))
    } else if (c === '{') literals.push(...literalsFrom(src, at + 1, CLOSERS[c]).literals)
  }
  for (const m of src.matchAll(CLASS_CALL)) {
    literals.push(...literalsFrom(src, m.index + m[0].length, ')').literals)
  }
  return literals
}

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
        for (const literal of classUsageLiterals(readFileSync(file, 'utf8'))) {
          const match = literal.match(FAMILY_TOKEN)
          if (match) offenders.push(`${relative(FRONTEND, file)} : ${match[0]}`)
        }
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
