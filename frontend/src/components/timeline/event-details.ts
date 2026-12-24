import type { FullCalendarEvent } from '@/types/event'

/** Informations d'un événement, textes déjà localisés ; `null` quand l'une ne s'applique pas. */
export interface EventDetails {
  title: string
  product: string | null
  start: string
  end: string
  duration: string | null
  recurrence: string | null
}

export type EventDetailsTranslator = (
  key: string,
  values?: Record<string, string | number>,
) => string

/** #599 — Source unique de la bulle de survol et de l'annonce vocale (squelette, à implémenter). */
export const getEventDetails: (
  event: FullCalendarEvent,
  locale: string,
  t: EventDetailsTranslator,
) => EventDetails = () => ({
  title: '',
  product: null,
  start: '',
  end: '',
  duration: null,
  recurrence: null,
})
