import { describe, expect, it } from 'vitest'
import type { FullCalendarEvent } from '@/types/event'
import { LANE_GAP_PX, MOBILE_MORE_BUTTON_PX, layoutLane } from './lane-layout'
import {
  LABEL_CHAR_WIDTH_PX,
  LABEL_MAX_WIDTH_PX,
  OUTSIDE_LABEL_GAP_PX,
  OUTSIDE_LABEL_PADDING_PX,
  PIN_LABEL_OFFSET_PX,
  RECURRENCE_PREFIX_CHARS,
  applyLabelReserves,
  estimateLabelWidthPx,
  fitMarginsForTrailReserve,
  outsideLabelMaxPx,
  outsideLabelTrailPx,
  pinFootprintPx,
  pinLabelMaxPx,
  trailingLabelReservePx,
} from './label-reserve'
import {
  DAY_WIDTH_PX,
  FIT_EDGE_AIR_PX,
  FIT_MARGINS_PX,
  PIN_FOOTPRINT_PX,
  computeFit,
  displayedEventDayExtent,
  indexEventsByResource,
  positionEvents,
  type PositionedEvent,
} from './zoom'

/** Titre « allemand long » (44 caractères) : dépasse l'emprise historique de 100 px. */
const LONG_DE = 'Kfz-Haftpflichtversicherungsbeitragserhöhung'
/** Titres en minuscules : l'estimation de base (caractères × chasse) s'y applique seule (#752). */
const SHORT = 'garantie'
/** Titre moyen (23 caractères) : au-delà du plancher, en deçà du plafond. */
const MID = 'steuererklärung abgeben'

describe('#746 estimation de largeur de libellé (pure, sans DOM)', () => {
  it('nombre de caractères × chasse moyenne de la vue, arrondi au pixel supérieur', () => {
    expect(estimateLabelWidthPx(SHORT, false, 'desktop')).toBe(
      Math.ceil(8 * LABEL_CHAR_WIDTH_PX.desktop),
    )
    expect(estimateLabelWidthPx(SHORT, false, 'mobile')).toBe(
      Math.ceil(8 * LABEL_CHAR_WIDTH_PX.mobile),
    )
  })

  it('le glyphe de série `↻ ` est compté', () => {
    expect(estimateLabelWidthPx(SHORT, true, 'desktop')).toBe(
      Math.ceil((8 + RECURRENCE_PREFIX_CHARS) * LABEL_CHAR_WIDTH_PX.desktop),
    )
  })

  it('compte les points de code (un emoji = un caractère)', () => {
    expect(estimateLabelWidthPx('🦷', false, 'desktop')).toBe(
      Math.ceil(LABEL_CHAR_WIDTH_PX.desktop),
    )
  })

  it('déterministe : même entrée, même sortie', () => {
    expect(estimateLabelWidthPx(LONG_DE, true, 'mobile')).toBe(
      estimateLabelWidthPx(LONG_DE, true, 'mobile'),
    )
  })
})

describe('#746 emprise d’un ponctuel', () => {
  it('libellé court : PLANCHER = emprise historique (100 desktop / 90 mobile)', () => {
    expect(pinFootprintPx(SHORT, false, 'desktop')).toBe(PIN_FOOTPRINT_PX.desktop)
    expect(pinFootprintPx(SHORT, false, 'mobile')).toBe(PIN_FOOTPRINT_PX.mobile)
    expect(pinFootprintPx('', false, 'desktop')).toBe(PIN_FOOTPRINT_PX.desktop)
  })

  it('libellé moyen : décalage de départ (x + 11) + largeur estimée', () => {
    const footprint = pinFootprintPx(MID, false, 'desktop')
    expect(PIN_LABEL_OFFSET_PX).toBe(11)
    expect(footprint).toBe(11 + Math.ceil(23 * LABEL_CHAR_WIDTH_PX.desktop))
    expect(footprint).toBeGreaterThan(PIN_FOOTPRINT_PX.desktop)
    expect(footprint).toBeLessThan(PIN_LABEL_OFFSET_PX + LABEL_MAX_WIDTH_PX)
  })

  it('libellé allemand long (44 car.) : plafonné, le CSS coupe le reste', () => {
    expect(pinFootprintPx(LONG_DE, false, 'desktop')).toBe(PIN_LABEL_OFFSET_PX + LABEL_MAX_WIDTH_PX)
  })

  it('récurrent : le préfixe `↻ ` élargit l’emprise', () => {
    const title = 'Contrôle technique'
    expect(pinFootprintPx(title, true, 'desktop')).toBeGreaterThan(
      pinFootprintPx(title, false, 'desktop'),
    )
  })

  it('PLAFOND : 11 + 240 px, quelle que soit la longueur', () => {
    const huge = 'x'.repeat(200)
    expect(pinFootprintPx(huge, true, 'desktop')).toBe(PIN_LABEL_OFFSET_PX + LABEL_MAX_WIDTH_PX)
    expect(pinFootprintPx(huge, false, 'mobile')).toBe(PIN_LABEL_OFFSET_PX + LABEL_MAX_WIDTH_PX)
  })

  it('largeur max du libellé = emprise − décalage (le libellé finit AU bord réservé)', () => {
    expect(pinLabelMaxPx(100)).toBe(89)
    expect(pinLabelMaxPx(PIN_LABEL_OFFSET_PX + LABEL_MAX_WIDTH_PX)).toBe(LABEL_MAX_WIDTH_PX)
    expect(pinLabelMaxPx(5)).toBe(0)
  })
})

