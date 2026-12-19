'use client'

import React, { useMemo } from 'react'
import { Minus, MoreHorizontal, Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { FullCalendarEvent } from '@/types/event'
import { cn } from '@/lib/utils'
import {
  buildEventAriaLabel,
  categoryColorsOf,
  eventInkColor,
  isPastTimelineEvent,
  Resource,
} from './lib'
import { Minimap } from './Minimap'
import { TimelineBottomSheet } from './TimelineBottomSheet'
import { TimelineActionSheet } from './TimelineActionSheet'
import { useTimelineMobileState, type TimelineMobileState } from './useTimelineMobileState'
import {
  useTimelineMobileSelection,
  type TimelineMobileSelection,
} from './useTimelineMobileSelection'
import { useTimelineMobileGestures, type TimelineMobileGestures } from './useTimelineMobileGestures'
import { EventPinContent } from './EventPin'
import { pinLabelMaxPx } from './label-reserve'
import {
  eventKind,
  PIN_HALF_WIDTH_PX,
  statusToVar,
  ZOOM_LEVELS,
  type PositionedEvent,
} from './zoom'
import { NO_LANE_OFFSETS, windowEvents, windowLanes } from './virtualization'
import { isRecurringSeries, NO_SERIES, windowRecurrenceMarks } from './recurrence-marks'
import { RecurrenceMarks } from './RecurrenceMarks'
import { LANE_ROW_PITCH_PX, SINGLE_ROW_LAYOUT, inRowOrder, laneExtraHeightPx } from './lane-layout'

/**
 * #63 — Vue Timeline mobile portrait.
 *
 * Transposition mobile de `TimelineView` (desktop) SANS la modifier : partage la
 * logique via `useTimelineMobileState` (zoom `zoom.ts`, positions `lib.ts`,
 * scroll↔minimap) et réutilise `Minimap` en variante CSS compacte. Le switch
 * desktop/mobile vit au niveau du wrapper `TimelineResponsive`, pas ici.
 *
 * Interactions mobiles :
 *  - Scroll horizontal natif, règle sticky (top) pendant le scroll.
 *  - Tap sur bloc → bottom sheet détail. Blocs tronqués → titre complet au tap.
 *  - Long-press OU bouton `⋯` → action sheet (modifier/supprimer). Le `⋯` est
 *    l'alternative a11y visible au long-press (réserve ui-design).
 *  - Pinch-zoom (2 doigts) → mêmes niveaux/actions que desktop (`zoom.ts`), sans
 *    rechargement. Boutons +/- fournissent l'alternative accessible.
 *
 * #64 — État HISSABLE : `state`/`selection`/`gestures` sont injectables par
 * `TimelineResponsive` pour partager le zoom/scroll/sélection avec la variante
 * paysage (transition sans perte d'état). En usage autonome (stories/tests), le
 * composant s'auto-instancie → signature #63 préservée.
 *
 * data-testid `timeline-event` + `data-event-title` PRÉSERVÉS (dépendance E2E #163).
 */
export interface TimelineMobilePortraitProps {
  events: FullCalendarEvent[]
  resources: Resource[]
  locale: string
  today?: Date
  /** #727 — contexte d'écran (DEC-S85-005) : le bouton « Aujourd'hui » n'existe qu'en `screen`. */
  layout?: 'embedded' | 'screen'
  /** Câblage optionnel édition/suppression depuis l'action sheet. */
  onEditEvent?: (event: PositionedEvent) => void
  onDeleteEvent?: (event: PositionedEvent) => void
  /** #64 — État partagé injecté par TimelineResponsive (sinon auto-instancié). */
  state?: TimelineMobileState
  selection?: TimelineMobileSelection
  gestures?: TimelineMobileGestures
}

export const TimelineMobilePortrait: React.FC<TimelineMobilePortraitProps> = ({
  events,
  resources,
  locale,
  today,
  layout = 'screen',
  onEditEvent,
  onDeleteEvent,
  state: injectedState,
  selection: injectedSelection,
  gestures: injectedGestures,
}) => {
  const t = useTranslations()

  // #64 — Auto-instanciation en usage autonome ; sinon consomme l'état hissé.
  // Les hooks sont TOUJOURS appelés (règles des hooks) ; on choisit la source.
  const ownState = useTimelineMobileState(events, resources, locale, today)
  const ownSelection = useTimelineMobileSelection()
  const state = injectedState ?? ownState
  const selection = injectedSelection ?? ownSelection
  const ownGestures = useTimelineMobileGestures(
    state.onPinchZoom,
    selection.setSelected,
    selection.setActionTarget,
  )
  const gestures = injectedGestures ?? ownGestures

  const { selected, actionTarget, setSelected, setActionTarget } = selection
  // #891 — refs extraites de `state` AVANT le JSX : passer `ref={state.railRef}` (ou la
  // ref callback `state.setScrollNode`) fait traiter TOUT l'objet `state` comme une
  // ref par `react-hooks/refs`, et chaque `state.xxx` lu ensuite au rendu est signalé.
  // Pur renommage : mêmes valeurs, même identité (aucun changement de comportement).
  const { railRef, setScrollNode } = state
  const levelLabel = t(`dashboard.timeline.zoom.${state.zoomLevel}`)

  const groups = useMemo(
    () => Object.entries(state.resourcesByCategory),
    [state.resourcesByCategory],
  )
  // #601 — couleur de catégorie : même table que la frise desktop (DEC-S85-006).
  const categoryColors = useMemo(() => categoryColorsOf(resources), [resources])

  return (
    <div className="mt-tlm" data-testid="timeline-mobile-portrait">
      {/* Toolbar compacte : zoom +/- + niveau. */}
      <div className="mt-tlm__toolbar">
        <div className="mt-zoom" role="group" aria-label={t('dashboard.timeline.zoom.label')}>
          <button
            type="button"
            className="mt-zoom__btn"
            onClick={state.zoomOut}
            aria-label={t('dashboard.timeline.zoom.out')}
            disabled={state.zoomLevel === ZOOM_LEVELS[ZOOM_LEVELS.length - 1]}
            data-testid="timeline-zoom-out"
          >
            <Minus size={14} strokeWidth={1.5} aria-hidden="true" />
          </button>
          <span className="mt-zoom__level" data-testid="timeline-zoom-level">
            {levelLabel}
          </span>
          <button
            type="button"
            className="mt-zoom__btn"
            onClick={state.zoomIn}
            aria-label={t('dashboard.timeline.zoom.in')}
            disabled={state.zoomLevel === ZOOM_LEVELS[0]}
            data-testid="timeline-zoom-in"
          >
            <Plus size={14} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>

        {/* #727 — « Aujourd'hui », écran `/timeline` seulement (DEC-S85-005, comme sur ordinateur). */}
        {layout === 'screen' && (
          <button
            type="button"
            className="mt-tlm__today-btn"
            onClick={state.scrollToToday}
            data-testid="timeline-today-button"
          >
            {t('common.buttons.today')}
          </button>
        )}
      </div>

      {/* Frise scrollable : règle sticky + lanes compactes. */}
      <div
        className="mt-tlm__scroll"
        /* #328 — ref CALLBACK : restaure `scrollLeft` quand la rotation remonte
           cette variante (l'ancien `state.scrollRef` perdait la position). */
        ref={setScrollNode}
        onScroll={state.onScroll}
        onPointerDown={gestures.onScrollPointerDown}
        onPointerMove={gestures.onScrollPointerMove}
        onPointerUp={gestures.onScrollPointerUp}
        onPointerCancel={gestures.onScrollPointerUp}
        data-testid="timeline-scroll"
      >
        <div className="mt-tlm__rail" ref={railRef} style={{ width: `${state.railWidth}px` }}>
          {/* Règle sticky adaptative. */}
          <div className="mt-tlm__ruler" data-testid="timeline-ruler">
            {state.ticks.map((tick, i) => (
              <div
                key={i}
                className={[
                  'mt-tlm__tick',
                  tick.monthBoundary ? 'mt-tlm__tick--month' : '',
                  tick.weekend ? 'mt-tlm__tick--weekend' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                style={{ left: `${tick.leftPx}px` }}
              >
                <span className="mt-tlm__tick-label">{tick.label}</span>
              </div>
            ))}
            <div className="mt-tlm__today" style={{ left: `${state.todayLeftPx}px` }}>
              <span className="mt-tlm__today-badge" data-testid="timeline-today">
                {t('common.buttons.today')}
              </span>
            </div>
          </div>

          {/* Overlay week-end (niveaux fins uniquement). */}
          {state.weekendSegments.map((seg, i) => (
            <div
              key={i}
              className="mt-tlm__weekend"
              style={{
                left: `${seg.leftPx}px`,
                width: `${seg.widthPx}px`,
                top: 'var(--ruler-height)',
              }}
              aria-hidden="true"
              data-testid="timeline-weekend"
            />
          ))}

          {/* Ligne TODAY verticale. */}
          <div
            className="mt-tlm__today"
            style={{ left: `${state.todayLeftPx}px`, top: 'var(--ruler-height)' }}
            aria-hidden="true"
          />

          {/* Lanes groupées par catégorie. #69 — même virtualisation 2 axes que le
              desktop : cales verticales + fenêtrage horizontal des blocs. */}
          {groups.map(([category, resList]) => {
            // #709 — lanes à hauteur variable (empilage) : modèle de CETTE variante.
            const model = state.verticalModels.portrait
            const laneWindow = windowLanes(
              model.laneOffsetsByCategory[category] ?? NO_LANE_OFFSETS,
              model.listTops[category] ?? 0,
              state.verticalBand,
            )
            const color = categoryColors[category] ?? null
            return (
              <div key={category} data-testid="timeline-group">
                {/* #601 — pastille + compteur de produits (DEC-S85-001/005), dans une
                    CELLULE sticky : l'en-tête pleine largeur du rail, lui, ne peut
                    pas glisser (même défaut que le desktop avant #601). Pas de repli
                    de catégorie en mobile → pas de résumé plié. Nom lu par le
                    lecteur d'écran = texte sr-only « <catégorie>, N produits ». */}
                <div
                  className="mt-tlm__group-head"
                  data-testid="timeline-group-head"
                  data-category={category}
                >
                  <span className="mt-tlm__group-cell">
                    <span
                      className="mt-tlm__group-swatch"
                      data-color={color === null ? 'none' : 'set'}
                      style={
                        color === null ? undefined : { backgroundColor: color, borderColor: color }
                      }
                      aria-hidden="true"
                      data-testid="timeline-group-swatch"
                    />
                    <span className="mt-tlm__group-label" aria-hidden="true">
                      {category}
                    </span>
                    <span
                      className="mt-tlm__group-count"
                      aria-hidden="true"
                      data-testid="timeline-group-count"
                    >
                      {resList.length}
                    </span>
                    <span className="sr-only">
                      {t('dashboard.timeline.groupHead.label', {
                        category,
                        count: resList.length,
                      })}
                    </span>
                  </span>
                </div>
                {/* #69 (a11y) — `role="list"` + `aria-setsize`/`aria-posinset` :
                  le rang réel de la lane reste annoncé même quand la
                  virtualisation ne monte qu'une partie des lanes. */}
                <div role="list" aria-label={category} data-testid="timeline-lane-list">
                  {laneWindow.topSpacerPx > 0 && (
                    <div
                      role="presentation"
                      aria-hidden="true"
                      data-testid="timeline-lane-spacer"
                      style={{ height: `${laneWindow.topSpacerPx}px` }}
                    />
                  )}
                  {resList.slice(laneWindow.startIndex, laneWindow.endIndex).map((resource, i) => {
                    // #709 — empilage en rangées : chaque occurrence est posée sur sa
                    // rangée (`--mt-row-y`), la lane grandit d'un pas par rangée en plus
                    // (`--mt-lane-extra`), et l'ordre DOM — donc de tabulation — suit les
                    // rangées (`inRowOrder`).
                    const layout = state.laneLayouts.get(resource.id) ?? SINGLE_ROW_LAYOUT
                    const pitch = LANE_ROW_PITCH_PX.portrait
                    const extra = laneExtraHeightPx(layout.rows, pitch)
                    const laneEvents = inRowOrder(
                      windowEvents(
                        state.eventsByResource.get(resource.id) || [],
                        state.horizontalBand,
                      ),
                      layout,
                    )
                    return (
                      <div
                        key={resource.id}
                        // #596 — zébrure : une lane sur deux dans sa catégorie, d'après
                        // le rang STABLE (pas `:nth-child`, faussé par la cale #69).
                        className={
                          (laneWindow.startIndex + i) % 2 === 1
                            ? 'mt-tlm__lane mt-tlm__lane--alt'
                            : 'mt-tlm__lane'
                        }
                        aria-posinset={laneWindow.startIndex + i + 1}
                        aria-setsize={resList.length}
                        role="listitem"
                        data-testid="timeline-resource-row"
                        data-lane-rows={layout.rows}
                        data-lane-extra={extra}
                        style={
                          extra > 0 ? { ['--mt-lane-extra' as string]: `${extra}px` } : undefined
                        }
                      >
                        <span
                          className="mt-tlm__lane-label"
                          data-testid="timeline-resource-title"
                          title={resource.title}
                        >
                          {resource.title}
                        </span>
                        {/* #595 — fantômes + connecteurs AVANT les occurrences réelles
                            (ordre de peinture), fenêtrés sur la même bande. */}
                        <RecurrenceMarks
                          variant="mobile"
                          marks={windowRecurrenceMarks(
                            state.recurrenceByResource.get(resource.id) ?? NO_SERIES,
                            state.horizontalBand,
                          )}
                          rowByEventId={layout.rowByEventId}
                          rowPitchPx={pitch}
                        />
                        {laneEvents.map(({ item: { event }, row }) => {
                          const color = event.color || 'var(--color-accent)'
                          // #230 (BR-EVE-011/013) — archivé = GRISÉ, pas masqué.
                          // Même traitement que la frise desktop (`EventPill`).
                          const archived = event.extendedProps?.archived === true
                          // #812 — passé (règle de l'historique produit) : pastille grisée.
                          const past = event.past ?? isPastTimelineEvent(event, state.now)
                          // #230 (correction review S61) — encre calculée sur la
                          // couleur RENDUE : le DS désature la barre archivée, donc
                          // l'encre doit suivre le gris peint (cf. `eventInkColor`),
                          // sans quoi une encre noire figée tombe sous AA.
                          const ink = event.color
                            ? eventInkColor(event.color, archived)
                            : 'var(--color-accent-ink)'
                          // #594 — ponctuel = pin + libellé (même règle que desktop,
                          // corps partagé `EventPinContent`). Le wrap est centré sur la
                          // date (`left − 5`), le bouton épouse pin + libellé (44 px
                          // de haut, CSS `.mt-tlm__evt--pin`) ; le `⋯` reste à côté.
                          const pin = eventKind(event) === 'single'
                          const bar = (
                            <button
                              type="button"
                              className={cn(
                                'mt-tlm__evt',
                                pin && 'mt-tlm__evt--pin',
                                archived && 'mt-tlm__evt--archived',
                              )}
                              data-testid="timeline-event"
                              data-event-title={event.title}
                              data-event-kind={pin ? 'single' : 'duration'}
                              data-archived={archived ? 'true' : undefined}
                              aria-label={buildEventAriaLabel(event, locale, t)}
                              onClick={gestures.onEvtClick(event)}
                              onPointerDown={gestures.onEvtPointerDown(event)}
                              onPointerMove={gestures.onEvtPointerMove}
                              onPointerUp={gestures.clearLongPress}
                              onPointerCancel={gestures.clearLongPress}
                              style={
                                pin
                                  ? { ['--mt-evt' as string]: color }
                                  : {
                                      width: `${event.widthPx}px`,
                                      background: color,
                                      color: ink,
                                      ['--mt-evt-status' as string]: statusToVar(event.status),
                                    }
                              }
                            >
                              {pin ? (
                                <EventPinContent
                                  title={event.title}
                                  recurring={isRecurringSeries(event)}
                                  labelMaxPx={pinLabelMaxPx(event.widthPx)}
                                />
                              ) : (
                                <>
                                  {/* #230 — `.mt-evt--archived` (opacity .45) réutilisée
                                      sur le seul élément DÉCORATIF : sur la barre elle
                                      ferait passer le titre sous AA (décision #307). */}
                                  <span
                                    className={cn(
                                      'mt-tlm__evt-dot',
                                      archived && 'mt-evt--archived',
                                      past && 'mt-evt--past',
                                    )}
                                    style={{ background: statusToVar(event.status) }}
                                    aria-hidden="true"
                                  />
                                  {/* #595 — glyphe de série (décoratif, cf. `EventPill`). */}
                                  {isRecurringSeries(event) && (
                                    <span className="mt-evt-recur" aria-hidden="true">
                                      ↻
                                    </span>
                                  )}
                                  <span className="mt-tlm__evt-title">{event.title}</span>
                                </>
                              )}
                            </button>
                          )
                          return (
                            <div
                              key={event.id}
                              className={cn(
                                'mt-tlm__evt-wrap',
                                pin && 'mt-tlm__evt-wrap--pin',
                                // #1070 — dernière rangée : sa zone tactile dépasse sous la lane
                                // (CSS `.mt-tlm__evt::before`).
                                row === layout.rows - 1 && 'mt-tlm__evt-wrap--tail',
                              )}
                              style={{
                                left: `${pin ? event.leftPx - PIN_HALF_WIDTH_PX : event.leftPx}px`,
                                ...(row > 0
                                  ? { ['--mt-row-y' as string]: `${row * pitch}px` }
                                  : null),
                              }}
                            >
                              {/* #1070 — durée archivée : le grisage (`filter`) passe à ce
                                  conteneur, pas à la barre, pour ne pas rogner sa zone
                                  tactile (cf. CSS `.mt-tlm__evt-grey`). */}
                              {archived && !pin ? (
                                <span className="mt-tlm__evt-grey">{bar}</span>
                              ) : (
                                bar
                              )}
                              <button
                                type="button"
                                className="mt-tlm__evt-more"
                                onClick={() => setActionTarget(event)}
                                aria-label={t('dashboard.timeline.actions.label')}
                                data-testid="timeline-event-more"
                                // Pas d'encre inline : le `⋯` est sur le fond de lane,
                                // jamais sur la barre → encre de page (CSS `.mt-tlm__evt-more`).
                              >
                                <MoreHorizontal size={16} strokeWidth={2} aria-hidden="true" />
                              </button>
                            </div>
                          )
                        })}
                      </div>
                    )
                  })}
                  {laneWindow.bottomSpacerPx > 0 && (
                    <div
                      role="presentation"
                      aria-hidden="true"
                      data-testid="timeline-lane-spacer"
                      style={{ height: `${laneWindow.bottomSpacerPx}px` }}
                    />
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Minimap compacte (variante hauteur réduite). */}
      <div className="mt-tlm__minimap">
        <Minimap
          buckets={state.buckets}
          viewportStart={state.viewportStart}
          viewportRatio={state.viewportRatio}
          onSeek={state.onMinimapSeek}
          ariaLabel={t('dashboard.timeline.minimap.label')}
        />
      </div>

      <TimelineBottomSheet event={selected} locale={locale} onClose={() => setSelected(null)} />
      <TimelineActionSheet
        event={actionTarget}
        onClose={() => setActionTarget(null)}
        onEdit={onEditEvent}
        onDelete={onDeleteEvent}
      />
    </div>
  )
}

export default TimelineMobilePortrait
