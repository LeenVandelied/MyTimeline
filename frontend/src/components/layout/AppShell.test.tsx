import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import React from 'react'
import { AppShell } from './AppShell'
import {
  toCreateEventPrefill,
  useOpenCreateEvent,
  type CreateEventOptions,
  type OpenCreateEvent,
} from './CreateEventContext'

/**
 * #210 — Tests du shell applicatif (jsdom). next-intl / next-themes / navigation /
 * auth mockés → assertions locale-agnostiques (clés `ns.key`). Couvre : nav
 * persistante (3 items + a11y `aria-label`/`aria-current`), lien actif dérivé du
 * pathname, sélecteurs intégrés (langue / thème / réglages / profil / logout),
 * overlay Nouvel événement (Dialog), et palier responsive #298 (sidebar `md`-gated,
 * libellés `lg`-gated, aucune duplication de CompactRail/MobileDrawer). Contrats
 * `data-testid` E2E.
 */
let mockPathname = '/fr/dashboard'
const push = vi.fn()
vi.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({ push, replace: vi.fn(), prefetch: vi.fn(), refresh: vi.fn() }),
}))

vi.mock('next-intl', () => ({
  useTranslations: (namespace?: string) => (key: string) =>
    namespace ? `${namespace}.${key}` : key,
  useLocale: () => 'fr',
}))

const setTheme = vi.fn()
let mockResolvedTheme = 'light'
vi.mock('next-themes', () => ({
  useTheme: () => ({ resolvedTheme: mockResolvedTheme, setTheme }),
}))

// #300 — le drawer réel monte TanStack Query + AuthContext + le formulaire complet ;
// hors périmètre de ce fichier (couvert par NewEventDrawer.test.tsx). Le mock respecte
// le contrat de props (`open` / `onClose`) pour verrouiller le câblage du shell.
// Le mock trace mount/unmount : le shell DOIT démonter le drawer à la fermeture (c'est
// ce démontage qui purge l'état interne — revue PR #313). Un mock qui se contenterait de
// rendre `null` ne distinguerait pas « démonté » de « monté mais invisible ».
const drawerLifecycle = vi.hoisted(() => vi.fn())
vi.mock('@/components/events/NewEventDrawer', () => ({
  NewEventDrawer: ({
    open,
    onClose,
    initialProductId,
  }: {
    open: boolean
    onClose: () => void
    initialProductId?: string
  }) => {
    React.useEffect(() => {
      drawerLifecycle('mount')
      return () => drawerLifecycle('unmount')
    }, [])
    // #605 — le prérempli reçu est exposé tel quel (`typeof` compris) : un objet
    // événement transmis par erreur s'y lirait « object », jamais « string ».
    return open ? (
      <div
        data-testid="shell-new-event-drawer"
        data-initial-product-id={typeof initialProductId === 'string' ? initialProductId : ''}
        data-initial-product-type={typeof initialProductId}
      >
        <button type="button" data-testid="mock-drawer-close" onClick={onClose}>
          close
        </button>
      </div>
    ) : null
  },
}))

const logout = vi.fn().mockResolvedValue(undefined)
const mockUser = {
  id: 'u1',
  name: 'Jane Doe',
  username: 'jane',
  email: 'jane@example.com',
  role: 'USER',
  avatarUrl: null,
}
// #210 — état d'auth mutable : le shell porte désormais sa propre garde
// (`useAuthGuard`, qui lit ce même mock). Permet de couvrir les cas anonyme
// (spinner + redirection) et restauration de session (spinner).
let mockAuthUser: typeof mockUser | null = mockUser
let mockAuthLoading = false
vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    user: mockAuthUser,
    logout,
    loading: mockAuthLoading,
    login: vi.fn(),
    register: vi.fn(),
    refreshUser: vi.fn(),
  }),
}))

const renderShell = () =>
  render(
    <AppShell>
      <div data-testid="child-content">Contenu écran</div>
    </AppShell>,
  )

// Réinitialise l'état d'auth mutable + les spies avant chaque test (défaut : connecté).
beforeEach(() => {
  mockAuthUser = mockUser
  mockAuthLoading = false
  push.mockClear()
})

describe('AppShell — nav persistante', () => {
  beforeEach(() => {
    mockPathname = '/fr/dashboard'
    mockResolvedTheme = 'light'
    push.mockClear()
    setTheme.mockClear()
    logout.mockClear()
  })

  it('rend la sidebar avec la marque, le bouton Nouvel événement et 3 liens de nav', () => {
    renderShell()
    expect(screen.getByTestId('shell-sidebar')).toBeInTheDocument()
    expect(screen.getByTestId('shell-sidebar-new-event-button')).toBeInTheDocument()
    expect(screen.getByTestId('shell-sidebar-nav-link-dashboard')).toBeInTheDocument()
    expect(screen.getByTestId('shell-sidebar-nav-link-timeline')).toBeInTheDocument()
    expect(screen.getByTestId('shell-sidebar-nav-link-products')).toBeInTheDocument()
  })

  it('expose une nav étiquetée (aria-label) — a11y', () => {
    renderShell()
    expect(screen.getByRole('navigation', { name: 'shell.nav.aria' })).toBeInTheDocument()
  })

  it('rend le contenu enfant dans le main', () => {
    renderShell()
    expect(screen.getByTestId('shell-main')).toContainElement(screen.getByTestId('child-content'))
  })
})

