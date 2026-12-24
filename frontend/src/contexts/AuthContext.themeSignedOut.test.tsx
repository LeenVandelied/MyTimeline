import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider, useAuth } from './AuthContext'
import { THEME_STORAGE_KEY, useThemeChoice } from '@/hooks/useThemeChoice'
import type { User } from '@/types/auth'

/**
 * Complément de `AuthContext.themeOrigin.test.tsx` : un thème choisi hors
 * connexion, après la session d'un compte, redevient adoptable.
 */

// Comme next-themes, `setTheme` écrit le choix dans `localStorage`.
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

const updatePreferencesMock = vi.fn()
vi.mock('@/services/userService', () => ({
  updatePreferences: (...args: unknown[]) => updatePreferencesMock(...args),
}))

function account(username: string, id: string, themePreference: User['themePreference']): User {
  return {
    id,
    name: `Compte ${username}`,
    username,
    email: `${username}@example.com`,
    role: 'ROLE_USER',
    avatarUrl: null,
    themePreference,
  }
}

// Serveur simulé : les comptes et la session ouverte.
let accounts: Record<string, User> = {}
let session: string | null = null

function seedAccounts(alicePreference: User['themePreference']) {
  accounts = {
    alice: account('alice', '018f3a2b-0000-7000-8000-000000000001', alicePreference),
    bob: account('bob', '018f3a2b-0000-7000-8000-000000000002', null),
  }
}

/** Laisse s'exécuter les tâches en attente avant d'observer l'état. */
async function flush() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}

function Probe() {
  const { user, loading, login, logout } = useAuth()
  const { setThemeChoice } = useThemeChoice()
  return (
    <>
      <span data-testid="who">{user ? user.username : 'anonymous'}</span>
      <span data-testid="pref">{user ? String(user.themePreference) : '-'}</span>
      <span data-testid="loading">{String(loading)}</span>
      <button type="button" onClick={() => login('alice', 'secret123')}>
        login-alice
      </button>
      <button type="button" onClick={() => login('bob', 'secret123')}>
        login-bob
      </button>
      <button type="button" onClick={() => logout()}>
        do-logout
      </button>
      <button type="button" onClick={() => setThemeChoice('light')}>
        choose-light
      </button>
    </>
  )
}

async function mountAnonymous() {
  const user = userEvent.setup()
  render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  )
  await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'))
  return user
}

async function loginAs(user: ReturnType<typeof userEvent.setup>, username: string) {
  await user.click(screen.getByRole('button', { name: `login-${username}` }))
  await waitFor(() => expect(screen.getByTestId('who')).toHaveTextContent(username))
  await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'))
  await flush()
}

async function logout(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'do-logout' }))
  await waitFor(() => expect(screen.getByTestId('who')).toHaveTextContent('anonymous'))
  await flush()
}

let errorSpy: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  localStorage.clear()
  session = null
  setTheme.mockReset()
  setTheme.mockImplementation((theme: string) => localStorage.setItem(THEME_STORAGE_KEY, theme))
  loginMock.mockReset()
  loginMock.mockImplementation(async (username: string) => {
    session = username
    return { message: 'ok' }
  })
  logoutMock.mockReset()
  logoutMock.mockImplementation(async () => {
    session = null
  })
  getUserProfileMock.mockReset()
  getUserProfileMock.mockImplementation(async () => {
    if (session === null) throw new Error('401')
    return accounts[session]
  })
  updatePreferencesMock.mockReset()
  updatePreferencesMock.mockImplementation(
    async (preferences: { themePreference: User['themePreference'] }) => {
      if (session === null) throw new Error('401')
      accounts[session] = { ...accounts[session], ...preferences }
      return accounts[session]
    },
  )
  // Le montage anonyme journalise « User fetch failed » : attendu, pas du bruit.
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  errorSpy.mockRestore()
  localStorage.clear()
})

describe('thème choisi hors connexion', () => {
  it("est adopté par le compte suivant sans préférence, après la session d'un autre compte", async () => {
    seedAccounts('dark')
    const user = await mountAnonymous()

    await loginAs(user, 'alice')
    await logout(user)
    await user.click(screen.getByRole('button', { name: 'choose-light' }))
    await loginAs(user, 'bob')

    expect(updatePreferencesMock).toHaveBeenCalledTimes(1)
    expect(accounts.bob.themePreference).toBe('light')
    expect(screen.getByTestId('pref')).toHaveTextContent('light')
  })

  it("n'est plus proposé au compte suivant une fois adopté", async () => {
    seedAccounts(null)
    const user = await mountAnonymous()

    await user.click(screen.getByRole('button', { name: 'choose-light' }))
    await loginAs(user, 'alice')
    await logout(user)
    await loginAs(user, 'bob')

    expect(accounts.alice.themePreference).toBe('light')
    expect(updatePreferencesMock).toHaveBeenCalledTimes(1)
    expect(accounts.bob.themePreference).toBeNull()
  })

  it("reste adoptable après un échec d'écriture, à la connexion suivante", async () => {
    seedAccounts(null)
    updatePreferencesMock.mockRejectedValueOnce(new Error('500'))
    const user = await mountAnonymous()

    await user.click(screen.getByRole('button', { name: 'choose-light' }))
    await loginAs(user, 'alice')
    await logout(user)
    await loginAs(user, 'alice')

    expect(updatePreferencesMock).toHaveBeenCalledTimes(2)
    expect(accounts.alice.themePreference).toBe('light')
  })
})
