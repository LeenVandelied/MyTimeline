'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import toast from 'react-hot-toast'
import type { ArchiveConfirmDialogProps } from '@/components/events/ArchiveConfirmDialog'
import { useAuth } from '@/hooks/useAuth'
import { useSetEventArchived, type SetEventArchivedError } from '@/hooks/useSetEventArchived'
import { queryKeys } from '@/lib/query-keys'
import { HANDLES_FORBIDDEN_INLINE } from '@/services/inlineErrorHandling'
import type { FullCalendarEvent } from '@/types/event'
import type { Product } from '@/types/product'
import { isEventQuotaExceeded } from '@/types/api-error'
import type { TimelineFocusHandle } from './TimelineView'
import type { PositionedEvent } from './zoom'

/**
 * #600 — Archiver et désarchiver depuis le panneau de détail de la frise large.
 *
 * Archiver passe par une confirmation, qui reste ouverte sur un échec, sauf si le toast global l'a
 * déjà dit ; désarchiver est immédiat. Un échec se dit une seule fois, même si la page est quittée.
 * La version envoyée est celle que la frise connaît au moment d'écrire, pas celle de l'ouverture :
 * après un 409, les données sont rafraîchies et un nouvel essai peut passer.
 */

type Failure =
  | 'forbidden'
  | 'notFound'
  | 'gone'
  | 'conflict'
  | 'conflictStale'
  | 'quota'
  | 'generic'

/** Statuts déjà dits par le toast global d'`apiClient` : pas de second message. */
const TOLD_GLOBALLY = new Set([400, 401, 500])

function failureOf(error: SetEventArchivedError): Failure | 'toldGlobally' {
  const { response, dataStale } = error
  const status = response?.status
  if (status && TOLD_GLOBALLY.has(status)) return 'toldGlobally'
  if (status === 403) return 'forbidden'
  if (status === 404) return 'notFound'
  if (status === 409) return dataStale ? 'conflictStale' : 'conflict'
  return isEventQuotaExceeded(error) ? 'quota' : 'generic'
}

const findEvent = (events: FullCalendarEvent[], id: string) => events.find((e) => e.id === id)

export interface ArchiveFromDetail {
  onSetArchived: (event: PositionedEvent, archived: boolean) => void
  focusRef: React.RefObject<TimelineFocusHandle | null>
  /** Props de la confirmation, `null` quand elle est fermée. */
  dialog: Omit<ArchiveConfirmDialogProps, 'open'> | null
}

