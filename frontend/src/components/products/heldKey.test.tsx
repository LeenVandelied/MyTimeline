import { createEvent, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CategoriesView } from './CategoriesView'
import { ProductsListView } from './ProductsListView'

/**
 * #857 — Après une confirmation au clavier, le focus arrive sur la ligne voisine alors que la
 * touche peut être encore enfoncée : sa répétition ne doit ni ouvrir la fiche, ni défiler.
 */

const pushMock = vi.hoisted(() => vi.fn())
const category = { id: 'c-1', name: 'Travail', color: null, system: false }

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, prefetch: vi.fn() }),
}))
vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => 'fr',
}))
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 'user-1' } }) }))
vi.mock('@/hooks/useProductsWithEvents', () => ({
  useProductsWithEvents: () => ({ data: [{ id: 'p-1', name: 'Alpha', category, events: [] }] }),
}))
vi.mock('@/hooks/useCategories', () => ({ useCategories: () => ({ data: [category] }) }))
vi.mock('@/hooks/useArchiveProduct', () => ({ useArchiveProduct: () => ({}) }))
vi.mock('@/hooks/useDeleteCategory', () => ({ useDeleteCategory: () => ({}) }))
vi.mock('@/hooks/useAssignProductCategory', () => ({ useAssignProductCategory: () => ({}) }))
vi.mock('./ProductDrawer', () => ({ ProductDrawer: () => null }))
vi.mock('@/components/categories/CategoryDrawer', () => ({
  CategoryDrawer: ({ mode }: { mode: string }) => <div data-testid={`drawer-${mode}`} />,
}))

/** Envoie la touche ; renvoie vrai si l'effet par défaut (défilement) est annulé. */
function keyDown(target: HTMLElement, key: string, repeat: boolean): boolean {
  const event = createEvent.keyDown(target, { key, repeat })
  fireEvent(target, event)
  return event.defaultPrevented
}

describe.each([
  { name: 'Entrée', key: 'Enter' },
  { name: 'Espace', key: ' ' },
])('#857 — $name maintenue', ({ key }) => {
  beforeEach(() => pushMock.mockClear())

  it('ligne produit : la répétition est ignorée, un nouvel appui ouvre la fiche', () => {
    render(<ProductsListView />)
    const row = screen.getByTestId('products-row-p-1')

    expect(keyDown(row, key, true)).toBe(true)
    expect(pushMock).not.toHaveBeenCalled()

    expect(keyDown(row, key, false)).toBe(true)
    expect(pushMock).toHaveBeenCalledWith('/fr/products/p-1')
  })

  it('carte catégorie : la répétition est ignorée, un nouvel appui ouvre l’édition', () => {
    render(<CategoriesView />)
    const card = screen.getByTestId('categories-card-c-1')

    expect(keyDown(card, key, true)).toBe(true)
    expect(screen.queryByTestId('drawer-edit')).not.toBeInTheDocument()

    expect(keyDown(card, key, false)).toBe(true)
    expect(screen.getByTestId('drawer-edit')).toBeInTheDocument()
  })
})
