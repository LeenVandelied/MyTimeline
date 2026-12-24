import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { AuthProvider } from '@/contexts/AuthContext'
import type { ProfileUpdatePayload } from '@/services/userService'
import type { User } from '@/types/user'
import { SettingsShell } from './SettingsShell'

/** Formulaire Profil pendant que le PATCH /api/me est en vol. */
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
vi.mock('./SecuritySection', () => ({ SecuritySection: () => null }))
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

let resolvePatch: () => Promise<void>

function fill(field: keyof ProfileUpdatePayload, value: string) {
  fireEvent.change(screen.getByTestId(`profile-${field}`), { target: { value } })
}

function expectForm(values: ProfileUpdatePayload) {
  expect(screen.getByTestId('profile-name')).toHaveValue(values.name)
  expect(screen.getByTestId('profile-username')).toHaveValue(values.username)
  expect(screen.getByTestId('profile-email')).toHaveValue(values.email)
}

/** Saisit le nouveau profil et l'envoie ; le PATCH reste en vol. */
async function submitNewProfile() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <SettingsShell />
      </AuthProvider>
    </QueryClientProvider>,
  )
  await waitFor(() => expect(screen.getByTestId('profile-username')).toHaveValue('jane'))
  fill('name', NEW_PROFILE.name)
  fill('username', NEW_PROFILE.username)
  fill('email', NEW_PROFILE.email)
  fireEvent.click(screen.getByTestId('profile-submit'))
  await waitFor(() => expect(updateProfileMock).toHaveBeenCalledTimes(1))
}

function leaveAndReturn() {
  fireEvent.click(screen.getByTestId('settings-tab-security'))
  fireEvent.click(screen.getByTestId('settings-tab-profile'))
  expectForm(OLD_USER)
}

describe('Profil pendant un enregistrement en vol', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getUserProfileMock.mockResolvedValue(OLD_USER)
    updateProfileMock.mockImplementation(
      (payload: ProfileUpdatePayload) =>
        new Promise<User>((resolve) => {
          resolvePatch = () => act(async () => resolve({ ...OLD_USER, ...payload }))
        }),
    )
  })

  it('retour avant la réponse : le formulaire prend les nouvelles valeurs et les renvoie', async () => {
    await submitNewProfile()
    leaveAndReturn()

    await resolvePatch()

    await waitFor(() => expectForm(NEW_PROFILE))
    fireEvent.click(screen.getByTestId('profile-submit'))
    await waitFor(() => expect(updateProfileMock).toHaveBeenCalledTimes(2))
    expect(updateProfileMock).toHaveBeenLastCalledWith(NEW_PROFILE)
  })

  it('saisie après le retour : gardée, les autres champs prennent les nouvelles valeurs', async () => {
    await submitNewProfile()
    leaveAndReturn()
    fill('name', 'Saisie')

    await resolvePatch()

    await waitFor(() => expectForm({ ...NEW_PROFILE, name: 'Saisie' }))
  })

  it('formulaire resté monté : la saisie pendant l’enregistrement est gardée', async () => {
    await submitNewProfile()
    fill('name', 'Saisie')

    await resolvePatch()

    await waitFor(() => expect(toast.success).toHaveBeenCalledTimes(1))
    expectForm({ ...NEW_PROFILE, name: 'Saisie' })
  })
})
