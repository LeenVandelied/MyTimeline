import { eventLabelReadableInside } from './lib'
import { isRecurringSeries } from './recurrence-marks'
import {
  eventKind,
  FIT_EDGE_AIR_PX,
  FIT_MARGINS_PX,
  PIN_FOOTPRINT_PX,
  PIN_HALF_WIDTH_PX,
  type EventGeometry,
  type FitMargins,
  type PositionedEvent,
} from './zoom'

/**
 * #746 — RÉSERVE DES LIBELLÉS dans l'empilage en rangées (cœur PUR : ni React, ni DOM).
 *
 * Depuis #709, `layoutLane` (`lane-layout.ts`) empile les occurrences d'une lane selon
 * l'emprise horizontale de chacune. Deux libellés dépassaient cette emprise et se
 * peignaient sur l'occurrence suivante de leur rangée :
 *  1. le libellé d'un PONCTUEL (pin) plus long que l'emprise constante 100 / 90 px
 *     (`PIN_FOOTPRINT_PX`), alors que le CSS le laissait courir jusqu'à 240 px ;
 *  2. le libellé EXTÉRIEUR de secours d'une barre à faible contraste
 *     (`!eventLabelReadableInside`, `.mt-tlv__evt-outside`), posé après la barre et
 *     réservé à 0 px.
 *
 * DÉCISION DE CHARTE (DEC-S98, tranchée par le dev contre la recommandation ui-design de
 * tronquer à 84 / 74 px — ~12 caractères, et pas de survol au doigt pour lire la suite) :
 * RÉSERVE ESTIMÉE, SANS DOM.
 *  - largeur du texte = nombre de caractères × chasse moyenne de la police du libellé
 *    (Archivo semibold ; mesurée en navigateur le 2026-09-21 sur 12 titres fr/de/en/es :
 *    5,7 à 6,7 px/car. à 12 px, 5,9 à 7,0 à 12,5 px) — retenu ≈ 0,525 em, soit 6,3 px
 *    desktop (12 px) et 6,6 px mobile (12,5 px) ;
 *  - #752 — seconde mesure (Chromium, 1440 px, 12 px, police réelle des libellés de pin) :
 *    le glyphe `↻ ` mesure 12,4 px, compté 18,9 px avec 3 caractères (+ 52 %, soit 34 %
 *    de trop sur la largeur comptée) ; 9 titres en capitales fr/de/en/es mesurent 7,0 à
 *    8,1 px/car. (6,3 estimé) et dépassaient TOUS leur place réservée de 10 à 29 %
 *    (« CONTRÔLE TECHNIQUE » : 140,7 px pour 114 px, coupé par l'ellipse). Les deux
 *    conditions de réglage du plan (titre plus large que sa place, écart moyen > 10 %)
 *    étaient vraies. DÉCISION : réglage. Le préfixe de série compte pour 2,1 caractères
 *    (13,2 px estimés pour 12,4 mesurés, une petite marge sur la chasse des minuscules) et
 *    chaque lettre capitale ajoute `UPPERCASE_EXTRA_CHARS` : une chasse globale plus haute
 *    surréserverait de près de 20 % les titres en minuscules (calibrage d'origine). Sur
 *    l'échantillon, la place estimée couvre chaque titre de 4 à 34 px (au moins 2 %) et
 *    dépasse la mesure de 9,1 % en moyenne (0,35 par capitale donnerait 10,5 %, au-delà du
 *    seuil). Sous Linux (CI), les avances de glyphe arrondies à l'entier élargissent ces titres :
 *    0,34 par capitale couvre les deux rendus (voir `UPPERCASE_EXTRA_CHARS`). La chasse des
 *    minuscules (0,525 em, 6,3 / 6,6 px) n'a pas été remesurée.
 *    Rejouable : `e2e/sprint-752-label-width-estimate.spec.ts` ;
 *  - LIMITES DE LA MESURE : faite sous Windows, recontrôlée sous Linux pour les capitales (le glyphe `↻` peut
 *    venir d'une police de repli qui varie selon la plateforme, donc sa largeur aussi) ;
 *    vue mobile non mesurée (ratios repris par proportion de la chasse desktop) ; libellé
 *    extérieur des barres non mesuré (même estimation que le pin, padding en plus) ; un
 *    titre à majuscule initiale (« Contrôle technique ») prend environ 2 px par capitale
 *    de plus que ses minuscules, que la chasse moyenne ne couvre qu'en partie ;
 *  - pin : emprise = décalage de départ du libellé (`x + 11`) + texte, PLANCHER = l'emprise
 *    historique (100 / 90 px), PLAFOND = décalage + 240 px (l'ancien `max-width`) ;
 *  - libellé extérieur (desktop seulement : les frises mobiles n'en rendent pas) :
 *    emprise APRÈS la barre = écart 6 px + boîte (padding 2 × 4 px + texte), boîte
 *    plafonnée à 240 px ;
 *  - le CSS reçoit la place réservée en `--mt-label-max` (ellipse + `title` = titre
 *    complet) : si l'estimation est optimiste (majuscules, allemand long), le texte est
 *    COUPÉ à sa réserve, il ne déborde jamais sur l'occurrence suivante.
 *
 * Pourquoi une estimation plutôt qu'une mesure (`canvas.measureText`, DOM) : `layoutLane`
 * reste pur et déterministe (DEC-S97-002, recalcul par niveau de zoom), sans dépendance
 * au chargement de police ni seconde passe de mise en page, et testable sans navigateur.
 * Conséquence assumée : davantage de rangées quand les titres sont longs.
 *
 * #874 — RECALIBRAGE DE LA CHASSE DES MINUSCULES (décision : option recalibrage, ni mesure en
 * direct ni ellipse acceptée). Mesure sous Linux (CI, image Playwright 1.61 noble, Chromium,
 * 12 px, `e2e/sprint-874-label-width-linux.spec.ts`) : « renouvellement assurance maison »
 * (31 caractères minuscules) mesure 204 px pour 196 px réservés (`ceil(31 × 6,3)`), coupé par
 * l'ellipse alors qu'il tient dans 240 px. Il faut au moins 204 / 31 = 6,58 px par caractère :
 * la chasse desktop passe à 6,6 px (205 px réservés, 1 px de marge), la mobile à 6,9 px
 * (même rapport 12,5 / 12). Choix du recalibrage : une mesure en direct romprait la pureté de
 * `layoutLane` (voir ci-dessus), et accepter l'ellipse laisserait un titre courant coupé alors
 * qu'il tient dans le plafond. Les constantes liées suivent, pour que rien d'autre ne bouge :
 * la capitale garde sa largeur réservée (`UPPERCASE_EXTRA_CHARS` 0,34 à 0,27, soit 1,34 × 6,3
 * ≈ 1,27 × 6,6 px) et le préfixe de série reste à 13,2 px comptés (2,0 × 6,6, contre 12,4
 * mesurés). Contrepartie assumée : les titres en minuscules réservent environ 4,8 % de plus
 * (rendu Mac compris, chasse non remesurée sur ce rendu) et un titre moyen prend une rangée
 * un peu plus tôt. Écart moyen réservé / mesuré des 9 capitales du #752 : 9,5 % sur les
 * mesures Windows (seuil 10 %) et 6,4 % sous Linux (spec #752). Marge nulle sous Linux sur
 * « STEUERERKLÄRUNG ABGEBEN » (192 px mesurés, 192 réservés) : 0,278 gagnerait 1 px mais ferait
 * passer l'écart Windows à 10,1 %.
 */

