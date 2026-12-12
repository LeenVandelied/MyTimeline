import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * #759 — Les tiroirs Produit, Catégorie et la fenêtre de confirmation de suppression ne se
 * ferment PAS par glissement vers le bas (aucun geste tactile, `vaul` absent, Radix Dialog
 * n'implémente pas le swipe-to-dismiss). Seuls Échap et le toucher sur le fond ferment.
 *
 * Aucune bibliothèque de geste dans le dépôt : on relit le texte source. Les commentaires sont
 * regroupés en blocs (une affirmation peut courir sur plusieurs lignes, ou finir une ligne de
 * code), puis chaque phrase qui parle de glissement ne doit pas affirmer qu'il ferme.
 */
const components = resolve(__dirname, '..')

const SWIPE = /swipe|gliss/i
// Le glissement est suivi, dans la même phrase, d'un terme de fermeture.
const CLOSES = /(swipe|gliss\w*)[^.;]*?(ferm|escape|échap|overlay|close|dismiss)/i
// Négation qui porte sur le glissement (avant lui) ou sur la fermeture (« ne ferme pas »).
const NEGATED_BEFORE_SWIPE = /(\bpas\b|\bsans\b|\baucun\w*\b|\bn'\w+ pas\b|\bne \w+ pas\b)[^.;]*?(swipe|gliss)/i
const NEGATED_CLOSE = /\bne\s+ferm\w*\s+pas\b|\bn'implémente\s+pas\b|\bpas\s+(de\s+)?fermeture\b/i

/** Blocs de commentaires du fichier : lignes de commentaire contiguës fusionnées, commentaires de fin de ligne à part. */
function commentBlocks(relativePath: string): string[] {
  const source = readFileSync(resolve(components, relativePath), 'utf8')
  const blocks: string[] = []
  let current: string[] = []
  let inBlock = false
  const flush = () => {
    if (current.length > 0) blocks.push(current.join(' '))
    current = []
  }
  for (const raw of source.split('\n')) {
    const line = raw.trim()
    let own: string | null = null
    if (inBlock) {
      own = line
      if (line.includes('*/')) inBlock = false
    } else if (line.startsWith('/*')) {
      own = line
      if (!line.includes('*/')) inBlock = true
    } else if (line.startsWith('//')) {
      own = line
    }
    if (own !== null) {
      current.push(own.replace(/^\/\*+|\*+\/$|^\/\/+|^\*+/g, '').trim())
      continue
    }
    flush()
    const trailing = /(?<![:'"`\w])\/\/\s?(.*)$/.exec(line)
    if (trailing) blocks.push(trailing[1])
  }
  flush()
  return blocks
}

/** Phrases (de tous les blocs) qui parlent de glissement. */
function swipeSentences(relativePath: string): string[] {
  return commentBlocks(relativePath)
    .flatMap((block) => block.split(/(?<=[.;])\s+/))
    .filter((sentence) => SWIPE.test(sentence))
}

const isNegated = (sentence: string) => NEGATED_BEFORE_SWIPE.test(sentence) || NEGATED_CLOSE.test(sentence)
const claimsClosing = (sentence: string) => CLOSES.test(sentence) && !isNegated(sentence)

describe('#759 — commentaires de glissement vers le bas', () => {
  it('les commentaires du tiroir Produit ne prétendent plus que le glissement vers le bas ferme le tiroir', () => {
    const sentences = swipeSentences('products/ProductDrawer.tsx')
    expect(sentences.length).toBeGreaterThan(0)
    for (const sentence of sentences) {
      expect(claimsClosing(sentence), sentence).toBe(false)
      expect(isNegated(sentence), sentence).toBe(true)
    }
  })

  it('le commentaire du tiroir Catégorie ne prétend plus que le glissement vers le bas ferme le tiroir', () => {
    for (const sentence of swipeSentences('categories/CategoryDrawer.tsx')) {
      expect(claimsClosing(sentence), sentence).toBe(false)
    }
  })

  it('les commentaires de la fenêtre de confirmation de suppression ne prétendent plus que le glissement vers le bas la ferme', () => {
    const sentences = swipeSentences('shared/DeleteConfirmDialog.tsx')
    expect(sentences.length).toBeGreaterThan(0)
    for (const sentence of sentences) expect(claimsClosing(sentence), sentence).toBe(false)
  })
})
