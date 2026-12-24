import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useSessionManager } from './useSessionManager'
import { useSettings } from './useSettings'
import type { Session } from '@/types/settings'

/**
 * Après un changement de mot de passe, la liste des sessions affichée suit l'état serveur.
 */
const getActiveSessionsMock = vi.fn()
const changePasswordMock = vi.fn()

vi.mock('@/services/sessionService', () => ({
  getActiveSessions: () => getActiveSessionsMock(),
  revokeSession: vi.fn(),
  revokeOtherSessions: vi.fn(),
}))

vi.mock('@/services/userService', () => ({
  changePassword: (...args: unknown[]) => changePasswordMock(...args),
  deleteAccount: vi.fn(),
  deleteAvatar: vi.fn(),
  updateProfile: vi.fn(),
  uploadAvatar: vi.fn(),
}))

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: null, refreshUser: vi.fn() }),
}))

const CURRENT_SESSION: Session = {
  id: 'sess-1',
  deviceInfo: 'Chrome',
  ipAddress: '1.2.3.0',
  lastActivity: '2026-07-05T10:00:00',
  createdAt: '2026-07-01T09:00:00',
  current: true,
}

const OTHER_SESSION: Session = {
  ...CURRENT_SESSION,
  id: 'sess-2',
  deviceInfo: 'Firefox',
  current: false,
}

function makeWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } },
  })
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>
  }
}

describe('useSettings changePassword', () => {
  beforeEach(() => {
    getActiveSessionsMock.mockReset()
    changePasswordMock.mockReset()
  })

  it('reloads the session list after a successful password change', async () => {
    getActiveSessionsMock
      .mockResolvedValueOnce([CURRENT_SESSION, OTHER_SESSION])
      .mockResolvedValue([CURRENT_SESSION])
    changePasswordMock.mockResolvedValue(undefined)
    const { result } = renderHook(
      () => ({ settings: useSettings(), manager: useSessionManager() }),
      { wrapper: makeWrapper() },
    )
    await waitFor(() =>
      expect(result.current.manager.sessions).toEqual([CURRENT_SESSION, OTHER_SESSION]),
    )

    await result.current.settings.changePassword.mutateAsync({
      oldPassword: 'Secret12',
      newPassword: 'Secret34',
    })

    await waitFor(() => expect(result.current.manager.sessions).toEqual([CURRENT_SESSION]))
  })
})
