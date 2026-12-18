import { FullCalendarEvent } from '@/types/event'
import { parseLocalDate } from '@/lib/date-iso'
import { isPastTimelineEvent } from './lib'
import { occurrenceStart, seriesHorizon, MAX_OCCURRENCES } from '@/lib/recurrence'

/**
 * #55 — Cœur (pur, testable) de la Vue Timeline desktop.
 *
 * Tout ce qui touche au calcul de la fenêtre temporelle, à la position des
 * events et aux graduations de la règle vit ici — SANS React, SANS réseau. Le
 * zoom est un pur changement d'échelle temporelle côté client (BR : le zoom ne
 * déclenche AUCUN refetch — cf. briefing #55). Le composant `TimelineView`
 * consomme ces fonctions via `useReducer` (Zustand ABSENT, non introduit).
 */

/** Niveaux de zoom, du plus fin au plus large. Ordre = index d'échelle. */
export const ZOOM_LEVELS = ['day', 'week', 'month', 'quarter', 'year'] as const
export type ZoomLevel = (typeof ZOOM_LEVELS)[number]

/**
 * Largeur (px) d'UN jour à chaque niveau de zoom. Plus le niveau est large,
 * plus un jour est compressé. La règle et les lanes partagent cette échelle
 * (px/jour) → tout reste aligné sans recalcul de pourcentages divergents.
 */
export const DAY_WIDTH_PX: Record<ZoomLevel, number> = {
  day: 96,
  week: 34,
  month: 12,
  quarter: 5,
  year: 2.2,
}

/** Granularité des graduations MAJEURES de la règle selon le zoom. */
export type TickUnit = 'hour' | 'day' | 'week' | 'month' | 'quarter' | 'year'
export const MAJOR_TICK_UNIT: Record<ZoomLevel, TickUnit> = {
  day: 'day',
  week: 'day',
  month: 'week',
  quarter: 'month',
  year: 'month',
}

export interface ZoomState {
  level: ZoomLevel
  /** Décalage horizontal en jours depuis `rangeStart` (pilote scroll/navigation). */
  offsetDays: number
}

export type ZoomAction =
  | { type: 'ZOOM_IN' }
  | { type: 'ZOOM_OUT' }
  | { type: 'SET_LEVEL'; level: ZoomLevel }
  | { type: 'PAN'; days: number }
  | { type: 'SET_OFFSET'; days: number }
  | { type: 'GO_TO_TODAY'; todayOffsetDays: number }
  | { type: 'PREV_PERIOD' }
  | { type: 'NEXT_PERIOD' }
  /** #597 — recadrage (touche `F`) : niveau ET décalage posés d'un coup (`computeFit`). */
  | { type: 'FIT'; level: ZoomLevel; offsetDays: number }

/** Nombre de jours « sautés » par [ / ] selon le niveau (une « période »). */
export const PERIOD_STEP_DAYS: Record<ZoomLevel, number> = {
  day: 7,
  week: 14,
  month: 30,
  quarter: 91,
  year: 365,
}

export const initialZoomState: ZoomState = { level: 'month', offsetDays: 0 }

export function zoomReducer(state: ZoomState, action: ZoomAction): ZoomState {
  switch (action.type) {
    case 'ZOOM_IN': {
      const i = ZOOM_LEVELS.indexOf(state.level)
      return i > 0 ? { ...state, level: ZOOM_LEVELS[i - 1] } : state
    }
    case 'ZOOM_OUT': {
      const i = ZOOM_LEVELS.indexOf(state.level)
      return i < ZOOM_LEVELS.length - 1 ? { ...state, level: ZOOM_LEVELS[i + 1] } : state
    }
    case 'SET_LEVEL':
      return { ...state, level: action.level }
    case 'PAN':
      return { ...state, offsetDays: state.offsetDays + action.days }
    case 'SET_OFFSET':
      return { ...state, offsetDays: action.days }
    case 'GO_TO_TODAY':
      return { ...state, offsetDays: action.todayOffsetDays }
    case 'PREV_PERIOD':
      return { ...state, offsetDays: state.offsetDays - PERIOD_STEP_DAYS[state.level] }
    case 'NEXT_PERIOD':
      return { ...state, offsetDays: state.offsetDays + PERIOD_STEP_DAYS[state.level] }
    case 'FIT':
      // Objet TOUJOURS neuf, même à valeurs égales : un 2e `F` après un défilement
      // manuel doit re-rendre pour que la frise ré-applique le cadrage (`TimelineView`).
      return { level: action.level, offsetDays: action.offsetDays }
    default:
      return state
  }
}

/**
 * #593 — Zoom CONTINU de la frise desktop : échelle `pxPerDay` bornée, un cran la
 * multiplie ou la divise par `ZOOM_STEP`. Les frises mobiles gardent `zoomReducer`.
 */
/** Borne large du zoom manuel : le trimestre. */
export const MIN_PX_PER_DAY = DAY_WIDTH_PX.quarter
/** Borne fine du zoom manuel : l'heure (16 px par heure). */
export const MAX_PX_PER_DAY = 384
/** Le recadrage `F` peut descendre jusqu'à l'ancien niveau année. */
export const FIT_MIN_PX_PER_DAY = DAY_WIDTH_PX.year
/** Facteur d'un cran de zoom (clavier, boutons). */
export const ZOOM_STEP = 1.5

