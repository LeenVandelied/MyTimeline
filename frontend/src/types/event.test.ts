import { describe, it, expect } from 'vitest'
import {
  DEFAULT_COLOR,
  eventSchema,
  eventCreationSchema,
  eventEditSchema,
  mapToFullCalendarEvent,
  type Event,
} from './event'

// #150 — Sync Zod/types sur le contrat EventResponse v3 (#165).
// Couvre : color unique, recurrenceUnit WEEK/MONTH/YEAR, isAllDay, archived,
// recurrenceEndDate nullable, refines conditionnels.

const baseResponse = {
  id: 'e1',
  title: 'Event 1',
  type: 'duration',
  durationValue: 3,
  durationUnit: 'days',
  isRecurring: true,
  recurrenceUnit: 'WEEK',
  recurrenceEndDate: '2026-12-31',
  startDate: '2026-01-01',
  endDate: '2026-01-04',
  productId: 'p1',
  isAllDay: false,
  color: '#123456',
  archived: false,
}

describe('eventSchema (EventResponse v3)', () => {
  it('#718 — accepte isRecurring null (événement créé via un produit) et le propage en undefined', () => {
    const parsed = eventSchema.parse({ ...baseResponse, isRecurring: null })
    expect(parsed.isRecurring).toBeNull()
    expect(
      mapToFullCalendarEvent(parsed, 'P', 'C', baseResponse.productId).extendedProps.isRecurring,
    ).toBeUndefined()
  })

  it('parse le contrat complet (color unique, recurrenceUnit MAJUSCULE, isAllDay, archived)', () => {
    const parsed = eventSchema.parse(baseResponse)
    expect(parsed.color).toBe('#123456')
    expect(parsed.recurrenceUnit).toBe('WEEK')
    expect(parsed.isAllDay).toBe(false)
    expect(parsed.archived).toBe(false)
    expect(parsed.recurrenceEndDate).toBe('2026-12-31')
  })

  it('accepte les champs nullable backend à null (color, recurrenceUnit, recurrenceEndDate, isAllDay, durationValue/Unit)', () => {
    const parsed = eventSchema.parse({
      ...baseResponse,
      color: null,
      recurrenceUnit: null,
      recurrenceEndDate: null,
      isAllDay: null,
      durationValue: null,
      durationUnit: null,
    })
    expect(parsed.color).toBeNull()
    expect(parsed.recurrenceUnit).toBeNull()
    expect(parsed.isAllDay).toBeNull()
  })

  it('rejette recurrenceUnit minuscule (ancien contrat)', () => {
    expect(() => eventSchema.parse({ ...baseResponse, recurrenceUnit: 'weeks' })).toThrow()
  })

  it('rejette les anciens champs si passés en recurrenceUnit invalide MONTH ok', () => {
    expect(eventSchema.parse({ ...baseResponse, recurrenceUnit: 'MONTH' }).recurrenceUnit).toBe(
      'MONTH',
    )
    expect(eventSchema.parse({ ...baseResponse, recurrenceUnit: 'YEAR' }).recurrenceUnit).toBe(
      'YEAR',
    )
  })

  it('archived est requis (toujours présent dans EventResponse)', () => {
    const noArchived: Record<string, unknown> = { ...baseResponse }
    delete noArchived.archived
    expect(() => eventSchema.parse(noArchived)).toThrow()
  })
})

