'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'

interface CtaSectionProps {
  locale: string
}

/**
 * Bandeau d'appel à l'action final — extrait du monolithe `HomePage` (#56).
 *
 * #295 : `<Button asChild>` + `<Link>` interne, au lieu de `<Link passHref><Button>`
 * qui produisait un `<button>` dans un `<a>` (HTML invalide, double tabulation).
 *
 * Sprint 48 — critère d'acceptation n°8 de #56 (« la page est responsive mobile »).
 * Le variant Button impose `whitespace-nowrap` et `h-9` : le libellé forçait une
 * largeur de 465 px, soit plus que les 375 px du viewport mobile, et la PAGE entière
 * gagnait un scroll horizontal. Le repli du libellé et la hauteur libre sont
 * désormais portés par l'utilitaire `cta-lg`.
 *
 * #801 — le bouton reprend le gabarit large du système de design (`cta-lg` : 46 px
 * mini, texte 14 px, marges 12 et 22 px), comme les deux boutons du bloc principal
 * (HeroSection). L'ancienne taille (texte 27 px, marges 40 et 24 px) venait du
 * monolithe `HomePage`, sans décision de design. `cta-lg` ne déclare aucune couleur :
 * les classes de couleur restent ici. Le rayon est celui du variant, comme au hero.
 * `min-w-min` du hero n'est pas repris : ce bouton n'est pas un élément flex (son parent
 * est un bloc centré), le filet de largeur est `[overflow-wrap:anywhere]` (#799).
 *
 * Contraste du titre : le `<h2>` ne portait AUCUNE classe de couleur et héritait donc
 * de `text-ink` sur le fond `bg-accent` → **2.41:1 mesuré au navigateur**, sous le seuil
 * WCAG AA de 3:1 applicable au grand texte (≥24px gras). Le `<p>` juste en dessous
 * utilisait déjà `text-accent-ink` (6.94:1) : l'omission sur le titre était un oubli.
 * Aligné sur `text-accent-ink`. Défaut PRÉEXISTANT (même classe dans le monolithe).
 *
 * #425 — le `<h2>` ne porte VOLONTAIREMENT aucun `leading-*`. Son interligne vient de
 * `ds/tokens/base.css` (`h1..h6 { line-height: var(--leading-tight) }`, hors layer,
 * donc imbattable par une utilitaire) : 1.08, mesuré 29,16 px à 27 px et 37,8 px à
 * 35 px, IDENTIQUE avant et après le retrait de l'utilitaire inerte qu'il portait.
 * Ne s'applique qu'aux titres : le `<p>` en dessous n'est pas couvert par cette règle.
 * #802 — le `<p>` porte donc son propre `leading-normal` (1,5), valeur retenue par
 * alignement sur le sous-titre du bloc principal (HeroSection). Sans lui, l'interligne
 * hérité à partir de `md` était 1,5556 (mesuré). Sous `md` il n'y avait pas d'écart :
 * 1,5 hérité, mesuré à 375 px.
 *
 * #799 (WCAG 1.4.4) — `[overflow-wrap:anywhere]` sur le bouton. Il est `inline-flex` :
 * sa largeur est bornée par la taille min-content de son texte, que le `break-words`
 * hérité de `HomePage` ne réduit PAS. À texte ×2, « gratuitement » (54 px) + les marges
 * d'alors donnaient un bouton de 389 px pour 343 utiles à 375 px. `anywhere` abaisse la
 * min-content : le bouton reprend la largeur disponible et ne coupe le mot qu'en
 * dernier recours.
 */
export function CtaSection({ locale }: CtaSectionProps) {
  const t = useTranslations()

  return (
    <section className="bg-accent section-animation py-20">
      <div className="container-landing text-center">
        <h2 className="text-accent-ink mb-6 text-lg font-bold md:text-xl">
          {t('common.landing.cta.title')}
        </h2>
        <p className="text-accent-ink text-md mx-auto mb-10 max-w-3xl leading-normal md:text-lg">
          {t('common.landing.cta.subtitle')}
        </p>
        <Button
          asChild
          className="bg-primary text-primary-ink hover:bg-primary-hover cta-lg [overflow-wrap:anywhere] transition-all"
        >
          <Link href={`/${locale}/register`} data-testid="landing-final-cta-register">
            {t('common.landing.cta.button')}
          </Link>
        </Button>
      </div>
    </section>
  )
}
