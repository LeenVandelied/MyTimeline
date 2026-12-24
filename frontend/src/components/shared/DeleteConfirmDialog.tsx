'use client'

import * as React from 'react'
import { useTranslations } from 'next-intl'
import { AlertTriangle } from 'lucide-react'

import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { TOUCH_TARGET_BUTTON } from '@/lib/touchTarget'
import { Spinner } from '@/components/ui/spinner'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useCategories } from '@/hooks/useCategories'
import { CATEGORY_IN_USE, apiErrorCodeOf } from '@/types/api-error'

/**
 * #65 — Dialog de confirmation de suppression, 3 variantes (event / product /
 * category), responsive desktop (modal centré) / mobile (bottom sheet, boutons
 * stackés, le glissement vers le bas ne ferme pas ; Échap, le fond et le bouton
 * de fermeture ferment).
 *
 * Réutilise les primitives `ui/` (dialog Radix, select, button, spinner) — pas
 * de réinvention. Couleurs danger + états désactivés via tokens Graphite
 * (`bg-destructive`, `disabled:opacity-50`).
 *
 * Contrat backend (br-categories, S10 #52) :
 *   - variante category avec produits liés → `<Select>` de réassignation
 *     OBLIGATOIRE (bouton Supprimer désactivé sans sélection). La cible exclut
 *     la catégorie en cours de suppression (garde self-target côté API aussi).
 *   - `DELETE /api/categories/{id}?reassignToCategoryId=<uuid>` : le uuid choisi
 *     est remonté via `onConfirm(reassignToCategoryId)`.
 *   - #546 : un produit archivé occupe toujours sa catégorie (DEC-S89-001, FK
 *     `category_id` NOT NULL). #695 : `linkedProductsCount` INCLUT désormais les
 *     archivés (`CategoryResponse.productCount + archivedProductCount`, source backend),
 *     le select s'arme donc d'emblée. La bascule sur 409 reste la défense quand ce
 *     compteur est PÉRIMÉ (archivage fait ailleurs, carte non rafraîchie).
 *
 * #605 — ARCHIVER ≠ SUPPRIMER. Le vocabulaire suit le comportement backend :
 *   - « archiver » = soft delete : données CONSERVÉES côté backend (produit : `DELETE` →
 *     `archived = true`, #50 / BR-PRO-007), produit masqué des listes, de la frise et du
 *     tableau de bord (`@SQLRestriction`). #711 : RÉVERSIBLE — onglet « Archivés » de
 *     `/products`, `POST …/restore` (confirmation dédiée `products/RestoreProductDialog`).
 *     Variante `product` : titre, bouton et libellé d'attente disent « archiver »
 *     (`product.confirm`, `product.confirming`) ; la description dit que rien n'est supprimé
 *     et que le produit se désarchive depuis cet onglet. Le bouton reste `destructive` : le
 *     produit quitte toutes les vues actives ;
 *   - « supprimer » = suppression PHYSIQUE : événement (`deleteById`, br-events §1),
 *     catégorie (`CategoryServiceImpl.deleteCategory` → `deleteById`, aucun
 *     `@SQLDelete`/`@SQLRestriction` sur `CategoryEntity`). Variantes `event`/`category` :
 *     clés partagées `confirm` / `deleting`.
 * Si une suppression définitive de produit devait exister un jour, elle serait une
 * VARIANTE DISTINCTE (clés « supprimer ») : ne jamais réemployer `product` pour elle.
 *
 * Le composant ne fait AUCUN appel réseau de suppression : il délègue à
 * `onConfirm` (renvoyé par l'appelant, ex. drawer produit #61). Il gère
 * uniquement l'état local `deleting` et l'affichage inline de l'erreur API.
 */

export type DeleteConfirmVariant = 'event' | 'product' | 'category'

export interface DeleteConfirmDialogProps {
  /** Ouverture contrôlée. */
  open: boolean
  onOpenChange: (open: boolean) => void
  variant: DeleteConfirmVariant
  /**
   * Callback de confirmation. Pour la variante `category` avec réassignation,
   * reçoit le `reassignToCategoryId` sélectionné. Peut être async : tant que la
   * promesse n'est pas résolue, l'état `deleting` reste actif.
   * Rejeter la promesse (ex. axios 403/404/409) affiche l'erreur inline.
   * #766 — un 403 affiche `errors.forbidden` : la requête sous-jacente peut donc
   * passer `HANDLES_FORBIDDEN_INLINE`, À CONDITION que `onConfirm` relance l'erreur.
   */
  onConfirm: (reassignToCategoryId?: string) => void | Promise<void>
  onCancel?: () => void
  /** Variante event : série récurrente → warning « seul cet événement ». */
  isRecurring?: boolean
  /** Variante category : nombre de produits référençant la catégorie. */
  linkedProductsCount?: number
  /** Variante category : détail du total (#723), sert au texte de réassignation. */
  activeProductsCount?: number
  archivedProductsCount?: number
  /** Variante category : id de la catégorie à supprimer (exclue du select). */
  categoryId?: string
  /**
   * Relayé à `DialogContent` : permet à l'appelant de placer le focus (`preventDefault`)
   * quand le déclencheur disparaît avec sa ligne (#857, `useFocusAfterRemoval`).
   */
  onCloseAutoFocus?: (event: Event) => void
}

