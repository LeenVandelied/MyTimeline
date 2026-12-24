import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { FullCalendarEvent } from '@/types/event'
import type { Resource } from './lib'
import { LANE_TRACK_OFFSET_PX, TimelineView } from './TimelineView'

/**
 * #598 — Frise de bureau déplacée à la souris : seuil de 5 px, exclusions (titres, doigt,
 * stylet, autres boutons, barre de défilement) et vue d'ensemble.
 *
 * jsdom ne prouve ni la cible réelle du clic après capture du pointeur, ni le curseur
 * calculé : voir `e2e/timeline-pan.spec.ts`.
 */

vi.mock('next-intl', () => ({
  useTranslations: (namespace?: string) => (key: string, values?: Record<string, unknown>) => {
    const full = namespace ? `${namespace}.${key}` : key
    return values ? `${full} ${Object.values(values).join(' ')}` : full
  },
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

/** Défilement de départ : loin des deux bords du rail. */
const START_LEFT = 1000
/** Glissement franc vers la gauche, très au-delà du seuil de 5 px. */
const DRAG_PX = 120

beforeEach(() => {
  // Un vrai navigateur émet `scroll` après `scrollTo` : la vue d'ensemble en dépend.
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
  vi.restoreAllMocks()
})

interface PointerOptions {
  pointerType?: 'mouse' | 'touch' | 'pen'
  button?: number
  clientY?: number
}

/** `buttons` (masque des boutons tenus) pour chaque valeur de `button`. */
const HELD_BUTTONS: Record<number, number> = { 0: 1, 1: 4, 2: 2 }

/**
 * jsdom n'a pas de `PointerEvent` : `fireEvent.pointerDown` perdrait `pointerType`, `button`
 * et `clientX`, et les exclusions passeraient à vide. On les pose donc sur un `MouseEvent`.
 */
function firePointer(
  target: Element,
  type: 'pointerdown' | 'pointermove' | 'pointerup',
  clientX: number,
  { pointerType = 'mouse', button = 0, clientY = 100 }: PointerOptions = {},
): void {
  const event = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX,
    clientY,
    button: type === 'pointermove' ? -1 : button,
    buttons: type === 'pointerup' ? 0 : HELD_BUTTONS[button],
  })
  Object.defineProperties(event, {
    pointerType: { value: pointerType },
    pointerId: { value: 1 },
    isPrimary: { value: true },
  })
  expect(event).toMatchObject({
    pointerType,
    clientX,
    button: type === 'pointermove' ? -1 : button,
  })
  fireEvent(target, event)
}

/** Appuie en x = 600, tire vers la gauche en trois mouvements, puis relâche. */
function dragLeft(target: Element, options?: PointerOptions): { panningDuringDrag: boolean } {
  firePointer(target, 'pointerdown', 600, options)
  for (const travelled of [DRAG_PX / 3, (2 * DRAG_PX) / 3, DRAG_PX]) {
    firePointer(target, 'pointermove', 600 - travelled, options)
  }
  const panningDuringDrag = isPanning()
  firePointer(target, 'pointerup', 600 - DRAG_PX, options)
  return { panningDuringDrag }
}

function scroller(): HTMLElement {
  return screen.getByTestId('timeline-scroll')
}

function isPanning(): boolean {
  return scroller().getAttribute('data-panning') === 'true'
}

/** Fond de la frise : la rangée du produit, hors pastille et hors titre. */
function background(): HTMLElement {
  return screen.getByTestId('timeline-resource-row')
}

/** Laisse passer une image (synchro de défilement regroupée par rAF). */
async function nextFrame(): Promise<void> {
  await act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())))
}

async function setup(): Promise<void> {
  render(
    <TimelineView
      events={EVENTS}
      resources={RESOURCES}
      locale="fr-FR"
      today={new Date(2026, 6, 15)}
    />,
  )
  scroller().scrollLeft = START_LEFT
  fireEvent.scroll(scroller())
  await nextFrame()
}

/** Témoin positif : à la souris, le fond déplace la frise. */
function expectBackgroundMousePans(): void {
  const { panningDuringDrag } = dragLeft(background())
  expect(scroller().scrollLeft, 'la souris sur le fond doit déplacer la frise').toBe(
    START_LEFT + DRAG_PX,
  )
  expect(panningDuringDrag).toBe(true)
  expect(isPanning()).toBe(false)
}

