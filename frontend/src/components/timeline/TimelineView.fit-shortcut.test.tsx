import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { FullCalendarEvent } from '@/types/event'
import type { Resource } from './lib'
import { LANE_TRACK_OFFSET_PX, TimelineView } from './TimelineView'
import { computeRange, DAY_WIDTH_PX, DESKTOP_RANGE_PAD_DAYS } from './zoom'

/**
 * #597 — La touche `F` RECADRE la frise sur les événements AFFICHÉS (maquette) ; le
 * plein écran ne s'ouvre plus qu'au bouton `timeline-fullscreen`.
 *
 * Repères (fixture ci-dessous, aujourd'hui = 15/07/2026) : `rangeStart` = 02/03
 * (premier événement − 130 j, marge ordinateur). Événements aux jours 130 (Cat A, ×2 : 10 et
 * 11/07), 138 (Cat B, 18/07) et 146 (Cat C, 26/07). Viewport de 1000 px → piste utile
 * 1000 − 176 (gouttière) − 40 − 135 (marges #804 `FIT_MARGINS_PX.desktop`) = 649 px.
 * #593 — `F` pose l'échelle CONTINUE idéale : l'étendue remplit la piste utile, l'avance
 * se réduit à la marge de 40 px.
 *  - tout affiché : 16 j → 649 / 16 = 40,5625 px/j ⇒ `scrollLeft` = 130 × 40,5625 − 40
 *    = 5233,125 ;
 *  - Cat C exclue : 8 j → 81,125 px/j ⇒ 130 × 81,125 − 40 = 10506,25.
 * L'échelle se lit sur la largeur du rail (étendue en jours × px/jour + gouttière).
 *
 * ⚠ jsdom ne clampe pas `scrollLeft` et ne mesure rien : la position RÉELLE des
 * pastilles dans le viewport est prouvée par `e2e/sprint-105-fit-shortcut.spec.ts`.
 */

vi.mock('next-intl', () => ({
  useTranslations: (namespace?: string) => (key: string) =>
    namespace ? `${namespace}.${key}` : key,
}))

beforeEach(() => {
  Element.prototype.requestFullscreen = vi.fn().mockResolvedValue(undefined)
  document.exitFullscreen = vi.fn().mockResolvedValue(undefined)
})

const mk = (id: string, resourceId: string, category: string, start: string) => ({
  id,
  title: `Event ${id}`,
  start,
  end: start,
  allDay: true,
  resourceId,
  color: '#3B62D4',
  extendedProps: { productId: resourceId, productName: resourceId, category, type: 'single' },
})

const EVENTS: FullCalendarEvent[] = [
  mk('a1', 'pa', 'Cat A', '2026-07-10'),
  mk('a2', 'pa', 'Cat A', '2026-07-11'),
  mk('b1', 'pb', 'Cat B', '2026-07-18'),
  mk('c1', 'pc', 'Cat C', '2026-07-26'),
]
const RESOURCES: Resource[] = [
  { id: 'pa', title: 'Prod A', category: 'Cat A', categoryColor: '#3E8BD6' },
  { id: 'pb', title: 'Prod B', category: 'Cat B', categoryColor: '#4FA459' },
  { id: 'pc', title: 'Prod C', category: 'Cat C', categoryColor: null },
]

const FIT_ALL_SCALE = 649 / 16
const FIT_ALL_PX = 5233.125
const FIT_WITHOUT_C_SCALE = 649 / 8
const FIT_WITHOUT_C_PX = 10506.25
const TOTAL_DAYS = computeRange(EVENTS, new Date(2026, 6, 15), DESKTOP_RANGE_PAD_DAYS).totalDays

function pxPerDay(): number {
  const rail = screen.getByTestId('timeline-scroll').firstElementChild as HTMLElement
  return (parseFloat(rail.style.width) - LANE_TRACK_OFFSET_PX) / TOTAL_DAYS
}

function setupScreen(events: FullCalendarEvent[] = EVENTS) {
  render(
    <TimelineView
      events={events}
      resources={RESOURCES}
      locale="fr-FR"
      today={new Date(2026, 6, 15)}
      layout="screen"
    />,
  )
  const scroll = screen.getByTestId('timeline-scroll')
  // jsdom ne mesure rien : sans largeur, `computeFit` rend null et F serait un no-op.
  Object.defineProperty(scroll, 'clientWidth', { configurable: true, value: 1000 })
  return { scroll }
}

const filterFor = (category: string) =>
  screen
    .getAllByTestId('timeline-sidebar-filter')
    .find((b) => b.getAttribute('data-category') === category)!
