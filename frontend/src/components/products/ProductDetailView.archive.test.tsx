import { useState } from 'react'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AxiosError, type AxiosAdapter } from 'axios'
import { NextIntlClientProvider } from 'next-intl'
import toast from 'react-hot-toast'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  chooseArchive,
  openDetail,
  server,
  startServer,
  stopServer,
} from '@/__tests__/support/timelineArchive'
import { AppToaster } from '@/components/ui/toaster'
import { AuthProvider } from '@/contexts/AuthContext'
import { toLocalIsoDate } from '@/lib/date-iso'
import apiClient from '@/services/apiClient'
import type { Product } from '@/types/product'
import commonMessages from '../../../public/locales/fr/common.json'
import dashboardMessages from '../../../public/locales/fr/dashboard.json'
import productsMessages from '../../../public/locales/fr/products.json'
import validationMessages from '../../../public/locales/fr/validation.json'
import { ProductDetailView } from './ProductDetailView'

/**
 * #600 — Archiver et désarchiver depuis le détail d'un produit, avec les vrais hooks : la frise y
 * disparaît avec son dernier événement, et la page peut se quitter pendant l'écriture.
 */

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }))

const NOT_FOUND = "Cet événement n'existe plus."
const GONE = "Cet événement n'est plus affiché ici : il a été modifié ou supprimé ailleurs."
const GENERIC = "L'archivage a échoué. Réessaie."

beforeEach(() => {
  startServer()
  // La vue lit la date du jour : l'événement doit s'y trouver pour être affiché.
  const today = new Date()
  const end = new Date(today.getFullYear(), today.getMonth() + 3, today.getDate())
  server.stored = {
    ...server.stored,
    startDate: toLocalIsoDate(today)!,
    endDate: toLocalIsoDate(end)!,
  }
})
afterEach(stopServer)

function intercept(replace: (next: AxiosAdapter) => AxiosAdapter) {
  apiClient.defaults.adapter = replace(apiClient.defaults.adapter as AxiosAdapter)
}

/** L'événement est supprimé ailleurs : plus dans les listes, 404 à l'écriture. */
function deleteElsewhere() {
  intercept((next) => async (config) => {
    if (config.method === 'patch') {
      const response = { data: {}, status: 404, statusText: '', headers: {}, config }
      throw new AxiosError('HTTP 404', undefined, config, null, response)
    }
    const response = await next(config)
    if (!config.url?.endsWith('/products')) return response
    const products = (response.data as Product[]).map((product) => ({ ...product, events: [] }))
    return { ...response, data: products }
  })
}

/** Retient les écritures jusqu'à l'appel rendu, qui les fait échouer sans réponse. */
function holdWrites(): () => void {
  let fail = () => {}
  const held = new Promise<void>((resolve) => {
    fail = resolve
  })
  intercept((next) => async (config) => {
    if (config.method !== 'patch') return next(config)
    await held
    throw new AxiosError('Network Error', 'ERR_NETWORK', config)
  })
  return fail
}

function App() {
  const [onPage, setOnPage] = useState(true)
  return (
    <>
      {onPage && <ProductDetailView productId="p1" />}
      {/* Un lien de l'application : la page part, les messages restent. */}
      <button type="button" data-testid="leave" onClick={() => setOnPage(false)} />
      <AppToaster />
    </>
  )
}

async function renderDetail(): Promise<UserEvent> {
  const user = userEvent.setup()
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <NextIntlClientProvider
      locale="fr"
      timeZone="Europe/Paris"
      messages={{
        common: commonMessages,
        dashboard: dashboardMessages,
        products: productsMessages,
        validation: validationMessages,
      }}
    >
      <QueryClientProvider client={client}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </QueryClientProvider>
    </NextIntlClientProvider>,
  )
  await screen.findByTestId('product-detail-timeline')
  return user
}

/** La confirmation est modale : le départ se fait par le code, comme un retour du navigateur. */
const leavePage = () => act(() => screen.getByTestId('leave').click())
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 50)))
const timelineTitle = () => screen.getByRole('heading', { name: 'Frise du produit' })
const confirmButton = () => screen.getByTestId('event-archive-confirm-button')

async function chooseArchiveOnly(user: UserEvent) {
  return chooseArchive(user, await openDetail(user))
}