/** Vue dont on estime les libellés (police et emprise plancher différentes). */
export type LabelView = 'desktop' | 'mobile'

/** Chasse moyenne (px/caractère) du libellé : 12 px desktop, 12,5 px mobile (`timeline.css`). */
export const LABEL_CHAR_WIDTH_PX = { desktop: 6.6, mobile: 6.9 } as const

/** Largeur comptée pour le préfixe de série `↻ ` (en caractères moyens). */
export const RECURRENCE_PREFIX_CHARS = 2.0

/**
 * Surcharge par lettre capitale (en caractères moyens) : une capitale est plus large (#752).
 * #874 : 0,27 depuis que la chasse des minuscules passe à 6,6 px (une capitale reste réservée
 * à environ 8,4 px, comme avant).
 * Avant cela, 0,34 et non 0,33 : sous Linux, Chromium arrondit chaque avance de glyphe à l'entier
 * (sous Windows elle reste fractionnaire), ce qui élargit les titres en capitales de 2 à 5 % (CI,
 * image Playwright 1.61 noble : « STEUERERKLÄRUNG ABGEBEN » 192 px mesurés, 186,95 sans arrondi,
 * pour 191 px réservés à 0,33). 0,34 est la valeur la plus basse qui couvre les deux rendus :
 * marge d'au moins 1 px sous Linux (écart moyen 6,7 %), 9,8 % sous Windows (seuil 10 %).
 */