describe('AppShell — lien actif', () => {
  beforeEach(() => {
    mockResolvedTheme = 'light'
  })

  it('marque le lien du segment courant avec aria-current="page"', () => {
    mockPathname = '/fr/dashboard'
    renderShell()
    expect(screen.getByTestId('shell-sidebar-nav-link-dashboard')).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.getByTestId('shell-sidebar-nav-link-products')).not.toHaveAttribute(
      'aria-current',
    )
    expect(screen.getByTestId('shell-sidebar-nav-link-timeline')).not.toHaveAttribute(
      'aria-current',
    )
  })

  it('bascule l’état actif selon le pathname (sous-route incluse)', () => {
    mockPathname = '/fr/products/abc'
    renderShell()
    expect(screen.getByTestId('shell-sidebar-nav-link-products')).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.getByTestId('shell-sidebar-nav-link-dashboard')).not.toHaveAttribute(
      'aria-current',
    )
  })

  // #301 — L'écran frise réel remplace le placeholder sous `/timeline` ; le lien
  // de nav « Timeline » doit être actif sur ce segment (critère d'acceptation).
  it('marque le lien Timeline actif sur le segment /timeline', () => {
    mockPathname = '/fr/timeline'
    renderShell()
    expect(screen.getByTestId('shell-sidebar-nav-link-timeline')).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.getByTestId('shell-sidebar-nav-link-dashboard')).not.toHaveAttribute(
      'aria-current',
    )
    expect(screen.getByTestId('shell-sidebar-nav-link-products')).not.toHaveAttribute(
      'aria-current',
    )
  })

  // #578 — la référence est la MAQUETTE, pas `SettingsShell` : pilule graphite
  // pleine (`bg-primary` + encre `primary-ink`). L'ancienne version de ce test
  // asserait `bg-accent-soft text-accent`, c'est-à-dire le précédent interne
  // recopié depuis `SettingsShell` (#86) — il figeait l'écart au lieu de le voir.
  it('peint le lien actif en pilule graphite pleine (maquette #578, pas .is-active)', () => {
    mockPathname = '/fr/dashboard'
    renderShell()
    const active = screen.getByTestId('shell-sidebar-nav-link-dashboard')
    expect(active.className).toContain('bg-primary')
    expect(active.className).toContain('text-primary-ink')
    // Les deux moitiés de l'ancien couple doivent avoir disparu ENSEMBLE : n'en
    // retirer qu'une laisserait une encre bleue sur pilule graphite (cf. la
    // famille de défauts `hover:bg-*` / `hover:text-*` de `ui/button.tsx`).
    expect(active.className).not.toContain('bg-accent-soft')
    expect(active.className).not.toContain('text-accent')
    expect(active.className).not.toContain('is-active')
  })

  // #578 — les deux couleurs étaient INVERSÉES par rapport à la maquette : le CTA
  // portait le graphite (`bg-primary`, défaut du `Button`) et la nav le bleu.
  it('peint le CTA « Nouvel événement » en bleu accent', () => {
    mockPathname = '/fr/dashboard'
    renderShell()
    const cta = screen.getByTestId('shell-sidebar-new-event-button')
    expect(cta.className).toContain('bg-accent')
    expect(cta.className).toContain('text-accent-ink')
    expect(cta.className).toContain('hover:bg-accent-hover')
    // `cn()` = tailwind-merge : le `bg-primary` du variant `default` doit être
    // ÉVINCÉ, pas simplement suivi d'une seconde classe de fond.
    expect(cta.className).not.toContain('bg-primary')
  })
})

