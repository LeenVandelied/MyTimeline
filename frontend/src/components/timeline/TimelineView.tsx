'use client'

import React, {
  useCallback,
  useEffect,
  useImperativeHandle,
  useId,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react'
import { ChevronRight, Maximize2, Minus, Plus, SlidersHorizontal } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { FullCalendarEvent } from '@/types/event'
import { Button } from '@/components/ui/button'
import { useOpenCreateEvent } from '@/components/layout/CreateEventContext'
import {
  Resource,
  buildEventAriaLabel,
  categoryColorsOf,
  countEventsByCategory,
  groupResourcesByCategory,
} from './lib'
import {
  TimelineSidebar,
  buildTimelineShortcuts,
  useTimelineSidebarPanel,
  type TimelineSidebarCategory,
} from './TimelineSidebar'
import { Minimap } from './Minimap'
import { EventDrawer } from './EventDrawer'
import { EventPill } from './EventPill'
import { EventTooltip, type EventTooltipHandle } from './EventTooltip'
import type { EventDetailsTranslator } from './event-details'
import {
  MAX_PX_PER_DAY,
  MIN_PX_PER_DAY,
  buildMinimapBuckets,
  buildRulerTicksForScale,
  buildWeekendSegments,
  computeFit,
  computeRange,
  continuousZoomReducer,
  cursorDayFromScroll,
  daysBetween,
  DESKTOP_RANGE_PAD_DAYS,
  displayedEventDayExtent,
  formatHoursPerPx,
  indexEventsByResource,
  initialContinuousZoomState,
  scaleEventPositions,
  scrollLeftForCursorDay,
  eventKind,
  eventTrackExtent,
  SUMMARY_PIN_WIDTH_PX,
  tickUnitForScale,
  wheelZoomFactor,
  zoomLevelForScale,
  type PositionedEvent,
  type RulerTick,
  type DateSpan,
  visibleWindowSpan,
} from './zoom'
import { useTimelinePan } from './useTimelinePan'
import { useTimelineViewport } from './useTimelineViewport'
import { useVisibleSpanAnnouncer } from './useVisibleSpanAnnouncer'
import {
  LANE_VIRTUALIZATION_MIN_ROWS,
  UNBOUNDED_BAND,
  buildVerticalModel,
  windowEvents,
  windowLanes,
  NO_LANE_OFFSETS,
  type WindowedEvent,
} from './virtualization'
import {
  NO_RECURRENCE_MARKS,
  NO_SERIES,
  indexRecurrenceByResource,
  sameRecurrenceMarks,
  scaleRecurrenceMarks,
  windowRecurrenceMarks,
  type LaneRecurrenceMarks,
} from './recurrence-marks'
import { RecurrenceMarks } from './RecurrenceMarks'
import {
  LANE_GAP_PX,
  LANE_ROW_PITCH_PX,
  SINGLE_ROW_LAYOUT,
  laneExtraHeightPx,
  layoutLanes,
  type LaneLayout,
} from './lane-layout'
import {
  applyLabelReserves,
  fitMarginsForTrailReserve,
  trailingLabelReservePx,
} from './label-reserve'

/**
 * #55 — Vue Timeline desktop.
 *
 * Orchestre les primitives #47 (Resource/groupResourcesByCategory) + un cœur
 * pur (`zoom.ts`) pour offrir : frise continue scrollable, zoom Cmd+molette
 * (continu de l'heure au trimestre, #593), règle sticky adaptative, minimap waveform draggable, accordéons
 * catégorie, drawer détail, raccourcis clavier, overlay week-end, indicateur
 * TODAY. Migré sur les classes `.mt-*` du DS (décision Designer S17).
 *
 * BR-EVE-001 : la frise n'affiche que les events fournis en props (déjà filtrés
 * par l'utilisateur authentifié côté data #48 — non contourné ici). Le zoom est
 * un pur re-rendu client, AUCUN refetch réseau.
 *
 * ============================================================================
 * #81 — PATTERN CLAVIER / A11Y de la frise :
 *
 *  - REGION LANDMARK : la frise est une `<section role="region">` avec un
 *    `aria-label` descriptif + `aria-describedby` (aide clavier sr-only) → les
 *    lecteurs d'écran (VoiceOver/NVDA) l'annoncent comme repère navigable.
 *
 *  - ROVING TABINDEX : les pastilles d'une même « grille » (lanes VISIBLES ×
 *    pastilles) partagent UN SEUL arrêt de tabulation. Seule la pastille active
 *    porte `tabIndex=0` ; les autres `tabIndex=-1`. Conséquence a11y voulue : la
 *    frise ne « piège » pas le Tab (des dizaines d'events = 1 seul stop) → le
 *    bouton primaire « Nouvel événement » reste atteignable en ≤ 6 Tab (point 4).
 *
 *  - NAVIGATION FLÈCHES (déléguée par `EventPill.onKeyDown`) :
 *      ← / →  : pastille précédente / suivante DANS la rangée (puis déborde sur la
 *               rangée voisine aux extrémités) ;
 *      ↑ / ↓  : rangée précédente / suivante, en conservant l'index de colonne
 *               (clampé au nombre de pastilles de la rangée cible) ;
 *    #709 — l'unité de navigation est la RANGÉE (une lane empilée en compte
 *    plusieurs, `lane-layout.ts`), parcourue dans l'ordre de lecture : lanes de
 *    haut en bas, rangées de haut en bas dans une lane, pastilles par date.
 *      Home / End : première / dernière pastille de la frise.
 *    Enter / Espace ouvrent le drawer NATIVEMENT (`<button>`) — aucun handler
 *    custom (pas de double-ouverture). Les lanes COLLAPSÉES sont exclues de la
 *    navigation (leurs pastilles ne sont pas rendues).
 *
 *  - ANNONCES `aria-live="polite"` : une région sr-only annonce (1) l'échelle
 *    (« 1 px = X h ») une fois le geste de zoom apaisé et (2) l'event sélectionné à
 *    l'ouverture du drawer.
 *
 *  - Minimap NON concernée : elle est DÉJÀ roving (`role=slider`, #55). Ne pas la
 *    refaire ici.
 * ============================================================================
 *
 * ============================================================================
 * #69 — VIRTUALISATION (2 axes, cf. `virtualization.ts` + ADR-007) :
 *
 *  - HORIZONTAL (toujours actif) : seules les pastilles dont l'intervalle
 *    `[leftPx, leftPx+widthPx]` croise la plage temporelle visible (+ overscan)
 *    sont montées. C'est l'axe qui porte le gain : à 1000 events, 96,7 % des
 *    pastilles étaient hors écran (mesure baseline).
 *
 *  - VERTICAL (au-delà de `LANE_VIRTUALIZATION_MIN_ROWS` lanes) : seules les
 *    lanes de la fenêtre sont montées, encadrées de deux CALES qui préservent la
 *    hauteur totale → scrollbar, ligne TODAY et overlays week-end inchangés.
 *
 *  - INVARIANTS PRÉSERVÉS : les index de navigation (`navLanes`, index d'event)
 *    restent ceux du modèle COMPLET ; le roving tabindex reste resource-keyé ;
 *    `focusNav` élargit la fenêtre puis focalise la pastille dès son montage
 *    (`pendingFocusRef`) → aucune cible clavier « sautée ».
 *
 *  - MESURE IMPOSSIBLE (jsdom, conteneur masqué) → bandes non bornées, TOUT est
 *    rendu : comportement identique à l'avant-#69.
 * ============================================================================
 */
/** #69 — Durée de validité d'une cible de focus clavier en attente de montage. */
const PENDING_FOCUS_TTL_MS = 1000

/**
 * ============================================================================
 * #349 — MÉMOÏSATION DU RENDU (cf. ADR-007, « le dernier volet n'est pas tenu »)
 *
 * Constat mesuré au banc : la frise se re-rend ENTIÈREMENT à CHAQUE frame de
 * scroll — pas seulement aux franchissements de bande. `syncViewportFromScroll`
 * pousse `viewportStart` / `viewportRatio` (minimap) une fois par frame, ce qui
 * reconstruit les ~66 graduations de règle, les 12 en-têtes de catégorie, les
 * 24 lanes montées et leurs pastilles, alors que RIEN de tout cela n'a changé.
 * Les franchissements de bande ne font qu'ajouter le fenêtrage par-dessus.
 *
 * La parade tient en deux points, et le second est indispensable au premier
 * (piège rappelé par l'issue : `React.memo` ne sert à rien si une prop est
 * recréée à chaque rendu du parent) :
 *  1. les parties invariantes au scroll deviennent des composants `React.memo` ;
 *  2. TOUTES leurs props sont rendues stables — callbacks `useCallback` sans
 *     dépendance volatile, `metrics` figé tant que ses valeurs ne bougent pas,
 *     et surtout une comparaison PAR CONTENU du résultat du fenêtrage horizontal
 *     (`windowEvents` renvoie un tableau neuf à chaque appel, même quand la
 *     lane contient exactement les mêmes événements) — cache d'identité en refs
 *     jusqu'à #891, comparateur `propsEqualByContent` des composants depuis.
 * ============================================================================
 */

/** Tableau vide PARTAGÉ : une lane repliée garde ainsi une prop stable. */
const NO_EVENTS: WindowedEvent[] = []
/** #601 — Catégorie repliée absente de la table (ne devrait pas arriver) : rien à résumer. */
const NO_POSITIONED: PositionedEvent[] = []
/** #593 — Règle horaire : générée par bande, jamais mise en cache par échelle. */
const NO_TICKS: RulerTick[] = []
/** #593 — Calme (ms) après le dernier changement d'échelle avant de l'annoncer. */
const ZOOM_ANNOUNCE_DELAY_MS = 300

/**
 * #392 — GOUTTIÈRE DE PISTE (px). Largeur réservée en tête de rail pour
 * l'en-tête de lane sticky (`.mt-tlv__lane-label`), qui est opaque et recouvre
 * en permanence le bord gauche du viewport. Sans elle, une pastille posée à
 * moins de cette distance de `rangeStart` naît SOUS l'en-tête et n'est
 * atteignable à la souris à AUCUN niveau de scroll (cf. #392, mesuré à 150px
 * au zoom Trimestre).
 *
 * DEUX REPÈRES cohabitent donc, et il ne faut pas les confondre :
 *  - repère PISTE  : `leftPx` des events / graduations, origine = `rangeStart` ;
 *  - repère RAIL   : ce que mesure `scrollLeft`, origine = bord du rail
 *                    = repère piste + cette gouttière.
 * Le décalage lui-même est appliqué en CSS (`margin-left:var(--lane-header-w)`
 * sur les enfants positionnés du rail, cf. `ds/components/timeline.css`) : le
 * JS n'en a besoin que là où il raisonne en repère RAIL (largeur du rail,
 * scroll, minimap, bandes de virtualisation).
 *
 * ⚠ MIROIR du token `--lane-header-w` (`ds/tokens/spacing.css`). Il ne peut pas
 * être lu depuis le DOM : `railWidth` participe au rendu SERVEUR, et un
 * `getComputedStyle` divergerait à l'hydratation. Même convention que
 * `DEFAULT_METRICS` (`virtualization.ts`), et verrouillé par un test de dérive
 * (`TimelineView.test.tsx`).
 */
export const LANE_TRACK_OFFSET_PX = 176

/**
 * #81 — Clé de coordonnée clavier d'une pastille. #709 : « indexDeRangée:rangDansLaRangée »
 * (une rangée de navigation = une rangée d'empilage d'une lane, cf. `navLines`).
 */
const navKeyOf = (lane: number, evt: number) => `${lane}:${evt}`

/** Même contenu (mêmes events, mêmes index) → on peut réutiliser l'ancien tableau. */
function sameWindowedEvents(a: WindowedEvent[], b: WindowedEvent[]): boolean {
  if (a === b) return true
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    if (a[i].event !== b[i].event || a[i].index !== b[i].index) return false
  }
  return true
}

/** #81 — Coordonnée d'une pastille dans la navigation clavier (`navLines`). */
interface NavCoord {
  lane: number
  evt: number
}

/**
 * #81 — Pastille portant `tabIndex=0` : l'active si sa RESSOURCE est toujours dans
 * `navLanes` ET son événement toujours présent, sinon `fallback` (1re non vide).
 * #891 — extraite telle quelle du `useMemo` de `TimelineView` : inline, ce corps
 * empêchait le compilateur de préserver la mémoïsation manuelle
 * (`react-hooks/preserve-manual-memoization`). Même algorithme, mêmes dépendances.
 */
function resolveRovingNav(
  activeNav: { resourceId: string; eventId: string } | null,
  navLanes: ReadonlyArray<{ resourceId: string; events: PositionedEvent[] }>,
  laneIndexByResource: ReadonlyMap<string, number>,
  fallback: NavCoord | null,
): NavCoord | null {
  if (activeNav) {
    const line0 = laneIndexByResource.get(activeNav.resourceId)
    if (line0 != null) {
      for (let lane = line0; lane < navLanes.length; lane++) {
        if (navLanes[lane].resourceId !== activeNav.resourceId) break
        const evt = navLanes[lane].events.findIndex((e) => e.id === activeNav.eventId)
        if (evt !== -1) return { lane, evt }
      }
    }
  }
  return fallback
}

/**
 * #891 — Comparateur `React.memo` : égalité superficielle (`Object.is`) sur TOUTES les
 * props, sauf celles listées dans `byContent`, comparées par CONTENU.
 *
 * Remplace le cache d'identité de la pré-passe de rendu (#349), qui lisait et écrivait
 * des refs PENDANT le rendu (`react-hooks/refs`) pour rendre au composant mémoïsé
 * l'ANCIEN tableau quand le nouveau avait le même contenu. Même effet, pris de l'autre
 * côté : la lane (ou l'en-tête) saute son rendu exactement quand le cache lui aurait
 * rendu l'ancienne identité — mêmes props partout ailleurs, même contenu ici.
 */
