import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * #759 — Les tiroirs Produit, Catégorie et la fenêtre de confirmation de suppression ne se
 * ferment PAS par glissement vers le bas (aucun geste tactile, `vaul` absent, Radix Dialog
 * n'implémente pas le swipe-to-dismiss). Seuls Échap et le toucher sur le fond ferment.
 *
 * Aucune bibliothèque de geste dans le dépôt : on relit le texte source et on vérifie
 * qu'aucune formulation fausse connue (liste fermée par composant) n'y figure. Le test ne juge
 * pas le sens des autres commentaires.
 */
const components = resolve(__dirname, '..')

const PRODUCT_DRAWER_FORBIDDEN = ['swipe-down = Escape/overlay natif Radix']

const CATEGORY_DRAWER_FORBIDDEN = ['swipe-down = fermeture native']

const DELETE_CONFIRM_DIALOG_FORBIDDEN = [
  'swipe-down = Escape/close natif Radix',
  'Swipe-down → Radix ferme via Escape/overlay/close (a11y)',
]

/** Texte source sans marqueurs de commentaire en début de ligne, espaces normalisés. */
function normalizedSource(relativePath: string): string {
  return readFileSync(resolve(components, relativePath), 'utf8')
    .split('\n')
    .map((line) => line.trim().replace(/^(\/\*+|\/\/+|\*+\/?)\s*/, ''))
    .join(' ')
    .replace(/\s+/g, ' ')
}

function forbiddenFound(relativePath: string, forbidden: string[]): string[] {
  const source = normalizedSource(relativePath)
  return forbidden.filter((phrase) => source.includes(phrase.replace(/\s+/g, ' ')))
}

describe('#759 — commentaires de glissement vers le bas', () => {
  it('les commentaires du tiroir Produit ne prétendent plus que le glissement vers le bas ferme le tiroir', () => {
    const found = forbiddenFound('products/ProductDrawer.tsx', PRODUCT_DRAWER_FORBIDDEN)
    expect(found, `phrase interdite trouvée : « ${found.join(' » | « ')} »`).toEqual([])
  })

  it('le commentaire du tiroir Catégorie ne prétend plus que le glissement vers le bas ferme le tiroir', () => {
    const found = forbiddenFound('categories/CategoryDrawer.tsx', CATEGORY_DRAWER_FORBIDDEN)
    expect(found, `phrase interdite trouvée : « ${found.join(' » | « ')} »`).toEqual([])
  })

  it('les commentaires de la fenêtre de confirmation de suppression ne prétendent plus que le glissement vers le bas la ferme', () => {
    const found = forbiddenFound('shared/DeleteConfirmDialog.tsx', DELETE_CONFIRM_DIALOG_FORBIDDEN)
    expect(found, `phrase interdite trouvée : « ${found.join(' » | « ')} »`).toEqual([])
  })
})
