import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { act, render, screen, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, describe, expect, it, vi } from 'vitest'
import frDashboard from '../../../public/locales/fr/dashboard.json'
import frCommon from '../../../public/locales/fr/common.json'
import type { FullCalendarEvent } from '@/types/event'
import type { Resource } from './lib'
import { TimelineMobilePortrait } from './TimelineMobilePortrait'
import { TimelineMobileLandscape } from './TimelineMobileLandscape'
import { TimelineResponsive } from './TimelineResponsive'

/**
 * #671 — Replier une catégorie sur les frises téléphone (portrait et paysage).
 *
 * Rendu avec les vrais messages français : un mock de traduction rendrait un nom
 * de bouton faux indiscernable d'un juste. jsdom ne fait pas de mise en page : la
 * hauteur rendue, l'alignement au pixel et le geste tactile réel sont couverts par
 * `e2e/sprint-85-timeline-group-head.spec.ts`.
 */

const VARIANTS = [
  ['portrait', TimelineMobilePortrait],
  ['paysage', TimelineMobileLandscape],
] as const
type Variant = (typeof VARIANTS)[number][1] | typeof TimelineResponsive

const mk = (
  id: string,
  resourceId: string,
  category: string,
  start: string,
  end: string,
  color: string,
  type: 'duration' | 'single' = 'duration',
  archived = false,
): FullCalendarEvent => ({
  id,
  title: `Event ${id}`,
  start,
  end,
  allDay: true,
  resourceId,
  color,
  extendedProps: { productId: resourceId, productName: resourceId, category, type, archived },
})

// Cat A : 2 produits, 3 événements, tous de couleur, de date et de nature différentes.
const EVENTS: FullCalendarEvent[] = [
  mk('a1', 'pa1', 'Cat A', '2026-07-10', '2026-07-14', '#3B62D4'),
  mk('a2', 'pa2', 'Cat A', '2026-07-22', '2026-07-22', '#E3A82B', 'single'),
  mk('a3', 'pa2', 'Cat A', '2026-08-03', '2026-08-12', '#B056A8', 'duration', true),
  mk('b1', 'pb', 'Cat B', '2026-07-18', '2026-07-20', '#4FA459'),
]
const RESOURCES: Resource[] = [
  { id: 'pa1', title: 'Prod A1', category: 'Cat A', categoryColor: '#3E8BD6' },
  { id: 'pa2', title: 'Prod A2', category: 'Cat A', categoryColor: '#3E8BD6' },
  { id: 'pb', title: 'Prod B', category: 'Cat B', categoryColor: '#4FA459' },
]
const A_EVENTS = ['a1', 'a2', 'a3']
const ALL_LANES = ['Prod A1', 'Prod A2', 'Prod B']
const ALL_EVENTS = ['Event a1', 'Event a2', 'Event a3', 'Event b1']

function renderFrieze(Component: Variant) {
  const errors: string[] = []
  const utils = render(
    <NextIntlClientProvider
      locale="fr"
      timeZone="Europe/Paris"
      messages={{ dashboard: frDashboard, common: frCommon }}
      onError={(error) => errors.push(error.message)}
    >
      <Component
        events={EVENTS}
        resources={RESOURCES}
        locale="fr-FR"
        today={new Date(2026, 6, 15)}
      />
    </NextIntlClientProvider>,
  )
  return { ...utils, errors }
}

const headFor = (category: string) =>
  screen
    .getAllByTestId('timeline-group-head')
    .find((h) => h.getAttribute('data-category') === category)!

const lanes = () => screen.queryAllByTestId('timeline-resource-title').map((el) => el.textContent)
const eventTitles = () =>
  screen
    .queryAllByTestId('timeline-event')
    .map((el) => el.getAttribute('data-event-title'))
    .sort()
const bars = () => screen.queryAllByTestId('timeline-group-summary-bar')
const barIds = () =>
  bars()
    .map((b) => b.getAttribute('data-event-id'))
    .sort()
const barOf = (id: string) => bars().find((b) => b.getAttribute('data-event-id') === id)!

/** Toucher du doigt (événements `pointer` de type touch puis clic). */
const tap = (user: UserEvent, target: Element) => user.pointer({ keys: '[TouchA]', target })

/** Laisse passer un éventuel effet tardif : au-delà du plus long délai de la frise (400 ms). */
const settle = () => act(() => new Promise<void>((r) => setTimeout(r, 500)))