function propsEqualByContent<P extends object>(byContent: {
  [K in keyof P]?: (a: P[K], b: P[K]) => boolean
}): (prev: Readonly<P>, next: Readonly<P>) => boolean {
  return (prev, next) => {
    const keys = Object.keys(next) as Array<keyof P>
    if (keys.length !== Object.keys(prev).length) return false
    for (const key of keys) {
      if (!Object.prototype.hasOwnProperty.call(prev, key)) return false
      const same = byContent[key]
      if (same ? !same(prev[key], next[key]) : !Object.is(prev[key], next[key])) return false
    }
    return true
  }
}

/**
 * #349 — Mémoïsation par ÉCHELLE DE ZOOM, purgée dès que la `source` change
 * d'identité (nouveaux events, nouvelle étendue). `useMemo` n'a qu'UN seul
 * emplacement : un aller-retour de zoom recalculait donc tout à chaque
 * passage. Ici, revenir à une échelle déjà visitée est gratuit.
 * #593 — l'échelle est continue (chaque cran de molette en crée une) : le cache
 * ne garde que les `ZOOM_CACHE_SIZE` dernières clés, la moins récente sort.
 *
 * La clé est fournie par l'APPELANT et doit couvrir TOUTES les entrées de
 * `compute`. Clé sur le seul `dayWidth` = piège : la règle consomme aussi
 * l'unité de graduation, et deux entrées partageant une largeur de jour se
 * seraient alors volé leurs graduations SANS erreur ni test rouge.
 *
 * La valeur est BOÎTÉE (`{ value }`) : la présence en cache se teste sur
 * l'entrée, jamais sur la valeur — un `compute()` retournant légitimement
 * `undefined` reste un hit au lieu d'être recalculé à chaque rendu.
 */
export const ZOOM_CACHE_SIZE = 8

export function createKeyedCache<T>(): (key: string, compute: () => T) => T {
  const byKey = new Map<string, { value: T }>()
  return (key, compute) => {
    const hit = byKey.get(key)
    if (hit) {
      // Ordre d'insertion de `Map` = ordre d'usage : l'entrée relue repasse en dernier.
      byKey.delete(key)
      byKey.set(key, hit)
      return hit.value
    }
    const value = compute()
    byKey.set(key, { value })
    if (byKey.size > ZOOM_CACHE_SIZE) byKey.delete(byKey.keys().next().value as string)
    return value
  }
}

function useZoomCache<T>(source: unknown, key: string, compute: () => T): T {
  // #891 — le cache n'est plus porté par une ref lue/écrite pendant le rendu
  // (`react-hooks/refs`) : c'est une fonction de mémoïsation à plusieurs
  // emplacements, créée UNE fois par identité de `source` (`useMemo`). Même purge
  // qu'avant (changement d'identité de `source`, comparaison `Object.is`) ; la
  // valeur rendue reste une fonction pure de (`source`, `key`), donc un rendu
  // abandonné ou un cache jeté par React ne coûte qu'un recalcul, jamais un écart.
  const cache = useMemo(() => ({ source, lookup: createKeyedCache<T>() }), [source])
  return cache.lookup(key, compute)
}

