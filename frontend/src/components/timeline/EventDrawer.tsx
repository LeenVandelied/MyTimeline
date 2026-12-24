'use client'

import React, { useRef } from 'react'
import { Archive, ArchiveRestore, Pencil, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { PositionedEvent } from './zoom'
import { useFocusTrap } from './useFocusTrap'
import { getEventDetails } from './event-details'
import { parseLocalDate, toLocalIsoDate } from '@/lib/date-iso'

/**
 * #55 — Drawer latéral de détail événement.
 * Dérivé de `.mt-dialog` (DS) en variante slide-in droite (`.mt-drawer`).
 * Trap-focus + fermeture Échap : #316 remplace la copie inline (focus initial,
 * boucle Tab/Shift+Tab, restauration au démontage, Échap) par `useFocusTrap`
 * (#63), déjà consommé par `MobileDrawer`/`TimelineBottomSheet`/
 * `TimelineActionSheet`/`NewEventDrawer`. L'Échap reste aussi géré par le
 * listener global du parent (`TimelineView`) — double déclenchement idempotent
 * (`onClose` → `setSelected(null)`).
 *
 * #absorb (gap A) — affordance « Éditer » optionnelle : quand `onEdit` est câblé
 * (via `TimelineEditHost`), un bouton ouvre `EventEditForm` pré-rempli. Sans `onEdit`
 * (usage lecture seule historique), le bouton n'est pas rendu → aucune régression.
 *
 * #600 — fiche complète (durée et récurrence, mêmes textes que la bulle) et action secondaire
 * Archiver ou Désarchiver selon l'état de l'événement, rendue seulement avec `onSetArchived`.
 */
export interface EventDrawerProps {
  event: PositionedEvent | null
  locale: string
  onClose: () => void
  /** #absorb — ouvre l'édition de l'event (mount `EventEditForm` côté parent). */
  onEdit?: (event: PositionedEvent) => void
  /** #600 — archive (`true`) ou désarchive (`false`) l'event ; le parent confirme et écrit. */
  onSetArchived?: (event: PositionedEvent, archived: boolean) => void
}

export const EventDrawer: React.FC<EventDrawerProps> = ({
  event,
  locale,
  onClose,
  onEdit,
  onSetArchived,
}) => {
  const t = useTranslations()
  const panelRef = useRef<HTMLDivElement>(null)

  // BUG-S44-001 : `onClose` DOIT être stabilisé chez l'appelant (`TimelineView.closeDrawer`,
  // `useCallback` deps vides) — sinon re-trap à chaque rendu = vol de focus.
  useFocusTrap(panelRef, Boolean(event), onClose)

  if (!event) return null

  const startDate = parseLocalDate(event.start)
  const endDate = parseLocalDate(event.end || event.start)
  const details = getEventDetails(event, locale, t)
  const archived = event.extendedProps.archived === true
  const statusLabel = t(`dashboard.timeline.status.${event.status}`)

  return (
    <>
      <div className="mt-drawer__overlay" onClick={onClose} data-testid="timeline-drawer-overlay" />
      <div
        ref={panelRef}
        className="mt-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={event.title}
        data-testid="timeline-drawer"
      >
        <div className="mt-drawer__header">
          <h2 className="mt-drawer__title">{event.title}</h2>
          <button
            type="button"
            className="mt-drawer__close"
            onClick={onClose}
            aria-label={t('common.buttons.close')}
            data-testid="timeline-drawer-close"
          >
            <X size={16} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
        <div className="mt-drawer__body">
          <div className="mt-drawer__row">
            <span className="mt-drawer__k">{t('dashboard.timeline.drawer.product')}</span>
            <span className="mt-drawer__v">{event.extendedProps.productName}</span>
          </div>
          <div className="mt-drawer__row">
            <span className="mt-drawer__k">{t('dashboard.timeline.drawer.category')}</span>
            <span className="mt-drawer__v">{event.extendedProps.category}</span>
          </div>
          <div className="mt-drawer__row">
            <span className="mt-drawer__k">{t('dashboard.timeline.drawer.start')}</span>
            {/* #518 — convention DS (`i18n.css` §7) : une date se rend en `<time>`.
                `.mt-date--long` vaut `font-size:13px`, EXACTEMENT la valeur que
                `.mt-drawer__row` pose déjà (`timeline.css`) : la migration ne change
                donc que la fonte (mono + tabular-nums) et le `nowrap`, pas la taille. */}
            <time
              className="mt-drawer__v mt-date--long"
              dateTime={toLocalIsoDate(startDate) ?? undefined}
            >
              {details.start}
            </time>
          </div>
          <div className="mt-drawer__row">
            <span className="mt-drawer__k">{t('dashboard.timeline.drawer.end')}</span>
            <time
              className="mt-drawer__v mt-date--long"
              dateTime={toLocalIsoDate(endDate) ?? undefined}
            >
              {details.end}
            </time>
          </div>
          {details.duration && (
            <div className="mt-drawer__row">
              <span className="mt-drawer__k">{t('dashboard.timeline.drawer.duration')}</span>
              <span className="mt-drawer__v">{details.duration}</span>
            </div>
          )}
          {details.recurrence && (
            <div className="mt-drawer__row">
              <span className="mt-drawer__k">{t('dashboard.timeline.drawer.recurrence')}</span>
              <span className="mt-drawer__v">{details.recurrence}</span>
            </div>
          )}
          <div className="mt-drawer__row">
            <span className="mt-drawer__k">{t('dashboard.timeline.drawer.status')}</span>
            <span className="mt-drawer__v">{statusLabel}</span>
          </div>
        </div>
        {(onEdit || onSetArchived) && (
          <div className="mt-drawer__footer">
            {onSetArchived && (
              <button
                type="button"
                className="mt-drawer__action mt-drawer__action--secondary"
                onClick={() => onSetArchived(event, !archived)}
                data-testid={archived ? 'event-drawer-unarchive' : 'event-drawer-archive'}
              >
                {archived ? (
                  <ArchiveRestore size={16} strokeWidth={1.5} aria-hidden="true" />
                ) : (
                  <Archive size={16} strokeWidth={1.5} aria-hidden="true" />
                )}
                {archived ? t('products.detail.unarchive') : t('products.detail.archive')}
              </button>
            )}
            {onEdit && (
              <button
                type="button"
                className="mt-drawer__action"
                onClick={() => onEdit(event)}
                data-testid="event-drawer-edit"
              >
                <Pencil size={16} strokeWidth={1.5} aria-hidden="true" />
                {t('common.buttons.edit')}
              </button>
            )}
          </div>
        )}
      </div>
    </>
  )
}

export default EventDrawer