/** Sélecteurs de la feuille de la frise dont la règle porte `filter:grayscale(1)`. */
const GREY_SELECTORS = Array.from(
  readFileSync(resolve(__dirname, '../../styles/ds/components/timeline.css'), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .matchAll(/([^{}]+)\{([^{}]*)\}/g),
)
  .filter(([, , body]) => /(?:^|[;\s])filter:\s*grayscale\(\s*(?:1|100%)?\s*\)/.test(body))
  .map(([, selector]) => selector.trim())
/** Grisé = une règle grisée S'APPLIQUE à l'élément. Le filtre calculé est vérifié en e2e (T8). */
const isGreyed = (el: HTMLElement) =>
  /grayscale/.test(el.style.filter) || GREY_SELECTORS.some((selector) => el.matches(selector))

/** Abscisse de la date et largeur d'un événement de la frise (px, repère de la piste). */
function eventGeometry(id: string) {
  const evt = screen
    .getAllByTestId('timeline-event')
    .find((el) => el.getAttribute('data-event-title') === `Event ${id}`)!
  const left = parseFloat(evt.closest<HTMLElement>('.mt-tlm__evt-wrap')!.style.left)
  // Ponctuel : marque de 10 px centrée sur sa date, de largeur constante.
  return evt.getAttribute('data-event-kind') === 'single'
    ? { x: left + 5, width: 10 }
    : { x: left, width: parseFloat(evt.style.width) }
}

/** Même lecture sur un trait du résumé (ponctuel : trait centré sur sa date). */
function barGeometry(id: string) {
  const { left, width } = barOf(id).style
  const w = parseFloat(width)
  return { x: parseFloat(left) + (id === 'a2' ? w / 2 : 0), width: w }
}

describe('#671 — replier une catégorie sur téléphone', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it.each(VARIANTS)(
    '%s : toucher l’en-tête masque les produits de la catégorie, un second toucher les réaffiche',
    async (_label, Component) => {
      const user = userEvent.setup()
      renderFrieze(Component)
      expect(lanes()).toEqual(ALL_LANES)
      expect(eventTitles()).toEqual(ALL_EVENTS)

      // La rangée elle-même, hors du nom : c'est toute la ligne qui se touche.
      await tap(user, headFor('Cat A'))
      expect(lanes(), 'produits de Cat A masqués').toEqual(['Prod B'])
      expect(eventTitles()).toEqual(['Event b1'])
      await settle()
      expect(lanes(), 'toujours masqués').toEqual(['Prod B'])

      // Puis le nom, dans la même ligne.
      await tap(user, within(headFor('Cat A')).getByText('Cat A'))
      expect(lanes(), 'produits de Cat A réaffichés').toEqual(ALL_LANES)
      expect(eventTitles()).toEqual(ALL_EVENTS)
      await settle()
      expect(lanes(), 'toujours réaffichés').toEqual(ALL_LANES)
    },
  )

  it.each(VARIANTS)(
    'repliée : un trait par événement de tous les produits, couleur, ponctuel court, archivé grisé, et aucun trait dépliée (%s)',
    async (label, Component) => {
      const user = userEvent.setup()
      renderFrieze(Component)

      await tap(user, headFor('Cat A'))
      expect(barIds(), `${label} : un trait par événement`).toEqual(A_EVENTS)
      expect(within(headFor('Cat A')).getAllByTestId('timeline-group-summary-bar')).toHaveLength(3)
      expect(
        A_EVENTS.map((id) => barOf(id).style.backgroundColor),
        `${label} : couleur de chaque événement`,
      ).toEqual(['rgb(59, 98, 212)', 'rgb(227, 168, 43)', 'rgb(176, 86, 168)'])
      // Ponctuel : 6 px, et non les 90 px réservés à son libellé ; 4 jours en font 48.
      expect(barOf('a2').style.width, `${label} : ponctuel court`).toBe('6px')
      expect(parseFloat(barOf('a1').style.width)).toBeGreaterThan(40)
      expect(
        A_EVENTS.map((id) => isGreyed(barOf(id))),
        `${label} : seul l’archivé est grisé`,
      ).toEqual([false, false, true])

      await tap(user, headFor('Cat A'))
      expect(lanes()).toEqual(ALL_LANES)
      expect(barIds(), `${label} : aucun trait dépliée`).toEqual([])
      await settle()
      expect(barIds(), `${label} : toujours aucun trait`).toEqual([])
    },
  )

  it.each(VARIANTS)(
    'le résumé est re-projeté au changement de zoom (%s)',
    async (label, Component) => {
      const user = userEvent.setup()
      renderFrieze(Component)
      const eventsBefore = A_EVENTS.map(eventGeometry)

      await tap(user, headFor('Cat A'))
      expect(barIds(), `${label} : résumé affiché`).toEqual(A_EVENTS)
      const barsBefore = A_EVENTS.map(barGeometry)

      await user.click(screen.getByTestId('timeline-zoom-in'))
      expect(barIds(), `${label} : résumé conservé au zoom`).toEqual(A_EVENTS)
      const barsAfter = A_EVENTS.map(barGeometry)

      // Déplier au nouveau zoom donne la proportion suivie par les événements eux-mêmes.
      await tap(user, headFor('Cat A'))
      const eventsAfter = A_EVENTS.map(eventGeometry)
      A_EVENTS.forEach((id, i) => {
        const moved = eventsAfter[i].x / eventsBefore[i].x
        const stretched = eventsAfter[i].width / eventsBefore[i].width
        expect(moved, `${label} ${id} : l’événement s’est déplacé`).toBeGreaterThan(1.5)
        if (id !== 'a2') expect(stretched, `${label} ${id} : allongé`).toBeGreaterThan(1.5)
        expect(
          barsAfter[i].x / barsBefore[i].x,
          `${label} ${id} : le trait se déplace comme l’événement`,
        ).toBeCloseTo(moved, 5)
        expect(
          barsAfter[i].width / barsBefore[i].width,
          `${label} ${id} : le trait s’allonge comme l’événement`,
        ).toBeCloseTo(stretched, 5)
      })
    },
  )

  it.each(VARIANTS)(
    'l’en-tête est un bouton nommé « catégorie, N produits » qui annonce son état (%s)',
    async (label, Component) => {
      const user = userEvent.setup()
      const { errors } = renderFrieze(Component)
      // 2 produits pour 3 événements : un compteur d'événements serait faux ici.
      const button = () => screen.queryByRole('button', { name: 'Cat A, 2 produits' })

      expect(button(), `${label} : bouton nommé`).toBeInTheDocument()
      expect(button()).toBe(headFor('Cat A'))
      expect(button(), `${label} : annoncé déplié`).toHaveAttribute('aria-expanded', 'true')

      await tap(user, headFor('Cat A'))
      expect(button(), `${label} : même nom replié`).toBe(headFor('Cat A'))
      expect(button(), `${label} : annoncé replié`).toHaveAttribute('aria-expanded', 'false')

      await tap(user, headFor('Cat A'))
      expect(button(), `${label} : de nouveau déplié`).toHaveAttribute('aria-expanded', 'true')
      expect(errors).toEqual([])
    },
  )

  it.each(VARIANTS)(
    'replier une catégorie laisse les autres dépliées, et un nouvel affichage repart tout déplié (%s)',
    async (label, Component) => {
      // La variante seule, puis la frise complète qui porte l'état dans l'application.
      const orientation = label === 'portrait' ? 'portrait' : 'landscape'
      vi.stubGlobal('matchMedia', (query: string) => ({
        matches: query.includes(orientation),
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      }))
      for (const [screenName, Frieze] of [
        ['variante seule', Component],
        ['frise complète', TimelineResponsive],
      ] as const) {
        const where = `${label}, ${screenName}`
        const user = userEvent.setup()
        const first = renderFrieze(Frieze)
        expect(screen.getByTestId(`timeline-mobile-${orientation}`)).toBeInTheDocument()

        await tap(user, headFor('Cat A'))
        expect(lanes(), `${where} : Cat A repliée, Cat B dépliée`).toEqual(['Prod B'])
        expect(eventTitles()).toEqual(['Event b1'])
        await settle()
        expect(lanes(), `${where} : toujours Cat A seule`).toEqual(['Prod B'])
        first.unmount()

        const second = renderFrieze(Frieze)
        expect(lanes(), `${where} : tout déplié à la réouverture`).toEqual(ALL_LANES)
        await settle()
        expect(lanes(), `${where} : aucun repli restauré ensuite`).toEqual(ALL_LANES)
        second.unmount()
      }
    },
  )
})
