import { cleanup, render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, describe, expect, it } from 'vitest'
import type { FullCalendarEvent } from '@/types/event'
import { WeekAgenda } from './WeekAgenda'
import frDashboard from '../../../public/locales/fr/dashboard.json'
import enDashboard from '../../../public/locales/en/dashboard.json'
import esDashboard from '../../../public/locales/es/dashboard.json'
import deDashboard from '../../../public/locales/de/dashboard.json'

/**
 * #819 — Liste « Cette semaine » sur les 7 prochains jours : libellé « en cours » des
 * couvertures déjà commencées. Rendu avec le VRAI `NextIntlClientProvider` et les VRAIS
 * messages des 4 locales (PIT-S63-006) ; toute `IntlError` fait échouer le test.
 */
afterEach(cleanup)

const MESSAGES = { fr: frDashboard, en: enDashboard, es: esDashboard, de: deDashboard } as const
type Locale = keyof typeof MESSAGES

// Mercredi 15 juillet 2026, 9 h.
const NOW = new Date(2026, 6, 15, 9, 0, 0)

const evt = (
  id: string,
  start: string,
  o: { end?: string; type?: 'single' | 'duration' } = {},
): FullCalendarEvent => ({
  id,
  title: `Event ${id}`,
  start,
  end: o.end ?? start,
  allDay: true,
  resourceId: 'p1',
  color: '#3E8BD6',
  extendedProps: {
    productId: 'p1',
    productName: 'Produit A',
    category: 'Cat',
    type: o.type ?? 'single',
  },
})

// Couverture commencée en mai, ponctuel du jour, couverture qui ne commence que dans 3 jours.
const EVENTS = [
  evt('en-cours', '2026-05-15', { type: 'duration', end: '2026-11-15' }),
  evt('ponctuel', '2026-07-16'),
  evt('a-venir', '2026-07-18', { type: 'duration', end: '2026-12-18' }),
]

function renderAgenda(locale: Locale) {
  const errors: string[] = []
  render(
    <NextIntlClientProvider
      locale={locale}
      timeZone="Europe/Paris"
      messages={{ dashboard: MESSAGES[locale] }}
      onError={(error) => errors.push(error.message)}
    >
      <WeekAgenda events={EVENTS} now={NOW} locale={locale} />
    </NextIntlClientProvider>,
  )
  return errors
}

const ongoingLabel = (id: string) =>
  screen.queryByTestId(`dashboard-week-agenda-ongoing-${id}`)?.textContent

describe('#819 — libellé « en cours »', () => {
  it('labelsOngoingDurationRowAndNotOthers', () => {
    expect(renderAgenda('fr')).toEqual([])
    expect(ongoingLabel('en-cours')).toBe('en cours')
    expect(ongoingLabel('ponctuel')).toBeUndefined()
    expect(ongoingLabel('a-venir')).toBeUndefined()
  })

  it('showsOngoingLabelInFrEnEsDe', () => {
    const expected: Record<Locale, string> = {
      fr: 'en cours',
      en: 'ongoing',
      es: 'en curso',
      de: 'laufend',
    }
    for (const locale of Object.keys(expected) as Locale[]) {
      cleanup()
      expect(renderAgenda(locale), locale).toEqual([])
      expect(ongoingLabel('en-cours'), locale).toBe(expected[locale])
    }
  })
})
