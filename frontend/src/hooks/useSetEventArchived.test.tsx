import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import {
  QueryClient,
  QueryClientProvider,
  QueryObserver,
  MutationCache,
  onlineManager,
} from '@tanstack/react-query'
import { useSetEventArchived } from './useSetEventArchived'
import { queryKeys } from '@/lib/query-keys'

/**
 * #307 — Mutation (dés)archivage : appelle `setEventArchived(id, archived, version)` et
 * invalide `products.all` (préfixe couvrant `products.withEvents`, source de la frise et
 * de l'historique). Le 409 (BR-EVE-015) invalide AUSSI : sans re-fetch, le re-clic
 * repartirait de la MÊME version périmée → boucle de conflits.
 *
 * ⚠ PIÈGE OUTILLAGE (mesuré ici sous Vitest 3.2.7 ; suite toujours verte sous 5.1.0) : un mock de module PARTAGÉ qui rend une
 * promesse REJETÉE, combiné à `mockReset()`/`mockClear()` en `beforeEach`, fait rapporter
 * la valeur de rejet comme une ERREUR DE TEST (`Serialized Error`, message `undefined`)
 * alors que le rejet EST traité par le code. Vérifié : le même test passe sans le
 * `beforeEach`, et échoue avec `mockReset`, `mockClear` ou une promesse pré-`catch`ée.
 * Remède retenu : RECRÉER un `vi.fn()` à chaque test (la fabrique du mock module délègue
 * dynamiquement) plutôt que réinitialiser un mock partagé. Cf. PIT-S11-002, dont c'est
 * une variante : les cas d'erreur passent en outre par `mutate` (jamais `mutateAsync`,
 * qui remonte un unhandled rejection au runner sous renderHook/jsdom).
 */
let setEventArchivedMock = vi.fn()

vi.mock('@/services/eventService', () => ({
  setEventArchived: (...args: unknown[]) => setEventArchivedMock(...args),
}))

function makeClient() {
  return new QueryClient({
    mutationCache: new MutationCache({ onError: () => {} }),
    defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } },
  })
}

function makeWrapper(client: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>
  }
}

