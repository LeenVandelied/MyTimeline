import type { DurationUnit, FullCalendarEvent } from '@/types/event'
import { daysBetween, parseLocalDate } from '@/lib/date-iso'
import { eventKind } from './event-kind'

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

const DURATION_KEYS: Record<DurationUnit, string> = {
  days: 'dashboard.timeline.duration.days',
  weeks: 'dashboard.timeline.duration.weeks',
  months: 'dashboard.timeline.duration.months',
  years: 'dashboard.timeline.duration.years',
}

/**
 * Durée saisie, sinon (anciens événements, valeur nulle ou négative) nombre de jours entre début
 * et fin. `null` pour un ponctuel.
 */
function durationOf(
  event: FullCalendarEvent,
  start: Date,
  end: Date,
  t: EventDetailsTranslator,
): string | null {
  if (eventKind(event) === 'single') return null
  const { durationValue, durationUnit } = event.extendedProps ?? {}
  if (durationValue && durationValue > 0 && durationUnit) {
    return t(DURATION_KEYS[durationUnit], { value: durationValue })
  }
  const days = daysBetween(start, end)
  return days > 0 ? t(DURATION_KEYS.days, { value: days }) : null
}

/** #599 — Source unique de la bulle de survol, de l'annonce vocale (`buildEventAriaLabel`) et des
 * panneaux de détail (#600). */
export function getEventDetails(
  event: FullCalendarEvent,
  locale: string,
  t: EventDetailsTranslator,
): EventDetails {
  const fmt = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' })
  const start = parseLocalDate(event.start)
  const end = parseLocalDate(event.end || event.start)
  const props = event.extendedProps
  return {
    title: event.title,
    product: props?.productName || null,
    start: fmt.format(start),
    end: fmt.format(end),
    duration: durationOf(event, start, end, t),
    // BR-EVE-006 : récurrence dite seulement avec une fréquence connue. `recurrenceUnit` =
    // enum MAJUSCULE WEEK/MONTH/YEAR.
    recurrence:
      props?.isRecurring && props.recurrenceUnit
        ? t(`dashboard.timeline.recurrence.${props.recurrenceUnit.toLowerCase()}`)
        : null,
  }
}
