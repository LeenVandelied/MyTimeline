'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'

import { setEventArchived } from '@/services/eventService'
import type { InlineErrorOptions } from '@/services/inlineErrorHandling'
import { queryKeys } from '@/lib/query-keys'

/** Attente maximale de la relecture après un 409 ou un 404. */
const REFRESH_WAIT_MS = 5_000

/** Rejet de la mutation : l'erreur axios, complétée après un 409 ou un 404. */
export interface SetEventArchivedError {
  response?: { status?: number }
  /** La relecture a échoué ou n'a pas répondu à temps : l'écran montre encore l'ancien état. */
  dataStale?: boolean
}

/**
 * #307 — Bascule `archived` d'un événement (BR-EVE-013) via TanStack Query v5.
 *
 * Utilisé par la vue détail produit pour DÉSARCHIVER depuis la liste « archivés » et par le
 * panneau de détail de la frise pour les deux sens (#600). `EventEditForm` archive par son
 * propre PATCH (BR-EVE-013).
 *
 * INVALIDATION : préfixe `queryKeys.products.all` (`['products']`), qui couvre par
 * matching de préfixe `products.withEvents(userId)` — la source réelle de la frise et
 * de l'historique (`useProductsWithEvents`, dashboard ET détail produit). Même choix que
 * `useCreateEvent` #300 / `useDeleteCategory` #245 : pas de `userId` threadé juste pour
 * invalider (PAT-S40-001), donc aucune garde `if (user?.id)` qui raterait silencieusement
 * le rafraîchissement.
 *
 * INVALIDATION AUSSI SUR 409 (BR-EVE-015) ET 404 (événement disparu, #600) : l'écran montre un
 * état périmé. Sans re-fetch, l'utilisateur re-cliquerait indéfiniment avec la MÊME version
 * stale → boucle de 409. L'erreur remonte une fois la relecture finie, ou au bout de
 * `REFRESH_WAIT_MS` ; `dataStale` dit si elle a abouti, pour ne pas annoncer à tort des données
 * rafraîchies. Les autres statuts (403/réseau) ne périment rien : pas d'invalidation.
 *
 * HORS LIGNE (#600) : `networkMode: 'always'`. Par défaut, TanStack garde l'écriture en attente
 * et l'envoie au retour du réseau, longtemps après le clic. Ici elle échoue tout de suite.
 *
 * L'erreur n'est PAS avalée : `mutateAsync` rejette pour que l'appelant affiche le
 * message inline (conflit vs générique). `options` est transmis à la requête.
 */
export function useSetEventArchived(options?: InlineErrorOptions) {
  const queryClient = useQueryClient()

  /** Relit les produits affichés ; faux si l'un d'eux reste périmé, ou si rien n'est affiché. */
  const refreshProducts = async (): Promise<boolean> => {
    const filters = { queryKey: queryKeys.products.all }
    let timer: ReturnType<typeof setTimeout> | undefined
    await Promise.race([
      queryClient.invalidateQueries(filters),
      new Promise((resolve) => {
        timer = setTimeout(resolve, REFRESH_WAIT_MS)
      }),
    ])
    clearTimeout(timer)
    // `invalidateQueries` ne rejette pas : une relecture ratée laisse la requête invalidée.
    const displayed = queryClient.getQueryCache().findAll({ ...filters, type: 'active' })
    return displayed.length > 0 && displayed.every((query) => !query.state.isInvalidated)
  }

  return useMutation<
    void,
    SetEventArchivedError,
    { id: string; archived: boolean; version?: number | null }
  >({
    networkMode: 'always',
    mutationFn: ({ id, archived, version }) => setEventArchived(id, archived, version, options),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.products.all })
    },
    onError: async (error) => {
      const status = error.response?.status
      if (status === 409 || status === 404) error.dataStale = !(await refreshProducts())
    },
  })
}

export default useSetEventArchived