// #575 (DEC-S84-002) — libellés de nav en mono capitales espacées (maquette
// `App.dc.html`). Chaîne de classes, pas rendu : jsdom n'applique aucune feuille.
// Le contrat CSS de `.mt-nav-label` est verrouillé par
// `styles/__tests__/nav-label-class.test.ts`.
describe('AppShell — libellés de nav (#575)', () => {
  beforeEach(() => {
    mockResolvedTheme = 'light'
  })

  it('chaque libellé de nav porte `.mt-nav-label` + `text-2xs`, et reste le 1er span du lien', () => {
    mockPathname = '/fr/dashboard'
    renderShell()
    for (const id of ['dashboard', 'timeline', 'products']) {
      const link = screen.getByTestId(`shell-sidebar-nav-link-${id}`)
      // `e2e/sprint-73-tablet-sidebar.spec.ts:144` cible `locator('span').first()`.
      const label = link.querySelector('span')
      expect(label?.textContent).toBe(`shell.nav.${id}`)
      expect(label?.className).toContain('mt-nav-label')
      expect(label?.className).toContain('text-2xs')
      // Le palier icon-only (#298) est conservé.
      expect(label?.className).toContain('hidden')
      expect(label?.className).toContain('lg:inline')
    }
  })

  // #663 — le lien Réglages du pied suit le style des liens de la nav.
  it('the settings footer link label carries the nav label style like the nav links', () => {
    mockPathname = '/fr/dashboard'
    renderShell()
    const link = screen.getByTestId('shell-sidebar-settings-link')
    // Le libellé est le 1er `span` (l'icône est un SVG).
    const label = link.querySelector('span')
    expect(label?.textContent).toBe('shell.settings')
    expect(label?.className).toContain('mt-nav-label')
    expect(label?.className).toContain('text-2xs')
    // Le palier icon-only (#298) est conservé.
    expect(label?.className).toContain('hidden')
    expect(label?.className).toContain('lg:inline')
  })

  it('le libellé ne porte AUCUNE couleur : l’encre de la pilule active reste celle du lien', () => {
    mockPathname = '/fr/dashboard'
    renderShell()
    const active = screen.getByTestId('shell-sidebar-nav-link-dashboard')
    const label = active.querySelector('span')
    expect(active.className).toContain('text-primary-ink')
    // Ni utilitaire de couleur, ni `.mt-eyebrow` (dont la couleur HORS layer
    // battrait `text-primary-ink` hérité — contraste de la pilule détruit).
    expect(label?.className).not.toMatch(/\btext-(ink|primary|accent)/)
    expect(label?.className).not.toContain('mt-eyebrow')
  })
})

describe('AppShell — sélecteurs intégrés', () => {
  beforeEach(() => {
    mockResolvedTheme = 'light'
    push.mockClear()
    setTheme.mockClear()
    logout.mockClear()
  })

  it('intègre langue, thème, réglages, profil et déconnexion', () => {
    renderShell()
    expect(screen.getByTestId('shell-sidebar-theme-toggle')).toBeInTheDocument()
    expect(screen.getByTestId('shell-sidebar-settings-link')).toBeInTheDocument()
    expect(screen.getByTestId('shell-sidebar-avatar')).toBeInTheDocument()
    expect(screen.getByTestId('shell-sidebar-logout')).toBeInTheDocument()
  })

  it('l’avatar profil est carré (rounded-sm, jamais rounded-full)', () => {
    renderShell()
    const avatar = screen.getByTestId('shell-sidebar-avatar')
    expect(avatar.className).toContain('rounded-sm')
    expect(avatar.className).not.toContain('mt-avatar--round')
  })

  it('le toggle de thème appelle setTheme("dark") en mode clair', () => {
    renderShell()
    const toggle = screen.getByTestId('shell-sidebar-theme-toggle')
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(toggle)
    expect(setTheme).toHaveBeenCalledWith('dark')
  })

  // #655 — le shell monte la bascule UNIQUE (`ui/theme-toggle.tsx`, gabarit
  // `square`) : carré 44×44 inchangé, nom accessible lu dans `common`.
  it('#655 — la bascule du shell garde son carré 44×44 et annonce la destination', () => {
    mockResolvedTheme = 'dark'
    renderShell()
    const toggle = screen.getByTestId('shell-sidebar-theme-toggle')
    expect(toggle.className).toContain('h-11')
    expect(toggle.className).toContain('w-11')
    expect(toggle).toHaveAttribute('aria-label', 'common.theme.toLight')
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(toggle)
    expect(setTheme).toHaveBeenCalledWith('light')
  })

  it('la déconnexion appelle logout puis redirige vers /login localisé', async () => {
    renderShell()
    fireEvent.click(screen.getByTestId('shell-sidebar-logout'))
    expect(logout).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(push).toHaveBeenCalledWith('/fr/login'))
  })
})

