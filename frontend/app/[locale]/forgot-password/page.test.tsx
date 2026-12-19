import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AxiosError, AxiosHeaders } from 'axios'

import ForgotPasswordPage from './page'

/**
 * #53 — BR-AUT-012 : forgot-password affiche un message NEUTRE quel que soit le
 * retour backend (anti-fuite). On vérifie aussi qu'une erreur réseau bascule
 * sur le message d'erreur générique sans révéler l'existence du compte.
 */

const forgotPasswordMock = vi.fn()

// #872 — `t` renvoie la clé ; l'espion garde les valeurs pour lire le délai passé à la traduction.
const tSpy = vi.hoisted(() => vi.fn((key: string) => key))

vi.mock('@/services/authService', () => ({
  forgotPassword: (...args: unknown[]) => forgotPasswordMock(...args),
}))

vi.mock('next-intl', () => ({
  useTranslations: () => tSpy,
  useLocale: () => 'fr',
}))

vi.mock('react', async () => {
  const actual = await vi.importActual<typeof import('react')>('react')
  return { ...actual, use: () => ({ locale: 'fr' }) }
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

describe('ForgotPasswordPage', () => {
  beforeEach(() => {
    forgotPasswordMock.mockReset()
    tSpy.mockClear()
  })

  it('affiche un message neutre après envoi (BR-AUT-012)', async () => {
    forgotPasswordMock.mockResolvedValue({})
    const user = userEvent.setup()
    render(<ForgotPasswordPage params={params} />)

    await user.type(screen.getByTestId('forgot-email'), 'alice@example.com')
    await user.click(screen.getByTestId('forgot-submit'))

    await waitFor(() => {
      expect(screen.getByTestId('forgot-neutral')).toHaveTextContent(
        'common.forgotPassword.neutralMessage',
      )
    })
    // Le formulaire est remplacé par le message neutre.
    expect(screen.queryByTestId('forgot-form')).not.toBeInTheDocument()
  })

  it('affiche une erreur générique en cas d échec réseau', async () => {
    forgotPasswordMock.mockRejectedValue(new Error('network'))
    const user = userEvent.setup()
    render(<ForgotPasswordPage params={params} />)

    await user.type(screen.getByTestId('forgot-email'), 'alice@example.com')
    await user.click(screen.getByTestId('forgot-submit'))

    await waitFor(() => {
      expect(screen.getByTestId('forgot-error')).toBeInTheDocument()
    })
    expect(screen.queryByTestId('forgot-neutral')).not.toBeInTheDocument()
  })

  it('shows retry delay on 429 with Retry-After', async () => {
    forgotPasswordMock.mockRejectedValue(make429('30'))
    const user = userEvent.setup()
    render(<ForgotPasswordPage params={params} />)

    await user.type(screen.getByTestId('forgot-email'), 'alice@example.com')
    await user.click(screen.getByTestId('forgot-submit'))

    await waitFor(() => {
      expect(screen.getByTestId('forgot-error')).toHaveTextContent(RATE_LIMIT_KEY)
    })
    expect(tSpy).toHaveBeenCalledWith(RATE_LIMIT_KEY, { seconds: 30 })
  })

  it('keeps generic message on 429 without Retry-After', async () => {
    forgotPasswordMock.mockRejectedValue(make429())
    const user = userEvent.setup()
    render(<ForgotPasswordPage params={params} />)

    await user.type(screen.getByTestId('forgot-email'), 'alice@example.com')
    await user.click(screen.getByTestId('forgot-submit'))

    await waitFor(() => {
      expect(screen.getByTestId('forgot-error')).toHaveTextContent(
        'common.forgotPassword.errors.generic',
      )
    })
    expect(tSpy).not.toHaveBeenCalledWith(RATE_LIMIT_KEY, expect.anything())
  })

  // #146 — garde-fou lisibilité clair/sombre : tokens Graphite theme-aware présents.
  it('utilise les tokens Graphite theme-aware (pas de couleur hardcodée, pas de tier décoratif)', () => {
    const { container } = render(<ForgotPasswordPage params={params} />)

    expect(container.querySelector('.bg-bg.text-ink')).not.toBeNull()
    expect(container.querySelector('.bg-surface')).not.toBeNull()
    // #336 — bordure de champ = tier FONCTIONNEL (WCAG 1.4.11, ≥3:1).
    // `rule-strong` (1.46:1) est décoratif : sa présence sur un input est le bug.
    expect(container.querySelector('.bg-surface-2.border-rule-emphasis')).not.toBeNull()
    expect(container.querySelector('.border-rule-strong')).toBeNull()

    const submit = screen.getByTestId('forgot-submit')
    expect(submit).toHaveClass('bg-accent', 'text-accent-ink')

    expect(container.querySelector('.text-ink-faint')).toBeNull()
  })

  // #625 — présentation en deux zones : panneau d'illustration à côté du formulaire.
  it('uses the asymmetric auth layout', () => {
    render(<ForgotPasswordPage params={params} />)

    const panel = screen.queryByTestId('auth-side-panel')
    const zone = screen.queryByTestId('auth-form-zone')
    expect(panel).not.toBeNull()
    expect(zone).not.toBeNull()
    expect(within(zone as HTMLElement).getByTestId('forgot-form')).toBeInTheDocument()
    expect(within(panel as HTMLElement).queryByTestId('forgot-form')).toBeNull()
  })

  // #742 — le coin langue et thème est le bloc partagé, pas un conteneur recopié.
  it('affiche le coin langue et thème partagé', () => {
    render(<ForgotPasswordPage params={params} />)

    const corner = screen.getByTestId('auth-corner-controls')
    expect(within(corner).getByTestId('auth-theme-toggle')).toBeInTheDocument()
  })
})
