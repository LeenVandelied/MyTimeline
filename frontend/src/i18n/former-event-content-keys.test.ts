// @vitest-environment node
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * #667 — Six phrases semblaient ne servir qu'à l'ancien composant EventContent.tsx.
 * Quatre sont encore lues (EventEditForm, TimelineEditHost) et doivent rester,
 * deux n'existent plus et ne doivent pas revenir.
 */

const LOCALES_ROOT = join(process.cwd(), 'public', 'locales')
const LOCALES = ['fr', 'en', 'de', 'es'] as const

const STILL_READ_KEYS = [
  'products.details.color',
  'common.buttons.save',
  'common.loading.saving',
  'products.edit.title',
] as const

const REMOVED_KEYS = ['products.details.end', 'products.details.colors'] as const

/** Valeur de `namespace.a.b` (namespace = nom du fichier de langue), undefined si absente. */
function valueOf(locale: string, key: string): unknown {
  const [namespace, ...path] = key.split('.')
  const messages = JSON.parse(readFileSync(join(LOCALES_ROOT, locale, `${namespace}.json`), 'utf8'))
  return path.reduce<unknown>(
    (node, part) =>
      node !== null && typeof node === 'object'
        ? (node as Record<string, unknown>)[part]
        : undefined,
    messages,
  )
}

describe('former EventContent translation keys', () => {
  it('keeps the four still-read keys in fr, en, de and es', () => {
    for (const locale of LOCALES) {
      for (const key of STILL_READ_KEYS) {
        const value = valueOf(locale, key)
        expect(typeof value, `${locale}: clé absente ou non textuelle ${key}`).toBe('string')
        expect((value as string).trim(), `${locale}: clé vide ${key}`).not.toBe('')
      }
    }
  })

  it('does not ship the two keys that no screen reads anymore', () => {
    for (const locale of LOCALES) {
      for (const key of REMOVED_KEYS) {
        expect(valueOf(locale, key), `${locale}: clé retirée revenue ${key}`).toBeUndefined()
      }
    }
  })
})