// #300 — le Dialog placeholder (#210) est remplacé par le drawer de création réel.
// `NewEventDrawer` est mocké : son comportement propre est couvert par
// `NewEventDrawer.test.tsx` ; ici on ne verrouille QUE le câblage du shell
// (ouverture/fermeture pilotées par le bouton de la sidebar).
describe('AppShell — overlay Nouvel événement', () => {
  it('ouvre le drawer de création au clic sur Nouvel événement', async () => {
    mockResolvedTheme = 'light'
    renderShell()
    // Fermé au montage.
    expect(screen.queryByTestId('shell-new-event-drawer')).not.toBeInTheDocument()
    fireEvent.click(screen.getByTestId('shell-sidebar-new-event-button'))
    await waitFor(() => expect(screen.getByTestId('shell-new-event-drawer')).toBeInTheDocument())
  })

  // Non-régression (revue PR #313) : le shell doit DÉMONTER le drawer à la fermeture,
  // pas seulement le rendre invisible. C'est le démontage qui purge l'état interne
  // (produit choisi, erreur produit, état de la mutation) ; sans lui, une erreur de
  // soumission réapparaissait à la réouverture suivante sur un formulaire vierge.
  it('démonte le drawer à la fermeture (purge de son état interne)', async () => {
    mockResolvedTheme = 'light'
    renderShell()
    drawerLifecycle.mockClear()

    fireEvent.click(screen.getByTestId('shell-sidebar-new-event-button'))
    await waitFor(() => expect(screen.getByTestId('shell-new-event-drawer')).toBeInTheDocument())
    expect(drawerLifecycle).toHaveBeenCalledWith('mount')

    fireEvent.click(screen.getByTestId('mock-drawer-close'))
    await waitFor(() => expect(drawerLifecycle).toHaveBeenCalledWith('unmount'))

    // Réouverture = instance NEUVE (donc état vierge), pas la précédente ressuscitée.
    drawerLifecycle.mockClear()
    fireEvent.click(screen.getByTestId('shell-sidebar-new-event-button'))
    await waitFor(() => expect(drawerLifecycle).toHaveBeenCalledWith('mount'))
  })

  it('ne rend plus le Dialog placeholder #210', () => {
    mockResolvedTheme = 'light'
    renderShell()
    fireEvent.click(screen.getByTestId('shell-sidebar-new-event-button'))
    expect(screen.queryByTestId('shell-new-event-dialog')).not.toBeInTheDocument()
  })

  it('referme le drawer via onClose', async () => {
    mockResolvedTheme = 'light'
    renderShell()
    fireEvent.click(screen.getByTestId('shell-sidebar-new-event-button'))
    await waitFor(() => expect(screen.getByTestId('shell-new-event-drawer')).toBeInTheDocument())
    fireEvent.click(screen.getByTestId('mock-drawer-close'))
    await waitFor(() =>
      expect(screen.queryByTestId('shell-new-event-drawer')).not.toBeInTheDocument(),
    )
  })
})

/**
 * #298 — TROIS ÉTATS RESPONSIVE (`< md` masquée / `md`..`lg` icon-only 64px /
 * `>= lg` pleine 248px).
 *
 * CE QUE CE BLOC PROUVE : les CHAÎNES de classes et le fait que les libellés
 * portent bien le gate `lg:`, plus la présence inconditionnelle des noms
 * accessibles (`aria-label`), qui, eux, ne dépendent d'aucun CSS.
 *
 * CE QU'IL NE PROUVE PAS : que la sidebar MESURE 64px entre 768 et 1023 px.
 * jsdom n'applique aucune feuille de style et ne fait aucun layout — asserter
 * `className.contains('md:flex')` verrouille un littéral, pas un rendu (famille
 * [[PIT-S54-002]], cf. [[PAT-S66-001]]). Le seul oracle du critère « sidebar
 * icon-only entre md et lg » est `e2e/sprint-73-tablet-sidebar.spec.ts`, qui
 * exerce les QUATRE bornes du palier (767/768 et 1023/1024) dans un vrai moteur.
 */
describe('AppShell — palier responsive (#298)', () => {
  beforeEach(() => {
    mockResolvedTheme = 'light'
  })

  it('la sidebar est montée dès `md` et porte les deux largeurs tokenisées', () => {
    renderShell()
    const sidebar = screen.getByTestId('shell-sidebar')
    expect(sidebar.className).toContain('hidden')
    // #298 : le palier descend de `lg` à `md` (l'état tablette n'est plus un trou).
    expect(sidebar.className).toContain('md:flex')
    expect(sidebar.className).not.toContain('lg:flex')
    // Les DEUX largeurs viennent de tokens layout-specific (BLOCKING-1 de #210) :
    // aucune valeur arbitraire `w-[64px]` / `w-16` nue.
    expect(sidebar.className).toContain('w-sidebar-collapsed')
    expect(sidebar.className).toContain('lg:w-sidebar')
    expect(sidebar.className).not.toMatch(/w-\[\d+px\]/)
  })

  it('les libellés de nav sont gatés par `lg:` (icon-only entre md et lg)', () => {
    renderShell()
    for (const id of ['dashboard', 'timeline', 'products']) {
      const link = screen.getByTestId(`shell-sidebar-nav-link-${id}`)
      const label = link.querySelector('span')
      expect(label, `le lien ${id} doit porter un <span> de libellé`).not.toBeNull()
      expect(label?.className).toContain('hidden')
      expect(label?.className).toContain('lg:inline')
    }
    // Le libellé du bouton de création suit la même règle.
    const newEventLabel = screen.getByTestId('shell-sidebar-new-event-button').querySelector('span')
    expect(newEventLabel?.className).toContain('hidden')
    expect(newEventLabel?.className).toContain('lg:inline')
    // Le nom du profil aussi (`lg:block`, pas `lg:inline` : `truncate` exige un bloc).
    const profile = screen.getByTestId('shell-sidebar-avatar').parentElement
    const nameSpan = profile?.querySelector('span.truncate')
    expect(nameSpan?.className).toContain('hidden')
    expect(nameSpan?.className).toContain('lg:block')
  })

  it('chaque cible reste identifiable sans libellé visible (aria-label + title)', () => {
    renderShell()
    // Pattern `RailButton` (dashboard/CompactRail.tsx) : nom accessible + tooltip
    // natif, INCONDITIONNELS — ils ne dépendent d'aucune media query, donc cette
    // assertion vaut bien pour l'état replié.
    const targets: [string, string][] = [
      ['shell-sidebar-nav-link-dashboard', 'shell.nav.dashboard'],
      ['shell-sidebar-nav-link-timeline', 'shell.nav.timeline'],
      ['shell-sidebar-nav-link-products', 'shell.nav.products'],
      ['shell-sidebar-settings-link', 'shell.settings'],
      ['shell-sidebar-new-event-button', 'shell.newEvent'],
      ['shell-sidebar-logout', 'shell.logout'],
    ]
    for (const [testid, name] of targets) {
      const el = screen.getByTestId(testid)
      expect(el, `${testid} doit avoir un nom accessible`).toHaveAccessibleName(name)
      expect(el.getAttribute('title'), `${testid} doit porter un title natif`).toBe(name)
    }
    // Le toggle de thème est dynamique (clair/sombre) : nom et title concordent.
    // #655 — libellés lus dans `common.theme` (bascule unique `ui/theme-toggle`),
    // valeurs identiques aux anciennes clés `shell.theme` dans les 4 locales.
    const toggle = screen.getByTestId('shell-sidebar-theme-toggle')
    expect(toggle).toHaveAccessibleName('common.theme.toDark')
    expect(toggle.getAttribute('title')).toBe('common.theme.toDark')
  })

  it('ne duplique pas la nav mobile de l’écran enveloppé', () => {
    renderShell()
    // Le shell ne rend PAS CompactRail / MobileDrawer : la nav < md reste
    // déléguée à l'écran enveloppé (zéro duplication).
    expect(screen.queryByTestId('dashboard-rail')).not.toBeInTheDocument()
    expect(screen.queryByTestId('dashboard-mobile-drawer')).not.toBeInTheDocument()
  })
})

