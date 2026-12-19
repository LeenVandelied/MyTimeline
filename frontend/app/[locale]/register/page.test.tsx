import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AxiosError, AxiosHeaders } from 'axios'

import RegisterPage from './page'

/**
 * #53 — Register : erreur 409 (BR-AUT-001, username déjà pris) mappée inline
 * sous le champ username via `setError`. Validation Zod alignée BR-AUT-003.
 */

const registerMock = vi.fn()
const pushMock = vi.fn()
let loadingFlag = false

// #872 — `t` renvoie la clé ; l'espion garde les valeurs pour lire le délai passé à la traduction.
const tSpy = vi.hoisted(() => vi.fn((key: string) => key))

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ register: registerMock, loading: loadingFlag }),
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
  return { ...actual, useRouter: () => ({ push: pushMock, replace: vi.fn() }) }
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

function make409(): AxiosError {
  return new AxiosError('Conflict', '409', undefined, undefined, {
    status: 409,
    data: {},
    statusText: 'Conflict',
    headers: new AxiosHeaders(),
    config: { headers: new AxiosHeaders() },
  })
}

async function fillValidForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByTestId('register-email'), 'alice@example.com')
  await user.type(screen.getByTestId('register-name'), 'Alice')
  await user.type(screen.getByTestId('register-username'), 'alice')
  await user.type(screen.getByTestId('register-password'), 'Secret12')
  await user.type(screen.getByTestId('register-confirm-password'), 'Secret12')
}

describe('RegisterPage', () => {
  beforeEach(() => {
    registerMock.mockReset()
    tSpy.mockClear()
    pushMock.mockReset()
    loadingFlag = false
  })

  it('mappe le 409 vers une erreur inline sous le champ username (BR-AUT-001)', async () => {
    registerMock.mockRejectedValue(make409())
    const user = userEvent.setup()
    render(<RegisterPage params={params} />)

    await fillValidForm(user)
    await user.click(screen.getByTestId('register-submit'))

    await waitFor(() => {
      expect(screen.getByText('common.register.errors.usernameTaken')).toBeInTheDocument()
    })
    expect(pushMock).not.toHaveBeenCalled()
  })

  it('affiche le succès et redirige après inscription réussie', async () => {
    registerMock.mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<RegisterPage params={params} />)

    await fillValidForm(user)
    await user.click(screen.getByTestId('register-submit'))

    await waitFor(() => {
      expect(screen.getByTestId('register-success')).toBeInTheDocument()
    })
    expect(pushMock).toHaveBeenCalledWith('/fr/login')
  })

  it('bloque la soumission si la validation Zod échoue (password court)', async () => {
    const user = userEvent.setup()
    render(<RegisterPage params={params} />)

    await user.type(screen.getByTestId('register-email'), 'alice@example.com')
    await user.type(screen.getByTestId('register-name'), 'Alice')
    await user.type(screen.getByTestId('register-username'), 'alice')
    await user.type(screen.getByTestId('register-password'), 'Ab1')
    await user.type(screen.getByTestId('register-confirm-password'), 'Ab1')
    await user.click(screen.getByTestId('register-submit'))

    await waitFor(() => {
      expect(screen.getByText('validation.password.min')).toBeInTheDocument()
    })
    expect(registerMock).not.toHaveBeenCalled()
  })

  it('shows retry delay on 429 with Retry-After', async () => {
    registerMock.mockRejectedValue(make429('30'))
    const user = userEvent.setup()
    render(<RegisterPage params={params} />)

    await fillValidForm(user)
    await user.click(screen.getByTestId('register-submit'))

    await waitFor(() => {
      expect(screen.getByTestId('register-error')).toHaveTextContent(RATE_LIMIT_KEY)
    })
    expect(tSpy).toHaveBeenCalledWith(RATE_LIMIT_KEY, { seconds: 30 })
  })

  // #146 — garde-fou lisibilité clair/sombre : tokens Graphite theme-aware présents.
  it('utilise les tokens Graphite theme-aware (pas de couleur hardcodée, pas de tier décoratif)', () => {
    const { container } = render(<RegisterPage params={params} />)

    expect(container.querySelector('.bg-bg.text-ink')).not.toBeNull()
    expect(container.querySelector('.bg-surface')).not.toBeNull()
    // #336 — bordure de champ = tier FONCTIONNEL (WCAG 1.4.11, ≥3:1).
    // `rule-strong` (1.46:1) est décoratif : sa présence sur un input est le bug.
    expect(container.querySelector('.bg-surface-2.border-rule-emphasis')).not.toBeNull()
    expect(container.querySelector('.border-rule-strong')).toBeNull()

    const submit = screen.getByTestId('register-submit')
    expect(submit).toHaveClass('bg-accent', 'text-accent-ink')

    expect(container.querySelector('.text-ink-faint')).toBeNull()
  })

  // #625 — présentation en deux zones : panneau d'illustration à côté du formulaire.
  it('uses the asymmetric auth layout', () => {
    render(<RegisterPage params={params} />)

    const panel = screen.queryByTestId('auth-side-panel')
    const zone = screen.queryByTestId('auth-form-zone')
    expect(panel).not.toBeNull()
    expect(zone).not.toBeNull()
    expect(within(zone as HTMLElement).getByTestId('register-form')).toBeInTheDocument()
    expect(within(panel as HTMLElement).queryByTestId('register-form')).toBeNull()
  })

  // #742 — le coin langue et thème est le bloc partagé, pas un conteneur recopié.
  it('affiche le coin langue et thème partagé', () => {
    render(<RegisterPage params={params} />)

    const corner = screen.getByTestId('auth-corner-controls')
    expect(within(corner).getByTestId('auth-theme-toggle')).toBeInTheDocument()
  })
})
