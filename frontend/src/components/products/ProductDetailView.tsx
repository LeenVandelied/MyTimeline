'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations, useLocale } from 'next-intl'
import toast from 'react-hot-toast'
import { Archive, ArchiveRestore, ArrowLeft, Pencil, Plus } from 'lucide-react'

import { contrastInk } from '@/lib/color'
import { cn } from '@/lib/utils'
import { parseLocalDate, toLocalIsoDate } from '@/lib/date-iso'
import { Button } from '@/components/ui/button'
import { TOUCH_TARGET_HITBOX } from '@/lib/touchTarget'
import { Tabs } from '@/components/ui/tabs'
import { ProductDrawer } from './ProductDrawer'
import { DeleteConfirmDialog } from '@/components/shared/DeleteConfirmDialog'
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton'
import { useOpenCreateEvent } from '@/components/layout/CreateEventContext'
import { TimelineEditHost } from '@/components/timeline'
import type { Resource } from '@/components/timeline'
import { DEFAULT_RANGE_PAD_DAYS, type DateSpan } from '@/components/timeline/zoom'
import { useProductsWithEvents } from '@/hooks/useProductsWithEvents'
import { useSetEventArchived, type SetEventArchivedError } from '@/hooks/useSetEventArchived'
import { useAuth } from '@/hooks/useAuth'
import { useArchiveProduct, useIsProductArchivedHere } from '@/hooks/useArchiveProduct'
import { useArchivedProductDetail } from '@/hooks/useArchivedProductDetail'
import { HANDLES_FORBIDDEN_INLINE } from '@/services/inlineErrorHandling'
import { mapToFullCalendarEvent, type Event, type FullCalendarEvent } from '@/types/event'
import type { Product } from '@/types/product'
import { isEventQuotaExceeded } from '@/types/api-error'
import { isPastEvent } from './isPastEvent'
import { formatEventSpan, formatSpan } from './eventSpan'
import { ArchivedProductDetailView } from './ArchivedProductDetailView'

/**
 * #68 — Vue détail d'un produit.
 *
 * Sous-frise dédiée : on RÉUTILISE `TimelineResponsive`/`TimelineView` sans le
 * modifier (composant central du dashboard, risque de régression). Le filtrage
 * sur CE produit se fait EN AMONT (carte de réutilisation, approche imposée) : on
 * ne construit `events`/`resources` qu'à partir du produit sélectionné, jamais de
 * toute la liste. Aucun refetch dédié : on lit le cache `useProductsWithEvents`.
 *
 * #50 : les produits archivés sont invisibles côté backend → un produit absent de
 * la liste (archivé ou inexistant) affiche l'état « introuvable ».
 * #718 : avant de conclure « introuvable », un produit absent des actifs est cherché parmi les
 * archivés (`ArchivedProductLookup`) : trouvé → fiche en lecture seule, sinon « introuvable ».
 *
 * Actions (#605, handoff §5, dans cet ordre) :
 *   - « Nouvel événement » → LE drawer de création du shell (`useOpenCreateEvent`), produit
 *     prérempli. Hors shell (`null`), aucun bouton plutôt qu'un bouton inerte ;
 *   - « Modifier » → `ProductDrawer` (edit). Le handoff dit « Éditer », mais tout le domaine
 *     produit dit « Modifier » (liste, drawer) : clé existante conservée ;
 *   - « Archiver » → `DeleteConfirmDialog` variant="product" puis retour liste + toast. Le
 *     `DELETE` produit est un soft delete (#50, BR-PRO-007) : le libellé « Supprimer » qu'il
 *     portait jusqu'au #605 contredisait le comportement.
 *
 * #307 (OPTION A) — un événement archivé (BR-EVE-013) restait INTROUVABLE : la vue
 * filtrait `!archived` en dur, donc plus aucune surface ne permettait de le rouvrir
 * ni de le désarchiver. On remplace ce filtre en dur par un ÉTAT DE VUE
 * (`actifs` / `archivés` / `tous`) qui pilote À LA FOIS la sous-frise et l'historique :
 *   - « archivés » / « tous » remontent l'event dans la frise → la surface d'édition
 *     déjà montée (`TimelineEditHost`) le rouvre PRÉ-REMPLI, sans toucher au composant
 *     frise ni au formulaire ;
 *   - l'historique porte l'action « Désarchiver » (PATCH `archived:false`, BR-EVE-013).
 * Le filtre est un état de vue (pas un `!archived` figé) pour que #230 puisse brancher
 * l'affichage grisé dans la frise sans réécrire cette logique.
 *
 * ⚠ BR-EVE-011 — le compteur d'événements ACTIFS reste calculé sur `!archived` QUEL QUE
 * SOIT le filtre : un archivé ne compte jamais comme actif (quota de tier).
 */

