'use client'

import * as React from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import toast from 'react-hot-toast'
import { Archive, Package, Tag, Calendar } from 'lucide-react'

import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { TOUCH_TARGET_BUTTON } from '@/lib/touchTarget'
import { Spinner } from '@/components/ui/spinner'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { PaletteColorPicker } from '@/components/ui/palette-color-picker'
import { DeleteConfirmDialog } from '@/components/shared/DeleteConfirmDialog'
import { ProductSparkline } from './ProductSparkline'
import { useCategories } from '@/hooks/useCategories'
import { useCreateProduct } from '@/hooks/useCreateProduct'
import { useUpdateProduct } from '@/hooks/useUpdateProduct'
import { HANDLES_FORBIDDEN_INLINE } from '@/services/inlineErrorHandling'
import { useArchiveProduct } from '@/hooks/useArchiveProduct'
import { useAuth } from '@/hooks/useAuth'
import type { Product, ProductCreate, ProductUpdate } from '@/types/product'
import { productCreateSchema, productUpdateSchema } from '@/types/product'

/**
 * #61 — Drawer produit unifié : création (simple ou couplée à un premier
 * événement) et édition. Remplace l'ancien `AddProducts.tsx` (monolithe à 4 UUID
 * de catégories hardcodés, sans édition).
 *
 * BR touchées :
 *   - BR-PRO-001 : `name` borné 1..100 (Zod resynchronisé, cf. types/product.ts).
 *   - BR-PRO-002 / BR-CAT-007 : combobox catégorie alimentée par
 *     `GET /api/categories` (fin des UUID en dur) — n'affiche QUE les catégories
 *     scopées owner ∪ système renvoyées par le hook `useCategories` (#65).
 *   - BR-PRO-010 : le backend rejette (404) une catégorie non assignable ; on
 *     surface le conflit inline (409/404).
 *
 * Responsive (charte Graphite, cohérent avec DeleteConfirmDialog #65) :
 *   - Desktop (sm+) : drawer latéral ancré à droite, largeur 452px, pleine hauteur.
 *   - Mobile : bottom sheet plein écran, le glissement vers le bas ne ferme pas
 *     (Échap et toucher sur le fond ferment).
 *
 * Couleur (#158) : héritée de la catégorie sélectionnée (`category.color`),
 * surchargeable au niveau produit et PERSISTÉE côté backend (`ProductCreationRequest`/
 * `ProductUpdateRequest.color` + `ProductResponse.color`, colonne `products.color` V7).
 * `colorOverride` (état local) est initialisé depuis `product.color` en édition ; le
 * submit envoie `color` (surcharge) ou `clearColor` (reset -> ré-héritage catégorie).
 */

export type ProductDrawerMode = 'create' | 'edit'

export interface ProductDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** `edit` requiert `product`. Défaut `create`. */
  mode?: ProductDrawerMode
  /** Produit à éditer (mode `edit`) : pré-remplit les champs. */
  product?: Product
  /** Callback post-succès (création ou édition), ex. refetch parent. */
  onSuccess?: () => void
  /** Callback post-archivage (mode edit) si le produit a été archivé (soft delete #50). */
  onDeleted?: () => void
  /**
   * Relayé tel quel à `DialogContent` (Radix) : appelé quand le drawer rend le focus
   * à sa fermeture. `event.preventDefault()` + focus explicite permet à l'appelant de
   * choisir la cible quand le déclencheur a disparu (CTA d'état vide, sprint 90).
   */
  onCloseAutoFocus?: (event: Event) => void
}

/** Lit `error.response.status` défensivement (axios ou générique, sans `any`). */
function httpStatusOf(error: unknown): number | undefined {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { status?: unknown } }).response
    if (response && typeof response.status === 'number') return response.status
  }
  return undefined
}

interface DrawerFormValues {
  name: string
  category: string
  /** Événement ponctuel optionnel (création couplée). */
  firstEventDate?: string
}

