import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { FullCalendarEvent } from '@/types/event'
import {
  categoryColorsOf,
  countEventsByCategory,
  groupResourcesByCategory,
  type Resource,
} from './lib'
import { TimelineMobileLandscape } from './TimelineMobileLandscape'
import { TimelineMobilePortrait } from './TimelineMobilePortrait'
import { TimelineView } from './TimelineView'
import { buildVerticalModel, DEFAULT_METRICS } from './virtualization'

/**
 * Reproduction : une catégorie nommée comme une propriété héritée d'`Object.prototype`
 * doit se comporter comme n'importe quelle autre. `Maison` sert de témoin.
 */

vi.mock('next-intl', () => ({
  useTranslations: (namespace?: string) => (key: string, values?: Record<string, unknown>) => {
    const full = namespace ? `${namespace}.${key}` : key
    return values ? `${full} ${Object.values(values).join(' ')}` : full
  },
}))

beforeEach(() => {
  Element.prototype.requestFullscreen = vi.fn().mockResolvedValue(undefined)
  document.exitFullscreen = vi.fn().mockResolvedValue(undefined)
})

const NAMES = ['Maison', 'constructor', 'toString', '__proto__']
const OTHER = 'Frais'

function resource(id: string, category: string, categoryColor?: string): Resource {
  return { id, title: `Produit ${id}`, category, categoryColor }
}

function event(id: string, resourceId: string, category: string): FullCalendarEvent {
  return {
    id,
    title: `Événement ${id}`,
    start: '2026-07-20',
    end: '2026-07-20',
    allDay: true,
    resourceId,
    color: '#3B62D4',
    extendedProps: { productId: resourceId, productName: resourceId, category, type: 'single' },
  }
}

// Lecture des seules propriétés propres, quel que soit le prototype de la table.
function own<T>(table: Record<string, T>, key: string): T | undefined {
  return new Map(Object.entries(table)).get(key)
}

describe.each(NAMES)('catégorie nommée « %s »', (name) => {
  const resources = [resource('p1', OTHER), resource('p2', name), resource('p3', name)]
  const events = [event('e1', 'p1', OTHER), event('e2', 'p2', name), event('e3', 'p3', name)]
  const props = { events, resources, locale: 'fr-FR', today: new Date(2026, 6, 15) }

  it('groupResourcesByCategory : groupe présent, ordre d’insertion conservé', () => {
    const groups = Object.entries(groupResourcesByCategory(resources))
    expect(groups.map(([category, list]) => [category, list.map((r) => r.id)])).toEqual([
      [OTHER, ['p1']],
      [name, ['p2', 'p3']],
    ])
  })

  it('categoryColorsOf : couleur de la catégorie', () => {
    const colors = categoryColorsOf([resource('p1', name, '#112233')])
    expect(own(colors, name)).toBe('#112233')
  })

  it('categoryColorsOf : `null` sans couleur', () => {
    const colors = categoryColorsOf([resource('p1', name)])
    expect(own(colors, name)).toBeNull()
  })

  it('countEventsByCategory : compte numérique exact', () => {
    expect(own(countEventsByCategory(events, resources), name)).toBe(2)
  })

  it('countEventsByCategory : 0 sans événement', () => {
    expect(own(countEventsByCategory([], resources), name)).toBe(0)
  })

  it('buildVerticalModel : lanes en flux avec un état replié vide', () => {
    const list = [resource('p2', name), resource('p3', name)]
    const { rulerHeight, headHeight, laneHeight } = DEFAULT_METRICS
    const top = rulerHeight + headHeight
    const model = buildVerticalModel([[name, list]], {}, DEFAULT_METRICS)

    expect(model.visibleLaneCount).toBe(2)
    expect([...model.laneTops]).toEqual([
      ['p2', top],
      ['p3', top + laneHeight],
    ])
    expect(own(model.listTops, name)).toBe(top)
    expect(own(model.laneOffsetsByCategory, name)).toEqual([0, laneHeight, 2 * laneHeight])
  })

  describe('TimelineView (layout screen)', () => {
    const head = () =>
      screen.getAllByTestId('timeline-group-head').find((h) => h.dataset.category === name)
    const filter = () =>
      screen.getAllByTestId('timeline-sidebar-filter').find((f) => f.dataset.category === name)!
    const titles = () =>
      screen.queryAllByTestId('timeline-event').map((e) => e.getAttribute('data-event-title'))
    const ALL = ['Événement e1', 'Événement e2', 'Événement e3']

    it('au montage : dépliée, affichée, compteur juste', () => {
      render(<TimelineView {...props} layout="screen" />)
      expect(head()).toHaveAttribute('aria-expanded', 'true')
      expect(titles()).toEqual(ALL)
      expect(filter()).toHaveAttribute('aria-pressed', 'true')
      expect(within(filter()).getByText('2')).toBeInTheDocument()
    })

    it('replier puis déplier', async () => {
      const user = userEvent.setup()
      render(<TimelineView {...props} layout="screen" />)
      await user.click(head()!)
      expect(head()).toHaveAttribute('aria-expanded', 'false')
      expect(titles()).toEqual(['Événement e1'])
      await user.click(head()!)
      expect(head()).toHaveAttribute('aria-expanded', 'true')
      expect(titles()).toEqual(ALL)
    })

    it('masquer puis réafficher par la sidebar', async () => {
      const user = userEvent.setup()
      render(<TimelineView {...props} layout="screen" />)
      await user.click(filter())
      expect(filter()).toHaveAttribute('aria-pressed', 'false')
      expect(head()).toBeUndefined()
      expect(titles()).toEqual(['Événement e1'])
      expect(within(filter()).getByText('2')).toBeInTheDocument()
      await user.click(filter())
      expect(filter()).toHaveAttribute('aria-pressed', 'true')
      expect(head()).toHaveAttribute('aria-expanded', 'true')
      expect(titles()).toEqual(ALL)
    })
  })

  it.each([
    ['TimelineMobilePortrait', TimelineMobilePortrait],
    ['TimelineMobileLandscape', TimelineMobileLandscape],
  ])('%s : catégorie et événements affichés', (_, View) => {
    render(<View {...props} />)
    const heads = screen.getAllByTestId('timeline-group-head').map((h) => h.dataset.category)
    expect(heads).toEqual([OTHER, name])
    expect(
      screen.getAllByTestId('timeline-event').map((e) => e.getAttribute('data-event-title')),
    ).toEqual(['Événement e1', 'Événement e2', 'Événement e3'])
  })
})
