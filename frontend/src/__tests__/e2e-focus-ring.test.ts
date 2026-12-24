import { describe, expect, it } from 'vitest'

import { readRing, type Read, type Ring, type RingGeometry } from '../../e2e/support/focus-ring'
import { WCAG_NON_TEXT, type Rgb, type Side } from '../../e2e/support/pixel'

/**
 * CONTRE-ÉPREUVE DE LA SONDE `e2e/support/focus-ring.ts` (#419).
 *
 * La spec `e2e/sprint-419-focus-surfaces.spec.ts` ne mesure que des contours sains : son vert
 * ne dit pas que la sonde saurait voir un défaut. On lui donne ici des images fabriquées, sans
 * navigateur, comme `e2e-pixel-guards.test.ts` le fait pour `pixel.ts`. Chaque cas rougit si la
 * garde qu'il vise est retirée.
 */

const rgb = (hex: string): Rgb => ({
  r: parseInt(hex.slice(1, 3), 16),
  g: parseInt(hex.slice(3, 5), 16),
  b: parseInt(hex.slice(5, 7), 16),
})

const FOCUS = rgb('#0e5fc4')
const SURFACE = rgb('#ffffff')
const PALE = rgb('#e6e7eb')
const INTRUDER = rgb('#7a0000')
const BORDER = rgb('#16181d')

const GEOMETRY: RingGeometry = {
  box: { x: 40, y: 40, width: 80, height: 40 },
  viewport: { width: 200, height: 200 },
  scale: 1,
  radiusPx: 0,
}
const SIDES: readonly Side[] = ['top', 'right', 'bottom', 'left']

/** Distance CSS entre un pixel et la boîte, côté extérieur ; négative dedans. */
function distance(x: number, y: number): number {
  const { box } = GEOMETRY
  const pixel = 1 / GEOMETRY.scale
  return Math.max(
    box.x - x - pixel,
    x - (box.x + box.width),
    box.y - y - pixel,
    y - (box.y + box.height),
  )
}

const plain: Read = () => SURFACE

/** Contour du DS par défaut : 2 px, à 2 px de la boîte. */
function outlined({
  color = () => FOCUS,
  widthPx = 2,
  clipped = () => false,
  under = plain,
}: {
  color?: Read
  widthPx?: number
  clipped?: (x: number, y: number) => boolean
  under?: Read
} = {}): Read {
  return (x, y) => {
    const d = distance(x, y)
    return d >= 2 && d < 2 + widthPx && !clipped(x, y) ? color(x, y) : under(x, y)
  }
}

/** Le jugement de la spec : chaque côté à 3:1 ou plus, sur `minPx` au moins. */
const failingSides = (ring: Ring, minPx = 2): Side[] =>
  SIDES.filter((side) => ring[side].ratio < WCAG_NON_TEXT || ring[side].thicknessPx < minPx)

const striped =
  (a: Rgb, b: Rgb): Read =>
  (x, y) =>
    (Math.round(x) + Math.round(y)) % 2 === 0 ? a : b

describe('focus-ring — un contour sain est reconnu', () => {
  it('mesure 2 px à 6,08:1 sur les quatre côtés', () => {
    const ring = readRing(GEOMETRY, outlined(), plain)
    expect(failingSides(ring)).toEqual([])
    for (const side of SIDES) {
      expect(ring[side]).toMatchObject({
        thicknessPx: 2,
        stroke: '#0e5fc4',
        background: '#ffffff',
      })
      expect(ring[side].ratio).toBeCloseTo(6.08, 2)
    }
  })

  it('prend pour fond l’interstice, pas la bordure qui touche le trait par l’extérieur', () => {
    const bordered: Read = (x, y) => (distance(x, y) === 4 ? BORDER : SURFACE)
    const ring = readRing(GEOMETRY, outlined({ under: bordered }), bordered)
    expect(failingSides(ring)).toEqual([])
    expect(ring.top.background).toBe('#ffffff')
  })

  it('lit le fond au-delà du trait quand un arc mord sur l’interstice', () => {
    // Bouton rond à densité 1 : la moitié de l'interstice est teintée par l'anticrénelage.
    const bitten: Read = (x, y) =>
      distance(x, y) === 1 && (x + y) % 2 === 0 ? rgb('#c0d4ef') : outlined()(x, y)
    const ring = readRing({ ...GEOMETRY, radiusPx: 999 }, bitten, plain)
    expect(ring.top.background).toBe('#ffffff')
    expect(failingSides(ring)).toEqual([])
  })
})

describe('focus-ring — un contour défaillant est refusé', () => {
  it('absent : une bordure permanente autour de la commande n’est pas un trait', () => {
    const bordered = outlined()
    const ring = readRing(GEOMETRY, bordered, bordered)
    expect(failingSides(ring)).toEqual([...SIDES])
    expect(ring.top).toEqual({ thicknessPx: 0, ratio: 1, stroke: null, background: null })
  })

  it('rogné d’un côté : seul ce côté est refusé', () => {
    const clipped = (x: number): boolean => x >= GEOMETRY.box.x + GEOMETRY.box.width
    expect(failingSides(readRing(GEOMETRY, outlined({ clipped }), plain))).toEqual(['right'])
  })

  it('rogné sur la moitié d’un côté : ce côté est refusé', () => {
    const clipped = (x: number, y: number): boolean => y < GEOMETRY.box.y && x < 80
    expect(failingSides(readRing(GEOMETRY, outlined({ clipped }), plain))).toEqual(['top'])
  })

  it('trop pâle : le trait est vu, mais sous 3:1 et sans épaisseur utile', () => {
    const ring = readRing(GEOMETRY, outlined({ color: () => PALE }), plain)
    expect(failingSides(ring)).toEqual([...SIDES])
    expect(ring.top.stroke).toBe('#e6e7eb')
    expect(ring.top.thicknessPx).toBe(0)
  })

  it('trop fin : un trait de 1 px reste sous les 2 px exigés, à densité 1 comme à 2', () => {
    const thin = outlined({ widthPx: 1 })
    for (const scale of [1, 2]) {
      const ring = readRing({ ...GEOMETRY, scale }, thin, plain)
      expect(ring.bottom.thicknessPx, `densité ${scale}`).toBe(1)
      expect(ring.bottom.ratio, `densité ${scale}`).toBeGreaterThanOrEqual(WCAG_NON_TEXT)
      expect(failingSides(ring), `densité ${scale}`).toContain('bottom')
    }
  })

  it('trait hétérogène : lève au lieu de publier un ratio', () => {
    expect(() => readRing(GEOMETRY, outlined({ color: striped(FOCUS, INTRUDER) }), plain)).toThrow(
      /Ratio NON publié : unanimité 50% sur le trait de focus \(côté top/,
    )
  })

  it('fond hétérogène : lève au lieu de publier un ratio', () => {
    const under = striped(SURFACE, PALE)
    expect(() => readRing(GEOMETRY, outlined({ under }), under)).toThrow(
      /Ratio NON publié : unanimité 50% sur le fond \(côté top/,
    )
  })
})
