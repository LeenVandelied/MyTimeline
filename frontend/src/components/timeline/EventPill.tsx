import React from 'react'
import { cn } from '@/lib/utils'
import { eventInkColor, eventLabelReadableInside, isPastTimelineEvent } from './lib'
import { EventPinContent } from './EventPin'
import { OUTSIDE_LABEL_GAP_PX, outsideLabelMaxPx, pinLabelMaxPx } from './label-reserve'
import { isRecurringSeries } from './recurrence-marks'
import { eventKind, PIN_HALF_WIDTH_PX, statusToVar, type PositionedEvent } from './zoom'

/**
 * #192 — EventPill : rendu compact d'un event sur la frise desktop continue.
 *
 * Décision (critère d'acceptation) : composant DÉDIÉ, PAS une réutilisation
 * d'`EventContent` (rendu « riche » du calendrier — dialog d'édition, popover
 * couleur, deps next-intl/auth/services — supprimé #634, mort depuis la
 * suppression d'`EventBar`/`Lane`). La frise desktop (`TimelineView`) n'a besoin
 * que d'une pastille cliquable (point de statut + titre tronqué) qui ouvre le
 * `EventDrawer` — un rendu volontairement léger, sans ces dépendances lourdes.
 * `EventBar.tsx` (brique #47, fenêtre fixe 30 j + `EventContent`, tous deux
 * supprimés #634) n'était PAS consommé par `TimelineView` :
 * la vraie pastille compacte à extraire était le `<button className="mt-tlv__evt">`
 * inline de `TimelineView`. C'est ce bloc qui devient `EventPill`.
 *
 * data-testid `timeline-event` + `data-event-title` PRÉSERVÉS (dépendance
 * E2E golden-path #163 + TimelineView.test.tsx).
 *
 * BR-EVE-009 : l'encre du texte est calculée par contraste WCAG via `contrastInk`
 * (helper mutualisé `lib/color.ts`), poussée dans `--mt-evt-ink`. Fini le
 * fallback `#fff` hardcodé du CSS : illisible sur les fonds clairs de la palette.
 *
 * #81 (a11y) — La pastille est le NŒUD FOCUSABLE de la navigation clavier de la
 * frise (roving tabindex : cf. `TimelineView`). Elle expose :
 *  - `tabIndex` piloté par le parent (0 = pastille active/roving, -1 = inerte) ;
 *  - `onKeyDown` délégué au parent (flèches ↑↓ = lanes, ←→ = pastilles, Home/End) ;
 *    Enter/Espace ouvrent le drawer NATIVEMENT (élément `<button>`, aucun handler
 *    custom requis → pas de double-déclenchement) ;
 *  - `data-evt-nav` (coordonnées "resourceId:index") pour que le parent retrouve
 *    et `.focus()` la bonne pastille après un déplacement au clavier ;
 *  - un GARDE-FOU CONTRASTE (point 6) : si le libellé ne passe pas AA 4.5:1
 *    À L'INTÉRIEUR de la barre (fond clair + barre étroite), le titre est répété
 *    en libellé EXTÉRIEUR (`.mt-tlv__evt-outside`), lisible sur le fond de lane.
 *
 * `pillRef` (forwardRef via callback ref du parent) reste défensif : #81 garde la
 * fonction `.focus()` robuste même si la virtualisation (Wave 7, non livrée) recycle
 * le DOM plus tard — le parent vérifie la présence du node avant d'appeler `.focus()`.
 */
export interface EventPillProps {
  event: PositionedEvent
  /** Label a11y complet (titre + statut + dates + produit + récurrence), construit par l'appelant. */
  ariaLabel: string
  onSelect: (event: PositionedEvent) => void
  /** #81 — roving tabindex : 0 pour la pastille active, -1 pour les autres. */
  tabIndex?: number
  /** #81 — délégation clavier au parent (navigation flèches / Home / End). */
  onKeyDown?: (event: React.KeyboardEvent<HTMLButtonElement>) => void
  /** #81 — coordonnée de navigation "resourceId:index" (retrouve le node à focus). */
  navKey?: string
  /** #81 — ref callback (le parent indexe les nodes pour `.focus()` défensif). */
  pillRef?: (node: HTMLButtonElement | null) => void
  /**
   * #709 — décalage vertical (px) de la RANGÉE de l'événement dans sa lane (empilage,
   * `lane-layout.ts`). Posé en `--mt-row-y`, que le DS ajoute au `top` de la barre, du
   * pin et du libellé extérieur (`timeline.css`). 0 / absent : rangée 0, rendu inchangé.
   */
  rowOffsetPx?: number
  /** #812 — verdict « passé » déjà calculé (géométrie de la frise) ; absent : calcul local. */
  past?: boolean
  /** #812 — jour de référence du calcul local de « passé » ; absent : `new Date()`. */
  today?: Date
}

