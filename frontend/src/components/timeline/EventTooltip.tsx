'use client'

import React, { useImperativeHandle } from 'react'
import { getEventDetails, type EventDetailsTranslator } from './event-details'
import { useEventTooltip } from './useEventTooltip'
import type { PositionedEvent } from './zoom'

/**
 * #599 — Bulle des événements de la frise large, une seule pour toute la frise.
 *
 * Pas la primitive `Tooltip` : son conteneur casserait le placement absolu des événements et
 * elle ne se ferme pas. Rendue dans la racine de la frise, pour rester peinte en plein écran.
 * `aria-hidden` : le bouton de l'événement annonce déjà le même texte (`getEventDetails`).
 */
export interface EventTooltipHandle {
  /** Échap : ferme la bulle ; `false` si elle l'était déjà. */
  dismiss: () => boolean
}

export interface EventTooltipProps {
  ref: React.Ref<EventTooltipHandle>
  rootRef: React.RefObject<HTMLElement | null>
  scrollRef: React.RefObject<HTMLElement | null>
  /** Rangées affichées (`navLanes`) : un événement replié ou masqué n'y est plus. */
  lines: ReadonlyArray<{ events: PositionedEvent[] }>
  gutterPx: number
  locale: string
  t: EventDetailsTranslator
}

function findEvent(lines: EventTooltipProps['lines'], id: string): PositionedEvent | null {
  for (const line of lines) {
    const event = line.events.find((e) => e.id === id)
    if (event) return event
  }
  return null
}

export const EventTooltip: React.FC<EventTooltipProps> = ({
  ref,
  rootRef,
  scrollRef,
  lines,
  gutterPx,
  locale,
  t,
}) => {
  const { eventId, bubbleRef, dismiss, forget } = useEventTooltip(rootRef, scrollRef, gutterPx)
  useImperativeHandle(ref, () => ({ dismiss }), [dismiss])

  const event = eventId === null ? null : findEvent(lines, eventId)
  // Lane repliée ou catégorie masquée : sans cet oubli, la bulle reviendrait au dépliage.
  if (eventId !== null && !event) forget()
  if (!event) return null

  const { title, product, start, end, duration, recurrence } = getEventDetails(event, locale, t)
  return (
    <div
      ref={bubbleRef}
      className="mt-tlv__tip"
      aria-hidden="true"
      data-testid="timeline-event-tooltip"
    >
      <div className="mt-tlv__tip-title">{title}</div>
      {product && <div>{product}</div>}
      <div className="mt-tlv__tip-meta">{`${start} – ${end}`}</div>
      {duration && <div className="mt-tlv__tip-meta">{duration}</div>}
      {recurrence && <div className="mt-tlv__tip-meta">{recurrence}</div>}
    </div>
  )
}

export default EventTooltip
