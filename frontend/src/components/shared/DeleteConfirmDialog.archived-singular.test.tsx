import { render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Category } from '@/types/category'
import { DeleteConfirmDialog } from './DeleteConfirmDialog'
import frMessages from '../../../public/locales/fr/common.json'
import enMessages from '../../../public/locales/en/common.json'
import deMessages from '../../../public/locales/de/common.json'
import esMessages from '../../../public/locales/es/common.json'

/**
 * #723 — singulier de `reassignExplanation.archivedOnly` (0 actif, 1 archivé) en intl réel,
 * dans les 4 langues. Complète `DeleteConfirmDialog.intl.test.tsx` (pluriel seul).
 */

const useCategoriesMock = vi.fn()

vi.mock('@/hooks/useCategories', () => ({
  useCategories: (...args: unknown[]) => useCategoriesMock(...args),
}))

const CATEGORIES: Category[] = [
  { id: 'cat-current', name: 'À supprimer', system: false },
  { id: 'cat-a', name: 'Cible A', system: false },
]

const noop = () => {}

describe.each([
  {
    locale: 'fr',
    messages: frMessages,
    text: 'Cette catégorie ne contient que 1 produit archivé. Il doit quand même être déplacé vers une autre catégorie avant la suppression.',
  },
  {
    locale: 'en',
    messages: enMessages,
    text: 'This category contains only 1 archived product. It still has to be moved to another category before deletion.',
  },
  {
    locale: 'de',
    messages: deMessages,
    text: 'Diese Kategorie enthält nur 1 archiviertes Produkt. Es muss trotzdem vor dem Löschen in eine andere Kategorie verschoben werden.',
  },
  {
    locale: 'es',
    messages: esMessages,
    text: 'Esta categoría contiene solo 1 producto archivado. Aun así, debe moverse a otra categoría antes de eliminarla.',
  },
])('explication archivés seuls, singulier ($locale)', ({ locale, messages, text }) => {
  beforeEach(() => {
    useCategoriesMock.mockReturnValue({
      data: CATEGORIES,
      isPending: false,
      isSuccess: true,
      isError: false,
    })
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('rend le texte exact au singulier, sans erreur de traduction', () => {
    const errors: string[] = []
    render(
      <NextIntlClientProvider
        locale={locale}
        timeZone="Europe/Paris"
        messages={{ common: messages }}
        onError={(error) => errors.push(error.message)}
      >
        <DeleteConfirmDialog
          open
          variant="category"
          onOpenChange={noop}
          onConfirm={noop}
          linkedProductsCount={1}
          activeProductsCount={0}
          archivedProductsCount={1}
          categoryId="cat-current"
        />
      </NextIntlClientProvider>,
    )
    expect(screen.getByTestId('delete-reassign-explanation').textContent).toBe(text)
    expect(screen.getByTestId('delete-reassign-select')).toHaveAttribute(
      'aria-describedby',
      'reassign-explanation',
    )
    expect(errors).toEqual([])
  })
})