describe('#746 emprise du libellé extérieur de secours', () => {
  it('écart 6 px + boîte (padding 8 + texte estimé)', () => {
    expect(outsideLabelTrailPx(SHORT, false)).toBe(
      OUTSIDE_LABEL_GAP_PX + OUTSIDE_LABEL_PADDING_PX + Math.ceil(8 * LABEL_CHAR_WIDTH_PX.desktop),
    )
    expect(outsideLabelTrailPx(SHORT, true)).toBeGreaterThan(outsideLabelTrailPx(SHORT, false))
  })

  it('boîte plafonnée à 240 px ; max-width CSS = emprise − écart', () => {
    const trail = outsideLabelTrailPx('x'.repeat(200), false)
    expect(trail).toBe(OUTSIDE_LABEL_GAP_PX + LABEL_MAX_WIDTH_PX)
    expect(outsideLabelMaxPx(trail)).toBe(LABEL_MAX_WIDTH_PX)
  })
})

function fcEvent(
  id: string,
  start: string,
  end: string,
  over: { type?: 'single' | 'duration'; color?: string; recurring?: boolean; title?: string } = {},
): FullCalendarEvent {
  return {
    id,
    title: over.title ?? id,
    start,
    end,
    allDay: true,
    resourceId: 'r1',
    color: over.color ?? '#1D4ED8',
    extendedProps: {
      productId: 'r1',
      productName: 'P',
      category: 'C',
      type: over.type ?? 'duration',
      ...(over.recurring ? { isRecurring: true, recurrenceUnit: 'MONTH' } : {}),
    },
  }
}

const rangeStart = new Date(2026, 6, 1)
const now = new Date(2026, 6, 1)

describe('#746 applyLabelReserves', () => {
  const place = (events: FullCalendarEvent[], view: 'desktop' | 'mobile') => {
    const floor = view === 'desktop' ? PIN_FOOTPRINT_PX.desktop : PIN_FOOTPRINT_PX.mobile
    return applyLabelReserves(positionEvents(events, rangeStart, 12, now, 6, floor), view).get(
      'r1',
    )!
  }

  it('pin à titre long : `widthPx` élargi ; pin court : objet INCHANGÉ (identité gardée)', () => {
    const shortPin = fcEvent('s', '2026-07-05', '2026-07-05', { type: 'single', title: SHORT })
    const longPin = fcEvent('l', '2026-07-05', '2026-07-05', { type: 'single', title: LONG_DE })
    const scaled = positionEvents([shortPin, longPin], rangeStart, 12, now).get('r1')!
    const [s, l] = applyLabelReserves(new Map([['r1', scaled]]), 'desktop').get('r1')!
    expect(s).toBe(scaled[0])
    expect(l.widthPx).toBe(pinFootprintPx(LONG_DE, false, 'desktop'))
  })

  it('barre : `widthPx` (largeur PEINTE) jamais touché', () => {
    const lowContrast = fcEvent('b', '2026-07-05', '2026-07-10', { color: '#787878' })
    const [b] = place([lowContrast], 'desktop')
    expect(b.widthPx).toBe(5 * 12)
  })

  it('barre à faible contraste (desktop) : `labelTrailPx` = emprise du libellé extérieur', () => {
    const lowContrast = fcEvent('b', '2026-07-05', '2026-07-10', {
      color: '#787878',
      recurring: true,
      title: LONG_DE,
    })
    const [b] = place([lowContrast], 'desktop')
    expect(b.labelTrailPx).toBe(outsideLabelTrailPx(LONG_DE, true))
  })

  it('barre lisible dedans : aucune réserve ; mobile : jamais de libellé extérieur', () => {
    const readable = fcEvent('r', '2026-07-05', '2026-07-10', { color: '#1D4ED8' })
    const lowContrast = fcEvent('b', '2026-07-05', '2026-07-10', { color: '#787878' })
    expect(place([readable], 'desktop')[0].labelTrailPx).toBeUndefined()
    expect(place([lowContrast], 'mobile')[0].labelTrailPx).toBeUndefined()
  })

  it('mobile : police 12,5 px et plancher 90 px', () => {
    const longPin = fcEvent('l', '2026-07-05', '2026-07-05', { type: 'single', title: LONG_DE })
    const shortPin = fcEvent('s', '2026-07-05', '2026-07-05', { type: 'single', title: SHORT })
    const [l, s] = place([longPin, shortPin], 'mobile')
    expect(l.widthPx).toBe(pinFootprintPx(LONG_DE, false, 'mobile'))
    expect(s.widthPx).toBe(90)
  })
})