export interface ProductDetailViewProps {
  productId: string
}

/** #307 — état de vue des événements (ne modifie AUCUNE donnée serveur). */
export type EventViewFilter = 'active' | 'archived' | 'all'

const EVENT_VIEW_FILTERS: readonly EventViewFilter[] = ['active', 'archived', 'all']

function isEventViewFilter(value: string): value is EventViewFilter {
  return (EVENT_VIEW_FILTERS as readonly string[]).includes(value)
}

function matchesEventFilter(archived: boolean, filter: EventViewFilter): boolean {
  if (filter === 'all') return true
  if (filter === 'archived') return archived
  return !archived
}

/**
 * Lit `error.response.status` (axios ou générique) sans `any`. Copie locale assumée :
 * même helper que `ProductDrawer`/`CategoryDrawer`/`DeleteConfirmDialog` (mutualisation
 * = refactor transverse hors périmètre #307, signalé en follow-up).
 */
function httpStatusOf(error: unknown): number | undefined {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { status?: unknown } }).response
    if (response && typeof response.status === 'number') return response.status
  }
  return undefined
}

/**
 * #718 — Produit absent des actifs : interroge la route des archivés. Monté seulement dans ce
 * cas, donc aucun appel réseau pour un produit actif.
 *   - « introuvable » : un 404 (inconnu, actif ailleurs ou d'autrui, BR-PRO-011), ou un
 *     identifiant qui n'est pas un UUID (requête désactivée, aucun appel) ;
 *   - une autre erreur (5xx, réseau, 403) : état d'erreur, pas « introuvable » ;
 *   - un 404 sur la dernière réponse écarte la fiche gardée en cache (produit restauré ailleurs).
 */
function ArchivedProductLookup({
  userId,
  productId,
  backButton,
}: {
  userId: string | undefined
  productId: string
  backButton: React.ReactNode
}) {
  const t = useTranslations('products.detail')
  const archived = useArchivedProductDetail(userId, productId)
  const failedStatus = archived.isError ? httpStatusOf(archived.error) : undefined

  if (archived.data && failedStatus !== 404) {
    return <ArchivedProductDetailView product={archived.data} />
  }

  return (
    <div className="flex flex-col gap-4" data-testid="product-detail-view">
      {backButton}
      {archived.isLoading ? (
        <LoadingSkeleton
          variant="timeline"
          rows={3}
          label={t('loading')}
          testId="product-detail-loading"
        />
      ) : archived.isError && failedStatus !== 404 ? (
        <p className="text-destructive text-sm" role="alert" data-testid="product-detail-error">
          {t('loadError')}
        </p>
      ) : (
        <p className="text-ink-muted text-sm" role="alert" data-testid="product-detail-not-found">
          {t('notFound')}
        </p>
      )}
    </div>
  )
}