export interface ContinuousZoomState {
  pxPerDay: number
  /** Décalage horizontal en jours depuis `rangeStart` (même repère que `ZoomState`). */
  offsetDays: number
}

export type ContinuousZoomAction =
  | { type: 'ZOOM_IN' }
  | { type: 'ZOOM_OUT' }
  /** Molette : facteur dérivé de `deltaY`. */
  | { type: 'ZOOM_BY'; factor: number }
  | { type: 'PAN'; days: number }
  | { type: 'SET_OFFSET'; days: number }
  | { type: 'GO_TO_TODAY'; todayOffsetDays: number }
  | { type: 'PREV_PERIOD' }
  | { type: 'NEXT_PERIOD' }
  | { type: 'FIT'; pxPerDay: number; offsetDays: number }

export const initialContinuousZoomState: ContinuousZoomState = {
  pxPerDay: DAY_WIDTH_PX.month,
  offsetDays: 0,
}

/**
 * #593 — Palier discret qui sert de SEUIL à une échelle continue : le plus fin dont la
 * largeur de jour ne dépasse pas `pxPerDay` (`year` en dessous de tout). Pilote le pas
 * de [ / ], l'overlay week-end et la granularité de la règle, comme avant à ce palier.
 */
export function zoomLevelForScale(pxPerDay: number): ZoomLevel {
  return ZOOM_LEVELS.find((l) => DAY_WIDTH_PX[l] <= pxPerDay) ?? ZOOM_LEVELS[ZOOM_LEVELS.length - 1]
}

/**
 * Échelle visée bornée au zoom manuel, dans le seul sens du geste : un zoom avant ne
 * bute que sur `MAX_PX_PER_DAY`, un zoom arrière sur `MIN_PX_PER_DAY`. Après un
 * recadrage sous `MIN_PX_PER_DAY`, un zoom avant progresse donc par son facteur, et un
 * zoom arrière reste sans effet (il ne remonte jamais à la borne).
 */
function zoomTo(state: ContinuousZoomState, target: number): ContinuousZoomState {
  const pxPerDay =
    target > state.pxPerDay ? Math.min(MAX_PX_PER_DAY, target) : Math.max(MIN_PX_PER_DAY, target)
  if (!((pxPerDay - state.pxPerDay) * (target - state.pxPerDay) > 0)) return state
  return { ...state, pxPerDay }
}

/**
 * #593 — Pas de [ / ] à une échelle continue : celui du palier-seuil
 * (`zoomLevelForScale`), sauf dans la zone horaire (`HOUR_TICKS_MIN_PX_PER_DAY`) où il
 * vaut un jour. Une semaine à 384 px/jour sauterait plus de deux largeurs d'écran.
 */
export function periodStepDaysForScale(pxPerDay: number): number {
  return pxPerDay >= HOUR_TICKS_MIN_PX_PER_DAY ? 1 : PERIOD_STEP_DAYS[zoomLevelForScale(pxPerDay)]
}

export function continuousZoomReducer(
  state: ContinuousZoomState,
  action: ContinuousZoomAction,
): ContinuousZoomState {
  switch (action.type) {
    case 'ZOOM_IN':
      return zoomTo(state, state.pxPerDay * ZOOM_STEP)
    case 'ZOOM_OUT':
      return zoomTo(state, state.pxPerDay / ZOOM_STEP)
    case 'ZOOM_BY':
      return zoomTo(state, state.pxPerDay * action.factor)
    case 'PAN':
      return { ...state, offsetDays: state.offsetDays + action.days }
    case 'SET_OFFSET':
      return { ...state, offsetDays: action.days }
    case 'GO_TO_TODAY':
      return { ...state, offsetDays: action.todayOffsetDays }
    case 'PREV_PERIOD':
      return { ...state, offsetDays: state.offsetDays - periodStepDaysForScale(state.pxPerDay) }
    case 'NEXT_PERIOD':
      return { ...state, offsetDays: state.offsetDays + periodStepDaysForScale(state.pxPerDay) }
    case 'FIT':
      // Objet TOUJOURS neuf (cf. `zoomReducer`). L'échelle peut descendre sous
      // `MIN_PX_PER_DAY`, jusqu'à `FIT_MIN_PX_PER_DAY` (`computeFit`).
      return { pxPerDay: action.pxPerDay, offsetDays: action.offsetDays }
    default:
      return state
  }
}

/** `deltaY` d'un cran de molette souris (mode pixel), qui vaut un `ZOOM_STEP`. */
export const WHEEL_NOTCH_PX = 100

/**
 * #593 — Facteur de zoom d'un événement `wheel` : `ZOOM_STEP` à la puissance du nombre
 * de crans (fractionnaire au pavé tactile), donc proportionnel au mouvement, borné à
 * un cran par événement. `deltaY` négatif = zoom avant. Modes ligne et page ramenés au
 * pixel (trois lignes ou une page par cran).
 */
export function wheelZoomFactor(deltaY: number, deltaMode = 0): number {
  const px =
    deltaMode === 1
      ? (deltaY * WHEEL_NOTCH_PX) / 3
      : deltaMode === 2
        ? deltaY * WHEEL_NOTCH_PX
        : deltaY
  const notches = Math.max(-1, Math.min(1, -px / WHEEL_NOTCH_PX))
  return ZOOM_STEP ** notches
}

