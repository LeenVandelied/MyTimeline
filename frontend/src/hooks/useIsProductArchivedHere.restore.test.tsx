import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { MutationCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useArchiveProduct, useIsProductArchivedHere } from './useArchiveProduct'
import { useRestoreProduct } from './useRestoreProduct'

/**
 * #722 — La restauration d'un produit efface la trace d'archivage de la session : après une
 * restauration réussie, `useIsProductArchivedHere` ne le signale plus. Même piège outillage
 * que `useArchiveProduct.test.tsx` : un `vi.fn()` NEUF par test, les cas d'échec passent par
 * `mutate`.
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

describe('useIsProductArchivedHere après restauration', () => {
  let deleteProductMock = vi.fn()
  let restoreProductMock = vi.fn()
  beforeEach(() => {
    deleteProductMock = vi.fn()
    restoreProductMock = vi.fn()
    service.deleteProduct = deleteProductMock
    service.restoreProduct = restoreProductMock
  })

  function renderAll(client: QueryClient) {
    return renderHook(
      () => ({
        archive: useArchiveProduct('user-1'),
        restore: useRestoreProduct('user-1'),
        archivedP1: useIsProductArchivedHere('p-1'),
        archivedP2: useIsProductArchivedHere('p-2'),
      }),
      { wrapper: makeWrapper(client) },
    )
  }

  it("archiver puis restaurer dans la même session : le produit n'est plus archivé ici", async () => {
    deleteProductMock.mockResolvedValue(undefined)
    restoreProductMock.mockResolvedValue(undefined)
    const { result } = renderAll(makeClient())

    await act(async () => {
      await result.current.archive.mutateAsync({ productId: 'p-1' })
    })
    await waitFor(() => expect(result.current.archivedP1).toBe(true))
    await act(async () => {
      await result.current.restore.mutateAsync({ productId: 'p-1' })
    })

    await waitFor(() => expect(result.current.restore.isSuccess).toBe(true))
    expect(result.current.archivedP1).toBe(false)
  })

  it("restaurer un autre produit ne change pas l'état", async () => {
    deleteProductMock.mockResolvedValue(undefined)
    restoreProductMock.mockResolvedValue(undefined)
    const { result } = renderAll(makeClient())

    await act(async () => {
      await result.current.archive.mutateAsync({ productId: 'p-1' })
      await result.current.archive.mutateAsync({ productId: 'p-2' })
    })
    await waitFor(() => expect(result.current.archivedP2).toBe(true))
    await act(async () => {
      await result.current.restore.mutateAsync({ productId: 'p-1' })
    })

    await waitFor(() => expect(result.current.restore.isSuccess).toBe(true))
    expect(result.current.archivedP2).toBe(true)
  })

  it('restauration en cours : le produit reste archivé ici', async () => {
    deleteProductMock.mockResolvedValue(undefined)
    restoreProductMock.mockReturnValue(new Promise(() => {}))
    const { result } = renderAll(makeClient())

    await act(async () => {
      await result.current.archive.mutateAsync({ productId: 'p-1' })
    })
    await waitFor(() => expect(result.current.archivedP1).toBe(true))
    act(() => {
      result.current.restore.mutate({ productId: 'p-1' })
    })

    await waitFor(() => expect(result.current.restore.isPending).toBe(true))
    expect(result.current.archivedP1).toBe(true)
  })

  it('restauration en échec : le produit reste archivé ici', async () => {
    deleteProductMock.mockResolvedValue(undefined)
    restoreProductMock.mockRejectedValue({ response: { status: 409 } })
    const { result } = renderAll(makeClient())

    await act(async () => {
      await result.current.archive.mutateAsync({ productId: 'p-1' })
    })
    await waitFor(() => expect(result.current.archivedP1).toBe(true))
    act(() => {
      result.current.restore.mutate({ productId: 'p-1' })
    })

    await waitFor(() => expect(result.current.restore.isError).toBe(true))
    expect(result.current.archivedP1).toBe(true)
  })

  it('archiver, restaurer puis archiver de nouveau : le produit est archivé ici', async () => {
    deleteProductMock.mockResolvedValue(undefined)
    restoreProductMock.mockResolvedValue(undefined)
    const { result } = renderAll(makeClient())

    await act(async () => {
      await result.current.archive.mutateAsync({ productId: 'p-1' })
    })
    await act(async () => {
      await result.current.restore.mutateAsync({ productId: 'p-1' })
    })
    await act(async () => {
      await result.current.archive.mutateAsync({ productId: 'p-1' })
    })

    await waitFor(() => expect(result.current.archivedP1).toBe(true))
  })
})
