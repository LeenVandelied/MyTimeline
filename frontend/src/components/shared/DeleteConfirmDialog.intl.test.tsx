import { render, screen, waitFor } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Category } from '@/types/category'
import { DeleteConfirmDialog } from './DeleteConfirmDialog'
import commonMessages from '../../../public/locales/fr/common.json'
import enMessages from '../../../public/locales/en/common.json'
import deMessages from '../../../public/locales/de/common.json'
import esMessages from '../../../public/locales/es/common.json'

/**
 * #441 — Intégration next-intl RÉELLE de `DeleteConfirmDialog`.
 *
 * POURQUOI CE FICHIER EXISTE, alors que `DeleteConfirmDialog.test.tsx` couvre
 * déjà le comportement : ce dernier mocke `next-intl` en `` `${namespace}.${key}` ``.
 * Un namespace FAUX y rend exactement le même texte qu'un namespace juste — le
 * défaut de #441 (`useTranslations('deleteDialog')` au lieu de
 * `'common.deleteDialog'`) y était donc INDÉTECTABLE PAR CONSTRUCTION, et
 * l'utilisateur voyait « deleteDialog.product.title » en toutes lettres.
 *
 * Ici : VRAI `NextIntlClientProvider`, VRAIS messages `fr`, assertions sur le
 * LIBELLÉ TRADUIT — patron déjà en place au dépôt (`DensityRibbon.intl.test.tsx`,
 * `timeline/fixtures.tsx`). Le collecteur `onError` transforme en échec toute
 * `IntlError` (MISSING_MESSAGE, FORMATTING_ERROR), y compris celles que next-intl
 * ne fait que journaliser.
 *
 * COUVERTURE VISÉE EN PRIORITÉ : les clés DYNAMIQUES `t(`${variant}.title`)` et
 * `t(`${variant}.description`)`, qu'aucune analyse statique ne peut vérifier —
 * d'où un cas par variante.
 */

const useCategoriesMock = vi.fn()

vi.mock('@/hooks/useCategories', () => ({
  useCategories: (...args: unknown[]) => useCategoriesMock(...args),
}))

const CATEGORIES: Category[] = [
  { id: 'cat-current', name: 'À supprimer', system: false },
  { id: 'cat-a', name: 'Cible A', system: false },
]

const noop = () => {}

/**
 * Rend le dialog sous les VRAIS messages et renvoie les `IntlError` collectées.
 * `messages` reproduit l'indexation de `i18n.ts` (namespace = nom de fichier) :
 * `common.json` sous la clé `common`, jamais aplati.
 */
function renderWithRealIntl(
  props: Partial<React.ComponentProps<typeof DeleteConfirmDialog>> = {},
  locale = 'fr',
  common: unknown = commonMessages,
): string[] {
  const errors: string[] = []
  render(
    <NextIntlClientProvider
      locale={locale}
      timeZone="Europe/Paris"
      messages={{ common }}
      onError={(error) => errors.push(error.message)}
    >
      <DeleteConfirmDialog open variant="event" onOpenChange={noop} onConfirm={noop} {...props} />
    </NextIntlClientProvider>,
  )
  return errors
}

