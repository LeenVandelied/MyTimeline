import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import PrivacyPolicy from './page'

/**
 * #795 — le titre principal de la page est en encre pleine : l'accent n'a pas de
 * rôle décoratif (charte), donc ni dégradé ni animation de couleur sur le `<h1>`.
 * Les classes de rupture de mot (#532) restent hors de ce contrôle.
 */
vi.mock('next-intl/server', () => ({
  getTranslations:
    async ({ namespace }: { namespace: string }) =>
    (key: string) =>
      `${namespace}.${key}`,
}))

describe('PrivacyPolicy — titre', () => {
  it('title is plain ink without gradient class', async () => {
    render(await PrivacyPolicy({ params: Promise.resolve({ locale: 'fr' }) }))

    const title = screen.getByRole('heading', { level: 1 })
    expect(title).toHaveTextContent('legal.privacy.title')
    expect(title.className).not.toMatch(/gradient/)
  })
})