describe('#746 layoutLane consomme les réserves de libellé', () => {
  /** Pin à J+4 puis barre à J+13 (108 px plus loin au zoom Mois, 12 px/j). */
  const lane = (pinTitle: string, view: 'desktop' | 'mobile') => {
    const floor = view === 'desktop' ? PIN_FOOTPRINT_PX.desktop : PIN_FOOTPRINT_PX.mobile
    return applyLabelReserves(
      positionEvents(
        [
          fcEvent('pin', '2026-07-05', '2026-07-05', { type: 'single', title: pinTitle }),
          fcEvent('next', '2026-07-14', '2026-07-16'),
        ],
        rangeStart,
        12,
        now,
        6,
        floor,
      ),
      view,
    ).get('r1')!
  }

  it('desktop : un titre court tient sur une rangée, un titre long en ouvre une seconde', () => {
    const opts = { gapPx: LANE_GAP_PX.desktop }
    expect(layoutLane(lane(SHORT, 'desktop'), opts).rows).toBe(1)
    expect(layoutLane(lane(LONG_DE, 'desktop'), opts).rows).toBe(2)
  })

  it('mobile (avec le `⋯` réservé) : même bascule', () => {
    const opts = { gapPx: LANE_GAP_PX.mobile, trailingPx: MOBILE_MORE_BUTTON_PX }
    // 108 px < 90 + 44 + 10 : déjà deux rangées au zoom Mois ; on écarte à J+20 (192 px).
    const spaced = (title: string) =>
      applyLabelReserves(
        positionEvents(
          [
            fcEvent('pin', '2026-07-05', '2026-07-05', { type: 'single', title }),
            fcEvent('next', '2026-07-21', '2026-07-23'),
          ],
          rangeStart,
          12,
          now,
          6,
          PIN_FOOTPRINT_PX.mobile,
        ),
        'mobile',
      ).get('r1')!
    expect(layoutLane(spaced(SHORT), opts).rows).toBe(1)
    expect(layoutLane(spaced(LONG_DE), opts).rows).toBe(2)
  })

  it('libellé extérieur : la barre à faible contraste suivie de près ouvre une rangée', () => {
    const opts = { gapPx: LANE_GAP_PX.desktop }
    const events = (color: string): PositionedEvent[] =>
      applyLabelReserves(
        positionEvents(
          [
            fcEvent('bar', '2026-07-05', '2026-07-08', {
              color,
              title: 'Renouvellement assurance',
            }),
            // Barre J+4 → J+7 : fin à 84 px ; suivante à J+10 = 120 px, 36 px plus loin.
            fcEvent('next', '2026-07-11', '2026-07-13'),
          ],
          rangeStart,
          12,
          now,
        ),
        'desktop',
      ).get('r1')!
    expect(layoutLane(events('#1D4ED8'), opts).rows).toBe(1)
    expect(layoutLane(events('#787878'), opts).rows).toBe(2)
  })
})

