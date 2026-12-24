'use client'

import React from 'react'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import {
  BREAKPOINT_SM_PX,
  MINIMAP_HIDE_MAX_HEIGHT_PX,
  MOBILE_LANDSCAPE_MAX_HEIGHT_PX,
} from '@/lib/breakpoints'
import { TimelineView, type TimelineViewProps } from './TimelineView'
import { TimelineMobilePortrait } from './TimelineMobilePortrait'
import { TimelineMobileLandscape } from './TimelineMobileLandscape'
import { useVisibleSpanAnnouncer } from './useVisibleSpanAnnouncer'
import { useTimelineMobileState, MOBILE_LANE_TRACK_OFFSET_PX } from './useTimelineMobileState'
import { useTimelineMobileSelection } from './useTimelineMobileSelection'
import { useTimelineMobileGestures } from './useTimelineMobileGestures'
import { visibleWindowSpan, type PositionedEvent } from './zoom'

/**
 * #63/#64 — Point de commutation desktop / mobile portrait / mobile paysage.
 *
 * ISOLE le conditionnel de rendu HORS de `TimelineView` (desktop, inchangé →
 * aucune régression). Le choix se fait ici via `matchMedia`.
 *
 * Seuils (#643) tirés de `@/lib/breakpoints`, qui documente chacun :
 *  - MOBILE (portrait) : `max-width` au palier `sm` (640 px), INCLUS, ET
 *    `orientation:portrait` (le palier `sm:` de Tailwind commence, lui, à 640 px).
 *  - MOBILE PAYSAGE (#64) : `orientation:landscape` ET hauteur au plus
 *    `MOBILE_LANDSCAPE_MAX_HEIGHT_PX`.
 *  - MINIMAP masquée d'office (#64) : hauteur au plus `MINIMAP_HIDE_MAX_HEIGHT_PX`.
 *
 * TRANSITION SANS PERTE D'ÉTAT (point clé #64) : `useTimelineMobileState`
 * (zoom + scroll + positions), `useTimelineMobileSelection` (event sélectionné /
 * cible d'action) et `useTimelineMobileGestures` sont HISSÉS ici et passés aux
 * DEUX variantes mobiles. La rotation portrait ↔ paysage démonte/remonte la
 * variante mais PAS l'état (il vit au-dessus) → scroll, zoom et sélection
 * conservés. Le hook d'état ne reset pas au resize (préparé en #63).
 * #328 : `scrollLeft` était l'exception — état DOM porté par la variante démontée,
 * donc perdu. Il est maintenant transporté par `state.setScrollNode` (ref callback
 * du hook d'état), qui le sauve au détachement et le restaure à l'attachement.
 *
 * SSR-safe : `useMediaQuery` rend `false` au 1er rendu → variante desktop par
 * défaut (pas de hydration mismatch), bascule après hydratation.
 */
const MOBILE_PORTRAIT_QUERY = `(max-width: ${BREAKPOINT_SM_PX}px) and (orientation: portrait)`
const MOBILE_LANDSCAPE_QUERY = `(orientation: landscape) and (max-height: ${MOBILE_LANDSCAPE_MAX_HEIGHT_PX}px)`
const MINIMAP_HIDE_QUERY = `(max-height: ${MINIMAP_HIDE_MAX_HEIGHT_PX}px)`

export interface TimelineResponsiveProps extends TimelineViewProps {
  onEditEvent?: (event: PositionedEvent) => void
  onDeleteEvent?: (event: PositionedEvent) => void
}

export const TimelineResponsive: React.FC<TimelineResponsiveProps> = ({
  onEditEvent,
  onDeleteEvent,
  // #600 — frise DESKTOP seulement : sur téléphone, on archive par le formulaire de modification.
  onSetArchived,
  focusRef,
  // #592 (DEC-S85-004/005) — le contexte d'écran ne concerne que la frise
  // DESKTOP, sauf le bouton « Aujourd'hui » (#727) que les variantes mobiles
  // réservent aussi à `screen`.
  layout = 'embedded',
  onVisibleRangeChange,
  // #806 — marge d'étendue propre à la frise DESKTOP (les variantes mobiles gardent 30 jours).
  rangePadDays,
  ...props
}) => {
  const isMobilePortrait = useMediaQuery(MOBILE_PORTRAIT_QUERY)
  const isMobileLandscape = useMediaQuery(MOBILE_LANDSCAPE_QUERY)
  const isMinimapForcedHidden = useMediaQuery(MINIMAP_HIDE_QUERY)

  // État HISSÉ : partagé entre portrait et paysage → transition sans perte.
  // Toujours instancié (règles des hooks) ; inerte quand desktop est rendu
  // (scrollRef non monté → effets no-op).
  const state = useTimelineMobileState(props.events, props.resources, props.locale, props.today)

  // #824 — fenêtre visible des variantes mobiles (le desktop l'annonce lui-même). Même repère que le
  // desktop : premier jour = `scrollLeft`, largeur = `clientWidth` moins la gouttière, bornés à la piste.
  const isMobile = isMobilePortrait || isMobileLandscape
  const { scrollPx, clientPx, trackWidth, dayWidth, rangeStart } = state
  const announceVisibleSpan = useVisibleSpanAnnouncer(onVisibleRangeChange)
  React.useEffect(() => {
    if (!isMobile) return
    const startPx = Math.min(Math.max(0, scrollPx), trackWidth)
    const span = visibleWindowSpan({
      rangeStart,
      startPx,
      widthPx: Math.min(clientPx - MOBILE_LANE_TRACK_OFFSET_PX, trackWidth),
      pxPerDay: dayWidth,
    })
    if (!span) return
    announceVisibleSpan(span)
  }, [isMobile, announceVisibleSpan, scrollPx, clientPx, trackWidth, dayWidth, rangeStart])
  const selection = useTimelineMobileSelection()
  const gestures = useTimelineMobileGestures(
    state.onPinchZoom,
    selection.setSelected,
    selection.setActionTarget,
  )

  // Priorité : paysage mobile > portrait mobile > desktop. En paysage, le drawer
  // latéral remplace le bottom sheet ; le passage paysage→portrait ferme donc de
  // facto le drawer (variante démontée) et le bottom sheet réaffiche `selected`
  // (état conservé) → critère d'acceptation rotation.
  if (isMobileLandscape) {
    return (
      <TimelineMobileLandscape
        {...props}
        onEditEvent={onEditEvent}
        onDeleteEvent={onDeleteEvent}
        layout={layout}
        state={state}
        selection={selection}
        gestures={gestures}
        minimapForcedHidden={isMinimapForcedHidden}
      />
    )
  }

  if (isMobilePortrait) {
    return (
      <TimelineMobilePortrait
        {...props}
        onEditEvent={onEditEvent}
        onDeleteEvent={onDeleteEvent}
        layout={layout}
        state={state}
        selection={selection}
        gestures={gestures}
      />
    )
  }

  // #absorb (gap A) — le desktop reçoit aussi onEditEvent (drawer → bouton « Éditer »).
  // Avant, seules les variantes mobiles le recevaient → édition desktop inatteignable.
  return (
    <TimelineView
      {...props}
      layout={layout}
      onEditEvent={onEditEvent}
      onSetArchived={onSetArchived}
      focusRef={focusRef}
      onVisibleRangeChange={onVisibleRangeChange}
      rangePadDays={rangePadDays}
    />
  )
}

export default TimelineResponsive
