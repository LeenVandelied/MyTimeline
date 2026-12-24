import { expect, type Locator, type Page } from '@playwright/test'
import {
  assertFocusVisible,
  captureRegion,
  contrastRatio,
  settleForMeasurement,
  WCAG_NON_TEXT,
  type Rgb,
  type Side,
} from './pixel'

/**
 * #419 — Mesure d'un indicateur de focus par DIFFÉRENCE de pixels peints.
 *
 * On capture la commande focalisée, puis la même zone une fois le focus retiré : ce
 * qui change AUTOUR de la boîte est l'indicateur, quels que soient son style déclaré,
 * sa couleur ou le thème. Une bordure voisine ne change pas, elle ne peut donc pas être
 * prise pour le trait (PIT-S58-001).
 *
 * Le FOND est lu dans l'interstice entre la commande et le trait, comme au sprint 62 : dans
 * la liste des langues, le trait touche la bordure du panneau par l'extérieur.
 *
 * La lecture se fait en pixels PÉRIPHÉRIQUES, sur une capture calée sur un multiple de
 * 4 px CSS : à densité 1,25 un trait de 2 px n'occupe que 2 pixels, et un cadrage
 * fractionnaire rééchantillonnerait l'image. Les fenêtres de mesure doivent donc avoir
 * des dimensions multiples de 4.
 */

export const THEMES = ['light', 'dark'] as const
export type Theme = (typeof THEMES)[number]

const SIDES: readonly Side[] = ['top', 'right', 'bottom', 'left']
/** Zone lue au-delà de la boîte, en px CSS. */
const REACH_PX = 8
const GRID_PX = 4
/** Écart de canal sous lequel deux captures sont tenues pour identiques. */
const CHANGE_THRESHOLD = 8
/** Part des échantillons qui doit avoir changé pour qu'une ligne compte comme trait. */
const ROW_SHARE = 0.6
/** Portion centrale lue sur un bord sans côté droit (bouton rond). */
const ROUND_BAND_PX = 4

export interface RingSide {
  /** Épaisseur peinte à 3:1 ou plus contre le fond, en px CSS. */
  thicknessPx: number
  /** Contraste du trait contre le fond qui le borde ; 1 sans trait. */
  ratio: number
  stroke: string | null
  background: string | null
}

export type Ring = Record<Side, RingSide>

interface Box {
  x: number
  y: number
  width: number
  height: number
}
type Read = (x: number, y: number) => Rgb

export interface RingOptions {
  /** Élément qui porte le trait quand ce n'est pas l'élément focalisé (interrupteur). */
  visual?: Locator
  /** Trait peint à l'intérieur de la boîte (`outline-offset` négatif) : px CSS à lire dedans. */
  insidePx?: number
}

const hex = (c: Rgb): string =>
  `#${[c.r, c.g, c.b].map((v) => v.toString(16).padStart(2, '0')).join('')}`

function modal(pixels: Rgb[]): Rgb {
  const tally = new Map<string, { rgb: Rgb; count: number }>()
  for (const rgb of pixels) {
    const entry = tally.get(hex(rgb)) ?? { rgb, count: 0 }
    entry.count += 1
    tally.set(hex(rgb), entry)
  }
  return [...tally.values()].reduce((a, b) => (b.count > a.count ? b : a)).rgb
}

async function shoot(page: Page, box: Box): Promise<Read> {
  const x = Math.floor((box.x - REACH_PX) / GRID_PX) * GRID_PX
  const y = Math.floor((box.y - REACH_PX) / GRID_PX) * GRID_PX
  const right = Math.ceil((box.x + box.width + REACH_PX) / GRID_PX) * GRID_PX
  const bottom = Math.ceil((box.y + box.height + REACH_PX) / GRID_PX) * GRID_PX
  return captureRegion(page, { x, y, width: right - x, height: bottom - y }, 0)
}

async function setTheme(page: Page, theme: Theme): Promise<void> {
  await page.emulateMedia({ colorScheme: theme })
  await expect
    .poll(() => page.evaluate(() => document.documentElement.classList.contains('dark')))
    .toBe(theme === 'dark')
}

async function boxOf(locator: Locator): Promise<Box> {
  const box = await locator.boundingBox()
  if (box == null) throw new Error("boundingBox() nulle : l'élément n'est pas rendu")
  return box
}