/** Règle sticky : invariante au scroll, ne dépend que du zoom et de l'étendue. */
const TimelineRuler = React.memo<{
  ticks: RulerTick[]
  todayLeftPx: number
  todayLabel: string
}>(function TimelineRuler({ ticks, todayLeftPx, todayLabel }) {
  return (
    <div className="mt-tlv__ruler" data-testid="timeline-ruler">
      {ticks.map((tick, i) => (
        <div
          key={i}
          className={[
            'mt-tlv__tick',
            tick.monthBoundary ? 'mt-tlv__tick--month' : '',
            tick.weekend ? 'mt-tlv__tick--weekend' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          style={{ left: `${tick.leftPx}px` }}
        >
          <span className="mt-tlv__tick-label">{tick.label}</span>
        </div>
      ))}
      {/* Badge TODAY sur la règle */}
      <div className="mt-tlv__today" style={{ left: `${todayLeftPx}px` }}>
        <span className="mt-tlv__today-badge" data-testid="timeline-today">
          {todayLabel}
        </span>
      </div>
    </div>
  )
})

/** Overlay week-end : jusqu'à plusieurs centaines de nœuds au zoom `day`. */
const TimelineWeekends = React.memo<{
  segments: Array<{ leftPx: number; widthPx: number }>
}>(function TimelineWeekends({ segments }) {
  return (
    <>
      {segments.map((seg, i) => (
        <div
          key={i}
          className="mt-tlv__weekend"
          style={{
            left: `${seg.leftPx}px`,
            width: `${seg.widthPx}px`,
            top: 'var(--ruler-height)',
          }}
          aria-hidden="true"
          data-testid="timeline-weekend"
        />
      ))}
    </>
  )
})

/**
 * En-tête d'accordéon catégorie (porte une icône SVG lucide → non gratuit ×12).
 *
 * #601 — maquette `Vue Timeline.dc.html` §B/§C (`sprint-85/maquette-vue-timeline.md`).
 * Partagé par les TROIS écrans qui montent la frise desktop (DEC-S85-005).
 *
 * STRUCTURE — le `<button>` EST la rangée entière (largeur du rail) :
 *  - c'est l'élément MESURÉ par `useTimelineViewport` (`headHeight`,
 *    `data-testid="timeline-group-head"`) → sa hauteur est FIXÉE en CSS (40 px),
 *    identique plié et déplié : le modèle vertical de la virtualisation (#69) ne
 *    saute pas au passage (critère 4) ;
 *  - toute la rangée est la cible de clic (maquette : « clic = toggleCollapse ») ;
 *  - l'identité visible (chevron, pastille, libellé, compteur) vit dans une
 *    CELLULE STICKY de la largeur de la gouttière (`--lane-header-w`). Avant #601
 *    c'est le bouton lui-même qui était `sticky` — avec une largeur égale à celle
 *    de son conteneur, il n'avait aucune marge pour glisser et le libellé sortait
 *    de l'écran dès `scrollLeft > 0` (signal de #592) ;
 *  - repliée, la PISTE de la rangée porte le résumé compact : un trait par
 *    événement, aux MÊMES coordonnées que les pastilles (`leftPx`/`widthPx`,
 *    gouttière comprise en CSS) → il suit zoom et défilement par construction.
 *
 * A11Y — nom accessible « <catégorie>, N produits » (`aria-label`, pluriel ICU) :
 * le chiffre nu n'est pas un nom. Pastille, compteur visible et résumé sont
 * `aria-hidden` : l'information est portée par le nom et `aria-expanded`. Aucun
 * élément interactif dans le bouton.
 */
interface TimelineGroupHeadProps {
  category: string
  /** Couleur de catégorie (`categoryColorsOf`) ; `null` → contour neutre (DEC-S85-006). */
  color: string | null
  /** Nombre de PRODUITS (lanes) de la catégorie — DEC-S85-001, pas d'événements. */
  productCount: number
  /** Nom accessible traduit (« <catégorie>, N produits »). */
  ariaLabel: string
  isCollapsed: boolean
  railWidth: number
  /** Résumé plié FENÊTRÉ, comparé par CONTENU (`NO_EVENTS` quand déplié). */
  summary: WindowedEvent[]
  onToggle: (category: string) => void
}

function TimelineGroupHeadView({
  category,
  color,
  productCount,
  ariaLabel,
  isCollapsed,
  railWidth,
  summary,
  onToggle,
}: TimelineGroupHeadProps) {
  return (
    <button
      type="button"
      className="mt-tlv__group-head"
      aria-expanded={!isCollapsed}
      aria-label={ariaLabel}
      onClick={() => onToggle(category)}
      style={{ width: `${railWidth}px` }}
      data-testid="timeline-group-head"
      data-category={category}
    >
      <span className="mt-tlv__group-cell" data-testid="timeline-group-cell">
        <ChevronRight
          className={isCollapsed ? 'mt-tlv__chev' : 'mt-tlv__chev mt-tlv__chev--open'}
          size={13}
          strokeWidth={1.5}
          aria-hidden="true"
        />
        <span
          className="mt-tlv__group-swatch"
          data-color={color === null ? 'none' : 'set'}
          // Aplat + filet de la couleur. Sans couleur (DEC-S85-006) : AUCUN style
          // inline, le CSS peint le contour neutre — même règle que la pastille
          // de la sidebar (`.mt-tlv-side__swatch`).
          style={color === null ? undefined : { backgroundColor: color, borderColor: color }}
          aria-hidden="true"
          data-testid="timeline-group-swatch"
        />
        <span className="mt-tlv__group-label" title={category}>
          {category}
        </span>
        <span className="mt-tlv__group-count" aria-hidden="true" data-testid="timeline-group-count">
          {productCount}
        </span>
      </span>
      {isCollapsed && (
        <span
          className="mt-tlv__group-summary"
          aria-hidden="true"
          data-testid="timeline-group-summary"
        >
          {summary.map(({ event }) => {
            // #594 — un ponctuel n'a pas de durée à dire : trait de 6 px CENTRÉ sur
            // sa date (maquette §C « ponctuel : 6px »), comme le pin l'est. Son
            // `widthPx` est une emprise réservée (libellé), pas une durée.
            const pin = eventKind(event) === 'single'
            return (
              <span
                key={`${event.resourceId}|${event.id}`}
                className={
                  event.extendedProps?.archived === true
                    ? 'mt-tlv__group-bar mt-tlv__group-bar--archived'
                    : 'mt-tlv__group-bar'
                }
                data-testid="timeline-group-summary-bar"
                data-event-id={event.id}
                data-event-kind={pin ? 'single' : 'duration'}
                style={{
                  left: `${pin ? event.leftPx - SUMMARY_PIN_WIDTH_PX / 2 : event.leftPx}px`,
                  width: `${pin ? SUMMARY_PIN_WIDTH_PX : event.widthPx}px`,
                  // Même source de couleur que la pastille (`EventPill`).
                  backgroundColor: event.color || 'var(--color-accent)',
                }}
              />
            )
          })}
        </span>
      )}
    </button>
  )
}

const TimelineGroupHead = React.memo(
  TimelineGroupHeadView,
  propsEqualByContent<TimelineGroupHeadProps>({ summary: sameWindowedEvents }),
)

interface TimelineLaneRowProps {
  resource: Resource
  /** Index de la lane DANS SA CATÉGORIE (a11y `aria-posinset`, modèle complet). */
  laneOrdinal: number
  setSize: number
  isCollapsed: boolean
  /** Fenêtre horizontale de la lane — comparée par CONTENU (`propsEqualByContent`). */
  windowed: WindowedEvent[]
  /** #595 — fantômes + connecteurs montés (fenêtrés), comparés par CONTENU. */
  recurrence: LaneRecurrenceMarks
  /**
   * #709 — Empilage de la lane (rangée et rang de chaque événement), identité stable
   * par niveau de zoom. `SINGLE_ROW_LAYOUT` pour une lane repliée.
   */
  layout: LaneLayout
  /** #709 — Hauteur ajoutée par les rangées au-delà de la première (px). */
  extraHeightPx: number
  /**
   * Index, dans `navLines`, de la RANGÉE 0 de cette lane (coordonnée clavier #81) ; les
   * rangées suivantes sont contiguës. -1 si la lane est hors navigation.
   */
  navLine0: number
  /** Clé de navigation (`navKeyOf`) de la pastille portant `tabIndex=0`, si elle est ici. */
  rovingKey: string | null
  locale: string
  /** #812 — jour de référence de l'état « passé » des pastilles. */
  today: Date
  t: EventDetailsTranslator
  onToggle: (resourceId: string) => void
  onSelect: (event: PositionedEvent) => void
  onPillKeyDown: (e: React.KeyboardEvent<HTMLButtonElement>, lane: number, evt: number) => void
  pillNodes: React.MutableRefObject<Map<string, HTMLButtonElement>>
}

/**
 * #349 — UNE lane (produit) + ses pastilles fenêtrées. `React.memo` : au scroll,
 * seules les lanes dont la fenêtre a réellement changé sont réconciliées ; les
 * autres sont sautées, y compris la construction de leur `aria-label` agrégé
 * (`buildEventAriaLabel` construit un `Intl.DateTimeFormat` par pastille).
 */
function TimelineLaneRowView({
  resource,
  laneOrdinal,
  setSize,
  isCollapsed,
  windowed,
  recurrence,
  layout,
  extraHeightPx,
  navLine0,
  rovingKey,
  locale,
  today,
  t,
  onToggle,
  onSelect,
  onPillKeyDown,
  pillNodes,
}: TimelineLaneRowProps) {
  return (
    <div
      // #596 — zébrure : une lane sur deux DANS SA CATÉGORIE, d'après le rang stable
      // `laneOrdinal` (et non `:nth-child`, faussé par la cale de virtualisation #69).
      className={laneOrdinal % 2 === 1 ? 'mt-tlv__lane mt-tlv__lane--alt' : 'mt-tlv__lane'}
      role="listitem"
      aria-posinset={laneOrdinal + 1}
      aria-setsize={setSize}
      style={
        // #709 — lane empilée : `timeline.css` ajoute `--mt-lane-extra` à `--lane-height`.
        extraHeightPx > 0 ? { ['--mt-lane-extra' as string]: `${extraHeightPx}px` } : undefined
      }
      data-testid="timeline-resource-row"
      // #709 — crochets : nombre de rangées (assertions) et hauteur ajoutée, que
      // `useTimelineViewport` retranche pour mesurer la hauteur de BASE d'une lane.
      data-lane-rows={isCollapsed ? 1 : layout.rows}
      data-lane-extra={extraHeightPx}
    >
      {/* #195 — Accordéon de 2e niveau : le label produit sticky devient un bouton
          toggle (mirror de `mt-tlv__group-head`). Bouton natif → clavier
          Enter/Espace + `aria-expanded` cohérents avec l'accordéon catégorie.
          Reste visible même collapsé (identifie la lane au scroll horizontal). */}
      <button
        type="button"
        className="mt-tlv__lane-label mt-tlv__lane-head"
        aria-expanded={!isCollapsed}
        onClick={() => onToggle(resource.id)}
        title={resource.title}
        data-testid="timeline-resource-head"
      >
        <ChevronRight
          className={isCollapsed ? 'mt-tlv__chev' : 'mt-tlv__chev mt-tlv__chev--open'}
          size={13}
          strokeWidth={1.5}
          aria-hidden="true"
        />
        <span className="mt-tlv__lane-head-text" data-testid="timeline-resource-title">
          {resource.title}
        </span>
      </button>
      {/* #595 — fantômes + connecteurs de série AVANT les pastilles : même contexte
          d'empilement, donc une occurrence réelle (de n'importe quelle série de la lane)
          est toujours peinte par-dessus. Non interactifs, hors roving tabindex. */}
      <RecurrenceMarks
        marks={recurrence}
        variant="desktop"
        rowByEventId={layout.rowByEventId}
        rowPitchPx={LANE_ROW_PITCH_PX.desktop}
      />
      {windowed.map(({ event, index: evtIdx }) => {
        // #709 — coordonnée clavier = (rangée de navigation, rang dans la rangée).
        const row = layout.rowOf[evtIdx] ?? 0
        const line = navLine0 + row
        const pos = layout.posInRow[evtIdx] ?? evtIdx
        const key = navKeyOf(line, pos)
        return (
          <EventPill
            key={event.id}
            event={event}
            ariaLabel={buildEventAriaLabel(event, locale, t)}
            past={event.past}
            today={today}
            onSelect={onSelect}
            tabIndex={rovingKey === key ? 0 : -1}
            navKey={key}
            rowOffsetPx={row * LANE_ROW_PITCH_PX.desktop}
            onKeyDown={(e) => onPillKeyDown(e, line, pos)}
            pillRef={(node) => {
              // Indexe le node pour `.focus()` ; nettoie à l'unmount (refs
              // pendantes au collapse ET au démontage par la virtualisation, #69).
              if (node) pillNodes.current.set(key, node)
              else pillNodes.current.delete(key)
            }}
          />
        )
      })}
    </div>
  )
}

const TimelineLaneRow = React.memo(
  TimelineLaneRowView,
  propsEqualByContent<TimelineLaneRowProps>({
    windowed: sameWindowedEvents,
    recurrence: sameRecurrenceMarks,
  }),
)

export interface TimelineFocusHandle {
  focus: () => void
}

export interface TimelineViewProps {
  events: FullCalendarEvent[]
  resources: Resource[]
  locale: string
  today?: Date
  /**
   * #absorb (gap A) — ouvre l'édition d'un event depuis le drawer desktop. Câblé par
   * `TimelineEditHost`. Absent → drawer lecture seule historique (aucune régression).
   */
  onEditEvent?: (event: PositionedEvent) => void
  /** #600 — archive ou désarchive un event depuis le drawer. Absent → pas de bouton. */
  onSetArchived?: (event: PositionedEvent, archived: boolean) => void
  /** #600 — pose le focus sur la frise quand l'event qui le portait vient d'en sortir. */
  focusRef?: React.Ref<TimelineFocusHandle>
  /**
   * #592 (DEC-S85-005) — CONTEXTE DE MONTAGE de la frise desktop, opt-in.
   *
   *  - `'embedded'` (défaut) : frise incrustée dans un autre écran (dashboard,
   *    fiche produit). Rendu HISTORIQUE, inchangé : barre d'outils + bulle `?`.
   *  - `'screen'` : écran cœur « Vue Timeline » (`/timeline`, seul à le passer).
   *    Ajoute la sidebar (accordéons, filtres de catégorie, légende, raccourcis),
   *    qui remplace la bulle `?`.
   *
   * Nommée d'après le CONTEXTE et non d'après un bloc (`showSidebar`) : les
   * boutons « Aujourd'hui » / « Nouvel événement » de la barre d'outils (#602)
   * sont eux aussi propres à l'écran et sont branchés sur cette même prop
   * (« Nouvel événement » exige EN PLUS le contexte du shell, cf. plus bas).
   * Traverse `TimelineEditHost` → `TimelineResponsive` sans code dédié ; les
   * variantes MOBILES ne la reçoivent pas (`TimelineResponsive` la retient).
   */
  layout?: 'embedded' | 'screen'
  /** #824 — période visible à l'écran (zoom et défilement compris), annoncée au parent. */
  onVisibleRangeChange?: (range: DateSpan) => void
  /**
   * #806 — marge de l'étendue, en jours de part et d'autre des events. Défaut : celle du
   * recadrage (`DESKTOP_RANGE_PAD_DAYS`). La fiche produit passe `DEFAULT_RANGE_PAD_DAYS`.
   */
  rangePadDays?: number
}

export const TimelineView: React.FC<TimelineViewProps> = ({
  events,
  resources,
  locale,
  today,
  onEditEvent,
  onSetArchived,
  focusRef,
  layout = 'embedded',
  onVisibleRangeChange,
  rangePadDays = DESKTOP_RANGE_PAD_DAYS,
}) => {
  const isScreen = layout === 'screen'
  const t = useTranslations()
  // #349 — `useTranslations()` ne garantit pas une identité stable entre deux
  // rendus. Passée telle quelle aux lanes mémoïsées, cette prop les invaliderait
  // toutes à chaque frame de scroll (le piège `React.memo` rappelé par l'issue).
  // On expose un accesseur stable qui délègue toujours au `t` le plus récent.
  // #891 — plus de ref écrite pendant le rendu (`react-hooks/refs`) : l'accesseur suit
  // désormais l'identité de `t`. En production `t` est mémoïsé par next-intl (il ne
  // change qu'avec la locale ou les messages, c'est-à-dire quand les libellés des lanes
  // DOIVENT changer) : aucune frame de scroll ne l'invalide. Le libellé rendu reste
  // celui du `t` courant — une ref écrite en effet l'aurait au contraire PÉRIMÉ d'un
  // rendu sur une lane re-rendue dans la même passe qu'un changement de locale.
  const translate = useCallback<EventDetailsTranslator>((key, values) => t(key, values), [t])
  // #593 — zoom CONTINU (px/jour) ; les frises mobiles gardent `zoomReducer` à paliers.
  const [zoom, dispatch] = useReducer(continuousZoomReducer, initialContinuousZoomState)
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  // #195 — Accordéon de 2e niveau : état collapse par PRODUIT (lane), keyé par
  // `resource.id`. Indépendant de `collapsed` (catégorie) : replier un produit
  // n'affecte ni les autres produits ni la catégorie parente. Même préservation
  // de scroll que le collapse catégorie (aucun mécanisme explicite — le conteneur
  // scrollable garde son scrollLeft/Top au re-rendu React).
  const [collapsedResources, setCollapsedResources] = useState<Record<string, boolean>>({})
  const [selected, setSelected] = useState<PositionedEvent | null>(null)
  // #316 — callback stabilisé (deps vides, `setSelected` est stable) : passé à
  // `EventDrawer` → `useFocusTrap`. Historique BUG-S44-001 : une lambda inline
  // rejouait le trap à chaque rendu ; depuis #858 (S121) le piège lit `onEscape`
  // dans une ref, la stabilisation n'est plus requise par lui.
  const closeDrawer = useCallback(() => setSelected(null), [])
  // #349 — Bascules d'accordéon stabilisées (mise à jour fonctionnelle → aucune
  // dépendance) : elles sont des props des composants mémoïsés.
  const toggleCategory = useCallback((category: string) => {
    setCollapsed((prev) => ({ ...prev, [category]: !(prev[category] ?? false) }))
  }, [])
  const toggleResource = useCallback((resourceId: string) => {
    setCollapsedResources((prev) => ({ ...prev, [resourceId]: !(prev[resourceId] ?? false) }))
  }, [])
  // #592 — MASQUAGE de catégorie (filtres de la sidebar), keyé par catégorie.
  // DISTINCT de `collapsed` : replier garde l'en-tête d'accordéon et retire les
  // lanes ; masquer retire la catégorie ENTIÈRE (en-tête, lanes, minimap). Les
  // deux états sont indépendants : masquer puis réafficher rend la catégorie
  // dans l'état de repli où elle était. Bascule stable (même motif que
  // `toggleCategory`) : c'est une prop de la sidebar mémoïsée.
  const [hiddenCats, setHiddenCats] = useState<Record<string, boolean>>({})
  const toggleHiddenCategory = useCallback((category: string) => {
    setHiddenCats((prev) => ({ ...prev, [category]: !(prev[category] ?? false) }))
  }, [])
  const scrollRef = useRef<HTMLDivElement>(null)
  const railRef = useRef<HTMLDivElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const tooltipRef = useRef<EventTooltipHandle>(null)
  const [viewportStart, setViewportStart] = useState(0)

  const now = useMemo(() => today ?? new Date(), [today])

  const dayWidth = zoom.pxPerDay

  const { rangeStart, totalDays } = useMemo(
    () => computeRange(events, now, rangePadDays),
    [events, now, rangePadDays],
  )

  // #392 — `trackWidth` = étendue TEMPORELLE en px (repère piste) ; `railWidth`
  // = largeur réellement défilable, gouttière d'en-tête comprise (repère rail).
  // Distinguer les deux est ce qui garde la minimap exacte : elle représente la
  // piste, pas la gouttière.
  const trackWidth = useMemo(() => totalDays * dayWidth, [totalDays, dayWidth])
  const railWidth = trackWidth + LANE_TRACK_OFFSET_PX

  // #349 — Source des recalculs déclenchés par le zoom : tout ce qui n'est PAS
  // le niveau de zoom. Tant que cette identité ne change pas, un aller-retour de
  // zoom réutilise les résultats déjà calculés (cf. `useZoomCache`).
  const zoomSource = useMemo(
    () => ({ rangeStart, totalDays, locale }),
    [rangeStart, totalDays, locale],
  )

  // #349 — La règle est dominée par les `Intl.format` (une par graduation,
  // jusqu'à ~460 au zoom `day`) : mémoïsée PAR échelle, pas seulement pour la
  // dernière visitée.
  // Clé COMPOSITE : la règle dépend de l'unité de graduation ET de la largeur de
  // jour (#593 : unité dérivée de l'échelle par seuils, `tickUnitForScale`).
  const tickUnit = tickUnitForScale(dayWidth)
  const scaleTicks = useZoomCache(zoomSource, `${tickUnit}|${dayWidth}`, () =>
    tickUnit === 'hour'
      ? NO_TICKS
      : buildRulerTicksForScale(rangeStart, totalDays, dayWidth, locale),
  )

  // #349 — Positionnement en DEUX passes : la géométrie en jours (parsing des
  // dates, O(n) et coûteuse) ne dépend pas du zoom et n'est calculée qu'au
  // changement d'événements / d'étendue ; seule la mise à l'échelle px/jour est
  // refaite au zoom, et elle est elle-même mémoïsée par niveau.
  const indexedEvents = useMemo(
    () => indexEventsByResource(events, rangeStart, now),
    [events, rangeStart, now],
  )
  // `scaleEventPositions` ne consomme que la largeur de jour → clé suffisante.
  // #746 — réserves de libellé (pin long, libellé extérieur) posées ici, AVANT l'empilage :
  // estimation pure, identique à chaque niveau de zoom (`label-reserve.ts`).
  const eventsByResource = useZoomCache(indexedEvents, `${dayWidth}`, () =>
    applyLabelReserves(scaleEventPositions(indexedEvents, dayWidth), 'desktop'),
  )
  // #595 — Marques de récurrence (fantômes + connecteurs), mêmes deux passes : dates en
  // jours (invariantes au zoom, coupées à l'étendue EXISTANTE — jamais étirée), puis mise
  // à l'échelle mémoïsée par niveau. `trackWidth` ne dépend que de `dayWidth` une fois
  // `totalDays` fixé par la source.
  const recurrenceIndex = useMemo(
    () => indexRecurrenceByResource(events, rangeStart, totalDays),
    [events, rangeStart, totalDays],
  )
  const recurrenceByResource = useZoomCache(recurrenceIndex, `${dayWidth}`, () =>
    scaleRecurrenceMarks(recurrenceIndex, dayWidth, trackWidth),
  )

  // #709 — Empilage en rangées de chaque lane (maquette `layoutLane`). Dépend du zoom
  // (gap et réservation des ponctuels en px) : recalculé quand `eventsByResource` change
  // d'identité, c'est-à-dire au changement de niveau ou d'événements — jamais au scroll.
  const laneLayouts = useMemo(
    () => layoutLanes(eventsByResource, { gapPx: LANE_GAP_PX.desktop }),
    [eventsByResource],
  )

  const resourcesByCategory = useMemo(() => groupResourcesByCategory(resources), [resources])

  const groups = useMemo(() => Object.entries(resourcesByCategory), [resourcesByCategory])

  // #592 — Catégories masquées par les filtres, dérivées UNE fois ici, EN AMONT
  // de tout ce qui calcule une géométrie ou une coordonnée clavier : modèle
  // vertical, `navLanes` (#81) et rendu consomment `visibleGroups`, jamais
  // `groups`. C'est le risque n°1 du plan : filtrer seulement au rendu décalerait
  // les index « lane:event » de la navigation clavier et les tops de la
  // virtualisation (#69) sous une catégorie masquée. Aucun masquage → même
  // identité que `groups` (aucune mémoïsation aval invalidée).
  const hiddenResourceIds = useMemo(() => {
    const ids = new Set<string>()
    for (const r of resources) if (hiddenCats[r.category] ?? false) ids.add(r.id)
    return ids
  }, [resources, hiddenCats])
  const visibleGroups = useMemo(
    () =>
      hiddenResourceIds.size === 0
        ? groups
        : groups.filter(([category]) => !(hiddenCats[category] ?? false)),
    [groups, hiddenCats, hiddenResourceIds],
  )

  // #592 (DEC-S85-006) — couleur de chaque catégorie : table UNIQUE, que la
  // pastille d'en-tête de catégorie (#601) consommera aussi.
  const categoryColors = useMemo(() => categoryColorsOf(resources), [resources])

  // #601 — Événements de chaque catégorie REPLIÉE (résumé compact, maquette §C),
  // tous produits confondus — y compris un produit replié individuellement :
  // c'est la catégorie qu'on résume. Seules les catégories repliées ET visibles
  // sont concaténées ; recalculé au zoom (`eventsByResource` change d'identité),
  // jamais au défilement. Le fenêtrage horizontal est fait dans la pré-passe.
  const collapsedCategoryEvents = useMemo(() => {
    const byCategory = new Map<string, PositionedEvent[]>()
    for (const [category, resList] of visibleGroups) {
      if (!(collapsed[category] ?? false)) continue
      const all: PositionedEvent[] = []
      for (const resource of resList) {
        const laneEvents = eventsByResource.get(resource.id)
        // Boucle et non `push(...laneEvents)` : l'étalement passe chaque élément
        // en argument et dépasse la pile au-delà de ~10⁵ événements.
        if (laneEvents) for (const event of laneEvents) all.push(event)
      }
      byCategory.set(category, all)
    }
    return byCategory
  }, [visibleGroups, collapsed, eventsByResource])

  // #69 — VIRTUALISATION. `geometryKey` force une remesure quand la géométrie du
  // rail change sans qu'aucun scroll ne survienne (zoom, étendue, collapse d'une
  // catégorie, arrivée de nouveaux events, #592 masquage d'une catégorie).
  const geometryKey = useMemo(
    () =>
      `${dayWidth}|${totalDays}|${resources.length}|${JSON.stringify(collapsed)}|${JSON.stringify(hiddenCats)}`,
    [dayWidth, totalDays, resources.length, collapsed, hiddenCats],
  )
  const viewport = useTimelineViewport(scrollRef, railRef, geometryKey)
  const { ensureVisible, resync, syncNow } = viewport

  // #349 — `useTimelineViewport` republie un OBJET `metrics` neuf à chaque
  // franchissement de bande, même quand les trois hauteurs sont identiques
  // (elles le sont presque toujours). On fige l'identité sur la VALEUR : sans
  // cela `verticalModel` — donc `focusNav`, donc `onPillKeyDown` — changerait
  // d'identité à chaque bande franchie et casserait toutes les mémoïsations
  // en aval. (Le correctif à la source vit dans `useTimelineViewport`, hors
  // périmètre de cette issue.)
  //
  // #891 — le figeage par ref (lue/écrite pendant le rendu, `react-hooks/refs`) est
  // retiré : il est désormais REDONDANT avec le correctif à la source (#351).
  // `useTimelineViewport` ne publie un nouvel objet `metrics` que si l'une des trois
  // hauteurs a changé (`metricsEqual` dans `sync`, objet repris tel quel par les
  // autres chemins) — exactement la condition `sameMetrics` qu'appliquait la ref.
  // Même identité, mêmes transitions.
  const metrics = viewport.metrics

  // #709 — Hauteur ajoutée par l'empilage à chaque lane (0 pour une lane mono-rangée
  // ou repliée : ses pastilles ne sont pas rendues, elle garde la hauteur de base).
  const laneExtraOf = useCallback(
    (resourceId: string) =>
      (collapsedResources[resourceId] ?? false)
        ? 0
        : laneExtraHeightPx(laneLayouts.get(resourceId)?.rows ?? 1, LANE_ROW_PITCH_PX.desktop),
    [collapsedResources, laneLayouts],
  )

  // Modèle vertical (tops en px de chaque liste de lanes / de chaque lane). #709 —
  // hauteurs VARIABLES : base mesurée + pas de rangée × (rangées − 1), calculées ici et
  // jamais relues dans le DOM (pas de boucle mesure → rendu).
  const verticalModel = useMemo(
    () =>
      buildVerticalModel(
        visibleGroups,
        collapsed,
        metrics,
        (resource) => metrics.laneHeight + laneExtraOf(resource.id),
      ),
    [visibleGroups, collapsed, metrics, laneExtraOf],
  )

  // #69 — La virtualisation VERTICALE ne s'enclenche qu'au-delà du seuil : en
  // dessous, monter toutes les lanes coûte moins cher que les fenêtrer.
  //
  // ⚠ #467 (Sprint 64) — CORRECTION D'UNE HYPOTHÈSE FAUSSE. Ce commentaire
  // affirmait que « les parcours E2E / frises modestes gardent un DOM complet,
  // cf. ADR-007 ». C'EST FAUX POUR L'E2E, et mesuré : la suite sème une catégorie
  // et un produit par spec SANS JAMAIS NETTOYER, donc le compte de test franchit
  // le seuil en cours de run — 76 puis 99 lanes relevées sur deux runs CI, 62 en
  // local. Les lanes hors bande ne sont alors plus montées, y compris celle que la
  // spec vient de semer : deux tests de `timeline.spec.ts` échouaient sur un nœud
  // INEXISTANT (et disparaissaient dès qu'on les isolait, ce qui a fait conclure
  // « indéterminé » à deux agents au Sprint 63).
  //
  // Le comportement de PRODUCTION n'est pas en cause et n'a pas été touché : la
  // virtualisation reste la bonne optimisation. C'est l'HYPOTHÈSE SUR L'E2E qui
  // était fausse. La parade vit côté test — `frontend/e2e/support/timeline-lanes.ts`
  // (`revealSeededLane`), à appeler par toute spec qui asserte une lane semée.
  // Diagnostic complet : `docs/memory/sprints/sprint-64/diagnostic-rouge-latent-timeline.md`.
  // Ne pas relever `LANE_VIRTUALIZATION_MIN_ROWS` pour faire passer un test.
  const verticalBand =
    verticalModel.visibleLaneCount >= LANE_VIRTUALIZATION_MIN_ROWS
      ? viewport.vertical
      : UNBOUNDED_BAND

  // #392 — `windowEvents` teste des `leftPx` (repère PISTE) contre la bande
  // mesurée, publiée en repère RAIL (dérivée de `scrollLeft`) : on la ramène en
  // repère piste. Sans ce recalage, la fenêtre de rendu serait décalée de la
  // gouttière — masqué par l'overscan de 600px, donc INVISIBLE en test et
  // dormant jusqu'au jour où l'overscan serait réduit. L'identité de la bande
  // reste stable tant que celle de `viewport.horizontal` l'est (hystérésis #69),
  // et `±Infinity` traverse la soustraction : `UNBOUNDED_BAND` (jsdom, conteneur
  // non mesurable) reste non bornée → rendu complet, comme avant.
  const horizontalBand = useMemo(
    () => ({
      start: viewport.horizontal.start - LANE_TRACK_OFFSET_PX,
      end: viewport.horizontal.end - LANE_TRACK_OFFSET_PX,
    }),
    [viewport.horizontal],
  )

  // #593 — Graduations horaires : jusqu'à huit par jour, elles ne sont GÉNÉRÉES que pour
  // les jours de la bande rendue (marge de rendu comprise, même fenêtrage que les
  // pastilles), jamais sur toute l'étendue. Bornes au jour entier : un défilement dans la
  // même journée ne les recalcule pas. Les autres unités restent rendues en entier.
  const hourStartDay = tickUnit === 'hour' ? Math.floor(horizontalBand.start / dayWidth) : 0
  const hourEndDay = tickUnit === 'hour' ? Math.ceil(horizontalBand.end / dayWidth) : 0
  const ticks = useMemo(
    () =>
      tickUnit === 'hour'
        ? buildRulerTicksForScale(rangeStart, totalDays, dayWidth, locale, {
            startDay: hourStartDay,
            endDay: hourEndDay,
          })
        : scaleTicks,
    [tickUnit, scaleTicks, rangeStart, totalDays, dayWidth, locale, hourStartDay, hourEndDay],
  )

  // #81 — Modèle plat de navigation clavier : la « grille » des lanes VISIBLES
  // (catégorie non collapsée). L'ordre suit le rendu (catégories puis ressources).
  // Les lanes des catégories collapsées sont EXCLUES (pastilles non rendues → non
  // focusables). #592 — idem pour les catégories MASQUÉES (`visibleGroups`).
  // #709 — une entrée par RANGÉE d'empilage (et non plus par lane) : une lane de trois
  // rangées fournit trois lignes consécutives, chacune triée par date. ↑/↓ passent
  // ainsi d'une rangée à l'autre DANS la lane avant de changer de lane, et ←/→ suivent
  // l'ordre de lecture visuel. Une lane vide garde UNE ligne vide (sautée par la nav).
  const navLines = useMemo(() => {
    const lines: Array<{ resourceId: string; row: number; events: PositionedEvent[] }> = []
    const line0ByResource = new Map<string, number>()
    for (const [category, resList] of visibleGroups) {
      if (collapsed[category] ?? false) continue
      for (const resource of resList) {
        // #195 — Une lane produit collapsée n'a plus de pastilles rendues → on
        // l'exclut aussi de la nav clavier (comme les catégories collapsées),
        // sinon ←→↑↓ cibleraient des pastilles masquées (bug focus).
        if (collapsedResources[resource.id] ?? false) continue
        const laneEvents = eventsByResource.get(resource.id) || []
        const layout = laneLayouts.get(resource.id) ?? SINGLE_ROW_LAYOUT
        line0ByResource.set(resource.id, lines.length)
        layout.lines.forEach((indices, row) => {
          lines.push({ resourceId: resource.id, row, events: indices.map((i) => laneEvents[i]) })
        })
      }
    }
    return { lines, line0ByResource }
  }, [visibleGroups, collapsed, collapsedResources, eventsByResource, laneLayouts])
  const navLanes = navLines.lines

  // #81 — Roving tabindex : la pastille active (celle qui porte tabIndex=0) est
  // repérée par sa RESSOURCE (`resourceId`), PAS par un index de lane. Motif
  // (MAJEUR-2) : `navLanes` rétrécit quand une catégorie AU-DESSUS se collapse → un
  // index de lane mémorisé glisserait vers une AUTRE ressource. Une clé resource-keyée
  // est stable face au collapse/expand. #709 — l'événement est repéré par son `id` (et
  // non plus par son index) : un changement de zoom ré-empile la lane et déplacerait
  // un index de rangée. `null` = aucune encore focalisée → la 1re pastille non vide
  // devient l'arrêt par défaut.
  const [activeNav, setActiveNav] = useState<{ resourceId: string; eventId: string } | null>(null)
  // Index des nodes DOM des pastilles (clé "laneIdx:evtIdx") pour `.focus()`.
  const pillNodes = useRef(new Map<string, HTMLButtonElement>())

  // Lookup resourceId → index de sa RANGÉE 0 dans `navLanes` (le rendu itère par
  // ressource ; on retrouve ainsi la coordonnée de navigation de chaque pastille).
  const laneIndexByResource = navLines.line0ByResource

  // Première pastille non vide de la frise (fallback de l'arrêt de tabulation).
  const firstNav = useMemo(() => {
    const lane = navLanes.findIndex((l) => l.events.length > 0)
    return lane === -1 ? null : { lane, evt: 0 }
  }, [navLanes])

  // La pastille qui porte tabIndex=0 : l'active si sa RESSOURCE est toujours
  // visible ET son index d'event toujours valide, sinon la 1re. On dérive la
  // coordonnée de lane à la volée depuis `resourceId` → immunisé au glissement
  // d'index provoqué par le collapse d'une catégorie au-dessus (MAJEUR-2).
  const rovingNav = useMemo(
    () => resolveRovingNav(activeNav, navLanes, laneIndexByResource, firstNav),
    [activeNav, navLanes, laneIndexByResource, firstNav],
  )
  const rovingKey = rovingNav === null ? null : navKeyOf(rovingNav.lane, rovingNav.evt)

  // #69 — Cible de focus EN ATTENTE. La virtualisation démonte les pastilles hors
  // fenêtre : une cible clavier peut ne pas encore exister dans le DOM au moment
  // où on veut la focaliser. On mémorise la coordonnée, on élargit la fenêtre de
  // rendu (`ensureVisible`), et on focalise dès que le node apparaît (effet
  // post-rendu ci-dessous). Sans ce relais, ↑↓←→ « sauteraient » les événements
  // hors fenêtre (critère d'acceptation n°5).
  // La cible PÉRIME (`PENDING_FOCUS_TTL_MS`) : sans cela, une cible jamais montée
  // (lane repliée entre-temps, données rafraîchies) resterait armée et volerait le
  // focus bien plus tard, au moment où le node réapparaîtrait.
  const pendingFocusRef = useRef<{ key: string; at: number } | null>(null)
  const flushPendingFocus = useCallback(() => {
    const pending = pendingFocusRef.current
    if (pending === null) return
    if (performance.now() - pending.at > PENDING_FOCUS_TTL_MS) {
      pendingFocusRef.current = null
      return
    }
    const node = pillNodes.current.get(pending.key)
    if (!node) return
    pendingFocusRef.current = null
    node.focus()
    node.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    // La cible est atteinte : on recale la fenêtre de rendu sur ce qui est
    // réellement visible, sinon les élargissements successifs d'`ensureVisible`
    // finiraient par remonter toute la frise.
    resync()
  }, [resync])

  // Volontairement SANS tableau de dépendances : rejoue après CHAQUE rendu, donc
  // aussi après celui qui monte enfin la pastille visée. No-op (une lecture de
  // ref) quand aucune cible n'est en attente.
  useEffect(flushPendingFocus)

  // Déplace le focus. Reçoit des coordonnées (lane, evt) — inchangé pour
  // `onPillKeyDown` — mais mémorise l'état en resource-keyé (MAJEUR-2 : stable au
  // collapse).
  // MAJEUR-1 : `scrollIntoView` explicite — le scroll natif de `.focus()` ne
  // garantit pas le défilement du conteneur de lanes vertical NI du rail
  // horizontal → sans ça la pastille focalisée peut rester hors écran sur ↑↓←→.
  const focusNav = useCallback(
    (lane: number, evt: number) => {
      const target = navLanes[lane]
      if (!target) return
      const event = target.events[evt]
      if (!event) return
      setActiveNav({ resourceId: target.resourceId, eventId: event.id })

      // Élargit la fenêtre de rendu à la cible AVANT de tenter le focus.
      // #709 — bande verticale = la RANGÉE de la cible (lane à hauteur variable).
      const rowTop =
        (verticalModel.laneTops.get(target.resourceId) ?? 0) +
        target.row * LANE_ROW_PITCH_PX.desktop
      // #594 — intervalle réel (un pin déborde à gauche de sa date).
      const extent = eventTrackExtent(event)
      // #392 — `useTimelineViewport` publie ses bandes en repère RAIL (elles
      // viennent de `scrollLeft`) : on y convertit la cible, qui est en repère
      // piste. Sans ça les deux repères se mélangeraient dans le même état.
      ensureVisible(
        {
          start: LANE_TRACK_OFFSET_PX + extent.start,
          end: LANE_TRACK_OFFSET_PX + extent.end,
        },
        { start: rowTop, end: rowTop + metrics.laneHeight },
      )

      pendingFocusRef.current = { key: navKeyOf(lane, evt), at: performance.now() }
      // Cas nominal (cible déjà montée) : focus immédiat, aucun rendu supplémentaire.
      flushPendingFocus()
    },
    [navLanes, verticalModel, ensureVisible, metrics.laneHeight, flushPendingFocus],
  )

  // #81 — Navigation clavier déléguée par `EventPill`. ←→ dans/entre lanes,
  // ↑↓ entre lanes (colonne conservée + clampée), Home/End extrémités globales.
  const onPillKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, lane: number, evt: number) => {
      const lanes = navLanes
      if (lanes.length === 0) return

      const nextNonEmptyLane = (from: number, dir: 1 | -1): number => {
        let i = from
        while (i >= 0 && i < lanes.length) {
          if (lanes[i].events.length > 0) return i
          i += dir
        }
        return -1
      }

      switch (e.key) {
        case 'ArrowRight': {
          e.preventDefault()
          if (evt + 1 < lanes[lane].events.length) {
            focusNav(lane, evt + 1)
          } else {
            const nl = nextNonEmptyLane(lane + 1, 1)
            if (nl !== -1) focusNav(nl, 0)
          }
          break
        }
        case 'ArrowLeft': {
          e.preventDefault()
          if (evt - 1 >= 0) {
            focusNav(lane, evt - 1)
          } else {
            const pl = nextNonEmptyLane(lane - 1, -1)
            if (pl !== -1) focusNav(pl, lanes[pl].events.length - 1)
          }
          break
        }
        case 'ArrowDown': {
          e.preventDefault()
          const nl = nextNonEmptyLane(lane + 1, 1)
          if (nl !== -1) focusNav(nl, Math.min(evt, lanes[nl].events.length - 1))
          break
        }
        case 'ArrowUp': {
          e.preventDefault()
          const pl = nextNonEmptyLane(lane - 1, -1)
          if (pl !== -1) focusNav(pl, Math.min(evt, lanes[pl].events.length - 1))
          break
        }
        case 'Home': {
          e.preventDefault()
          const fl = nextNonEmptyLane(0, 1)
          if (fl !== -1) focusNav(fl, 0)
          break
        }
        case 'End': {
          e.preventDefault()
          const ll = nextNonEmptyLane(lanes.length - 1, -1)
          if (ll !== -1) focusNav(ll, lanes[ll].events.length - 1)
          break
        }
        default:
          break
      }
    },
    [navLanes, focusNav],
  )

  // #592 — La minimap ne représente que le VISIBLE (maquette : `visibleLanes()`
  // filtre les catégories masquées). L'ÉTENDUE (`computeRange`), elle, reste
  // calculée sur tous les événements : masquer une catégorie ne doit ni
  // redimensionner la piste ni déplacer le défilement.
  const minimapEvents = useMemo(
    () =>
      hiddenResourceIds.size === 0
        ? events
        : events.filter((e) => !hiddenResourceIds.has(e.resourceId)),
    [events, hiddenResourceIds],
  )
  const visibleProductCount = useMemo(
    () => visibleGroups.reduce((n, [, resList]) => n + resList.length, 0),
    [visibleGroups],
  )
  const buckets = useMemo(
    () => buildMinimapBuckets(minimapEvents, rangeStart, totalDays),
    [minimapEvents, rangeStart, totalDays],
  )

  // #592 — Sidebar (écran `/timeline` seulement, DEC-S85-005).
  const sidebarId = useId()
  const sidebarPanel = useTimelineSidebarPanel(isScreen)
  // #891 — tout ce que le rendu consomme est extrait ICI : passer la ref du bouton via
  // l'objet (`sidebarPanel.buttonRef`) dans le JSX fait traiter l'objet entier comme une
  // ref par `react-hooks/refs`, et chacune de ses autres lectures au rendu serait
  // signalée. Pur renommage.
  const {
    open: sidebarPanelOpen,
    closeAndRestoreFocus: closeSidebarPanel,
    panelRef: sidebarPanelRef,
    buttonRef: sidebarButtonRef,
    toggle: toggleSidebarPanel,
  } = sidebarPanel
  const eventCounts = useMemo(() => countEventsByCategory(events, resources), [events, resources])
  // Liste des filtres : TOUTES les catégories (`groups`, pas `visibleGroups`) —
  // une catégorie masquée doit rester dans la liste pour pouvoir être réaffichée.
  const sidebarCategories = useMemo<TimelineSidebarCategory[]>(
    () =>
      isScreen
        ? groups.map(([name]) => ({
            name,
            color: categoryColors[name] ?? null,
            eventCount: eventCounts[name] ?? 0,
            hidden: hiddenCats[name] ?? false,
          }))
        : [],
    [isScreen, groups, categoryColors, eventCounts, hiddenCats],
  )
  // Maquette `collapseAll(v)` : pose `collapsed[cat] = v` pour TOUTES les
  // catégories, masquées comprises (leur état de repli est ainsi cohérent quand
  // on les réaffiche). N'altère pas `hiddenCats`.
  const collapseAllCategories = useCallback(
    (value: boolean) => {
      setCollapsed(Object.fromEntries(groups.map(([category]) => [category, value])))
    },
    [groups],
  )

  const weekendSegments = useMemo(
    () => buildWeekendSegments(rangeStart, totalDays, zoomLevelForScale(dayWidth), dayWidth),
    [rangeStart, totalDays, dayWidth],
  )

  const todayLeftPx = useMemo(
    () => daysBetween(rangeStart, now) * dayWidth,
    [rangeStart, now, dayWidth],
  )

  // Fenêtre visible (fraction) pour la minimap : dérivée du scroll + largeur.
  const [viewportRatio, setViewportRatio] = useState(1)
  // #824 — défilement et largeur BRUTS : `viewportStart` / `viewportRatio` sont bornés pour la minimap.
  const [scrollPx, setScrollPx] = useState(0)
  const [clientPx, setClientPx] = useState(0)

  /* ==========================================================================
   * #449 — ANCRE TEMPORELLE DU DÉFILEMENT
   *
   * `scrollLeft` est une longueur en PIXELS ; l'échelle px/jour, elle, change à
   * chaque niveau de zoom. Une valeur posée à une échelle donnée n'a donc plus
   * aucun sens à l'échelle suivante : au zoom arrière la piste rétrécit, le
   * navigateur RABAT (`clamp`) le `scrollLeft` périmé sur `scrollWidth -
   * clientWidth` et la frise saute au bord droit. Les pastilles de la zone
   * regardée sortent alors de la bande de virtualisation (`OVERSCAN_X_PX`) et ne
   * sont plus montées du tout — la frise paraît VIDE alors que les lanes
   * restent visibles. Mesuré au défaut : `scrollLeft` 31348 pour un
   * `scrollWidth - clientWidth` de 31348, à l'unité près.
   *
   * On mémorise donc la position en JOURS et non en pixels — grandeur INVARIANTE
   * au zoom — et on la re-projette à la nouvelle échelle.
   *
   * REPÈRE : l'ancre est le jour de la PISTE qui affleure le bord droit de
   * l'en-tête de lane sticky, soit exactement `scrollLeft / dayWidth`. C'est le
   * même repère (et la même formule, à l'envers) que celui délibérément retenu
   * par #392 quinze lignes plus bas pour `offsetDays` — pas le repère RAIL du
   * centrage initial, qui ajoute `LANE_TRACK_OFFSET_PX`. Les deux ne
   * sont pas interchangeables ; réutiliser celui de #392 garantit qu'un jour
   * visible AVANT le zoom reste visible APRÈS, et jamais SOUS l'en-tête.
   * ========================================================================== */
  const anchorDaysRef = useRef(0)
  const lastDayWidthRef = useRef(dayWidth)
  /**
   * Dernière ancre posée par le code (par opposition à un défilement de
   * l'utilisateur). Tant que `anchorDaysRef` lui est égale, personne n'a pris la
   * main et le recentrage automatique sur aujourd'hui reste légitime.
   */
  const autoAnchorRef = useRef(0)
  /**
   * #876 — Vrai quand la dernière ancre posée par le code est celle de `T` (aujourd'hui
   * au bord) : un changement d'étendue la rejoue alors au bord, pas au centre d'ouverture.
   */
  const todayAtEdgeRef = useRef(false)
  /**
   * #593 — Ancre du zoom à la molette : jour sous le curseur (en JOURS, #449) et
   * abscisse du curseur dans le conteneur. Posée par l'écouteur `wheel`, consommée
   * par la re-projection : le jour regardé reste sous le curseur, pas au bord gauche.
   */
  const cursorAnchorRef = useRef<{ day: number; x: number } | null>(null)

  /**
   * Relève l'ancre depuis le DOM. Le garde d'échelle est ESSENTIEL : entre le
   * rendu qui change `dayWidth` et l'effet qui re-projette, `scrollLeft` est
   * précisément la valeur périmée rabattue par le navigateur. L'enregistrer
   * écraserait l'ancre par le défaut même que l'on corrige.
   */
  const recordScrollAnchor = useCallback(() => {
    const el = scrollRef.current
    if (!el || dayWidth <= 0 || dayWidth !== lastDayWidthRef.current) return
    anchorDaysRef.current = el.scrollLeft / dayWidth
  }, [dayWidth])

  // #392 — La minimap cartographie la PISTE (buckets d'events par jour), pas le
  // rail : on retire la gouttière de `scrollLeft` avant de normaliser, sinon la
  // fenêtre dérive de `LANE_TRACK_OFFSET_PX / trackWidth` sur toute la course.
  const syncViewportFromScroll = useCallback(() => {
    const el = scrollRef.current
    if (!el || trackWidth === 0) return
    recordScrollAnchor()
    setViewportStart(Math.max(0, (el.scrollLeft - LANE_TRACK_OFFSET_PX) / trackWidth))
    setViewportRatio(Math.min(1, el.clientWidth / trackWidth))
    setScrollPx(el.scrollLeft)
    setClientPx(el.clientWidth)
  }, [trackWidth, recordScrollAnchor])

  // #69 — La synchronisation de la minimap déclenchait un `setState` (donc un
  // re-rendu COMPLET de la frise) à CHAQUE événement `scroll` : c'était le premier
  // poste de coût du scroll horizontal mesuré en baseline (33,8 ms/frame à 1000
  // events). On la coalesce à une fois par frame ; la minimap reste synchrone à
  // l'œil (elle est mise à jour avant la peinture suivante).
  const scrollFrameRef = useRef<number | null>(null)
  const onScrollThrottled = useCallback(() => {
    if (scrollFrameRef.current !== null) return
    scrollFrameRef.current = requestAnimationFrame(() => {
      scrollFrameRef.current = null
      syncViewportFromScroll()
    })
  }, [syncViewportFromScroll])

  useEffect(
    () => () => {
      if (scrollFrameRef.current !== null) cancelAnimationFrame(scrollFrameRef.current)
    },
    [],
  )

  useEffect(() => {
    syncViewportFromScroll()
  }, [syncViewportFromScroll, dayWidth, totalDays])

  // #824 — annonce la période visible au parent, une fois la frise mesurée. Premier jour visible =
  // `scrollLeft` (repère « ancre » ci-dessus : l'en-tête fixe couvre les premiers pixels du rail).
  // Largeur visible = `clientWidth` moins la gouttière. Les deux sont bornés à l'étendue de la piste.
  const announceVisibleSpan = useVisibleSpanAnnouncer(onVisibleRangeChange)
  useEffect(() => {
    const startPx = Math.min(Math.max(0, scrollPx), trackWidth)
    const span = visibleWindowSpan({
      rangeStart,
      startPx,
      widthPx: Math.min(clientPx - LANE_TRACK_OFFSET_PX, trackWidth),
      pxPerDay: dayWidth,
    })
    if (!span) return
    announceVisibleSpan(span)
  }, [announceVisibleSpan, scrollPx, clientPx, rangeStart, trackWidth, dayWidth])

  // Applique offsetDays (raccourcis [ ] / T) au scroll horizontal. `T` pose aussi
  // aujourd'hui au bord (`scrollToToday`), à la même position (#876).
  const lastOffsetRef = useRef(0)
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    if (zoom.offsetDays !== lastOffsetRef.current) {
      lastOffsetRef.current = zoom.offsetDays
      // #392 — VOLONTAIREMENT laissé en repère piste : `scrollLeft = N*dayWidth`
      // amène le jour N à `LANE_TRACK_OFFSET_PX` du bord du viewport, c'est-à-dire
      // JUSTE APRÈS l'en-tête sticky. Le convertir en repère rail le collerait au
      // bord gauche, donc SOUS l'en-tête — le défaut même que corrige cette issue
      // (visible sur « T » / « [ » / « ] »).
      // #805 — `behavior:'instant'` et non `el.scrollLeft =` : sous le
      // `scroll-behavior:smooth` du conteneur, l'affectation LANCE une animation et
      // `recordScrollAnchor()` relisait aussitôt la position de DÉPART. Un `+`/`-`
      // frappé avant la fin du vol re-projetait (#449) cette ancre périmée et
      // annulait le saut : `]` puis `+` finissait 19 405 px trop loin (mesure E2E).
      el.scrollTo({ left: Math.max(0, zoom.offsetDays * dayWidth), behavior: 'instant' })
      recordScrollAnchor()
    }
  }, [zoom.offsetDays, dayWidth, recordScrollAnchor])

  /**
   * #449 — RE-PROJECTION de l'ancre quand l'échelle change (zoom avant/arrière,
   * molette). Sans elle, `scrollLeft` restait celui posé à l'échelle
   * précédente — au montage pour la plupart des parcours, l'effet ci-dessus
   * étant gardé sur `offsetDays`, qu'aucune action de zoom ne modifie.
   *
   * `useLayoutEffect` (et non `useEffect`) : la re-projection doit être écrite
   * AVANT la peinture, sinon la frise clignote une frame sur la position
   * rabattue. La page ne rend rien côté serveur (`timeline/page.tsx` sort sur
   * `if (!user) return null`, l'auth étant client) — aucun avertissement SSR.
   *
   * Ne s'arme QUE sur un changement d'échelle : un re-rendu quelconque ne doit
   * jamais déplacer le défilement de l'utilisateur.
   */
  useLayoutEffect(() => {
    const el = scrollRef.current
    if (!el) return
    if (dayWidth === lastDayWidthRef.current) return
    lastDayWidthRef.current = dayWidth
    // Un zoom n'est pas une prise de main sur le DÉFILEMENT : si le recentrage
    // automatique était encore actif, il doit le rester après re-projection.
    const autoStillOwned = anchorDaysRef.current === autoAnchorRef.current
    // Même repère PISTE que #392 : le jour ancré réaffleure l'en-tête sticky.
    // #593 — à la molette, c'est le jour sous le CURSEUR qui reste en place.
    // `behavior:'instant'` : un zoom se règle, il ne se parcourt pas. Une
    // animation ici serait rabattue par le clamp du navigateur avant d'aboutir,
    // et deux clics rapprochés se marcheraient dessus.
    const cursor = cursorAnchorRef.current
    cursorAnchorRef.current = null
    const left = cursor
      ? scrollLeftForCursorDay(cursor.day, cursor.x, dayWidth, LANE_TRACK_OFFSET_PX)
      : anchorDaysRef.current * dayWidth
    el.scrollTo({ left: Math.max(0, left), behavior: 'instant' })
    // Relit la valeur réellement retenue (le navigateur rabat toujours aux
    // bornes) : l'ancre reste ainsi fidèle à ce qui est affiché.
    anchorDaysRef.current = el.scrollLeft / dayWidth
    if (autoStillOwned) autoAnchorRef.current = anchorDaysRef.current
    // #593 — bande de rendu recalée sur la position re-projetée avant la peinture : sans
    // cela, pastilles et graduations horaires de la première image viendraient de
    // l'ancien `scrollLeft`.
    syncNow()
  }, [dayWidth, syncNow])

  const scrollToToday = useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    // #876 — aujourd'hui AU BORD, juste après la colonne des lanes : `todayLeftPx` est
    // déjà `offsetDays × dayWidth`, la position que l'effet `offsetDays` (#392) pose
    // aussi. Premier et deuxième appui coïncident, et [ ] repartent de la vue affichée.
    const target = todayLeftPx
    // #805 — instantané pour que l'ancre relevée juste après soit la position posée.
    el.scrollTo({ left: Math.max(0, target), behavior: 'instant' })
    recordScrollAnchor()
    autoAnchorRef.current = anchorDaysRef.current
    todayAtEdgeRef.current = true
  }, [todayLeftPx, recordScrollAnchor])

  /**
   * #449 — CENTRAGE INITIAL, REJOUÉ QUAND L'ÉTENDUE DEVIENT RÉELLE.
   *
   * L'ancien effet était en `[]` : il centrait sur aujourd'hui au MONTAGE, or à
   * cet instant `useDashboardData` n'a pas encore répondu. `computeRange` sur un
   * tableau d'events vide rend une fenêtre `aujourd'hui ± 30 j` — le centrage
   * portait donc sur une étendue FACTICE, et n'était plus jamais rejoué quand
   * l'étendue réelle arrivait. Mesuré sur une étendue de 5501 jours (today au
   * jour 5000) : `scrollLeft` = 16 px au lieu de ~59 700, soit la frise ouverte
   * treize ans avant aujourd'hui, aucune pastille du jour montée.
   *
   * Rejoué donc à chaque changement d'ÉTENDUE (`rangeStart` / `totalDays`), et
   * volontairement PAS sur `dayWidth` : un changement d'échelle relève de la
   * re-projection d'ancre ci-DESSUS, qui préserve la zone regardée au lieu de
   * ramener de force sur aujourd'hui.
   *
   * GARDE : on ne recentre que si l'ancre courante est encore CELLE QUE NOUS
   * AVONS POSÉE. Dès que l'utilisateur défile, `anchorDaysRef` diverge de
   * `autoAnchorRef` et le recentrage automatique se tait définitivement — sans
   * avoir à écouter `wheel` / `pointerdown`, et sans jamais reprendre la main
   * sur un défilement délibéré.
   */
  const todayLeftPxRef = useRef(todayLeftPx)
  const dayWidthRef = useRef(dayWidth)
  // #891 — écrites en effet de LAYOUT, plus pendant le rendu (`react-hooks/refs`). Leur
  // seul lecteur est l'effet PASSIF ci-dessous ; or tous les effets de layout d'un
  // commit s'exécutent avant ses effets passifs : il lit les valeurs du rendu courant.
  useLayoutEffect(() => {
    todayLeftPxRef.current = todayLeftPx
    dayWidthRef.current = dayWidth
  }, [todayLeftPx, dayWidth])

  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    if (anchorDaysRef.current !== autoAnchorRef.current) return
    // Ouverture : repère RAIL + centrage (cf. #392). Après un `T` : aujourd'hui au bord,
    // comme `scrollToToday` (#876).
    const target = Math.max(
      0,
      todayAtEdgeRef.current
        ? todayLeftPxRef.current
        : LANE_TRACK_OFFSET_PX + todayLeftPxRef.current - el.clientWidth / 2,
    )
    // `behavior:'instant'` NEUTRALISE le `scroll-behavior:smooth` du conteneur
    // (`ds/components/timeline.css:127`). Poser une position n'est pas naviguer :
    // animer 60 000 px au montage laisse la frise plusieurs centaines de ms sur
    // une zone qui n'est ni celle d'avant ni celle d'après — et toute mesure
    // prise pendant le vol lit une position transitoire (piège PIT-S54-003).
    el.scrollTo({ left: target, behavior: 'instant' })
    anchorDaysRef.current = el.scrollLeft / dayWidthRef.current
    autoAnchorRef.current = anchorDaysRef.current
  }, [rangeStart, totalDays])

  const onMinimapSeek = useCallback(
    (start: number) => {
      const el = scrollRef.current
      if (!el) return
      // Réciproque exacte de `syncViewportFromScroll` (repère piste → rail, #392).
      // #805 — instantané : même course ancre/animation que l'effet `offsetDays`.
      el.scrollTo({ left: LANE_TRACK_OFFSET_PX + start * trackWidth, behavior: 'instant' })
      recordScrollAnchor()
      setViewportStart(start)
    },
    [trackWidth, recordScrollAnchor],
  )

  // #602 — « Aujourd'hui » : UNE action, deux déclencheurs (touche `T` et bouton
  // de la barre d'outils `screen`). Factorisée pour qu'ils ne divergent jamais.
  const goToToday = useCallback(() => {
    dispatch({ type: 'GO_TO_TODAY', todayOffsetDays: daysBetween(rangeStart, now) })
    scrollToToday()
  }, [rangeStart, now, scrollToToday])

  /**
   * #597 — RECADRAGE (touche `F`) sur les événements AFFICHÉS : catégorie masquée →
   * exclue ; catégorie repliée → incluse (son résumé peint TOUS ses événements, #601) ;
   * produit replié dans une catégorie dépliée → exclu (sa lane ne peint rien, #195).
   * Même règle que le rendu (`renderGroups`). Étendue lue sur les données en JOURS
   * (`indexedEvents`, invariante au zoom), pas sur le DOM virtualisé (PIT-S91-005).
   *
   * Le défilement est appliqué par l'effet de mise en page ci-dessous, pas ici : le
   * rail n'a sa nouvelle largeur qu'APRÈS le rendu de la nouvelle échelle. #593 : `F`
   * pose l'échelle continue idéale (`computeFit.pxPerDay`), pas un palier.
   */
  const pendingFitRef = useRef(false)
  const fitToEvents = useCallback(() => {
    const el = scrollRef.current
    if (!el) return false
    const displayed: string[] = []
    for (const [category, resList] of visibleGroups) {
      const categoryCollapsed = collapsed[category] ?? false
      for (const resource of resList) {
        if (categoryCollapsed || !(collapsedResources[resource.id] ?? false)) {
          displayed.push(resource.id)
        }
      }
    }
    const extent = displayedEventDayExtent(indexedEvents, displayed)
    // #804 (suite) — marge droite = réserve RÉELLE du libellé de queue (+ air), pas le
    // seul plancher 100 px : un titre de plus de ~19 caractères restait coupé au bord.
    const margins = fitMarginsForTrailReserve(
      extent ? trailingLabelReservePx(indexedEvents, displayed, extent.endDay) : 0,
    )
    const fit = computeFit(extent, el.clientWidth - LANE_TRACK_OFFSET_PX, margins)
    if (!fit) return false
    pendingFitRef.current = true
    dispatch({ type: 'FIT', pxPerDay: fit.pxPerDay, offsetDays: fit.offsetDays })
    return true
  }, [visibleGroups, collapsed, collapsedResources, indexedEvents])

  /**
   * #597 — Applique le cadrage APRÈS la re-projection d'ancre #449 (effet de mise en
   * page déclaré plus haut, donc exécuté avant celui-ci dans le même commit) : sans
   * cet ordre, la re-projection d'un changement de niveau écraserait l'offset voulu.
   * Armé par `pendingFitRef` et non par `offsetDays` : un 2e `F` après un défilement
   * manuel rend le MÊME offset, que l'effet #392 (gardé sur sa valeur) ignorerait.
   * `lastOffsetRef` est aligné pour que cet effet-là ne rejoue pas le même défilement.
   */
  useLayoutEffect(() => {
    if (!pendingFitRef.current) return
    pendingFitRef.current = false
    const el = scrollRef.current
    if (!el) return
    lastOffsetRef.current = zoom.offsetDays
    el.scrollTo({ left: Math.max(0, zoom.offsetDays * dayWidth), behavior: 'instant' })
    recordScrollAnchor()
  }, [zoom, dayWidth, recordScrollAnchor])

  // `tabindex` posé le temps du focus : à demeure, un simple clic dans la frise la focaliserait.
  useImperativeHandle(focusRef, () => {
    const release = (event: FocusEvent) => {
      const root = event.currentTarget as HTMLElement
      // Changement d'onglet ou de fenêtre : la frise reste l'élément actif.
      if (document.activeElement === root) return
      root.removeEventListener('blur', release)
      root.removeAttribute('tabindex')
    }
    return {
      focus: () => {
        const root = rootRef.current
        if (!root) return
        root.tabIndex = -1
        root.addEventListener('blur', release)
        root.focus({ preventScroll: true })
      },
    }
  }, [])

  const toggleFullscreen = useCallback(() => {
    const node = rootRef.current
    if (!node) return
    if (document.fullscreenElement) {
      void document.exitFullscreen?.()
    } else {
      void node.requestFullscreen?.()
    }
  }, [])

  /**
   * #712 — Exécute `action` hors du plein écran, en ATTENDANT la sortie.
   *
   * Le navigateur ne peint QUE l'élément passé à `requestFullscreen` (ici `rootRef`).
   * Toute couche montée par le shell — le drawer de création (`CreateEventProvider`),
   * le drawer d'édition (`TimelineEditHost`), le toaster global du layout — vit HORS
   * de `rootRef` : ouverte en plein écran, elle est invisible, et son focus-trap
   * piège le clavier sur un élément hors champ. On quitte donc le plein écran avant.
   *
   * L'attente n'est pas cosmétique : `exitFullscreen()` est ASYNCHRONE. Agir avant
   * sa résolution monte la couche (et son piège de focus) dans un document ENCORE
   * en plein écran — exactement le symptôme qu'on corrige. `#602` (DEC-S85-003)
   * n'attendait pas ; les deux chemins passent désormais par ici.
   *
   * Le chemin nominal (pas de plein écran) reste SYNCHRONE : le différer casserait
   * l'ouverture immédiate attendue par les tests et par l'utilisateur.
   */
  const runOutsideFullscreen = useCallback((action: () => void) => {
    if (!document.fullscreenElement) {
      action()
      return
    }
    // `exitFullscreen` est absent de jsdom et des navigateurs sans l'API : on ne se
    // fie pas au type, seulement à la valeur rendue.
    const exiting: Promise<void> | undefined = document.exitFullscreen?.()
    if (!exiting?.then) {
      action()
      return
    }
    // Rejet possible (sortie concurrente, document détaché) : on ouvre quand même,
    // une couche visible derrière la frise vaut mieux qu'un clic sans effet.
    void exiting.then(action, action)
  }, [])

  // #602 (DEC-S85-003) — « Nouvel événement » ouvre LE drawer du shell (contexte
  // `CreateEventProvider`) : aucun état ni drawer ici. `null` hors shell → pas de
  // bouton. Le drawer est monté par le shell, donc HORS de `rootRef` → cf.
  // `runOutsideFullscreen`.
  const openCreateEvent = useOpenCreateEvent()
  const onNewEvent = useCallback(() => {
    if (!openCreateEvent) return
    runOutsideFullscreen(openCreateEvent)
  }, [openCreateEvent, runOutsideFullscreen])

  // #395 — État plein écran DÉRIVÉ de l'événement `fullscreenchange` du document
  // (source de vérité du navigateur), et JAMAIS basculé à la main dans
  // `toggleFullscreen`. Le plein écran se quitte aussi SANS le bouton : la touche
  // Échap gérée plus bas, l'Échap NATIF du navigateur, F11/le menu du navigateur
  // (#597 : le raccourci F, qui l'ouvrait, recadre désormais).
  // Un `useState` basculé dans le handler dériverait sur ces trois cas →
  // `aria-pressed` annoncerait « activé » hors plein écran, c.-à-d. un attribut
  // qui MENT au lecteur d'écran (pire que l'absence d'état observable).
  const [isFullscreen, setIsFullscreen] = useState(false)
  useEffect(() => {
    const syncFullscreen = () => setIsFullscreen(Boolean(document.fullscreenElement))
    // État initial : le composant peut être monté alors que la page est DÉJÀ en
    // plein écran (navigation client-side), aucun événement ne serait émis.
    syncFullscreen()
    document.addEventListener('fullscreenchange', syncFullscreen)
    return () => document.removeEventListener('fullscreenchange', syncFullscreen)
  }, [])

  // Zoom Cmd/Ctrl + molette (client-only, no refetch). #593 : facteur proportionnel
  // au mouvement (`wheelZoomFactor`, un cran au plus par événement), ancré sur le
  // jour sous le curseur. Écouteur natif NON passif : celui de React l'est, et
  // `preventDefault` y serait ignoré (le navigateur zoomerait la page).
  // Un pincement au pavé tactile émet plusieurs `wheel` par image : un seul dispatch par
  // image. Le premier événement part tout de suite ; les suivants de la même image
  // multiplient leurs facteurs et partent ensemble à l'image suivante, ancrés sur le
  // curseur de leur premier événement.
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    type CursorAnchor = { day: number; x: number }
    let frame: number | null = null
    let pending: { factor: number; anchor: CursorAnchor } | null = null
    const zoomBy = (factor: number, anchor: CursorAnchor) => {
      // L'ancre ne se pose que si l'échelle bornée change : à une borne, aucune
      // re-projection ne la consommerait, et elle ferait sauter le zoom suivant au
      // clavier ou au bouton.
      const from = dayWidthRef.current
      const next = continuousZoomReducer(
        { pxPerDay: from, offsetDays: 0 },
        { type: 'ZOOM_BY', factor },
      )
      if (next.pxPerDay === from) return
      cursorAnchorRef.current = anchor
      dispatch({ type: 'ZOOM_BY', factor })
    }
    const onFrame = () => {
      frame = null
      if (!pending) return
      const { factor, anchor } = pending
      pending = null
      zoomBy(factor, anchor)
      frame = requestAnimationFrame(onFrame)
    }
    const onWheel = (e: WheelEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return
      e.preventDefault()
      const factor = wheelZoomFactor(e.deltaY, e.deltaMode)
      if (pending) {
        pending.factor *= factor
        return
      }
      const x = e.clientX - el.getBoundingClientRect().left
      const anchor = {
        day: cursorDayFromScroll(el.scrollLeft, x, dayWidthRef.current, LANE_TRACK_OFFSET_PX),
        x,
      }
      if (frame !== null) {
        pending = { factor, anchor }
        return
      }
      zoomBy(factor, anchor)
      frame = requestAnimationFrame(onFrame)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      el.removeEventListener('wheel', onWheel)
      if (frame !== null) cancelAnimationFrame(frame)
    }
  }, [])

  useTimelinePan(scrollRef)

  /**
   * #672, #729 — Vrai dès qu'un dialogue, menu ou liste (maison ou Radix) est monté HORS de la frise,
   * c.-à-d. superposé à elle. Lu à la frappe et non mémorisé : ces couches
   * apparaissent sans re-rendre `TimelineView`, un état dérivé serait périmé.
   */
  const isOverlayLayerOpen = useCallback((): boolean => {
    const root = rootRef.current
    const layers = document.querySelectorAll(
      '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]',
    )
    return Array.from(layers).some((layer) => !root || !root.contains(layer))
  }, [])

  // #81 — Région `aria-live="polite"` (sr-only) : annonce le niveau de zoom à
  // chaque changement + l'event à l'ouverture du drawer. On garde UNE seule
  // string ; la dernière écriture gagne (annonce la plus récente).
  // #807 — `liveSeq` change à chaque pression sans effet : le nœud du message est
  // re-créé (clé), sinon un lecteur d'écran ne relit pas un texte identique.
  const [liveMessage, setLiveMessage] = useState('')
  const [liveSeq, setLiveSeq] = useState(0)
  const announceNoop = useCallback(
    (key: string) => {
      setLiveMessage(t(key))
      setLiveSeq((n) => n + 1)
    },
    [t],
  )

  // Raccourcis clavier globaux (T/[/]/+/-/F/Échap/?). Ignore quand un champ a le
  // focus (saisie utilisateur) ou qu'une couche modale recouvre la frise. Échap
  // ferme une seule chose : bulle, panneau « Filtres », drawer, puis plein écran.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // #672 — COUCHE MODALE PAR-DESSUS LA FRISE. Le panneau de création du shell
      // (`NewEventDrawer`), l'édition (`TimelineEditHost`) et les confirmations Radix
      // se portalisent dans `document.body`, donc HORS de `rootRef`. La garde `typing`
      // ci-dessous ne couvrait que les champs de saisie : une frappe sur un BOUTON du
      // panneau retombait sur la frise — `F` la passait en plein écran (qui ne peint
      // que `rootRef`) et le panneau, resté ouvert et saisi, devenait invisible.
      //
      // Les surfaces modales de la frise ELLE-MÊME (`EventDrawer`, sheets mobiles) sont
      // peintes DANS `rootRef` : volontairement exclues de la garde, `T`/`[`/`]`
      // continuent d'y répondre comme avant (c'est le faux positif qu'un sélecteur
      // « tout dialogue » aurait introduit).
      //
      // Détection par le DOM et non par un état React : `@radix-ui/react-dialog` ne pose
      // AUCUN `aria-modal` (la chaîne n'existe que dans ses source maps), et le shell
      // n'expose pas l'ouverture de son drawer. Le rôle ARIA est le seul dénominateur
      // commun aux couches maison et Radix ; toutes sont DÉMONTÉES à la fermeture, leur
      // simple présence vaut donc « ouverte ». Échap inclus : la couche la gère elle-même,
      // la frise ne doit pas fermer une seconde chose de la même frappe (PIT-S86-001).
      if (isOverlayLayerOpen()) return
      const target = e.target as HTMLElement | null
      const typing =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      if (e.key === 'Escape') {
        // #729 — une liste Radix se démonte sans délai : absente du DOM, elle échappe à la
        // garde ci-dessus. Son Échap, déjà consommé en capture, ne ferme rien d'autre.
        if (e.defaultPrevented) return
        // #599 — la bulle d'un événement d'abord, sans rien fermer d'autre.
        if (tooltipRef.current?.dismiss()) return
        // #592 — puis le panneau superposé de la sidebar (< 1024 px), avant le drawer :
        // c'est l'élément ouvert le plus récent, et le focus revient à son bouton.
        if (sidebarPanelOpen) closeSidebarPanel()
        else if (selected) setSelected(null)
        else if (document.fullscreenElement) void document.exitFullscreen?.()
        return
      }
      if (typing) return
      // Ne pas intercepter les raccourcis OS/navigateur (Cmd+F, Ctrl+F, etc.).
      // Le zoom Cmd+molette est un handler `wheel` séparé, non concerné ici.
      if (e.metaKey || e.ctrlKey || e.altKey) return
      switch (e.key) {
        case 't':
        case 'T':
          goToToday()
          break
        case '[':
          dispatch({ type: 'PREV_PERIOD' })
          break
        case ']':
          dispatch({ type: 'NEXT_PERIOD' })
          break
        // #807 — une touche sans effet l'annonce (mêmes bornes que les boutons de zoom).
        case '+':
        case '=':
          if (dayWidthRef.current >= MAX_PX_PER_DAY) announceNoop('dashboard.timeline.live.maxZoom')
          else dispatch({ type: 'ZOOM_IN' })
          break
        case '-':
          if (dayWidthRef.current <= MIN_PX_PER_DAY) announceNoop('dashboard.timeline.live.minZoom')
          else dispatch({ type: 'ZOOM_OUT' })
          break
        // #597 — `F` RECADRE (maquette) ; le plein écran n'a plus que son bouton.
        case 'f':
        case 'F':
          if (!fitToEvents()) announceNoop('dashboard.timeline.live.nothingToFit')
          break
        default:
          break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [
    selected,
    goToToday,
    fitToEvents,
    sidebarPanelOpen,
    closeSidebarPanel,
    isOverlayLayerOpen,
    announceNoop,
  ])

  // #593 — lecture « 1 px = X h » (deux chiffres significatifs, format de la langue).
  const levelLabel = t('dashboard.timeline.zoom.scale', {
    hours: formatHoursPerPx(dayWidth, locale),
  })

  // Annonce le zoom quand il CHANGE (ignore le rendu initial + les double-invokes
  // StrictMode : on mémorise la dernière échelle annoncée, on ne parle que sur une
  // transition réelle — évite une annonce parasite « au chargement »).
  // #593 — une seule annonce par geste : la molette change l'échelle à chaque image, on
  // attend `ZOOM_ANNOUNCE_DELAY_MS` sans changement. Gardée sur l'ÉCHELLE et non sur le
  // libellé : un changement de langue à échelle égale ne s'annonce pas.
  const lastAnnouncedScaleRef = useRef(dayWidth)
  const zoomMessageRef = useRef('')
  useLayoutEffect(() => {
    zoomMessageRef.current = `${t('dashboard.timeline.live.zoom')} ${levelLabel}`
  }, [levelLabel, t])
  useEffect(() => {
    if (dayWidth === lastAnnouncedScaleRef.current) return
    const timer = setTimeout(() => {
      lastAnnouncedScaleRef.current = dayWidth
      setLiveMessage(zoomMessageRef.current)
    }, ZOOM_ANNOUNCE_DELAY_MS)
    return () => clearTimeout(timer)
  }, [dayWidth])

  // Annonce l'event sélectionné (ouverture du drawer). Vidé à la fermeture.
  // #891 — plus d'effet qui appelle `setLiveMessage` (`react-hooks/set-state-in-effect`) :
  // la transition est détectée PENDANT le rendu, en comparant à la sélection déjà
  // annoncée (motif React « ajuster l'état quand une prop change »). Mêmes déclencheurs
  // qu'avant — une nouvelle sélection, ou un nouveau texte pour la sélection courante
  // (changement de locale) — mais le message part dans le MÊME commit que l'ouverture du
  // drawer au lieu du rendu suivant. Rien n'est annoncé au montage (`selected` = null),
  // ni à la fermeture (le dernier message reste, comme avant).
  const selectedMessage = selected
    ? `${t('dashboard.timeline.live.selected')} ${selected.title}`
    : null
  const [announcedSelection, setAnnouncedSelection] = useState({
    selected,
    message: selectedMessage,
  })
  if (announcedSelection.selected !== selected || announcedSelection.message !== selectedMessage) {
    setAnnouncedSelection({ selected, message: selectedMessage })
    if (selectedMessage !== null) setLiveMessage(selectedMessage)
  }

  // ==========================================================================
  // #349 — PRÉ-PASSE DE RENDU : calcule le fenêtrage de chaque lane montée.
  // `windowEvents` renvoie un tableau NEUF à chaque appel, même quand la lane
  // contient exactement les mêmes événements : sans parade, la prop `windowed`
  // changerait à chaque frame et `React.memo` sur les lanes ne sauterait jamais
  // un seul rendu. Idem pour le RÉSUMÉ PLIÉ d'une catégorie (#601) et pour les
  // marques de récurrence (#595, `windowRecurrenceMarks`).
  //
  // #891 — la parade vivait ici (cache d'identité en refs, lu et écrit pendant le
  // rendu → `react-hooks/refs`). Elle vit désormais dans le comparateur des
  // composants mémoïsés (`propsEqualByContent` : `windowed`/`recurrence` sur
  // `TimelineLaneRow`, `summary` sur `TimelineGroupHead`), qui compare par CONTENU
  // avec les mêmes prédicats (`sameWindowedEvents`, `sameRecurrenceMarks`).
  // ==========================================================================

  // #592 — `visibleGroups` : une catégorie masquée n'a ni en-tête ni lanes.
  const renderGroups = visibleGroups.map(([category, resList]) => {
    const isCollapsed = collapsed[category] ?? false
    // #601 — Résumé plié, fenêtré sur la MÊME bande horizontale que les lanes
    // (une catégorie peut agréger des centaines d'événements).
    let summary = NO_EVENTS
    if (isCollapsed) {
      summary = windowEvents(collapsedCategoryEvents.get(category) ?? NO_POSITIONED, horizontalBand)
    }
    // #69 — Fenêtre verticale de CE groupe. Les en-têtes de catégorie restent
    // TOUJOURS montés (peu nombreux, et ils portent l'accordéon) ; seules les
    // lanes sont fenêtrées, avec des cales qui préservent la hauteur totale
    // (scrollbar et ligne TODAY inchangées).
    const laneWindow = windowLanes(
      verticalModel.laneOffsetsByCategory[category] ?? NO_LANE_OFFSETS,
      verticalModel.listTops[category] ?? 0,
      verticalBand,
    )
    const lanes = isCollapsed
      ? []
      : resList.slice(laneWindow.startIndex, laneWindow.endIndex).map((resource, i) => {
          const isResCollapsed = collapsedResources[resource.id] ?? false
          const laneEvents = eventsByResource.get(resource.id) || []
          // #69 — Fenêtre HORIZONTALE : seuls les événements dont l'intervalle
          // croise la plage temporelle visible sont montés. L'index d'origine
          // est conservé (coordonnée clavier #81).
          const windowed = isResCollapsed ? NO_EVENTS : windowEvents(laneEvents, horizontalBand)
          // #595 — marques de récurrence de la lane, fenêtrées sur la MÊME bande mais
          // indépendamment des pastilles (une série hors bande garde ses fantômes).
          const recurrence = isResCollapsed
            ? NO_RECURRENCE_MARKS
            : windowRecurrenceMarks(
                recurrenceByResource.get(resource.id) ?? NO_SERIES,
                horizontalBand,
              )
          const navLine0 = laneIndexByResource.get(resource.id) ?? -1
          const layout = isResCollapsed
            ? SINGLE_ROW_LAYOUT
            : (laneLayouts.get(resource.id) ?? SINGLE_ROW_LAYOUT)
          return {
            resource,
            laneOrdinal: laneWindow.startIndex + i,
            isResCollapsed,
            windowed,
            recurrence,
            layout,
            extraHeightPx: laneExtraOf(resource.id),
            navLine0,
            // Clé passée à la seule lane qui la porte : les autres gardent `null` (memo).
            rovingKey:
              rovingNav !== null && navLanes[rovingNav.lane]?.resourceId === resource.id
                ? rovingKey
                : null,
          }
        })
    return {
      category,
      isCollapsed,
      laneWindow,
      setSize: resList.length,
      lanes,
      // #601 — props propres à l'en-tête (résumé plié + nom accessible).
      // DEC-S85-001 — compteur = nombre de PRODUITS (lanes) de la catégorie.
      head: {
        summary,
        label: t('dashboard.timeline.groupHead.label', { category, count: resList.length }),
      },
    }
  })

  // #673 — même instance de minimap, posée dans la barre (embedded) ou dans le pied (screen).
  const minimap = (
    <div className="mt-tlv__minimap-slot min-w-0 flex-1">
      <Minimap
        buckets={buckets}
        viewportStart={viewportStart}
        viewportRatio={viewportRatio}
        onSeek={onMinimapSeek}
        ariaLabel={t('dashboard.timeline.minimap.label')}
      />
    </div>
  )

  // Bulle `?` (layout `embedded` seulement) : même source que le pied de sidebar.
  const shortcuts = isScreen ? [] : buildTimelineShortcuts((key) => t(`dashboard.timeline.${key}`))

  return (
    // #81 — REGION LANDMARK : la frise est un repère navigable pour les lecteurs
    // d'écran (`role="region"` explicite + `aria-label` descriptif). L'aide
    // clavier sr-only (`aria-describedby`) est lue à l'entrée dans la région.
    // #592 — en `screen`, la section devient une grille [sidebar | barre + frise + pied (#673)]
    // (`timeline.css`, `.mt-tlv--screen`) ; le plein écran (`rootRef`) l'inclut.
    <section
      className={isScreen ? 'mt-tlv mt-tlv--screen' : 'mt-tlv'}
      ref={rootRef}
      data-layout={layout}
      role="region"
      aria-label={t('dashboard.timeline.region.label')}
      aria-describedby="timeline-region-desc"
      data-testid="timeline-view"
    >
      {/* Description a11y (sr-only) : rappelle les raccourcis de navigation. */}
      <p id="timeline-region-desc" className="sr-only">
        {t('dashboard.timeline.region.description')}
      </p>
      {/* Région d'annonces vocales (zoom / sélection / touches sans effet). polite = non intrusif. */}
      <div
        className="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
        data-testid="timeline-live-region"
      >
        <span key={liveSeq}>{liveMessage}</span>
      </div>
      {/* #592 — Sidebar de l'écran Timeline. AVANT la barre d'outils dans le DOM :
          c'est l'ordre visuel ≥ 1024 px (colonne gauche). < 1024 px elle devient
          un panneau superposé à la frise, ouvert par le bouton « Filtres ». */}
      {isScreen && (
        <TimelineSidebar
          id={sidebarId}
          open={sidebarPanelOpen}
          categories={sidebarCategories}
          onToggleCategory={toggleHiddenCategory}
          onCollapseAll={collapseAllCategories}
          panelRef={sidebarPanelRef}
        />
      )}
      {/* Toolbar : zoom controls + minimap + aide */}
      <div className="mt-tlv__toolbar">
        {/* #592 (DEC-S85-004) — n'existe qu'en `screen` ; masqué en CSS ≥ 1024 px,
            où la sidebar est permanente. */}
        {isScreen && (
          <button
            type="button"
            ref={sidebarButtonRef}
            className="mt-tlv-side-toggle"
            aria-expanded={sidebarPanelOpen}
            aria-controls={sidebarId}
            onClick={toggleSidebarPanel}
            data-testid="timeline-sidebar-toggle"
          >
            <SlidersHorizontal size={13} strokeWidth={1.5} aria-hidden="true" />
            {t('dashboard.timeline.sidebar.toggle')}
          </button>
        )}
        <div className="mt-zoom" role="group" aria-label={t('dashboard.timeline.zoom.label')}>
          <button
            type="button"
            className="mt-zoom__btn"
            onClick={() => dispatch({ type: 'ZOOM_OUT' })}
            aria-label={t('dashboard.timeline.zoom.out')}
            disabled={dayWidth <= MIN_PX_PER_DAY}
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
            onClick={() => dispatch({ type: 'ZOOM_IN' })}
            aria-label={t('dashboard.timeline.zoom.in')}
            disabled={dayWidth >= MAX_PX_PER_DAY}
            data-testid="timeline-zoom-in"
          >
            <Plus size={14} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>

        {/* #602 (DEC-S85-005) — « Aujourd'hui », écran `/timeline` seulement,
            après le zoom (maquette §D). Même action que la touche `T`. Bouton
            secondaire sans icône ; hauteur alignée sur le bouton « Filtres » de
            la barre (26 px), pas les 38 px de l'en-tête de la maquette. */}
        {isScreen && (
          <button
            type="button"
            className="mt-tlv__today-btn"
            onClick={goToToday}
            data-testid="timeline-today-button"
          >
            {t('common.buttons.today')}
          </button>
        )}

        {/* #673 — en `screen`, la minimap vit dans le pied sous la frise. */}
        {!isScreen && minimap}

        <button
          type="button"
          className="mt-tlv__help-btn"
          onClick={toggleFullscreen}
          aria-label={t('dashboard.timeline.help.fullscreen')}
          // #395 — bascule ARIA valide sur un `<button>` (état binaire activable) ;
          // s'AJOUTE à l'`aria-label`, ne le remplace pas. Reflète `document.
          // fullscreenElement` via `fullscreenchange`, pas un état local optimiste.
          aria-pressed={isFullscreen}
          data-testid="timeline-fullscreen"
        >
          <Maximize2 size={13} strokeWidth={1.5} aria-hidden="true" />
        </button>

        {/* #602 (DEC-S85-003) — « Nouvel événement », dernier de la barre (maquette
            §D). N'existe qu'en `screen` ET sous le shell (`openCreateEvent` non
            nul). `hidden md:inline-flex` : jamais peint en même temps que le bouton
            flottant du shell (`md:hidden`), cf. invariant #455 d'`AppShell.tsx`.
            Trio accent du CTA du shell (#578). Le focus revient ici à la fermeture
            (`useFocusTrap` du drawer mémorise l'élément actif à l'ouverture). */}
        {isScreen && openCreateEvent && (
          <Button
            type="button"
            size="sm"
            onClick={onNewEvent}
            aria-haspopup="dialog"
            className="mt-tlv__new-event bg-accent hover:bg-accent-hover text-accent-ink hidden md:inline-flex"
            data-testid="timeline-new-event"
          >
            <Plus aria-hidden="true" />
            {t('shell.newEvent')}
          </Button>
        )}

        {/* #592 — en `screen`, les raccourcis vivent dans le pied de la sidebar. */}
        {!isScreen && (
          <div className="mt-tlv__help">
            <button
              type="button"
              className="mt-tlv__help-btn"
              aria-label={t('dashboard.timeline.help.label')}
              aria-describedby="timeline-help-pop"
              data-testid="timeline-help"
            >
              ?
            </button>
            <div
              className="mt-tlv__help-pop"
              id="timeline-help-pop"
              data-testid="timeline-help-pop"
              role="tooltip"
            >
              {shortcuts.map(([key, desc]) => (
                <div key={key} className="mt-tlv__help-row">
                  <span>{desc}</span>
                  <span className="mt-tlv__kbd">{key}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Frise scrollable : règle sticky + lanes */}
      <div
        className="mt-tlv__scroll"
        ref={scrollRef}
        onScroll={onScrollThrottled}
        data-testid="timeline-scroll"
      >
        <div className="mt-tlv__rail" ref={railRef} style={{ width: `${railWidth}px` }}>
          {/* Règle sticky adaptative — #349 : mémoïsée (invariante au scroll). */}
          <TimelineRuler
            ticks={ticks}
            todayLeftPx={todayLeftPx}
            todayLabel={t('common.buttons.today')}
          />

          {/* Overlay week-end continu (fond de colonne, sous la règle). */}
          <TimelineWeekends segments={weekendSegments} />

          {/* Ligne TODAY verticale traversant les lanes */}
          <div
            className="mt-tlv__today"
            style={{ left: `${todayLeftPx}px`, top: 'var(--ruler-height)' }}
            aria-hidden="true"
          />

          {/* Lanes groupées par catégorie (accordéons). #349 — le fenêtrage et la
              stabilisation d'identité sont faits dans la pré-passe ci-dessus ; ici
              il ne reste que le montage de composants MÉMOÏSÉS. */}
          {renderGroups.map(({ category, isCollapsed, laneWindow, setSize, lanes, head }) => (
            <div key={category} data-testid="timeline-group">
              <TimelineGroupHead
                category={category}
                color={categoryColors[category] ?? null}
                productCount={setSize}
                ariaLabel={head.label}
                isCollapsed={isCollapsed}
                railWidth={railWidth}
                summary={head.summary}
                onToggle={toggleCategory}
              />

              {/* #69 (a11y) — `role="list"` + `aria-setsize`/`aria-posinset` sur
                  chaque lane : le lecteur d'écran annonce « lane 37 sur 120 »
                  MÊME quand seules ~15 lanes sont montées. C'est l'équivalent
                  valide d'`aria-rowcount`/`aria-rowindex` évoqués par l'issue :
                  ces deux attributs exigent un rôle `grid`/`table`, que la frise
                  n'a pas (pattern région + roving tabindex #81) et qu'on ne
                  change pas ici — cf. ADR-007. */}
              {!isCollapsed && (
                <div role="list" aria-label={category} data-testid="timeline-lane-list">
                  {laneWindow.topSpacerPx > 0 && (
                    <div
                      role="presentation"
                      aria-hidden="true"
                      data-testid="timeline-lane-spacer"
                      style={{ height: `${laneWindow.topSpacerPx}px` }}
                    />
                  )}
                  {lanes.map((lane) => (
                    <TimelineLaneRow
                      key={lane.resource.id}
                      resource={lane.resource}
                      laneOrdinal={lane.laneOrdinal}
                      setSize={setSize}
                      isCollapsed={lane.isResCollapsed}
                      windowed={lane.windowed}
                      recurrence={lane.recurrence}
                      layout={lane.layout}
                      extraHeightPx={lane.extraHeightPx}
                      navLine0={lane.navLine0}
                      rovingKey={lane.rovingKey}
                      locale={locale}
                      today={now}
                      t={translate}
                      onToggle={toggleResource}
                      onSelect={setSelected}
                      onPillKeyDown={onPillKeyDown}
                      pillNodes={pillNodes}
                    />
                  ))}
                  {laneWindow.bottomSpacerPx > 0 && (
                    <div
                      role="presentation"
                      aria-hidden="true"
                      data-testid="timeline-lane-spacer"
                      style={{ height: `${laneWindow.bottomSpacerPx}px` }}
                    />
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* #673 — Pied (screen seulement) : vue d'ensemble + compteur, sur la même source
          que la minimap (catégories affichées, #592). */}
      {isScreen && (
        <div className="mt-tlv__footer" data-testid="timeline-footer">
          {minimap}
          <span className="mt-tlv__footer-counter" data-testid="timeline-footer-counter">
            {t('dashboard.timeline.footer.counter', {
              events: minimapEvents.length,
              products: visibleProductCount,
            })}
          </span>
        </div>
      )}

      <EventTooltip
        ref={tooltipRef}
        rootRef={rootRef}
        scrollRef={scrollRef}
        lines={navLanes}
        gutterPx={LANE_TRACK_OFFSET_PX}
        locale={locale}
        t={translate}
      />

      {/* #712 — « Éditer » ouvre `EventFormDrawer` via `TimelineEditHost`, monté HORS
          de `rootRef` (comme le toaster qui confirmera l'enregistrement, #621) : on
          quitte le plein écran d'abord, symétriquement à « Nouvel événement » (#602).
          `EventDrawer` lui-même est DANS `rootRef`, donc peint en plein écran.
          #600 — même chemin pour archiver (confirmation) et désarchiver (toast). */}
      <EventDrawer
        event={selected}
        locale={locale}
        onClose={closeDrawer}
        onEdit={
          onEditEvent
            ? (event) => {
                setSelected(null)
                runOutsideFullscreen(() => onEditEvent(event))
              }
            : undefined
        }
        onSetArchived={
          onSetArchived
            ? (event, archived) => {
                setSelected(null)
                runOutsideFullscreen(() => onSetArchived(event, archived))
              }
            : undefined
        }
      />
    </section>
  )
}

export default TimelineView