describe('mapToFullCalendarEvent', () => {
  it('lit isAllDay (pas allDay) et color unique', () => {
    const ev: Event = eventSchema.parse(baseResponse)
    const mapped = mapToFullCalendarEvent(ev, 'Prod', 'cat', 'p1')
    expect(mapped.allDay).toBe(false)
    expect(mapped.color).toBe('#123456')
  })

  it('fallback color par défaut si null', () => {
    const ev: Event = eventSchema.parse({ ...baseResponse, color: null, isAllDay: null })
    const mapped = mapToFullCalendarEvent(ev, 'Prod', 'cat', 'p1')
    // #393 — assertion portée sur la CONSTANTE, pas sur un littéral recopié : le
    // point testé est « le mapping retombe sur le défaut », pas sa valeur du jour.
    expect(mapped.color).toBe(DEFAULT_COLOR)
    expect(mapped.allDay).toBe(false)
  })

  it('#230 — propage durationValue/durationUnit au view-model (formulaire frise soumissible)', () => {
    // Sans cette propagation, `TimelineEditHost` ouvre le formulaire avec
    // `type='duration'` mais `durationUnit: undefined` → le refine BR-EVE-004/006
    // le rend NON soumissible. Bloquant depuis #230 : sur un event archivé les
    // champs sont verrouillés, l'unité ne peut plus être re-saisie à la main.
    const ev: Event = eventSchema.parse(baseResponse)
    const mapped = mapToFullCalendarEvent(ev, 'Prod', 'cat', 'p1')
    expect(mapped.extendedProps.durationValue).toBe(3)
    expect(mapped.extendedProps.durationUnit).toBe('days')
  })

  it('#676 — propage recurrenceEndDate au view-model (série bornée, BR-EVE-012)', () => {
    // Sans cette propagation, l'édition ouverte depuis la frise affiche un champ de
    // borne VIDE et la preview part sans borne → hint « limitée à 5 ans » à tort.
    const ev: Event = eventSchema.parse(baseResponse)
    const mapped = mapToFullCalendarEvent(ev, 'Prod', 'cat', 'p1')
    expect(mapped.extendedProps.recurrenceEndDate).toBe('2026-12-31')
  })

  it('#676 — série non bornée : recurrenceEndDate reste vide (null ou absent), rien d’inventé', () => {
    const nullEnd = mapToFullCalendarEvent(
      eventSchema.parse({ ...baseResponse, recurrenceEndDate: null }),
      'Prod',
      'cat',
      'p1',
    )
    expect(nullEnd.extendedProps.recurrenceEndDate).toBeNull()

    const noEnd: Record<string, unknown> = { ...baseResponse }
    delete noEnd.recurrenceEndDate
    const absent = mapToFullCalendarEvent(eventSchema.parse(noEnd), 'Prod', 'cat', 'p1')
    expect(absent.extendedProps.recurrenceEndDate ?? null).toBeNull()
    // Les champs voisins restent propagés (pas de régression #81/#230).
    expect(absent.extendedProps.recurrenceUnit).toBe('WEEK')
    expect(absent.extendedProps.durationUnit).toBe('days')
  })

  it('#188 — propage archived au view-model (BR-EVE-013)', () => {
    const ev: Event = eventSchema.parse({ ...baseResponse, archived: true })
    const mapped = mapToFullCalendarEvent(ev, 'Prod', 'cat', 'p1')
    expect(mapped.extendedProps.archived).toBe(true)
  })

  it('#678 — accepte createdAt et le propage au view-model de la frise, et reste valide sans', () => {
    const createdAt = '2026-03-14T09:30:15'

    const withDate = eventSchema.parse({ ...baseResponse, createdAt })
    expect(withDate).toMatchObject({ createdAt })
    expect(mapToFullCalendarEvent(withDate, 'Prod', 'cat', 'p1').extendedProps).toMatchObject({
      createdAt,
    })

    const without = eventSchema.safeParse(baseResponse)
    expect(without.success).toBe(true)
    if (without.success) {
      expect(
        mapToFullCalendarEvent(without.data, 'Prod', 'cat', 'p1').extendedProps.createdAt,
      ).toBeUndefined()
    }
  })
})

describe('eventCreationSchema', () => {
  it('accepte color au create (BR-EVE-014)', () => {
    const parsed = eventCreationSchema.parse({
      name: 'X',
      type: 'single',
      color: '#abcdef',
    })
    expect(parsed.color).toBe('#abcdef')
  })

  // #688 — le contrat ne connaît que le jour (LocalDate côté serveur).
  it('eventCreationSchema accepte une date seule et refuse un instant complet ou un objet date', () => {
    const base = { name: 'X', type: 'single' as const }
    expect(eventCreationSchema.safeParse({ ...base, date: '2026-06-24' }).success).toBe(true)
    expect(
      eventCreationSchema.safeParse({ ...base, date: '2026-06-24T00:00:00.000Z' }).success,
    ).toBe(false)
    expect(eventCreationSchema.safeParse({ ...base, date: new Date('2026-06-24') }).success).toBe(
      false,
    )
  })

  it('recurrenceUnit requis quand isRecurring=true (BR-EVE-006)', () => {
    const res = eventCreationSchema.safeParse({
      name: 'X',
      type: 'single',
      isRecurring: true,
    })
    expect(res.success).toBe(false)
    if (!res.success) {
      expect(res.error.issues.some((i) => i.path.includes('recurrenceUnit'))).toBe(true)
    }
  })

  it('recurrenceUnit accepte WEEK/MONTH/YEAR', () => {
    const res = eventCreationSchema.safeParse({
      name: 'X',
      type: 'single',
      isRecurring: true,
      recurrenceUnit: 'MONTH',
    })
    expect(res.success).toBe(true)
  })
})