/**
 * #593 — Jour (fractionnaire, depuis `rangeStart`) sous le curseur. `cursorX` se mesure
 * depuis le bord gauche du conteneur défilant, gouttière comprise.
 */
export function cursorDayFromScroll(
  scrollLeft: number,
  cursorX: number,
  pxPerDay: number,
  gutterPx: number,
): number {
  return (scrollLeft + cursorX - gutterPx) / pxPerDay
}

/** #593 — `scrollLeft` qui ramène `cursorDay` sous le curseur à l'échelle donnée. */
export function scrollLeftForCursorDay(
  cursorDay: number,
  cursorX: number,
  pxPerDay: number,
  gutterPx: number,
): number {
  return cursorDay * pxPerDay - cursorX + gutterPx
}

/** #824 — Période entre deux jours (bornes incluses). */
export type DateSpan = { from: Date; to: Date }

/**
 * #824 — Période réellement visible d'une frise. `startPx` : décalage, depuis `rangeStart`, du
 * premier pixel de piste visible (à droite de la gouttière) ; `widthPx` : largeur visible hors
 * gouttière. `null` tant que l'échelle ou la largeur n'est pas positive (frise pas mesurée).
 */
export function visibleWindowSpan(w: {
  rangeStart: Date
  startPx: number
  widthPx: number
  pxPerDay: number
}): DateSpan | null {
  if (w.pxPerDay <= 0 || w.widthPx <= 0) return null
  return {
    from: addDays(w.rangeStart, Math.floor(w.startPx / w.pxPerDay)),
    to: addDays(w.rangeStart, Math.ceil((w.startPx + w.widthPx) / w.pxPerDay) - 1),
  }
}

/** #824 — Deux périodes qui tombent sur les mêmes jours (`addDays` rend des minuits locaux). */
export function isSameSpan(a: DateSpan, b: DateSpan): boolean {
  return a.from.getTime() === b.from.getTime() && a.to.getTime() === b.to.getTime()
}

const hoursFormatters = new Map<string, Intl.NumberFormat>()

/** #593 — Heures par pixel (24 / pxPerDay), deux chiffres significatifs, au format de `locale`. */
export function formatHoursPerPx(pxPerDay: number, locale: string): string {
  let fmt = hoursFormatters.get(locale)
  if (!fmt) {
    fmt = new Intl.NumberFormat(locale, { maximumSignificantDigits: 2 })
    hoursFormatters.set(locale, fmt)
  }
  return fmt.format(24 / pxPerDay)
}

/** #593 — Graduations horaires à partir de deux fois l'ancien palier jour (192 px/jour). */
export const HOUR_TICKS_MIN_PX_PER_DAY = DAY_WIDTH_PX.day * 2

/**
 * #593 — Unité des graduations selon l'échelle : heures au-delà de
 * `HOUR_TICKS_MIN_PX_PER_DAY`, sinon celle du palier-seuil (`zoomLevelForScale`) :
 * jours dès la semaine (34), semaines dès le mois (12), mois en dessous.
 */
export function tickUnitForScale(pxPerDay: number): TickUnit {
  if (pxPerDay >= HOUR_TICKS_MIN_PX_PER_DAY) return 'hour'
  return MAJOR_TICK_UNIT[zoomLevelForScale(pxPerDay)]
}

/**
 * #597 — Étendue en JOURS (repère `rangeStart`) des événements AFFICHÉS : ceux des
 * seules ressources `displayedResourceIds` (l'appelant y applique masquage et repli).
 * Calculée sur les DONNÉES, jamais sur le DOM (la virtualisation ne monte qu'une bande).
 * Une durée court jusqu'à la fin de sa barre (`dayOffset + spanDays`) ; un ponctuel
 * s'arrête à sa date (son pin y est centré). `null` : rien d'affiché.
 */
export function displayedEventDayExtent(
  indexed: Map<string, EventGeometry[]>,
  displayedResourceIds: Iterable<string>,
): { startDay: number; endDay: number } | null {
  let startDay = Infinity
  let endDay = -Infinity
  for (const resourceId of displayedResourceIds) {
    const geometries = indexed.get(resourceId)
    if (!geometries) continue
    for (const g of geometries) {
      const end = eventKind(g.event) === 'single' ? g.dayOffset : g.dayOffset + g.spanDays
      if (g.dayOffset < startDay) startDay = g.dayOffset
      if (end > endDay) endDay = end
    }
  }
  return startDay === Infinity ? null : { startDay, endDay }
}

/** Ramène une date à minuit (comparaisons/arithmétique de jours stables). */
export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

const MS_PER_DAY = 86_400_000

/** Nombre entier de jours (calendaires) entre deux dates (b - a). */
export function daysBetween(a: Date, b: Date): number {
  return Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / MS_PER_DAY)
}

export function addDays(d: Date, n: number): Date {
  const r = startOfDay(d)
  r.setDate(r.getDate() + n)
  return r
}

export function isWeekend(d: Date): boolean {
  const day = d.getDay()
  return day === 0 || day === 6
}

/** Marge de l'étendue de la frise, en jours de part et d'autre des events (téléphone, fiche produit). */
export const DEFAULT_RANGE_PAD_DAYS = 30

