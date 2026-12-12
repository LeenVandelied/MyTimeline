import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { FullCalendarEvent } from '@/types/event'
import type { Resource } from './lib'
import { LANE_TRACK_OFFSET_PX, TimelineView } from './TimelineView'
import { TimelineResponsive } from './TimelineResponsive'
import { MOBILE_LANE_TRACK_OFFSET_PX } from './useTimelineMobileState'
import { addDays, computeRange, DESKTOP_RANGE_PAD_DAYS, daysBetween } from './zoom'

/**
 * #824 — Complément du fichier voisin `TimelineView.visible-range.test.tsx` : défilement inférieur
 * à la gouttière de l'en-tête fixe. Les jours visibles commencent alors à `scrollLeft / échelle`
 * (le défilement n'est pas borné par la gouttière). Montage et aides identiques.
 *
 * La frise annonce à son parent la période qu'elle montre à l'écran (fiche produit :
 * plage « du … au … » au-dessus de la frise).
 *
 * jsdom ne fait pas de layout : `clientWidth` vaut 0. On le simule (largeur de la zone
 * défilante) et on pilote `scrollLeft` à la main, comme les autres tests de la frise. Les
 * jours attendus sont dérivés du DOM (largeur du rail), jamais codés en dur.
 */

vi.mock('next-intl', () => ({
  useTranslations: (namespace?: string) => (key: string) =>
    namespace ? `${namespace}.${key}` : key,
}))

const TODAY = new Date(2026, 6, 15)
const CLIENT_WIDTH_PX = 900

// Plus de deux ans d'événements : la fenêtre visible n'en couvre qu'une petite partie.
const EVENTS: FullCalendarEvent[] = [
  {
    id: 'e1',
    title: 'Contrôle initial',
    start: '2024-03-05',
    end: '2024-03-05',
    allDay: true,
    resourceId: 'p1',
    color: '#3B62D4',
    extendedProps: { productId: 'p1', productName: 'Lait bio', category: 'Frais', type: 'single' },
  },
  {
    id: 'e2',
    title: 'Dernière échéance',
    start: '2026-06-18',
    end: '2026-06-20',
    allDay: true,
    resourceId: 'p1',
    color: '#4FA459',
    extendedProps: {
      productId: 'p1',
      productName: 'Lait bio',
      category: 'Frais',
      type: 'duration',
    },
  },
]

const RESOURCES: Resource[] = [{ id: 'p1', title: 'Lait bio', category: 'Frais' }]

const { rangeStart, totalDays } = computeRange(EVENTS, TODAY, DESKTOP_RANGE_PAD_DAYS)
// La frise téléphone garde la marge par défaut de 30 jours (#806).
const MOBILE_RANGE = computeRange(EVENTS, TODAY)

/** Étendue de la frise qui porte la gouttière `offsetPx` (ordinateur ou téléphone). */
function rangeOf(offsetPx: number): { rangeStart: Date; totalDays: number } {
  return offsetPx === MOBILE_LANE_TRACK_OFFSET_PX ? MOBILE_RANGE : { rangeStart, totalDays }
}

type Range = { from: Date; to: Date }

const originalClientWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth')

beforeEach(() => {
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
    configurable: true,
    get: () => CLIENT_WIDTH_PX,
  })
})

afterEach(() => {
  if (originalClientWidth) {
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', originalClientWidth)
  } else {
    Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth')
  }
})

/** Laisse passer une image (rAF de la synchro de défilement). */
async function nextFrame(): Promise<void> {
  await act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())))
}

function scroller(): HTMLElement {
  return screen.getByTestId('timeline-scroll')
}

/** Échelle peinte : largeur du rail moins la gouttière, rapportée à l'étendue. */
function pxPerDay(offsetPx: number): number {
  const rail = scroller().firstElementChild as HTMLElement
  return (parseFloat(rail.style.width) - offsetPx) / rangeOf(offsetPx).totalDays
}

