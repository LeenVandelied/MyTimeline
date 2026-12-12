import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * #742 — GARDE-FOU SOURCE : le coin langue et thème n'a qu'un point de définition.
 *
 * Il lit du TEXTE SOURCE et vise une liste fermée de formes : le conteneur
 * `absolute top-4 right-4` écrit en ligne, et l'usage du bloc partagé
 * `<AuthCornerControls`. Il ne mesure aucun rendu (cf.
 * `e2e/sprint-96-auth-banner-overlap.spec.ts`).
 */

const PAGES = ['login', 'register', 'forgot-password', 'reset-password'] as const

function source(page: string): string {
  return readFileSync(join(process.cwd(), 'app', '[locale]', page, 'page.tsx'), 'utf8')
}

describe('coin langue et thème des pages d’authentification', () => {
  it("aucune des quatre pages n'écrit elle-même le conteneur du coin", () => {
    for (const page of PAGES) {
      const src = source(page)
      expect(src, `${page} recopie le conteneur du coin`).not.toMatch(
        /className="[^"]*\babsolute\b[^"]*\btop-4\b[^"]*\bright-4\b/,
      )
      expect(src, `${page} n'affiche pas le bloc partagé`).toContain('<AuthCornerControls')
    }
  })
})