const groupHeadFor = (category: string) =>
  screen
    .getAllByTestId('timeline-group-head')
    .find((h) => h.getAttribute('data-category') === category)!

describe('#597 touche F = recadrage', () => {
  it('F recadre (échelle + position) et N’OUVRE PAS le plein écran', async () => {
    const { scroll } = setupScreen()
    expect(pxPerDay()).toBeCloseTo(DAY_WIDTH_PX.month, 6)
    fireEvent.keyDown(window, { key: 'f' })
    await waitFor(() => expect(pxPerDay()).toBeCloseTo(FIT_ALL_SCALE, 6))
    expect(scroll.scrollLeft).toBeCloseTo(FIT_ALL_PX, 6)
    fireEvent.keyDown(window, { key: 'F' })
    expect(Element.prototype.requestFullscreen).not.toHaveBeenCalled()
  })

  it('le bouton plein écran reste le déclencheur du plein écran', async () => {
    const user = userEvent.setup()
    setupScreen()
    await user.click(screen.getByTestId('timeline-fullscreen'))
    expect(Element.prototype.requestFullscreen).toHaveBeenCalledTimes(1)
  })

  it('F deux fois, et F après un défilement manuel : même cadrage ré-appliqué', async () => {
    const { scroll } = setupScreen()
    fireEvent.keyDown(window, { key: 'f' })
    await waitFor(() => expect(pxPerDay()).toBeCloseTo(FIT_ALL_SCALE, 6))
    expect(scroll.scrollLeft).toBeCloseTo(FIT_ALL_PX, 6)
    // 2e F immédiat : stable.
    fireEvent.keyDown(window, { key: 'f' })
    await waitFor(() => expect(scroll.scrollLeft).toBeCloseTo(FIT_ALL_PX, 6))
    // Défilement manuel, puis F : même échelle, même `offsetDays` — la frise doit
    // pourtant revenir au cadrage (l'effet #392 gardé sur `offsetDays` l'ignorerait).
    scroll.scrollLeft = 0
    fireEvent.scroll(scroll)
    fireEvent.keyDown(window, { key: 'f' })
    await waitFor(() => expect(scroll.scrollLeft).toBeCloseTo(FIT_ALL_PX, 6))
  })

  it('catégorie MASQUÉE : ses événements sont ignorés par le cadrage', async () => {
    const user = userEvent.setup()
    const { scroll } = setupScreen()
    await user.click(filterFor('Cat C'))
    fireEvent.keyDown(window, { key: 'f' })
    await waitFor(() => expect(pxPerDay()).toBeCloseTo(FIT_WITHOUT_C_SCALE, 6))
    expect(scroll.scrollLeft).toBeCloseTo(FIT_WITHOUT_C_PX, 6)
  })

  it('catégorie REPLIÉE : son résumé est affiché, ses événements comptent', async () => {
    const user = userEvent.setup()
    const { scroll } = setupScreen()
    await user.click(groupHeadFor('Cat C'))
    await waitFor(() => expect(groupHeadFor('Cat C')).toHaveAttribute('aria-expanded', 'false'))
    fireEvent.keyDown(window, { key: 'f' })
    await waitFor(() => expect(pxPerDay()).toBeCloseTo(FIT_ALL_SCALE, 6))
    expect(scroll.scrollLeft).toBeCloseTo(FIT_ALL_PX, 6)
  })

  it('PRODUIT replié (catégorie dépliée) : sa lane ne peint rien, ses événements sont ignorés', async () => {
    const user = userEvent.setup()
    const { scroll } = setupScreen()
    const heads = screen.getAllByTestId('timeline-resource-head')
    await user.click(heads[2]) // Prod C
    await waitFor(() =>
      expect(screen.getAllByTestId('timeline-resource-head')[2]).toHaveAttribute(
        'aria-expanded',
        'false',
      ),
    )
    fireEvent.keyDown(window, { key: 'f' })
    await waitFor(() => expect(pxPerDay()).toBeCloseTo(FIT_WITHOUT_C_SCALE, 6))
    expect(scroll.scrollLeft).toBeCloseTo(FIT_WITHOUT_C_PX, 6)
  })

  it('aucun événement affiché (tout masqué) : F ne fait rien', async () => {
    const user = userEvent.setup()
    const { scroll } = setupScreen()
    for (const category of ['Cat A', 'Cat B', 'Cat C']) await user.click(filterFor(category))
    await waitFor(() => expect(screen.queryAllByTestId('timeline-group-head')).toHaveLength(0))
    scroll.scrollLeft = 123
    fireEvent.keyDown(window, { key: 'f' })
    // Laisse passer un rendu éventuel avant de conclure à l'absence d'effet.
    await new Promise((r) => setTimeout(r, 20))
    expect(pxPerDay()).toBeCloseTo(DAY_WIDTH_PX.month, 6)
    expect(scroll.scrollLeft).toBe(123)
  })
})