/**
 * #455 — Déclencheur MOBILE de la création d'événement (FAB `md:hidden` depuis #298).
 *
 * CE QUE CE FICHIER PROUVE : le CÂBLAGE. Le bouton existe, porte son contrat
 * (`data-testid`, nom accessible, `aria-haspopup`), et remonte au MÊME état
 * `showCreate` que le bouton desktop — donc un SEUL `NewEventDrawer` monté, et
 * une fermeture qui démonte réellement (compteur mount/unmount du mock).
 *
 * CE QU'IL NE PROUVE PAS, ET NE PEUT PAS PROUVER : la VISIBILITÉ. jsdom
 * n'applique aucune feuille de style et ne fait aucun layout — `lg:hidden` /
 * `hidden md:flex` n'y ont AUCUN effet, les DEUX boutons sont donc dans le DOM
 * quelle que soit la « largeur ». Les assertions de classe ci-dessous
 * verrouillent la CHAÎNE DE CARACTÈRES, pas le rendu (famille [[PIT-S54-002]]).
 * Le seul oracle de « visible et actionnable sous 768 px » est l'E2E
 * `e2e/sprint-66-mobile-create-event.spec.ts`, qui l'exerce dans un vrai moteur
 * aux deux bornes du palier ; `e2e/sprint-73-tablet-sidebar.spec.ts` couvre la
 * bascule du palier lui-même (767/768 et 1023/1024).
 */
