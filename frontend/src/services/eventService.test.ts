import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getEventsByProductId } from './eventService'

/** BR-PRO-008 : un produit sans événement rend 200 et une liste vide, lue comme un cas normal. */
const apiGet = vi.hoisted(() => vi.fn())
vi.mock('./apiClient', () => ({ default: { get: apiGet } }))

describe('getEventsByProductId', () => {
  beforeEach(() => {
    apiGet.mockReset()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('getEventsByProductId returns an empty array on a 200 with no events', async () => {
    apiGet.mockResolvedValue({ status: 200, data: [] })

    const events = await getEventsByProductId('user-1', 'p-1')

    expect(apiGet).toHaveBeenCalledWith('/users/user-1/products/p-1/events')
    expect(events).toEqual([])
    expect(console.error).not.toHaveBeenCalled()
  })
})