describe('DeleteConfirmDialog — intégration next-intl réelle (#441)', () => {
  beforeEach(() => {
    useCategoriesMock.mockReturnValue({
      data: CATEGORIES,
      isPending: false,
      isSuccess: true,
      isError: false,
    })
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('variante event : titre et description TRADUITS, aucune IntlError', () => {
    const errors = renderWithRealIntl({ variant: 'event' })
    expect(screen.getByText('Supprimer cet événement ?')).toBeInTheDocument()
    expect(screen.getByText('Cette action est irréversible.')).toBeInTheDocument()
    expect(errors).toEqual([])
  })

  it('variante product : titre et description TRADUITS, aucune IntlError', () => {
    const errors = renderWithRealIntl({ variant: 'product' })
    expect(screen.getByText('Archiver ce produit ?')).toBeInTheDocument()
    // #711 — l'archivage n'est plus définitif : la description dit où le retrouver.
    expect(
      screen.getByText(
        "Le produit n'apparaîtra plus dans vos listes, mais rien n'est perdu : vous pourrez le désarchiver depuis l'onglet « Archivés ».",
      ),
    ).toBeInTheDocument()
    expect(errors).toEqual([])
  })

  // #605 — le DELETE produit est un soft delete : ni le titre ni le bouton ne disent
  // « supprimer ». Les variantes à suppression physique gardent « Supprimer » (cas suivant).
  it('variante product : bouton « Archiver », aucun « Supprimer » dans le dialog', () => {
    const errors = renderWithRealIntl({ variant: 'product' })
    expect(screen.getByTestId('delete-confirm-button')).toHaveTextContent(/^Archiver$/)
    expect(screen.getByRole('dialog').textContent).not.toMatch(/supprim/i)
    expect(errors).toEqual([])
  })

  it('variante category avec réassignation : libellés du select TRADUITS', () => {
    const errors = renderWithRealIntl({
      variant: 'category',
      linkedProductsCount: 2,
      categoryId: 'cat-current',
    })
    expect(screen.getByText('Supprimer cette catégorie ?')).toBeInTheDocument()
    expect(screen.getByTestId('delete-reassign-label')).toHaveTextContent(
      'Déplacer les produits vers…',
    )
    expect(screen.getByText('Choisissez une catégorie de destination')).toBeInTheDocument()
    expect(errors).toEqual([])
  })

  // #723 — l'explication de la réassignation distingue actifs et archivés, dans les 4 langues,
  // avec le bon pluriel (3 actifs + 1 archivé, puis 2 archivés seuls).
  describe.each([
    {
      locale: 'fr',
      messages: commonMessages,
      mixed:
        'Cette catégorie contient 3 produits actifs et 1 produit archivé. Les produits archivés comptent aussi : ils doivent être déplacés vers une autre catégorie avant la suppression.',
      archivedOnly:
        'Cette catégorie ne contient que 2 produits archivés. Ils doivent quand même être déplacés vers une autre catégorie avant la suppression.',
      activeOnly:
        'Cette catégorie contient 2 produits actifs. Ils doivent être déplacés vers une autre catégorie avant la suppression.',
      activeOnlySingular:
        'Cette catégorie contient 1 produit actif. Il doit être déplacé vers une autre catégorie avant la suppression.',
    },
    {
      locale: 'en',
      messages: enMessages,
      mixed:
        'This category contains 3 active products and 1 archived product. Archived products count too: they must be moved to another category before deletion.',
      archivedOnly:
        'This category contains only 2 archived products. They still have to be moved to another category before deletion.',
      activeOnly:
        'This category contains 2 active products. They must be moved to another category before deletion.',
      activeOnlySingular:
        'This category contains 1 active product. It must be moved to another category before deletion.',
    },
    {
      locale: 'de',
      messages: deMessages,
      mixed:
        'Diese Kategorie enthält 3 aktive Produkte und 1 archiviertes Produkt. Archivierte Produkte zählen ebenfalls: Sie müssen vor dem Löschen in eine andere Kategorie verschoben werden.',
      archivedOnly:
        'Diese Kategorie enthält nur 2 archivierte Produkte. Sie müssen trotzdem vor dem Löschen in eine andere Kategorie verschoben werden.',
      activeOnly:
        'Diese Kategorie enthält 2 aktive Produkte. Sie müssen vor dem Löschen in eine andere Kategorie verschoben werden.',
      activeOnlySingular:
        'Diese Kategorie enthält 1 aktives Produkt. Es muss vor dem Löschen in eine andere Kategorie verschoben werden.',
    },
    {
      locale: 'es',
      messages: esMessages,
      mixed:
        'Esta categoría contiene 3 productos activos y 1 producto archivado. Los productos archivados también cuentan: deben moverse a otra categoría antes de eliminarla.',
      archivedOnly:
        'Esta categoría contiene solo 2 productos archivados. Aun así, deben moverse a otra categoría antes de eliminarla.',
      activeOnly:
        'Esta categoría contiene 2 productos activos. Deben moverse a otra categoría antes de eliminarla.',
      activeOnlySingular:
        'Esta categoría contiene 1 producto activo. Debe moverse a otra categoría antes de eliminarla.',
    },
  ])('variante catégorie : explication de la réassignation TRADUITE ($locale)', (lang) => {
    const render4 = (active: number, archived: number) =>
      renderWithRealIntl(
        {
          variant: 'category',
          linkedProductsCount: active + archived,
          activeProductsCount: active,
          archivedProductsCount: archived,
          categoryId: 'cat-current',
        },
        lang.locale,
        lang.messages,
      )

    it('actifs et archivés : texte traduit avec les deux pluriels, aucune erreur de traduction', () => {
      const errors = render4(3, 1)
      expect(screen.queryByTestId('delete-reassign-explanation')?.textContent).toBe(lang.mixed)
      expect(errors).toEqual([])
    })

    it('actifs seuls, pluriel : texte traduit, aucune erreur de traduction', () => {
      const errors = render4(2, 0)
      expect(screen.queryByTestId('delete-reassign-explanation')?.textContent).toBe(
        lang.activeOnly,
      )
      expect(errors).toEqual([])
    })

    it('actifs seuls, singulier : texte traduit, aucune erreur de traduction', () => {
      const errors = render4(1, 0)
      expect(screen.queryByTestId('delete-reassign-explanation')?.textContent).toBe(
        lang.activeOnlySingular,
      )
      expect(errors).toEqual([])
    })

    it('archivés seuls : texte traduit, jamais un nom de clé', () => {
      const errors = render4(0, 2)
      expect(screen.queryByTestId('delete-reassign-explanation')?.textContent).toBe(
        lang.archivedOnly,
      )
      expect(document.body.textContent).not.toMatch(/reassignExplanation/)
      expect(errors).toEqual([])
    })
  })

  it('variante event récurrente : avertissement de série TRADUIT', () => {
    const errors = renderWithRealIntl({ variant: 'event', isRecurring: true })
    expect(
      screen.getByText('Cette action supprime uniquement cet événement, pas la série.'),
    ).toBeInTheDocument()
    expect(errors).toEqual([])
  })

  it('boutons : « Annuler » / « Supprimer » TRADUITS (jamais le chemin de clé)', () => {
    const errors = renderWithRealIntl({ variant: 'event' })
    expect(screen.getByRole('button', { name: 'Annuler' })).toBeInTheDocument()
    expect(screen.getByTestId('delete-confirm-button')).toHaveTextContent('Supprimer')
    // Assertion frontale du symptôme utilisateur : aucun chemin de clé à l'écran.
    expect(document.body.textContent).not.toMatch(/deleteDialog\./)
    expect(errors).toEqual([])
  })

  it('erreur 404 : message inline TRADUIT (branche `errors.*`)', async () => {
    const reject404 = () => Promise.reject({ response: { status: 404 } })
    const errors = renderWithRealIntl({ variant: 'category', onConfirm: reject404 })

    screen.getByTestId('delete-confirm-button').click()

    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent("Cette catégorie n'existe plus."),
    )
    expect(errors).toEqual([])
  })

  // #859 — le message « n'existe plus » nomme l'objet de la variante, pas toujours la catégorie.
  describe('erreur 404 : message propre à chaque objet (#859)', () => {
    async function confirmWith404(variant: 'event' | 'product' | 'category') {
      const reject404 = () => Promise.reject({ response: { status: 404 } })
      const errors = renderWithRealIntl({ variant, onConfirm: reject404 })
      screen.getByTestId('delete-confirm-button').click()
      const alert = await screen.findByRole('alert')
      return { alert, errors }
    }

    it('showsEventWordingOnNotFound', async () => {
      const { alert, errors } = await confirmWith404('event')
      expect(alert).toHaveTextContent("Cet événement n'existe plus.")
      expect(alert).not.toHaveTextContent('catégorie')
      expect(errors).toEqual([])
    })

    it('showsProductWordingOnNotFound', async () => {
      const { alert, errors } = await confirmWith404('product')
      expect(alert).toHaveTextContent("Ce produit n'existe plus.")
      expect(alert).not.toHaveTextContent('catégorie')
      expect(errors).toEqual([])
    })

    it('showsCategoryWordingOnNotFound', async () => {
      const { alert, errors } = await confirmWith404('category')
      expect(alert).toHaveTextContent("Cette catégorie n'existe plus.")
      expect(errors).toEqual([])
    })
  })
})
