import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { TimelineView } from './TimelineView'
import type { FullCalendarEvent } from '@/types/event'
import type { Resource } from './lib'

/**
 * #729 — Une liste Radix Select se démonte sans délai : à l'Échap, elle est déjà absente du
 * DOM quand la frise reçoit la frappe, la garde par présence ne la voit plus. Seul
 * `defaultPrevented` (posé en capture par Radix) prouve que la frappe est consommée.
 */

vi.mock('next-intl', () => ({
  useTranslations: (namespace?: string) => (key: string, values?: Record<string, unknown>) => {
    const full = namespace ? `${namespace}.${key}` : key
    return values ? `${full} ${Object.values(values).join(' ')}` : full
  },
  useLocale: () => 'fr',
}))

const EVENTS: FullCalendarEvent[] = [
  {
    id: 'e1',
    title: 'Péremption lait',
    start: '2026-07-10',
    end: '2026-07-14',
    allDay: true,
    resourceId: 'p1',
    color: '#3B62D4',
    extendedProps: {
      productId: 'p1',
      productName: 'Lait bio',
      category: 'Frais',
      type: 'duration',
    },
  },
]

const RESOURCES: Resource[] = [{ id: 'p1', title: 'Lait bio', category: 'Frais' }]

const consumeInCapture = (e: KeyboardEvent) => e.preventDefault()

afterEach(() => {
  window.removeEventListener('keydown', consumeInCapture, true)
})

async function renderWithDetailDrawerOpen() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <TimelineView
        events={EVENTS}
        resources={RESOURCES}
        locale="fr-FR"
        today={new Date(2026, 6, 15)}
      />
    </QueryClientProvider>,
  )
  fireEvent.click(screen.getAllByTestId('timeline-event')[0])
  await screen.findByTestId('timeline-drawer')
}

describe('#729 Échap déjà consommé et tiroir de détail de la frise', () => {
  it('Échap dont preventDefault a été appelé en capture : le tiroir reste ouvert', async () => {
    await renderWithDetailDrawerOpen()
    window.addEventListener('keydown', consumeInCapture, true)

    const notCancelled = fireEvent.keyDown(window, { key: 'Escape' })

    // `false` : la frappe a bien été consommée en capture (le test n'est pas vacuous).
    expect(notCancelled).toBe(false)
    expect(screen.getByTestId('timeline-drawer')).toBeInTheDocument()
  })

  it('Échap libre : le tiroir se ferme', async () => {
    await renderWithDetailDrawerOpen()

    const notCancelled = fireEvent.keyDown(window, { key: 'Escape' })

    expect(notCancelled).toBe(true)
    await waitFor(() => expect(screen.queryByTestId('timeline-drawer')).not.toBeInTheDocument())
  })
})
