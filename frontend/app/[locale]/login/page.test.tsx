import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AxiosError, AxiosHeaders } from 'axios'

import LoginPage from './page'

/**
 * #53 — états du formulaire Login : loading (spinner + bouton désactivé),
 * erreur serveur 401 inline (identifiants invalides), succès (pas d'erreur).
 * On mocke `useAuth` pour piloter le résultat de `login`.
 */

const loginMock = vi.fn()
let loadingFlag = false

// #872 — `t` renvoie la clé ; l'espion garde les valeurs pour lire le délai passé à la traduction.
const tSpy = vi.hoisted(() => vi.fn((key: string) => key))

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ login: loginMock, loading: loadingFlag, user: null }),
}))

// `useTranslations()` renvoie l'identité (la clé) : on teste la structure, pas la traduction.
vi.mock('next-intl', () => ({
  useTranslations: () => tSpy,
  useLocale: () => 'fr',
}))

// React 18.3.1 (vitest) n'expose pas `use()` (dispo via le React embarqué par Next au runtime).
// On le stubbe pour déballer `params` de façon synchrone dans les tests.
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

function make401(): AxiosError {
  return new AxiosError('Unauthorized', '401', undefined, undefined, {
    status: 401,
    data: {},
    statusText: 'Unauthorized',
    headers: new AxiosHeaders(),
    config: { headers: new AxiosHeaders() },
  })
}

describe('LoginPage', () => {
  beforeEach(() => {
    loginMock.mockReset()
    tSpy.mockClear()
    loadingFlag = false
  })
  afterEach(() => {
    loadingFlag = false
  })

  it('affiche une erreur inline sur 401 (identifiants invalides)', async () => {
    loginMock.mockRejectedValue(make401())
    const user = userEvent.setup()
    render(<LoginPage params={params} />)

    await user.type(screen.getByTestId('login-username'), 'alice')
    await user.type(screen.getByTestId('login-password'), 'secret123')
    await user.click(screen.getByTestId('login-submit'))

    await waitFor(() => {
      expect(screen.getByTestId('login-error')).toHaveTextContent(
        'common.login.errors.invalidCredentials',
      )
    })
    expect(loginMock).toHaveBeenCalledWith('alice', 'secret123')
  })

  it('ne montre aucune erreur quand le login réussit', async () => {
    loginMock.mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<LoginPage params={params} />)

    await user.type(screen.getByTestId('login-username'), 'alice')
    await user.type(screen.getByTestId('login-password'), 'secret123')
    await user.click(screen.getByTestId('login-submit'))

    await waitFor(() => expect(loginMock).toHaveBeenCalled())
    expect(screen.queryByTestId('login-error')).not.toBeInTheDocument()
  })

  it('désactive le bouton et montre le spinner en état loading', () => {
    loadingFlag = true
    render(<LoginPage params={params} />)

    expect(screen.getByTestId('login-submit')).toBeDisabled()
    expect(screen.getByTestId('login-submit')).toHaveAttribute('aria-busy', 'true')
    expect(screen.getByRole('status')).toBeInTheDocument()
  })

  it('shows retry delay on 429 with Retry-After', async () => {
    loginMock.mockRejectedValue(make429('30'))
    const user = userEvent.setup()
    render(<LoginPage params={params} />)

    await user.type(screen.getByTestId('login-username'), 'alice')
    await user.type(screen.getByTestId('login-password'), 'secret123')
    await user.click(screen.getByTestId('login-submit'))

    await waitFor(() => {
      expect(screen.getByTestId('login-error')).toHaveTextContent(RATE_LIMIT_KEY)
    })
    expect(tSpy).toHaveBeenCalledWith(RATE_LIMIT_KEY, { seconds: 30 })
  })

  it('keeps generic message on 429 without Retry-After', async () => {
    loginMock.mockRejectedValue(make429())
    const user = userEvent.setup()
    render(<LoginPage params={params} />)

    await user.type(screen.getByTestId('login-username'), 'alice')
    await user.type(screen.getByTestId('login-password'), 'secret123')
    await user.click(screen.getByTestId('login-submit'))

    await waitFor(() => {
      expect(screen.getByTestId('login-error')).toHaveTextContent('common.login.errors.generic')
    })
    expect(tSpy).not.toHaveBeenCalledWith(RATE_LIMIT_KEY, expect.anything())
  })

  // #146 — garde-fou lisibilité clair/sombre : les tokens Graphite theme-aware
  // doivent être présents (jsdom ne calcule pas les ratios, on vérifie les classes).
  it('utilise les tokens Graphite theme-aware (pas de couleur hardcodée, pas de tier décoratif)', () => {
    const { container } = render(<LoginPage params={params} />)

    expect(container.querySelector('.bg-bg.text-ink')).not.toBeNull()
    expect(container.querySelector('.bg-surface')).not.toBeNull()
    // #336 — bordure de champ = tier FONCTIONNEL (WCAG 1.4.11, ≥3:1).
    // `rule-strong` (1.46:1) est décoratif : sa présence sur un input est le bug.
    expect(container.querySelector('.bg-surface-2.border-rule-emphasis')).not.toBeNull()
    expect(container.querySelector('.border-rule-strong')).toBeNull()

    const submit = screen.getByTestId('login-submit')
    expect(submit).toHaveClass('bg-accent', 'text-accent-ink')

    // text-ink-faint (~2.8:1) interdit pour du texte essentiel.
    expect(container.querySelector('.text-ink-faint')).toBeNull()
  })

  // #625 — présentation en deux zones : panneau d'illustration à côté du formulaire.
  it('uses the asymmetric auth layout', () => {
    render(<LoginPage params={params} />)

    const panel = screen.queryByTestId('auth-side-panel')
    const zone = screen.queryByTestId('auth-form-zone')
    expect(panel).not.toBeNull()
    expect(zone).not.toBeNull()
    expect(within(zone as HTMLElement).getByTestId('login-form')).toBeInTheDocument()
    expect(within(panel as HTMLElement).queryByTestId('login-form')).toBeNull()
  })

  // #742 — le coin langue et thème est le bloc partagé, pas un conteneur recopié.
  it('affiche le coin langue et thème partagé', () => {
    render(<LoginPage params={params} />)

    const corner = screen.getByTestId('auth-corner-controls')
    expect(within(corner).getByTestId('auth-theme-toggle')).toBeInTheDocument()
  })
})