/**
 * Marge de l'étendue de la frise ORDINATEUR PRINCIPALE, en jours de part et d'autre des events (#806).
 * Valeur retenue : 130 jours. Le recadrage (touche F) réserve à droite au plus
 * PIN_LABEL_OFFSET_PX (11, décalage du libellé) + LABEL_MAX_WIDTH_PX (240, largeur maximale)
 * + FIT_EDGE_AIR_PX (35, air) = 286 px. À l'échelle la plus large du recadrage
 * (FIT_MIN_PX_PER_DAY = 2,2 px/jour) il faut donc 286 / 2,2 = 130 jours de marge de queue,
 * sinon le navigateur rabat le défilement et le recadrage ne centre plus.
 * La marge est la même à gauche : l'étendue reste symétrique autour des events.
 * Téléphone et fiche produit gardent `DEFAULT_RANGE_PAD_DAYS` (30 jours).
 */
export const DESKTOP_RANGE_PAD_DAYS = 130

/**
 * Étendue totale de la frise à partir des events : du premier au dernier, avec
 * une marge (padDays) de part et d'autre. Si aucun event, fenêtre par défaut
 * centrée sur `today` (±padDays). Garantit une frise non vide (frise = produit).
 */
export function computeRange(
  events: Pick<FullCalendarEvent, 'start' | 'end'>[],
  today: Date,
  padDays = DEFAULT_RANGE_PAD_DAYS,
): { rangeStart: Date; rangeEnd: Date; totalDays: number } {
  let min = Infinity
  let max = -Infinity
  for (const e of events) {
    const s = parseLocalDate(e.start).getTime()
    const en = parseLocalDate(e.end || e.start).getTime()
    if (!Number.isNaN(s)) min = Math.min(min, s)
    if (!Number.isNaN(en)) max = Math.max(max, en)
  }
  const t = startOfDay(today).getTime()
  if (min === Infinity) {
    min = t
    max = t
  }
  // Toujours inclure aujourd'hui dans l'étendue (l'indicateur TODAY doit exister).
  min = Math.min(min, t)
  max = Math.max(max, t)

  const rangeStart = addDays(startOfDay(new Date(min)), -padDays)
  const rangeEnd = addDays(startOfDay(new Date(max)), padDays)
  const totalDays = Math.max(1, daysBetween(rangeStart, rangeEnd) + 1)
  return { rangeStart, rangeEnd, totalDays }
}

export interface PositionedEvent extends FullCalendarEvent {
  /** Abscisse px de la DATE de début depuis `rangeStart` (échelle px/jour du zoom). */
  leftPx: number
  /**
   * #594 — EMPRISE HORIZONTALE RÉSERVÉE à droite de `leftPx`, pas la largeur peinte :
   *  - durée : `max(minWidth, durée × px/jour)` (≥ minWidth pour rester cliquable) ;
   *  - ponctuel : `pinFootprintPx` (pin + place du libellé, maquette `layoutLane` :
   *    100 px desktop / 90 px mobile), invariant au zoom. #746 : les vues l'élargissent
   *    ensuite à la place ESTIMÉE de leur libellé (`label-reserve.ts`), ce plancher
   *    compris.
   * La géométrie exacte d'un événement sur la piste passe par `eventTrackExtent`
   * (le pin déborde de sa demi-largeur à GAUCHE de la date).
   */
  widthPx: number
  /**
   * #746 — Emprise réservée APRÈS la barre (px) pour son libellé EXTÉRIEUR de secours
   * (barre à faible contraste, desktop), posée par `applyLabelReserves`. Absente : aucun
   * libellé dehors. Consommée par l'empilage (`layoutLane`), jamais peinte.
   */
  labelTrailPx?: number
  status: 'expired' | 'ongoing' | 'upcoming'
  /** #812 — verdict « passé » calculé par `indexEventsByResource` ; absent = à calculer. */
  past?: boolean
}

/**
 * #594 — Deux rendus distincts sur la frise (handoff « Traitement visuel des barres ») :
 * `duration` = barre pleine proportionnelle à la durée, `single` = pin compact centré
 * sur la date + libellé à droite en encre de page. Seul `type === 'single'` produit un
 * pin : toute autre valeur garde la barre (comportement historique, aucune donnée
 * existante ne change de rendu par défaut).
 */
export type EventKind = 'single' | 'duration'

export function eventKind(event: Pick<FullCalendarEvent, 'extendedProps'>): EventKind {
  return event.extendedProps?.type === 'single' ? 'single' : 'duration'
}

/** Largeur minimale (px) d'une barre de durée aux zooms larges. */
export const DEFAULT_MIN_WIDTH_PX = 6

/** #594 — Largeur peinte du pin (maquette : 10 px, centré sur la date). */
export const PIN_WIDTH_PX = 10
/** Demi-largeur : le pin commence à `leftPx − PIN_HALF_WIDTH_PX` (maquette `left: x − 5`). */
export const PIN_HALF_WIDTH_PX = PIN_WIDTH_PX / 2
/**
 * #594 — Emprise réservée APRÈS la date d'un ponctuel (maquette `layoutLane` : fin
 * réservée = début + 100 px desktop / 90 px mobile). Sert à la virtualisation et à
 * `ensureVisible` : un pin dont le libellé est à l'écran ne doit pas être démonté.
 * #746 — c'est un PLANCHER : `applyLabelReserves` (`label-reserve.ts`) élargit l'emprise
 * d'un pin à la place estimée de son libellé (plafond 11 + 240 px), et le CSS coupe le
 * libellé à cette place (`--mt-label-max`) : il ne dépasse plus son emprise.
 */
