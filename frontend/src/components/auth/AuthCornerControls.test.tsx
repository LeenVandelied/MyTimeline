import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { AuthCornerControls } from './AuthCornerControls'

/**
 * #742 — le coin langue et thème des 4 pages d'authentification est défini une
 * seule fois. jsdom n'applique aucune feuille : l'ancrage est lu dans les classes,
 * la position rendue est mesurée par `e2e/sprint-96-auth-banner-overlap.spec.ts`.
 */

vi.mock('next-themes', () => ({
  useTheme: () => ({ resolvedTheme: 'light', setTheme: vi.fn() }),
}))

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => 'fr',
}))

vi.mock('next/navigation', () => ({
  usePathname: () => '/fr/login',
}))

afterEach(cleanup)

describe('AuthCornerControls', () => {
  it('affiche la bascule de thème et le choix de langue dans un seul conteneur en haut à droite', () => {
    render(<AuthCornerControls />)

    const corner = screen.getByTestId('auth-corner-controls')
    expect(corner).toHaveClass('absolute', 'top-4', 'right-4')

    const toggle = within(corner).getByTestId('auth-theme-toggle')
    expect(toggle.parentElement).toBe(corner)

    // Deux boutons à icône seule : la bascule de thème puis le déclencheur de langue.
    const buttons = within(corner).getAllByRole('button')
    expect(buttons).toHaveLength(2)
    expect(buttons[0]).toBe(toggle)
  })
})
