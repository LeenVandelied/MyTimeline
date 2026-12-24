import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { FullCalendarEvent } from '@/types/event'
import { withTimelineIntl } from './fixtures'
import type { Resource } from './lib'
import { TimelineView } from './TimelineView'

/**
 * #599 — Bulle de survol des événements de la frise large, avec les VRAIS messages français.
 *
 * jsdom n'a pas de mise en page : la place de la bulle est dans
 * `e2e/sprint-599-event-tooltip.spec.ts`.
 */

const BAR = 'Location utilitaire'
const PIN = 'Vidange'

const EVENTS: FullCalendarEvent[] = [
  {
    id: 'e1',
    title: BAR,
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
  {
    id: 'e2',
    title: PIN,
    start: '2026-07-22',
    end: '2026-07-22',
    allDay: true,
    resourceId: 'p2',
    color: '#3B62D4',
    extendedProps: {
      productId: 'p2',
      productName: 'Moto rouge',
      category: 'Véhicules',
      type: 'single',
    },
  },
]

const RESOURCES: Resource[] = [
  { id: 'p1', title: 'Camion blanc', category: 'Véhicules' },
  { id: 'p2', title: 'Moto rouge', category: 'Véhicules' },
]

/** Défilement de départ : loin des deux bords du rail. */
const START_LEFT = 1000
/** Attente (ms) plus longue que le court délai de grâce de la bulle et que la fin d'un geste. */
const SETTLE_MS = 600
/** Ouverture admise (ms), sous `SETTLE_MS` : une absence est contrôlée plus longtemps. */
const OPEN_MS = 500
/** Fermeture admise (ms) après le début d'un geste. */
const CLOSE_MS = 200
/** Délai (ms) des cas qui enchaînent plusieurs `settle()`. */
const LONG_CASE_MS = 15_000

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
  // Un vrai navigateur émet `scroll` après `scrollTo`.
  vi.spyOn(Element.prototype, 'scrollTo').mockImplementation(function (
    this: Element,
    ...args: unknown[]
  ) {
    const [first] = args
    const left = typeof first === 'object' ? (first as ScrollToOptions | null)?.left : first
    if (typeof left === 'number') this.scrollLeft = left
    this.dispatchEvent(new Event('scroll'))
  })
  vi.spyOn(HTMLElement.prototype, 'setPointerCapture').mockImplementation(() => {})
})

afterEach(() => {
  document.removeEventListener('keydown', onKeyboard, true)
  document.removeEventListener('pointerdown', onPointer, true)
  vi.restoreAllMocks()
})

function bubble(): HTMLElement | null {
  return screen.queryByTestId('timeline-event-tooltip')
}

function pill(title: string): HTMLElement {
  const found = screen
    .getAllByTestId('timeline-event')
    .find((el) => el.getAttribute('data-event-title') === title)
  if (!found) throw new Error(`événement « ${title} » absent de la frise`)
  return found
}

function scroller(): HTMLElement {
  return screen.getByTestId('timeline-scroll')
}

/** Laisse passer une image (synchro de défilement regroupée par rAF). */
async function nextFrame(): Promise<void> {
  await act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())))
}

async function settle(): Promise<void> {
  await act(() => new Promise<void>((resolve) => setTimeout(resolve, SETTLE_MS)))
}

async function setup(layout: 'embedded' | 'screen' = 'embedded') {
  render(
    withTimelineIntl(() => (
      <TimelineView
        events={EVENTS}
        resources={RESOURCES}
        locale="fr-FR"
        today={new Date(2026, 6, 15)}
        layout={layout}
      />
    )),
  )
  scroller().scrollLeft = START_LEFT
  fireEvent.scroll(scroller())
  await settle()
  return userEvent.setup()
}

type User = Awaited<ReturnType<typeof setup>>

/** Avance avec Tab jusqu'à l'événement. */
async function tabTo(user: User, title: string): Promise<void> {
  for (let i = 0; i < 30 && document.activeElement !== pill(title); i++) await user.tab()
  expect(pill(title), 'événement atteint avec Tab').toHaveFocus()
}

/** Images de défilement provoquées par une flèche, puis `scrollend`, comme un navigateur. */
const ARROW_SCROLL_FRAMES = 5

/**
 * `scrollIntoView` fait défiler la frise en douceur : `scroll` arrive aux images suivantes,
 * une fois le focus posé. Rend le nombre d'images où la bulle manquait.
 */
function scrollOnArrow(): { frames: number; withoutBubble: number } {
  const seen = { frames: 0, withoutBubble: 0 }
  vi.spyOn(HTMLElement.prototype, 'scrollIntoView').mockImplementation(() => {
    const step = () => {
      act(() => {
        scroller().scrollLeft += 60
        fireEvent.scroll(scroller())
      })
      seen.frames += 1
      if (!bubble()) seen.withoutBubble += 1
      if (seen.frames < ARROW_SCROLL_FRAMES) requestAnimationFrame(step)
      else fireEvent(scroller(), new Event('scrollend'))
    }
    requestAnimationFrame(step)
  })
  return seen
}