export function useArchiveFromDetail(events: FullCalendarEvent[]): ArchiveFromDetail {
  const t = useTranslations('products.archiveDialog')
  const tDetail = useTranslations('products.detail')
  const tToast = useTranslations('common.toast')
  // La fenêtre et le toast ci-dessous disent le 403 eux-mêmes.
  const { mutateAsync } = useSetEventArchived(HANDLES_FORBIDDEN_INLINE)
  const queryClient = useQueryClient()
  const userId = useAuth().user?.id

  const [targetId, setTargetId] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState<Failure | null>(null)

  const focusRef = useRef<TimelineFocusHandle>(null)
  const eventsRef = useRef(events)
  /** Ref et non état : le second clic d'un double clic arrive avant le rendu. */
  const writingRef = useRef(false)
  /** Événement écrit, qui va peut-être quitter la frise au rafraîchissement. */
  const writtenRef = useRef<{ id: string; archived: boolean } | null>(null)
  const mountedRef = useRef(true)
  /** Fenêtre ouverte, et le message à dire si elle disparaît avec la frise. */
  const openRef = useRef<{ id: string; lostMessage: string } | null>(null)

  useLayoutEffect(() => {
    eventsRef.current = events
    const written = writtenRef.current
    if (!written) return
    const event = findEvent(events, written.id)
    if (event && (event.extendedProps.archived === true) !== written.archived) return
    writtenRef.current = null
    // Sa pastille portait le focus : retirée, elle le laisse tomber sur `body`.
    if (!event && document.activeElement === document.body) focusRef.current?.focus()
  }, [events])

  /** Supprimé ou archivé d'après les données lues, que l'hôte démonté ne reçoit plus. */
  const hasLeft = useCallback(
    (id: string): boolean => {
      const key = queryKeys.products.withEvents(userId ?? '')
      const products = queryClient.getQueryData<Product[]>(key)
      if (!products) return false
      const event = products.flatMap((product) => product.events ?? []).find((e) => e.id === id)
      return !event || event.archived
    },
    [queryClient, userId],
  )
  const hasLeftRef = useRef(hasLeft)
  useLayoutEffect(() => {
    hasLeftRef.current = hasLeft
  }, [hasLeft])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      const open = openRef.current
      // Pendant l'envoi, `confirm` dira lui-même l'échec.
      if (!open || writingRef.current) return
      // Encore dans les derniers événements reçus : la fenêtre n'a pas pu dire son départ. C'est
      // le dernier événement d'un produit, dont la frise vient d'être retirée.
      if (findEvent(eventsRef.current, open.id) && hasLeftRef.current(open.id)) {
        toast.error(open.lostMessage)
      }
    }
  }, [])

  /** Écrit et rend l'échec, `null` si tout s'est bien passé. */
  const write = useCallback(
    async (id: string, archived: boolean): Promise<Failure | 'toldGlobally' | null> => {
      const event = findEvent(eventsRef.current, id)
      if (!event) return 'gone'
      writingRef.current = true
      try {
        await mutateAsync({ id, archived, version: event.extendedProps.version })
        writtenRef.current = { id, archived }
        return null
      } catch (error) {
        return failureOf(error as SetEventArchivedError)
      } finally {
        writingRef.current = false
      }
    },
    [mutateAsync],
  )

  const unarchive = useCallback(
    async (id: string) => {
      const failed = await write(id, false)
      if (!failed) {
        toast.success(tToast('eventUnarchived'))
        return
      }
      if (failed === 'toldGlobally') return
      const messages: Record<Failure, string> = {
        forbidden: t('errors.forbidden'),
        notFound: t('errors.notFound'),
        gone: t('errors.gone'),
        conflict: tDetail('unarchiveConflict'),
        conflictStale: t('errors.conflictStale'),
        quota: tDetail('unarchiveQuota'),
        generic: tDetail('unarchiveError'),
      }
      toast.error(messages[failed])
    },
    [write, t, tDetail, tToast],
  )

  const onSetArchived = useCallback(
    (event: PositionedEvent, archived: boolean) => {
      if (writingRef.current) return
      if (archived) {
        setFailure(null)
        setTargetId(event.id)
        openRef.current = { id: event.id, lostMessage: t('errors.gone') }
      } else {
        void unarchive(event.id)
      }
    },
    [unarchive, t],
  )

  const closeDialog = () => {
    openRef.current = null
    setTargetId(null)
  }

  const messages: Record<Failure, string> = {
    forbidden: t('errors.forbidden'),
    notFound: t('errors.notFound'),
    gone: t('errors.gone'),
    conflict: t('errors.conflict'),
    conflictStale: t('errors.conflictStale'),
    // Refus propre au désarchivage.
    quota: tDetail('unarchiveQuota'),
    generic: t('errors.generic'),
  }

  const confirm = async (id: string) => {
    if (writingRef.current) return
    setPending(true)
    setFailure(null)
    const failed = await write(id, true)
    setPending(false)
    if (!failed) {
      closeDialog()
      toast.success(tToast('eventArchived'))
      return
    }
    if (failed === 'toldGlobally') {
      closeDialog()
      return
    }
    if (!mountedRef.current) {
      const left = failed === 'conflict' && hasLeftRef.current(id)
      toast.error(messages[left ? 'gone' : failed])
      return
    }
    if (failed === 'notFound' && openRef.current) openRef.current.lostMessage = messages.notFound
    setFailure(failed)
  }

  if (targetId === null) return { onSetArchived, focusRef, dialog: null }

  const gone = !pending && !findEvent(events, targetId)
  return {
    onSetArchived,
    focusRef,
    dialog: {
      onOpenChange: (open) => {
        if (!open) closeDialog()
      },
      onConfirm: () => void confirm(targetId),
      pending,
      errorMessage: gone && failure !== 'notFound' ? messages.gone : failure && messages[failure],
      unavailable: gone || failure === 'notFound',
      onCloseAutoFocus: (event) => {
        if (findEvent(eventsRef.current, targetId)) return
        event.preventDefault()
        focusRef.current?.focus()
      },
    },
  }
}
