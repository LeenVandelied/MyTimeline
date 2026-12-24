import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AuthProvider, useAuth } from '@/contexts/AuthContext'
import type { User } from '@/types/auth'
import LoginPage from '../login/page'
import ResetPasswordPage from './page'

/**
 * Réinitialisation faite en étant connecté : la page de connexion affichée ensuite, sous le
 * même `AuthProvider`, doit proposer son formulaire sans renvoyer vers le tableau de bord.
 */

const getUserProfileMock = vi.fn()
const resetPasswordMock = vi.fn()

vi.mock('@/services/authService', () => ({
  getUserProfile: () => getUserProfileMock(),
  resetPassword: (...args: unknown[]) => resetPasswordMock(...args),
  login: vi.fn(),
  logout: vi.fn(),
  registerUser: vi.fn(),
}))

// Routeur stable d'un rendu à l'autre, pour lire les redirections.
const routerMock = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }))

vi.mock('next/navigation', async () => {
  const actual = await vi.importActual<typeof import('next/navigation')>('next/navigation')
  return {
    ...actual,
    useRouter: () => routerMock,
    useSearchParams: () => new URLSearchParams('token=valid-token'),
  }
})

const toastErrorMock = vi.hoisted(() => vi.fn())
vi.mock('react-hot-toast', () => ({
  toast: { error: toastErrorMock },
}))

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => 'fr',
}))

vi.mock('react', async () => {
  const actual = await vi.importActual<typeof import('react')>('react')
  return { ...actual, use: () => ({ locale: 'fr' }) }
})

const params = Promise.resolve({ locale: 'fr' })

const SIGNED_IN_USER: User = {
  id: '018f3a2b-0000-7000-8000-000000000001',
  name: 'Alice Liddell',
  username: 'alice',
  email: 'alice@example.com',
  role: 'ROLE_USER',
  avatarUrl: null,
  themePreference: null,
}

/** Témoin de la session restaurée. */
function SessionProbe() {
  const { user } = useAuth()
  return <span data-testid="session-probe">{user ? user.username : 'anonymous'}</span>
}

describe('ResetPasswordPage while signed in', () => {
  beforeEach(() => {
    getUserProfileMock.mockReset()
    resetPasswordMock.mockReset()
    routerMock.replace.mockReset()
    toastErrorMock.mockReset()
  })

  it('clears the local user after a successful reset so the login page shows its form', async () => {
    getUserProfileMock.mockResolvedValue(SIGNED_IN_USER)
    resetPasswordMock.mockResolvedValue({})
    const user = userEvent.setup()
    const { rerender } = render(
      <AuthProvider>
        <SessionProbe />
        <ResetPasswordPage params={params} />
      </AuthProvider>,
    )
    await waitFor(() => expect(screen.getByTestId('session-probe')).toHaveTextContent('alice'))

    await user.type(screen.getByTestId('reset-password'), 'Secret12')
    await user.type(screen.getByTestId('reset-confirm-password'), 'Secret12')
    await user.click(screen.getByTestId('reset-submit'))
    await waitFor(() => expect(screen.getByTestId('reset-success')).toBeInTheDocument())

    rerender(
      <AuthProvider>
        <SessionProbe />
        <LoginPage params={params} />
      </AuthProvider>,
    )
    // Laisse tourner les effets avant les assertions négatives.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50))
    })

    expect(screen.getByTestId('login-form')).toBeInTheDocument()
    expect(routerMock.replace).not.toHaveBeenCalled()
    expect(toastErrorMock).not.toHaveBeenCalled()
  })
})
