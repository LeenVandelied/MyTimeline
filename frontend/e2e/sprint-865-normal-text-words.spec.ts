import { test, expect, type Page } from '@playwright/test'
import { waitForFonts } from './support/contrast'

/**
 * #865 — au texte NORMAL, aucun mot n'est coupé en deux sur les écrans publics hors accueil,
 * à 320 et 375 px, dans les quatre langues.
 *
 * Pourquoi : depuis #865 les textes coupent un mot trop long au lieu de déborder. C'est voulu
 * au texte agrandi (`sprint-865-public-text-200.spec.ts`), mais un mot coupé au texte normal
 * n'élargit plus rien : les contrôles de débordement ne le voient pas.
 *
 * Mesure : un `Range` par mot. Un mot dont les rectangles tiennent sur plusieurs lignes est
 * coupé. Le retour à la ligne après un trait d'union écrit dans le texte est normal : les
 * mots sont donc séparés aux espaces ET aux traits d'union. Aucun formulaire n'est envoyé.
 *
 * CÉSURE AUTOMATIQUE. Les titres des pages légales portent `hyphens-auto` depuis #532 : le
 * navigateur y coupe à la syllabe, même un mot qui tiendrait, et seulement s'il a le
 * dictionnaire de la langue. Elle est neutralisée ici, pour un résultat identique partout.
 */

const LOCALES = ['fr', 'en', 'es', 'de'] as const
const WIDTHS = [320, 375] as const

const AUTH_GROUPS = {
  titres: '[data-testid="auth-form-card"] h2',
  boutons: '[data-testid="auth-form-card"] button',
  'pied de page': 'footer p, footer a',
}

const legalGroups = (name: string) => ({
  titres: 'h1, h2',
  boutons: '.container button',
  sommaire: `[data-testid="${name}-toc"] a`,
})

interface Screen {
  name: string
  path: string
  /** Présent seulement sur l'écran attendu. */
  ready: string
  groups: Record<string, string>
}

const SCREENS: readonly Screen[] = [
  { name: 'login', path: 'login', ready: 'login-form', groups: AUTH_GROUPS },
  { name: 'register', path: 'register', ready: 'register-form', groups: AUTH_GROUPS },
  { name: 'forgot-password', path: 'forgot-password', ready: 'forgot-form', groups: AUTH_GROUPS },
  {
    name: 'reset-password',
    // Jeton factice : le formulaire s'affiche sans appel serveur.
    path: 'reset-password?token=jeton-factice',
    ready: 'reset-confirm-password',
    groups: AUTH_GROUPS,
  },
  { name: 'privacy', path: 'privacy', ready: 'privacy-toc', groups: legalGroups('privacy') },
  { name: 'terms', path: 'terms', ready: 'terms-toc', groups: legalGroups('terms') },
]

/**
 * Mots de titres légaux plus larges que leur cadre, déjà coupés avant #865 (mesuré sur
 * `afb6f0b8`). Cadre utile : 222 px à 320 px de fenêtre et 277 px à 375 px, ou 288 et 343 px
 * pour le titre de page. Tout autre mot coupé est un défaut.
 */
const KNOWN_TOO_WIDE: Record<string, readonly string[]> = {
  'privacy es': ['Comunicación', 'Modificaciones'],
  'privacy de': ['Datenschutzerklärung'],
  'terms fr': ['Responsabilité'],
  'terms es': ['Responsabilidad'],
  'terms de': ['Begriffsbestimmungen', 'Nutzungsbedingungen', 'Personenbezogene'],
}

test.use({ contextOptions: { reducedMotion: 'reduce' } })

interface SplitWord {
  group: string
  word: string
  /** Largeur du mot entier et largeur utile de son bloc, en px. */
  wordWidth: number
  blockWidth: number
}

async function measureWords(
  page: Page,
  groups: Record<string, string>,
): Promise<{ counts: Record<string, number>; split: SplitWord[] }> {
  return page.evaluate((groups) => {
    const counts: Record<string, number> = {}
    const split: SplitWord[] = []

    const naturalWidth = (word: string, parent: Element): number => {
      const probe = document.createElement('span')
      probe.textContent = word
      probe.style.cssText =
        'position:absolute;visibility:hidden;white-space:nowrap;hyphens:none;overflow-wrap:normal'
      parent.appendChild(probe)
      const { width } = probe.getBoundingClientRect()
      probe.remove()
      return width
    }

    const contentWidth = (el: Element): number => {
      let block = el
      while (getComputedStyle(block).display === 'inline' && block.parentElement) {
        block = block.parentElement
      }
      const cs = getComputedStyle(block)
      return block.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
    }

    for (const [group, selector] of Object.entries(groups)) {
      counts[group] = 0
      for (const el of document.querySelectorAll(selector)) {
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
        const nodes: Text[] = []
        while (walker.nextNode()) nodes.push(walker.currentNode as Text)
        for (const node of nodes) {
          const parent = node.parentElement
          if (!parent || parent.closest('.sr-only')) continue
          for (const match of node.data.matchAll(/[^\s\-‐–—]+/g)) {
            const range = document.createRange()
            range.setStart(node, match.index)
            range.setEnd(node, match.index + match[0].length)
            const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0)
            if (rects.length === 0) continue
            counts[group]++
            const lines = rects.filter((r) => Math.abs(r.top - rects[0].top) > r.height / 2)
            if (lines.length === 0) continue
            split.push({
              group,
              word: match[0],
              wordWidth: Math.round(naturalWidth(match[0], parent) * 10) / 10,
              blockWidth: Math.round(contentWidth(parent) * 10) / 10,
            })
          }
        }
      }
    }
    return { counts, split }
  }, groups)
}

for (const width of WIDTHS) {
  for (const screen of SCREENS) {
    test(`${width} px, ${screen.name}, texte normal, 4 langues : aucun mot coupé`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 })
      for (const locale of LOCALES) {
        const context = `${screen.name}, ${locale}, ${width} px`
        await page.goto(`/${locale}/${screen.path}`, { waitUntil: 'domcontentloaded' })
        await expect(page.getByTestId(screen.ready)).toBeVisible()
        // Le bouton d'envoi porte un autre libellé tant que la session est sondée.
        await expect(page.locator('[aria-busy="true"]')).toHaveCount(0)
        await page.addStyleTag({ content: '*{hyphens:manual !important}' })
        await waitForFonts(page)

        const { counts, split } = await measureWords(page, screen.groups)
        // Garde de vacuité : chaque groupe doit avoir livré au moins un mot.
        for (const [group, count] of Object.entries(counts)) {
          expect.soft(count, `${context} : mots mesurés, ${group}`).toBeGreaterThan(0)
        }
        const known = KNOWN_TOO_WIDE[`${screen.name} ${locale}`] ?? []
        const detail = split
          .filter((s) => !(s.group === 'titres' && known.includes(s.word)))
          .map((s) => `« ${s.word} » (${s.group}, ${s.wordWidth} px pour ${s.blockWidth})`)
        expect.soft(detail, `${context} : mots coupés au texte normal`).toEqual([])
      }
    })
  }
}