describe('#598 TimelineView — déplacement à la souris', () => {
  it('pans the rail horizontally when the mouse drags the background', async () => {
    await setup()
    expect(isPanning()).toBe(false)

    firePointer(background(), 'pointerdown', 600)
    firePointer(background(), 'pointermove', 560)
    expect(scroller().scrollLeft).toBe(START_LEFT + 40)
    expect(isPanning()).toBe(true)
    firePointer(background(), 'pointermove', 480)
    expect(scroller().scrollLeft).toBe(START_LEFT + 120)

    firePointer(background(), 'pointerup', 480)
    expect(isPanning()).toBe(false)
    // Bouton relâché : la souris ne tire plus rien.
    firePointer(background(), 'pointermove', 300)
    expect(scroller().scrollLeft).toBe(START_LEFT + 120)
  })

  it('keeps the minimap viewport in sync after a pan', async () => {
    await setup()
    const viewportLeft = () =>
      parseFloat(screen.getByTestId('timeline-minimap-viewport').style.left)
    const rail = scroller().firstElementChild as HTMLElement
    const trackWidth = parseFloat(rail.style.width) - LANE_TRACK_OFFSET_PX
    const before = viewportLeft()
    // Prémisse : le repère part de la position de la frise, pas d'une borne.
    expect(before).toBeCloseTo(((START_LEFT - LANE_TRACK_OFFSET_PX) / trackWidth) * 100, 6)

    dragLeft(background())
    await nextFrame()

    expect(
      viewportLeft() - before,
      'le repère de la vue d’ensemble doit avancer d’autant',
    ).toBeCloseTo((DRAG_PX / trackWidth) * 100, 6)
  })

  it('opens the drawer on a click with a tiny pointer jitter and suppresses it beyond the threshold', async () => {
    await setup()
    const pill = screen.getByTestId('timeline-event')

    firePointer(pill, 'pointerdown', 600)
    firePointer(pill, 'pointermove', 597)
    expect(isPanning()).toBe(false)
    firePointer(pill, 'pointerup', 597)
    fireEvent.click(pill)
    expect(screen.getByTestId('timeline-drawer')).toBeInTheDocument()
    expect(scroller().scrollLeft).toBe(START_LEFT)

    fireEvent.click(screen.getByTestId('timeline-drawer-close'))
    expect(screen.queryByTestId('timeline-drawer')).not.toBeInTheDocument()

    // La frise suit le pointeur : le navigateur émet un clic sur la même pastille au relâchement.
    dragLeft(pill)
    fireEvent.click(pill)
    expect(scroller().scrollLeft, 'le glissement franc doit déplacer la frise').toBe(
      START_LEFT + DRAG_PX,
    )
    expect(screen.queryByTestId('timeline-drawer')).not.toBeInTheDocument()
  })

  it('never starts a pan from a category or product header which still toggles', async () => {
    await setup()
    // Cibles réelles d'un appui : le contenu des titres, pas les boutons eux-mêmes.
    const headers = [
      { head: 'timeline-group-head', target: 'timeline-group-cell' },
      { head: 'timeline-resource-head', target: 'timeline-resource-title' },
    ]
    for (const { head, target } of headers) {
      const { panningDuringDrag } = dragLeft(screen.getByTestId(target))
      expect(panningDuringDrag, head).toBe(false)
      expect(scroller().scrollLeft, head).toBe(START_LEFT)

      expect(screen.getByTestId(head)).toHaveAttribute('aria-expanded', 'true')
      fireEvent.click(screen.getByTestId(target))
      expect(screen.getByTestId(head)).toHaveAttribute('aria-expanded', 'false')
      fireEvent.click(screen.getByTestId(target))
      expect(screen.getByTestId(head)).toHaveAttribute('aria-expanded', 'true')
    }

    expectBackgroundMousePans()
  })

  it('ignores touch and pen pointers', async () => {
    await setup()
    for (const pointerType of ['touch', 'pen'] as const) {
      const { panningDuringDrag } = dragLeft(background(), { pointerType })
      expect(panningDuringDrag, pointerType).toBe(false)
      expect(scroller().scrollLeft, pointerType).toBe(START_LEFT)
    }

    expectBackgroundMousePans()
  })

  it('ignores secondary buttons and the native scrollbar', async () => {
    await setup()
    const el = scroller()
    // jsdom n'a pas de mise en page : 400 px utiles, puis 15 px de barre de défilement.
    Object.defineProperties(el, {
      clientHeight: { configurable: true, value: 400 },
      offsetHeight: { configurable: true, value: 415 },
    })
    vi.spyOn(el, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 1200, 415))

    const gestures: Array<[string, Element, PointerOptions]> = [
      ['bouton droit', background(), { button: 2 }],
      ['molette enfoncée', background(), { button: 1 }],
      ['barre de défilement', el, { clientY: 407 }],
    ]
    for (const [label, target, options] of gestures) {
      const { panningDuringDrag } = dragLeft(target, options)
      expect(panningDuringDrag, label).toBe(false)
      expect(el.scrollLeft, label).toBe(START_LEFT)
    }

    expectBackgroundMousePans()
  })
})