/**
 * Extrait un code HTTP d'une erreur (axios ou générique) sans dépendre du type
 * axios ici. On lit `error.response.status` de façon défensive (pas de `any`).
 */
function httpStatusOf(error: unknown): number | undefined {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { status?: unknown } }).response
    if (response && typeof response.status === 'number') return response.status
  }
  return undefined
}

export function DeleteConfirmDialog({
  open,
  onOpenChange,
  variant,
  onConfirm,
  onCancel,
  isRecurring = false,
  linkedProductsCount = 0,
  activeProductsCount = 0,
  archivedProductsCount = 0,
  categoryId,
  onCloseAutoFocus,
}: DeleteConfirmDialogProps) {
  const t = useTranslations('common.deleteDialog')

  const [deleting, setDeleting] = React.useState(false)
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null)
  const [reassignTo, setReassignTo] = React.useState<string | undefined>(undefined)
  // #546 — réassignation exigée par le serveur alors que le compteur local était à 0.
  const [reassignRequiredByServer, setReassignRequiredByServer] = React.useState(false)

  const isCategory = variant === 'category'
  // DEC-S89-001 : un produit ARCHIVÉ occupe toujours sa catégorie (`products.category_id`
  // NOT NULL + FK, le comptage backend inclut les archivés). #695 : `linkedProductsCount`
  // vient désormais du backend, archivés compris — il n'est plus structurellement faux.
  // Il peut rester PÉRIMÉ, donc la bascule est CONSERVÉE : un 409 sur un DELETE sans cible
  // ne peut signifier que « catégorie occupée » → réassignation, au lieu d'un message
  // d'erreur sans issue (PAT-S89-001 : le refus serveur fait foi, pas le compteur client).
  const needsReassign = isCategory && (linkedProductsCount > 0 || reassignRequiredByServer)

  // Ne fetch les catégories que pour la variante category avec produits liés et
  // dialog ouvert (évite un GET inutile pour event/product).
  const categoriesQuery = useCategories(open && needsReassign)

  // Cibles de réassignation : on exclut la catégorie en cours de suppression
  // (garde self-target) et les catégories système restent des cibles valides.
  const reassignTargets = React.useMemo(
    () => (categoriesQuery.data ?? []).filter((category) => category.id !== categoryId),
    [categoriesQuery.data, categoryId],
  )

  const noOtherCategory = needsReassign && categoriesQuery.isSuccess && reassignTargets.length === 0

  // Reset de l'état local à chaque (ré)ouverture pour éviter qu'une erreur ou
  // une sélection d'une session précédente persiste.
  // #891 — ajustement d'état PENDANT le rendu au changement de la prop (patron « valeur
  // précédente » de React) plutôt qu'un `setState` dans un effet.
  const [prevOpen, setPrevOpen] = React.useState(open)
  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) {
      setDeleting(false)
      setErrorMessage(null)
      setReassignTo(undefined)
      setReassignRequiredByServer(false)
    }
  }

  // #723 : un texte par situation, jamais « 0 produit ». Props absentes : la note serveur reste seule.
  const active = activeProductsCount
  const archived = archivedProductsCount
  const explanationKey =
    !needsReassign || active + archived === 0
      ? null
      : active === 0
        ? 'category.reassignExplanation.archivedOnly'
        : archived === 0
          ? 'category.reassignExplanation.activeOnly'
          : 'category.reassignExplanation.activeAndArchived'

  // Les notes liées au select, relues par le lecteur d'écran en revenant dessus.
  const reassignDescribedBy =
    [explanationKey && 'reassign-explanation', reassignRequiredByServer && 'reassign-required-note']
      .filter(Boolean)
      .join(' ') || undefined

  const confirmDisabled = deleting || (needsReassign && (noOtherCategory || !reassignTo))

  // #605 — libellés d'action PAR VARIANTE : `product` archive (soft delete), les autres
  // suppriment. Clés LITTÉRALES (extraction i18n statiquement lisible).
  const isProduct = variant === 'product'
  const confirmLabel = isProduct ? t('product.confirm') : t('confirm')
  const pendingLabel = isProduct ? t('product.confirming') : t('deleting')

  const handleConfirm = async () => {
    setErrorMessage(null)
    setDeleting(true)
    try {
      await onConfirm(needsReassign ? reassignTo : undefined)
      onOpenChange(false)
    } catch (error) {
      const status = httpStatusOf(error)
      // BR-CAT-002 : 404 (catégorie inexistante) géré inline. 409 : le code `error` décide
      // (voir #546 / #692 ci-dessous), sans code = message de conflit. Autres → générique.
      // #546 : 409 `category_in_use` sur un DELETE catégorie SANS cible = catégorie encore
      // occupée (produits archivés, ou listing local périmé) → bascule en réassignation.
      // #692 : tout autre 409 (cible invalide, sans code) → message de conflit.
      // #766 : 403 (ownership refusée) → cause explicite inline. C'est ce message qui
      // autorise les appelants à passer `HANDLES_FORBIDDEN_INLINE` (toast global coupé) :
      // le retirer rendrait le dialog muet sur un refus d'accès.
      if (
        status === 409 &&
        isCategory &&
        !needsReassign &&
        apiErrorCodeOf(error) === CATEGORY_IN_USE
      )
        setReassignRequiredByServer(true)
      else if (status === 403) setErrorMessage(t('errors.forbidden'))
      else if (status === 404) setErrorMessage(t(`${variant}.notFound`))
      else if (status === 409) setErrorMessage(t('errors.conflict'))
      else setErrorMessage(t('errors.generic'))
    } finally {
      setDeleting(false)
    }
  }

  const handleCancel = () => {
    if (deleting) return
    onCancel?.()
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : handleCancel())}>
      <DialogContent
        onCloseAutoFocus={onCloseAutoFocus}
        className={cn(
          // Mobile : bottom sheet ancré en bas, pleine largeur, coins arrondis
          // haut. Le glissement vers le bas ne ferme pas : Échap, le fond et le bouton
          // de fermeture ferment.
          'top-auto right-0 bottom-0 left-0 max-w-full translate-x-0 translate-y-0 rounded-t-2xl rounded-b-none',
          // Desktop (sm+) : on rebascule sur le modal centré par défaut.
          'sm:top-[50%] sm:right-auto sm:bottom-auto sm:left-[50%] sm:max-w-lg sm:translate-x-[-50%] sm:translate-y-[-50%] sm:rounded-lg',
        )}
      >
        <DialogHeader>
          <DialogTitle>{t(`${variant}.title`)}</DialogTitle>
          {/* Radix auto-câble aria-describedby sur DialogContent via ce nœud. */}
          <DialogDescription>{t(`${variant}.description`)}</DialogDescription>
        </DialogHeader>

        {/* Variante event : warning série récurrente. */}
        {variant === 'event' && isRecurring && (
          <div
            role="note"
            className="bg-muted text-muted-foreground flex items-start gap-2 rounded-md p-3 text-sm"
          >
            <AlertTriangle className="text-destructive mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{t('event.recurringWarning')}</span>
          </div>
        )}

        {/* Variante category : réassignation obligatoire des produits liés. */}
        {needsReassign && (
          <div className="space-y-2">
            <label
              htmlFor="reassign-select"
              className="text-foreground text-sm font-medium"
              data-testid="delete-reassign-label"
            >
              {t('category.reassignLabel')}
            </label>

            {explanationKey && (
              <p
                id="reassign-explanation"
                className="text-muted-foreground text-sm"
                data-testid="delete-reassign-explanation"
              >
                {t(explanationKey, { active, archived })}
              </p>
            )}
            {/* #546 : explique pourquoi la réassignation apparaît après coup. */}
            {reassignRequiredByServer && (
              <p
                id="reassign-required-note"
                role="alert"
                className="text-muted-foreground text-sm"
                data-testid="delete-reassign-required-note"
              >
                {t('category.reassignRequired')}
              </p>
            )}

            {noOtherCategory ? (
              <p role="note" className="text-muted-foreground text-sm">
                {t('category.noOtherCategory')}
              </p>
            ) : (
              <Select
                value={reassignTo}
                onValueChange={setReassignTo}
                disabled={deleting || categoriesQuery.isPending}
              >
                <SelectTrigger
                  id="reassign-select"
                  aria-label={t('category.reassignLabel')}
                  // #546 (revue S89) : le lecteur d'écran relit la raison en revenant sur le select,
                  // pas seulement à l'apparition de la note (role="alert").
                  aria-describedby={reassignDescribedBy}
                  data-testid="delete-reassign-select"
                >
                  <SelectValue placeholder={t('category.reassignPlaceholder')} />
                </SelectTrigger>
                <SelectContent>
                  {reassignTargets.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        )}

        {/* Erreur API inline (403/404/409/générique). */}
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
            onClick={handleCancel}
            disabled={deleting}
          >
            {t('cancel')}
          </Button>
          <Button
            type="button"
            variant="destructive"
            className={TOUCH_TARGET_BUTTON}
            onClick={handleConfirm}
            disabled={confirmDisabled}
            data-testid="delete-confirm-button"
          >
            {deleting && <Spinner label={pendingLabel} className="text-current" />}
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