export const UPPERCASE_EXTRA_CHARS = 0.27

/** Départ du libellé d'un pin depuis la date : pin à `x − 5`, largeur 10, gap 6 ⇒ `x + 11`. */
export const PIN_LABEL_OFFSET_PX = PIN_HALF_WIDTH_PX + 6

/** Plafond de largeur d'un libellé (ancien `max-width` du pin). */
export const LABEL_MAX_WIDTH_PX = 240

/** Libellé extérieur : écart barre → libellé (`EventPill`, `leftPx + widthPx + 6`). */
export const OUTSIDE_LABEL_GAP_PX = 6

/** Libellé extérieur : padding horizontal total de la boîte (`padding: 0 4px`). */
export const OUTSIDE_LABEL_PADDING_PX = 8

/** Largeur estimée (px, entière) d'un libellé, glyphe de série compris. */
export function estimateLabelWidthPx(title: string, recurring: boolean, view: LabelView): number {
  // Points de code, pas unités UTF-16 : un emoji compte pour un caractère.
  const capitals = title.match(/\p{Lu}/gu)?.length ?? 0
  const chars =
    Array.from(title).length +
    capitals * UPPERCASE_EXTRA_CHARS +
    (recurring ? RECURRENCE_PREFIX_CHARS : 0)
  return Math.ceil(chars * LABEL_CHAR_WIDTH_PX[view])
}

/** Emprise réservée d'un ponctuel après sa date (plancher historique, plafond 240 px). */
export function pinFootprintPx(title: string, recurring: boolean, view: LabelView): number {
  const raw = PIN_LABEL_OFFSET_PX + estimateLabelWidthPx(title, recurring, view)
  return Math.min(Math.max(raw, PIN_FOOTPRINT_PX[view]), PIN_LABEL_OFFSET_PX + LABEL_MAX_WIDTH_PX)
}

/** Largeur maximale du libellé d'un pin d'emprise `footprintPx` (valeur de `--mt-label-max`). */
export function pinLabelMaxPx(footprintPx: number): number {
  return Math.max(0, footprintPx - PIN_LABEL_OFFSET_PX)
}

/** Emprise réservée APRÈS une barre pour son libellé extérieur de secours. */
export function outsideLabelTrailPx(title: string, recurring: boolean): number {
  const box = Math.min(
    OUTSIDE_LABEL_PADDING_PX + estimateLabelWidthPx(title, recurring, 'desktop'),
    LABEL_MAX_WIDTH_PX,
  )
  return OUTSIDE_LABEL_GAP_PX + box
}

/** Largeur maximale de la boîte du libellé extérieur (valeur de `--mt-label-max`). */
export function outsideLabelMaxPx(trailPx: number): number {
  return Math.max(0, trailPx - OUTSIDE_LABEL_GAP_PX)
}

