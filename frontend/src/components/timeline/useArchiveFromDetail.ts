'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import toast from 'react-hot-toast'
import type { ArchiveConfirmDialogProps } from '@/components/events/ArchiveConfirmDialog'
import { useSetEventArchived } from '@/hooks/useSetEventArchived'
import { HANDLES_FORBIDDEN_INLINE } from '@/services/inlineErrorHandling'
import type { FullCalendarEvent } from '@/types/event'
import type { TimelineFocusHandle } from './TimelineView'
import type { PositionedEvent } from './zoom'

/**
 * #600 — Archiver et désarchiver depuis le panneau de détail de la frise large.
 *
 * Archiver passe par une confirmation, qui reste ouverte sur un échec ; désarchiver est immédiat.
 * La version envoyée est celle que la frise connaît au moment d'écrire, pas celle de l'ouverture :
 * après un 409, les données sont rafraîchies et un nouvel essai peut passer.
 */

type Failure = 'forbidden' | 'notFound' | 'conflict' | 'generic'

/** Statuts déjà dits par le toast global d'`apiClient` : pas de second message. */
const TOLD_GLOBALLY = new Set([400, 401, 500])

function statusOf(error: unknown): number | undefined {
  return (error as { response?: { status?: number } } | null)?.response?.status
}

function failureOf(status: number | undefined): Failure {
  if (status === 403) return 'forbidden'
  if (status === 404) return 'notFound'
  if (status === 409) return 'conflict'
  return 'generic'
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

  const [targetId, setTargetId] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState<Failure | null>(null)

  const focusRef = useRef<TimelineFocusHandle>(null)
  const eventsRef = useRef(events)
  /** Ref et non état : le second clic d'un double clic arrive avant le rendu. */
  const writingRef = useRef(false)
  /** Événement écrit, qui va peut-être quitter la frise au rafraîchissement. */
  const writtenRef = useRef<{ id: string; archived: boolean } | null>(null)
  /** Message à dire si l'hôte est démonté avec la fenêtre (dernier événement d'un produit). */
  const lostMessageRef = useRef<string | null>(null)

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

  useEffect(
    () => () => {
      if (lostMessageRef.current) toast.error(lostMessageRef.current)
    },
    [],
  )

  /** Écrit et rend l'erreur, `null` si tout s'est bien passé. */
  const write = useCallback(
    async (id: string, archived: boolean): Promise<{ status?: number } | null> => {
      writingRef.current = true
      const version = findEvent(eventsRef.current, id)?.extendedProps.version
      try {
        await mutateAsync({ id, archived, version })
        writtenRef.current = { id, archived }
        return null
      } catch (error) {
        return { status: statusOf(error) }
      } finally {
        writingRef.current = false
      }
    },
    [mutateAsync],
  )

  const unarchive = useCallback(
    async (id: string) => {
      const error = await write(id, false)
      if (!error) {
        toast.success(tToast('eventUnarchived'))
        return
      }
      if (error.status && TOLD_GLOBALLY.has(error.status)) return
      const messages: Record<Failure, string> = {
        forbidden: t('errors.forbidden'),
        notFound: t('errors.notFound'),
        conflict: tDetail('unarchiveConflict'),
        generic: tDetail('unarchiveError'),
      }
      toast.error(messages[failureOf(error.status)])
    },
    [write, t, tDetail, tToast],
  )

  const onSetArchived = useCallback(
    (event: PositionedEvent, archived: boolean) => {
      if (writingRef.current) return
      if (archived) {
        setFailure(null)
        setTargetId(event.id)
      } else {
        void unarchive(event.id)
      }
    },
    [unarchive],
  )

  const closeDialog = () => {
    lostMessageRef.current = null
    setTargetId(null)
  }

  const confirm = async (id: string) => {
    if (writingRef.current) return
    setPending(true)
    setFailure(null)
    const error = await write(id, true)
    setPending(false)
    if (!error) {
      closeDialog()
      toast.success(tToast('eventArchived'))
      return
    }
    const next = failureOf(error.status)
    lostMessageRef.current =
      next === 'notFound' ? t('errors.notFound') : next === 'conflict' ? t('errors.gone') : null
    setFailure(next)
  }

  if (targetId === null) return { onSetArchived, focusRef, dialog: null }

  const gone = !pending && !findEvent(events, targetId)
  const messages: Record<Failure, string> = {
    forbidden: t('errors.forbidden'),
    notFound: t('errors.notFound'),
    conflict: t('errors.conflict'),
    generic: t('errors.generic'),
  }
  return {
    onSetArchived,
    focusRef,
    dialog: {
      onOpenChange: (open) => {
        if (!open) closeDialog()
      },
      onConfirm: () => void confirm(targetId),
      pending,
      errorMessage:
        gone && failure !== 'notFound' ? t('errors.gone') : failure && messages[failure],
      unavailable: gone || failure === 'notFound',
      onCloseAutoFocus: (event) => {
        if (findEvent(eventsRef.current, targetId)) return
        event.preventDefault()
        focusRef.current?.focus()
      },
    },
  }
}
