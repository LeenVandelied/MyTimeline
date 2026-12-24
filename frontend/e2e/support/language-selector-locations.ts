/**
 * #419 — Emplacements du sélecteur de langue dont le focus clavier est mesuré.
 *
 * Sans dépendance à Playwright : lu par `e2e/sprint-419-focus-surfaces.spec.ts` (qui
 * mesure chaque emplacement) et par `src/components/ui/language-selector.mounts.test.ts`
 * (qui rougit quand le code en monte un de plus).
 *
 * `component` monte `<LanguageSelector>` ; `route` est le fichier de `app/` qui l'affiche.
 * Les deux comptent : le coin d'authentification est un seul composant pour quatre écrans.
 * Chemins relatifs à `frontend/`, séparateur `/`.
 */
export interface SelectorLocation {
  label: string
  component: string
  route: string
}

const AUTH_CORNER = 'src/components/auth/AuthCornerControls.tsx'

export const MEASURED_SELECTOR_LOCATIONS = {
  register: {
    label: 'inscription',
    component: AUTH_CORNER,
    route: 'app/[locale]/register/page.tsx',
  },
  forgotPassword: {
    label: 'mot de passe oublié',
    component: AUTH_CORNER,
    route: 'app/[locale]/forgot-password/page.tsx',
  },
  resetPassword: {
    label: 'réinitialisation',
    component: AUTH_CORNER,
    route: 'app/[locale]/reset-password/page.tsx',
  },
  landingHeader: {
    label: "en-tête de l'accueil",
    component: 'src/components/landing/HeaderSection.tsx',
    route: 'app/[locale]/page.tsx',
  },
  landingMenu: {
    label: "menu mobile de l'accueil",
    component: 'src/components/landing/LandingMobileMenu.tsx',
    route: 'app/[locale]/page.tsx',
  },
  sidebar: {
    label: "barre latérale de l'application",
    component: 'src/components/layout/AppShell.tsx',
    route: 'app/[locale]/(app)/layout.tsx',
  },
  dashboardDrawer: {
    label: 'tiroir mobile du tableau de bord',
    component: 'src/components/dashboard/MobileDrawer.tsx',
    route: 'app/[locale]/(app)/dashboard/page.tsx',
  },
} as const satisfies Record<string, SelectorLocation>

export type SelectorLocationId = keyof typeof MEASURED_SELECTOR_LOCATIONS

/** Emplacements que la spec #419 ne mesure pas, chacun avec sa raison. */
export const PREVIOUSLY_MEASURED_LOCATIONS: ReadonlyArray<SelectorLocation & { reason: string }> = [
  {
    label: 'connexion',
    component: AUTH_CORNER,
    route: 'app/[locale]/login/page.tsx',
    reason: 'mesurée au sprint 58, avec le même composant que les trois autres écrans du coin',
  },
]
