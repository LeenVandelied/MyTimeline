import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { FullCalendarEvent } from '@/types/event'
import type { Resource } from './lib'
import { TimelineResponsive } from './TimelineResponsive'

/**
 * #727 — le bouton « Aujourd'hui » mobile suit la règle DEC-S85-005 déjà appliquée sur
 * ordinateur : présent sur l'écran `/timeline` (`layout="screen"`), absent de la frise
 * embarquée (fiche produit, `embedded`, valeur par défaut).
 */

const media = vi.hoisted(() => ({ portrait: false, landscape: false }))

vi.mock('next-intl', () => ({
  useTranslations: (namespace?: string) => (key: string) =>
    namespace ? `${namespace}.${key}` : key,
}))

vi.mock('@/hooks/useMediaQuery', () => ({
  useMediaQuery: (query: string) =>
    query.includes('orientation: portrait') ? media.portrait : media.landscape,
}))

const EVENTS: FullCalendarEvent[] = [
  {
    id: 'e1',
    title: 'Livraison pain',
    start: '2026-07-20',
    end: '2026-07-20',
    allDay: true,
    resourceId: 'p1',
    color: '#4FA459',
    extendedProps: {
      productId: 'p1',
      productName: 'Pain',
      category: 'Boulangerie',
      type: 'single',
    },
  },
]
const RESOURCES: Resource[] = [{ id: 'p1', title: 'Pain', category: 'Boulangerie' }]

function mount(layout?: 'embedded' | 'screen') {
  return render(
    <TimelineResponsive
      events={EVENTS}
      resources={RESOURCES}
      locale="fr-FR"
      today={new Date(2026, 6, 15)}
      layout={layout}
    />,
  )
}

describe('TimelineResponsive — bouton Aujourd\u2019hui mobile (#727)', () => {
  beforeEach(() => {
    media.portrait = false
    media.landscape = false
  })

  describe.each([
    ['portrait', 'timeline-mobile-portrait'],
    ['paysage', 'timeline-mobile-landscape'],
  ] as const)('en %s', (variant, testId) => {
    beforeEach(() => {
      media.portrait = variant === 'portrait'
      media.landscape = variant === 'paysage'
    })

    it('affiche le bouton en screen', () => {
      mount('screen')
      expect(screen.getByTestId(testId)).toBeTruthy()
      expect(screen.getByTestId('timeline-today-button')).toBeTruthy()
    })

    it('masque le bouton en embedded', () => {
      mount('embedded')
      expect(screen.getByTestId(testId)).toBeTruthy()
      expect(screen.queryByTestId('timeline-today-button')).toBeNull()
    })

    it('masque le bouton sans layout (défaut embedded)', () => {
      mount()
      expect(screen.queryByTestId('timeline-today-button')).toBeNull()
    })
  })
})
