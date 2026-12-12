import { describe, expect, it } from 'vitest'
import type { FullCalendarEvent } from '@/types/event'
import { computeDashboardKpis, currentWeekEvents } from './kpis'

/**
 * #819 — une durée archivée en cours n'est ni listée ni comptée dans « Cette semaine »,
 * comme les ponctuels et les séries archivés.
 */
const now = () => new Date(2026, 6, 15, 9, 0, 0)

const duration = (id: string, archived: boolean): FullCalendarEvent => ({
  id,
  title: `Event ${id}`,
  start: '2026-07-10',
  end: '2026-07-20',
  allDay: true,
  resourceId: 'p1',
  color: '#3E8BD6',
  extendedProps: {
    productId: 'p1',
    productName: 'Produit A',
    category: 'Cat',
    type: 'duration',
    isRecurring: false,
    recurrenceUnit: null,
    recurrenceEndDate: null,
    archived,
  },
})

describe('#819 — durée archivée en cours', () => {
  it('est exclue de la liste de la semaine', () => {
    const rows = currentWeekEvents([duration('arch', true), duration('live', false)], now())
    expect(rows.map((r) => r.id)).toEqual(['live'])
  })

  it("n'est pas comptée dans « cette semaine »", () => {
    expect(computeDashboardKpis([duration('arch', true)], now()).week).toBe(0)
  })
})
