import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { CtaSection } from './CtaSection'
import { HeroSection } from './HeroSection'

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => 'fr',
}))

describe('CtaSection', () => {
  it('rend le titre, le sous-titre et le bouton', () => {
    render(<CtaSection locale="fr" />)
    expect(screen.getByText('common.landing.cta.title')).toBeInTheDocument()
    expect(screen.getByText('common.landing.cta.subtitle')).toBeInTheDocument()
    expect(screen.getByText('common.landing.cta.button')).toBeInTheDocument()
  })

  it('pointe vers la page register de la locale reçue', () => {
    render(<CtaSection locale="es" />)
    expect(screen.getByText('common.landing.cta.button').closest('a')).toHaveAttribute(
      'href',
      '/es/register',
    )
  })

  /** #295 — voir HeaderSection.test.tsx pour le détail du défaut. */
  it('n’imbrique aucun contrôle interactif dans un autre (#295)', () => {
    const { container } = render(<CtaSection locale="fr" />)
    expect(container.querySelector('a button')).toBeNull()
    expect(container.querySelector('button a')).toBeNull()
    expect(screen.getByText('common.landing.cta.button').tagName).toBe('A')
  })

  it('n’utilise aucune couleur hex hardcodée', () => {
    const { container } = render(<CtaSection locale="fr" />)
    expect(container.innerHTML).not.toMatch(/#[0-9a-fA-F]{3,6}\b/)
  })

  /** #802 — l'interligne du `<p>` ne doit plus dépendre de l'héritage ni du `text-*` apparié. */
  it('fixe lui-même l’interligne du paragraphe du bandeau final (#802)', () => {
    render(<CtaSection locale="fr" />)
    const paragraph = screen.getByText('common.landing.cta.subtitle')
    expect(paragraph.tagName).toBe('P')
    expect(paragraph.classList.contains('leading-normal')).toBe(true)
  })

  /**
   * #801 — le gabarit large du DS a UNE source : l'utilitaire `cta-lg` de `globals.css`,
   * déjà portée par le bouton principal du bloc principal. Le bouton du bandeau final la
   * porte aussi et n'ajoute aucune valeur de taille écrite à la main : son ensemble de
   * classes de taille (texte, marges, hauteurs, avec ou sans préfixe de palier) est
   * identique à celui du bouton principal du bloc principal. Les classes par défaut du
   * composant Button (text-sm, px-4, py-2) sont communes aux deux, donc neutres.
   */
  it('final button shares the large button template without arbitrary sizing values', () => {
    const sizeClasses = (el: HTMLElement) =>
      [...el.classList]
        .filter((c) =>
          /^(?:[a-z0-9-]+:)*(?:text-(?:xs|sm|base|md|lg|xl|\d+xl|\[.*)|p[xylrtb]?-|size-|h-|min-h-|max-h-)/.test(
            c,
          ),
        )
        .sort()

    const { unmount } = render(<HeroSection locale="fr" />)
    const heroButton = screen.getByTestId('landing-hero-cta-primary')
    expect([...heroButton.classList]).toContain('cta-lg')
    const heroSizes = sizeClasses(heroButton)
    unmount()

    render(<CtaSection locale="fr" />)
    const finalButton = screen.getByTestId('landing-final-cta-register')
    expect([...finalButton.classList]).toContain('cta-lg')
    expect(sizeClasses(finalButton)).toEqual(heroSizes)
  })
})