export const PIN_FOOTPRINT_PX = { desktop: 100, mobile: 90 } as const
/** #594 — Largeur d'un ponctuel dans le résumé d'une catégorie repliée (maquette §C : 6 px). */
export const SUMMARY_PIN_WIDTH_PX = 6

/**
 * #804 — Air (px) laissé entre l'emprise réelle d'un événement en bout d'étendue et le
 * bord de la piste après un recadrage `F`. Valeur héritée de #597 (marge 40 = demi-pin
 * 5 + 35 d'air) : le bord GAUCHE ne bouge pas.
 */
export const FIT_EDGE_AIR_PX = 35

/** Marges (px) d'un recadrage, ASYMÉTRIQUES : un pin déborde peu à gauche, beaucoup à droite. */
export interface FitMargins {
  /** Avant le 1er jour de l'étendue : le pin y déborde de sa demi-largeur (une barre, de 0). */
  leadPx: number
  /** Après le dernier jour : le pin y porte son libellé (emprise `PIN_FOOTPRINT_PX`). */
  trailPx: number
}

/**
 * #804 — Marges de cadrage dérivées de l'EMPRISE RÉELLE d'un ponctuel (`eventTrackExtent`) :
 * `[date − PIN_HALF_WIDTH_PX, date + PIN_FOOTPRINT_PX[vue]]`, plus `FIT_EDGE_AIR_PX` de
 * chaque côté. Avant #804, une marge unique de 40 px des DEUX côtés laissait le libellé
 * du dernier pin (≈ 100 px à droite de sa date) coupé par le bord droit.
 *  - desktop : 40 / 135 px ; mobile : 40 / 125 px.
 * `mobile` est RÉSERVÉ, non branché : seul `TimelineView.fitToEvents` (touche F, desktop)
 * appelle `computeFit` ; les frises mobiles ne recadrent pas.
 * Le plancher `PIN_FOOTPRINT_PX` couvre un libellé d'environ 19 caractères avec l'air
 * (desktop : (135 − 11) / 6,6 px). Un libellé plus long (#746 : réserve jusqu'à 251 px)
 * exige que l'appelant passe sa réserve réelle : `{ ...FIT_MARGINS_PX.desktop,
 * trailPx: Math.max(FIT_MARGINS_PX.desktop.trailPx, reservePx + FIT_EDGE_AIR_PX) }`.
 */
export const FIT_MARGINS_PX: Readonly<Record<'desktop' | 'mobile', Readonly<FitMargins>>> = {
  desktop: {
    leadPx: PIN_HALF_WIDTH_PX + FIT_EDGE_AIR_PX,
    trailPx: PIN_FOOTPRINT_PX.desktop + FIT_EDGE_AIR_PX,
  },
  mobile: {
    leadPx: PIN_HALF_WIDTH_PX + FIT_EDGE_AIR_PX,
    trailPx: PIN_FOOTPRINT_PX.mobile + FIT_EDGE_AIR_PX,
  },
}

/**
 * #597 — Cadrage `F` : échelle qui fait tenir `extent` dans
 * `viewportTrackWidthPx − margins.leadPx − margins.trailPx`, et `offsetDays` (même
 * repère que `PAN`/`SET_OFFSET` : jour affleurant la gouttière. `GO_TO_TODAY` pose le
 * même offset, mais `T` centre ensuite la vue, #876) qui CENTRE l'étendue
 * dans cette largeur utile — alignée à gauche (`leadPx` compris) si elle déborde même
 * en `year`. Borné à 0 à gauche ; le bord droit est rabattu par le navigateur. `null`
 * (no-op) : rien d'affiché ou viewport sans largeur.
 *
 * #804 — marges asymétriques (`FIT_MARGINS_PX`, desktop par défaut : seule la frise
 * desktop `TimelineView` recadre). Un ponctuel seul a donc son emprise pin + libellé
 * CENTRÉE (même air des deux côtés), et non plus sa date.
 */
export function computeFit(
  extent: { startDay: number; endDay: number } | null,
  viewportTrackWidthPx: number,
  margins: Readonly<FitMargins> = FIT_MARGINS_PX.desktop,
): { level: ZoomLevel; pxPerDay: number; offsetDays: number } | null {
  if (!extent || !(viewportTrackWidthPx > 0)) return null
  const usablePx = Math.max(0, viewportTrackWidthPx - margins.leadPx - margins.trailPx)
  const spanDays = Math.max(0, extent.endDay - extent.startDay)
  const idealPxPerDay = spanDays === 0 ? Infinity : usablePx / spanDays
  // `level` : palier discret le plus fin qui tient (frises à paliers, lecture des tests #597).
  const level = zoomLevelForScale(idealPxPerDay)
  // #593 — échelle continue : l'idéale, bornée entre l'heure et l'ancien palier année.
  const pxPerDay = Math.min(MAX_PX_PER_DAY, Math.max(FIT_MIN_PX_PER_DAY, idealPxPerDay))
  const spanPx = spanDays * pxPerDay
  const leadPx = margins.leadPx + Math.max(0, (usablePx - spanPx) / 2)
  return { level, pxPerDay, offsetDays: Math.max(0, extent.startDay - leadPx / pxPerDay) }
}