/** Survole l'événement à la souris et rend sa bulle ouverte. */
async function hoverOpens(user: User, title: string): Promise<HTMLElement> {
  await user.hover(pill(title))
  await waitFor(() => expect(bubble(), `bulle au survol de « ${title} »`).toBeInTheDocument(), {
    timeout: OPEN_MS,
  })
  return bubble()!
}

/** La bulle se ferme vite au début du geste. */
async function expectCloses(when: string): Promise<void> {
  await waitFor(() => expect(bubble(), when).not.toBeInTheDocument(), { timeout: CLOSE_MS })
}

/**
 * jsdom n'a pas de `PointerEvent` : le glissement lit `pointerType`, `button`, `buttons` et
 * `clientX`, posés ici sur un `MouseEvent` (même motif que `TimelineView.pan.test.tsx`).
 */
function fireMousePointer(
  target: Element,
  type:
    | 'pointerdown'
    | 'pointermove'
    | 'pointerup'
    | 'pointerout'
    | 'pointerleave'
    | 'pointerover'
    | 'pointerenter',
  clientX: number,
  relatedTarget: Element | null = null,
): void {
  const event = new MouseEvent(type, {
    bubbles: type !== 'pointerenter' && type !== 'pointerleave',
    cancelable: true,
    relatedTarget,
    clientX,
    clientY: 100,
    button: type === 'pointerdown' || type === 'pointerup' ? 0 : -1,
    buttons: type === 'pointerup' ? 0 : 1,
  })
  Object.defineProperties(event, {
    pointerType: { value: 'mouse' },
    pointerId: { value: 1 },
    isPrimary: { value: true },
  })
  fireEvent(target, event)
}

/** Le pointeur passe d'un événement à l'autre, bouton toujours enfoncé. */
function crossWithButtonHeld(from: Element, to: Element, clientX: number): void {
  fireMousePointer(from, 'pointerout', clientX, to)
  fireMousePointer(from, 'pointerleave', clientX, to)
  fireMousePointer(to, 'pointerover', clientX, from)
  fireMousePointer(to, 'pointerenter', clientX, from)
  fireEvent.mouseOver(to, { buttons: 1, relatedTarget: from })
  fireMousePointer(to, 'pointermove', clientX)
}

/** Rafale de défilement : un événement `scroll` par image, comme un navigateur. */
async function scrollBurst(steps: number): Promise<void> {
  for (let i = 0; i < steps; i++) {
    scroller().scrollLeft += 20
    fireEvent.scroll(scroller())
    await nextFrame()
    if (i === 0) await expectCloses('bulle au début du défilement')
    expect(bubble(), 'bulle pendant le défilement').not.toBeInTheDocument()
  }
}

