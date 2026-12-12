import { describe, expect, it } from 'vitest'
import fr from '../../../public/locales/fr/common.json'
import en from '../../../public/locales/en/common.json'
import es from '../../../public/locales/es/common.json'
import de from '../../../public/locales/de/common.json'

/**
 * #859 — chaque langue a un message « n'existe plus » par objet du dialogue de suppression.
 * Les clés sont choisies à la volée (`t(`${variant}.notFound`)`) : seul ce test les contrôle.
 */
const LOCALES = { fr, en, es, de } as const
const VARIANTS = ['event', 'product', 'category'] as const

function notFoundOf(messages: (typeof LOCALES)[keyof typeof LOCALES], variant: string): unknown {
  const dialog = messages.deleteDialog as unknown as Record<string, Record<string, unknown>>
  return dialog[variant]?.notFound
}

describe('DeleteConfirmDialog — messages « n’existe plus » (#859)', () => {
  it('hasDistinctNotFoundWordingPerVariantInEveryLocale', () => {
    for (const [locale, messages] of Object.entries(LOCALES)) {
      const texts = VARIANTS.map((variant) => notFoundOf(messages, variant))
      for (const [index, text] of texts.entries()) {
        expect(typeof text, `${locale}.${VARIANTS[index]}.notFound`).toBe('string')
        expect((text as string).trim(), `${locale}.${VARIANTS[index]}.notFound`).not.toBe('')
      }
      expect(new Set(texts).size, `${locale} : les trois textes doivent différer`).toBe(
        VARIANTS.length,
      )
    }
  })
})