/**
 * #594 — Intervalle [start, end] réellement occupé par un événement dans le repère
 * PISTE. Un pin déborde de `PIN_HALF_WIDTH_PX` à gauche de sa date ; une barre
 * commence exactement à la date. Consommé par la virtualisation horizontale et
 * par l'élargissement de fenêtre avant focus clavier.
 */
export function eventTrackExtent(
  event: Pick<PositionedEvent, 'leftPx' | 'widthPx' | 'extendedProps'>,
): { start: number; end: number } {
  const start = eventKind(event) === 'single' ? event.leftPx - PIN_HALF_WIDTH_PX : event.leftPx
  return { start, end: event.leftPx + event.widthPx }
}

/**
 * #349 — Géométrie d'un event INDÉPENDANTE du zoom : offsets exprimés en JOURS,
 * pas en pixels. C'est la moitié chère du positionnement (parsing de dates,
 * `daysBetween` — deux `Date` allouées par appel, dérivation du statut) et elle
 * ne dépend QUE de `events` / `rangeStart` / `now`. Le zoom, lui, ne change que
 * l'échelle px/jour : il n'a aucune raison de la recalculer.
 */
export interface EventGeometry {
  event: FullCalendarEvent
  /** Décalage en jours depuis `rangeStart`. */
  dayOffset: number
  /** Durée en jours (≥ 1). */
  spanDays: number
  status: PositionedEvent['status']
  /** #812 — verdict « passé » (`isPastEvent`), calculé UNE fois ici, pas à chaque rendu. */
  past: boolean
}

/**
 * #812 — Une occurrence réelle de l'événement couvre-t-elle le jour civil de `today` ?
 * Ponctuel ou borné : début ≤ aujourd'hui ≤ fin. Série : dernière occurrence dont le
 * début est ≤ aujourd'hui (et ≤ `seriesHorizon`, borne incluse), même calcul que la frise
 * et `isPastEvent` (`occurrenceStart` depuis l'origine), durée = celle de la 1re.
 */
function occurrenceCoversDay(
  event: FullCalendarEvent,
  start: Date,
  end: Date,
  today: Date,
): boolean {
  const day = startOfDay(today).getTime()
  const origin = startOfDay(start)
  const span = Math.max(0, daysBetween(origin, end))
  const props = event.extendedProps
  const unit = props?.isRecurring ? props.recurrenceUnit : null
  if (!unit) return origin.getTime() <= day && day <= addDays(origin, span).getTime()

  const bound = props?.recurrenceEndDate ? parseLocalDate(props.recurrenceEndDate) : null
  const horizon = seriesHorizon({
    start: origin,
    unit,
    endDate: bound && !Number.isNaN(bound.getTime()) ? startOfDay(bound) : null,
  }).getTime()
  let lastStart: Date | null = null
  for (let k = 0; k < MAX_OCCURRENCES; k++) {
    const next = occurrenceStart(origin, unit, k)
    if (next.getTime() > day || next.getTime() > horizon) break
    lastStart = next
  }
  return lastStart !== null && day <= addDays(lastStart, span).getTime()
}

/**
 * #349 — Passe INVARIANTE AU ZOOM de `positionEvents` : parse les dates une fois
 * et produit une géométrie en jours par ressource. À mémoïser sur
 * `[events, rangeStart, now]` (cf. `TimelineView`).
 */
export function indexEventsByResource(
  events: FullCalendarEvent[],
  rangeStart: Date,
  now: Date,
): Map<string, EventGeometry[]> {
  const map = new Map<string, EventGeometry[]>()
  for (const event of events) {
    const resourceId = event.resourceId
    if (!resourceId) continue

    const eventStart = parseLocalDate(event.start)
    const eventEnd = parseLocalDate(event.end || event.start)
    if (Number.isNaN(eventStart.getTime())) continue

    const dayOffset = daysBetween(rangeStart, eventStart)
    const spanDays = Math.max(1, daysBetween(eventStart, eventEnd))

    // #812 — statut exact, dérivé de DEUX questions distinctes :
    //  - « Terminé » = `isPastEvent` (règle de l'historique produit) : fin strictement
    //    antérieure à aujourd'hui, dernière occurrence réelle pour une série bornée ;
    //  - « En cours » = une occurrence RÉELLE couvre aujourd'hui. Une série entre deux
    //    occurrences n'est pas en cours (« À venir »), même si son premier événement est
    //    révolu et sa borne de série lointaine. Un événement qui finit aujourd'hui est en
    //    cours : la comparaison se fait en jours civils, pas en instants (minuit de fin
    //    < maintenant ferait basculer à tort).
    const past = isPastTimelineEvent(event, now)
    const status: PositionedEvent['status'] = past
      ? 'expired'
      : occurrenceCoversDay(event, eventStart, eventEnd, now)
        ? 'ongoing'
        : 'upcoming'

    let bucket = map.get(resourceId)
    if (!bucket) {
      bucket = []
      map.set(resourceId, bucket)
    }
    bucket.push({ event, dayOffset, spanDays, status, past })
  }
  return map
}

/**
 * #349 — Passe DÉPENDANTE DU ZOOM : pure arithmétique (jours × px/jour), aucune
 * `Date` construite, aucun parsing. C'est la seule chose qu'un changement de
 * niveau de zoom doit refaire.
 */
