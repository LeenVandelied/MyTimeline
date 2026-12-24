'use client'

import * as React from 'react'
import Link from 'next/link'
import { useTranslations, useLocale } from 'next-intl'
import toast from 'react-hot-toast'
import { ArchiveRestore, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { TOUCH_TARGET_HITBOX } from '@/lib/touchTarget'
import { EmptyState } from '@/components/shared/EmptyState'
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton'
import { useAuth } from '@/hooks/useAuth'
import { useArchivedProducts } from '@/hooks/useArchivedProducts'
import { useFocusAfterRemoval } from '@/hooks/useFocusAfterRemoval'
import { useRestoreProduct } from '@/hooks/useRestoreProduct'
import type { ArchivedProduct } from '@/types/product'
import { RestoreProductDialog } from './RestoreProductDialog'

/**
 * #711 — Onglet « Archivés » de `/products` : produits archivés + « Désarchiver ».
 *
 * BR : BR-PRO-007 (l'archivage n'est plus définitif), BR-PRO-011 (lecture native scopée au
 * user, restauration anti-IDOR, 404 uniforme). Pas de filtre « a des événements » : un
 * archivé sans événement reste restaurable.
 *
 * Revue Designer S93 : structure du tableau de `ProductsListView`, colonnes réduites à
 * Produit (pastille + nom + catégorie en mention) et Actions ; bouton `outline` `sm` +
 * `ArchiveRestore` (calque du désarchivage d'événement de `ProductDetailView`) ; état vide
 * `EmptyState` sans CTA ni frise. #718 : le nom de chaque ligne est un lien vers la fiche en
 * lecture seule `/<locale>/products/{id}` ; Désarchiver reste en place.
 *
 * Désarchiver → `RestoreProductDialog` (confirmation non destructive) → `useRestoreProduct`
 * (ligne retirée EN PLACE, listes produits/catégories invalidées) → toast au succès seulement ;
 * un rejet reste inline dans le dialog.
 */
export interface ArchivedProductsViewProps {
  /** #719 — filtre par catégorie, tenu par la page (les vues sont remontées à chaque onglet). */
  categoryId?: string
  /** Nom réel de la catégorie filtrée, lu par la page : survit à la restauration du dernier archivé. */
  categoryName?: string
  onClearCategoryFilter?: () => void
}

const nameDomId = (productId: string) => `products-archived-name-${productId}`

export function ArchivedProductsView({
  categoryId,
  categoryName,
  onClearCategoryFilter,
}: ArchivedProductsViewProps = {}) {
  const t = useTranslations('products.archived')
  const tToast = useTranslations('common.toast')
  const locale = useLocale()
  const { user } = useAuth()
  const userId = user?.id

  const query = useArchivedProducts(userId)
  const restoreMutation = useRestoreProduct(userId)

  // Cible conservée après fermeture : le nom reste affiché pendant l'animation de sortie.
  const [target, setTarget] = React.useState<ArchivedProduct | null>(null)
  const [dialogOpen, setDialogOpen] = React.useState(false)

  const headingRef = React.useRef<HTMLHeadingElement>(null)
  const { armFocus, onCloseAutoFocus } = useFocusAfterRemoval(nameDomId, headingRef)

  const openRestore = (product: ArchivedProduct) => {
    setTarget(product)
    setDialogOpen(true)
  }

  const handleRestoreConfirm = async () => {
    if (!target) throw new Error('produit à désarchiver manquant')
    await restoreMutation.mutateAsync({ productId: target.id })
    toast.success(tToast('productRestored'))
    // #857 : `products` est celui du rendu où l'on a confirmé, produit restauré compris.
    armFocus(products, target.id)
  }

  const clearFilter = () => {
    onClearCategoryFilter?.()
    headingRef.current?.focus()
  }

  const allProducts = query.data ?? []
  // #719 — filtre à l'écran : la liste complète arrive déjà avec la catégorie de chaque produit.
  const products = categoryId
    ? allProducts.filter((product) => product.category.id === categoryId)
    : allProducts
  const filterName =
    categoryName ?? allProducts.find((product) => product.category.id === categoryId)?.category.name

  return (
    <div className="flex flex-col gap-6" data-testid="products-archived-view">
      <div>
        {/* tabIndex -1 : point de chute stable du focus quand le filtre est retiré (la
            pastille et sa croix se démontent) ou que la liste se vide (#857). */}
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-ink text-xl font-semibold tracking-tight"
        >
          {t('tableLabel')}
        </h1>
        <p className="text-ink-muted text-sm">{t('emptyDescription')}</p>
      </div>

      {categoryId && (
        <div
          className="border-rule bg-surface text-ink inline-flex w-fit items-center gap-1 rounded-full border py-1 pr-1 pl-3 text-sm"
          data-testid="products-archived-filter"
        >
          <span>{t('filter.label')}</span>
          <span className="font-medium">{filterName ?? t('filter.unknown')}</span>
          <button
            type="button"
            className={cn(
              'text-ink-muted hover:text-ink inline-flex size-6 items-center justify-center rounded-full',
              TOUCH_TARGET_HITBOX,
            )}
            aria-label={t('filter.clear')}
            onClick={clearFilter}
            data-testid="products-archived-filter-clear"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {query.isLoading ? (
        <LoadingSkeleton
          variant="list"
          rows={3}
          label={t('loading')}
          className="border-rule rounded-lg border px-4"
          testId="products-archived-loading"
        />
      ) : query.isError ? (
        <p className="text-destructive text-sm" role="alert" data-testid="products-archived-error">
          {t('error')}
        </p>
      ) : products.length === 0 ? (
        <EmptyState
          title={categoryId ? t('filter.empty') : t('empty')}
          className="border-rule rounded-lg border px-4"
          testId="products-archived-empty"
        />
      ) : (
        <div className="border-rule overflow-x-auto rounded-lg border">
          <table
            className="w-full border-collapse text-left text-sm"
            aria-label={t('tableLabel')}
            data-testid="products-archived-table"
          >
            <thead>
              <tr className="border-rule text-ink-muted border-b text-xs">
                <th scope="col" className="px-4 py-2 font-medium">
                  {t('columns.product')}
                </th>
                <th scope="col" className="px-4 py-2 text-right font-medium">
                  {t('columns.actions')}
                </th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => {
                const effectiveColor = product.color ?? product.category.color ?? null
                return (
                  <tr
                    key={product.id}
                    className="border-rule border-b last:border-b-0"
                    data-testid={`products-archived-row-${product.id}`}
                  >
                    <td className="px-4 py-3">
                      <div className="flex min-w-0 items-start gap-2">
                        <span
                          className="mt-1.5 size-2.5 shrink-0 rounded-full"
                          style={{ background: effectiveColor ?? 'var(--color-rule-strong)' }}
                          aria-hidden="true"
                        />
                        <div className="flex min-w-0 flex-col">
                          <Link
                            id={nameDomId(product.id)}
                            href={`/${locale}/products/${product.id}`}
                            className="text-ink truncate font-medium hover:underline"
                          >
                            {product.name}
                          </Link>
                          <span
                            className="text-ink-muted truncate font-mono text-xs"
                            data-testid={`products-archived-row-category-${product.id}`}
                          >
                            {product.category.name}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className={cn('flex shrink-0 items-center gap-2', TOUCH_TARGET_HITBOX)}
                          aria-label={t('restoreLabel', { name: product.name })}
                          onClick={() => openRestore(product)}
                          data-testid={`products-archived-restore-${product.id}`}
                        >
                          <ArchiveRestore className="size-4" aria-hidden="true" />
                          {t('restore')}
                        </Button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <RestoreProductDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        productName={target?.name ?? ''}
        onConfirm={handleRestoreConfirm}
        onCloseAutoFocus={onCloseAutoFocus}
      />
    </div>
  )
}

export default ArchivedProductsView