function lastRange(spy: ReturnType<typeof vi.fn>): Range {
  const call = spy.mock.calls.at(-1)
  expect(call).toBeDefined()
  return call![0] as Range
}

/** Pose le défilement brut (en pixels), sans passer par un jour de piste. */
async function scrollToPx(scrollLeft: number): Promise<void> {
  const el = scroller()
  el.scrollLeft = scrollLeft
  fireEvent.scroll(el)
  await nextFrame()
}

/**
 * Premier et dernier jour visibles à droite de l'en-tête de ligne fixe (largeur `offsetPx`) :
 * l'en-tête cache les `offsetPx` premiers pixels de la zone défilante, donc la piste visible
 * va de `scrollLeft` à `scrollLeft + clientWidth - offsetPx`, en pixels de piste.
 */
function visibleTrackDays(offsetPx: number): Range {
  const scale = pxPerDay(offsetPx)
  const { scrollLeft } = scroller()
  return {
    from: addDays(rangeOf(offsetPx).rangeStart, Math.floor(scrollLeft / scale)),
    to: addDays(
      rangeOf(offsetPx).rangeStart,
      Math.floor((scrollLeft + CLIENT_WIDTH_PX - offsetPx) / scale),
    ),
  }
}

const SCROLLS_BELOW_GUTTER_PX = [0, 60]

describe('#824 TimelineView — défilement inférieur à la gouttière', () => {
  it.each(SCROLLS_BELOW_GUTTER_PX)(
    'startsAtScrollLeftBelowGutter : bureau, scrollLeft %i px',
    async (scrollLeft) => {
      const onVisibleRangeChange = vi.fn()
      render(
        <TimelineView
          events={EVENTS}
          resources={RESOURCES}
          locale="fr-FR"
          today={TODAY}
          onVisibleRangeChange={onVisibleRangeChange}
        />,
      )
      await nextFrame()

      await scrollToPx(scrollLeft)
      const announced = lastRange(onVisibleRangeChange)
      const expected = visibleTrackDays(LANE_TRACK_OFFSET_PX)
      expect(Math.abs(daysBetween(expected.from, announced.from))).toBeLessThanOrEqual(1)
      expect(Math.abs(daysBetween(expected.to, announced.to))).toBeLessThanOrEqual(1)
    },
  )
})

/** `matchMedia` figé sur une orientation (la rotation elle-même est couverte par #328). */
function mockOrientation(orientation: 'portrait' | 'landscape') {
  const original = window.matchMedia
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes(orientation),
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }))
  return () => {
    window.matchMedia = original
  }
}

describe('#824 TimelineResponsive — défilement inférieur à la gouttière', () => {
  let restore: (() => void) | null = null
  afterEach(() => {
    restore?.()
    restore = null
  })

  it.each(
    (['portrait', 'landscape'] as const).flatMap((o) =>
      SCROLLS_BELOW_GUTTER_PX.map((px) => [o, px] as const),
    ),
  )(
    'startsAtScrollLeftBelowGutter : mobile %s, scrollLeft %i px',
    async (orientation, scrollLeft) => {
      restore = mockOrientation(orientation)
      const onVisibleRangeChange = vi.fn()
      render(
        <TimelineResponsive
          events={EVENTS}
          resources={RESOURCES}
          locale="fr-FR"
          today={TODAY}
          onVisibleRangeChange={onVisibleRangeChange}
        />,
      )
      await nextFrame()

      await scrollToPx(scrollLeft)
      const announced = lastRange(onVisibleRangeChange)
      const expected = visibleTrackDays(MOBILE_LANE_TRACK_OFFSET_PX)
      expect(Math.abs(daysBetween(expected.from, announced.from))).toBeLessThanOrEqual(1)
      expect(Math.abs(daysBetween(expected.to, announced.to))).toBeLessThanOrEqual(1)
    },
  )
})