export function scaleEventPositions(
  indexed: Map<string, EventGeometry[]>,
  dayWidth: number,
  minWidth = DEFAULT_MIN_WIDTH_PX,
  pinFootprintPx: number = PIN_FOOTPRINT_PX.desktop,
): Map<string, PositionedEvent[]> {
  const map = new Map<string, PositionedEvent[]>()
  for (const [resourceId, geometries] of indexed) {
    const positioned: PositionedEvent[] = new Array(geometries.length)
    for (let i = 0; i < geometries.length; i++) {
      const g = geometries[i]
      positioned[i] = {
        ...g.event,
        leftPx: g.dayOffset * dayWidth,
        // #594 — un ponctuel ne s'étire JAMAIS avec le zoom : emprise constante.
        // L'ancien `Math.max(minWidth, spanDays × dayWidth)` en faisait une barre
        // d'un jour, indiscernable d'une durée d'un jour.
        widthPx:
          eventKind(g.event) === 'single'
            ? pinFootprintPx
            : Math.max(minWidth, g.spanDays * dayWidth),
        status: g.status,
        past: g.past,
      }
    }
    map.set(resourceId, positioned)
  }
  return map
}

/**
 * Positionne les events sur l'axe px (échelle = dayWidth). Ne clampe PAS à une
 * fenêtre de 30 j (contrairement à `buildEventsByResource` de #47) : la frise
 * #55 est continue → un event garde sa position absolue sur toute l'étendue, le
 * scroll horizontal révèle le reste. Statut dérivé vs `now`.
 *
 * #349 — Composition des deux passes ci-dessus (comportement INCHANGÉ). Les
 * appelants sensibles au zoom (`TimelineView`) appellent les deux passes
 * séparément pour ne refaire que la seconde.
 */
export function positionEvents(
  events: FullCalendarEvent[],
  rangeStart: Date,
  dayWidth: number,
  now: Date,
  minWidth = DEFAULT_MIN_WIDTH_PX,
  pinFootprintPx: number = PIN_FOOTPRINT_PX.desktop,
): Map<string, PositionedEvent[]> {
  return scaleEventPositions(
    indexEventsByResource(events, rangeStart, now),
    dayWidth,
    minWidth,
    pinFootprintPx,
  )
}

export interface RulerTick {
  /** Décalage gauche en px depuis `rangeStart`. */
  leftPx: number
  label: string
  /** Vrai si la graduation tombe sur un week-end (jour) → overlay distinct. */
  weekend: boolean
  /** Première graduation d'un nouveau mois (renfort visuel). */
  monthBoundary: boolean
}

/**
 * #69 (absorption) — Cache des formateurs `Intl`. Leur CONSTRUCTION est le poste
 * de coût dominant du calcul de la règle (~20 ms à froid, mesuré au banc #69),
 * loin devant le parcours des events. `buildRulerTicks` étant rappelé à chaque
 * changement de zoom / d'étendue, on les instancie une fois par locale.
 * Un formateur `Intl.DateTimeFormat` est sans état côté formatage → partageable.
 */
const rulerFormatters = new Map<
  string,
  { dayFmt: Intl.DateTimeFormat; monthFmt: Intl.DateTimeFormat; hourFmt: Intl.DateTimeFormat }
>()

function getRulerFormatters(locale: string) {
  let cached = rulerFormatters.get(locale)
  if (!cached) {
    cached = {
      // Jours et semaines partagent le même format (numéro + mois court).
      dayFmt: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }),
      monthFmt: new Intl.DateTimeFormat(locale, { month: 'short', year: '2-digit' }),
      hourFmt: new Intl.DateTimeFormat(locale, { hour: 'numeric' }),
    }
    rulerFormatters.set(locale, cached)
  }
  return cached
}

/**
 * Construit les graduations MAJEURES de la règle, adaptées au niveau de zoom
 * (jours en vue jour/semaine, semaines en vue mois, mois en vue trimestre/année).
 * Les libellés sont localisés via `Intl.DateTimeFormat` (formateurs mutualisés).
 */
export function buildRulerTicks(
  rangeStart: Date,
  totalDays: number,
  level: ZoomLevel,
  dayWidth: number,
  locale: string,
): RulerTick[] {
  return buildTicksForUnit(rangeStart, totalDays, MAJOR_TICK_UNIT[level], dayWidth, locale)
}

/**
 * #593 — Règle de la frise desktop à échelle continue : unité par seuils
 * (`tickUnitForScale`), graduations horaires au plus fin. `days` restreint les
 * graduations HORAIRES aux jours `[startDay, endDay[` (la bande rendue) : jusqu'à huit
 * par jour, elles ne se génèrent pas sur toute l'étendue. Les autres unités l'ignorent.
 */
export function buildRulerTicksForScale(
  rangeStart: Date,
  totalDays: number,
  pxPerDay: number,
  locale: string,
  days?: { startDay: number; endDay: number },
): RulerTick[] {
  return buildTicksForUnit(
    rangeStart,
    totalDays,
    tickUnitForScale(pxPerDay),
    pxPerDay,
    locale,
    days,
  )
}

/** Écart minimal (px) entre deux graduations horaires : place d'un libellé de jour. */
export const HOUR_TICK_MIN_GAP_PX = 48
const HOUR_TICK_STEPS = [1, 2, 3, 6, 12] as const