describe('#804 (suite) — réserve de queue du recadrage F', () => {
  // rangeStart = 01/07 : le 05/07 est le jour 4, le 10/07 le jour 9.
  const index = (events: FullCalendarEvent[]) => indexEventsByResource(events, rangeStart, now)
  const reserveAt = (events: FullCalendarEvent[], endDay: number, ids = ['r1']) =>
    trailingLabelReservePx(index(events), ids, endDay)
  const pin = (id: string, day: string, title: string) =>
    fcEvent(id, day, day, { type: 'single', title })

  it('pin de queue à titre court : plancher 100 px (= défaut #804, marges inchangées)', () => {
    expect(reserveAt([pin('s', '2026-07-10', SHORT)], 9)).toBe(PIN_FOOTPRINT_PX.desktop)
    expect(fitMarginsForTrailReserve(PIN_FOOTPRINT_PX.desktop)).toEqual(FIT_MARGINS_PX.desktop)
  })

  it('pin de queue à titre long : réserve RÉELLE du rendu (`pinFootprintPx`, plafond 251)', () => {
    expect(reserveAt([pin('l', '2026-07-10', LONG_DE)], 9)).toBe(
      pinFootprintPx(LONG_DE, false, 'desktop'),
    )
    expect(reserveAt([pin('m', '2026-07-10', MID)], 9)).toBe(pinFootprintPx(MID, false, 'desktop'))
    expect(pinFootprintPx(MID, false, 'desktop')).toBeGreaterThan(PIN_FOOTPRINT_PX.desktop)
  })

  it('série : le glyphe `↻ ` compte, comme au rendu', () => {
    const recurring = fcEvent('r', '2026-07-10', '2026-07-10', {
      type: 'single',
      title: MID,
      recurring: true,
    })
    expect(reserveAt([recurring], 9)).toBe(pinFootprintPx(MID, true, 'desktop'))
  })

  it('un pin antérieur compte par son dépassement à l’échelle la plus serrée ; le plus large l’emporte', () => {
    const events = [pin('l', '2026-07-05', LONG_DE), pin('s', '2026-07-10', SHORT)]
    expect(reserveAt(events, 9)).toBe(240)
    const tie = [pin('s', '2026-07-10', SHORT), pin('m', '2026-07-10', MID)]
    expect(reserveAt(tie, 9)).toBe(pinFootprintPx(MID, false, 'desktop'))
  })

  it('barre de queue : libellé intérieur 0 ; libellé extérieur (faible contraste) réservé', () => {
    const readable = fcEvent('r', '2026-07-05', '2026-07-10', { color: '#1D4ED8', title: MID })
    const lowContrast = fcEvent('b', '2026-07-05', '2026-07-10', { color: '#787878', title: MID })
    expect(reserveAt([readable], 9)).toBe(0)
    expect(reserveAt([lowContrast], 9)).toBe(outsideLabelTrailPx(MID, false))
  })

  it('ressource non affichée : ignorée ; pin court antérieur : son dépassement à l’échelle la plus serrée', () => {
    const hidden = { ...pin('h', '2026-07-10', LONG_DE), resourceId: 'r2' }
    expect(reserveAt([hidden, pin('s', '2026-07-10', SHORT)], 9, ['r1'])).toBe(
      PIN_FOOTPRINT_PX.desktop,
    )
    expect(reserveAt([pin('s', '2026-07-05', SHORT)], 9)).toBe(89)
    expect(fitMarginsForTrailReserve(0)).toEqual(FIT_MARGINS_PX.desktop)
  })

  it('marges : trailPx = max(135, réserve + 35), leadPx inchangé', () => {
    const reserve = pinFootprintPx(LONG_DE, false, 'desktop')
    expect(fitMarginsForTrailReserve(reserve)).toEqual({
      leadPx: FIT_MARGINS_PX.desktop.leadPx,
      trailPx: reserve + FIT_EDGE_AIR_PX,
    })
  })

  it('cadrage : le libellé long du pin de queue tient dans la piste, le défaut le coupait', () => {
    // Piste utile 824 px (viewport 1000 − gouttière 176) ; pins aux jours 4 et 9.
    const events = [pin('a', '2026-07-05', SHORT), pin('l', '2026-07-10', LONG_DE)]
    const indexed = index(events)
    const extent = displayedEventDayExtent(indexed, ['r1'])!
    const reserve = trailingLabelReservePx(indexed, ['r1'], extent.endDay)
    const labelEndPx = (margins?: Parameters<typeof computeFit>[2]) => {
      const fit = computeFit(extent, 824, margins)!
      // #593 — position à l'échelle continue retenue par le cadrage.
      const dayWidth = fit.pxPerDay
      return (extent.endDay - fit.offsetDays) * dayWidth + reserve
    }
    // Contrôle négatif : marges par défaut (plancher 100) ⇒ libellé au-delà de la piste.
    expect(labelEndPx()).toBeGreaterThan(824)
    // Réserve réelle ⇒ fin du libellé à 35 px du bord droit.
    expect(labelEndPx(fitMarginsForTrailReserve(reserve))).toBeLessThanOrEqual(
      824 - FIT_EDGE_AIR_PX + 1e-9,
    )
  })
})

