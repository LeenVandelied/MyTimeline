// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/**
 * #809 — L'alias `--spacing-lane-header` (utilitaire `w-lane-header`) reste branché sur
 * la largeur de gouttière de la frise, `--lane-header-w`. Lecture du vrai `globals.css`.
 */

const GLOBALS = fileURLToPath(new URL('../globals.css', import.meta.url))

describe('alias de largeur d’en-tête de ligne', () => {
  it('laneHeaderSpacingAliasPointsToLaneHeaderToken : --spacing-lane-header pointe vers --lane-header-w', () => {
    const css = readFileSync(GLOBALS, 'utf8')
    const m = /--spacing-lane-header\s*:\s*([^;]+);/.exec(css)
    expect(m, 'alias --spacing-lane-header absent de globals.css').not.toBeNull()
    expect(m![1].trim()).toBe('var(--lane-header-w)')
  })
})
