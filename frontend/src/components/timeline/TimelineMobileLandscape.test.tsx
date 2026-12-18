import { render, screen, waitFor, act, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi, afterEach } from 'vitest'
import type { FullCalendarEvent } from '@/types/event'
import type { Resource } from './lib'
import { TimelineMobileLandscape } from './TimelineMobileLandscape'
import { MOBILE_LANE_TRACK_OFFSET_PX } from './useTimelineMobileState'
import { PIN_HALF_WIDTH_PX } from './zoom'
import { TimelineResponsive } from './TimelineResponsive'

/**
 * #64 — Tests vue mobile PAYSAGE + transition portrait ↔ paysage sans perte
 * d'état (jsdom). next-intl mocké → assertions locale-agnostiques sur les clés.
 * Couvre : rendu paysage + lanes denses, drawer latéral (PAS bottom sheet),
 * minimap masquable (forcée hauteur + toggle), gestes (long-press/pinch/⋯) parité
 * portrait, data-testid E2E préservés (#163), et le SWITCH d'orientation qui
 * conserve zoom + événement sélectionné (état hissé dans TimelineResponsive).
 */

vi.mock('next-intl', () => ({
  useTranslations: (namespace?: string) => (key: string) =>
    namespace ? `${namespace}.${key}` : key,
}))

