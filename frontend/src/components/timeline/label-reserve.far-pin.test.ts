import { describe, expect, it } from 'vitest'
import type { FullCalendarEvent } from '@/types/event'
import { trailingLabelReservePx } from './label-reserve'
import { FIT_MIN_PX_PER_DAY, indexEventsByResource, type EventGeometry } from './zoom'

// #875 — bornes de la réserve de queue : un pin trop loin ne dépasse plus, un pin après la fin est ignoré.
const LONG_31 = 'renouvellement assurance maison'
const RANGE_START = new Date(2026, 6, 1)
const NOW = new Date(2026, 6, 15)
const END_DAY = 200

const pinAt = (dayOffset: number): FullCalendarEvent => {
  const date = new Date(2026, 6, 1 + dayOffset)
  const iso = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  return {
    id: `p${dayOffset}`,
    title: LONG_31,
    start: iso,
    end: iso,
    allDay: true,
    resourceId: 'r1',
    color: '#3B62D4',
    extendedProps: { productId: 'r1', productName: 'r1', category: 'Cat', type: 'single' },
  }
}

const reserveFor = (dayOffset: number) =>
  trailingLabelReservePx(
    indexEventsByResource([pinAt(dayOffset)], RANGE_START, NOW),
    ['r1'],
    END_DAY,
  )

describe('#875 réserve de queue : pins hors de portée', () => {
  it('pin long à plus de 115 jours de la fin : dépassement négatif, réserve 0', () => {
    const farDays = 116
    // 116 × 2,2 = 255,2 px, au-delà de l’emprise maximale (251 px).
    expect(farDays * FIT_MIN_PX_PER_DAY).toBeGreaterThan(251)
    expect(reserveFor(END_DAY - farDays)).toBe(0)
  })

  it('même pin à moins de 68 jours de la fin : il dépasse et compte', () => {
    expect(reserveFor(END_DAY - 60)).toBeGreaterThan(0)
  })

  it('pin placé après le dernier jour : ignoré', () => {
    const [geometry] = indexEventsByResource([pinAt(END_DAY + 1)], RANGE_START, NOW).get('r1')!
    expect(geometry.dayOffset).toBeGreaterThan(END_DAY)
    const indexed = new Map<string, readonly EventGeometry[]>([['r1', [geometry]]])
    expect(trailingLabelReservePx(indexed, ['r1'], END_DAY)).toBe(0)
  })
})
