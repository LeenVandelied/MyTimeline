/**
 * #419 — Emplacements du sélecteur de langue dont le focus clavier est mesuré.
 *
 * Sans dépendance à Playwright : lu par `e2e/sprint-419-focus-surfaces.spec.ts` (qui
 * mesure chaque emplacement) et par `src/components/ui/language-selector.mounts.test.ts`
 * (qui rougit quand le code en monte un de plus).
 *
 * `component` monte `<LanguageSelector>` ; `mountedBy` monte ce composant. Les deux
 * comptent : le coin d'authentification est un seul composant pour quatre écrans.
 * Chemins relatifs à `frontend/`, séparateur `/`.
 */
export interface SelectorLocation {
  label: string
  component: string
  mountedBy: string
}

const AUTH_CORNER = 'src/components/auth/AuthCornerControls.tsx'

export const MEASURED_SELECTOR_LOCATIONS = {
  register: {
    label: 'inscription',
    component: AUTH_CORNER,
    mountedBy: 'app/[locale]/register/page.tsx',
  },
  forgotPassword: {
    label: 'mot de passe oublié',
    component: AUTH_CORNER,
    mountedBy: 'app/[locale]/forgot-password/page.tsx',
  },
  resetPassword: {
    label: 'réinitialisation',
    component: AUTH_CORNER,
    mountedBy: 'app/[locale]/reset-password/page.tsx',
  },
  landingHeader: {
    label: "en-tête de l'accueil",
    component: 'src/components/landing/HeaderSection.tsx',
    mountedBy: 'src/components/pages/HomePage.tsx',
  },
  landingMenu: {
    label: "menu mobile de l'accueil",
    component: 'src/components/landing/LandingMobileMenu.tsx',
    mountedBy: 'src/components/landing/HeaderSection.tsx',
  },
  sidebar: {
    label: "barre latérale de l'application",
    component: 'src/components/layout/AppShell.tsx',
    mountedBy: 'app/[locale]/(app)/layout.tsx',
  },
  dashboardDrawer: {
    label: 'tiroir mobile du tableau de bord',
    component: 'src/components/dashboard/MobileDrawer.tsx',
    mountedBy: 'app/[locale]/(app)/dashboard/page.tsx',
  },
} as const satisfies Record<string, SelectorLocation>

export type SelectorLocationId = keyof typeof MEASURED_SELECTOR_LOCATIONS

/** Connexion : mesurée une fois au sprint 58, hors de la spec #419. */
export const PREVIOUSLY_MEASURED_LOCATIONS: readonly SelectorLocation[] = [
  { label: 'connexion', component: AUTH_CORNER, mountedBy: 'app/[locale]/login/page.tsx' },
]