describe('eventEditSchema', () => {
  it('color unique + recurrenceEndDate/archived typés', () => {
    const parsed = eventEditSchema.parse({
      title: 'Titre long',
      type: 'duration',
      durationUnit: 'days',
      color: '#000000',
      recurrenceEndDate: '2026-06-01',
      archived: true,
    })
    expect(parsed.color).toBe('#000000')
    expect(parsed.archived).toBe(true)
    expect(parsed.recurrenceEndDate).toBe('2026-06-01')
  })

  it('recurrenceEndDate nullable', () => {
    const parsed = eventEditSchema.parse({
      title: 'Titre long',
      type: 'duration',
      durationUnit: 'days',
      recurrenceEndDate: null,
    })
    expect(parsed.recurrenceEndDate).toBeNull()
  })

  it('refine BR-EVE-006 : recurrenceUnit requis si isRecurring', () => {
    const res = eventEditSchema.safeParse({
      title: 'Titre long',
      type: 'duration',
      isRecurring: true,
    })
    expect(res.success).toBe(false)
  })

  it('refine BR-EVE-012 : recurrenceEndDate >= startDate', () => {
    const res = eventEditSchema.safeParse({
      title: 'Titre long',
      type: 'duration',
      startDate: '2026-05-10',
      recurrenceEndDate: '2026-05-01',
    })
    expect(res.success).toBe(false)
    if (!res.success) {
      expect(res.error.issues.some((i) => i.path.includes('recurrenceEndDate'))).toBe(true)
    }
  })

  it('recurrenceEndDate == startDate accepté (>=)', () => {
    const res = eventEditSchema.safeParse({
      title: 'Titre long',
      type: 'duration',
      durationUnit: 'days',
      startDate: '2026-05-10',
      recurrenceEndDate: '2026-05-10',
    })
    expect(res.success).toBe(true)
  })

  // #66 — BR-EVE-002 : endDate >= startDate.
  it('refine BR-EVE-002 : rejette endDate < startDate', () => {
    const res = eventEditSchema.safeParse({
      title: 'Titre',
      type: 'duration',
      startDate: '2026-05-10',
      endDate: '2026-05-01',
    })
    expect(res.success).toBe(false)
    if (!res.success) {
      expect(res.error.issues.some((i) => i.path.includes('endDate'))).toBe(true)
    }
  })

  it('refine BR-EVE-002 : endDate == startDate accepté (>=)', () => {
    const res = eventEditSchema.safeParse({
      title: 'Titre',
      type: 'duration',
      durationUnit: 'days',
      startDate: '2026-05-10',
      endDate: '2026-05-10',
    })
    expect(res.success).toBe(true)
  })

  // #66 — BR-EVE-003 : titre 1..100.
  it('refine BR-EVE-003 : rejette titre vide', () => {
    const res = eventEditSchema.safeParse({ title: '', type: 'single' })
    expect(res.success).toBe(false)
    if (!res.success) {
      expect(res.error.issues.some((i) => i.path.includes('title'))).toBe(true)
    }
  })

  it('refine BR-EVE-003 : rejette titre > 100 caractères', () => {
    const res = eventEditSchema.safeParse({ title: 'x'.repeat(101), type: 'single' })
    expect(res.success).toBe(false)
  })

  // #66 — BR-EVE-009 : format hex.
  it('refine BR-EVE-009 : rejette une couleur hex invalide', () => {
    const res = eventEditSchema.safeParse({ title: 'T', type: 'single', color: 'bleu' })
    expect(res.success).toBe(false)
    if (!res.success) {
      expect(res.error.issues.some((i) => i.path.includes('color'))).toBe(true)
    }
  })

  it('refine BR-EVE-009 : accepte #RGB et #RRGGBB', () => {
    expect(eventEditSchema.safeParse({ title: 'T', type: 'single', color: '#fff' }).success).toBe(
      true,
    )
    expect(
      eventEditSchema.safeParse({ title: 'T', type: 'single', color: '#3B82F6' }).success,
    ).toBe(true)
  })

  it('BR-EVE-009 : couleur vide tolérée (couleur non modifiée)', () => {
    expect(eventEditSchema.safeParse({ title: 'T', type: 'single', color: '' }).success).toBe(true)
  })

  // #66 review (MINEUR 6) — parité create/edit : durationUnit requis si type='duration'.
  it('refine BR-EVE-004 : rejette type=duration sans durationUnit', () => {
    const res = eventEditSchema.safeParse({
      title: 'Titre',
      type: 'duration',
      durationValue: 3,
    })
    expect(res.success).toBe(false)
    if (!res.success) {
      expect(res.error.issues.some((i) => i.path.includes('durationUnit'))).toBe(true)
    }
  })

  it('refine BR-EVE-004 : accepte type=duration avec durationUnit', () => {
    const res = eventEditSchema.safeParse({
      title: 'Titre',
      type: 'duration',
      durationValue: 3,
      durationUnit: 'days',
    })
    expect(res.success).toBe(true)
  })

  it('refine BR-EVE-004 : type=single n’exige pas durationUnit', () => {
    expect(eventEditSchema.safeParse({ title: 'T', type: 'single' }).success).toBe(true)
  })
})
