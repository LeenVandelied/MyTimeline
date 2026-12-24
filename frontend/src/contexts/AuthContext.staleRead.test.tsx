import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider, useAuth } from './AuthContext'
import type { User } from '@/types/auth'

/**
 * Lectures du compte (`/me`) : seule la dernière lecture encore valable
 * s'applique, en succès comme en échec. Une connexion ou une déconnexion rend
 * les lectures précédentes sans effet. Chaque réponse est libérée à la main
 * pour fixer l'ordre d'arrivée.
 */

const loginMock = vi.fn()
const getUserProfileMock = vi.fn()
const logoutMock = vi.fn()
vi.mock('@/services/authService', () => ({
  login: (...args: unknown[]) => loginMock(...args),
  getUserProfile: (...args: unknown[]) => getUserProfileMock(...args),
  registerUser: vi.fn(),
  logout: (...args: unknown[]) => logoutMock(...args),
}))

function account(username: string, id = '018f3a2b-0000-7000-8000-000000000001'): User {
  return {
    id,
    name: `Compte ${username}`,
    username,
    email: `${username}@example.com`,
    role: 'ROLE_USER',
    avatarUrl: null,
    themePreference: null,
  }
}

const ALICE = account('alice')
const BOB = account('bob', '018f3a2b-0000-7000-8000-000000000002')

function deferredRead() {
  let resolve: (value: User) => void = () => {}
  let reject: (reason: Error) => void = () => {}
  const promise = new Promise<User>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

/** Laisse s'exécuter les tâches en attente avant d'observer l'état. */
async function flush() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}

function Probe() {
  const { user, login, logout, refreshUser } = useAuth()
  return (
    <>
      <span data-testid="who">{user ? user.username : 'anonymous'}</span>
      <button type="button" onClick={() => login('bob', 'secret123')}>
        do-login
      </button>
      <button type="button" onClick={() => logout()}>
        do-logout
      </button>
      <button type="button" onClick={() => refreshUser()}>
        do-refresh
      </button>
    </>
  )
}

function mount() {
  const user = userEvent.setup()
  render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  )
  return user
}

const who = () => screen.getByTestId('who')

let errorSpy: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  localStorage.clear()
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

describe('lectures de compte périmées', () => {
  it("une lecture lancée avant la déconnexion et reçue après laisse l'utilisateur déconnecté", async () => {
    const late = deferredRead()
    getUserProfileMock.mockResolvedValueOnce(ALICE).mockReturnValueOnce(late.promise)
    const user = mount()
    await waitFor(() => expect(who()).toHaveTextContent('alice'))

    await user.click(screen.getByRole('button', { name: 'do-refresh' }))
    expect(getUserProfileMock).toHaveBeenCalledTimes(2)
    await user.click(screen.getByRole('button', { name: 'do-logout' }))
    await waitFor(() => expect(who()).toHaveTextContent('anonymous'))

    await act(async () => late.resolve(ALICE))
    await flush()

    expect(who()).toHaveTextContent('anonymous')
  })

  it("l'échec d'une lecture lancée avant la connexion ne déconnecte pas le compte connecté", async () => {
    const atMount = deferredRead()
    getUserProfileMock.mockReturnValueOnce(atMount.promise).mockResolvedValueOnce(BOB)
    const user = mount()
    await waitFor(() => expect(getUserProfileMock).toHaveBeenCalledTimes(1))

    await user.click(screen.getByRole('button', { name: 'do-login' }))
    await waitFor(() => expect(who()).toHaveTextContent('bob'))
    await flush()

    await act(async () => atMount.reject(new Error('401')))
    await flush()

    expect(who()).toHaveTextContent('bob')
  })

  it('une lecture lancée avant la connexion et reçue après ne remplace pas le compte connecté', async () => {
    const atMount = deferredRead()
    getUserProfileMock.mockReturnValueOnce(atMount.promise).mockResolvedValueOnce(BOB)
    const user = mount()
    await waitFor(() => expect(getUserProfileMock).toHaveBeenCalledTimes(1))

    await user.click(screen.getByRole('button', { name: 'do-login' }))
    await waitFor(() => expect(who()).toHaveTextContent('bob'))
    await flush()

    await act(async () => atMount.resolve(ALICE))
    await flush()

    expect(who()).toHaveTextContent('bob')
  })

  it("deux lectures reçues dans le désordre : la dernière lancée s'applique", async () => {
    const first = deferredRead()
    const second = deferredRead()
    getUserProfileMock
      .mockResolvedValueOnce(ALICE)
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise)
    const user = mount()
    await waitFor(() => expect(who()).toHaveTextContent('alice'))

    await user.click(screen.getByRole('button', { name: 'do-refresh' }))
    await user.click(screen.getByRole('button', { name: 'do-refresh' }))
    expect(getUserProfileMock).toHaveBeenCalledTimes(3)

    await act(async () => second.resolve(account('alice-recente')))
    await waitFor(() => expect(who()).toHaveTextContent('alice-recente'))

    await act(async () => first.resolve(account('alice-ancienne')))
    await flush()

    expect(who()).toHaveTextContent('alice-recente')
  })
})