describe('AppShell — déclencheur mobile Nouvel événement (#455)', () => {
  beforeEach(() => {
    mockPathname = '/fr/dashboard'
    mockResolvedTheme = 'light'
  })

  it('rend un déclencheur mobile porteur du contrat E2E et de son nom accessible', () => {
    renderShell()
    const fab = screen.getByTestId('shell-mobile-new-event-button')
    expect(fab).toBeInTheDocument()
    expect(fab.tagName).toBe('BUTTON')
    // `type="button"` : le shell n'a pas de <form>, mais un bouton sans type est
    // `submit` par défaut — contrat explicite, aligné sur le bouton desktop.
    expect(fab).toHaveAttribute('type', 'button')
    // Icône seule -> le nom accessible ne peut venir que de l'aria-label (clé i18n
    // EXISTANTE `shell.newEvent`, partagée avec le bouton desktop : aucune clé ajoutée).
    expect(fab).toHaveAccessibleName('shell.newEvent')
    // Annonce l'ouverture d'un dialog (le drawer est `role="dialog" aria-modal`).
    expect(fab).toHaveAttribute('aria-haspopup', 'dialog')
  })

  it('porte les classes du palier et de la spec Designer (chaîne, pas rendu)', () => {
    renderShell()
    const fab = screen.getByTestId('shell-mobile-new-event-button')
    // Miroir EXACT du `hidden … md:flex` de la sidebar (#298 a fait descendre le
    // palier de `lg` à `md`) : exactement un des deux déclencheurs est peint,
    // jamais zéro (le défaut de #455), jamais deux. Si l'un des deux gates
    // changeait sans l'autre, 768..1023 aurait deux boutons ou aucun.
    expect(fab.className).toContain('md:hidden')
    expect(fab.className).not.toContain('lg:hidden')
    // 52x52 (`--space-13`) — au-dessus du minimum tactile WCAG 2.5.5 (44 px).
    // `Button size="icon"` (h-9 w-9 = 36 px) serait SOUS le seuil : d'où le <button> nu.
    expect(fab.className).toContain('h-13')
    expect(fab.className).toContain('w-13')
    // Radius du DS ; le pill est réservé aux switches (`--radius-pill`).
    expect(fab.className).toContain('rounded-xl')
    expect(fab.className).not.toContain('rounded-full')
    // `z-10` = `--z-sticky` (10) < `--z-modal` (70) : l'overlay de la sheet recouvre
    // le bouton pendant la saisie — aucun `aria-hidden` ni démontage nécessaire.
    expect(fab.className).toContain('z-10')
    expect(fab.className).toContain('fixed')
  })

  // #480 — Réserve basse de `shell-main` sous le FAB. Chaîne, pas rendu : le
  // non-recouvrement réel est prouvé par `e2e/sprint-100-fab-clearance.spec.ts`.
  it('réserve un padding bas sur shell-main, sous md seulement, calé par tokens sur le FAB', () => {
    renderShell()
    const main = screen.getByTestId('shell-main')
    const fab = screen.getByTestId('shell-mobile-new-event-button')
    const reserve = main.className.split(/\s+/).filter((c) => c.includes('pb-'))
    // Une SEULE classe de padding bas, et conditionnée au même palier que le FAB
    // (`max-md:` ⇔ `md:hidden`) : un `pb-` nu toucherait le desktop, un `max-lg:`
    // réserverait 768..1023 où le FAB n'est pas peint.
    expect(reserve).toHaveLength(1)
    expect(reserve[0].startsWith('max-md:pb-')).toBe(true)
    expect(fab.className).toContain('md:hidden')
    // Tokens de la géométrie du FAB (hauteur, offset, encoche) + respiration : pas
    // de valeur magique en pixels.
    for (const token of [
      'var(--space-13)',
      'var(--space-6)',
      'var(--space-4)',
      'env(safe-area-inset-bottom)',
    ]) {
      expect(reserve[0]).toContain(token)
    }
    expect(reserve[0]).not.toMatch(/\d+px/)
  })

  it('ouvre le MÊME drawer que le bouton desktop (état unique, une seule instance)', async () => {
    renderShell()
    drawerLifecycle.mockClear()
    expect(screen.queryByTestId('shell-new-event-drawer')).not.toBeInTheDocument()

    fireEvent.click(screen.getByTestId('shell-mobile-new-event-button'))
    await waitFor(() => expect(screen.getByTestId('shell-new-event-drawer')).toBeInTheDocument())
    // Un SECOND état `showCreate` (ou un second montage du drawer) rendrait deux
    // panneaux : `getAllByTestId` est ce qui l'attrape, `getByTestId` lèverait déjà.
    expect(screen.getAllByTestId('shell-new-event-drawer')).toHaveLength(1)
    expect(drawerLifecycle.mock.calls.filter(([phase]) => phase === 'mount')).toHaveLength(1)
  })

  it('partage l’état avec le bouton desktop : ouverture mobile, fermeture, réouverture desktop', async () => {
    renderShell()
    drawerLifecycle.mockClear()

    fireEvent.click(screen.getByTestId('shell-mobile-new-event-button'))
    await waitFor(() => expect(screen.getByTestId('shell-new-event-drawer')).toBeInTheDocument())

    // La fermeture DÉMONTE (non-régression PR #313) — le déclencheur mobile ne
    // contourne pas le montage conditionnel du shell.
    fireEvent.click(screen.getByTestId('mock-drawer-close'))
    await waitFor(() =>
      expect(screen.queryByTestId('shell-new-event-drawer')).not.toBeInTheDocument(),
    )
    expect(drawerLifecycle).toHaveBeenCalledWith('unmount')

    // Le bouton desktop rouvre le même unique drawer : preuve que les deux
    // déclencheurs pilotent UN état, et non deux.
    fireEvent.click(screen.getByTestId('shell-sidebar-new-event-button'))
    await waitFor(() => expect(screen.getByTestId('shell-new-event-drawer')).toBeInTheDocument())
    expect(screen.getAllByTestId('shell-new-event-drawer')).toHaveLength(1)
  })

  it('laisse le bouton desktop INCHANGÉ (critère d’acceptation #455)', () => {
    renderShell()
    const desktop = screen.getByTestId('shell-sidebar-new-event-button')
    expect(desktop).toBeInTheDocument()
    const sidebar = screen.getByTestId('shell-sidebar')
    expect(sidebar).toContainElement(desktop)
    expect(sidebar.className).toContain('hidden')
    expect(sidebar.className).toContain('md:flex')
    // Le FAB vit HORS de l'aside (sinon il serait masqué avec elle — c'est le bug).
    expect(sidebar).not.toContainElement(screen.getByTestId('shell-mobile-new-event-button'))
  })

  // Le nom accessible du FAB n'existe QUE via `aria-label` : une clé absente
  // afficherait le CHEMIN DE CLÉ BRUT aux lecteurs d'écran. Le mock i18n de ce
  // fichier (`${ns}.${key}`) ne peut pas distinguer une clé vraie d'une fausse
  // ([[PIT-S63-006]]), et `i18n-namespaces.test.ts` ne vérifie QUE la racine du
  // namespace. On vérifie donc la clé elle-même dans les 4 locales servies.
  it('la clé i18n du nom accessible existe dans les 4 locales', () => {
    for (const locale of ['fr', 'en', 'es', 'de']) {
      const messages = JSON.parse(
        readFileSync(join(process.cwd(), 'public', 'locales', locale, 'shell.json'), 'utf-8'),
      ) as Record<string, unknown>
      expect(
        typeof messages.newEvent === 'string' && messages.newEvent.length > 0,
        `shell.newEvent doit exister et être non vide pour la locale ${locale}`,
      ).toBe(true)
    }
  })
})

