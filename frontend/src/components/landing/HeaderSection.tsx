'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { Menu } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { BREAKPOINT_LG_PX } from '@/lib/breakpoints'
import { LanguageSelector } from '@/components/ui/language-selector'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { LandingMobileMenu } from './LandingMobileMenu'
import { LANDING_NAV_ANCHORS, LANDING_NAV_LABEL_KEYS } from './landing-nav'

interface HeaderSectionProps {
  locale: string
}

/**
 * En-tête / navigation de la landing — extrait du monolithe `HomePage` (#56).
 *
 * #295 : les deux boutons d'authentification utilisent `<Button asChild>` avec le
 * `<Link>` À L'INTÉRIEUR. Le motif inverse (`<Link passHref><Button>`) rendait un
 * `<button>` imbriqué dans un `<a>` — HTML invalide, double cible de tabulation et
 * sémantique cassée pour les lecteurs d'écran. `asChild` (Radix `Slot`) fusionne les
 * props du bouton sur le `<a>` : un seul élément interactif, styles conservés.
 *
 * « Ma Timeline » est le nom du produit, pas une chaîne traduisible — il reste littéral
 * (même traitement que dans le pied de page).
 *
 * #334 : le header débordait de 173 px à 375 px de large. Sous le point de bascule, le
 * groupe droit est réduit à `[Inscription] [burger]` — les ancres de navigation,
 * « Connexion » et le sélecteur de langue basculent dans `LandingMobileMenu`.
 * ⚠ L'échelle du DS Graphite n'est PAS celle de Tailwind — tout calcul de largeur doit
 * partir de `ds/tokens/typography.css` (`text-md` = 21 px, `text-lg` = 27 px), sinon le
 * budget de largeur est faux d'un facteur ~2. Mesuré au navigateur à 375 px :
 * logo 122 px + groupe 178 px (de) = 300 px pour 343 px disponibles.
 *
 * #347 : #334 avait borné la bascule à `md` (768 px), ce qui laissait le palier
 * tablette 768–1023 px rendre la mise en page desktop COMPLÈTE dans un conteneur de
 * 736 px utiles. Le tableau ci-dessous est un RELEVÉ HISTORIQUE (HEAD 473ed65, logo
 * encore à `md:text-3xl` 57 px) : il documente pourquoi la bascule est passée à `lg`,
 * il ne décrit plus le code actuel — #381 a depuis ramené le logo à 27 px, donc
 * NE PAS recalculer sur ces largeurs de logo.
 *
 *   locale | logo  | nav   | groupe droit | total | dispo | débordement
 *   fr     | 234   | 322,5 | 298,8        | 855,1 | 736   | +103 px
 *   de     | 234   | 302,9 | 305,5        | 842,2 | 736   |  +90 px
 *   es     | 234   | 302,4 | 323,5        | 859,7 | 736   | +108 px
 *   en     | 255,1 | 246,2 | 234,8        | 736,1 | 736   |    0 px
 *
 * Aucun bloc n'était seul coupable : les trois étaient DÉJÀ compressés à leur
 * min-content (le logo y tombait sur deux lignes, 137 px de haut) et leur somme
 * dépassait encore. D'où le choix de retirer des blocs du palier plutôt que de les
 * rétrécir : la bascule passe à `lg` (1024 px). Cf. `issue-347-done.md`.
 *
 * #381 — LE LOGO N'A PLUS DE PALIER PROPRE. #347 avait remonté tout le header à `lg`
 * en oubliant le logo, resté à `md:text-3xl` + `md:whitespace-normal`. Le désalignement
 * était factuel ; le défaut visible qu'on lui prêtait entre 768 et 1023 px, NON —
 * mesuré dans `mcr.microsoft.com/playwright:v1.61.1-jammy` (4 locales × clair/sombre),
 * le logo y tenait sur UNE ligne (57 px, 330 px de large, 223 à 262 px de marge), sans
 * débordement. Le conteneur (`container-landing`, #616) y est plafonné à 768 px, la nav
 * est masquée : la place ne manquait pas.
 *
 * Le vrai défaut était 1 px plus loin, à 1024 px, là où la nav revient (relevé
 * HISTORIQUE, nav à TROIS ancres — relevé à jour dans le bloc #642 plus bas) :
 *
 *   locale | avant #381 (57 px)          | après #381 (27 px)
 *   fr     | 2 lignes, marge 0 px        | 1 ligne, 159 px, marge 58,5 px
 *   de     | 2 lignes, marge 0 px        | 1 ligne, 159 px, marge   82 px
 *   es     | 2 lignes, marge 0 px        | 1 ligne, 159 px, marge   72 px
 *   en     | 1 ligne,  marge 61 px       | 1 ligne, 159 px, marge 146,5 px
 *
 * Le header passait de 116,4 à 184,8 px de haut en `fr`/`de`/`es` — pour un wordmark.
 * 57 px était un vestige, pas un choix : le logo suit désormais `text-md` (21 px) puis
 * `text-lg` (27 px) à partir de `sm`, en `whitespace-nowrap` à TOUTES les largeurs.
 * Une seule bascule d'échelle, à `sm`, et elle ne croise aucun seuil de mise en page.
 * Hauteur du header après correctif : 92 px sous `lg`, 90 px au-dessus, dans les
 * 4 locales et les 2 thèmes. Les paliers 320/375/390 px sont INCHANGÉS (21 px,
 * 122 px de large) — `sm` est à 640 px. Garde-fou : `e2e/landing-header-logo.spec.ts`
 * (nombre de lignes + taille rendue + marge ; `scrollWidth <= clientWidth` seul est
 * aveugle à ce défaut, un logo sur deux lignes le satisfait).
 */
