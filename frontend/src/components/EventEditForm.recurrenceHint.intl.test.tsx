import { cleanup, render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it, vi } from 'vitest'
import { EventEditForm, type EventEditFormValues } from './EventEditForm'
import frProducts from '../../public/locales/fr/products.json'
import enProducts from '../../public/locales/en/products.json'
import deProducts from '../../public/locales/de/products.json'
import esProducts from '../../public/locales/es/products.json'
import frCommon from '../../public/locales/fr/common.json'
import enCommon from '../../public/locales/en/common.json'
import deCommon from '../../public/locales/de/common.json'
import esCommon from '../../public/locales/es/common.json'
import frValidation from '../../public/locales/fr/validation.json'
import enValidation from '../../public/locales/en/validation.json'
import deValidation from '../../public/locales/de/validation.json'
import esValidation from '../../public/locales/es/validation.json'
import frNetwork from '../../public/locales/fr/network.json'
import frCategories from '../../public/locales/fr/categories.json'
import enNetwork from '../../public/locales/en/network.json'
import enCategories from '../../public/locales/en/categories.json'
import deNetwork from '../../public/locales/de/network.json'
import deCategories from '../../public/locales/de/categories.json'
import esNetwork from '../../public/locales/es/network.json'
import esCategories from '../../public/locales/es/categories.json'

/**
 * #679 — Hint « série sans date de fin limitée à 5 ans » : TEXTE RÉELLEMENT TRADUIT.
 *
 * `EventEditForm.test.tsx` mocke `next-intl` (rendu `namespace.key`) : un texte
 * absent ou une clé mal nommée y reste invisible (défaut corrigé par #646). Ici le
 * VRAI `NextIntlClientProvider` + les VRAIS messages de chaque locale. L'oracle est
 * la phrase lue dans le JSON de la locale, pas une chaîne recopiée. Le hook de
 * preview reste mocké (pas de QueryClientProvider) et renvoie `capped: true`.
 */
vi.mock('@/hooks/useRecurrencePreview', () => ({
  useRecurrencePreview: vi.fn(() => ({ data: { count: 261, capped: true } })),
}))

vi.mock('@/components/ui/popoverPicker', () => ({
  PopoverPicker: ({ color, children }: { color: string; children?: React.ReactNode }) => (
    <div data-testid="mock-picker" data-color={color}>
      {children}
    </div>
  ),
}))

const MESSAGES = {
  fr: {
    products: frProducts,
    common: frCommon,
    validation: frValidation,
    network: frNetwork,
    categories: frCategories,
  },
  en: {
    products: enProducts,
    common: enCommon,
    validation: enValidation,
    network: enNetwork,
    categories: enCategories,
  },
  de: {
    products: deProducts,
    common: deCommon,
    validation: deValidation,
    network: deNetwork,
    categories: deCategories,
  },
  es: {
    products: esProducts,
    common: esCommon,
    validation: esValidation,
    network: esNetwork,
    categories: esCategories,
  },
}

type Locale = keyof typeof MESSAGES

const recurringDefaults: EventEditFormValues = {
  title: 'Mon événement',
  type: 'duration',
  durationValue: 3,
  durationUnit: 'days',
  isRecurring: true,
  recurrenceUnit: 'WEEK',
  recurrenceEndDate: null,
  startDate: '2026-05-01',
  endDate: '2026-05-04',
  color: '#3B82F6',
  archived: false,
}

function renderHint(locale: Locale) {
  const errors: string[] = []
  render(
    <NextIntlClientProvider
      locale={locale}
      timeZone="Europe/Paris"
      messages={MESSAGES[locale]}
      onError={(error) => errors.push(error.message)}
    >
      <EventEditForm
        defaultValues={recurringDefaults}
        onSubmit={vi.fn().mockResolvedValue(undefined)}
        onCancel={vi.fn()}
      />
    </NextIntlClientProvider>,
  )
  return { hint: screen.getByTestId('event-form-recurrence-capped-hint'), errors }
}

const FRENCH_ANCHOR = /5\s*ans qui suivent la date de début/

const expectedHint = (locale: Locale) =>
  MESSAGES[locale].products.add.event.form.recurrenceCappedHint

describe('EventEditForm — #679 hint de plafond avec les vraies traductions', () => {
  it('renders the French hint text instead of the translation key', () => {
    const { hint, errors } = renderHint('fr')
    expect(hint.textContent).toBe(expectedHint('fr'))
    expect(hint.textContent).toMatch(FRENCH_ANCHOR)
    expect(hint.textContent).not.toContain('recurrenceCappedHint')
    expect(errors).toEqual([])
  })

  it('renders the translated hint text in en, de and es', () => {
    // Ancres ÉCRITES ici (fragment distinctif de la phrase réelle de chaque langue) :
    // un JSON qui contiendrait le texte français ou une autre traduction fait rougir.
    const anchors = {
      en: /5 years following the start date/,
      de: /5 Jahre ab dem Startdatum/,
      es: /5 años siguientes a la fecha de inicio/,
    } as const
    for (const locale of ['en', 'de', 'es'] as const) {
      const { hint, errors } = renderHint(locale)
      expect(hint.textContent, locale).toMatch(anchors[locale])
      expect(hint.textContent, locale).not.toMatch(FRENCH_ANCHOR)
      expect(hint.textContent, locale).toBe(expectedHint(locale))
      expect(hint.textContent, locale).not.toContain('recurrenceCappedHint')
      expect(errors, locale).toEqual([])
      cleanup()
    }
  })
})
