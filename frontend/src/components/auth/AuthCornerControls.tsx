import { LanguageSelector } from '@/components/ui/language-selector'
import { ThemeToggle } from '@/components/ui/theme-toggle'

/**
 * Coin haut-droit des 4 pages d'auth (connexion, inscription, mot de passe
 * oublié, réinitialisation) : bascule de thème puis choix de langue.
 *
 * #642 (DEC-S82-009) — deux boutons à icône seule de 36 px, `gap-1` : le bloc
 * fait 76 px de large dans un coin libre, sans croiser la carte
 * (`auth-form-card`). `e2e/sprint-77-theme-visual.spec.ts` capture la CARTE,
 * pas ce coin.
 *
 * #656 — ce conteneur est `absolute` : la racine `relative` de CHAQUE PAGE
 * n'est pas décorative et doit y rester. Sans elle, le bloc conteneur est le
 * BLOC CONTENEUR INITIAL : le coin restait ancré à y=16 alors que
 * `OfflineBanner` (`sticky`, DANS le flux, 32 px) poussait la page à y=32, et
 * 16 px du visuel (20 px de la cible tactile 44 px) passaient sous la bannière.
 * Ancré à la PAGE, le coin suit la poussée : y=48 bannière affichée, y=16
 * sans. Mesuré par `e2e/sprint-96-auth-banner-overlap.spec.ts` (boîtes +
 * `elementFromPoint`) : les captures de `sprint-77` MASQUENT la bannière.
 * La bascule doit rester enfant direct de ce conteneur : les tests e2e de la
 * bannière la visent ainsi.
 */
export function AuthCornerControls() {
  return (
    <div
      data-testid="auth-corner-controls"
      className="absolute top-4 right-4 flex items-center gap-1"
    >
      <ThemeToggle testId="auth-theme-toggle" />
      <LanguageSelector />
    </div>
  )
}
