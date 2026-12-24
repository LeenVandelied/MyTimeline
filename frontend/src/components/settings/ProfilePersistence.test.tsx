import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { AuthProvider, useAuth } from '@/contexts/AuthContext'
import type { ProfileUpdatePayload } from '@/services/userService'
import type { User } from '@/types/user'
import { ProfileSection } from './ProfileSection'
import { SettingsShell } from './SettingsShell'
import { MobileSettings } from './mobile/MobileSettings'

/**
 * Le profil enregistré doit rester affiché quand on rouvre le chapitre Profil
 * sans recharger la page. Seuls les services réseau sont simulés : AuthProvider,
 * useSettings et ProfileSection sont les vrais.
 */
vi.mock('next-intl', () => ({
  useTranslations: (namespace?: string) => (key: string) =>
    namespace ? `${namespace}.${key}` : key,
}))

vi.mock('react-hot-toast', () => ({ default: { success: vi.fn(), error: vi.fn() } }))

const getUserProfileMock = vi.fn()
const updateProfileMock = vi.fn()

vi.mock('@/services/authService', () => ({
  getUserProfile: () => getUserProfileMock(),
}))
vi.mock('@/services/userService', () => ({
  updateProfile: (payload: ProfileUpdatePayload) => updateProfileMock(payload),
}))

vi.mock('./AvatarUpload', () => ({ AvatarUpload: () => null }))
vi.mock('./SecuritySection', () => ({
  SecuritySection: () => <div data-testid="mock-security">security</div>,
}))
vi.mock('./PreferencesSection', () => ({ PreferencesSection: () => null }))
vi.mock('./AccountSection', () => ({ AccountSection: () => null }))

const OLD_USER: User = {
  id: '018f3a2b-0000-7000-8000-000000000001',
  name: 'Jane',
  username: 'jane',
  email: 'jane@example.com',
  role: 'ROLE_USER',
  avatarUrl: null,
  themePreference: null,
}

const NEW_PROFILE: ProfileUpdatePayload = {
  name: 'Janet',
  username: 'janet',
  email: 'janet@example.com',
}

let serverUser: User

function renderWithAuth(children: ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>{children}</AuthProvider>
    </QueryClientProvider>,
  )
}

function fill(testId: string, value: string) {
  fireEvent.change(screen.getByTestId(testId), { target: { value } })
}

/** Attend le profil chargé, saisit `values`, enregistre et attend le succès. */
async function saveProfile(values: Partial<ProfileUpdatePayload>) {
  await waitFor(() => expect(screen.getByTestId('profile-username')).toHaveValue('jane'))
  for (const [field, value] of Object.entries(values)) fill(`profile-${field}`, value)
  fireEvent.click(screen.getByTestId('profile-submit'))
  await waitFor(() => expect(toast.success).toHaveBeenCalledTimes(1))
}

/** Vérifie le formulaire rouvert, puis enregistre sans rien toucher. */
async function expectNewProfileKept() {
  expect.soft(screen.getByTestId('profile-name')).toHaveValue(NEW_PROFILE.name)
  expect.soft(screen.getByTestId('profile-username')).toHaveValue(NEW_PROFILE.username)
  expect.soft(screen.getByTestId('profile-email')).toHaveValue(NEW_PROFILE.email)

  fireEvent.click(screen.getByTestId('profile-submit'))
  await waitFor(() => expect(updateProfileMock).toHaveBeenCalledTimes(2))
  expect(updateProfileMock).toHaveBeenLastCalledWith(NEW_PROFILE)
}

function SessionBadge() {
  const { user } = useAuth()
  return <span data-testid="session-badge">{user ? user.username : 'anonymous'}</span>
}

describe('Profil rouvert après enregistrement', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    serverUser = OLD_USER
    getUserProfileMock.mockImplementation(async () => serverUser)
    updateProfileMock.mockImplementation(async (payload: ProfileUpdatePayload) => {
      serverUser = { ...serverUser, ...payload }
      return serverUser
    })
  })

  it('bureau : changer de chapitre puis revenir garde le nouveau profil', async () => {
    renderWithAuth(<SettingsShell />)
    await saveProfile(NEW_PROFILE)

    fireEvent.click(screen.getByTestId('settings-tab-security'))
    expect(screen.queryByTestId('profile-form')).not.toBeInTheDocument()
    fireEvent.click(screen.getByTestId('settings-tab-profile'))

    await expectNewProfileKept()
  })

  it("mobile : repasser par l'index garde le nouveau profil", async () => {
    renderWithAuth(<MobileSettings />)
    fireEvent.click(screen.getByTestId('settings-index-profile'))
    await saveProfile(NEW_PROFILE)

    fireEvent.click(screen.getByTestId('mobile-settings-back'))
    fireEvent.click(screen.getByTestId('settings-index-security'))
    fireEvent.click(screen.getByTestId('mobile-settings-back'))
    fireEvent.click(screen.getByTestId('settings-index-profile'))

    await expectNewProfileKept()
  })

  it('changement de username : la session reste ouverte même si /me répond ensuite 401', async () => {
    // Le JWT a pour sujet le username et le PATCH ne réémet pas le cookie.
    getUserProfileMock
      .mockReset()
      .mockResolvedValueOnce(OLD_USER)
      .mockRejectedValue(new Error('401'))

    renderWithAuth(
      <>
        <SessionBadge />
        <ProfileSection />
      </>,
    )
    await saveProfile({ username: NEW_PROFILE.username })
    // Laisse aboutir une éventuelle relecture lancée sans être attendue.
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)))

    expect(screen.getByTestId('session-badge')).toHaveTextContent(NEW_PROFILE.username)
  })
})
