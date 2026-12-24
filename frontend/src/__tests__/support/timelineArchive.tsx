import { useMemo } from 'react'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { NextIntlClientProvider } from 'next-intl'
import toast from 'react-hot-toast'
import { expect, vi } from 'vitest'
import { AppToaster } from '@/components/ui/toaster'
import { AuthProvider } from '@/contexts/AuthContext'
import { useAuth } from '@/hooks/useAuth'
import { useProductsWithEvents } from '@/hooks/useProductsWithEvents'
import apiClient from '@/services/apiClient'
import { mapToFullCalendarEvent, type Event } from '@/types/event'
import type { Product } from '@/types/product'
import commonMessages from '../../../public/locales/fr/common.json'
import dashboardMessages from '../../../public/locales/fr/dashboard.json'
import productsMessages from '../../../public/locales/fr/products.json'
import validationMessages from '../../../public/locales/fr/validation.json'
import { TimelineEditHost } from '@/components/timeline/TimelineEditHost'

/**
 * #600 — Montage commun des tests d'archivage depuis le panneau de détail.
 *
 * Tout est réel (frise, panneau, confirmation, hooks, services, toasts, messages français),
 * sauf l'adaptateur HTTP, remplacé par un petit serveur en mémoire qui contrôle la version
 * comme le vrai. La frise montre actifs ET archivés, comme le détail produit, filtre « Tous ».
 */

const USER_ID = '11111111-1111-4111-8111-111111111111'
export const TITLE = 'Garantie chaudière'

const ACTIVE_EVENT: Event = {
  id: 'evt-1',
  title: TITLE,
  type: 'duration',
  durationValue: 3,
  durationUnit: 'months',
  startDate: '2026-07-10',
  endDate: '2026-10-10',
  productId: 'p1',
  color: '#3B62D4',
  archived: false,
  version: 3,
}

interface FakeServer {
  /** Événement tel que le serveur le détient. */
  stored: Event
  /** Écritures reçues, dans l'ordre. */
  writes: { method: string; url: string; body: unknown }[]
}

export const server: FakeServer = { stored: ACTIVE_EVENT, writes: [] }

function products(): Product[] {
  return [
    {
      id: 'p1',
      name: 'Chaudière gaz',
      color: null,
      category: { id: 'c1', name: 'Maison', color: '#4FA459' },
      events: [{ ...server.stored }],
    },
  ]
}

function reply(config: InternalAxiosRequestConfig, status: number, data: unknown): AxiosResponse {
  const response: AxiosResponse = { data, status, statusText: '', headers: {}, config }
  if (status < 400) return response
  throw new AxiosError(`HTTP ${status}`, AxiosError.ERR_BAD_REQUEST, config, null, response)
}

async function fakeServer(config: InternalAxiosRequestConfig): Promise<AxiosResponse> {
  const method = config.method ?? 'get'
  const url = config.url ?? ''
  if (method === 'get' && url === '/auth/me') {
    return reply(config, 200, {
      id: USER_ID,
      name: 'Test',
      username: 'test',
      email: 'test@example.com',
      role: 'ROLE_USER',
      avatarUrl: null,
      themePreference: null,
    })
  }
  if (method === 'get' && url === `/users/${USER_ID}/products`) {
    return reply(config, 200, products())
  }
  if (method === 'get') return reply(config, 404, {})

  const body = typeof config.data === 'string' ? JSON.parse(config.data) : undefined
  server.writes.push({ method, url, body })
  if (method !== 'patch' || url !== `/events/${server.stored.id}`) return reply(config, 200, {})
  if (typeof body.version === 'number' && body.version !== server.stored.version) {
    return reply(config, 409, {
      error: 'Conflict',
      serverVersion: server.stored.version,
      serverEvent: server.stored,
    })
  }
  server.stored = {
    ...server.stored,
    archived: body.archived,
    version: (server.stored.version ?? 0) + 1,
  }
  return reply(config, 200, server.stored)
}

function Frieze() {
  const { user } = useAuth()
  const { data } = useProductsWithEvents(user?.id)
  const events = useMemo(
    () =>
      (data ?? []).flatMap((product) =>
        product.events.map((event) =>
          mapToFullCalendarEvent(event, product.name, product.category.name, product.id),
        ),
      ),
    [data],
  )
  const resources = useMemo(
    () => (data ?? []).map((p) => ({ id: p.id, title: p.name, category: p.category.name })),
    [data],
  )
  return (
    <TimelineEditHost
      events={events}
      resources={resources}
      locale="fr-FR"
      today={new Date(2026, 6, 15)}
    />
  )
}

const originalAdapter = apiClient.defaults.adapter

export function startServer() {
  server.stored = { ...ACTIVE_EVENT }
  server.writes = []
  apiClient.defaults.adapter = fakeServer
  // Le service journalise le 409 (message assaini) : attendu ici.
  vi.spyOn(console, 'error').mockImplementation(() => {})
}

export function stopServer() {
  act(() => toast.remove())
  apiClient.defaults.adapter = originalAdapter
  vi.restoreAllMocks()
}

/** Événement affiché sur la frise, `undefined` s'il n'y est pas. */
export function pill(title: string): HTMLElement | undefined {
  return screen
    .queryAllByTestId('timeline-event')
    .find((el) => el.getAttribute('data-event-title') === title)
}

/** Archivé tel que la frise l'annonce : « archivé » dans le nom accessible de l'événement. */
export function expectArchivedOnTimeline(title: string, archived: boolean) {
  expect(pill(title), `« ${title} » sur la frise`).toBeInTheDocument()
  const name = pill(title)!.getAttribute('aria-label')
  if (archived) expect(name).toMatch(/archivé/)
  else expect(name).not.toMatch(/archivé/)
}

export async function openDetail(user: UserEvent, title = TITLE): Promise<HTMLElement> {
  await waitFor(() => expect(pill(title)).toBeInTheDocument())
  await user.click(pill(title)!)
  return screen.findByTestId('timeline-drawer')
}

export function renderHost(): UserEvent {
  const user = userEvent.setup()
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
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
          <Frieze />
          <AppToaster />
        </AuthProvider>
      </QueryClientProvider>
    </NextIntlClientProvider>,
  )
  return user
}

export async function renderAndOpenDetail() {
  const user = renderHost()
  const drawer = await openDetail(user)
  return { user, drawer }
}

/** Choisit Archiver dans le panneau ouvert et rend la fenêtre de confirmation. */
export async function chooseArchive(user: UserEvent, drawer: HTMLElement): Promise<HTMLElement> {
  const archive = within(drawer).queryByTestId('event-drawer-archive')
  expect(archive, 'bouton Archiver du panneau').toBeInTheDocument()
  await user.click(archive!)
  return screen.findByTestId('event-archive-confirm')
}
