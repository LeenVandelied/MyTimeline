'use client'

import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Archive } from 'lucide-react'

import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { TOUCH_TARGET_BUTTON } from '@/lib/touchTarget'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'

/**
 * #230 — Confirmation d'ARCHIVAGE d'un événement (BR-EVE-011 / BR-EVE-013).
 *
 * POURQUOI UN COMPOSANT DÉDIÉ plutôt qu'une 4e variante de `DeleteConfirmDialog` :
 * ce dernier est un dialog DESTRUCTIF (bouton `variant="destructive"`, `Select` de
 * réassignation de catégorie). L'archivage est réversible. Y greffer une variante non
 * destructive aurait fait diverger la sémantique du composant partagé (le bouton rouge
 * notamment). Les primitives `ui/dialog` +
 * `ui/button` sont, elles, réutilisées telles quelles — même responsive
 * (bottom sheet < 640px / modal centré ≥ 640px) que `DeleteConfirmDialog`.
 *
 * ⚠ BR-EVE-011 — le quota d'events actifs par tier est une ANTICIPATION non
 * implémentée (`PlanPolicy.canCreateEvent` est un no-op) et AUCUN chiffre de quota
 * n'est exposé par l'API. Le message parle donc d'EFFET (« ne comptera plus parmi
 * tes événements actifs »), jamais d'un compteur « N/20 » ni d'un tier : afficher
 * un plafond ici serait inventer une donnée inexistante.
 *
 * DEUX USAGES, aucun état interne (tout est piloté par le parent) :
 *  - `EventEditForm` : la confirmation n'écrit rien, elle arme le champ `archived` que le
 *    PATCH portera au submit. Seules les trois premières props servent ;
 *  - panneau de détail de la frise (#600, `useArchiveFromDetail`) : la confirmation ÉCRIT.
 *    La fenêtre montre l'envoi en cours (`pending`) puis l'échec (`errorMessage`), sauf celui
 *    que le toast global a déjà dit : elle se ferme.
 */
export interface ArchiveConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Confirmation : le parent arme `archived` dans son formulaire, ou l'écrit (#600). */
  onConfirm: () => void
  /** #600 — envoi en cours : ni second envoi, ni fermeture. */
  pending?: boolean
  /** #600 — échec de l'écriture, déjà traduit. */
  errorMessage?: string | null
  /** #600 — l'événement a disparu : plus rien à confirmer, il ne reste qu'à fermer. */
  unavailable?: boolean
  /** #600 — place le focus à la fermeture quand l'événement a quitté la frise. */
  onCloseAutoFocus?: (event: Event) => void
}

export function ArchiveConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
  pending = false,
  errorMessage,
  unavailable = false,
  onCloseAutoFocus,
}: ArchiveConfirmDialogProps) {
  const t = useTranslations('products.archiveDialog')
  const tButtons = useTranslations('common.buttons')

  const handleOpenChange = (next: boolean) => {
    if (!pending) onOpenChange(next)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        data-testid="event-archive-confirm"
        onCloseAutoFocus={onCloseAutoFocus}
        className={cn(
          // Mobile : bottom sheet. Desktop (sm+) : modal centré. Mêmes classes que
          // `DeleteConfirmDialog` — un seul vocabulaire de dialog dans l'app.
          'top-auto right-0 bottom-0 left-0 max-w-full translate-x-0 translate-y-0 rounded-t-2xl rounded-b-none',
          'sm:top-[50%] sm:right-auto sm:bottom-auto sm:left-[50%] sm:max-w-lg sm:translate-x-[-50%] sm:translate-y-[-50%] sm:rounded-lg',
        )}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Archive className="size-4 shrink-0" aria-hidden="true" />
            {t('title')}
          </DialogTitle>
          {/* Radix câble automatiquement `aria-describedby` sur ce nœud : l'effet
              quota (BR-EVE-011) est donc annoncé à l'ouverture du dialog. */}
          <DialogDescription>{t('quotaEffect')}</DialogDescription>
        </DialogHeader>

        <ul className="text-ink-muted list-disc space-y-1 pl-5 text-sm">
          {/* BR-EVE-013 : l'archivage est réversible (PATCH), et #307 a livré la
              surface qui le rend atteignable — on le DIT, pour que l'archivage ne
              se lise pas comme une suppression déguisée. */}
          <li data-testid="event-archive-confirm-reversible">{t('reversible')}</li>
          {/* Conséquence immédiate et VISIBLE de la confirmation (#230, 3e volet) :
              les autres champs passent en lecture seule. */}
          <li data-testid="event-archive-confirm-readonly">{t('readOnly')}</li>
        </ul>

        {errorMessage && (
          <p role="alert" className="text-destructive text-sm">
            {errorMessage}
          </p>
        )}

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            className={TOUCH_TARGET_BUTTON}
            onClick={() => handleOpenChange(false)}
            aria-disabled={pending || undefined}
            data-testid="event-archive-cancel"
          >
            {unavailable ? tButtons('close') : t('cancel')}
          </Button>
          {/* `aria-disabled` et non `disabled` : un bouton désactivé perdrait le focus. */}
          {!unavailable && (
            <Button
              type="button"
              className={cn(TOUCH_TARGET_BUTTON, pending && 'opacity-50')}
              onClick={pending ? undefined : onConfirm}
              aria-disabled={pending || undefined}
              data-testid="event-archive-confirm-button"
            >
              {pending && <Spinner label={t('confirming')} className="text-current" />}
              {t('confirm')}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default ArchiveConfirmDialog