describe('#875 réserve de queue : libellé d’un pin antérieur au dernier jour', () => {
  // rangeStart = 01/07 : le 09/07 est le jour 8, le 10/07 le jour 9 (dernier jour).
  const index = (events: FullCalendarEvent[]) => indexEventsByResource(events, rangeStart, now)
  const pin = (id: string, day: string, title: string) =>
    fcEvent(id, day, day, { type: 'single', title })
  /** Titre de 31 caractères en minuscules (mesuré 204 px sous Linux, #874). */
  const LONG_31 = 'renouvellement assurance maison'

  it('trailing reserve counts a long pin placed one day before the last day', () => {
    const events = [pin('s', '2026-07-10', SHORT), pin('l', '2026-07-09', LONG_31)]
    const reserve = trailingLabelReservePx(index(events), ['r1'], 9)
    // Partie du libellé de la veille au-delà du dernier jour, au niveau semaine (34 px/j).
    const eveOverhangPx =
      PIN_LABEL_OFFSET_PX + estimateLabelWidthPx(LONG_31, false, 'desktop') - DAY_WIDTH_PX.week
    expect(eveOverhangPx).toBeGreaterThan(PIN_FOOTPRINT_PX.desktop)
    expect(reserve).toBeGreaterThanOrEqual(eveOverhangPx)
    expect(fitMarginsForTrailReserve(reserve).trailPx).toBeGreaterThanOrEqual(
      eveOverhangPx + FIT_EDGE_AIR_PX,
    )
  })
})

describe('#752 estimation contre les largeurs mesurées dans le navigateur', () => {
  /** Largeurs réelles (px, Chromium, 12 px, police des libellés de pin) de titres en capitales. */
  const MEASURED_UPPERCASE: ReadonlyArray<readonly [string, number]> = [
    ['RENOUVELLEMENT ASSURANCE HABITATION', 268.4],
    ['CONTRÔLE TECHNIQUE', 140.7],
    ['GARANTIE LAVE-LINGE', 136.9],
    ['KFZ-HAFTPFLICHTVERSICHERUNG', 205.3],
    ['STEUERERKLÄRUNG ABGEBEN', 187.0],
    ['CAR INSURANCE RENEWAL', 161.9],
    ['BOILER ANNUAL SERVICE', 152.2],
    ['REVISIÓN TÉCNICA DEL VEHÍCULO', 203.5],
    ['RENOVACIÓN DEL SEGURO DE HOGAR', 227.9],
  ]
  /** Largeur réelle (px) du glyphe de série `↻ ` dans la police du libellé. */
  const MEASURED_RECURRENCE_GLYPH_PX = 12.4
  /** Seuil retenu au plan : écart relatif toléré entre estimation et mesure. */
  const GAP = 0.1

  it('l’estimation des capitales et du glyphe de série reste dans l’écart retenu des largeurs mesurées', () => {
    const glyph = RECURRENCE_PREFIX_CHARS * LABEL_CHAR_WIDTH_PX.desktop
    // Même dénominateur que le contrôle navigateur : la largeur comptée.
    expect(Math.abs(MEASURED_RECURRENCE_GLYPH_PX - glyph) / glyph).toBeLessThanOrEqual(GAP)

    // Jamais en dessous de la mesure (sinon le libellé est coupé à tort).
    for (const [title, measured] of MEASURED_UPPERCASE) {
      expect(estimateLabelWidthPx(title, false, 'desktop'), title).toBeGreaterThanOrEqual(measured)
    }
    const gaps = MEASURED_UPPERCASE.map(
      ([title, measured]) => (estimateLabelWidthPx(title, false, 'desktop') - measured) / measured,
    )
    expect(gaps.reduce((a, b) => a + b, 0) / gaps.length).toBeLessThanOrEqual(GAP)
  })
})

describe('#874 titre de 31 caractères en minuscules, mesure Linux', () => {
  /** Mesuré sous Linux (Chromium, 12 px, image Playwright 1.61 noble), `e2e/sprint-874-label-width-linux.spec.ts`. */
  const TITLE = 'renouvellement assurance maison'
  const MEASURED_LINUX_PX = 204

  it('la réserve desktop couvre la largeur mesurée sous Linux, quel que soit l’OS du test', () => {
    expect(Array.from(TITLE)).toHaveLength(31)
    expect(estimateLabelWidthPx(TITLE, false, 'desktop')).toBeGreaterThanOrEqual(MEASURED_LINUX_PX)
    expect(pinLabelMaxPx(pinFootprintPx(TITLE, false, 'desktop'))).toBeGreaterThanOrEqual(
      MEASURED_LINUX_PX,
    )
  })

  it('mobile : une capitale n’est pas réservée plus étroite qu’avant le recalibrage (8,84 px)', () => {
    expect(estimateLabelWidthPx('A'.repeat(100), false, 'mobile')).toBeGreaterThanOrEqual(884)
  })
})