export const EventPill: React.FC<EventPillProps> = ({
  event,
  ariaLabel,
  onSelect,
  tabIndex = -1,
  onKeyDown,
  navKey,
  pillRef,
  rowOffsetPx = 0,
  past: pastProp,
  today,
}) => {
  // #709 — variable posée seulement hors rangée 0 : une lane mono-rangée garde un DOM
  // strictement identique à l'avant-empilage.
  const rowVar = rowOffsetPx > 0 ? { ['--mt-row-y' as string]: `${rowOffsetPx}px` } : undefined
  const statusVar = statusToVar(event.status)
  const bg = event.color || 'var(--color-accent)'
  /**
   * #230 (BR-EVE-011/013) — un événement ARCHIVÉ n'est plus « actif » : il est GRISÉ
   * dans la frise, pas masqué (le masquage est le rôle du filtre de vue #307, en
   * AMONT). La désaturation est portée par le DS (`.mt-tlv__evt--archived`, sans
   * opacité pour ne pas faire chuter le contraste du titre) ; l'état est aussi
   * annoncé vocalement via `ariaLabel` (`buildEventAriaLabel`), donc pas véhiculé
   * par la seule couleur. `data-archived` est un CROCHET D'ASSERTION (unit + E2E) :
   * un `data-testid` ici polluerait les compteurs `timeline-event` des autres
   * surfaces (PIT-S46-001).
   */
  const archived = event.extendedProps?.archived === true
  /**
   * #812 — événement PASSÉ (règle de l'historique produit, `isPastTimelineEvent`) : sa
   * pastille décorative porte `.mt-evt--past` (grisage complet, cumulé à l'archivé). Le
   * titre et la barre ne changent pas (PIT-S61-003, PIT-S70-003) ; l'état est déjà dit
   * par le statut « Terminé » de `ariaLabel`, donc rien de plus à annoncer.
   */
  const past = pastProp ?? isPastTimelineEvent(event, today ?? new Date())
  /**
   * #595 (BR-EVE-006) — série récurrente : glyphe `↻` en préfixe (barre : `<span>` mono,
   * maquette §4 ; pin : `"↻ " + titre`, maquette §2). Décoratif (`aria-hidden`) : le
   * bouton annonce déjà la récurrence via `ariaLabel`. Conservé sur une série ARCHIVÉE
   * (elle reste une série), qui n'a en revanche ni fantôme ni connecteur.
   */
  const recurring = isRecurringSeries(event)

  /**
   * #594 — PONCTUEL : pin 10 px + libellé à droite (maquette §2), PAS une barre.
   * Même `<button>` que la barre (roving tabindex #81, `data-evt-nav`, `pillRef`,
   * état archivé #230, `aria-label` de l'appelant) : seule la peinture change.
   *  - `left = leftPx − 5` : le pin est CENTRÉ sur la date (maquette `left: x − 5`) ;
   *  - aucune largeur posée : le bouton épouse pin + libellé, et sa hauteur de 44 px
   *    (CSS `.mt-tlv__evt--pin`) fait de la zone de frappe ≥ 44 × 44 sans agrandir le
   *    pin visuel ;
   *  - pas d'encre calculée ni de libellé extérieur de secours : le libellé est
   *    TOUJOURS dehors, sur le fond de lane, en `--color-ink`.
   * `data-event-kind` est un CROCHET D'ASSERTION (attribut, pas un testid : PIT-S46-001).
   */
  if (eventKind(event) === 'single') {
    return (
      <button
        type="button"
        ref={pillRef}
        className={cn('mt-tlv__evt', 'mt-tlv__evt--pin', archived && 'mt-tlv__evt--archived')}
        data-testid="timeline-event"
        data-event-title={event.title}
        data-event-id={event.id}
        data-event-kind="single"
        data-archived={archived ? 'true' : undefined}
        data-evt-nav={navKey}
        aria-label={ariaLabel}
        tabIndex={tabIndex}
        onClick={() => onSelect(event)}
        onKeyDown={onKeyDown}
        style={{
          left: `${event.leftPx - PIN_HALF_WIDTH_PX}px`,
          ['--mt-evt' as string]: bg,
          ...rowVar,
        }}
      >
        <EventPinContent
          title={event.title}
          recurring={recurring}
          labelMaxPx={pinLabelMaxPx(event.widthPx)}
          nativeTitle={false}
        />
      </button>
    )
  }

  // #81 point 6 — si l'encre calculée ne passe pas AA À L'INTÉRIEUR de la barre,
  // on masque le titre dedans (aria-hidden, décoratif) et on le répète dehors.
  // #230 (correction review S61) — le calcul porte sur la couleur RENDUE : pour
  // un archivé, le DS désature la barre, donc encre ET verdict se calculent sur
  // le gris effectivement peint, jamais sur la couleur d'origine disparue.
  const readableInside = eventLabelReadableInside(event.color, archived)
  return (
    <>
      <button
        type="button"
        ref={pillRef}
        className={cn('mt-tlv__evt', archived && 'mt-tlv__evt--archived')}
        data-testid="timeline-event"
        data-event-title={event.title}
        data-event-id={event.id}
        data-event-kind="duration"
        data-archived={archived ? 'true' : undefined}
        data-evt-nav={navKey}
        aria-label={ariaLabel}
        tabIndex={tabIndex}
        onClick={() => onSelect(event)}
        onKeyDown={onKeyDown}
        style={{
          left: `${event.leftPx}px`,
          width: `${event.widthPx}px`,
          ['--mt-evt' as string]: bg,
          ['--mt-evt-status' as string]: statusVar,
          // BR-EVE-009 : encre lisible calculée (contraste WCAG), plus de `#fff` hardcodé.
          // #230 : sur la couleur RENDUE (désaturée si archivé) — sinon l'encre
          // décrit un fond qui n'est plus à l'écran.
          ['--mt-evt-ink' as string]: eventInkColor(event.color, archived),
          ...rowVar,
        }}
      >
        {/* #230 — `.mt-evt--archived` (DS, opacity .45 + grayscale .5) RÉUTILISÉE
            telle quelle, mais sur ce seul élément DÉCORATIF (`aria-hidden`) : posée
            sur la barre, son opacité ferait passer le titre sous AA (décision #307). */}
        <span
          className={cn('mt-tlv__evt-dot', archived && 'mt-evt--archived', past && 'mt-evt--past')}
          style={{ background: statusVar }}
          aria-hidden="true"
        />
        {/* Titre interne. `aria-hidden` CONDITIONNEL (#228). Le nom accessible du
            bouton vient TOUJOURS de son `aria-label` (il prime sur le sous-arbre) →
            démasquer ce span ne change PAS l'annonce vocale : pas de double lecture
            dans les deux cas. La bascule sert la COHÉRENCE sémantique du DOM (le
            texte visible n'est pas masqué à tort), pas le rendu lecteur d'écran :
            - `readableInside` vrai → ce span est le SEUL rendu visible du titre →
              on le laisse non masqué (aria-hidden absent). Le texte visible est
              inclus dans l'`aria-label` du bouton → Label-in-Name (WCAG 2.5.3) OK.
            - `readableInside` faux → le titre est répété DEHORS (garde-fou contraste
              #81) → ce span interne devient purement décoratif → `aria-hidden`. */}
        {recurring && (
          <span className="mt-evt-recur" aria-hidden="true">
            ↻
          </span>
        )}
        <span aria-hidden={readableInside ? undefined : true}>{event.title}</span>
      </button>
      {/* #81 point 6 — libellé extérieur de secours si contraste < 4.5:1 dedans.
          Décoratif (aria-hidden) : le bouton porte déjà l'annonce vocale complète.
          #599 — pas de `title` : son survol ouvre la bulle de l'événement, qui le retrouve
          par le bouton qui PRÉCÈDE ce nom (`useEventTooltip`). */}
      {!readableInside && (
        <span
          className="mt-tlv__evt-outside"
          data-testid="timeline-event-outside-label"
          aria-hidden="true"
          style={{
            left: `${event.leftPx + event.widthPx + OUTSIDE_LABEL_GAP_PX}px`,
            // #746 — boîte bornée à la place réservée dans l'empilage (`labelTrailPx`) :
            // coupée (ellipse) plutôt que peinte sur l'occurrence suivante.
            ...(event.labelTrailPx === undefined
              ? null
              : { ['--mt-label-max' as string]: `${outsideLabelMaxPx(event.labelTrailPx)}px` }),
            ...rowVar,
          }}
        >
          {/* #595 — le titre répété dehors garde son préfixe de série. */}
          {recurring ? `↻ ${event.title}` : event.title}
        </span>
      )}
    </>
  )
}

export default EventPill
