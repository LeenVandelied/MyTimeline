'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'

import { setEventArchived } from '@/services/eventService'
import type { InlineErrorOptions } from '@/services/inlineErrorHandling'
import { queryKeys } from '@/lib/query-keys'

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
 * INVALIDATION AUSSI SUR 409 (BR-EVE-015) ET 404 (événement disparu, #600) : un conflit signifie que la version détenue
 * est périmée. Sans re-fetch, l'utilisateur re-cliquerait indéfiniment avec la MÊME
 * version stale → boucle de 409. On rafraîchit donc pour que le re-clic reparte d'une
 * version fraîche. L'erreur ne
 * remonte qu'une fois le re-fetch fini : « les données ont été rafraîchies » est alors vrai.
 * Les autres statuts (403/réseau) ne périment rien : pas d'invalidation.
 *
 * L'erreur n'est PAS avalée : `mutateAsync` rejette pour que l'appelant affiche le
 * message inline (conflit vs générique). `options` est transmis à la requête.
 */
export function useSetEventArchived(options?: InlineErrorOptions) {
  const queryClient = useQueryClient()

  return useMutation<void, unknown, { id: string; archived: boolean; version?: number | null }>({
    mutationFn: ({ id, archived, version }) => setEventArchived(id, archived, version, options),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.products.all })
    },
    onError: (error) => {
      const status =
        typeof error === 'object' && error !== null && 'response' in error
          ? (error as { response?: { status?: number } }).response?.status
          : undefined
      if (status === 409 || status === 404) {
        return queryClient.invalidateQueries({ queryKey: queryKeys.products.all })
      }
    },
  })
}

export default useSetEventArchived