export function ProductDetailView({ productId }: ProductDetailViewProps) {
  const t = useTranslations('products.detail')
  const tArchive = useTranslations('products.archiveDialog')
  const tToast = useTranslations('common.toast')
  const locale = useLocale()
  const openCreateEvent = useOpenCreateEvent()
  const router = useRouter()
  const { user } = useAuth()
  const userId = user?.id

  const query = useProductsWithEvents(userId)
  const liveProduct = React.useMemo(
    () => (query.data ?? []).find((p) => p.id === productId) ?? null,
    [query.data, productId],
  )

  // PIT-S92-004 — l'archivage retire le produit du cache (puis invalide `products.all`) AVANT
  // que `router.push` n'ait démonté la vue : sans garde, la fiche passerait sur « Produit
  // introuvable ou archivé » pendant la navigation. Tant qu'un archivage de CE produit, lancé
  // d'ici (dialog ou drawer), est en cours ou réussi, on garde la dernière fiche vue. Motif
  // « état dérivé pendant le rendu » (pas de ref lue au rendu, pas d'effet). Un nouveau montage
  // part de la valeur live : un produit archivé ailleurs reste « introuvable ».
  const archivedHere = useIsProductArchivedHere(productId)
  const [lastProduct, setLastProduct] = React.useState<Product | null>(liveProduct)
  if (liveProduct && liveProduct !== lastProduct) setLastProduct(liveProduct)
  const product = liveProduct ?? (archivedHere ? lastProduct : null)
  // #766 — `handleArchiveConfirm` relance l'erreur et `DeleteConfirmDialog` affiche `errors.forbidden`
  // sur un 403 : la requête se retire du toast global (sinon double signalement).
  const archiveMutation = useArchiveProduct(userId, HANDLES_FORBIDDEN_INLINE)

  const [editOpen, setEditOpen] = React.useState(false)
  const [archiveOpen, setArchiveOpen] = React.useState(false)
  // #307 — état de vue par défaut « actifs » : le comportement historique (archivés
  // masqués) reste celui de l'arrivée sur la page, la découverte se fait par l'onglet.
  const [filter, setFilter] = React.useState<EventViewFilter>('active')
  // #824 — fenêtre visible annoncée par la frise ; remise à zéro à chaque changement de filtre
  // (l'étendue totale s'affiche jusqu'à la nouvelle annonce, jamais une plage d'un autre filtre).
  const [visibleRange, setVisibleRange] = React.useState<DateSpan | null>(null)
  const [prevFilter, setPrevFilter] = React.useState(filter)
  if (prevFilter !== filter) {
    setPrevFilter(filter)
    setVisibleRange(null)
  }
  // Nouvelle identité à chaque filtre : la frise ré-annonce sa période après la remise à zéro.
  const announceVisibleRange = React.useCallback(
    (span: DateSpan) => setVisibleRange(span),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `filter` est la clé voulue : il renouvelle l'identité du callback
    [filter],
  )
  const [unarchivingId, setUnarchivingId] = React.useState<string | null>(null)
  const [unarchiveError, setUnarchiveError] = React.useState<{
    id: string
    kind: 'conflict' | 'conflictStale' | 'quota' | 'generic'
  } | null>(null)

  const setEventArchived = useSetEventArchived()

  // Filtrage AMONT : events/resources restreints à CE produit uniquement, puis à
  // l'état de vue courant (#307).
  const events = React.useMemo<FullCalendarEvent[]>(() => {
    if (!product) return []
    return (product.events ?? [])
      .filter((event) => matchesEventFilter(event.archived, filter))
      .map((event) =>
        mapToFullCalendarEvent(event, product.name, product.category?.name ?? '', product.id),
      )
  }, [product, filter])

  // #600 — la frise disparaît avec son dernier événement, et le focus avec elle. Un changement de
  // filtre ou de produit la vide aussi, mais le focus y reste où la personne l'a mis.
  const timelineTitleRef = React.useRef<HTMLHeadingElement>(null)
  const timelineView = `${productId}:${filter}`
  const seenRef = React.useRef({ view: timelineView, count: events.length })
  React.useEffect(() => {
    const seen = seenRef.current
    seenRef.current = { view: timelineView, count: events.length }
    if (seen.view !== timelineView || seen.count === 0 || events.length > 0) return
    if (document.activeElement === document.body) timelineTitleRef.current?.focus()
  }, [timelineView, events.length])

  // BR-EVE-011 — `active` est la SEULE source du compteur d'événements actifs :
  // indépendante du filtre de vue, un archivé n'y entre jamais.
  const counts = React.useMemo(() => {
    const list = product?.events ?? []
    const active = list.filter((event) => !event.archived).length
    return { active, archived: list.length - active }
  }, [product])

  // #72 — Compteurs de filtre = quantités → séparateur de milliers localisé.
  // On ne pose PAS `.mt-num` sur ces chiffres : ils sont INLINE dans un libellé
  // d'onglet en police de texte ; `.mt-num` y basculerait le seul nombre en mono,
  // un changement visuel non couvert par le design livré.
  const nf = React.useMemo(() => new Intl.NumberFormat(locale), [locale])

  const filterItems = React.useMemo(
    () => [
      {
        value: 'active',
        label: (
          <span data-testid="product-detail-filter-active">
            {t('filter.active')} · {nf.format(counts.active)}
          </span>
        ),
      },
      {
        value: 'archived',
        label: (
          <span data-testid="product-detail-filter-archived">
            {t('filter.archived')} · {nf.format(counts.archived)}
          </span>
        ),
      },
      {
        value: 'all',
        label: (
          <span data-testid="product-detail-filter-all">
            {t('filter.all')} · {nf.format(counts.active + counts.archived)}
          </span>
        ),
      },
    ],
    [t, counts, nf],
  )

  // Garde de type plutôt qu'un cast : `Tabs.onValueChange` expose un `string` brut.
  const handleFilterChange = React.useCallback((value: string) => {
    if (isEventViewFilter(value)) setFilter(value)
  }, [])

  /**
   * #307 — Désarchivage (BR-EVE-013, PATCH-only). La `version` détenue au chargement est
   * threadée (BR-EVE-015) : un cache périmé produit un 409 DÉTERMINISTE plutôt qu'un
   * écrasement silencieux. Traitement du 409 : message dédié + rafraîchissement des
   * données (fait par le hook) pour que le re-clic reparte d'une version fraîche. La modale
   * comparative d'`EventEditForm` n'est PAS réutilisée ici : elle diffe champ par champ des
   * saisies utilisateur, alors que ce flux n'écrit qu'un booléen (aucun diff à arbitrer).
   * #600 — sur un 404, le rafraîchissement retire la ligne : le message passe par un toast.
   */
  const handleUnarchive = async (event: Event) => {
    setUnarchiveError(null)
    setUnarchivingId(event.id)
    try {
      await setEventArchived.mutateAsync({
        id: event.id,
        archived: false,
        version: event.version ?? null,
      })
    } catch (error) {
      const status = httpStatusOf(error)
      if (status === 404) {
        toast.error(tArchive('errors.notFound'))
        return
      }
      const conflict = (error as SetEventArchivedError).dataStale ? 'conflictStale' : 'conflict'
      const other = isEventQuotaExceeded(error) ? 'quota' : 'generic'
      setUnarchiveError({ id: event.id, kind: status === 409 ? conflict : other })
    } finally {
      setUnarchivingId(null)
    }
  }

  const resources = React.useMemo<Resource[]>(() => {
    if (!product) return []
    return [
      {
        id: product.id,
        title: product.name,
        category: product.category?.name ?? '',
        // #592 (DEC-S85-006) — même dérivation que `useDashboardData`.
        categoryColor: product.category?.color ?? null,
      },
    ]
  }, [product])

  const dateFmt = React.useMemo(
    () => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }),
    [locale],
  )

  const goBack = React.useCallback(() => {
    router.push(`/${locale}/products`)
  }, [router, locale])

  // #605 — archivage (soft delete #50). Toast APRÈS la réponse serveur ; un rejet remonte
  // au dialog (affichage inline, pitfall #65) et n'émet aucun toast.
  const handleArchiveConfirm = async () => {
    if (!userId || !product) throw new Error('userId/produit manquant')
    await archiveMutation.mutateAsync({ productId: product.id })
    toast.success(tToast('productArchived'))
    setArchiveOpen(false)
    goBack()
  }

  const backButton = (
    <Button
      type="button"
      variant="ghost"
      className="flex items-center gap-2"
      onClick={goBack}
      data-testid="product-detail-back"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      {t('back')}
    </Button>
  )

  if (query.isLoading) {
    return (
      <div className="flex flex-col gap-4" data-testid="product-detail-view">
        {backButton}
        {/* #698 — squelette VISUEL au lieu d'un texte brut, MÊME composition que le fallback
            de segment `[productId]/loading.tsx` (bouton retour + 3 lanes) : le passage
            fallback de segment → chargement des données ne fait pas sauter la page.
            Testid, `role="status"` et libellé accessible (`sr-only`) conservés. */}
        <LoadingSkeleton
          variant="timeline"
          rows={3}
          label={t('loading')}
          testId="product-detail-loading"
        />
      </div>
    )
  }

  if (!product) {
    return <ArchivedProductLookup userId={userId} productId={productId} backButton={backButton} />
  }

  const effectiveColor = product.color ?? product.category?.color ?? null
  // BR-EVE-011 : compteur d'events ACTIFS, jamais dérivé du filtre de vue.
  const nonArchivedCount = counts.active

  // #607 — jour de référence du critère « passé », lu une fois par rendu.
  const today = new Date()
  // #664 / #824 — plage de la sous-frise : fenêtre visible annoncée par la frise, étendue totale
  // des événements tracés (mêmes `events` filtrés) tant qu'elle n'a rien annoncé.
  const timelineRange = visibleRange
    ? formatSpan(visibleRange, locale, today)
    : formatEventSpan(events, locale, today)
  const history = (product.events ?? [])
    .filter((e) => matchesEventFilter(e.archived, filter))
    .slice()
    .sort((a, b) => parseLocalDate(b.startDate).getTime() - parseLocalDate(a.startDate).getTime())

  // Vue « archivés » vide : message dédié (« aucun archivé ») plutôt que le message
  // générique « aucun événement », qui laisserait croire que le produit est vide.
  // Clés LITTÉRALES (pas de `t(variable)`) — l'extraction i18n reste statiquement lisible.
  const timelineEmptyMessage = filter === 'archived' ? t('archivedEmpty') : t('timelineEmpty')
  const historyEmptyMessage = filter === 'archived' ? t('archivedEmpty') : t('historyEmpty')

  return (
    <div className="flex flex-col gap-6" data-testid="product-detail-view">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {backButton}
        <div className="flex flex-wrap items-center gap-2">
          {openCreateEvent && (
            <Button
              type="button"
              variant="outline"
              // CTA primaire de l'écran : trio accent des CTA du produit (« Nouveau
              // produit » de la liste, bouton du shell, #578).
              className="bg-accent hover:bg-accent-hover text-accent-ink flex items-center gap-2 border-none"
              onClick={() => openCreateEvent({ productId: product.id })}
              aria-haspopup="dialog"
              data-testid="product-detail-new-event"
            >
              <Plus className="size-4" aria-hidden="true" />
              {t('newEvent')}
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            className="flex items-center gap-2"
            onClick={() => setEditOpen(true)}
            data-testid="product-detail-edit"
          >
            <Pencil className="size-4" aria-hidden="true" />
            {t('edit')}
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="text-destructive flex items-center gap-2"
            onClick={() => setArchiveOpen(true)}
            data-testid="product-detail-archive"
          >
            <Archive className="size-4" aria-hidden="true" />
            {t('archive')}
          </Button>
        </div>
      </div>

      {/* Fiche produit. */}
      <section
        className="bg-surface border-rule flex flex-col gap-4 rounded-lg border p-4"
        aria-label={product.name}
        data-testid="product-detail-card"
      >
        <div className="flex items-center gap-3">
          <span
            className="size-4 shrink-0 rounded-full"
            style={{ background: effectiveColor ?? 'var(--color-rule-strong)' }}
            aria-hidden="true"
          />
          <h1 className="text-ink min-w-0 text-xl font-semibold tracking-tight break-words">
            {product.name}
          </h1>
        </div>

        {/* #606 — fiche d'INVENTAIRE (handoff §5 : libellés mono à gauche, valeurs à droite,
            filets). Alias neutre `.mt-kv__row/__k/__v` (#813, `timeline.css`) du motif
            `.mt-drawer__*` du tiroir d'événement : aucune règle locale concurrente. Valeur longue (catégorie en
            `de`, mot insécable) → retour à la ligne, jamais tronquée : porté par le DS. */}
        <dl className="flex flex-col" data-testid="product-detail-inventory">
          <div className="mt-kv__row" data-testid="product-detail-inventory-row">
            <dt className="mt-kv__k">{t('fields.category')}</dt>
            <dd className="mt-kv__v">
              {product.category ? (
                <span
                  // `inline-block max-w-full` (et non `inline-flex`) : une pastille à
                  // nom long passe à la ligne DANS la valeur au lieu de l'élargir.
                  className="inline-block max-w-full rounded-full px-2 py-0.5 text-xs font-medium"
                  style={{
                    backgroundColor: effectiveColor ?? 'var(--color-rule-strong)',
                    color: contrastInk(effectiveColor),
                  }}
                  data-testid="product-detail-category"
                >
                  {product.category.name}
                </span>
              ) : (
                <span className="text-ink-muted">{t('fields.noCategory')}</span>
              )}
            </dd>
          </div>
          <div className="mt-kv__row" data-testid="product-detail-inventory-row">
            <dt className="mt-kv__k">{t('fields.color')}</dt>
            {/* Valeur hexadécimale : seule valeur en mono (donnée machine). */}
            <dd className="mt-kv__v font-mono">{effectiveColor ?? '—'}</dd>
          </div>
        </dl>
      </section>

      {/* #307 — état de vue partagé par la sous-frise ET l'historique. */}
      <Tabs
        items={filterItems}
        value={filter}
        onValueChange={handleFilterChange}
        aria-label={t('filter.label')}
        data-testid="product-detail-filter"
      />

      {/* Sous-frise dédiée (filtrée en amont). */}
      <section
        className="bg-surface border-rule rounded-lg border p-3"
        aria-label={t('timelineTitle')}
        data-testid="product-detail-timeline"
      >
        {/* #575 — vrai titre de section (display 600, sentence case, `--text-sm`),
            mêmes classes que les titres du dashboard (réf. `WeekAgenda`). Sous le
            `h1` du produit (`text-xl`).
            #664 — Pas d'eyebrow : absence VOULUE, confirmée par la maquette
            `Produits.dc.html` (relevé S109), qui n'a aucun sur-titre sur « Frise du
            produit ». Elle porte à droite du titre une plage de dates, rendue ici :
            l'étendue des événements TRACÉS (premier début → dernière fin, filtre de
            vue compris), PAS la fenêtre visible — zoom et défilement vivent dans la
            frise et ne remontent pas jusqu'ici. Mono, `ink-muted`, `text-2xs`
            (11 px maquette → plus bas palier du DS). `flex-wrap` : en `de` à 375 px,
            titre + plage avec années peuvent dépasser la carte → la plage passe dessous. */}
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2
            ref={timelineTitleRef}
            tabIndex={-1}
            className="text-ink font-display min-w-0 text-sm font-semibold"
          >
            {t('timelineTitle')}
          </h2>
          {events.length > 0 && timelineRange && (
            <p
              className="text-ink-muted text-2xs font-mono whitespace-nowrap"
              data-testid="product-detail-timeline-range"
            >
              {timelineRange}
            </p>
          )}
        </div>
        {events.length === 0 ? (
          <p className="text-ink-muted text-sm" data-testid="product-detail-timeline-empty">
            {timelineEmptyMessage}
          </p>
        ) : (
          <TimelineEditHost
            events={events}
            resources={resources}
            locale={locale}
            onVisibleRangeChange={announceVisibleRange}
            rangePadDays={DEFAULT_RANGE_PAD_DAYS}
          />
        )}
      </section>

      {/* Historique des événements. */}
      <section aria-label={t('historyTitle')} data-testid="product-detail-history">
        {/* #575 — Le titre et le compteur étaient fondus dans un seul eyebrow
            (« HISTORIQUE DES ÉVÉNEMENTS · 3 ÉVÉNEMENTS »). Motif `GreetingHeader` :
            le compteur (information, BR-EVE-011) reste en eyebrow `.mt-eyebrow`
            AU-DESSUS, le `h2` porte le seul titre. */}
        <div className="mb-2 flex flex-col gap-1">
          <p className="mt-eyebrow" data-testid="product-detail-history-count">
            {t('eventsCount', { count: nonArchivedCount })}
          </p>
          <h2 className="text-ink font-display text-sm font-semibold">{t('historyTitle')}</h2>
        </div>
        {history.length === 0 ? (
          <p className="text-ink-muted text-sm" data-testid="product-detail-history-empty">
            {historyEmptyMessage}
          </p>
        ) : (
          <ul className="flex flex-col">
            {history.map((event) => {
              // #607 — « passé » = fin (ou début) antérieure au jour LOCAL (`isPastEvent`).
              const past = isPastEvent(event, today)
              return (
                <li
                  key={event.id}
                  className="border-rule flex flex-col gap-1 border-b py-2 last:border-b-0"
                  data-testid={`product-detail-history-row-${event.id}`}
                  data-past={past ? 'true' : 'false'}
                >
                  <div className="flex items-center gap-3">
                    <span
                      // `.mt-evt--archived` (DS, déjà défini) porte le repli visuel d'un
                      // archivé. Appliqué à la PASTILLE décorative seulement : le poser sur
                      // le titre le rendrait à 45 % d'opacité (contraste sous AA). Le sens
                      // est porté par le badge textuel, à pleine encre.
                      // #607 — `.mt-evt--past` : grisage COMPLET de la pastille, sans opacité.
                      // Passé + archivé = cumul (opacité .45 de l'archivé + grisage complet).
                      className={cn(
                        'size-2 shrink-0 rounded-full',
                        event.archived && 'mt-evt--archived',
                        past && 'mt-evt--past',
                      )}
                      style={{
                        background: event.color ?? effectiveColor ?? 'var(--color-rule-strong)',
                      }}
                      aria-hidden="true"
                    />
                    {/* #607 — ligne PASSÉE désaturée SANS filtre ni opacité sur le texte
                      (PIT-S61-003, PIT-S70-003) : le titre passe à l'encre `ink-muted`,
                      token AA sur `bg` en clair comme en sombre (mesuré par
                      `e2e/sprint-106-product-detail.spec.ts`). Date et badge y sont déjà. */}
                    <span
                      className={cn(
                        'min-w-0 flex-1 truncate text-sm',
                        past ? 'text-ink-muted' : 'text-ink',
                      )}
                    >
                      {event.title}
                    </span>
                    {/* WCAG 1.4.1 — le sens ne repose pas sur la seule teinte : mention
                      textuelle pour les technologies d'assistance ; à l'écran, la date
                      visible et l'écart de luminance ink → ink-muted le portent. */}
                    {past && <span className="sr-only">{t('pastLabel')}</span>}
                    {/* #632 — BADGE, pas un sur-titre : `.mt-eyebrow` (mono 10 px, sans
                      bordure) n'en a ni la forme ni le rôle. Il garde son style mais se
                      détend en `de` comme les eyebrows du DS (.16em → .02em). */}
                    {event.archived && (
                      <span className="text-ink-muted text-2xs border-rule shrink-0 rounded-full border px-2 py-0.5 tracking-widest uppercase [&:lang(de)]:tracking-[.02em]">
                        {t('archivedBadge')}
                      </span>
                    )}
                    {/* #518 — convention DS (`i18n.css` §7) : `<time datetime>` et non
                      `<span>`. `.mt-date--long` REMPLACE `font-mono text-xs tabular-nums`
                      (elle pose les trois, plus `unicode-bidi:isolate` et `nowrap`) :
                      les garder serait un triplon dont `text-xs` (15px) perdrait de
                      toute façon face à la règle HORS layer du DS (13px). Le delta de
                      taille 15→13px est ASSUMÉ — même arbitrage qu'`EventPreviewTimeline`
                      au #72 : la taille d'une date longue appartient au DS. */}
                    <time
                      className="text-ink-muted mt-date--long"
                      dateTime={toLocalIsoDate(parseLocalDate(event.startDate)) ?? undefined}
                    >
                      {dateFmt.format(parseLocalDate(event.startDate))}
                    </time>
                    {event.archived && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className={cn('flex shrink-0 items-center gap-2', TOUCH_TARGET_HITBOX)}
                        onClick={() => void handleUnarchive(event)}
                        disabled={unarchivingId === event.id}
                        data-testid={`product-detail-unarchive-${event.id}`}
                      >
                        <ArchiveRestore className="size-4" aria-hidden="true" />
                        {unarchivingId === event.id ? t('unarchiving') : t('unarchive')}
                      </Button>
                    )}
                  </div>
                  {unarchiveError?.id === event.id && (
                    // #442 — point d'accroche E2E. `role="alert"` reste le contrat a11y
                    // (et celui de `ProductDetailView.test.tsx`) ; le testid s'y ajoute
                    // pour que la spec du conflit 409 ne dépende pas d'un texte traduit
                    // (4 locales). `data-kind` expose la VARIANTE (conflit vs générique),
                    // sans quoi une spec devrait comparer le message rendu.
                    <p
                      className="text-destructive text-xs"
                      role="alert"
                      data-testid={`product-detail-unarchive-error-${event.id}`}
                      data-kind={unarchiveError.kind}
                    >
                      {unarchiveError.kind === 'conflict'
                        ? t('unarchiveConflict')
                        : unarchiveError.kind === 'conflictStale'
                          ? tArchive('errors.conflictStale')
                          : unarchiveError.kind === 'quota'
                            ? t('unarchiveQuota')
                            : t('unarchiveError')}
                    </p>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {/* Édition — ProductDrawer réutilisé (#61). Archivé depuis le drawer : même sortie que
          le dialog (retour liste), sinon la fiche d'un produit archivé resterait affichée. */}
      <ProductDrawer
        open={editOpen}
        onOpenChange={setEditOpen}
        mode="edit"
        product={product}
        onDeleted={goBack}
      />

      {/* Archivage — soft delete backend (#50), retour liste au succès. */}
      <DeleteConfirmDialog
        open={archiveOpen}
        onOpenChange={setArchiveOpen}
        variant="product"
        onConfirm={handleArchiveConfirm}
      />
    </div>
  )
}

export default ProductDetailView