const EVENTS: FullCalendarEvent[] = [
  {
    id: 'e1',
    title: 'Péremption lait longue durée à tronquer',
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
  {
    id: 'e2',
    title: 'Livraison pain',
    start: '2026-07-20',
    end: '2026-07-20',
    allDay: true,
    resourceId: 'p2',
    color: '#4FA459',
    extendedProps: {
      productId: 'p2',
      productName: 'Pain',
      category: 'Boulangerie',
      type: 'single',
    },
  },
]

const RESOURCES: Resource[] = [
  { id: 'p1', title: 'Lait bio', category: 'Frais' },
  { id: 'p2', title: 'Pain', category: 'Boulangerie' },
]

/**
 * Mock matchMedia paramétrable par prédicat sur la query. Permet de simuler
 * `orientation: landscape` + seuils de hauteur (le mock global renvoie
 * `matches:false`). Le matcher est MUTABLE (`controller.setMatcher`) et
 * `controller.rotate()` ré-évalue toutes les MediaQueryList vivantes puis émet
 * l'événement `change` sur celles qui ont changé — c'est ainsi que
 * `useMediaQuery` (listener `change`) apprend une rotation SANS remontage de
 * l'arbre (indispensable pour tester la transition sans perte d'état).
 */
interface MatchMediaController {
  setMatcher: (m: (query: string) => boolean) => void
  rotate: (m: (query: string) => boolean) => void
  restore: () => void
}

function mockMatchMedia(initial: (query: string) => boolean): MatchMediaController {
  const original = window.matchMedia
  let matcher = initial
  const lists: Array<{
    query: string
    matches: boolean
    listeners: Set<(e: MediaQueryListEvent) => void>
  }> = []

  window.matchMedia = vi.fn().mockImplementation((query: string) => {
    const entry = {
      query,
      matches: matcher(query),
      listeners: new Set<(e: MediaQueryListEvent) => void>(),
    }
    lists.push(entry)
    return {
      get matches() {
        return entry.matches
      },
      media: query,
      onchange: null,
      addEventListener: (_: string, cb: (e: MediaQueryListEvent) => void) =>
        entry.listeners.add(cb),
      removeEventListener: (_: string, cb: (e: MediaQueryListEvent) => void) =>
        entry.listeners.delete(cb),
      addListener: (cb: (e: MediaQueryListEvent) => void) => entry.listeners.add(cb),
      removeListener: (cb: (e: MediaQueryListEvent) => void) => entry.listeners.delete(cb),
      dispatchEvent: vi.fn(),
    }
  })

  const reevaluate = () => {
    for (const entry of lists) {
      const next = matcher(entry.query)
      if (next !== entry.matches) {
        entry.matches = next
        const ev = { matches: next, media: entry.query } as MediaQueryListEvent
        entry.listeners.forEach((cb) => cb(ev))
      }
    }
  }

  return {
    setMatcher(m) {
      matcher = m
    },
    rotate(m) {
      matcher = m
      act(() => {
        reevaluate()
      })
    },
    restore() {
      window.matchMedia = original
    },
  }
}

function renderLandscape(
  props: Partial<React.ComponentProps<typeof TimelineMobileLandscape>> = {},
) {
  return render(
    <TimelineMobileLandscape
      events={EVENTS}
      resources={RESOURCES}
      locale="fr-FR"
      today={new Date(2026, 6, 15)}
      {...props}
    />,
  )
}

describe('TimelineMobileLandscape', () => {
  it('rend la variante paysage (lanes denses) + events + règle', () => {
    renderLandscape()
    const root = screen.getByTestId('timeline-mobile-landscape')
    expect(root).toBeInTheDocument()
    expect(root).toHaveClass('mt-tlm--landscape')
    expect(screen.getByTestId('timeline-ruler')).toBeInTheDocument()
    expect(screen.getAllByTestId('timeline-event')).toHaveLength(2)
  })

  it('#594 — paysage : le ponctuel est un PIN centré sur sa date, la durée reste une barre', () => {
    renderLandscape()
    const [bar, pin] = screen.getAllByTestId('timeline-event')
    expect(bar).toHaveAttribute('data-event-kind', 'duration')
    expect(bar.querySelector('.mt-evt-pin')).toBeNull()
    expect(pin).toHaveAttribute('data-event-kind', 'single')
    expect(pin).toHaveClass('mt-tlm__evt--pin')
    expect(pin.style.width).toBe('')
    expect(pin.style.background).toBe('')
    expect(pin.querySelector('.mt-evt-pin__label')).toHaveTextContent('Livraison pain')
    // Même géométrie que le portrait (état partagé) : 40 j × 12 px − 5 = 475.
    expect((pin.closest('.mt-tlm__evt-wrap') as HTMLElement).style.left).toBe('475px')
  })

  it('paysage : aucun `⋯` (barre ni pin) ne porte d’encre inline — fond de lane', () => {
    renderLandscape()
    const [bar] = screen.getAllByTestId('timeline-event')
    // La barre garde son encre calculée sur sa couleur, pas les `⋯`.
    expect(bar.style.color).not.toBe('')
    const mores = screen.getAllByTestId('timeline-event-more')
    expect(mores).toHaveLength(2)
    for (const more of mores) {
      expect(more.style.color).toBe('')
      expect(more.getAttribute('style')).toBeNull()
    }
  })

  it('préserve data-testid + data-event-title en paysage (dépendance E2E #163)', () => {
    renderLandscape()
    const events = screen.getAllByTestId('timeline-event')
    expect(events[0]).toHaveAttribute('data-event-title', 'Péremption lait longue durée à tronquer')
    expect(events[0]).toHaveTextContent('Péremption lait longue durée à tronquer')
  })

  // #230 — troisième surface de frise. Prouvé par un RENDU (PIT-S54-002 : un grep de
  // classe n'atteste ni usage ni montage).
  it('#230 — un event archivé est rendu GRISÉ en paysage (BR-EVE-011/013)', () => {
    renderLandscape({
      events: [
        { ...EVENTS[0], extendedProps: { ...EVENTS[0].extendedProps, archived: true } },
        EVENTS[1],
      ],
    })
    const events = screen.getAllByTestId('timeline-event')
    expect(events).toHaveLength(2)
    expect(events[0]).toHaveAttribute('data-archived', 'true')
    expect(events[0]).toHaveClass('mt-tlm__evt--archived')
    expect(events[0]).not.toHaveClass('mt-evt--archived')
    expect(events[1]).not.toHaveAttribute('data-archived')
  })

  // #1069 — le grisage d'une durée archivée passe par un conteneur de la barre (sa zone
  // tactile n'est pas rognée) ; un pin archivé et une durée active n'en ont pas.
  it('#1069 — seule une durée archivée est enveloppée du conteneur de grisage', () => {
    renderLandscape({
      events: [
        {
          ...EVENTS[0],
          extendedProps: { ...EVENTS[0].extendedProps, type: 'duration', archived: true },
        },
        {
          ...EVENTS[1],
          extendedProps: { ...EVENTS[1].extendedProps, type: 'single', archived: true },
        },
        {
          ...EVENTS[0],
          id: 'evt-active-duration',
          extendedProps: { ...EVENTS[0].extendedProps, type: 'duration', archived: false },
        },
      ],
    })
    const [archivedBar, archivedPin, activeBar] = screen.getAllByTestId('timeline-event')
    expect(archivedBar.parentElement).toHaveClass('mt-tlm__evt-grey')
    expect(archivedBar.parentElement?.parentElement).toHaveClass('mt-tlm__evt-wrap')
    expect(archivedPin.parentElement).not.toHaveClass('mt-tlm__evt-grey')
    expect(activeBar.parentElement).not.toHaveClass('mt-tlm__evt-grey')
    // Le `⋯` reste frère du conteneur, donc hors du grisage.
    expect(screen.getAllByTestId('timeline-event-more')[0].parentElement).toBe(
      archivedBar.parentElement?.parentElement,
    )
  })

  it('ouvre un DRAWER LATÉRAL (pas de bottom sheet) au tap, fermable via close', async () => {
    const user = userEvent.setup()
    renderLandscape()
    expect(screen.queryByTestId('timeline-landscape-drawer')).not.toBeInTheDocument()
    // Pas de bottom sheet portrait présent dans cette variante.
    expect(screen.queryByTestId('timeline-sheet')).not.toBeInTheDocument()
    await user.click(screen.getAllByTestId('timeline-event')[0])
    const drawer = await screen.findByTestId('timeline-landscape-drawer')
    expect(drawer).toHaveAttribute('role', 'dialog')
    expect(drawer).toHaveAttribute('aria-modal', 'true')
    expect(drawer).toHaveTextContent('Lait bio')
    await user.click(screen.getByTestId('timeline-landscape-drawer-close'))
    await waitFor(() =>
      expect(screen.queryByTestId('timeline-landscape-drawer')).not.toBeInTheDocument(),
    )
  })

  it('ferme le drawer latéral via Escape', async () => {
    const user = userEvent.setup()
    renderLandscape()
    await user.click(screen.getAllByTestId('timeline-event')[0])
    await screen.findByTestId('timeline-landscape-drawer')
    await user.keyboard('{Escape}')
    await waitFor(() =>
      expect(screen.queryByTestId('timeline-landscape-drawer')).not.toBeInTheDocument(),
    )
  })

  it('le bouton ⋯ ouvre le MÊME action sheet qu’en portrait', async () => {
    const user = userEvent.setup()
    renderLandscape()
    await user.click(screen.getAllByTestId('timeline-event-more')[0])
    const sheet = await screen.findByTestId('timeline-actionsheet')
    expect(sheet).toHaveAttribute('role', 'dialog')
    expect(screen.getByTestId('timeline-actionsheet-edit')).toBeInTheDocument()
    // Le tap sur ⋯ n'ouvre PAS le drawer détail.
    expect(screen.queryByTestId('timeline-landscape-drawer')).not.toBeInTheDocument()
  })

  it('le long-press ouvre l’action sheet (parité portrait)', () => {
    vi.useFakeTimers()
    try {
      renderLandscape()
      const evt = screen.getAllByTestId('timeline-event')[0]
      act(() => {
        fireEvent.pointerDown(evt, { clientX: 10, clientY: 10 })
      })
      act(() => {
        vi.advanceTimersByTime(300)
      })
      expect(screen.queryByTestId('timeline-actionsheet')).not.toBeInTheDocument()
      act(() => {
        vi.advanceTimersByTime(300)
      })
      expect(screen.getByTestId('timeline-actionsheet')).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('le pinch-zoom change le niveau (parité portrait)', () => {
    renderLandscape()
    const scroll = screen.getByTestId('timeline-scroll')
    const level = screen.getByTestId('timeline-zoom-level')
    const before = level.textContent
    const dispatch = (type: string, pointerId: number, clientX: number) => {
      const ev = new Event(type, { bubbles: true })
      Object.assign(ev, { pointerId, clientX, clientY: 100 })
      scroll.dispatchEvent(ev)
    }
    act(() => {
      dispatch('pointerdown', 1, 100)
      dispatch('pointerdown', 2, 150)
      dispatch('pointermove', 2, 220)
    })
    expect(level.textContent).not.toBe(before)
  })

  it('minimap masquable : toggle utilisateur cache/affiche la minimap', async () => {
    const user = userEvent.setup()
    renderLandscape()
    expect(screen.getByTestId('timeline-minimap')).toBeInTheDocument()
    const toggle = screen.getByTestId('timeline-minimap-toggle')
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    expect(screen.queryByTestId('timeline-minimap')).not.toBeInTheDocument()
    await user.click(toggle)
    expect(screen.getByTestId('timeline-minimap')).toBeInTheDocument()
  })

  it('minimap masquée d’office + toggle neutralisé si hauteur < seuil', () => {
    renderLandscape({ minimapForcedHidden: true })
    expect(screen.queryByTestId('timeline-minimap')).not.toBeInTheDocument()
    const toggle = screen.getByTestId('timeline-minimap-toggle')
    expect(toggle).toBeDisabled()
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
  })
})

describe('TimelineResponsive — orientation switch (transition sans perte d’état)', () => {
  afterEach(() => {
    // Chaque test restaure lui-même matchMedia via le teardown renvoyé.
  })

  it('rend la variante paysage quand orientation:landscape + hauteur basse', () => {
    const mm = mockMatchMedia((q) => q.includes('landscape') && q.includes('max-height: 600px'))
    try {
      render(
        <TimelineResponsive
          events={EVENTS}
          resources={RESOURCES}
          locale="fr-FR"
          today={new Date(2026, 6, 15)}
        />,
      )
      expect(screen.getByTestId('timeline-mobile-landscape')).toBeInTheDocument()
      expect(screen.queryByTestId('timeline-mobile-portrait')).not.toBeInTheDocument()
      expect(screen.queryByTestId('timeline-view')).not.toBeInTheDocument()
    } finally {
      mm.restore()
    }
  })

  it('paysage + max-height:400px → minimap masquée d’office', () => {
    const mm = mockMatchMedia(
      (q) =>
        (q.includes('landscape') && q.includes('max-height: 600px')) ||
        q.includes('max-height: 400px'),
    )
    try {
      render(
        <TimelineResponsive
          events={EVENTS}
          resources={RESOURCES}
          locale="fr-FR"
          today={new Date(2026, 6, 15)}
        />,
      )
      expect(screen.getByTestId('timeline-mobile-landscape')).toBeInTheDocument()
      expect(screen.queryByTestId('timeline-minimap')).not.toBeInTheDocument()
      expect(screen.getByTestId('timeline-minimap-toggle')).toBeDisabled()
    } finally {
      mm.restore()
    }
  })

  it('desktop par défaut (matchMedia:false) — non-régression', () => {
    render(
      <TimelineResponsive
        events={EVENTS}
        resources={RESOURCES}
        locale="fr-FR"
        today={new Date(2026, 6, 15)}
      />,
    )
    expect(screen.getByTestId('timeline-view')).toBeInTheDocument()
    expect(screen.queryByTestId('timeline-mobile-landscape')).not.toBeInTheDocument()
    expect(screen.queryByTestId('timeline-mobile-portrait')).not.toBeInTheDocument()
  })

  const PORTRAIT = (q: string) => q.includes('portrait')
  const LANDSCAPE = (q: string) => q.includes('landscape') && q.includes('max-height: 600px')

  it('rotation portrait → paysage : conserve le zoom ET l’événement sélectionné', async () => {
    const user = userEvent.setup()
    const mm = mockMatchMedia(PORTRAIT)
    try {
      // 1) Portrait : on zoome puis on ouvre un événement (bottom sheet).
      render(
        <TimelineResponsive
          events={EVENTS}
          resources={RESOURCES}
          locale="fr-FR"
          today={new Date(2026, 6, 15)}
        />,
      )
      expect(screen.getByTestId('timeline-mobile-portrait')).toBeInTheDocument()
      const zoomBefore = screen.getByTestId('timeline-zoom-level').textContent
      await user.click(screen.getByTestId('timeline-zoom-in'))
      const zoomAfter = screen.getByTestId('timeline-zoom-level').textContent
      expect(zoomAfter).not.toBe(zoomBefore)
      await user.click(screen.getAllByTestId('timeline-event')[0])
      expect(await screen.findByTestId('timeline-sheet')).toHaveTextContent('Lait bio')

      // 2) Rotation → paysage SANS remontage : l'état hissé dans
      //    TimelineResponsive persiste → zoom et sélection conservés.
      mm.rotate(LANDSCAPE)
      expect(screen.getByTestId('timeline-mobile-landscape')).toBeInTheDocument()
      // Zoom CONSERVÉ.
      expect(screen.getByTestId('timeline-zoom-level').textContent).toBe(zoomAfter)
      // Sélection CONSERVÉE : le drawer latéral affiche le même event ; le bottom
      // sheet portrait a disparu.
      expect(screen.getByTestId('timeline-landscape-drawer')).toHaveTextContent('Lait bio')
      expect(screen.queryByTestId('timeline-sheet')).not.toBeInTheDocument()
    } finally {
      mm.restore()
    }
  })

  it('rotation paysage → portrait : ferme le drawer, rouvre le bottom sheet', async () => {
    const user = userEvent.setup()
    const mm = mockMatchMedia(LANDSCAPE)
    try {
      render(
        <TimelineResponsive
          events={EVENTS}
          resources={RESOURCES}
          locale="fr-FR"
          today={new Date(2026, 6, 15)}
        />,
      )
      await user.click(screen.getAllByTestId('timeline-event')[0])
      expect(await screen.findByTestId('timeline-landscape-drawer')).toHaveTextContent('Lait bio')

      // Rotation → portrait : drawer latéral fermé (variante démontée), bottom
      // sheet réaffiche l'event sélectionné (état conservé).
      mm.rotate(PORTRAIT)
      expect(screen.getByTestId('timeline-mobile-portrait')).toBeInTheDocument()
      expect(screen.queryByTestId('timeline-landscape-drawer')).not.toBeInTheDocument()
      expect(screen.getByTestId('timeline-sheet')).toHaveTextContent('Lait bio')
    } finally {
      mm.restore()
    }
  })
})

/**
 * #596 — rang (`aria-posinset`) → zébrée ?, par catégorie (liste `role="list"`).
 * Sans layout (jsdom), seule la PARITÉ posée par le composant est vérifiable ici ; la
 * couleur résolue et la stabilité sous virtualisation réelle vivent dans
 * `e2e/sprint-105-lane-zebra.spec.ts`.
 */
function zebraByCategory(container: HTMLElement, altClass: string) {
  const out: Record<string, Array<[number, boolean]>> = {}
  for (const list of Array.from(container.querySelectorAll('[data-testid="timeline-lane-list"]'))) {
    out[list.getAttribute('aria-label') ?? ''] = Array.from(
      list.querySelectorAll('[data-testid="timeline-resource-row"]'),
    ).map((row) => [Number(row.getAttribute('aria-posinset')), row.classList.contains(altClass)])
  }
  return out
}

describe('#596 — zébrures de lanes (paysage)', () => {
  it('une lane sur deux par catégorie porte `mt-tlm__lane--alt`', () => {
    const { container } = render(
      <TimelineMobileLandscape
        events={[]}
        resources={[
          { id: 'z1', title: 'Zèbre 1', category: 'Frais' },
          { id: 'z2', title: 'Zèbre 2', category: 'Frais' },
          { id: 'z3', title: 'Zèbre 3', category: 'Frais' },
          { id: 'z4', title: 'Zèbre 4', category: 'Boulangerie' },
          { id: 'z5', title: 'Zèbre 5', category: 'Boulangerie' },
        ]}
        locale="fr-FR"
        today={new Date(2026, 6, 15)}
      />,
    )
    const zebra = zebraByCategory(container, 'mt-tlm__lane--alt')
    expect(zebra).toEqual({
      Frais: [
        [1, false],
        [2, true],
        [3, false],
      ],
      // Remise à zéro par catégorie : la 1re lane sous l'en-tête est claire.
      Boulangerie: [
        [1, false],
        [2, true],
      ],
    })
  })
})

describe('#812 pastille grisée d’un événement passé (paysage)', () => {
  // `today` = 15/07/2026 : e1 (10→14/07) est passé, `upcoming` (20→25/07) ne l'est pas.
  const upcoming: FullCalendarEvent = {
    ...EVENTS[1],
    id: 'e3',
    title: 'Livraison longue',
    end: '2026-07-25',
    extendedProps: { ...EVENTS[1].extendedProps, type: 'duration' },
  }

  it('greys the dot of a past event in landscape', () => {
    renderLandscape({ events: [EVENTS[0], upcoming] })
    const dotOf = (title: string) =>
      screen
        .getAllByTestId('timeline-event')
        .find((n) => n.getAttribute('data-event-title') === title)
        ?.querySelector('.mt-tlm__evt-dot')
    expect(dotOf(EVENTS[0].title)).toHaveClass('mt-evt--past')
    expect(dotOf('Livraison longue')).not.toHaveClass('mt-evt--past')
  })
})

/**
 * #727 — bouton « Aujourd'hui » de la barre d'outils (paysage).
 * jsdom ne fait pas de layout : on pose la largeur visible à la main. L'oracle est
 * la position de « aujourd'hui » dans le repère du rail (gouttière de piste incluse) :
 * la journée d'aujourd'hui doit se poser une demi-pastille à droite de la colonne fixe des
 * lanes (la pastille d'un événement ponctuel du jour touche la colonne sans passer dessous),
 * soit `scrollLeft = todayInRail - MOBILE_LANE_TRACK_OFFSET_PX - PIN_HALF_WIDTH_PX`.
 */
describe('#727 — bouton Aujourd’hui (paysage)', () => {
  it('recentersOnTodayWhenTodayButtonPressed', async () => {
    const user = userEvent.setup()
    renderLandscape()
    const scroll = screen.getByTestId('timeline-scroll')
    const visibleWidth = 844
    Object.defineProperty(scroll, 'clientWidth', { configurable: true, value: visibleWidth })
    const todayLeftPx = Number.parseFloat(
      (document.querySelector('.mt-tlm__today') as HTMLElement).style.left,
    )
    const todayInRail = MOBILE_LANE_TRACK_OFFSET_PX + todayLeftPx
    // Calage attendu : le jour une demi-pastille à droite de la colonne des lanes (et non au centre).
    const expectedScrollLeft = todayInRail - MOBILE_LANE_TRACK_OFFSET_PX - PIN_HALF_WIDTH_PX
    // Précondition : le calage n'est pas rabattu à 0 et diffère du centrage, sinon le test ne prouve rien.
    expect(expectedScrollLeft).toBeGreaterThan(0)
    expect(expectedScrollLeft).not.toBe(todayInRail - visibleWidth / 2)
    expect(expectedScrollLeft).not.toBe(todayInRail - MOBILE_LANE_TRACK_OFFSET_PX)

    // La frise est défilée loin de la date du jour.
    act(() => {
      scroll.scrollLeft = todayInRail + 900
    })

    await user.click(screen.getByRole('button', { name: 'common.buttons.today' }))

    expect(scroll.scrollLeft).toBe(expectedScrollLeft)
  })
})
