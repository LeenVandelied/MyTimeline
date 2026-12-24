import { StrictMode } from 'react'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider, useAuth } from './AuthContext'
import type { User } from '@/types/auth'

/**
 * Complément de `AuthContext.staleRead.test.tsx` : une lecture périmée ne
 * termine pas le chargement et n'applique pas le thème de son compte.
 */

const setTheme = vi.fn()
vi.mock('next-themes', () => ({
  useTheme: () => ({ theme: 'light', resolvedTheme: 'light', setTheme }),
}))

const loginMock = vi.fn()
const getUserProfileMock = vi.fn()
const logoutMock = vi.fn()
vi.mock('@/services/authService', () => ({
  login: (...args: unknown[]) => loginMock(...args),
  getUserProfile: (...args: unknown[]) => getUserProfileMock(...args),
  registerUser: vi.fn(),
  logout: (...args: unknown[]) => logoutMock(...args),
}))

const ALICE: User = {
  id: '018f3a2b-0000-7000-8000-000000000001',
  name: 'Compte alice',
  username: 'alice',
  email: 'alice@example.com',
  role: 'ROLE_USER',
  avatarUrl: null,
  themePreference: 'dark',
}

function deferredRead() {
  let resolve: (value: User) => void = () => {}
  const promise = new Promise<User>((res) => {
    resolve = res
  })
  return { promise, resolve }
}

/** Laisse s'exécuter les tâches en attente avant d'observer l'état. */
async function flush() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}

function Probe() {
  const { user, loading, login, logout } = useAuth()
  return (
    <>
      <span data-testid="who">{user ? user.username : 'anonymous'}</span>
      <span data-testid="loading">{String(loading)}</span>
      <button type="button" onClick={() => login('alice', 'secret123')}>
        do-login
      </button>
      <button type="button" onClick={() => logout()}>
        do-logout
      </button>
    </>
  )
}

const tree = (
  <AuthProvider>
    <Probe />
  </AuthProvider>
)

const who = () => screen.getByTestId('who')
const loading = () => screen.getByTestId('loading')

let errorSpy: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  localStorage.clear()
  setTheme.mockReset()
  loginMock.mockReset()
  getUserProfileMock.mockReset()
  logoutMock.mockReset()
  loginMock.mockResolvedValue({ message: 'ok' })
  logoutMock.mockResolvedValue(undefined)
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  errorSpy.mockRestore()
  localStorage.clear()
})

describe('chargement et lectures périmées', () => {
  it('au double montage de StrictMode, le chargement attend la seconde lecture', async () => {
    const first = deferredRead()
    const second = deferredRead()
    getUserProfileMock.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
    render(<StrictMode>{tree}</StrictMode>)
    expect(getUserProfileMock).toHaveBeenCalledTimes(2)

    await act(async () => first.resolve(ALICE))
    await flush()

    expect(loading()).toHaveTextContent('true')
    expect(who()).toHaveTextContent('anonymous')

    await act(async () => second.resolve(ALICE))
    await flush()

    expect(who()).toHaveTextContent('alice')
    expect(loading()).toHaveTextContent('false')
  })

  it('une déconnexion pendant la lecture du montage termine le chargement', async () => {
    const atMount = deferredRead()
    getUserProfileMock.mockReturnValueOnce(atMount.promise)
    const user = userEvent.setup()
    render(tree)
    expect(loading()).toHaveTextContent('true')

    await user.click(screen.getByRole('button', { name: 'do-logout' }))
    await flush()

    expect(loading()).toHaveTextContent('false')
    expect(who()).toHaveTextContent('anonymous')

    await act(async () => atMount.resolve(ALICE))
    await flush()

    expect(loading()).toHaveTextContent('false')
    expect(who()).toHaveTextContent('anonymous')
  })

  it("une déconnexion avant la lecture de la connexion n'applique ni le compte ni son thème", async () => {
    const atLogin = deferredRead()
    getUserProfileMock
      .mockRejectedValueOnce(new Error('401'))
      .mockReturnValueOnce(atLogin.promise)
    const user = userEvent.setup()
    render(tree)
    await waitFor(() => expect(loading()).toHaveTextContent('false'))

    await user.click(screen.getByRole('button', { name: 'do-login' }))
    await waitFor(() => expect(getUserProfileMock).toHaveBeenCalledTimes(2))
    await user.click(screen.getByRole('button', { name: 'do-logout' }))
    await flush()

    await act(async () => atLogin.resolve(ALICE))
    await flush()

    expect(setTheme).not.toHaveBeenCalled()
    expect(who()).toHaveTextContent('anonymous')
    expect(loading()).toHaveTextContent('false')
  })
})