describe('#599 TimelineView — bulle des événements', () => {
  it('shows name, product, start and end dates on hover, for a bar and for a pin', async () => {
    const user = await setup()

    await hoverOpens(user, BAR)
    for (const text of [BAR, 'Camion blanc', '10 juil. 2026', '14 juil. 2026']) {
      expect(bubble()).toHaveTextContent(text)
    }

    await user.hover(pill(PIN))
    await waitFor(() => expect(bubble()).toHaveTextContent(PIN))
    for (const text of ['Moto rouge', '22 juil. 2026']) {
      expect(bubble()).toHaveTextContent(text)
    }
  })

  it('shows recurrence only when it applies and omits empty lines', async () => {
    const user = await setup()

    const opened = await hoverOpens(user, BAR)
    expect(opened).toHaveTextContent('récurrent chaque mois')
    expect(opened).toHaveTextContent('3 mois')

    await user.hover(pill(PIN))
    await waitFor(() => expect(bubble()).toHaveTextContent(PIN))
    expect(bubble()).not.toHaveTextContent(/récurren/i)
    expect(bubble()).not.toHaveTextContent(/durée|\d+\s*(jour|semaine|mois|an)/i)
  })

  it(
    'opens on keyboard focus and closes on blur',
    async () => {
      const user = await setup()
      const opensOnFocus = () =>
        waitFor(() => expect(bubble(), 'bulle au focus clavier').toBeInTheDocument(), {
          timeout: OPEN_MS,
        })

      await tabTo(user, BAR)
      await opensOnFocus()
      await user.tab()
      expect(pill(BAR)).not.toHaveFocus()
      await waitFor(() => expect(bubble()).not.toBeInTheDocument())

      // Une flèche passe à l'événement suivant et fait défiler la frise : la bulle suit le focus.
      await tabTo(user, BAR)
      await opensOnFocus()
      expect(bubble()).toHaveTextContent(BAR)
      const before = scroller().scrollLeft
      const scrolled = scrollOnArrow()
      await user.keyboard('{ArrowRight}')
      expect(pill(PIN), 'événement atteint avec une flèche').toHaveFocus()
      await waitFor(() => expect(bubble()).toHaveTextContent(PIN), { timeout: OPEN_MS })
      await waitFor(() => expect(scrolled.frames).toBe(ARROW_SCROLL_FRAMES))
      expect(scroller().scrollLeft, 'la flèche fait défiler la frise').toBeGreaterThan(before)
      expect(scrolled.withoutBubble, 'images de défilement sans bulle').toBe(0)
      await settle()
      expect(bubble(), 'bulle après le défilement de la flèche').toBeInTheDocument()
      expect(bubble()).toHaveTextContent(PIN)
      expect(bubble(), 'ancien événement').not.toHaveTextContent(BAR)

      await user.tab()
      expect(pill(PIN)).not.toHaveFocus()
      await waitFor(() => expect(bubble()).not.toBeInTheDocument())
    },
    LONG_CASE_MS,
  )

  it('closes on Escape without other effect and stays while hovered', async () => {
    const user = await setup('screen')
    // Panneau « Filtres » ouvert : un Échap de trop le fermerait.
    const filters = screen.getByTestId('timeline-sidebar-toggle')
    await user.click(filters)
    expect(filters).toHaveAttribute('aria-expanded', 'true')

    const opened = await hoverOpens(user, BAR)
    await user.hover(opened)
    await settle()
    expect(bubble(), 'le pointeur est sur la bulle').toBeInTheDocument()

    await user.keyboard('{Escape}')
    await waitFor(() => expect(bubble()).not.toBeInTheDocument())
    expect(filters, 'Échap ne ferme que la bulle').toHaveAttribute('aria-expanded', 'true')

    // Témoin : sans bulle, la même touche ferme bien le panneau.
    await user.keyboard('{Escape}')
    expect(filters).toHaveAttribute('aria-expanded', 'false')
  })

  it(
    'disappears on click, on scroll and stays closed during a pan, the click still opens the detail',
    async () => {
      const user = await setup()

      await hoverOpens(user, BAR)
      expect(screen.queryByTestId('timeline-drawer')).not.toBeInTheDocument()
      await user.click(pill(BAR))
      expect(screen.getByTestId('timeline-drawer')).toBeInTheDocument()
      await expectCloses('bulle au clic')
      await settle()
      expect(bubble(), 'aucune réouverture après le clic').not.toBeInTheDocument()
      await user.click(screen.getByTestId('timeline-drawer-close'))
      await settle()
      expect(bubble(), 'aucune réouverture, détail refermé').not.toBeInTheDocument()

      await hoverOpens(user, BAR)
      await scrollBurst(4)
      // Entre deux défilements, un autre événement arrive sous le pointeur.
      await user.hover(pill(PIN))
      expect(bubble(), 'autre événement survolé en défilant').not.toBeInTheDocument()
      await scrollBurst(4)
      await settle()
      expect(bubble(), 'aucune ouverture différée après le défilement').not.toBeInTheDocument()
      await user.unhover(pill(PIN))

      // Le geste fini, un survol rouvre la bulle.
      await hoverOpens(user, BAR)
      const before = scroller().scrollLeft
      fireMousePointer(pill(BAR), 'pointerdown', 600)
      for (const travelled of [40, 80, 120]) {
        fireMousePointer(pill(BAR), 'pointermove', 600 - travelled)
        await nextFrame()
        expect(scroller().scrollLeft, 'la frise suit la souris').toBe(before + travelled)
        expect(scroller()).toHaveAttribute('data-panning', 'true')
        if (travelled === 40) await expectCloses('bulle au début du glissement')
        expect(bubble(), 'bulle pendant le glissement').not.toBeInTheDocument()
      }
      // Souris immobile, bouton tenu : le défilement est fini, seul le glissement retient la bulle.
      await settle()
      crossWithButtonHeld(pill(BAR), pill(PIN), 480)
      await settle()
      expect(scroller(), 'bouton toujours enfoncé').toHaveAttribute('data-panning', 'true')
      expect(bubble(), 'autre événement survolé en glissant').not.toBeInTheDocument()
      fireMousePointer(pill(PIN), 'pointerup', 480)
      await settle()
      expect(bubble(), 'aucune ouverture différée après le glissement').not.toBeInTheDocument()

      await user.unhover(pill(BAR))
      await hoverOpens(user, BAR)
    },
    LONG_CASE_MS,
  )

  it(
    'does not open on touch pointer, tap opens the detail',
    async () => {
      const user = await setup()
      // Témoin : à la souris, la bulle de cet événement s'ouvre.
      await hoverOpens(user, BAR)
      await user.unhover(pill(BAR))
      await waitFor(() => expect(bubble()).not.toBeInTheDocument())

      expect(screen.queryByTestId('timeline-drawer')).not.toBeInTheDocument()
      await user.pointer({ keys: '[TouchA>]', target: pill(BAR) })
      await settle()
      expect(bubble(), 'bulle pendant l’appui du doigt').not.toBeInTheDocument()
      await user.pointer({ keys: '[/TouchA]', target: pill(BAR) })
      expect(screen.getByTestId('timeline-drawer')).toBeInTheDocument()
      await settle()
      expect(bubble(), 'bulle après l’appui du doigt').not.toBeInTheDocument()
    },
    LONG_CASE_MS,
  )
})