describe('useSetEventArchived', () => {
  beforeEach(() => {
    setEventArchivedMock = vi.fn()
  })

  it('PATCH le flag archived avec la version détenue', async () => {
    setEventArchivedMock.mockResolvedValue(undefined)
    const client = makeClient()
    const { result } = renderHook(() => useSetEventArchived(), { wrapper: makeWrapper(client) })

    await result.current.mutateAsync({ id: 'evt-1', archived: false, version: 7 })

    expect(setEventArchivedMock).toHaveBeenCalledWith('evt-1', false, 7, undefined)
  })

  it('invalide products.all sur succès', async () => {
    setEventArchivedMock.mockResolvedValue(undefined)
    const client = makeClient()
    const invalidateSpy = vi.spyOn(client, 'invalidateQueries')
    const { result } = renderHook(() => useSetEventArchived(), { wrapper: makeWrapper(client) })

    await result.current.mutateAsync({ id: 'evt-1', archived: false })

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.products.all })
  })

  it.each([
    [409, 'version périmée'],
    [404, 'événement disparu'],
  ])('invalide products.all sur %i (%s)', async (status) => {
    setEventArchivedMock.mockRejectedValue({ response: { status } })
    const client = makeClient()
    const invalidateSpy = vi.spyOn(client, 'invalidateQueries')
    const { result } = renderHook(() => useSetEventArchived(), { wrapper: makeWrapper(client) })

    result.current.mutate({ id: 'evt-1', archived: false, version: 1 })

    await waitFor(() =>
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.products.all }),
    )
  })

  it('n’invalide PAS sur une erreur non-conflit (rien n’est périmé)', async () => {
    setEventArchivedMock.mockRejectedValue({ response: { status: 403 } })
    const client = makeClient()
    const invalidateSpy = vi.spyOn(client, 'invalidateQueries')
    const { result } = renderHook(() => useSetEventArchived(), { wrapper: makeWrapper(client) })

    result.current.mutate({ id: 'evt-1', archived: false })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(invalidateSpy).not.toHaveBeenCalled()
  })

  describe('#600 — hors ligne et relecture après un conflit', () => {
    afterEach(() => {
      onlineManager.setOnline(true)
      vi.useRealTimers()
    })

    /** Une vue affiche les produits ; `reread` est la réponse de la relecture. */
    async function setupWithProducts(reread: () => Promise<unknown>) {
      const client = makeClient()
      const queryFn = vi.fn(reread).mockResolvedValueOnce([])
      const queryKey = queryKeys.products.withEvents('user-1')
      const unsubscribe = new QueryObserver(client, { queryKey, queryFn }).subscribe(() => {})
      await waitFor(() => expect(client.getQueryData(queryKey)).toEqual([]))
      const { result } = renderHook(() => useSetEventArchived(), { wrapper: makeWrapper(client) })
      const settled = vi.fn()
      const write = () =>
        result.current.mutate(
          { id: 'evt-1', archived: true, version: 1 },
          { onError: (error) => settled(error) },
        )
      return { write, settled, queryFn, unsubscribe }
    }

    it('hors ligne : échoue aussitôt, rien ne part au retour du réseau', async () => {
      setEventArchivedMock.mockRejectedValue(new Error('Network Error'))
      onlineManager.setOnline(false)
      const { result } = renderHook(() => useSetEventArchived(), {
        wrapper: makeWrapper(makeClient()),
      })

      result.current.mutate({ id: 'evt-1', archived: true, version: 1 })

      await waitFor(() => expect(result.current.isError).toBe(true))
      onlineManager.setOnline(true)
      await new Promise((resolve) => setTimeout(resolve, 20))
      expect(setEventArchivedMock).toHaveBeenCalledTimes(1)
    })

    it('409, relecture réussie : les données ne sont pas dites périmées', async () => {
      setEventArchivedMock.mockRejectedValue({ response: { status: 409 } })
      const { write, settled, queryFn, unsubscribe } = await setupWithProducts(async () => [])

      write()

      await waitFor(() => expect(settled).toHaveBeenCalledTimes(1))
      expect(queryFn).toHaveBeenCalledTimes(2)
      expect(settled.mock.calls[0][0]).toMatchObject({ dataStale: false })
      unsubscribe()
    })

    it('409, relecture en échec : les données sont dites périmées', async () => {
      setEventArchivedMock.mockRejectedValue({ response: { status: 409 } })
      const { write, settled, unsubscribe } = await setupWithProducts(() =>
        Promise.reject(new Error('Network Error')),
      )

      write()

      await waitFor(() => expect(settled).toHaveBeenCalledTimes(1))
      expect(settled.mock.calls[0][0]).toMatchObject({ dataStale: true })
      unsubscribe()
    })

    it('409 après avoir quitté la page : rien n’est relu, les données sont dites périmées', async () => {
      setEventArchivedMock.mockRejectedValue({ response: { status: 409 } })
      const { write, settled, unsubscribe } = await setupWithProducts(async () => [])
      unsubscribe()

      write()

      await waitFor(() => expect(settled).toHaveBeenCalledTimes(1))
      expect(settled.mock.calls[0][0]).toMatchObject({ dataStale: true })
    })

    it.each([409, 404])('%i, relecture sans réponse : l’attente est bornée', async (status) => {
      setEventArchivedMock.mockRejectedValue({ response: { status } })
      const { write, settled, unsubscribe } = await setupWithProducts(() => new Promise(() => {}))
      vi.useFakeTimers()

      write()
      await vi.advanceTimersByTimeAsync(1_000)
      expect(settled, 'la relecture a sa chance').not.toHaveBeenCalled()
      await vi.advanceTimersByTimeAsync(9_000)

      expect(settled).toHaveBeenCalledTimes(1)
      expect(settled.mock.calls[0][0]).toMatchObject({ dataStale: true })
      unsubscribe()
    })
  })
})