/**
 * #804 (suite, Sprint 117) — la marge droite du cadrage suit la réserve RÉELLE du libellé
 * du pin de queue. Titre de 44 caractères sur c1 (jour 146) : réserve 11 + 240 = 251 px
 * (plafond `label-reserve.ts`) ⇒ `trailPx` = 251 + 35 = 286 ; piste utile
 * 1000 − 176 − 40 − 286 = 498 px ; 16 j → 31,125 px/j (#593 : échelle continue) ⇒
 * `scrollLeft` = 130 × 31,125 − 40 = 4006,25. Avec le seul plancher (135 px) on restait à
 * 40,5625 px/j et le libellé débordait la piste.
 */
describe('#804 (suite) — F : marge droite = réserve réelle du libellé de queue', () => {
  const LONG_TITLE = 'Kfz-Haftpflichtversicherungsbeitragserhöhung'
  const FIT_LONG_TAIL_SCALE = 498 / 16
  const FIT_LONG_TAIL_PX = 4006.25
  const FIT_LONG_BEFORE_TAIL_SCALE = 533.2 / 16
  const FIT_LONG_BEFORE_TAIL_PX = 4292.25

  it('titre long en queue : échelle plus large et avance recalculée', async () => {
    const events = EVENTS.map((e) => (e.id === 'c1' ? { ...e, title: LONG_TITLE } : e))
    const { scroll } = setupScreen(events)
    fireEvent.keyDown(window, { key: 'f' })
    await waitFor(() => expect(pxPerDay()).toBeCloseTo(FIT_LONG_TAIL_SCALE, 6))
    expect(scroll.scrollLeft).toBeCloseTo(FIT_LONG_TAIL_PX, 6)
  })

  // #875 — un titre long avant la queue compte par son dépassement à l'échelle la plus serrée
  // (`FIT_MIN_PX_PER_DAY`, 2,2 px/j) : a1 est 16 j avant la fin, 251 − 16 × 2,2 = 215,8 px,
  // `trailPx` = 250,8 ; piste utile 1000 − 176 − 40 − 250,8 = 533,2 px ⇒ 33,325 px/j,
  // `scrollLeft` = 130 × 33,325 − 40 = 4292,25.
  it('titre long avant la queue : marge élargie par son dépassement (#875)', async () => {
    const events = EVENTS.map((e) => (e.id === 'a1' ? { ...e, title: LONG_TITLE } : e))
    const { scroll } = setupScreen(events)
    fireEvent.keyDown(window, { key: 'f' })
    await waitFor(() => expect(pxPerDay()).toBeCloseTo(FIT_LONG_BEFORE_TAIL_SCALE, 6))
    expect(scroll.scrollLeft).toBeCloseTo(FIT_LONG_BEFORE_TAIL_PX, 6)
  })
})

/**
 * #807 — Une touche sans effet est ANNONCÉE dans la région `aria-live` de la frise : F sans
 * événement affiché, `+` au zoom le plus fin, `-` au zoom le plus large. Les textes sont lus
 * sous `dashboard.timeline.live.*` (le mock de `next-intl` rend `namespace.clé`).
 */
