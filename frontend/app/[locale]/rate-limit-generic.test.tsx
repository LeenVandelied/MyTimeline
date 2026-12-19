import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AxiosError, AxiosHeaders } from 'axios'

import RegisterPage from './register/page'
import ResetPasswordPage from './reset-password/page'

/**
 * #872 — Un 429 sans Retry-After exploitable affiche le message générique de la page
 * et n'appelle pas la clé de délai (inscription et réinitialisation).
 */

const registerMock = vi.fn()
const resetPasswordMock = vi.fn()

const tSpy = vi.hoisted(() => vi.fn((key: string) => key))

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ register: registerMock, loading: false }),
}))

vi.mock('@/services/authService', () => ({
  resetPassword: (...args: unknown[]) => resetPasswordMock(...args),
}))

vi.mock('next-intl', () => ({
  useTranslations: () => tSpy,
  useLocale: () => 'fr',
}))

vi.mock('react', async () => {
  const actual = await vi.importActual<typeof import('react')>('react')
  return { ...actual, use: () => ({ locale: 'fr' }) }
})

vi.mock('next/navigation', async () => {
  const actual = await vi.importActual<typeof import('next/navigation')>('next/navigation')
  return {
    ...actual,
    useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
    useSearchParams: () => new URLSearchParams('token=valid-token'),
  }
})

const params = Promise.resolve({ locale: 'fr' })

const RATE_LIMIT_KEY = 'common.rateLimit.retryAfter'

function make429(retryAfter?: string): AxiosError {
  return new AxiosError('Too Many Requests', '429', undefined, undefined, {
    status: 429,
    data: {},
    statusText: 'Too Many Requests',
    headers: new AxiosHeaders(retryAfter === undefined ? {} : { 'Retry-After': retryAfter }),
    config: { headers: new AxiosHeaders() },
  })
}

describe('429 sans délai exploitable, message générique (#872)', () => {
  beforeEach(() => {
    registerMock.mockReset()
    resetPasswordMock.mockReset()
    tSpy.mockClear()
  })

  it('register: 429 without Retry-After shows the generic message', async () => {
    registerMock.mockRejectedValue(make429())
    const user = userEvent.setup()
    render(<RegisterPage params={params} />)

    await user.type(screen.getByTestId('register-email'), 'alice@example.com')
    await user.type(screen.getByTestId('register-name'), 'Alice')
    await user.type(screen.getByTestId('register-username'), 'alice')
    await user.type(screen.getByTestId('register-password'), 'Secret12')
    await user.type(screen.getByTestId('register-confirm-password'), 'Secret12')
    await user.click(screen.getByTestId('register-submit'))

    await waitFor(() => {
      expect(screen.getByTestId('register-error')).toHaveTextContent(
        'common.register.errors.generic',
      )
    })
    expect(tSpy).not.toHaveBeenCalledWith(RATE_LIMIT_KEY, expect.anything())
  })

  it('reset-password: 429 without Retry-After shows the generic message', async () => {
    resetPasswordMock.mockRejectedValue(make429())
    const user = userEvent.setup()
    render(<ResetPasswordPage params={params} />)

    await user.type(screen.getByTestId('reset-password'), 'Secret12')
    await user.type(screen.getByTestId('reset-confirm-password'), 'Secret12')
    await user.click(screen.getByTestId('reset-submit'))

    await waitFor(() => {
      expect(screen.getByTestId('reset-error')).toHaveTextContent(
        'common.resetPassword.errors.generic',
      )
    })
    expect(tSpy).not.toHaveBeenCalledWith(RATE_LIMIT_KEY, expect.anything())
  })
})