/**
 * #602 (DEC-S85-003) — 3e déclencheur, porté par un ÉCRAN enveloppé (barre
 * d'outils de `/timeline`) via `CreateEventContext`. Ce bloc prouve le câblage
 * côté shell : le contexte ouvre LE drawer du shell (un seul état, une seule
 * instance), avec une fonction d'identité stable. Le bouton lui-même est testé
 * dans `TimelineView.test.tsx` / `TimelineToolbarActions.test.tsx` ; sa
 * visibilité par palier, dans `e2e/sprint-85-timeline-toolbar.spec.ts`.
 */
describe('AppShell — contexte de création pour les écrans enveloppés (#602)', () => {
  beforeEach(() => {
    mockPathname = '/fr/timeline'
    mockResolvedTheme = 'light'
  })

  const seen: Array<OpenCreateEvent | null> = []
  function ScreenTrigger({ tag }: { tag: string }) {
    const open = useOpenCreateEvent()
    seen.push(open)
    return (
      <button
        type="button"
        data-testid="screen-trigger"
        data-tag={tag}
        onClick={open ? () => open() : undefined}
      >
        screen
      </button>
    )
  }

  it('ouvre LE drawer du shell depuis l’écran : une seule instance montée', async () => {
    render(
      <AppShell>
        <ScreenTrigger tag="a" />
      </AppShell>,
    )
    drawerLifecycle.mockClear()
    expect(screen.queryByTestId('shell-new-event-drawer')).not.toBeInTheDocument()

    fireEvent.click(screen.getByTestId('screen-trigger'))
    await waitFor(() => expect(screen.getByTestId('shell-new-event-drawer')).toBeInTheDocument())
    expect(screen.getAllByTestId('shell-new-event-drawer')).toHaveLength(1)

    // Les déclencheurs du shell pilotent le MÊME état : un clic de plus ne monte rien.
    fireEvent.click(screen.getByTestId('shell-sidebar-new-event-button'))
    fireEvent.click(screen.getByTestId('shell-mobile-new-event-button'))
    expect(screen.getAllByTestId('shell-new-event-drawer')).toHaveLength(1)
    expect(drawerLifecycle.mock.calls.filter(([phase]) => phase === 'mount')).toHaveLength(1)

    // La fermeture démonte (PR #313), puis l'écran rouvre une instance neuve.
    fireEvent.click(screen.getByTestId('mock-drawer-close'))
    await waitFor(() => expect(drawerLifecycle).toHaveBeenCalledWith('unmount'))
    fireEvent.click(screen.getByTestId('screen-trigger'))
    await waitFor(() => expect(screen.getByTestId('shell-new-event-drawer')).toBeInTheDocument())
  })

  it('fournit une fonction d’identité STABLE entre deux rendus du shell (BUG-S44-001)', () => {
    seen.length = 0
    const { rerender } = render(
      <AppShell>
        <ScreenTrigger tag="a" />
      </AppShell>,
    )
    // Nouveaux `children` → le shell ET le consommateur sont re-rendus.
    rerender(
      <AppShell>
        <ScreenTrigger tag="b" />
      </AppShell>,
    )
    expect(screen.getByTestId('screen-trigger')).toHaveAttribute('data-tag', 'b')
    const values = seen.filter((v) => v !== null)
    expect(values.length).toBeGreaterThanOrEqual(2)
    expect(new Set(values).size).toBe(1)
  })

  it('hors du shell, le hook rend `null` (aucun bouton inerte possible)', () => {
    seen.length = 0
    render(<ScreenTrigger tag="hors-shell" />)
    expect(seen.at(-1)).toBeNull()
  })
})

/**
 * #605 — PRÉREMPLI transmis par le contexte (détail produit → drawer du shell), et piège
 * du `onClick={open}` : l'événement souris ne doit jamais devenir le prérempli.
 */
