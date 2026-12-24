'use client'

import { useCallback, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'

import { updateEvent } from '@/services/eventService'
import { useAuth } from '@/hooks/useAuth'
import { queryKeys } from '@/lib/query-keys'
import { safeErrorMessage } from '@/lib/safe-error'
import type { InlineErrorOptions } from '@/services/inlineErrorHandling'
import { eventConflictBodySchema, type Event, type EventEditFormValues } from '@/types/event'
import type { EventSubmitState } from '@/components/EventEditForm'
import { isEventQuotaExceeded } from '@/types/api-error'

/**
 * #absorb (BR-EVE-015) — Machine à états PARTAGÉE de soumission + conflit 409 comparatif
 * pour l'édition d'un event. Extraite du flux #231 d'`EventContent` (mount historique de
 * la frise `EventBar`, supprimé #634 — `TimelineEditHost` est désormais le SEUL point de
 * montage) afin d'être RÉUTILISÉE par `TimelineEditHost` (frise routée dashboard / détail
 * produit) SANS dupliquer la logique conflit.
 *
 * Threading `version` (gap B) : le PATCH envoie la `version` détenue au chargement du form.
 * Sur 409 enrichi, `onKeepMine` RE-SOUMET avec la version SERVEUR (corps 409) — sinon le
 * backend redétecterait le même décalage (boucle de 409). `onTakeServer`/`onReload`
 * abandonnent le local et invalident la query TanStack qui alimente la frise.
 */

/**
 * #310 - GARDE ANTI-BOUCLE. Le re-alignement de version ci-dessus regle le cas NOMINAL
 * (un seul ecrivain concurrent : la 2e soumission passe). Il ne couvre PAS la CONTENTION
 * REELLE - un tiers ecrit a nouveau entre notre 409 et notre re-soumission - ou le
 * backend peut repondre 409 indefiniment. On borne donc les re-soumissions issues de
 * `onKeepMine` par un PLAFOND de tentatives, et non par un backoff temporel : un backoff
 * serait intestable sans horloge simulee (cf. PIT-S54-001, ou un backoff de retry
 * depassant le budget de timeout a rendu le retry ET son diagnostic inatteignables).
 *
 * Nombre maximal de re-soumissions « garder mes modifications » CONSECUTIVES soldees par
 * un 409. Au-dela, insister ne peut que rejouer la meme contention : l'utilisateur doit
 * trancher autrement (prendre la version serveur, ou abandonner). Pire cas d'appels
 * reseau = 1 (soumission initiale) + MAX_KEEP_MINE_ATTEMPTS (re-soumissions).
 */
export const MAX_KEEP_MINE_ATTEMPTS = 3

/** Lit `error.response.status` (axios ou générique) sans `any` (cf. #65). */
function httpStatusOf(error: unknown): number | undefined {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { status?: unknown } }).response
    if (response && typeof response.status === 'number') return response.status
  }
  return undefined
}

/** Extrait le serverEvent du corps 409 ENRICHI (#231) ; `null` si corps plat/legacy. */
function conflictServerEventOf(error: unknown): Event | null {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const data = (error as { response?: { data?: unknown } }).response?.data
    const parsed = eventConflictBodySchema.safeParse(data)
    if (parsed.success) return parsed.data.serverEvent
  }
  return null
}

export interface UseEventEditConflict {
  submitState: EventSubmitState
  conflict: { server: Event; local: EventEditFormValues } | null
  onSubmit: (data: EventEditFormValues) => Promise<void>
  onReload: () => void
  onTakeServer: () => void
  onKeepMine: () => void
  onConflictDismiss: () => void
  reset: () => void
  /**
   * #310 — Plafond de re-soumissions keep-mine atteint : `onKeepMine` est devenu inerte
   * et l'UI doit le signaler (message explicite + bouton désactivé).
   */
  keepMineExhausted: boolean
}

/**
 * @param eventId  id de l'event édité (le PATCH cible `/events/{eventId}`).
 * @param onDone   appelé à la sortie du flux (fermer le dialog d'édition du parent).
 *                 #621 — reçoit les valeurs ENREGISTRÉES après un PATCH réussi (le parent
 *                 confirme alors par un toast) ; appelé SANS argument quand l'utilisateur
 *                 abandonne ses modifications (`onReload` / `onTakeServer`) : rien n'a été
 *                 enregistré, rien ne doit être confirmé.
 * @param options  #766 — transmis au PATCH (ex. `HANDLES_FORBIDDEN_INLINE`). À ne passer
 *                 que si l'écran rend `submitState === 'forbidden'` (c'est le cas
 *                 d'`EventEditForm`) : sinon le 403 ne serait signalé nulle part.
 */
