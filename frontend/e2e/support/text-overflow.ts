import { expect, type Page } from '@playwright/test'

/**
 * SONDE DE DÉBORDEMENT HORIZONTAL — partagée par les specs de texte ×2 (#799, #865).
 *
 * DEUX SONDES, parce qu'une seule ment (PIT-S63-012, PIT-S77-002, et le cas « 0 fautif
 * sur une page qui déborde ») :
 *   1. le DOCUMENT : `scrollWidth <= clientWidth` (`html` et `body`) ;
 *   2. chaque élément PORTEUR DE TEXTE des sections : son contenu tient dans sa boîte
 *      (`scrollWidth - clientWidth <= 1`) ET sa boîte tient dans la fenêtre. La sonde 2
 *      voit ce que la 1 rate : un `h1` qui déborde sur sa voisine sans élargir la page,
 *      ou un débordement masqué par un ancêtre `overflow:hidden`.
 * Le contenu n'est mesurable que si `clientWidth > 0`, ce qui n'est pas le cas d'un élément
 * `display: inline`. Ceux-là, et les enfants d'un conteneur flex ou grid (un lien y devient
 * un bloc qui peut dépasser son parent sans texte direct), ont en plus leur boîte comparée
 * à la zone de contenu de leur plus proche ancêtre de type bloc (#865, #867).
 * Exclusions, chacune justifiée : `.sr-only` (rogné par construction) et les sous-arbres
 * `aria-hidden="true"` — la frise animée du hero est une piste qui DÉFILE dans son
 * viewport `overflow:hidden` (1640 px de piste pour 341 visibles, identique au texte
 * nominal) : son débordement est le mécanisme de l'animation, pas un défaut.
 */

interface Offender {
  section: string
  what: string
}

interface ProbeOptions {
  /** Garde de vacuité : la sonde 2 doit inspecter PLUS d'éléments que ce nombre. */
  minTextElements: number
  /** Préfixe des messages d'échec (langue, écran, largeur). */
  context?: string
  /** Assertions non bloquantes, pour enchaîner plusieurs langues dans un même cas. */
  soft?: boolean
}

export async function expectNoTextOverflow(
  page: Page,
  sections: Record<string, string>,
  { minTextElements, context, soft = false }: ProbeOptions,
): Promise<void> {
  const m = await page.evaluate((sections) => {
    const vw = document.documentElement.clientWidth
    const offenders: Offender[] = []
    let textElements = 0
    for (const [section, selector] of Object.entries(sections)) {
      const root = document.querySelector(selector)
      if (!root) continue
      for (const el of [root, ...Array.from(root.querySelectorAll<HTMLElement>('*'))]) {
        if (el.closest('.sr-only, [aria-hidden="true"]')) continue
        const hasText = Array.from(el.childNodes).some(
          (n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim(),
        )
        if (!hasText) continue
        const cs = getComputedStyle(el)
        if (cs.display === 'none' || cs.visibility === 'hidden') continue
        const r = el.getBoundingClientRect()
        if (r.width === 0 && r.height === 0) continue
        textElements++
        const label = `${el.tagName.toLowerCase()} « ${(el.textContent ?? '').trim().slice(0, 40)} »`
        if (el.clientWidth > 0 && el.scrollWidth - el.clientWidth > 1) {
          offenders.push({
            section,
            what: `${label} contenu ${el.scrollWidth} px pour ${el.clientWidth}`,
          })
        }
        let frame = el.parentElement
        while (frame && ['inline', 'contents'].includes(getComputedStyle(frame).display)) {
          frame = frame.parentElement
        }
        const outOfFlow = cs.position === 'absolute' || cs.position === 'fixed'
        const frameStyle = frame && getComputedStyle(frame)
        if (
          frame &&
          frameStyle &&
          !outOfFlow &&
          (cs.display === 'inline' || /flex|grid/.test(frameStyle.display))
        ) {
          const box = frame.getBoundingClientRect()
          const left =
            box.left + parseFloat(frameStyle.borderLeftWidth) + parseFloat(frameStyle.paddingLeft)
          const right =
            box.right -
            parseFloat(frameStyle.borderRightWidth) -
            parseFloat(frameStyle.paddingRight)
          const out = Array.from(el.getClientRects()).find(
            (line) => line.right > right + 0.5 || line.left < left - 0.5,
          )
          if (out) {
            offenders.push({
              section,
              what: `${label} hors cadre ${out.left.toFixed(1)}→${out.right.toFixed(1)} pour ${left.toFixed(1)}→${right.toFixed(1)}`,
            })
          }
        }
        if (r.right > vw + 0.5 || r.left < -0.5) {
          offenders.push({
            section,
            what: `${label} boîte ${r.left.toFixed(1)}→${r.right.toFixed(1)} pour ${vw}`,
          })
        }
      }
    }
    return {
      vw,
      docScroll: document.documentElement.scrollWidth,
      bodyScroll: document.body.scrollWidth,
      textElements,
      offenders,
    }
  }, sections)

  const check = soft ? expect.soft : expect
  const prefix = context ? `${context} : ` : ''
  const detail = JSON.stringify(m.offenders, null, 1)
  // Garde de vacuité : la sonde 2 doit avoir réellement inspecté du texte.
  check(m.textElements, `${prefix}éléments porteurs de texte inspectés`).toBeGreaterThan(
    minTextElements,
  )
  check(m.docScroll, `${prefix}document plus large que la fenêtre — ${detail}`).toBeLessThanOrEqual(
    m.vw,
  )
  check(m.bodyScroll, `${prefix}body plus large que la fenêtre — ${detail}`).toBeLessThanOrEqual(
    m.vw,
  )
  check(m.offenders, `${prefix}texte qui sort de sa boîte ou de la fenêtre`).toEqual([])
}
