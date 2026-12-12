import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * #759 — Les tiroirs Produit, Catégorie et la fenêtre de confirmation de suppression ne se
 * ferment PAS par glissement vers le bas (aucun geste tactile, `vaul` absent, Radix Dialog
 * n'implémente pas le swipe-to-dismiss). Seuls Échap et le toucher sur le fond ferment.
 *
 * Aucune bibliothèque de geste dans le dépôt : on relit le texte source et on vérifie que
 * chaque commentaire qui parle de glissement l'exprime sous forme négative.
 */
const components = resolve(__dirname, '..')

const SWIPE = /swipe|glissement/i
const NEGATION = /\bPAS\b|\bpas\b|\bne ferme(nt)? pas\b|\bn'implémente pas\b/i

/** Lignes de commentaire (`//`, ` * ` ou `/**`) du fichier qui évoquent le glissement. */
function swipeComments(relativePath: string): string[] {
  const source = readFileSync(resolve(components, relativePath), 'utf8')
  return source
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => /^(\/\/|\/\*|\*)/.test(line))
    .filter((line) => SWIPE.test(line))
}

describe('#759 — commentaires de glissement vers le bas', () => {
  it('les commentaires du tiroir Produit ne prétendent plus que le glissement vers le bas ferme le tiroir', () => {
    const comments = swipeComments('products/ProductDrawer.tsx')
    expect(comments.length).toBeGreaterThan(0)
    for (const line of comments) expect(line).toMatch(NEGATION)
  })

  it('le commentaire du tiroir Catégorie ne prétend plus que le glissement vers le bas ferme le tiroir', () => {
    for (const line of swipeComments('categories/CategoryDrawer.tsx')) expect(line).toMatch(NEGATION)
  })

  it('les commentaires de la fenêtre de confirmation de suppression ne prétendent plus que le glissement vers le bas la ferme', () => {
    const comments = swipeComments('shared/DeleteConfirmDialog.tsx')
    expect(comments.length).toBeGreaterThan(0)
    for (const line of comments) expect(line).toMatch(NEGATION)
  })
})
