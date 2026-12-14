import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { FullCalendarEvent } from '@/types/event'
import { parseLocalDate, parseLocalIsoDate, toLocalIsoDate } from '@/lib/date-iso'
import { buildEventAriaLabel } from '@/components/timeline/lib'
import { computeRange, indexEventsByResource } from '@/components/timeline/zoom'

/**
 * #693 — Une `LocalDate` backend est une date CIVILE lue à minuit LOCAL
 * (cf. `lib/date-iso.ts`). Sous un fuseau dont le passage à l'heure d'été se fait
 * à minuit, ce minuit n'existe pas le jour du changement : le 4 novembre 2018 à
 * America/Sao_Paulo, `new Date(2018, 10, 4)` vaut 01:00 et ce jour ne dure que
 * 23 heures. Les tests prouvent que lecture, réécriture, libellé et position dans
 * la frise restent justes.
 *
 * POURQUOI UN FICHIER À PART : `date-iso.local-date.test.tsx` force New York dans
 * un `beforeAll` global, ce qui interdit un second fuseau dans le même fichier.
 *
 * ⚠ AUCUNE `Date` locale au niveau module : elle serait construite AVANT le
 * `beforeAll`, dans le fuseau ambiant. Tout passe par des fonctions.
 */

const DST_TZ = 'America/Sao_Paulo'
const LOCALE = 'fr'

const previousTz = process.env.TZ
beforeAll(() => {
  process.env.TZ = DST_TZ
})
afterAll(() => {
  // `process.env.TZ = undefined` écrirait la CHAÎNE "undefined".
  if (previousTz === undefined) delete process.env.TZ
  else process.env.TZ = previousTz
})

/** Jour civil de novembre 2018, lu à minuit local (01:00 le 4). */
const civil = (day: number) => new Date(2018, 10, day)

const evt = (id: string, start: string, end = start): FullCalendarEvent => ({
  id,
  title: `Event ${id}`,
  start,
  end,
  allDay: true,
  resourceId: 'p1',
  color: '#3E8BD6',
  extendedProps: { productId: 'p1', productName: 'Produit A', category: 'Cat', type: 'single' },
})

describe('#693 — minuit inexistant le jour du changement d’heure (America/Sao_Paulo, 4 nov. 2018)', () => {
  it('lit le jour civil quand minuit local n’existe pas', () => {
    const d = parseLocalDate('2018-11-04')
    expect(d.getDate()).toBe(4)
    expect(d.getMonth()).toBe(10)
    expect(d.getFullYear()).toBe(2018)
    expect(parseLocalIsoDate('2018-11-04')?.getDate()).toBe(4)
  })

  it('relue puis réécrite en date seule, la date reste identique autour de la transition', () => {
    for (const iso of ['2018-11-03', '2018-11-04', '2018-11-05']) {
      expect(toLocalIsoDate(parseLocalDate(iso))).toBe(iso)
    }
  })

  it('place l’événement au bon décalage en jours et sur la bonne durée', () => {
    const events = [evt('a', '2018-11-04')]
    const { rangeStart } = computeRange(events, civil(1), 0)
    const [geometry] = indexEventsByResource(events, rangeStart, civil(1)).get('p1') ?? []
    expect(geometry?.dayOffset).toBe(3)
    expect(geometry?.spanDays).toBe(1)
  })

  it('garde la durée d’un événement de plusieurs jours qui enjambe la transition', () => {
    const events = [evt('a', '2018-11-03', '2018-11-05')]
    const { rangeStart } = computeRange(events, civil(1), 0)
    const [geometry] = indexEventsByResource(events, rangeStart, civil(1)).get('p1') ?? []
    expect(geometry?.spanDays).toBe(2)
    expect(geometry?.dayOffset).toBe(2)
  })

  it('annonce le libellé sur le jour civil, jamais la veille', () => {
    const fmt = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'medium' })
    const label = buildEventAriaLabel(
      { ...evt('a', '2018-11-04'), status: 'upcoming' },
      LOCALE,
      (key) => key,
    )
    expect(label).toContain(fmt.format(civil(4)))
    expect(label).not.toContain(fmt.format(civil(3)))
  })

  it('prouve que le fuseau forcé n’a pas de minuit local ce jour-là', () => {
    const midnight = new Date(2018, 10, 4, 0, 0, 0)
    expect(
      midnight.getHours(),
      `${DST_TZ} doit sauter minuit le 4 nov. 2018 (données de fuseaux de Node) : sinon le test passerait à vide`,
    ).toBe(1)
  })
})
