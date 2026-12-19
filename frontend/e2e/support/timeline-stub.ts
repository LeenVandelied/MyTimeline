import { type Page, type Route } from '@playwright/test'

/**
 * Listing produits STUBBÉ de la frise (motif `sprint-91-event-pin`), aucune écriture sur le
 * compte. Un produit = une lane, ses événements en dates relatives à aujourd'hui.
 */
const PRODUCTS_LIST_RE = /\/api\/users\/[^/]+\/products(\?.*)?$/

export interface StubEvent {
  title: string
  type: 'single' | 'duration'
  /** Début, en jours depuis aujourd'hui. */
  offset: number
  /** Durée en jours (0 pour un ponctuel). */
  days: number
  archived?: boolean
}

export function isoDay(offsetDays: number): string {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mm}-${dd}`
}

export const uuid = (prefix: string, n: number) =>
  `${prefix}-0000-4000-8000-${String(n).padStart(12, '0')}`

const CAT = { id: uuid('10700000', 1), name: 'S1070 Cibles', color: '#1D4ED8' }

/** Identifiant du produit `n`, pour ouvrir sa fiche. */
export const stubProductId = (n: number) => uuid('10710000', n)

export function stubProduct(n: number, name: string, events: StubEvent[]) {
  const id = stubProductId(n)
  return {
    id,
    name,
    color: null,
    category: CAT,
    events: events.map((event, i) => ({
      id: uuid('10720000', n * 10 + i),
      title: event.title,
      type: event.type,
      startDate: isoDay(event.offset),
      endDate: isoDay(event.offset + event.days),
      productId: id,
      color: '#1D4ED8',
      archived: event.archived === true,
    })),
  }
}

export async function stubProducts(page: Page, products: unknown[]): Promise<void> {
  await page.route(PRODUCTS_LIST_RE, async (route: Route) => {
    if (route.request().method() !== 'GET') {
      await route.continue()
      return
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(products),
    })
  })
}
