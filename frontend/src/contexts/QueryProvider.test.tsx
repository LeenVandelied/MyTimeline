import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useEffect } from 'react'
import { useQueryClient, type QueryClient } from '@tanstack/react-query'
import { AuthProvider, useAuth } from './AuthContext'
import { QueryProvider } from './QueryProvider'
import { useAssignProductCategory } from '@/hooks/useAssignProductCategory'
import { useCategories } from '@/hooks/useCategories'
import { useSessionManager } from '@/hooks/useSessionManager'
import type { User } from '@/types/auth'
import type { Category } from '@/types/category'
import type { Session } from '@/types/settings'

/**
 * Les données affichées sont toujours celles du compte connecté.
 * Vrais fournisseurs et vrais hooks : seuls les services réseau sont mockés.
 */

const loginMock = vi.fn()
const getUserProfileMock = vi.fn()
const logoutMock = vi.fn()
const getCategoriesMock = vi.fn()
const getActiveSessionsMock = vi.fn()
const updateProductMock = vi.fn()

vi.mock('@/services/authService', () => ({
  login: (...args: unknown[]) => loginMock(...args),
  getUserProfile: (...args: unknown[]) => getUserProfileMock(...args),
  registerUser: vi.fn(),
  logout: (...args: unknown[]) => logoutMock(...args),
}))

vi.mock('@/services/categoryService', () => ({
  getCategories: (...args: unknown[]) => getCategoriesMock(...args),
}))

vi.mock('@/services/sessionService', () => ({
  getActiveSessions: (...args: unknown[]) => getActiveSessionsMock(...args),
  revokeSession: vi.fn(),
  revokeOtherSessions: vi.fn(),
}))

vi.mock('@/services/productService', () => ({
  updateProduct: (...args: unknown[]) => updateProductMock(...args),
}))

const USER_A: User = {
  id: '018f3a2b-0000-7000-8000-00000000000a',
  name: 'Compte A',
  username: 'compte-a',
  email: 'compte-a@example.com',
  role: 'ROLE_USER',
  avatarUrl: null,
  themePreference: null,
}

const USER_B: User = {
  ...USER_A,
  id: '018f3a2b-0000-7000-8000-00000000000b',
  name: 'Compte B',
  username: 'compte-b',
  email: 'compte-b@example.com',
}

const CATEGORIES_A: Category[] = [
  { id: 'c-a', name: 'Catégorie A', system: false, productCount: 0, archivedProductCount: 0 },
]
const CATEGORIES_B: Category[] = [
  { id: 'c-b', name: 'Catégorie B', system: false, productCount: 0, archivedProductCount: 0 },
]

function session(id: string, deviceInfo: string): Session {
  return {
    id,
    deviceInfo,
    ipAddress: null,
    lastActivity: '2026-01-02T10:00:00',
    createdAt: '2026-01-01T10:00:00',
    current: true,
  }
}
const SESSIONS_A = [session('018f3a2b-0000-7000-8000-0000000000a1', 'Appareil A')]
const SESSIONS_B = [session('018f3a2b-0000-7000-8000-0000000000b1', 'Appareil B')]

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

let queryClient: QueryClient

function ClientProbe() {
  const client = useQueryClient()
  useEffect(() => {
    queryClient = client
  }, [client])
  return null
}

function AccountControls() {
  const { user, loading, login, logout, refreshUser } = useAuth()
  return (
    <>
      <p>{loading ? 'chargement' : `compte : ${user?.username ?? 'anonyme'}`}</p>
      <button type="button" onClick={() => void login('identifiant', 'mot-de-passe')}>
        connexion
      </button>
      <button type="button" onClick={() => void logout()}>
        déconnexion
      </button>
      <button type="button" onClick={() => void refreshUser()}>
        refreshUser
      </button>
    </>
  )
}

