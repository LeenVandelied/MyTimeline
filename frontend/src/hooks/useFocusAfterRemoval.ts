'use client'

import { useCallback, useRef, type RefObject } from 'react'

/**
 * #857 : focus après la DISPARITION d'une ligne (archivage, suppression, désarchivage).
 *
 * `useReturnFocus` rend le focus au déclencheur, mais celui-ci part avec sa ligne : le focus
 * tombait sur `body`. Ici, il va sur la ligne suivante, sinon la précédente, sinon le repli.
 *
 *  - `armFocus` s'appelle au SUCCÈS seulement. Non armé (annulation, échec), `onCloseAutoFocus`
 *    ne fait rien et le déclencheur reprend le focus.
 *  - L'ordre passé est celui AFFICHÉ à la confirmation, élément retiré compris : la fonction de
 *    confirmation garde la liste de son rendu, même si le cache change pendant l'appel.
 *    Élément absent de cette liste : repli.
 *  - La cible se cherche dans la page à la fermeture, par son `id` : le rechargement de la
 *    liste a pu recréer la ligne, ou retirer aussi la voisine (on passe alors à la suivante).
 */
export function useFocusAfterRemoval(
  /** `id` DOM de l'élément à focaliser pour une ligne. Jamais une action destructive. */
  targetId: (itemId: string) => string,
  /** Élément toujours monté, visé quand aucune autre ligne n'est affichée. */
  fallbackRef: RefObject<HTMLElement | null>,
) {
  const candidatesRef = useRef<string[] | null>(null)

  const armFocus = useCallback(
    (displayed: readonly { id: string }[], removedId: string) => {
      const ids = displayed.map((item) => item.id)
      const index = ids.indexOf(removedId)
      const neighbours =
        index === -1 ? [] : [...ids.slice(index + 1), ...ids.slice(0, index).reverse()]
      candidatesRef.current = neighbours.map(targetId)
    },
    [targetId],
  )

  const onCloseAutoFocus = useCallback(
    (event: Event) => {
      const candidates = candidatesRef.current
      if (candidates === null) return
      candidatesRef.current = null
      const neighbour = candidates
        .map((id) => document.getElementById(id))
        .find((element) => element !== null)
      const target = neighbour ?? fallbackRef.current
      if (!target) return
      event.preventDefault()
      target.focus()
    },
    [fallbackRef],
  )

  return { armFocus, onCloseAutoFocus }
}
