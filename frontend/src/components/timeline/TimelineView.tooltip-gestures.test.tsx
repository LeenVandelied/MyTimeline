import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { FullCalendarEvent } from '@/types/event'
import { getEventDetails } from './event-details'
import { withTimelineIntl } from './fixtures'
import type { Resource } from './lib'
import { TimelineView } from './TimelineView'

/**
 * #599 (revue) — Ce qui ferme la bulle la garde fermée : appui dessus, retour du focus après le
 * détail, Échap sous le pointeur. Le parcours réel (événements empilés, formulaire d'édition) est
 * dans `e2e/sprint-599-tooltip-gestures.spec.ts`.
 */

const BAR = 'Location utilitaire'
const PIN = 'Vidange'

function evt(
  id: string,
  title: string,
  dates: [string, string],
  extendedProps: Partial<FullCalendarEvent['extendedProps']>,
): FullCalendarEvent {
  return {
    id,
    title,
    start: dates[0],
    end: dates[1],
    allDay: true,
    resourceId: 'p1',
    color: '#3B62D4',
    extendedProps: {
      productId: 'p1',
      productName: 'Camion blanc',
      category: 'Véhicules',
      type: 'duration',
      ...extendedProps,
    },
  }
}

const EVENTS = [
  evt('e1', BAR, ['2026-07-10', '2026-07-14'], {}),
  evt('e2', PIN, ['2026-07-22', '2026-07-22'], { type: 'single' }),
]
const RESOURCES: Resource[] = [{ id: 'p1', title: 'Camion blanc', category: 'Véhicules' }]
/** Plus long que le délai de grâce de la bulle et que le calme exigé après un défilement. */
const SETTLE_MS = 600

/** Dernière entrée au clavier ? jsdom dit `:focus-visible` de tout focus, même au clic. */
let keyboardModality = false
const onKeyboard = () => {
  keyboardModality = true
}
const onPointer = () => {
  keyboardModality = false
}

beforeEach(() => {
  keyboardModality = false
  document.addEventListener('keydown', onKeyboard, true)
  document.addEventListener('pointerdown', onPointer, true)
  const nativeMatches = Element.prototype.matches
  vi.spyOn(Element.prototype, 'matches').mockImplementation(function (
    this: Element,
    selector: string,
  ) {
    if (selector.includes(':focus-visible') && !keyboardModality) return false
    return nativeMatches.call(this, selector)
  })
})

afterEach(() => {
  document.removeEventListener('keydown', onKeyboard, true)
  document.removeEventListener('pointerdown', onPointer, true)
  vi.restoreAllMocks()
})

const bubble = () => screen.queryByTestId('timeline-event-tooltip')
const pill = (title: string) =>
  screen
    .getAllByTestId('timeline-event')
    .find((el) => el.getAttribute('data-event-title') === title)!
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, SETTLE_MS)))

async function setup() {
  render(
    withTimelineIntl(() => (
      <TimelineView
        events={EVENTS}
        resources={RESOURCES}
        locale="fr-FR"
        today={new Date(2026, 6, 15)}
      />
    )),
  )
  await settle()
  return userEvent.setup()
}

type User = Awaited<ReturnType<typeof setup>>

async function hoverOpens(user: User, title: string): Promise<HTMLElement> {
  await user.hover(pill(title))
  await waitFor(() => expect(bubble(), `bulle au survol de « ${title} »`).toBeInTheDocument())
  return bubble()!
}

async function openDetailWithMouse(user: User): Promise<void> {
  await user.click(pill(BAR))
  expect(screen.getByTestId('timeline-drawer')).toBeInTheDocument()
}

async function expectDetailClosedWithoutBubble(): Promise<void> {
  expect(screen.queryByTestId('timeline-drawer')).not.toBeInTheDocument()
  expect(pill(BAR), 'focus rendu à l’événement').toHaveFocus()
  await settle()
  expect(bubble(), 'bulle au retour du focus').not.toBeInTheDocument()
}

describe('#599 TimelineView — la bulle fermée le reste', () => {
  it('closes when pressed, so that the next click reaches the event below', async () => {
    const user = await setup()
    const opened = await hoverOpens(user, BAR)
    await user.hover(opened)
    await settle()
    expect(bubble(), 'maintenue au survol').toBeInTheDocument()
    await user.pointer({ keys: '[MouseLeft>]', target: opened })
    expect(bubble(), 'bulle après un appui dessus').not.toBeInTheDocument()
  })

  it('stays closed when Escape closes the detail, then opens with the navigation keys', async () => {
    const user = await setup()
    await openDetailWithMouse(user)
    await user.keyboard('{Escape}')
    await expectDetailClosedWithoutBubble()

    for (const [key, title] of [
      ['{ArrowRight}', PIN],
      ['{Home}', BAR],
      ['{End}', PIN],
      ['{ArrowLeft}', BAR],
    ]) {
      await user.keyboard(key)
      await waitFor(() => expect(bubble(), `bulle avec ${key}`).toHaveTextContent(title))
    }

    await user.keyboard('{Enter}')
    await user.keyboard('{Escape}')
    await expectDetailClosedWithoutBubble()
    await user.tab()
    await user.tab({ shift: true })
    expect(pill(BAR)).toHaveFocus()
    await waitFor(() => expect(bubble(), 'bulle avec Tab').toHaveTextContent(BAR))
  }, 15_000)

  it('stays closed when the detail is closed with its button from the keyboard', async () => {
    const user = await setup()
    await openDetailWithMouse(user)
    expect(screen.getByTestId('timeline-drawer-close')).toHaveFocus()
    await user.keyboard('{Enter}')
    await expectDetailClosedWithoutBubble()

    // Ce focus rendu ne retient pas non plus la bulle d'un survol.
    await user.unhover(pill(BAR))
    await hoverOpens(user, BAR)
    await user.unhover(pill(BAR))
    await settle()
    expect(bubble(), 'bulle une fois la souris partie').not.toBeInTheDocument()
  })

  it('stays silent on the same event after Escape until the pointer leaves it', async () => {
    const user = await setup()
    await hoverOpens(user, BAR)
    await user.keyboard('{Escape}')
    expect(bubble()).not.toBeInTheDocument()

    await user.pointer({ target: pill(BAR), coords: { clientX: 3, clientY: 1 } })
    await settle()
    expect(bubble(), 'petit mouvement après Échap').not.toBeInTheDocument()

    await user.unhover(pill(BAR))
    await hoverOpens(user, BAR)
  })
})

describe('#599 getEventDetails — durée', () => {
  const t = (key: string, values?: Record<string, string | number>) => `${key} ${values?.value}`

  it.each([0, -2])('ignores an entered duration of %d and counts the days', (durationValue) => {
    const event = evt('e1', BAR, ['2026-07-10', '2026-07-14'], {
      durationValue,
      durationUnit: 'months',
    })
    expect(getEventDetails(event, 'fr-FR', t).duration).toBe('dashboard.timeline.duration.days 4')
  })

  it('gives no duration to a single event, even with an entered one', () => {
    const event = evt('e2', PIN, ['2026-07-22', '2026-07-22'], {
      type: 'single',
      durationValue: 1,
      durationUnit: 'days',
    })
    expect(getEventDetails(event, 'fr-FR', t).duration).toBeNull()
  })
})
