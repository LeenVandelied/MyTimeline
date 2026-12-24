import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { viewportMatcher } from '@/__tests__/support/mediaQuerySource'
import type { FullCalendarEvent } from '@/types/event'
import { withTimelineIntl } from './fixtures'
import type { Resource } from './lib'
import { TimelineResponsive } from './TimelineResponsive'

/**
 * #600 — Détail d'un événement sur téléphone, debout (feuille) puis couché (tiroir), avec les
 * VRAIS messages français.
 */

const EVENTS: FullCalendarEvent[] = [
  {
    id: 'e1',
    title: 'Location utilitaire',
    start: '2026-07-10',
    end: '2026-07-14',
    allDay: true,
    resourceId: 'p1',
    color: '#3B62D4',
    extendedProps: {
      productId: 'p1',
      productName: 'Camion blanc',
      category: 'Véhicules',
      type: 'duration',
      // Différente de l'écart des dates (4 jours) : la saisie fait foi.
      durationValue: 3,
      durationUnit: 'months',
      isRecurring: true,
      recurrenceUnit: 'MONTH',
    },
  },
]
const RESOURCES: Resource[] = [{ id: 'p1', title: 'Camion blanc', category: 'Véhicules' }]

/** Téléphone simulé : `matchMedia` répond selon les dimensions de l'écran. */
function holdPhone(size: { width: number; height: number }) {
  const matches = viewportMatcher(size)
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: matches(query),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
}

afterEach(() => vi.unstubAllGlobals())

/** Touche l'événement et lit les deux lignes du panneau qui s'ouvre. */
async function readDetails(size: { width: number; height: number }, panelTestId: string) {
  holdPhone(size)
  const user = userEvent.setup()
  const { unmount } = render(
    withTimelineIntl(() => (
      <TimelineResponsive
        events={EVENTS}
        resources={RESOURCES}
        locale="fr-FR"
        today={new Date(2026, 6, 15)}
      />
    )),
  )
  await user.click(screen.getByTestId('timeline-event'))
  // Au-delà du délai qui distingue un appui simple d'un double appui.
  await act(() => new Promise<void>((resolve) => setTimeout(resolve, 500)))
  const panel = within(screen.getByTestId(panelTestId))
  const valueOf = (label: string) =>
    panel.queryByText(label)?.nextElementSibling?.textContent ?? null
  const details = { duration: valueOf('Durée'), recurrence: valueOf('Récurrence') }
  unmount()
  return details
}

describe('#600 panneaux de détail téléphone', () => {
  it('portrait sheet and landscape drawer show duration and recurrence', async () => {
    const expected = { duration: '3 mois', recurrence: 'récurrent chaque mois' }
    const portrait = await readDetails({ width: 390, height: 844 }, 'timeline-sheet')
    const landscape = await readDetails({ width: 844, height: 390 }, 'timeline-landscape-drawer')

    expect({ portrait, landscape }).toEqual({ portrait: expected, landscape: expected })
  })
})
