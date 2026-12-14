import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { MutationCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useArchiveProduct, useIsProductArchivedHere } from './useArchiveProduct'
import { useRestoreProduct } from './useRestoreProduct'

/**
 * #722 — Une restauration réussie n'efface que la trace d'un archivage TERMINÉ : un
 * archivage du même produit encore en cours reste signalé par `useIsProductArchivedHere`.
 */
const service = vi.hoisted(() => ({
  deleteProduct: (() => undefined) as (...args: unknown[]) => unknown,
  restoreProduct: (() => undefined) as (...args: unknown[]) => unknown,
}))

vi.mock('@/services/productService', () => ({
  deleteProduct: (...args: unknown[]) => service.deleteProduct(...args),
  restoreProduct: (...args: unknown[]) => service.restoreProduct(...args),
}))

function makeClient() {
  return new QueryClient({
    mutationCache: new MutationCache({ onError: () => {} }),
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } },
  })
}

function makeWrapper(client: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>
  }
}

describe('restauration pendant un archivage en cours', () => {
  beforeEach(() => {
    service.deleteProduct = vi.fn()
    service.restoreProduct = vi.fn()
  })

  it('garde la trace d’un archivage encore en cours du même produit', async () => {
    let finishArchive: () => void = () => {}
    service.deleteProduct = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finishArchive = resolve
        }),
    )
    service.restoreProduct = vi.fn().mockResolvedValue(undefined)
    const client = makeClient()
    const { result } = renderHook(
      () => ({
        archive: useArchiveProduct('user-1'),
        restore: useRestoreProduct('user-1'),
        archivedP1: useIsProductArchivedHere('p-1'),
      }),
      { wrapper: makeWrapper(client) },
    )

    act(() => {
      result.current.archive.mutate({ productId: 'p-1' })
    })
    await waitFor(() => expect(result.current.archivedP1).toBe(true))
    await act(async () => {
      await result.current.restore.mutateAsync({ productId: 'p-1' })
    })

    await waitFor(() => expect(result.current.restore.isSuccess).toBe(true))
    expect(result.current.archivedP1).toBe(true)
    await act(async () => {
      finishArchive()
    })
  })
})