describe('AppShell — prérempli de création (#605)', () => {
  beforeEach(() => {
    mockPathname = '/fr/products/p-42'
    mockResolvedTheme = 'light'
  })

  function PrefillTrigger() {
    const open = useOpenCreateEvent()
    return (
      <button
        type="button"
        data-testid="prefill-trigger"
        onClick={open ? () => open({ productId: 'p-42' }) : undefined}
      >
        prefill
      </button>
    )
  }

  /** Simule un appelant NON TYPÉ (`onClick={open}` en JS, ou via un cast). */
  function RawEventTrigger() {
    const open = useOpenCreateEvent()
    return (
      <button
        type="button"
        data-testid="raw-event-trigger"
        onClick={(event) => open?.(event as unknown as CreateEventOptions)}
      >
        raw
      </button>
    )
  }

  it('transmet le produit au drawer ; une ouverture suivante SANS option repart vierge', async () => {
    render(
      <AppShell>
        <PrefillTrigger />
      </AppShell>,
    )
    fireEvent.click(screen.getByTestId('prefill-trigger'))
    await waitFor(() =>
      expect(screen.getByTestId('shell-new-event-drawer')).toHaveAttribute(
        'data-initial-product-id',
        'p-42',
      ),
    )

    fireEvent.click(screen.getByTestId('mock-drawer-close'))
    await waitFor(() =>
      expect(screen.queryByTestId('shell-new-event-drawer')).not.toBeInTheDocument(),
    )
    fireEvent.click(screen.getByTestId('shell-sidebar-new-event-button'))
    const drawer = await screen.findByTestId('shell-new-event-drawer')
    expect(drawer).toHaveAttribute('data-initial-product-id', '')
    expect(drawer).toHaveAttribute('data-initial-product-type', 'undefined')
  })

  it('un MouseEvent passé en `options` ouvre un drawer VIERGE (aucun objet en prérempli)', async () => {
    render(
      <AppShell>
        <RawEventTrigger />
      </AppShell>,
    )
    fireEvent.click(screen.getByTestId('raw-event-trigger'))
    const drawer = await screen.findByTestId('shell-new-event-drawer')
    expect(drawer).toHaveAttribute('data-initial-product-type', 'undefined')
  })

  it('les boutons du shell (sidebar, FAB) ouvrent toujours sans prérempli', async () => {
    renderShell()
    fireEvent.click(screen.getByTestId('shell-mobile-new-event-button'))
    const drawer = await screen.findByTestId('shell-new-event-drawer')
    expect(drawer).toHaveAttribute('data-initial-product-type', 'undefined')
  })
})

describe('toCreateEventPrefill — normalisation de l’argument d’ouverture (#605)', () => {
  it('accepte un objet simple portant un `productId` chaîne non vide', () => {
    expect(toCreateEventPrefill({ productId: 'p-1' })).toBe('p-1')
    const bare = Object.create(null) as { productId?: string }
    bare.productId = 'p-2'
    expect(toCreateEventPrefill(bare)).toBe('p-2')
  })

  it('rejette un événement souris, même porteur d’un `productId`', () => {
    expect(toCreateEventPrefill(new MouseEvent('click'))).toBeUndefined()
    expect(
      toCreateEventPrefill(Object.assign(new MouseEvent('click'), { productId: 'p-1' })),
    ).toBeUndefined()
  })

  it('rejette absence, valeurs non objet et `productId` invalide', () => {
    expect(toCreateEventPrefill(undefined)).toBeUndefined()
    expect(toCreateEventPrefill(null)).toBeUndefined()
    expect(toCreateEventPrefill('p-1')).toBeUndefined()
    expect(toCreateEventPrefill({})).toBeUndefined()
    expect(toCreateEventPrefill({ productId: '' })).toBeUndefined()
    expect(toCreateEventPrefill({ productId: 42 })).toBeUndefined()
  })
})

describe('AppShell — garde auth (anti-flash anonyme, #210)', () => {
  it('anonyme (user=null) : rend un spinner, jamais la chrome authentifiée', () => {
    mockAuthUser = null
    mockAuthLoading = false
    renderShell()
    // Spinner plein écran a11y (role="status"), aucune sidebar / contenu enfant.
    expect(screen.getByTestId('app-shell-loading')).toBeInTheDocument()
    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(screen.queryByTestId('shell-sidebar')).not.toBeInTheDocument()
    expect(screen.queryByTestId('shell-main')).not.toBeInTheDocument()
    expect(screen.queryByTestId('child-content')).not.toBeInTheDocument()
  })

  it('anonyme : redirige vers /login localisé (garde au niveau du shell)', async () => {
    mockAuthUser = null
    mockAuthLoading = false
    renderShell()
    await waitFor(() => expect(push).toHaveBeenCalledWith('/fr/login'))
  })

  it('session en cours de restauration (loading) : rend un spinner, pas de flash', () => {
    mockAuthUser = null
    mockAuthLoading = true
    renderShell()
    expect(screen.getByTestId('app-shell-loading')).toBeInTheDocument()
    expect(screen.queryByTestId('shell-sidebar')).not.toBeInTheDocument()
    // Pas de redirection tant que la session se restaure.
    expect(push).not.toHaveBeenCalled()
  })
})
