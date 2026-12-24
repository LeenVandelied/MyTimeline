'use client'

import React from 'react'
import { ChevronRight } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { SUMMARY_PIN_WIDTH_PX, eventKind } from './zoom'
import type { WindowedEvent } from './virtualization'

/**
 * #671 — En-tête de catégorie des frises mobiles, commun au portrait et au paysage.
 *
 * Mêmes règles que l'en-tête du bureau (`TimelineGroupHead`, `TimelineView.tsx`) : le
 * `<button>` EST la rangée (largeur du rail, hauteur fixée en CSS, identique pliée et
 * dépliée, mesurée par `useTimelineViewport`), l'identité visible vit dans une cellule
 * sticky, et la rangée repliée porte un trait par événement.
 *
 * GESTES — un simple `onClick`, sans gestionnaire `pointer` ni `preventDefault` : le
 * navigateur n'émet pas de clic après un défilement ou un pincement, et les pointeurs
 * remontent au conteneur défilant (`useTimelineMobileGestures`).
 *
 * A11Y — nom « <catégorie>, N produits » (`aria-label`) et `aria-expanded` ; pastille,
 * compteur et résumé sont décoratifs.
 */
interface TimelineMobileGroupHeadProps {
  category: string
  /** Couleur de catégorie (`categoryColorsOf`) ; `null` → contour neutre (DEC-S85-006). */
  color: string | null
  /** Nombre de PRODUITS (lanes) de la catégorie — DEC-S85-001, pas d'événements. */
  productCount: number
  isCollapsed: boolean
  /** Événements de la catégorie repliée, déjà fenêtrés ; ignorés quand elle est dépliée. */
  summary: WindowedEvent[]
  onToggle: (category: string) => void
}

export function TimelineMobileGroupHead({
  category,
  color,
  productCount,
  isCollapsed,
  summary,
  onToggle,
}: TimelineMobileGroupHeadProps) {
  const t = useTranslations()
  return (
    <button
      type="button"
      className="mt-tlm__group-head"
      aria-expanded={!isCollapsed}
      aria-label={t('dashboard.timeline.groupHead.label', { category, count: productCount })}
      onClick={() => onToggle(category)}
      data-testid="timeline-group-head"
      data-category={category}
    >
      <span className="mt-tlm__group-cell">
        <ChevronRight
          className={cn('mt-tlv__chev', !isCollapsed && 'mt-tlv__chev--open')}
          size={13}
          strokeWidth={1.5}
          aria-hidden="true"
        />
        <span
          className="mt-tlm__group-swatch"
          data-color={color === null ? 'none' : 'set'}
          style={color === null ? undefined : { backgroundColor: color, borderColor: color }}
          aria-hidden="true"
          data-testid="timeline-group-swatch"
        />
        <span className="mt-tlm__group-label" title={category}>
          {category}
        </span>
        <span className="mt-tlm__group-count" aria-hidden="true" data-testid="timeline-group-count">
          {productCount}
        </span>
      </span>
      {isCollapsed && (
        <span
          className="mt-tlm__group-summary"
          aria-hidden="true"
          data-testid="timeline-group-summary"
        >
          {summary.map(({ event }) => {
            // #594 — ponctuel : trait court CENTRÉ sur sa date (`widthPx` est l'emprise
            // réservée à son libellé, pas une durée).
            const pin = eventKind(event) === 'single'
            return (
              <span
                key={`${event.resourceId}|${event.id}`}
                className={cn(
                  'mt-tlv__group-bar',
                  event.extendedProps?.archived === true && 'mt-tlv__group-bar--archived',
                )}
                data-testid="timeline-group-summary-bar"
                data-event-id={event.id}
                data-event-kind={pin ? 'single' : 'duration'}
                style={{
                  left: `${pin ? event.leftPx - SUMMARY_PIN_WIDTH_PX / 2 : event.leftPx}px`,
                  width: `${pin ? SUMMARY_PIN_WIDTH_PX : event.widthPx}px`,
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

export default TimelineMobileGroupHead