function AccountData({ userId }: { userId: string }) {
  const { data: categories = [] } = useCategories()
  const { sessions } = useSessionManager()
  const assign = useAssignProductCategory(userId)
  return (
    <>
      <ul>
        {categories.map((category) => (
          <li key={category.id}>{category.name}</li>
        ))}
        {sessions.map((item) => (
          <li key={item.id}>{item.deviceInfo}</li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => assign.mutate({ productId: 'p-1', categoryId: CATEGORIES_A[0].id })}
      >
        affecter
      </button>
    </>
  )
}

/** Comme AppShell : les données ne sont affichées qu'avec un utilisateur. */
function TestScreen() {
  const { user } = useAuth()
  return (
    <>
      <ClientProbe />
      <AccountControls />
      <input aria-label="brouillon" defaultValue="" />
      {user ? <AccountData userId={user.id} /> : null}
    </>
  )
}

async function renderAnonymous() {
  const actor = userEvent.setup()
  render(
    <AuthProvider>
      <QueryProvider>
        <TestScreen />
      </QueryProvider>
    </AuthProvider>,
  )
  await screen.findByText('compte : anonyme')
  return actor
}

type Actor = ReturnType<typeof userEvent.setup>

async function signIn(actor: Actor, account: User) {
  getUserProfileMock.mockResolvedValue(account)
  await actor.click(screen.getByRole('button', { name: 'connexion' }))
  await screen.findByText(`compte : ${account.username}`)
}

async function signOut(actor: Actor) {
  await actor.click(screen.getByRole('button', { name: 'déconnexion' }))
  await screen.findByText('compte : anonyme')
}

describe('QueryProvider : données affichées après un changement de compte', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    loginMock.mockReset().mockResolvedValue({ message: 'ok' })
    // Montage sans session.
    getUserProfileMock.mockReset().mockRejectedValueOnce(new Error('401'))
    logoutMock.mockReset().mockResolvedValue(undefined)
    getCategoriesMock.mockReset().mockResolvedValue([])
    getActiveSessionsMock.mockReset().mockResolvedValue([])
    updateProductMock.mockReset()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
  })

  it("n'affiche pas les catégories du compte précédent après déconnexion puis connexion", async () => {
    const categoriesB = deferred<Category[]>()
    getCategoriesMock.mockResolvedValueOnce(CATEGORIES_A).mockReturnValueOnce(categoriesB.promise)
    const actor = await renderAnonymous()

    await signIn(actor, USER_A)
    await screen.findByText('Catégorie A')
    await signOut(actor)
    await signIn(actor, USER_B)

    expect(screen.queryByText('Catégorie A')).not.toBeInTheDocument()

    await act(async () => categoriesB.resolve(CATEGORIES_B))
    expect(await screen.findByText('Catégorie B')).toBeInTheDocument()
  })

  it("n'affiche pas les sessions du compte précédent après déconnexion puis connexion", async () => {
    const sessionsB = deferred<Session[]>()
    getActiveSessionsMock.mockResolvedValueOnce(SESSIONS_A).mockReturnValueOnce(sessionsB.promise)
    const actor = await renderAnonymous()

    await signIn(actor, USER_A)
    await screen.findByText('Appareil A')
    await signOut(actor)
    await signIn(actor, USER_B)

    expect(screen.queryByText('Appareil A')).not.toBeInTheDocument()

    await act(async () => sessionsB.resolve(SESSIONS_B))
    expect(await screen.findByText('Appareil B')).toBeInTheDocument()
  })

  it('ne garde aucune donnée en cache après la déconnexion', async () => {
    getCategoriesMock.mockResolvedValue(CATEGORIES_A)
    getActiveSessionsMock.mockResolvedValue(SESSIONS_A)
    const actor = await renderAnonymous()

    await signIn(actor, USER_A)
    await screen.findByText('Catégorie A')
    await screen.findByText('Appareil A')
    const cachedKeys = () =>
      queryClient
        .getQueryCache()
        .getAll()
        .filter((query) => query.state.data !== undefined)
        .map((query) => query.queryKey)
    expect(cachedKeys()).toEqual(expect.arrayContaining([['categories'], ['sessions']]))
    await signOut(actor)

    expect(cachedKeys()).toEqual([])
  })

  it('ignore une écriture tardive du compte précédent', async () => {
    const update = deferred<never>()
    updateProductMock.mockReturnValue(update.promise)
    getCategoriesMock.mockResolvedValue(CATEGORIES_A)
    const actor = await renderAnonymous()

    await signIn(actor, USER_A)
    await screen.findByText('Catégorie A')
    await actor.click(screen.getByRole('button', { name: 'affecter' }))
    await waitFor(() => expect(updateProductMock).toHaveBeenCalled())
    await signOut(actor)
    getCategoriesMock.mockResolvedValue(CATEGORIES_B)
    await signIn(actor, USER_B)
    expect(await screen.findByText('Catégorie B')).toBeInTheDocument()

    // Une relecture reste en attente : elle ne doit pas masquer l'écriture tardive.
    getCategoriesMock.mockReturnValue(new Promise(() => {}))
    await act(async () => {
      update.reject(new Error('échec'))
      // React Query notifie l'écran au tour suivant.
      await new Promise((resolve) => setTimeout(resolve, 20))
    })

    expect(screen.queryByText('Catégorie A')).not.toBeInTheDocument()
    expect(screen.getByText('Catégorie B')).toBeInTheDocument()
  })

  it('affiche les données du nouveau compte quand le compte change sans déconnexion', async () => {
    getCategoriesMock.mockResolvedValueOnce(CATEGORIES_A).mockResolvedValue(CATEGORIES_B)
    const actor = await renderAnonymous()

    await signIn(actor, USER_A)
    await screen.findByText('Catégorie A')
    getUserProfileMock.mockResolvedValue(USER_B)
    await actor.click(screen.getByRole('button', { name: 'refreshUser' }))
    await screen.findByText(`compte : ${USER_B.username}`)

    await waitFor(() => expect(screen.queryByText('Catégorie A')).not.toBeInTheDocument())
    expect(await screen.findByText('Catégorie B')).toBeInTheDocument()
  })

  it("garde l'écran monté et son état local à la connexion et à la déconnexion", async () => {
    const actor = await renderAnonymous()
    const draft = screen.getByRole('textbox', { name: 'brouillon' })
    await actor.type(draft, 'saisie')

    await signIn(actor, USER_A)
    expect(screen.getByRole('textbox', { name: 'brouillon' })).toBe(draft)
    expect(draft).toHaveValue('saisie')

    await signOut(actor)
    expect(screen.getByRole('textbox', { name: 'brouillon' })).toBe(draft)
    expect(draft).toHaveValue('saisie')
  })
})
