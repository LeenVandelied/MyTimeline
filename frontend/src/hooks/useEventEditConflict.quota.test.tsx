import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useEventEditConflict } from './useEventEditConflict'
import type { EventEditFormValues } from '@/types/event'

/** Refus du quota d'événements de la formule (402) au PATCH → `submitState`. */

const updateEventMock = vi.fn()

vi.mock('@/services/eventService', () => ({
  updateEvent: (...args: unknown[]) => updateEventMock(...args),
}))
vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ user: { id: 'user-1' } }),
}))
vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}))

const localValues = { title: 'Mon titre', archived: false } as unknown as EventEditFormValues

async function submitRefused(data: unknown) {
  updateEventMock.mockImplementation(() => Promise.reject({ response: { status: 402, data } }))
  const onDone = vi.fn()
  const { result } = renderHook(() => useEventEditConflict('evt-1', onDone))
  await act(async () => {
    await result.current.onSubmit(localValues)
  })
  return { result, onDone }
}

describe('useEventEditConflict : quota de la formule', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('402 event_quota_exceeded : submitState quota, sans onDone', async () => {
    const { result, onDone } = await submitRefused({
      status: 402,
      error: 'event_quota_exceeded',
      message: 'event quota reached for your plan',
    })

    expect(result.current.submitState).toBe('quota')
    expect(onDone).not.toHaveBeenCalled()
  })

  it('402 sans ce code : submitState error', async () => {
    const { result, onDone } = await submitRefused({})

    expect(result.current.submitState).toBe('error')
    expect(onDone).not.toHaveBeenCalled()
  })
})