/**
 * Point de bascule `lg` du thème — le panneau mobile est en `lg:hidden`. Un
 * `matchMedia` ne lit pas le thème : la valeur vient de `@/lib/breakpoints`, égale au
 * token `--breakpoint-lg` (#643).
 * ⚠ Trois choses ne bougent QUE de concert (#334, #347) : cette requête, le
 * `lg:hidden` du burger plus bas, et celui de `LandingMobileMenu`. Désynchronisées,
 * le focus-trap tourne sur un panneau masqué et avale l'Escape de toute la page.
 */
const LG_BREAKPOINT_QUERY = `(min-width: ${BREAKPOINT_LG_PX}px)`

export function HeaderSection({ locale }: HeaderSectionProps) {
  const t = useTranslations()
  const [menuOpen, setMenuOpen] = useState(false)

  /**
   * Référence stable : `onClose` est passé en `onEscape` à `useFocusTrap`. Avant
   * #858 (S121) le piège l'avait en dépendance d'effet et une fonction recréée à
   * chaque rendu rejouait cleanup + refocus (saut de focus visible) ; il lit
   * désormais `onEscape` dans une ref.
   */
  const closeMenu = useCallback(() => setMenuOpen(false), [])

  /**
   * Fermeture au passage en `lg` et au-delà.
   *
   * Sans cela, `menuOpen` reste vrai : le panneau est bien masqué par
   * `lg:hidden`, mais `useFocusTrap` continue de tourner sur un panneau
   * invisible — il avale l'Escape de toute la page et piège la tabulation dans
   * un dialogue que personne ne voit, pendant que le burger, lui, a disparu.
   *
   * `useMediaQuery` (#63) plutôt qu'un `matchMedia` réécrit ici : il est déjà
   * SSR-safe et déjà moqué dans `vitest.setup.ts`.
   */
  const isDesktop = useMediaQuery(LG_BREAKPOINT_QUERY)
  // #891 — ajustement d'état PENDANT le rendu sur changement de `isDesktop` (patron
  // « prop précédente » de React) plutôt qu'un `setState` dans un effet.
  const [wasDesktop, setWasDesktop] = useState(isDesktop)
  if (isDesktop !== wasDesktop) {
    setWasDesktop(isDesktop)
    if (isDesktop) setMenuOpen(false)
  }

  /**
   * Ancres de navigation — même ordre que les sections rendues par `HomePage`.
   * #793 : dérivées de `LANDING_NAV_ANCHORS` (`landing-nav.ts`), source partagée
   * avec le panneau burger et le harnais E2E.
   */
  const navLinks = LANDING_NAV_ANCHORS.map((anchor) => ({
    anchor,
    href: `#${anchor}`,
    label: t(LANDING_NAV_LABEL_KEYS[anchor]),
  }))

  /**
   * #614 (correctif de review) — hauteur RÉELLE de la barre collante, publiée sur
   * `<html>` en `--landing-bar-height` pour le `scroll-padding-top` des ancres
   * (`landing.css`). La barre n'a qu'un PLANCHER (`--landing-bar-min-height`, 93 px) :
   * sous agrandissement du texte elle grandit, et un décalage figé ferait passer le
   * titre de section sous la barre. Retirée au démontage (autres pages).
   */
  const barRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const bar = barRef.current
    if (!bar || typeof ResizeObserver === 'undefined') return
    const root = document.documentElement
    const sync = () =>
      root.style.setProperty('--landing-bar-height', `${bar.getBoundingClientRect().height}px`)
    sync()
    const observer = new ResizeObserver(sync)
    observer.observe(bar)
    return () => {
      observer.disconnect()
      root.style.removeProperty('--landing-bar-height')
    }
  }, [])

  return (
    <>
      {/* #614 — BARRE COLLANTE PLEINE LARGEUR (`.landing-sticky-bar`, `landing.css`).
          Fond opaque `bg` et filet bas sur toute la fenêtre ; le `<header>` qu'elle
          contient reste plafonné à 1340 px (`container-landing`, #616). Hauteur
          PLANCHER (`--landing-bar-min-height` = 92 px + 1 px de filet), hauteur
          réelle publiée pour le `scroll-padding-top` (effet ci-dessus). Le header,
          item étiré de la barre `flex`, remplit le plancher et centre son contenu
          — l'ancien `py-6` donnait 92 px sous `lg` et 90 au-dessus ; la barre
          vaut 93 px à TOUTES les largeurs tant que le texte tient (+2 px
          au-dessus de `lg`, contenu recentré), et grandit au-delà. `py-2` :
          marge du texte agrandi contre les bords de la barre.
          Garde-fou : `e2e/sprint-104-landing-sticky-nav.spec.ts`.

          #799 (WCAG 1.4.4) — `flex-wrap` + `gap-x-2 gap-y-2` sur le `<header>`. À
          texte ×2 (tokens `--text-*` doublés), les blocs ne tiennent plus sur une
          ligne : logo 244 px + CTA 194–219 px + burger 44 px pour 343 px utiles à
          375 px (+129 px en `fr`, +154 en `de`), et le groupe droit (534 px) poussait
          le document à 1054 px à 1024 px en `de`. Ils passent désormais à la ligne
          (la barre grandit, sa hauteur réelle est publiée par l'effet ci-dessus).
          Au texte nominal RIEN NE BOUGE : `justify-between` répartit la même place
          libre quel que soit `gap-x`, et le retour à la ligne ne se déclenche que
          si l'écart tombe sous 8 px — sous le plancher `MIN_GAP_PX` (10 px) de
          `landing-header-logo.spec.ts`, qui rougirait de toute façon.
          Garde-fou : `e2e/sprint-115-landing-text-200.spec.ts`. */}
      <div
        ref={barRef}
        data-testid="landing-header-bar"
        className="landing-sticky-bar bg-bg border-rule border-b"
      >
        <header className="container-landing flex flex-wrap items-center justify-between gap-x-2 gap-y-2 py-2">
          <div className="flex items-center">
            {/* #381 — ÉCHELLE ET RETOUR À LA LIGNE DU LOGO, PALIER UNIQUE.
            `text-md` (21 px) puis `text-lg` (27 px) à partir de `sm`, et
            `whitespace-nowrap` à TOUTES les largeurs. Ni `md:text-3xl` ni
            `md:whitespace-normal` : le wordmark ne se coupe plus jamais.
            Justification chiffrée dans le bloc JSDoc du composant. */}
            <div className="text-accent text-md font-bold whitespace-nowrap sm:text-lg">
              Ma Timeline
            </div>
          </div>

          {/* #614 — TRAITEMENT DU SPEC : mono capitales espacées (`.mt-nav-label`, la
          classe DS des libellés de nav, #575 — elle ne pose ni couleur, ni taille,
          ni graisse : `text-2xs` = 13 px comme `AppShell`, couleur de la nav), et
          liens SÉPARÉS PAR UN FILET vertical 1 px (`border-rule`) posé sur tout
          lien qui en suit un autre. Avec UNE seule ancre (état depuis le S103),
          aucun filet inter-liens n'est peint — la règle vaut pour N liens et ne
          coûte rien à N = 1. Le filet qui sépare les liens du groupe
          langue/thème/CTA est porté par ce groupe (`lg:border-l`, plus bas). */}
          <nav className="text-ink-muted [&>a+a]:border-rule hidden items-center gap-4 lg:flex [&>a+a]:border-l [&>a+a]:pl-4">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="nav-link mt-nav-label text-2xs hover:text-accent transition duration-200"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* #614 — `lg:border-l` : filet vertical 1 px entre les liens et le groupe
              langue/thème/CTA (« liens … séparés par filet + langue + thème + CTA »).
              `lg:` UNIQUEMENT : sous `lg` la nav est masquée, il ne séparerait rien,
              et le budget de largeur mobile (marge de 13 px en `de` à 320 px, cf.
              plus bas) reste STRICTEMENT inchangé. Coût à `lg` : 17 px (filet +
              `pl-4`), soit −8,5 px sur chacun des deux écarts du `justify-between`.
              Relevé du budget APRÈS ce filet : tableau « RELEVÉ ACTUEL » du bloc
              #642 ci-dessous. */}
          <div className="lg:border-rule max-xs:gap-1 flex items-center gap-2 lg:gap-4 lg:border-l lg:pl-4">
            {/* Bascule dans `LandingMobileMenu` sous `lg` — cf. #334, seuil remonté par #347. */}
            <div className="hidden items-center gap-4 lg:flex">
              {/* #642 (DEC-S82-009) — BASCULE DE THÈME HORS CONNEXION.
              Elle vit dans le groupe `hidden lg:flex`, donc elle n'existe qu'à
              partir de 1024 px : les paliers 320–1023 px, où le budget de
              largeur du header est compté au pixel (marge de 13 px en `de` à
              320 px, cf. le pavé du CTA plus bas), sont STRICTEMENT INCHANGÉS —
              c'est `LandingMobileMenu` qui porte la bascule sous `lg`.

              Le couple langue+thème est resserré à `gap-1` au lieu du `gap-4`
              du groupe. Raison chiffrée : le header est `justify-between` avec
              TROIS items (logo, nav, groupe droit), donc tout élargissement du
              groupe se répartit à parts égales sur les deux écarts mesurés par
              `e2e/landing-header-logo.spec.ts` (`gapToNextPx`, plancher 24 px
              au-delà de 768 px). Relevé jammy de #381 à 1024 px : `fr` 58,5 px
              (pire cas), `es` 72, `de` 82, `en` 146,5. Avec `gap-1` on ajoute
              36 + 4 = 40 px, soit −20 px par écart ; avec `gap-4` (52 px, −26)
              le pire cas n'aurait plus que ~8 px de réserve.

              #800 : la gouttière passe de 16 à 40 px dès `md` (`container-landing`),
              soit 48 px de moins de large utile à 1024 px. Les deux écarts
              logo/nav et nav/groupe droit perdent chacun environ 24 px (estimation
              par le calcul, non mesurée : le relevé ci-dessous date d'avant #800).
              Le pire cas garde une très large réserve sur le plancher de 24 px.

              ⚠ Les chiffres de #381 et de #642 ci-dessus datent d'une nav à TROIS
              ancres (témoignages et fonctionnalités retirées au S103) : ils
              expliquent le choix de `gap-1`, ils ne décrivent PLUS le code.

              RELEVÉ (#614, review S104, avant #800), 1024 px — nav à UNE ancre en mono
              capitales, filet `lg:border-l` du groupe compris. Plateforme :
              macOS, Chromium Playwright sur `next dev` — PAS l'image jammy : les
              métriques de police d'Ubuntu diffèrent (PIT-S52-001), seul l'ORDRE
              des locales se transpose. La CI Linux tranche via
              `e2e/landing-header-logo.spec.ts` (plancher 24 px) :

                locale | marge logo→nav | nav   | groupe droit | débordement
                de     | 164,6          | 145,1 | 362,5        | 0
                fr     | 167,6          | 145,9 | 355,8        | 0
                es     | 172,3          | 111,5 | 380,5        | 0
                en     | 221,0          | 103,0 | 291,8        | 0

              `de` est le pire cas, à ~140 px au-dessus du plancher : le budget
              de largeur n'est plus la contrainte serrée à 1024 px.
              Sous `lg` RIEN NE BOUGE — vérifié à 320 px en `de` : le groupe
              vaut 146,6 px, la bascule a `display:none` héritée du parent, et
              `scrollWidth === clientWidth`. C'est la spec ci-dessus qui tranche
              en CI, aux métriques de police d'Ubuntu. */}
              <div className="flex items-center gap-1">
                <ThemeToggle testId="landing-header-theme-toggle" />
                <LanguageSelector />
              </div>
              <Button
                asChild
                variant="outline"
                className="border-accent text-accent hover:bg-accent hover:text-accent-ink transition-all"
              >
                <Link href={`/${locale}/login`} data-testid="landing-header-cta-login">
                  {t('common.login.title')}
                </Link>
              </Button>
            </div>

            {/* CTA primaire : reste visible à toutes les largeurs. `h-11` = 44 px de cible
            tactile sous `lg` (donc aussi sur le palier tablette, où l'on touche encore),
            `lg:h-9` restaure la hauteur desktop d'origine.

            #347 (suivi) — PALIER PETIT TÉLÉPHONE, `max-xs:` (token `--breakpoint-xs`, 360 px,
            #643). À 320 px le header
            n'a que 288 px utiles (gouttière de 16 px de part et d'autre, portée par
            `container-landing`, #800 : 40 px dès `md`) et empile trois blocs
            INCOMPRESSIBLES : logo 122 px (`whitespace-nowrap`, #334), ce CTA, `gap-2`
            et le burger 44 px. Mesuré au navigateur Linux (image Playwright jammy,
            polices de la CI) au HEAD 13704ed, largeur du CTA par locale :

              locale | CTA | total requis | dispo | bord droit du groupe
              en     |  92 | 266          | 288   | 304  (marge 16 px)
              fr     | 117 | 291          | 288   | 307  (marge 13 px)
              es     | 126 | 300          | 288   | 316  (marge  4 px)
              de     | 131 | 305          | 288   | 321  -> DÉBORDE de 1 px

            ⚠ Ce défaut est ANTÉRIEUR à #347 : mesuré identique sur `origin/dev`
            (a2d8e8e, seuil encore `md`) dans le même conteneur. Il ne se voyait pas
            parce que l'assertion de #334 ne tournait qu'à 375 px, et parce que les
            métriques de police de macOS rendent « Registrieren » assez étroit pour
            tenir — c'est Ubuntu qui fait basculer. Ne PAS mesurer ce palier sur macOS.

            Corriger `de` seul aurait laissé `es` à 4 px du même échec. On reprend donc
            les métriques HORIZONTALES resserrées de la taille `sm` du DS (`text-xs`
            et un rembourrage horizontal réduit, cf. `button.tsx`) sans sa hauteur
            `h-8` : `h-11` reste, la cible tactile de 44 px exigée par #334 est
            préservée. Aucun `matchMedia` ne double ce seuil (contrairement à `lg`) :
            il est purement CSS, rien à resynchroniser côté JS.

            #423 (Sprint 63) — LE REMBOURRAGE PASSE DE `px-3` À `px-2` À CE PALIER.
            #347 avait rendu la marge POSITIVE ; elle restait à 5 px en `de`, sous le
            plancher « deux chiffres » de PIT-S52-001. Des trois blocs du header à
            320 px, deux sont INTOUCHABLES : le wordmark (échelle figée à 21 px par
            `e2e/landing-header-logo.spec.ts`, cf. #381) et le burger (44 px de cible
            tactile, #334). Le rembourrage horizontal du CTA est donc le SEUL degré de
            liberté restant — `gap-1` est déjà au minimum utile. 8 px récupérés, dans
            les 4 locales à la fois.

            ── RELEVÉ APRÈS CORRECTIF #423 — 320 px, image `mcr.microsoft.com/
            playwright:v1.61.1-jammy`, mesuré le 2026-08-31 sur `sprint/63`
            (`--workers=1`, serveur `next dev` de l'hôte) :

              locale | logo | groupe droit | requis | dispo | MARGE | bord droit
              en     | 122  | 118          | 240    | 288   |  48   | 304
              fr     | 122  | 140          | 262    | 288   |  26   | 304
              es     | 122  | 148          | 270    | 288   |  18   | 304
              de     | 122  | 153          | 275    | 288   |  13   | 304

            ⚠ UN SEUL CHIFFRE DE MARGE, ET IL VAUT 13 px (`de`, pire cas). Le header
            est `justify-between` et la `nav` est en `display:none` sous `lg` : il n'y
            a que DEUX flex items, donc « marge restante dans la boîte de contenu » et
            « écart entre le logo et le groupe droit » sont LA MÊME GRANDEUR — 13 px,
            pas deux valeurs. Ce bloc a successivement annoncé « 23 px » (PR #374),
            « 7 px » puis « 5 px » (addendum #381) : trois chiffres pour une seule
            mesure, dont deux périmés. Ne PAS réintroduire de second chiffre : si le
            layout change, on remesure et on REMPLACE ce tableau, on ne le double pas.
            Le bord droit du groupe est à 304 px pour 320 de viewport dans les
            4 locales, soit 16 px avant le bord de l'écran, et
            `documentElement.scrollWidth === clientWidth === 320`.

            ⚠ CE PALIER S'ARRÊTE À 359 px, PAS À 360. Tailwind v4 compile
            `max-xs:` en `width < 360px`, donc à 360 px le CTA a déjà repris ses
            métriques pleines : le groupe passe de 153 à 183 px en `de` et la marge
            retombe de 52 px (à 359) à 23 px (à 360). C'est le SECOND creux local de
            la plage mobile, et il reste au-dessus du plancher. Mesuré dans la même
            image : `de` vaut 13 px à 320, 33 à 340, 52 à 359, 23 à 360, 24 à 361,
            38 à 375, 53 à 390 — le pire cas de toute la plage est donc bien 320 px.
            Aucun débordement (`scrollWidth === clientWidth`) sur aucune de ces
            largeurs, dans les 4 locales.

            Garde-fou : `MIN_GAP_PX` de `e2e/landing-header-logo.spec.ts` vaut 10 px
            sous 768 px depuis #423 — c'est lui qui matérialise PIT-S52-001. Il a été
            vu ROUGE sur ce fichier avant correctif (`de` : « mesuré 5px, plancher
            10px »), et il n'a jamais rougi à 375/390 px.

            #381 — CE BLOC RESTE EXACT pour les paliers concernés : le correctif de
            #381 ne touche que >= `sm` (640 px), à 320 px le logo était et reste à
            `text-md` (21 px, boîte 122 px). */}
            {/* #801 — ÉCART VOULU avec `cta-lg` (gabarit large du bloc principal et du
            bandeau final) : ce bouton reste compact. 44 px de haut sous 1024 px (cible
            tactile), 36 px au-dessus, marges réduites sous 360 px pour tenir dans 320 px
            en allemand (13 px de marge). Le gabarit large le ferait déborder.
            Les gabarits compacts du DS ne conviennent pas non plus (`ds/components/core.css`) :
            `.mt-btn--sm` (marges 12 px, texte 12 px) et `.mt-btn--md` (16 px, 13 px) laissent
            une hauteur de contenu de 26 et 33 px (interligne 1, bordure 1 px), sous la cible
            tactile de 44 px, et leurs marges dépassent les 8 px de `max-xs:px-2` : en allemand
            à 320 px, `sm` retire 8 px aux 13 px de marge (reste 5 px) et `md` davantage. Ils
            supposent aussi la base `.mt-btn` (hors layer), qui écraserait les couleurs de
            ce bouton. Verrouillé par `HeaderSection.test.tsx`. */}
            <Button
              asChild
              className="bg-accent hover:bg-accent-hover text-accent-ink max-xs:px-2 max-xs:text-xs h-11 transition-all lg:h-9"
            >
              <Link href={`/${locale}/register`} data-testid="landing-header-cta-register">
                {t('common.landing.buttons.register')}
              </Link>
            </Button>

            {/* `aria-controls` n'est posé QUE si la cible existe : le panneau n'est
            pas rendu à l'état fermé (`if (!open) return null`), et un idref
            pendant est une référence invalide pour les technologies d'assistance. */}
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-expanded={menuOpen}
              aria-controls={menuOpen ? 'landing-header-menu' : undefined}
              aria-label={t('common.landing.navigation.menuOpen')}
              data-testid="landing-header-menu-toggle"
              className="text-ink-muted border-rule-emphasis hover:bg-accent-soft flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border transition-colors duration-200 lg:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>
      </div>

      {/* #614 — le panneau burger est rendu HORS de la barre collante. La barre
          porte un `z-index` (`--z-sticky`) et crée donc un contexte d'empilement :
          monté dedans, l'overlay (`z-40`) et le panneau (`z-50`) n'auraient été
          comparés au reste de la page qu'au palier de la barre. Frère de la barre,
          ils restent dans le contexte racine, AU-DESSUS d'elle. */}
      <LandingMobileMenu open={menuOpen} onClose={closeMenu} locale={locale} navLinks={navLinks} />
    </>
  )
}
