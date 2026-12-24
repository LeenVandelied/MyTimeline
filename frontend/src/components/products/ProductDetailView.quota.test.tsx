import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AxiosError, type AxiosAdapter } from 'axios'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { server, startServer, stopServer } from '@/__tests__/support/timelineArchive'
import { AppToaster } from '@/components/ui/toaster'
import { AuthProvider } from '@/contexts/AuthContext'
import apiClient from '@/services/apiClient'
import commonMessages from '../../../public/locales/fr/common.json'
import dashboardMessages from '../../../public/locales/fr/dashboard.json'
import productsMessages from '../../../public/locales/fr/products.json'
import validationMessages from '../../../public/locales/fr/validation.json'
import { ProductDetailView } from './ProductDetailView'

/** Désarchivage depuis l'historique refusé par le quota d'événements de la formule (402). */

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }))

// Tant que la clé manque, next-intl rend son chemin : c'est lui qui est alors attendu.
const QUOTA_MESSAGE =
  (productsMessages.detail as Record<string, unknown>).unarchiveQuota ??
  'products.detail.unarchiveQuota'
const GENERIC = 'Le désarchivage a échoué. Réessaie.'

beforeEach(() => {
  startServer()
  server.stored = { ...server.stored, archived: true }
})
afterEach(stopServer)

/** Les écritures sont refusées en 402 avec ce corps, les lectures passent. */
function refuseWrites(data: unknown) {
  const reads = apiClient.defaults.adapter as AxiosAdapter
  apiClient.defaults.adapter = async (config) => {
    if (config.method === 'get') return reads(config)
    const response = { data, status: 402, statusText: '', headers: {}, config }
    throw new AxiosError('HTTP 402', undefined, config, null, response)
  }
}

async function unarchiveFromHistory(): Promise<HTMLElement> {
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
          <ProductDetailView productId="p1" />
          <AppToaster />
        </AuthProvider>
      </QueryClientProvider>
    </NextIntlClientProvider>,
  )
  await user.click(await screen.findByTestId('product-detail-filter-archived'))
  await user.click(await screen.findByTestId('product-detail-unarchive-evt-1'))
  return screen.findByTestId('product-detail-unarchive-error-evt-1')
}

describe('ProductDetailView : désarchivage et quota', () => {
  it('402 event_quota_exceeded : la ligne dit que la limite de la formule est atteinte', async () => {
    refuseWrites({
      status: 402,
      error: 'event_quota_exceeded',
      message: 'event quota reached for your plan',
    })

    const alert = await unarchiveFromHistory()

    expect(alert).toHaveAttribute('data-kind', 'quota')
    expect(alert).toHaveTextContent(String(QUOTA_MESSAGE))
  })

  it('402 sans ce code : message générique', async () => {
    refuseWrites({})

    const alert = await unarchiveFromHistory()

    expect(alert).toHaveAttribute('data-kind', 'generic')
    expect(alert).toHaveTextContent(GENERIC)
  })
})
