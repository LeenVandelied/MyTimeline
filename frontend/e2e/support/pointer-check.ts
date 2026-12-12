/**
 * #769 — QUAND LE POINTEUR EST EXIGÉ AU CENTRE D'UN ÉLÉMENT (paysage mobile).
 *
 * Source unique pour `sprint-101-fab-landscape.spec.ts`. Le centre doit être peint :
 * dans la fenêtre et sous l'en-tête collant, qui en recouvre le haut.
 */
export function pointerRequiredAtCenter(
  centerY: number,
  viewportHeight: number,
  headerBottom: number,
): boolean {
  return centerY >= headerBottom && centerY < viewportHeight
}