/**
 * Applique les réserves de libellé aux événements positionnés d'une vue :
 *  - ponctuel : `widthPx` = emprise estimée (c'est bien une emprise, jamais peinte) ;
 *  - barre à libellé extérieur (desktop) : `labelTrailPx` = emprise après la barre.
 *    Le `widthPx` d'une barre n'est PAS touché : c'est sa largeur peinte.
 * Les événements inchangés gardent leur identité (pas de copie inutile).
 */
export function applyLabelReserves(
  eventsByResource: ReadonlyMap<string, readonly PositionedEvent[]>,
  view: LabelView,
): Map<string, PositionedEvent[]> {
  const map = new Map<string, PositionedEvent[]>()
  for (const [resourceId, events] of eventsByResource) {
    map.set(
      resourceId,
      events.map((event) => {
        const recurring = isRecurringSeries(event)
        if (eventKind(event) === 'single') {
          const widthPx = pinFootprintPx(event.title, recurring, view)
          return widthPx === event.widthPx ? event : { ...event, widthPx }
        }
        if (view !== 'desktop') return event
        const archived = event.extendedProps?.archived === true
        if (eventLabelReadableInside(event.color, archived)) return event
        return { ...event, labelTrailPx: outsideLabelTrailPx(event.title, recurring) }
      }),
    )
  }
  return map
}

/**
 * #804 (suite, Sprint 117) — RÉSERVE DE QUEUE d'un recadrage `F` : emprise (px) que le
 * libellé des événements finissant au DERNIER jour de l'étendue occupe après ce jour,
 * avec la même estimation que le rendu (`applyLabelReserves`, vue desktop : seule la
 * frise desktop recadre). Ponctuel : `pinFootprintPx` (plancher 100 px) ; barre à
 * libellé extérieur : `outsideLabelTrailPx` ; barre à libellé intérieur : 0. `0` si
 * aucun événement affiché ne finit à `endDay`.
 *
 * Vit ici et non dans `zoom.ts` : ce module importe `zoom.ts` (et évalue
 * `PIN_HALF_WIDTH_PX` au chargement) — l'inverse créerait un cycle avec TDZ (#804).
 *
 * LIMITE ASSUMÉE : seuls les événements du dernier jour comptent. Un pin un jour plus tôt
 * au libellé plus long peut, à forte échelle, dépasser davantage ; le cadrage dépendrait
 * alors du niveau qu'il sert à choisir (calcul circulaire), pour un cas marginal.
 */
export function trailingLabelReservePx(
  indexed: ReadonlyMap<string, readonly EventGeometry[]>,
  displayedResourceIds: Iterable<string>,
  endDay: number,
): number {
  let reserve = 0
  for (const resourceId of displayedResourceIds) {
    for (const g of indexed.get(resourceId) ?? []) {
      const recurring = isRecurringSeries(g.event)
      if (eventKind(g.event) === 'single') {
        if (g.dayOffset === endDay) {
          reserve = Math.max(reserve, pinFootprintPx(g.event.title, recurring, 'desktop'))
        }
        continue
      }
      if (g.dayOffset + g.spanDays !== endDay) continue
      const archived = g.event.extendedProps?.archived === true
      if (eventLabelReadableInside(g.event.color, archived)) continue
      reserve = Math.max(reserve, outsideLabelTrailPx(g.event.title, recurring))
    }
  }
  return reserve
}

/**
 * Marges de recadrage desktop pour une réserve de queue donnée : la marge droite couvre
 * la réserve réelle plus `FIT_EDGE_AIR_PX`, sans descendre sous le défaut #804
 * (`FIT_MARGINS_PX.desktop`, plancher 100 + 35 px).
 */
export function fitMarginsForTrailReserve(trailReservePx: number): FitMargins {
  const base = FIT_MARGINS_PX.desktop
  return { ...base, trailPx: Math.max(base.trailPx, trailReservePx + FIT_EDGE_AIR_PX) }
}
