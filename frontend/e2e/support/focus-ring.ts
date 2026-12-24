import type { Locator, Page } from '@playwright/test'
import {
  assertFocusVisible,
  captureRegion,
  contrastRatio,
  MIN_UNANIMITY,
  mode,
  settleForMeasurement,
  toHex,
  WCAG_NON_TEXT,
  type Box,
  type PixelSample,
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
 * la liste des langues, le trait touche la bordure du panneau par l'extérieur. Sur un bouton
 * rond à densité 1, l'arc du trait mord sur l'interstice : le fond se lit alors au-delà.
 *
 * UNANIMITÉ : le trait et le fond suivent la règle de `pixel.ts`, sous `MIN_UNANIMITY` on
 * LÈVE au lieu de publier un ratio. Contre-épreuve : `src/__tests__/e2e-focus-ring.test.ts`.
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
  /** Contraste de la ligne la plus contrastée du trait contre le fond ; 1 sans trait. */
  ratio: number
  stroke: string | null
  background: string | null
}

export type Ring = Record<Side, RingSide>

/** Accès à une capture, en coordonnées CSS de page (rendu par `captureRegion`). */
export type Read = (x: number, y: number) => Rgb

export interface RingGeometry {
  box: Box
  viewport: { width: number; height: number }
  /** `devicePixelRatio` de la capture. */
  scale: number
  radiusPx: number
  /** Trait peint à l'intérieur de la boîte (`outline-offset` négatif) : px CSS à lire dedans. */
  insidePx?: number
}

export interface RingOptions extends Pick<RingGeometry, 'insidePx'> {
  /** Élément qui porte le trait quand ce n'est pas l'élément focalisé (interrupteur). */
  visual?: Locator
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
  await page.waitForFunction(
    (dark) => document.documentElement.classList.contains('dark') === dark,
    theme === 'dark',
  )
}

async function boxOf(locator: Locator): Promise<Box> {
  const box = await locator.boundingBox()
  if (box == null) throw new Error("boundingBox() nulle : l'élément n'est pas rendu")
  return box
}

/** Une ligne de pixels périphériques parallèle au bord. */
interface Row {
  samples: PixelSample[]
  /** Part des pixels que le focus a changés. */
  changedShare: number
}

/** Couleur d'une ligne qui entre dans un ratio. LÈVE si la ligne est hétérogène. */
function unanimousColor(row: Row, name: string, side: Side): Rgb {
  const { rgb, unanimity } = mode(row.samples)
  if (unanimity < MIN_UNANIMITY) {
    throw new Error(
      `Ratio NON publié : unanimité ${(unanimity * 100).toFixed(0)}% sur ${name} (côté ${side}, ` +
        `seuil ${(MIN_UNANIMITY * 100).toFixed(0)}%). La couleur modale (${toHex(rgb)}) n'est ` +
        `celle de rien : dégradé, arc ou bande à cheval sur deux zones.`,
    )
  }
  return rgb
}

function readSide(
  side: Side,
  { box, viewport, scale, radiusPx, insidePx = 0 }: RingGeometry,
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

  const rowAt = (offset: number): Row | null => {
    const across = outward < 0 ? edge - 1 - offset : edge + offset
    const limit = (horizontal ? viewport.height : viewport.width) * scale
    if (across < 0 || across >= limit) return null
    const samples: PixelSample[] = []
    let changed = 0
    for (let along = from; along < to; along += 1) {
      const [x, y] = horizontal ? [along / scale, across / scale] : [across / scale, along / scale]
      const rgb = focused(x, y)
      const before = blurred(x, y)
      const delta = Math.max(
        Math.abs(rgb.r - before.r),
        Math.abs(rgb.g - before.g),
        Math.abs(rgb.b - before.b),
      )
      if (delta > CHANGE_THRESHOLD) changed += 1
      samples.push({ x, y, rgb, hex: toHex(rgb) })
    }
    return { samples, changedShare: changed / samples.length }
  }

  const strokeRows: Row[] = []
  let gap: Row | null = null
  let beyond: Row | null = null
  // Départ à 1 px périphérique : à densité fractionnaire, la surface de la commande peut
  // déborder d'un pixel sur sa boîte arrondie, et elle change aussi au focus.
  const first = insidePx > 0 ? -Math.round(insidePx * scale) : 1
  for (let o = first; o < REACH_PX * scale && beyond == null; o += 1) {
    const row = rowAt(o)
    if (row == null) break
    if (row.changedShare >= ROW_SHARE) strokeRows.push(row)
    // Le fond est une ligne que le trait ne touche pas du tout, même par anticrénelage.
    else if (row.changedShare === 0) {
      if (strokeRows.length > 0) beyond = row
      else gap = row
    }
  }
  const backgroundRow = gap ?? beyond
  if (strokeRows.length === 0 || backgroundRow == null) {
    return { thicknessPx: 0, ratio: 1, stroke: null, background: null }
  }
  const background = unanimousColor(backgroundRow, 'le fond', side)

  // L'anticrénelage ne fait que diluer le trait dans le fond : sa couleur est celle de la
  // ligne la plus couverte. Sans risque d'attraper un voisin, qui ne change pas au focus.
  const contrastOf = (row: Row): number => contrastRatio(mode(row.samples).rgb, background)
  const core = strokeRows.reduce((a, b) => (contrastOf(b) > contrastOf(a) ? b : a))
  const stroke = unanimousColor(core, 'le trait de focus', side)

  // L'épaisseur se compte pixel par pixel : les lignes de bord d'un arc sont hétérogènes par
  // nature, leur couleur modale ne dirait rien.
  const isPainted = ({ samples }: Row): boolean =>
    samples.filter(({ rgb }) => contrastRatio(rgb, background) >= WCAG_NON_TEXT).length >=
    samples.length * ROW_SHARE
  return {
    thicknessPx: strokeRows.filter(isPainted).length / scale,
    ratio: contrastRatio(stroke, background),
    stroke: toHex(stroke),
    background: toHex(background),
  }
}

/** Lit les quatre côtés sur deux captures de la même zone, avec puis sans le focus. */
export function readRing(geometry: RingGeometry, focused: Read, blurred: Read): Ring {
  return Object.fromEntries(
    SIDES.map((side) => [side, readSide(side, geometry, focused, blurred)]),
  ) as Ring
}

/**
 * Mesure l'indicateur de `target`, déjà focalisé au clavier, dans les deux thèmes.
 * RETIRE le focus : l'atteindre de nouveau avant de poursuivre au clavier.
 */
export async function measureRing(
  page: Page,
  target: Locator,
  { visual = target, insidePx }: RingOptions = {},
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
  const after = await boxOf(visual)
  if (JSON.stringify(after) !== JSON.stringify(box)) {
    throw new Error(
      `la commande a bougé entre les deux captures : ${JSON.stringify(box)} puis ${JSON.stringify(after)}`,
    )
  }

  const geometry: RingGeometry = { box, viewport, scale, radiusPx, insidePx }
  return {
    light: readRing(geometry, focused.light, blurred.light),
    dark: readRing(geometry, focused.dark, blurred.dark),
  }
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