function readSide(
  side: Side,
  box: Box,
  scale: number,
  radiusPx: number,
  insidePx: number,
  viewport: { width: number; height: number },
  focused: Read,
  blurred: Read,
): RingSide {
  const horizontal = side === 'top' || side === 'bottom'
  const start = horizontal ? box.x : box.y
  const length = horizontal ? box.width : box.height
  const straight = length - 2 * Math.min(radiusPx, length / 2)
  const band = straight >= 2 * ROUND_BAND_PX ? straight * 0.8 : ROUND_BAND_PX
  const from = Math.ceil((start + (length - band) / 2) * scale)
  const to = Math.floor((start + (length + band) / 2) * scale)
  const edge = Math.round(
    scale * { top: box.y, bottom: box.y + box.height, left: box.x, right: box.x + box.width }[side],
  )
  const outward = side === 'top' || side === 'left' ? -1 : 1

  const rowAt = (offset: number): Array<[Rgb, Rgb]> | null => {
    const across = outward < 0 ? edge - 1 - offset : edge + offset
    const limit = (horizontal ? viewport.height : viewport.width) * scale
    if (across < 0 || across >= limit) return null
    const row: Array<[Rgb, Rgb]> = []
    for (let along = from; along < to; along += 1) {
      const [x, y] = horizontal ? [along / scale, across / scale] : [across / scale, along / scale]
      row.push([focused(x, y), blurred(x, y)])
    }
    return row
  }
  const changed = ([a, b]: [Rgb, Rgb]): boolean =>
    Math.max(Math.abs(a.r - b.r), Math.abs(a.g - b.g), Math.abs(a.b - b.b)) > CHANGE_THRESHOLD

  const rows: Rgb[] = []
  let gap: Rgb | null = null
  let beyond: Rgb | null = null
  // Départ à 1 px périphérique : à densité fractionnaire, la surface de la commande peut
  // déborder d'un pixel sur sa boîte arrondie, et elle change aussi au focus.
  const first = insidePx > 0 ? -Math.round(insidePx * scale) : 1
  for (let o = first; o < REACH_PX * scale; o += 1) {
    const row = rowAt(o)
    if (row == null) break
    const share = row.filter(changed).length / row.length
    const color = modal(row.map(([f]) => f))
    if (share >= ROW_SHARE) rows.push(color)
    else if (rows.length > 0) {
      beyond = color
      break
    } else gap = color
  }
  // Trait collé à la commande : pas d'interstice, on se rabat sur le fond extérieur.
  const background = gap ?? beyond
  if (rows.length === 0 || background == null) {
    return { thicknessPx: 0, ratio: 1, stroke: null, background: null }
  }
  // L'anticrénelage ne fait que diluer le trait dans le fond : sa couleur est celle de la
  // ligne la plus couverte. Sans risque d'attraper un voisin, qui ne change pas au focus.
  const ratios = rows.map((color) => contrastRatio(color, background))
  const ratio = Math.max(...ratios)
  return {
    thicknessPx: ratios.filter((value) => value >= WCAG_NON_TEXT).length / scale,
    ratio,
    stroke: hex(rows[ratios.indexOf(ratio)]),
    background: hex(background),
  }
}

/**
 * Mesure l'indicateur de `target`, déjà focalisé au clavier, dans les deux thèmes.
 * RETIRE le focus : l'atteindre de nouveau avant de poursuivre au clavier.
 */
export async function measureRing(
  page: Page,
  target: Locator,
  { visual = target, insidePx = 0 }: RingOptions = {},
): Promise<Record<Theme, Ring>> {
  const viewport = page.viewportSize()
  if (viewport == null) throw new Error('viewport inconnu')
  await settleForMeasurement(page)
  await assertFocusVisible(target)
  const box = await boxOf(visual)
  const { scale, radiusPx } = await visual.evaluate((el) => ({
    scale: window.devicePixelRatio,
    radiusPx: parseFloat(getComputedStyle(el).borderTopLeftRadius),
  }))

  const shootThemes = async (): Promise<Record<Theme, Read>> => {
    const shots = {} as Record<Theme, Read>
    for (const theme of THEMES) {
      await setTheme(page, theme)
      await settleForMeasurement(page)
      shots[theme] = await shoot(page, box)
    }
    return shots
  }

  const focused = await shootThemes()
  await assertFocusVisible(target)
  await target.evaluate((el) => (el as HTMLElement).blur())
  const blurred = await shootThemes()
  expect(await boxOf(visual), 'la commande a bougé entre les deux captures').toEqual(box)

  const rings = {} as Record<Theme, Ring>
  for (const theme of THEMES) {
    rings[theme] = Object.fromEntries(
      SIDES.map((side) => [
        side,
        readSide(side, box, scale, radiusPx, insidePx, viewport, focused[theme], blurred[theme]),
      ]),
    ) as Ring
  }
  return rings
}

/** Une ligne par côté, pour le compte rendu et les messages d'échec. */
export function formatRing(ring: Ring): string {
  return SIDES.map((side) => {
    const s = ring[side]
    return s.stroke == null
      ? `${side} : aucun trait`
      : `${side} : ${s.thicknessPx.toFixed(2)} px, ${s.stroke} sur ${s.background}, ${s.ratio.toFixed(2)}:1`
  }).join(' | ')
}
