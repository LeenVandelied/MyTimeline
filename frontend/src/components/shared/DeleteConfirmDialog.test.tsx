import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Category } from '@/types/category'
import { DeleteConfirmDialog } from './DeleteConfirmDialog'

/**
 * #65 — Tests DeleteConfirmDialog (3 variantes, réassignation obligatoire,
 * état deleting, erreurs inline 404/409).
 *
 * next-intl : mock renvoyant le chemin de clé (`namespace.key`) → on assert sur
 * les clés, pas sur les libellés FR (indépendant de la locale).
 * useCategories : mock contrôlé par test pour piloter les cibles de réassignation.
 */

const useCategoriesMock = vi.fn()

vi.mock('@/hooks/useCategories', () => ({
  useCategories: (...args: unknown[]) => useCategoriesMock(...args),
}))

vi.mock('next-intl', () => ({
  // #723 — les valeurs d'interpolation sont ajoutées (`clé|{json}`) pour vérifier les nombres cités.
  useTranslations: (namespace: string) => (key: string, values?: Record<string, unknown>) =>
    `${namespace}.${key}${values ? `|${JSON.stringify(values)}` : ''}`,
}))

const CATEGORIES: Category[] = [
  { id: 'cat-current', name: 'À supprimer', system: false },
  { id: 'cat-a', name: 'Cible A', system: false },
  { id: 'cat-b', name: 'Cible B', system: true },
]

function mockCategories(overrides: Partial<ReturnType<typeof baseQuery>> = {}) {
  useCategoriesMock.mockReturnValue({ ...baseQuery(), ...overrides })
}

function baseQuery() {
  return {
    data: CATEGORIES,
    isPending: false,
    isSuccess: true,
    isError: false,
  }
}

const noop = () => {}

