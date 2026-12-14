import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Product } from '@/types/product'
import { LANE_TRACK_OFFSET_PX } from '@/components/timeline/TimelineView'
import { DAY_WIDTH_PX } from '@/components/timeline/zoom'
import { ProductDetailView } from './ProductDetailView'

/**
 * #806 — La marge élargie de la frise ordinateur ne concerne que la frise principale.
 * La sous-frise de la fiche produit garde 30 jours de part et d'autre des événements.
 * La vraie chaîne TimelineEditHost → TimelineResponsive → TimelineView est montée.
 */

vi.mock('@/hooks/useProductsWithEvents', () => ({
  useProductsWithEvents: () => ({ data: [PRODUCT], isLoading: false, isError: false }),
}))
vi.mock('@/hooks/useArchivedProductDetail', () => ({
  useArchivedProductDetail: () => ({ data: undefined, isLoading: false, isError: false }),
}))
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 'user-1' } }) }))
vi.mock('@/services/productService', () => ({ deleteProduct: vi.fn() }))
vi.mock('@/hooks/useArchiveProduct', () => ({
  useArchiveProduct: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useIsProductArchivedHere: () => false,
}))
vi.mock('@/hooks/useSetEventArchived', () => ({
  useSetEventArchived: () => ({ mutateAsync: vi.fn() }),
}))
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock('next-intl', () => ({
  useTranslations: (namespace: string) => (key: string) => `${namespace}.${key}`,
  useLocale: () => 'fr',
}))
vi.mock('react-hot-toast', () => ({
  default: { success: vi.fn(), error: vi.fn() },
  toast: { success: vi.fn(), error: vi.fn() },
}))
vi.mock('./ProductDrawer', () => ({ ProductDrawer: () => null }))
vi.mock('@/components/shared/DeleteConfirmDialog', () => ({ DeleteConfirmDialog: () => null }))

const PRODUCT: Product = {
  id: 'p-alpha',
  name: 'Alpha',
  color: '#112233',
  category: { id: 'c-1', name: 'Véhicules', color: '#445566' },
  events: [
    {
      id: 'e1',
      title: 'Vidange',
      type: 'single',
      startDate: '2026-06-01T10:00:00Z',
      endDate: '2026-06-01T10:00:00Z',
      productId: 'p-alpha',
      archived: false,
    },
  ],
}

describe('#806 ProductDetailView — marge de la sous-frise', () => {
  beforeEach(() => {
    // Aujourd'hui fait partie de l'étendue : on le fixe à 9 jours de l'événement.
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 5, 10, 12))
  })
  afterEach(() => vi.useRealTimers())

  it('keeps 30 days around the events on the product page timeline', () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <ProductDetailView productId="p-alpha" />
      </QueryClientProvider>,
    )
    const rail = screen.getByTestId('timeline-scroll').firstElementChild as HTMLElement
    const totalDays = (parseFloat(rail.style.width) - LANE_TRACK_OFFSET_PX) / DAY_WIDTH_PX.month
    // 1er au 10 juin (10 jours) + 30 jours de chaque côté.
    expect(totalDays).toBeCloseTo(70, 6)
  })
})
