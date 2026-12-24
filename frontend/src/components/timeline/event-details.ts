import type { DurationUnit, FullCalendarEvent } from '@/types/event'
import { daysBetween, parseLocalDate } from '@/lib/date-iso'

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
 * Durée saisie, sinon (anciens événements) nombre de jours entre début et fin. `null` pour un
 * ponctuel : même règle qu'`eventKind` (`zoom.ts`), non importée car `zoom.ts` dépend de `lib.ts`.
 */
function durationOf(
  event: FullCalendarEvent,
  start: Date,
  end: Date,
  t: EventDetailsTranslator,
): string | null {
  const props = event.extendedProps
  if (props?.type === 'single') return null
  if (props?.durationValue && props.durationUnit) {
    return t(DURATION_KEYS[props.durationUnit], { value: props.durationValue })
  }
  const days = daysBetween(start, end)
  return days > 0 ? t(DURATION_KEYS.days, { value: days }) : null
}

/** #599 — Source unique de la bulle de survol et de l'annonce vocale (`buildEventAriaLabel`). */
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