export function useEventEditConflict(
  eventId: string | undefined,
  onDone?: (saved?: EventEditFormValues) => void,
  options?: InlineErrorOptions,
): UseEventEditConflict {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const [submitState, setSubmitState] = useState<EventSubmitState>('idle')
  const [conflict, setConflict] = useState<{ server: Event; local: EventEditFormValues } | null>(
    null,
  )
  // #310 — Compteur des re-soumissions keep-mine CONSÉCUTIVES ayant reçu un 409.
  // On compte les 409 subis par une RE-soumission, pas les clics ni les soumissions
  // initiales : c'est exactement ce que l'issue borne (« 409 répétés »), et cela
  // laisse une soumission initiale ouvrir un nouvel épisode de conflit intact.
  const [keepMineAttempts, setKeepMineAttempts] = useState(0)
  const keepMineExhausted = keepMineAttempts >= MAX_KEEP_MINE_ATTEMPTS

  // Changer d'événement édité = nouvel épisode : le plafond ne se traîne pas d'un
  // event à l'autre (le hook est monté une fois par host, `eventId` varie).
  // #891 — ajusté PENDANT le rendu au changement d'`eventId` (patron « valeur précédente »).
  const [attemptsEventId, setAttemptsEventId] = useState(eventId)
  if (eventId !== attemptsEventId) {
    setAttemptsEventId(eventId)
    setKeepMineAttempts(0)
  }

  // Invalidation CIBLÉE de la query qui alimente dashboard ET détail produit
  // (`useProductsWithEvents`) → re-fetch des données à jour, jamais de reload page (#77).
  // #891 — `userId` extrait : la règle preserve-manual-memoization exige que les
  // dépendances déclarées soient exactement ce que le callback lit.
  const userId = user?.id
  const invalidateEvents = useCallback(() => {
    if (userId) {
      queryClient.invalidateQueries({ queryKey: queryKeys.products.withEvents(userId) })
    }
  }, [queryClient, userId])

  /**
   * Soumission unique, partagee par le form (`onSubmit`) et par la re-soumission de
   * conflit (`onKeepMine`). `fromKeepMine` ne change QUE la comptabilite du plafond
   * #310 : c'est le seul endroit ou l'on sait si le 409 recu clot une RE-soumission.
   */
  const runSubmit = useCallback(
    async (data: EventEditFormValues, fromKeepMine: boolean) => {
      // Garde `user?.id` coherente avec le reste du flux (`invalidateEvents`) : pas de
      // PATCH sans utilisateur authentifie ni event cible. #621 (revue) — la garde ne doit
      // PAS se solder en succes : avant, `invalidateEvents` + `onDone(data)` s'executaient
      // quand meme, et le parent affichait « Événement modifié » sans PATCH envoye (session
      // expiree pendant l'edition). Echec = etat `error` (message `event-form-error` du
      // form, cle generique existante), ni invalidation ni `onDone`.
      if (!eventId || !user?.id) {
        setSubmitState('error')
        setKeepMineAttempts(0)
        console.error(
          "Erreur lors de la mise à jour de l'événement : aucun PATCH envoyé (utilisateur ou événement absent)",
        )
        return
      }
      setSubmitState('submitting')
      try {
        await updateEvent(eventId, data, options)
        invalidateEvents()
        setConflict(null)
        setSubmitState('idle')
        // Succes : l'episode de contention est clos, le plafond repart de zero.
        setKeepMineAttempts(0)
        // #621 — valeurs enregistrées transmises : le parent confirme par un toast.
        onDone?.(data)
      } catch (error) {
        const status = httpStatusOf(error)
        if (status === 409) {
          const server = conflictServerEventOf(error)
          setConflict(server ? { server, local: data } : null)
          setSubmitState('conflict')
          // 409 sur une RE-soumission -> on consomme une tentative. 409 sur une
          // soumission INITIALE -> nouvel episode, on repart de zero (sinon un
          // utilisateur legitime qui rouvre le formulaire heriterait du plafond).
          setKeepMineAttempts((attempts) => (fromKeepMine ? attempts + 1 : 0))
        } else {
          // #766 — 403 (ownership refusee) : cause explicite inline (`forbidden`), pas le
          // message generique. C'est ce rendu qui justifie l'opt-out du toast global.
          // Le 402 du quota de la formule a lui aussi sa cause explicite (`quota`).
          const other = isEventQuotaExceeded(error) ? 'quota' : 'error'
          setSubmitState(status === 403 ? 'forbidden' : other)
          // Sortie du flux conflit (erreur generique) : le plafond n'a plus d'objet.
          setKeepMineAttempts(0)
        }
        console.error("Erreur lors de la mise à jour de l'événement :", safeErrorMessage(error))
      }
    },
    [eventId, invalidateEvents, onDone, options, user?.id],
  )

  const onSubmit = useCallback((data: EventEditFormValues) => runSubmit(data, false), [runSubmit])

  const onReload = useCallback(() => {
    invalidateEvents()
    setConflict(null)
    setSubmitState('idle')
    // Abandon du flux conflit : plafond remis a zero (idem dismiss/reset).
    setKeepMineAttempts(0)
    onDone?.()
  }, [invalidateEvents, onDone])

  // « Prendre la version serveur » = abandonner le local + rafraîchir (idem onReload).
  const onTakeServer = onReload

  // « Garder mes modifications » : re-soumet le local en ADOPTANT la version serveur
  // (corps 409) → le check backend passe (plus de décalage) et le local gagne. Sans ce
  // ré-alignement de version, le PATCH redéclencherait un 409 (boucle).
  const onKeepMine = useCallback(() => {
    // #310 - Garde d'arret : au plafond, le callback devient INERTE. Le bouton est par
    // ailleurs desactive cote dialog, mais la garde reste ici parce qu'elle protege le
    // point de montage (`TimelineEditHost`, seul depuis la suppression d'`EventContent`
    // #634) et tout appelant futur.
    if (!conflict || keepMineExhausted) return
    void runSubmit({ ...conflict.local, version: conflict.server.version ?? null }, true)
  }, [conflict, keepMineExhausted, runSubmit])

  const onConflictDismiss = useCallback(() => {
    setConflict(null)
    setSubmitState('idle')
    setKeepMineAttempts(0)
  }, [])

  const reset = useCallback(() => {
    setConflict(null)
    setSubmitState('idle')
    setKeepMineAttempts(0)
  }, [])

  return {
    submitState,
    conflict,
    onSubmit,
    onReload,
    onTakeServer,
    onKeepMine,
    onConflictDismiss,
    reset,
    keepMineExhausted,
  }
}
