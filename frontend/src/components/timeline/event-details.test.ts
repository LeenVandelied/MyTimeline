import { createTranslator } from 'next-intl'
import { describe, expect, it } from 'vitest'
import type { FullCalendarEvent } from '@/types/event'
import dashboardMessages from '../../../public/locales/fr/dashboard.json'
import { getEventDetails, type EventDetailsTranslator } from './event-details'
import { buildEventAriaLabel } from './lib'

/**
 * #599 — Source unique des informations d'un événement, lue avec les VRAIS messages
 * français : une clé ou un pluriel faux se verrait dans le texte.
 */
const translate = createTranslator({ locale: 'fr', messages: { dashboard: dashboardMessages } })
const t: EventDetailsTranslator = (key, values) => translate(key as never, values as never)

const LOCALE = 'fr-FR'

function evt(
  start: string,
  end: string,
  extendedProps: Partial<FullCalendarEvent['extendedProps']> = {},
): FullCalendarEvent & { status: 'upcoming' } {
  return {
    id: 'e1',
    title: 'Garantie chaudière',
    start,
    end,
    allDay: true,
    resourceId: 'p1',
    color: '#3B62D4',
    status: 'upcoming',
    extendedProps: {
      productId: 'p1',
      productName: 'Chaudière gaz',
      category: 'Maison',
      type: 'duration',
      ...extendedProps,
    },
  }
}

describe('#599 getEventDetails', () => {
  it('gives the entered duration and unit, falls back to the day count', () => {
    // Écart réel : 72 jours, soit deux mois et dix jours. La saisie fait foi, sans recalcul.
    const entered = evt('2026-07-10', '2026-09-20', { durationValue: 3, durationUnit: 'months' })
    expect(getEventDetails(entered, LOCALE, t).duration).toBe('3 mois')

    // Ancien événement sans durée enregistrée, à cheval sur le passage à l'heure d'été
    // (29 mars 2026) : quatre jours civils, dont un de 23 heures.
    const legacy = evt('2026-03-27', '2026-03-31', { durationValue: null, durationUnit: null })
    expect(getEventDetails(legacy, LOCALE, t).duration).toBe('4 jours')
  })

  it('builds the announced label from the same details as the bubble', () => {
    const event = evt('2026-07-10', '2026-10-10', {
      durationValue: 3,
      durationUnit: 'months',
      isRecurring: true,
      recurrenceUnit: 'YEAR',
    })
    const shown = {
      product: 'Chaudière gaz',
      start: '10 juil. 2026',
      end: '10 oct. 2026',
      duration: '3 mois',
      recurrence: 'récurrent chaque année',
    }

    const label = buildEventAriaLabel(event, LOCALE, t)
    for (const [name, text] of Object.entries(shown)) {
      expect(label, `annonce : ${name}`).toContain(text)
    }
    expect(getEventDetails(event, LOCALE, t), 'mêmes informations que la bulle').toMatchObject(
      shown,
    )
  })
})
