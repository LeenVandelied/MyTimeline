import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { CtaSection } from './CtaSection'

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
   * déjà portée par les deux CTA du bloc principal. Le bouton du bandeau final la porte
   * aussi et ne répète aucune métrique en valeurs arbitraires ou en échelle de texte.
   */
  it('final button shares the large button template without arbitrary sizing values', () => {
    render(<CtaSection locale="fr" />)
    const classes = [...screen.getByTestId('landing-final-cta-register').classList]
    expect(classes).toContain('cta-lg')
    expect(classes.filter((c) => /-\[/.test(c) && !c.startsWith('[&'))).toEqual([])
    expect(classes.filter((c) => /^(text-(xs|sm|md|lg|xl|2xl)|p[xy]?-\d+)$/.test(c))).toEqual([])
  })
})