describe('DeleteConfirmDialog', () => {
  beforeEach(() => {
    mockCategories()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('variante event : affiche le titre event', () => {
    render(<DeleteConfirmDialog open variant="event" onOpenChange={noop} onConfirm={noop} />)
    expect(screen.getByText('common.deleteDialog.event.title')).toBeInTheDocument()
  })

  it('variante event : affiche le warning série si isRecurring', () => {
    render(
      <DeleteConfirmDialog open variant="event" isRecurring onOpenChange={noop} onConfirm={noop} />,
    )
    expect(screen.getByText('common.deleteDialog.event.recurringWarning')).toBeInTheDocument()
  })

  it('variante event : pas de warning série sans isRecurring', () => {
    render(<DeleteConfirmDialog open variant="event" onOpenChange={noop} onConfirm={noop} />)
    expect(screen.queryByText('common.deleteDialog.event.recurringWarning')).not.toBeInTheDocument()
  })

  it('variante product : affiche le titre product', () => {
    render(<DeleteConfirmDialog open variant="product" onOpenChange={noop} onConfirm={noop} />)
    expect(screen.getByText('common.deleteDialog.product.title')).toBeInTheDocument()
  })

  // #605 — le DELETE produit est un soft delete : sa confirmation porte ses PROPRES clés
  // (« Archiver »), les variantes à suppression physique gardent la clé partagée.
  it('variante product : bouton de confirmation et libellé d’attente propres (archiver)', async () => {
    const user = userEvent.setup()
    let resolve: () => void = () => {}
    const onConfirm = vi.fn(() => new Promise<void>((r) => (resolve = r)))
    render(<DeleteConfirmDialog open variant="product" onOpenChange={noop} onConfirm={onConfirm} />)
    const confirmBtn = screen.getByTestId('delete-confirm-button')
    expect(confirmBtn).toHaveTextContent(/^common\.deleteDialog\.product\.confirm$/)
    await user.click(confirmBtn)
    expect(await screen.findByText('common.deleteDialog.product.confirming')).toBeInTheDocument()
    expect(screen.queryByText('common.deleteDialog.deleting')).not.toBeInTheDocument()
    resolve()
  })

  it.each(['event', 'category'] as const)(
    'variante %s : garde la clé partagée « confirm » (suppression physique)',
    (variant) => {
      render(<DeleteConfirmDialog open variant={variant} onOpenChange={noop} onConfirm={noop} />)
      expect(screen.getByTestId('delete-confirm-button')).toHaveTextContent(
        /^common\.deleteDialog\.confirm$/,
      )
    },
  )

  it('variante category sans produits liés : pas de select de réassignation', () => {
    render(
      <DeleteConfirmDialog
        open
        variant="category"
        linkedProductsCount={0}
        categoryId="cat-current"
        onOpenChange={noop}
        onConfirm={noop}
      />,
    )
    expect(screen.queryByText('common.deleteDialog.category.reassignLabel')).not.toBeInTheDocument()
  })

  it('variante category avec produits liés : bouton Supprimer désactivé sans réassignation', () => {
    render(
      <DeleteConfirmDialog
        open
        variant="category"
        linkedProductsCount={2}
        categoryId="cat-current"
        onOpenChange={noop}
        onConfirm={noop}
      />,
    )
    expect(screen.getByText('common.deleteDialog.category.reassignLabel')).toBeInTheDocument()
    // Revue S89 : sans bascule serveur, aucune note → aucun aria-describedby vers un id absent.
    expect(screen.getByRole('combobox')).not.toHaveAttribute('aria-describedby')
    const confirmBtn = screen.getByRole('button', { name: 'common.deleteDialog.confirm' })
    expect(confirmBtn).toBeDisabled()
  })

  it('variante category : après sélection de réassignation, le bouton s’active et onConfirm reçoit l’id', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn().mockResolvedValue(undefined)
    render(
      <DeleteConfirmDialog
        open
        variant="category"
        linkedProductsCount={2}
        categoryId="cat-current"
        onOpenChange={noop}
        onConfirm={onConfirm}
      />,
    )

    await user.click(screen.getByRole('combobox'))
    await user.click(await screen.findByText('Cible A'))

    const confirmBtn = screen.getByRole('button', { name: 'common.deleteDialog.confirm' })
    await waitFor(() => expect(confirmBtn).toBeEnabled())

    await user.click(confirmBtn)
    expect(onConfirm).toHaveBeenCalledWith('cat-a')
  })

  it('variante category : la catégorie en cours de suppression est exclue des cibles', async () => {
    const user = userEvent.setup()
    render(
      <DeleteConfirmDialog
        open
        variant="category"
        linkedProductsCount={2}
        categoryId="cat-current"
        onOpenChange={noop}
        onConfirm={noop}
      />,
    )
    await user.click(screen.getByRole('combobox'))
    expect(screen.queryByText('À supprimer')).not.toBeInTheDocument()
    expect(await screen.findByText('Cible A')).toBeInTheDocument()
  })

  it('variante category : une seule catégorie → message explicatif, pas de select', () => {
    mockCategories({ data: [{ id: 'cat-current', name: 'Seule', system: false }] })
    render(
      <DeleteConfirmDialog
        open
        variant="category"
        linkedProductsCount={2}
        categoryId="cat-current"
        onOpenChange={noop}
        onConfirm={noop}
      />,
    )
    expect(screen.getByText('common.deleteDialog.category.noOtherCategory')).toBeInTheDocument()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'common.deleteDialog.confirm' })).toBeDisabled()
  })

  it('état deleting : bouton désactivé + spinner pendant la confirmation', async () => {
    const user = userEvent.setup()
    let resolveConfirm: () => void = () => {}
    const onConfirm = vi.fn(() => new Promise<void>((resolve) => (resolveConfirm = resolve)))
    const onOpenChange = vi.fn()
    // #605 — variante `event` : elle porte les clés PARTAGÉES `confirm` / `deleting` ;
    // l'attente propre à `product` (archiver) est couverte plus haut.
    render(
      <DeleteConfirmDialog
        open
        variant="event"
        onOpenChange={onOpenChange}
        onConfirm={onConfirm}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'common.deleteDialog.confirm' }))

    await waitFor(() =>
      expect(screen.getByRole('button', { name: /common\.deleteDialog\.confirm/ })).toBeDisabled(),
    )
    expect(screen.getByText('common.deleteDialog.deleting')).toBeInTheDocument()

    // Résout la promesse et laisse React appliquer les mises à jour d'état
    // (deleting→false, onOpenChange) dans un cycle act() implicite via waitFor.
    resolveConfirm()
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
  })

  it('erreur 404 : affiche le message notFound inline', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn().mockRejectedValue({ response: { status: 404 } })
    render(
      <DeleteConfirmDialog
        open
        variant="category"
        linkedProductsCount={0}
        categoryId="cat-current"
        onOpenChange={noop}
        onConfirm={onConfirm}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'common.deleteDialog.confirm' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'common.deleteDialog.category.notFound',
    )
  })

  // #546 : ce cas visait la variante category SANS cible — c'était le défaut (message sans
  // issue). Ce chemin bascule désormais en réassignation (cf. describe #546 ci-dessous) ;
  // le message conflict reste pour les variantes non-category et le 409 AVEC cible.
  it('erreur 409 (variante event) : affiche le message conflict inline', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn().mockRejectedValue({ response: { status: 409 } })
    render(<DeleteConfirmDialog open variant="event" onOpenChange={noop} onConfirm={onConfirm} />)
    await user.click(screen.getByRole('button', { name: 'common.deleteDialog.confirm' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'common.deleteDialog.errors.conflict',
    )
  })

  describe('#546 — catégorie occupée par des produits archivés (compteur local à 0)', () => {
    it('409 with category_in_use code and no target switches to reassignment', async () => {
      const user = userEvent.setup()
      const onConfirm = vi
        .fn()
        .mockRejectedValueOnce({ response: { status: 409, data: { error: 'category_in_use' } } })
      render(
        <DeleteConfirmDialog
          open
          variant="category"
          linkedProductsCount={0}
          categoryId="cat-current"
          onOpenChange={noop}
          onConfirm={onConfirm}
        />,
      )
      expect(screen.queryByTestId('delete-reassign-label')).not.toBeInTheDocument()

      await user.click(screen.getByRole('button', { name: 'common.deleteDialog.confirm' }))

      expect(await screen.findByTestId('delete-reassign-label')).toBeInTheDocument()
      expect(screen.getByTestId('delete-reassign-required-note')).toHaveTextContent(
        'common.deleteDialog.category.reassignRequired',
      )
      expect(screen.getByRole('combobox')).toBeInTheDocument()
      expect(screen.queryByText('common.deleteDialog.errors.conflict')).not.toBeInTheDocument()
    })

    it('409 sans cible : bascule en réassignation (note explicative + select), sans message conflict', async () => {
      const user = userEvent.setup()
      const onConfirm = vi
        .fn()
        .mockRejectedValueOnce({ response: { status: 409, data: { error: 'category_in_use' } } })
      render(
        <DeleteConfirmDialog
          open
          variant="category"
          linkedProductsCount={0}
          categoryId="cat-current"
          onOpenChange={noop}
          onConfirm={onConfirm}
        />,
      )
      expect(screen.queryByTestId('delete-reassign-label')).not.toBeInTheDocument()

      await user.click(screen.getByRole('button', { name: 'common.deleteDialog.confirm' }))

      expect(await screen.findByTestId('delete-reassign-label')).toBeInTheDocument()
      expect(onConfirm).toHaveBeenCalledWith(undefined)
      expect(screen.getByTestId('delete-reassign-required-note')).toHaveTextContent(
        'common.deleteDialog.category.reassignRequired',
      )
      expect(screen.getByRole('combobox')).toBeInTheDocument()
      // Revue S89 : la raison reste liée au select pour un lecteur d'écran, et l'id pointé existe.
      expect(screen.getByRole('combobox')).toHaveAttribute(
        'aria-describedby',
        'reassign-required-note',
      )
      expect(screen.getByTestId('delete-reassign-required-note')).toHaveAttribute(
        'id',
        'reassign-required-note',
      )
      expect(screen.queryByText('common.deleteDialog.errors.conflict')).not.toBeInTheDocument()
      // Le select est désormais OBLIGATOIRE : confirmer reste bloqué sans cible.
      expect(screen.getByRole('button', { name: 'common.deleteDialog.confirm' })).toBeDisabled()
      // Les cibles sont bien chargées après la bascule.
      expect(useCategoriesMock).toHaveBeenLastCalledWith(true)
    })

    it('après bascule : la sélection d’une cible relance onConfirm avec l’id', async () => {
      const user = userEvent.setup()
      const onOpenChange = vi.fn()
      const onConfirm = vi
        .fn()
        .mockRejectedValueOnce({ response: { status: 409, data: { error: 'category_in_use' } } })
        .mockResolvedValueOnce(undefined)
      render(
        <DeleteConfirmDialog
          open
          variant="category"
          linkedProductsCount={0}
          categoryId="cat-current"
          onOpenChange={onOpenChange}
          onConfirm={onConfirm}
        />,
      )

      await user.click(screen.getByRole('button', { name: 'common.deleteDialog.confirm' }))
      await user.click(await screen.findByRole('combobox'))
      await user.click(await screen.findByText('Cible A'))

      const confirmBtn = screen.getByRole('button', { name: 'common.deleteDialog.confirm' })
      await waitFor(() => expect(confirmBtn).toBeEnabled())
      await user.click(confirmBtn)

      expect(onConfirm).toHaveBeenLastCalledWith('cat-a')
      await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
    })

    it('409 sans cible et AUCUNE autre catégorie : message noOtherCategory, confirmer bloqué', async () => {
      const user = userEvent.setup()
      mockCategories({ data: [{ id: 'cat-current', name: 'Seule', system: false }] })
      const onConfirm = vi
        .fn()
        .mockRejectedValueOnce({ response: { status: 409, data: { error: 'category_in_use' } } })
      render(
        <DeleteConfirmDialog
          open
          variant="category"
          linkedProductsCount={0}
          categoryId="cat-current"
          onOpenChange={noop}
          onConfirm={onConfirm}
        />,
      )

      await user.click(screen.getByRole('button', { name: 'common.deleteDialog.confirm' }))

      expect(
        await screen.findByText('common.deleteDialog.category.noOtherCategory'),
      ).toBeInTheDocument()
      expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'common.deleteDialog.confirm' })).toBeDisabled()
    })

    it('409 AVEC cible (réassignation déjà demandée) : reste le message conflict', async () => {
      const user = userEvent.setup()
      const onConfirm = vi.fn().mockRejectedValue({ response: { status: 409 } })
      render(
        <DeleteConfirmDialog
          open
          variant="category"
          linkedProductsCount={2}
          categoryId="cat-current"
          onOpenChange={noop}
          onConfirm={onConfirm}
        />,
      )
      await user.click(screen.getByRole('combobox'))
      await user.click(await screen.findByText('Cible A'))
      const confirmBtn = screen.getByRole('button', { name: 'common.deleteDialog.confirm' })
      await waitFor(() => expect(confirmBtn).toBeEnabled())
      await user.click(confirmBtn)

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'common.deleteDialog.errors.conflict',
      )
      expect(screen.queryByTestId('delete-reassign-required-note')).not.toBeInTheDocument()
    })

    it.each([
      [
        '409 with another category code does not switch to reassignment',
        { error: 'category_reassign_target_invalid' },
      ],
      ['409 without error code does not switch to reassignment', {}],
    ])('%s', async (_name, data) => {
      const user = userEvent.setup()
      const onConfirm = vi.fn().mockRejectedValue({ response: { status: 409, data } })
      render(
        <DeleteConfirmDialog
          open
          variant="category"
          linkedProductsCount={0}
          categoryId="cat-current"
          onOpenChange={noop}
          onConfirm={onConfirm}
        />,
      )

      await user.click(screen.getByRole('button', { name: 'common.deleteDialog.confirm' }))

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'common.deleteDialog.errors.conflict',
      )
      expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
      expect(screen.queryByTestId('delete-reassign-required-note')).not.toBeInTheDocument()
    })

    it('variante product : un 409 ne bascule jamais en réassignation', async () => {
      const user = userEvent.setup()
      const onConfirm = vi.fn().mockRejectedValue({ response: { status: 409 } })
      render(
        <DeleteConfirmDialog open variant="product" onOpenChange={noop} onConfirm={onConfirm} />,
      )
      await user.click(screen.getByRole('button', { name: 'common.deleteDialog.product.confirm' }))
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'common.deleteDialog.errors.conflict',
      )
      expect(screen.queryByTestId('delete-reassign-label')).not.toBeInTheDocument()
    })
  })

  // #723 — explication de la réassignation : produits actifs et archivés distingués.
  describe('#723 — explication de la réassignation (actifs / archivés)', () => {
    const EXPLANATION = 'delete-reassign-explanation'

    function renderCategory(active: number, archived: number) {
      render(
        <DeleteConfirmDialog
          open
          variant="category"
          linkedProductsCount={active + archived}
          activeProductsCount={active}
          archivedProductsCount={archived}
          categoryId="cat-current"
          onOpenChange={noop}
          onConfirm={noop}
        />,
      )
    }

    it('catégorie ne portant que des archivés : le message cite le nombre d’archivés et aucun produit actif', () => {
      renderCategory(0, 2)
      const explanation = screen.queryByTestId(EXPLANATION)
      expect(explanation).toHaveTextContent(/reassignExplanation\.archivedOnly\|.*"archived":2/)
      expect(explanation).not.toHaveTextContent(/activeOnly|activeAndArchived/)
    })

    it('catégorie avec actifs et archivés : les deux nombres sont distincts', () => {
      renderCategory(3, 1)
      expect(screen.queryByTestId(EXPLANATION)).toHaveTextContent(
        /reassignExplanation\.activeAndArchived\|.*"active":3.*"archived":1/,
      )
    })

    it('catégorie ne portant que des actifs : aucune mention d’archivés', () => {
      renderCategory(2, 0)
      const explanation = screen.queryByTestId(EXPLANATION)
      expect(explanation).toHaveTextContent(/reassignExplanation\.activeOnly\|.*"active":2/)
      expect(explanation).not.toHaveTextContent(/archivedOnly|activeAndArchived/)
    })
  })

  it('succès : appelle onOpenChange(false) après confirmation', async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    const onConfirm = vi.fn().mockResolvedValue(undefined)
    render(
      <DeleteConfirmDialog
        open
        variant="product"
        onOpenChange={onOpenChange}
        onConfirm={onConfirm}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'common.deleteDialog.product.confirm' }))
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
  })
})