describe('#807 — annonces vocales des touches sans effet', () => {
  const NOTHING_TO_FIT = 'dashboard.timeline.live.nothingToFit'
  const MAX_ZOOM = 'dashboard.timeline.live.maxZoom'
  const MIN_ZOOM = 'dashboard.timeline.live.minZoom'
  const ZOOM_ANNOUNCEMENT = 'dashboard.timeline.live.zoom'
  const MAX_KEY_PRESSES = 40

  const liveRegion = () => screen.getByTestId('timeline-live-region')

  /** Presse la touche jusqu'à ce que le bouton de zoom correspondant soit désactivé (borne atteinte). */
  function pressUntilDisabled(key: string, buttonTestId: string) {
    for (
      let i = 0;
      i < MAX_KEY_PRESSES && !screen.getByTestId(buttonTestId).hasAttribute('disabled');
      i += 1
    ) {
      fireEvent.keyDown(window, { key })
    }
    expect(screen.getByTestId(buttonTestId)).toBeDisabled()
  }

  it('announcesNothingToFitWhenTimelineHasNoEvents', async () => {
    setupScreen([])
    expect(liveRegion().textContent).toBe('')
    fireEvent.keyDown(window, { key: 'f' })
    await waitFor(() => expect(liveRegion()).toHaveTextContent(NOTHING_TO_FIT))
  })

  it('announcesNothingToFitWhenEveryCategoryIsHiddenByFilter', async () => {
    const user = userEvent.setup()
    setupScreen()
    for (const category of ['Cat A', 'Cat B', 'Cat C']) await user.click(filterFor(category))
    await waitFor(() => expect(screen.queryAllByTestId('timeline-group-head')).toHaveLength(0))
    expect(liveRegion().textContent).not.toContain(NOTHING_TO_FIT)
    fireEvent.keyDown(window, { key: 'f' })
    await waitFor(() => expect(liveRegion()).toHaveTextContent(NOTHING_TO_FIT))
  })

  it('announcesMaximumZoomWhenPlusPressedAtFinestScale', async () => {
    setupScreen()
    pressUntilDisabled('=', 'timeline-zoom-in')
    // Laisse l'annonce de zoom (différée) passer : elle ne doit pas être la réponse à la touche en butée.
    await waitFor(() => expect(liveRegion()).toHaveTextContent(ZOOM_ANNOUNCEMENT))
    expect(liveRegion().textContent).not.toContain(MAX_ZOOM)
    fireEvent.keyDown(window, { key: '+' })
    await waitFor(() => expect(liveRegion()).toHaveTextContent(MAX_ZOOM))
  })

  it('announcesMinimumZoomWhenMinusPressedAtWidestScale', async () => {
    setupScreen()
    pressUntilDisabled('-', 'timeline-zoom-out')
    await waitFor(() => expect(liveRegion()).toHaveTextContent(ZOOM_ANNOUNCEMENT))
    expect(liveRegion().textContent).not.toContain(MIN_ZOOM)
    fireEvent.keyDown(window, { key: '-' })
    await waitFor(() => expect(liveRegion()).toHaveTextContent(MIN_ZOOM))
  })

  it('staysSilentWhenKeyHasAnEffect', async () => {
    setupScreen()
    const expectNoImpossibilityMessage = () => {
      for (const message of [NOTHING_TO_FIT, MAX_ZOOM, MIN_ZOOM]) {
        expect(liveRegion().textContent).not.toContain(message)
      }
    }
    for (const key of ['f', '=', '-']) {
      fireEvent.keyDown(window, { key })
      expectNoImpossibilityMessage()
    }
    // Après l'annonce différée du zoom, toujours aucun message d'impossibilité.
    await waitFor(() => expect(liveRegion()).toHaveTextContent(ZOOM_ANNOUNCEMENT))
    expectNoImpossibilityMessage()
  })

  it('repeatsAnnouncementOnEachPressWithoutEffect', async () => {
    setupScreen([])
    const region = liveRegion()
    // Un lecteur d'écran ne relit que si le DOM de la région change : on compte les mutations.
    let mutations = 0
    const observer = new MutationObserver((records) => {
      mutations += records.length
    })
    observer.observe(region, { childList: true, characterData: true, subtree: true })

    fireEvent.keyDown(window, { key: 'f' })
    await waitFor(() => expect(region).toHaveTextContent(NOTHING_TO_FIT))
    await waitFor(() => expect(mutations).toBeGreaterThan(0))
    const afterFirstPress = mutations

    fireEvent.keyDown(window, { key: 'f' })
    await waitFor(() => expect(mutations).toBeGreaterThan(afterFirstPress))
    expect(region).toHaveTextContent(NOTHING_TO_FIT)
    observer.disconnect()
  })

  it('announcementMessagesExistInFrEnEsDe', () => {
    for (const locale of ['fr', 'en', 'es', 'de']) {
      const dashboard = JSON.parse(
        readFileSync(join(process.cwd(), 'public', 'locales', locale, 'dashboard.json'), 'utf-8'),
      ) as { timeline: { live: Record<string, unknown> } }
      for (const key of ['nothingToFit', 'maxZoom', 'minZoom']) {
        const message = dashboard.timeline.live[key]
        expect(typeof message, `${locale} : timeline.live.${key}`).toBe('string')
        expect((message as string).trim(), `${locale} : timeline.live.${key}`).not.toBe('')
      }
    }
  })
})
