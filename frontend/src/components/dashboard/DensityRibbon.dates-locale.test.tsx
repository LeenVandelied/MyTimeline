import { render } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { FullCalendarEvent } from '@/types/event'
import { DensityRibbon } from './DensityRibbon'
import frDashboard from '../../../public/locales/fr/dashboard.json'
import enDashboard from '../../../public/locales/en/dashboard.json'
import esDashboard from '../../../public/locales/es/dashboard.json'
import deDashboard from '../../../public/locales/de/dashboard.json'

/**
 * #659 — Les dates des infobulles (`title`) des barres du ruban passent par le formateur
 * de dates de la langue courante et tombent sur le jour CIVIL (cf. `lib/date-iso.ts`).
 * Les oracles de texte sont écrits ici, pas relus dans les fichiers de traduction.
 *
 * ⚠ AUCUNE `Date` locale au niveau module : elle serait construite AVANT le `beforeAll`,
 * dans le fuseau ambiant. `now` est donc créé par une fonction.
 */
const previousTz = process.env.TZ
afterAll(() => {
  // `process.env.TZ = undefined` écrirait la CHAÎNE "undefined".
  if (previousTz === undefined) delete process.env.TZ
  else process.env.TZ = previousTz
})

/** mer. 15 juil. 2026, 9h, heure locale du fuseau forcé. */
const now = () => new Date(2026, 6, 15, 9, 0, 0)

const evt = (id: string, start: string): FullCalendarEvent => ({
  id,
  title: `Event ${id}`,
  start,
  end: start,
  allDay: true,
  resourceId: 'p1',
  color: '#3E8BD6',
  extendedProps: { productId: 'p1', productName: 'Produit A', category: 'Cat', type: 'single' },
})

const MESSAGES = {
  fr: frDashboard,
  en: enDashboard,
  es: esDashboard,
  de: deDashboard,
} as const
type Locale = keyof typeof MESSAGES

function barTitles(locale: Locale, scrollable = false): string[] {
  const { container } = render(
    <NextIntlClientProvider
      locale={locale}
      timeZone="Europe/Paris"
      messages={{ dashboard: MESSAGES[locale] }}
    >
      <DensityRibbon
        events={[evt('a', '2026-07-20')]}
        now={now()}
        locale={locale}
        rangeDays={30}
        scrollable={scrollable}
      />
    </NextIntlClientProvider>,
  )
  return Array.from(
    container.querySelectorAll('[data-testid="dashboard-density-track"] [title]'),
  ).map((el) => el.getAttribute('title') ?? '')
}

describe('DensityRibbon — dates des infobulles (#659)', () => {
  beforeAll(() => {
    process.env.TZ = 'Europe/Paris'
  })

  // jour 0 = 15 juil. (vide), jour 5 = 20 juil. (1 événement), jour 17 = 1er août.
  const EXPECTED: Record<Locale, [string, string, string]> = {
    fr: ['15 juil. · 0', '20 juil. · 1', '1 août · 0'],
    en: ['Jul 15 · 0', 'Jul 20 · 1', 'Aug 1 · 0'],
    es: ['15 jul · 0', '20 jul · 1', '1 ago · 0'],
    de: ['15. Juli · 0', '20. Juli · 1', '1. Aug. · 0'],
  }

  it.each(Object.keys(EXPECTED) as Locale[])(
    'bar titles use the current locale date format in fr, en, es and de · %s',
    (locale) => {
      const titles = barTitles(locale)
      expect(titles).toHaveLength(30)
      const [first, withEvent, firstOfAugust] = EXPECTED[locale]
      expect(titles[0]).toBe(first)
      expect(titles[5]).toBe(withEvent)
      expect(titles[17]).toBe(firstOfAugust)
    },
  )

  it('scrollable bar titles use the current locale date format', () => {
    const titles = barTitles('en', true)
    expect(titles).toHaveLength(30)
    expect(titles[0]).toBe('Jul 15 · 0')
    expect(titles[5]).toBe('Jul 20 · 1')
    expect(titles[17]).toBe('Aug 1 · 0')
  })
})

describe('DensityRibbon — jour civil à l’ouest de Greenwich (#659)', () => {
  beforeAll(() => {
    process.env.TZ = 'America/New_York'
  })

  it('bar titles show the civil day on a west-of-Greenwich timezone', () => {
    const titles = barTitles('en')
    expect(titles).toHaveLength(30)
    expect(titles[0]).toBe('Jul 15 · 0')
    // La barre du 20 juillet porte le 20 juillet et l'unique événement, sans décalage d'un jour.
    expect(titles[5]).toBe('Jul 20 · 1')
    expect(titles.filter((title) => title.endsWith('· 1'))).toEqual(['Jul 20 · 1'])
    expect(titles[16]).toBe('Jul 31 · 0')
    expect(titles[17]).toBe('Aug 1 · 0')
  })
})