function buildTicksForUnit(
  rangeStart: Date,
  totalDays: number,
  unit: TickUnit,
  dayWidth: number,
  locale: string,
  days?: { startDay: number; endDay: number },
): RulerTick[] {
  const ticks: RulerTick[] = []
  const end = addDays(rangeStart, totalDays)

  const { dayFmt, monthFmt, hourFmt } = getRulerFormatters(locale)

  if (unit === 'hour') {
    // Pas horaire le plus fin qui laisse `HOUR_TICK_MIN_GAP_PX` entre deux graduations.
    // Minuit porte la date ; les libellés d'heure, identiques chaque jour, sont formatés une fois.
    const hourPx = dayWidth / 24
    const step = HOUR_TICK_STEPS.find((h) => h * hourPx >= HOUR_TICK_MIN_GAP_PX) ?? 12
    const hourLabels: string[] = []
    for (let h = step; h < 24; h += step) {
      hourLabels.push(hourFmt.format(new Date(2000, 0, 1, h)))
    }
    const firstDay = Math.max(0, days?.startDay ?? 0)
    const endDay = Math.min(totalDays, days?.endDay ?? totalDays)
    for (let i = firstDay; i < endDay; i++) {
      const d = addDays(rangeStart, i)
      ticks.push({
        leftPx: i * dayWidth,
        label: dayFmt.format(d),
        weekend: isWeekend(d),
        monthBoundary: d.getDate() === 1,
      })
      for (let k = 0; k < hourLabels.length; k++) {
        ticks.push({
          leftPx: i * dayWidth + (k + 1) * step * hourPx,
          label: hourLabels[k],
          weekend: false,
          monthBoundary: false,
        })
      }
    }
  } else if (unit === 'day') {
    for (let i = 0; i < totalDays; i++) {
      const d = addDays(rangeStart, i)
      ticks.push({
        leftPx: i * dayWidth,
        label: dayFmt.format(d),
        weekend: isWeekend(d),
        monthBoundary: d.getDate() === 1,
      })
    }
  } else if (unit === 'week') {
    // Aligne sur le lundi le plus proche ≤ rangeStart.
    const first = addDays(rangeStart, -((rangeStart.getDay() + 6) % 7))
    for (let d = new Date(first); d < end; d = addDays(d, 7)) {
      ticks.push({
        leftPx: daysBetween(rangeStart, d) * dayWidth,
        label: dayFmt.format(d),
        weekend: false,
        monthBoundary: d.getDate() <= 7,
      })
    }
  } else {
    // month / quarter / year → graduation par mois.
    const first = new Date(rangeStart.getFullYear(), rangeStart.getMonth(), 1)
    for (let d = new Date(first); d < end; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
      ticks.push({
        leftPx: daysBetween(rangeStart, d) * dayWidth,
        label: monthFmt.format(d),
        weekend: false,
        monthBoundary: d.getMonth() === 0,
      })
    }
  }
  return ticks
}

/**
 * Barres de la minimap « waveform » : densité d'events par tranche (bucket) sur
 * toute l'étendue. Hauteur normalisée [0..1] pour piloter la hauteur des barres.
 */
export function buildMinimapBuckets(
  events: FullCalendarEvent[],
  rangeStart: Date,
  totalDays: number,
  bucketCount = 60,
): number[] {
  const buckets = new Array<number>(bucketCount).fill(0)
  const span = Math.max(1, totalDays)
  for (const e of events) {
    const s = parseLocalDate(e.start)
    if (Number.isNaN(s.getTime())) continue
    const dayOffset = daysBetween(rangeStart, s)
    const idx = Math.min(bucketCount - 1, Math.max(0, Math.floor((dayOffset / span) * bucketCount)))
    buckets[idx] += 1
  }
  const max = Math.max(1, ...buckets)
  return buckets.map((b) => b / max)
}

/**
 * Segments week-end (samedi/dimanche) à surligner en fond de colonne, sur toute
 * la hauteur du rail (continuité verticale, cf. Designer S17). Uniquement
 * pertinent aux niveaux fins (jour/semaine) où un jour est assez large ; au-delà
 * on renvoie [] (surcharge visuelle inutile). Chaque segment = {leftPx, widthPx}.
 */
export function buildWeekendSegments(
  rangeStart: Date,
  totalDays: number,
  level: ZoomLevel,
  dayWidth: number,
): Array<{ leftPx: number; widthPx: number }> {
  if (level !== 'day' && level !== 'week') return []
  const segments: Array<{ leftPx: number; widthPx: number }> = []
  for (let i = 0; i < totalDays; i++) {
    const d = addDays(rangeStart, i)
    if (isWeekend(d)) {
      segments.push({ leftPx: i * dayWidth, widthPx: dayWidth })
    }
  }
  return segments
}

// #81 — `buildEventAriaLabel` DÉPLACÉ dans `lib.ts` (centralisation des helpers
// non liés au zoom + ajout de la récurrence BR-EVE-006, cf. `lib.ts`). Les
// consommateurs importent désormais depuis `./lib`. Pas de ré-export ici : deux
// `export *` (lib + zoom) exposant le même nom rendraient le symbole ambigu (et
// donc indisponible) dans le barrel `index.ts`.

/** Classe de fond de la pastille de statut (tokens DS, réutilise `.mt-evt`). */
export function statusToVar(status: PositionedEvent['status']): string {
  switch (status) {
    case 'expired':
      return 'var(--color-expired)'
    case 'ongoing':
      return 'var(--color-ongoing)'
    default:
      return 'var(--color-upcoming)'
  }
}
