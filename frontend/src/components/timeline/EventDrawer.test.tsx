import type { ReactElement } from 'react'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it, vi } from 'vitest'
import type { FullCalendarEvent } from '@/types/event'
import commonMessages from '../../../public/locales/fr/common.json'
import dashboardMessages from '../../../public/locales/fr/dashboard.json'
import productsMessages from '../../../public/locales/fr/products.json'
import { EventDrawer } from './EventDrawer'
import { makePositionedEvent } from './fixtures'
import type { Resource } from './lib'
import { TimelineView } from './TimelineView'

/** #600 — Panneau de détail de la frise large, avec les VRAIS messages français. */

const LOCALE = 'fr-FR'

function renderFr(ui: ReactElement) {
  return render(
    <NextIntlClientProvider
      locale="fr"
      timeZone="Europe/Paris"
      messages={{
        common: commonMessages,
        dashboard: dashboardMessages,
        products: productsMessages,
      }}
    >
      {ui}
    </NextIntlClientProvider>,
  )
}

/** Valeur affichée en face d'un libellé du panneau, `null` si la ligne n'existe pas. */
function rowValue(label: string): string | null {
  const key = within(screen.getByRole('dialog')).queryByText(label)
  return key?.nextElementSibling?.textContent ?? null
}

describe('#600 EventDrawer', () => {
  it('shows the duration row with the same text as the bubble', async () => {
    const user = userEvent.setup()
    const event: FullCalendarEvent = {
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
      },
    }
    const resources: Resource[] = [{ id: 'p1', title: 'Camion blanc', category: 'Véhicules' }]
    renderFr(
      <TimelineView
        events={[event]}
        resources={resources}
        locale={LOCALE}
        today={new Date(2026, 6, 15)}
      />,
    )

    await user.hover(screen.getByTestId('timeline-event'))
    const bubble = await screen.findByTestId('timeline-event-tooltip')
    const bubbleLines = Array.from(bubble.children, (line) => line.textContent)
    await user.click(screen.getByTestId('timeline-event'))
    await waitFor(() => expect(screen.getByTestId('timeline-drawer')).toBeInTheDocument())

    expect(rowValue('Durée'), 'durée du panneau').toBe('3 mois')
    expect(bubbleLines, 'même texte dans la bulle').toContain(rowValue('Durée'))
  })

  it('shows the recurrence row only for a recurring event', () => {
    const single = makePositionedEvent()
    const recurring = makePositionedEvent({
      extendedProps: { ...single.extendedProps, isRecurring: true, recurrenceUnit: 'MONTH' },
    })

    const { unmount } = renderFr(
      <EventDrawer event={recurring} locale={LOCALE} onClose={() => {}} />,
    )
    expect(rowValue('Récurrence'), 'événement récurrent').toBe('récurrent chaque mois')
    unmount()

    renderFr(<EventDrawer event={single} locale={LOCALE} onClose={() => {}} />)
    expect(screen.getByRole('dialog')).not.toHaveTextContent(/récurren/i)
  })

  it('offers Archive next to Edit on an active event', () => {
    renderFr(
      <EventDrawer
        event={makePositionedEvent()}
        locale={LOCALE}
        onClose={() => {}}
        onEdit={vi.fn()}
        onSetArchived={vi.fn()}
      />,
    )

    const actions = within(screen.getByRole('dialog'))
      .getAllByRole('button')
      .map((button) => button.textContent)
    expect(actions).toEqual(expect.arrayContaining(['Modifier', 'Archiver']))
    expect(actions).not.toContain('Désarchiver')
  })
})