describe('#600 ProductDetailView — messages', () => {
  it('désarchiver depuis l’historique un événement supprimé ailleurs : un seul message', async () => {
    server.stored = { ...server.stored, archived: true }
    const user = await renderDetail()
    await user.click(screen.getByTestId('product-detail-filter-archived'))
    deleteElsewhere()
    const toastError = vi.spyOn(toast, 'error')

    await user.click(screen.getByTestId('product-detail-unarchive-evt-1'))

    expect(await screen.findByText(NOT_FOUND)).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.queryByTestId('product-detail-history-row-evt-1')).not.toBeInTheDocument(),
    )
    expect(toastError).toHaveBeenCalledTimes(1)
  })

  it('désarchiver depuis l’historique, relecture en échec : le message dit de recharger', async () => {
    server.stored = { ...server.stored, archived: true }
    const user = await renderDetail()
    await user.click(screen.getByTestId('product-detail-filter-archived'))
    server.stored = { ...server.stored, version: 8 }
    intercept((next) => async (config) => {
      if (config.method === 'get') throw new AxiosError('Network Error', 'ERR_NETWORK', config)
      return next(config)
    })

    await user.click(screen.getByTestId('product-detail-unarchive-evt-1'))

    expect(await screen.findByTestId('product-detail-unarchive-error-evt-1')).toHaveTextContent(
      'Cet événement a été modifié ailleurs. Recharge la page, puis réessaie.',
    )
  })

  it('dernier événement supprimé ailleurs : la fenêtre part avec la frise, un message le dit', async () => {
    const user = await renderDetail()
    const dialog = await chooseArchiveOnly(user)
    deleteElsewhere()

    await user.click(confirmButton())

    expect(await screen.findByText(NOT_FOUND)).toBeInTheDocument()
    await waitFor(() => expect(dialog).not.toBeInTheDocument())
    expect(screen.getByTestId('product-detail-timeline-empty')).toBeInTheDocument()
  })

  it('dernier événement archivé ailleurs : la fenêtre part avec la frise, un message le dit', async () => {
    const user = await renderDetail()
    const dialog = await chooseArchiveOnly(user)
    server.stored = { ...server.stored, archived: true, version: 8 }

    await user.click(confirmButton())

    expect(await screen.findByText(GONE)).toBeInTheDocument()
    await waitFor(() => expect(dialog).not.toBeInTheDocument())
  })

  it('page quittée après un conflit affiché : aucun autre message', async () => {
    const user = await renderDetail()
    const dialog = await chooseArchiveOnly(user)
    server.stored = { ...server.stored, version: 8 }
    await user.click(confirmButton())
    await within(dialog).findByRole('alert')
    const toastError = vi.spyOn(toast, 'error')

    leavePage()
    await settle()

    expect(screen.queryByTestId('product-detail-view')).not.toBeInTheDocument()
    expect(toastError).not.toHaveBeenCalled()
  })

  it('page quittée pendant l’envoi, puis échec : un message le dit', async () => {
    const user = await renderDetail()
    await chooseArchiveOnly(user)
    const fail = holdWrites()
    await user.click(confirmButton())
    const toastError = vi.spyOn(toast, 'error')

    leavePage()
    await settle()
    expect(toastError, 'rien avant la réponse').not.toHaveBeenCalled()
    await act(async () => fail())

    expect(await screen.findByText(GENERIC)).toBeInTheDocument()
    expect(toastError).toHaveBeenCalledTimes(1)
  })
})

describe('#600 ProductDetailView — focus quand la frise se vide', () => {
  it('archiver le dernier événement : le focus va au titre de la frise', async () => {
    const user = await renderDetail()
    await chooseArchiveOnly(user)

    await user.click(confirmButton())

    await screen.findByTestId('product-detail-timeline-empty')
    await waitFor(() => expect(timelineTitle()).toHaveFocus())
  })

  it('désarchiver le dernier archivé depuis l’historique : le focus va au titre de la frise', async () => {
    server.stored = { ...server.stored, archived: true }
    const user = await renderDetail()
    await user.click(screen.getByTestId('product-detail-filter-archived'))

    await user.click(screen.getByTestId('product-detail-unarchive-evt-1'))

    await screen.findByTestId('product-detail-timeline-empty')
    await waitFor(() => expect(timelineTitle()).toHaveFocus())
  })

  it('changer de filtre vide la frise sans déplacer le focus', async () => {
    await renderDetail()
    await screen.findByTestId('product-detail-history-row-evt-1')
    expect(document.body).toHaveFocus()

    // Clic sans prise de focus, comme sous Safari.
    act(() => screen.getByTestId('product-detail-filter-archived').click())

    await screen.findByTestId('product-detail-timeline-empty')
    await settle()
    expect(document.body).toHaveFocus()
  })
})
