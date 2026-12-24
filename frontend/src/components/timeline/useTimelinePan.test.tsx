import { useRef } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useTimelinePan } from './useTimelinePan'

/**
 * #598 — Cas limites du geste, sur un conteneur minimal. Le comportement dans la frise est
 * dans `TimelineView.pan.test.tsx`, le vrai navigateur dans `e2e/timeline-pan.spec.ts`.
 */

const START_LEFT = 1000
const onItemClick = vi.fn()

function Host() {
  const scrollRef = useRef<HTMLDivElement>(null)
  useTimelinePan(scrollRef)
  return (
    <div ref={scrollRef} data-testid="scroll">
      <button type="button" data-testid="item" onClick={onItemClick} />
    </div>
  )
}

beforeEach(() => {
  onItemClick.mockClear()
  // `scrollLeft` s'arrondit au pixel dans un navigateur à l'échelle 1.
  vi.spyOn(Element.prototype, 'scrollTo').mockImplementation(function (
    this: Element,
    ...args: unknown[]
  ) {
    this.scrollLeft = Math.round((args[0] as ScrollToOptions).left ?? 0)
  })
})

afterEach(() => {
  vi.restoreAllMocks()
})

type PointerType =
  | 'pointerdown'
  | 'pointermove'
  | 'pointerup'
  | 'pointercancel'
  | 'lostpointercapture'

/** jsdom n'a pas de `PointerEvent` : ses champs sont posés sur un `MouseEvent`. */
function firePointer(
  target: Element | Window,
  type: PointerType,
  clientX: number,
  { clientY = 100, buttons = type === 'pointerup' ? 0 : 1 } = {},
): void {
  const event = new MouseEvent(type, { bubbles: true, clientX, clientY, button: 0, buttons })
  Object.defineProperties(event, { pointerType: { value: 'mouse' }, pointerId: { value: 1 } })
  fireEvent(target, event)
}

function setup() {
  const { unmount } = render(<Host />)
  const scroll = screen.getByTestId('scroll')
  scroll.scrollLeft = START_LEFT
  return { scroll, item: screen.getByTestId('item'), unmount }
}

/** Appuie en x = 600 et tire de 100 px vers la gauche, bouton toujours tenu. */
function startPan(scroll: Element, item: Element): void {
  firePointer(item, 'pointerdown', 600)
  firePointer(item, 'pointermove', 500)
  expect(scroll).toHaveAttribute('data-panning', 'true')
}

/** Laisse finir la tâche courante, minuteries à 0 ms comprises. */
function nextTask(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 5))
}

/** Géométrie absente de jsdom : boîte de 400 px de haut, barre comprise. */
function layout(scroll: HTMLElement, { scrollWidth = 5000, clientHeight = 400 } = {}): void {
  Object.defineProperties(scroll, {
    clientWidth: { value: 1200 },
    scrollWidth: { value: scrollWidth },
    clientHeight: { value: clientHeight },
    offsetHeight: { value: 400 },
  })
  vi.spyOn(scroll, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 1200, 400))
}

/** Vrai si un appui à cette hauteur, suivi d'un glissement franc, déplace la frise. */
function pansFrom(scroll: HTMLElement, target: Element, clientY: number): boolean {
  const before = scroll.scrollLeft
  firePointer(target, 'pointerdown', 600, { clientY })
  firePointer(target, 'pointermove', 500, { clientY })
  firePointer(target, 'pointerup', 500, { clientY })
  return scroll.scrollLeft !== before
}

describe('#598 useTimelinePan — cas limites', () => {
  it('counts the threshold pixels on a slow start', () => {
    const { scroll, item } = setup()
    firePointer(item, 'pointerdown', 600)
    for (let step = 1; step <= 100; step += 1) {
      firePointer(item, 'pointermove', 600 - step * 0.4)
    }
    expect(scroll.scrollLeft).toBe(START_LEFT + 40)
  })

  it('swallows the click that follows a pan only once', () => {
    const { scroll, item } = setup()
    startPan(scroll, item)
    firePointer(item, 'pointerup', 500)
    fireEvent.click(item)
    expect(onItemClick).not.toHaveBeenCalled()
    fireEvent.click(item)
    expect(onItemClick).toHaveBeenCalledTimes(1)
  })

  it('lets a keyboard click through right after a pan released without a click', async () => {
    const { scroll, item } = setup()
    startPan(scroll, item)
    firePointer(window, 'pointerup', 500)
    await nextTask()
    // Entrée ou Espace : le navigateur émet un clic sans appui.
    fireEvent.click(item, { detail: 0 })
    expect(onItemClick).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['pointer cancel', 'pointercancel'],
    ['lost capture', 'lostpointercapture'],
  ] as const)('goes back to rest on %s without swallowing a click', (_label, type) => {
    const { scroll, item } = setup()
    startPan(scroll, item)
    firePointer(scroll, type, 500)
    expect(scroll).not.toHaveAttribute('data-panning')
    firePointer(item, 'pointermove', 300)
    expect(scroll.scrollLeft).toBe(START_LEFT + 100)
    fireEvent.click(item)
    expect(onItemClick).toHaveBeenCalledTimes(1)
  })

  it('stops when the button was released outside the window', () => {
    const { scroll, item } = setup()
    startPan(scroll, item)
    firePointer(item, 'pointermove', 400, { buttons: 0 })
    expect(scroll).not.toHaveAttribute('data-panning')
    firePointer(item, 'pointermove', 300)
    expect(scroll.scrollLeft).toBe(START_LEFT + 100)
  })

  it('cleans up when unmounted during a pan', () => {
    const { scroll, item, unmount } = setup()
    startPan(scroll, item)
    const offScroll = vi.spyOn(scroll, 'removeEventListener')
    const offWindow = vi.spyOn(window, 'removeEventListener')
    unmount()
    expect(scroll).not.toHaveAttribute('data-panning')
    // Écouteurs contrôlés un à un : un seul oublié ne se verrait pas en rejouant un geste.
    expect(offScroll.mock.calls.map(([type]) => type).sort()).toEqual([
      'click',
      'lostpointercapture',
      'pointerdown',
    ])
    expect(offWindow.mock.calls.map(([type]) => type)).toEqual(
      expect.arrayContaining(['pointermove', 'pointerup', 'pointercancel']),
    )
  })

  it('leaves an overlay scrollbar alone and pans from everywhere else', () => {
    const { scroll, item } = setup()
    layout(scroll)
    expect(pansFrom(scroll, scroll, 395), 'barre superposée').toBe(false)
    expect(pansFrom(scroll, scroll, 380), 'fond du conteneur, au-dessus de la barre').toBe(true)
    expect(pansFrom(scroll, item, 395), 'contenu de la frise, tout en bas').toBe(true)
  })

  it('does not reserve an overlay band when a classic scrollbar takes height', () => {
    const { scroll } = setup()
    layout(scroll, { clientHeight: 390 })
    expect(pansFrom(scroll, scroll, 395), 'barre classique').toBe(false)
    expect(pansFrom(scroll, scroll, 387), 'juste au-dessus de la barre classique').toBe(true)
  })

  it('does not reserve an overlay band when nothing overflows', () => {
    const { scroll } = setup()
    layout(scroll, { scrollWidth: 1200 })
    expect(pansFrom(scroll, scroll, 395)).toBe(true)
  })
})