export function ProductDrawer({
  open,
  onOpenChange,
  mode = 'create',
  product,
  onSuccess,
  onDeleted,
  onCloseAutoFocus,
}: ProductDrawerProps) {
  const t = useTranslations('products.drawer')
  const tToast = useTranslations('common.toast')
  const { user } = useAuth()
  const userId = user?.id

  const isEdit = mode === 'edit' && Boolean(product)

  const categoriesQuery = useCategories(open)
  const categories = React.useMemo(() => categoriesQuery.data ?? [], [categoriesQuery.data])
  const noCategory = open && categoriesQuery.isSuccess && categories.length === 0

  // #761 — le `catch` de `onSubmit` affiche `errors.forbidden` sur un 403 : on retire
  // ces deux requêtes du toast global « accès refusé » (sinon double signalement).
  const createMutation = useCreateProduct(userId, HANDLES_FORBIDDEN_INLINE)
  const updateMutation = useUpdateProduct(userId, HANDLES_FORBIDDEN_INLINE)
  // #766 — `handleDeleteConfirm` relance l'erreur, `DeleteConfirmDialog` affiche
  // `errors.forbidden` sur un 403 : même opt-out.
  const archiveMutation = useArchiveProduct(userId, HANDLES_FORBIDDEN_INLINE)

  const [colorOverride, setColorOverride] = React.useState<string | null>(null)
  const [deleteOpen, setDeleteOpen] = React.useState(false)
  const [submitError, setSubmitError] = React.useState<string | null>(null)

  // Validation d'affichage : name (1..100) + category (UUID) obligatoires dans
  // les deux modes. En édition, le PATCH n'envoie ensuite qu'un diff partiel
  // (cf. onSubmit) ; en création couplée, `firstEventDate` est un extra optionnel
  // non validé par ce schéma (date libre).
  const form = useForm<DrawerFormValues>({
    resolver: zodResolver(productCreateSchema.pick({ name: true, category: true })),
    defaultValues: { name: '', category: '', firstEventDate: '' },
  })

  // (Ré)initialisation à l'ouverture : pré-remplissage en édition, reset sinon.
  // #891 — l'état LOCAL est réinitialisé PENDANT le rendu à l'ouverture (patron « valeur
  // précédente » de React) ; l'effet ne garde que `form.reset`, synchronisation du
  // formulaire RHF (système externe à l'état React).
  const [syncedFor, setSyncedFor] = React.useState<{
    open: boolean
    isEdit: boolean
    product: typeof product
  } | null>(null)
  if (
    !syncedFor ||
    syncedFor.open !== open ||
    syncedFor.isEdit !== isEdit ||
    syncedFor.product !== product
  ) {
    setSyncedFor({ open, isEdit, product })
    if (open) {
      setSubmitError(null)
      // #158 : pré-remplir la surcharge couleur persistée (null = héritage catégorie).
      setColorOverride(isEdit && product ? (product.color ?? null) : null)
    }
  }
  React.useEffect(() => {
    if (!open) return
    if (isEdit && product) {
      form.reset({ name: product.name, category: product.category.id, firstEventDate: '' })
    } else {
      form.reset({ name: '', category: '', firstEventDate: '' })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isEdit, product])

  const selectedCategoryId = useWatch({ control: form.control, name: 'category' })
  const watchedName = useWatch({ control: form.control, name: 'name' })
  const watchedEventDate = useWatch({ control: form.control, name: 'firstEventDate' })

  const inheritedColor = categories.find((c) => c.id === selectedCategoryId)?.color ?? null
  const effectiveColor = colorOverride ?? inheritedColor

  const submitting = createMutation.isPending || updateMutation.isPending

  const onSubmit = async (values: DrawerFormValues) => {
    setSubmitError(null)
    if (!userId) {
      setSubmitError(t('errors.noUser'))
      return
    }

    try {
      if (isEdit && product) {
        // Diff partiel : on n'envoie que ce qui a changé (BR-PRO-009).
        const patch: ProductUpdate = {}
        if (values.name !== product.name) patch.name = values.name
        if (values.category !== product.category.id) patch.categoryId = values.category
        // #158 : diff couleur. `colorOverride` = surcharge courante (null = héritage).
        // - override non-null ≠ couleur persistée -> pose la surcharge (patch.color)
        // - override repassé à null alors qu'une surcharge existait -> reset (clearColor)
        const currentColor = product.color ?? null
        if (colorOverride !== currentColor) {
          if (colorOverride !== null) patch.color = colorOverride
          else patch.clearColor = true
        }
        if (
          patch.name === undefined &&
          patch.categoryId === undefined &&
          patch.color === undefined &&
          patch.clearColor === undefined
        ) {
          onOpenChange(false)
          return
        }
        productUpdateSchema.parse(patch)
        await updateMutation.mutateAsync({ productId: product.id, data: patch })
      } else {
        const payload: ProductCreate = {
          name: values.name,
          category: values.category,
        }
        // #158 : surcharge couleur produit optionnelle (omise = héritage catégorie).
        if (colorOverride !== null) payload.color = colorOverride
        // Création couplée : premier événement ponctuel optionnel. Jamais
        // `events: null` (NPE backend, BR-PRO-005) → omis si absent.
        //
        // #163 — `firstEventDate` est ABSENT de `values` : le resolver ne valide que
        // `productCreateSchema.pick({name, category})`, or zodResolver STRIPPE les clés
        // hors schéma des valeurs passées à onSubmit. On lit donc la date via
        // `form.getValues` (état brut du formulaire, non filtré). Sans ce correctif,
        // aucun événement couplé n'était jamais envoyé (parcours création produit+event cassé).
        const firstEventDate = form.getValues('firstEventDate')
        if (firstEventDate) {
          payload.events = [{ name: values.name, type: 'single', date: firstEventDate }]
        }
        productCreateSchema.parse(payload)
        await createMutation.mutateAsync(payload)
        // #621 — confirmation de CRÉATION uniquement (l'édition ne relève pas du périmètre).
        toast.success(tToast('productCreated'))
      }
      onSuccess?.()
      onOpenChange(false)
    } catch (error) {
      const status = httpStatusOf(error)
      if (status === 409) setSubmitError(t('errors.conflict'))
      else if (status === 404) setSubmitError(t('errors.notFound'))
      else if (status === 403) setSubmitError(t('errors.forbidden'))
      else setSubmitError(t('errors.generic'))
    }
  }

  // #605 — ARCHIVAGE (soft delete #50, BR-PRO-007) délégué à DeleteConfirmDialog (#65),
  // variante `product`. L'erreur DOIT rejeter pour que le dialog l'affiche inline
  // (pitfall #65) ; le toast ne part qu'après la réponse serveur. PIT-S92-004 — la mutation
  // retire le produit du cache de la liste et invalide `products.all`.
  const handleDeleteConfirm = async () => {
    if (!userId || !product) throw new Error('userId/produit manquant')
    await archiveMutation.mutateAsync({ productId: product.id })
    toast.success(tToast('productArchived'))
    setDeleteOpen(false)
    onDeleted?.()
    onOpenChange(false)
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          className={cn(
            // Mobile : bottom sheet plein écran. SORTIES RÉELLES = Escape et tap sur la
            // bande d'overlay laissée libre au-dessus de la sheet (#714). PAS de swipe-down :
            // zéro handler tactile ici ou dans `ui/dialog`, `vaul` absent, et Radix Dialog
            // n'implémente pas le swipe-to-dismiss.
            'top-auto right-0 bottom-0 left-0 max-h-[92vh] max-w-full translate-x-0 translate-y-0 overflow-y-auto rounded-t-2xl rounded-b-none',
            // Desktop (sm+) : drawer latéral droit 452px, pleine hauteur.
            'sm:top-0 sm:right-0 sm:bottom-0 sm:left-auto sm:h-full sm:max-h-screen sm:w-[452px] sm:max-w-[452px] sm:translate-x-0 sm:translate-y-0 sm:rounded-none',
          )}
          onCloseAutoFocus={onCloseAutoFocus}
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Package className="size-5" aria-hidden="true" />
              {isEdit ? t('editTitle') : t('createTitle')}
            </DialogTitle>
            <DialogDescription>
              {isEdit ? t('editDescription') : t('createDescription')}
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-5"
              data-testid="product-drawer-form"
            >
              {/* Nom (BR-PRO-001). */}
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2">
                      <Tag className="size-4" aria-hidden="true" />
                      {t('fields.name')}
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder={t('fields.namePlaceholder')}
                        data-testid="product-name-input"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Catégorie (BR-PRO-002 / BR-CAT-007) : combobox dynamique. */}
              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2">
                      <Tag className="size-4" aria-hidden="true" />
                      {t('fields.category')}
                    </FormLabel>
                    {noCategory ? (
                      <p role="note" className="text-muted-foreground text-sm">
                        {t('fields.noCategory')}
                      </p>
                    ) : (
                      <Select
                        value={field.value || undefined}
                        onValueChange={field.onChange}
                        disabled={categoriesQuery.isPending || submitting}
                      >
                        <FormControl>
                          <SelectTrigger data-testid="product-category-trigger">
                            <SelectValue placeholder={t('fields.categoryPlaceholder')} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {categories.map((category) => (
                            <SelectItem
                              key={category.id}
                              value={category.id}
                              data-testid={`product-category-option-${category.id}`}
                            >
                              {category.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Couleur : héritée catégorie, surchargeable. #577 — la surcharge se
                  choisit dans la palette curatée (12 tokens `--evt-*`) ou via le repli
                  « Personnalisé ». `value` = la SURCHARGE seule : tant que le produit
                  hérite, aucune pastille n'est cochée (cocher la couleur héritée
                  confondrait « hérite » et « surcharge avec la même valeur », deux
                  états distincts en base — `clearColor`). Une surcharge stockée hors
                  palette s'ouvre en « Personnalisé », inchangée (DEC-S84-001). */}
              <div className="space-y-2">
                <span className="text-foreground text-sm font-medium">{t('fields.color')}</span>
                <div className="flex flex-wrap items-center gap-2">
                  <PaletteColorPicker
                    value={colorOverride}
                    onChange={setColorOverride}
                    label={t('fields.color')}
                    testIdPrefix="product"
                    customInitialColor={effectiveColor}
                    disabled={submitting}
                  />
                  {colorOverride && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className={TOUCH_TARGET_BUTTON}
                      onClick={() => setColorOverride(null)}
                    >
                      {t('fields.resetColor')}
                    </Button>
                  )}
                </div>
              </div>

              {/* Création couplée : premier événement optionnel. */}
              {!isEdit && (
                <FormField
                  control={form.control}
                  name="firstEventDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2">
                        <Calendar className="size-4" aria-hidden="true" />
                        {t('fields.firstEvent')}
                      </FormLabel>
                      <FormControl>
                        <Input type="date" data-testid="product-first-event-date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {/* Aperçu live : sparkline 90 jours. */}
              <div className="space-y-1">
                <span className="text-muted-foreground text-xs font-medium">
                  {t('preview.label')}
                </span>
                <div className="border-rule flex items-center gap-3 rounded-md border p-3">
                  <span
                    className="size-3 shrink-0 rounded-full"
                    style={{ backgroundColor: effectiveColor ?? 'var(--color-accent)' }}
                    aria-hidden="true"
                  />
                  <span className="text-ink truncate text-sm font-medium">
                    {watchedName || t('preview.placeholderName')}
                  </span>
                  <div className="ml-auto">
                    <ProductSparkline
                      dates={[watchedEventDate, ...(product?.events ?? []).map((e) => e.startDate)]}
                      color={effectiveColor}
                      label={t('preview.sparklineLabel')}
                    />
                  </div>
                </div>
              </div>

              {/* Erreur async inline (409 conflict / 404 / générique). */}
              {submitError && (
                <p role="alert" className="text-destructive text-sm">
                  {submitError}
                </p>
              )}

              <DialogFooter className="gap-2 sm:justify-between">
                {isEdit ? (
                  <Button
                    type="button"
                    variant="ghost"
                    className={cn('text-destructive', TOUCH_TARGET_BUTTON)}
                    onClick={() => setDeleteOpen(true)}
                    disabled={submitting}
                    data-testid="product-drawer-archive"
                  >
                    <Archive className="size-4" aria-hidden="true" />
                    {t('actions.archive')}
                  </Button>
                ) : (
                  <span />
                )}
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className={TOUCH_TARGET_BUTTON}
                    onClick={() => onOpenChange(false)}
                    disabled={submitting}
                  >
                    {t('actions.cancel')}
                  </Button>
                  <Button
                    type="submit"
                    className={TOUCH_TARGET_BUTTON}
                    disabled={submitting || noCategory}
                    data-testid="product-submit"
                  >
                    {submitting && (
                      <Spinner label={t('actions.submitting')} className="text-current" />
                    )}
                    {isEdit ? t('actions.save') : t('actions.create')}
                  </Button>
                </div>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Archivage produit (mode édition, soft delete #50) — DeleteConfirmDialog #65. */}
      {isEdit && product && (
        <DeleteConfirmDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          variant="product"
          onConfirm={handleDeleteConfirm}
        />
      )}
    </>
  )
}

export default ProductDrawer
