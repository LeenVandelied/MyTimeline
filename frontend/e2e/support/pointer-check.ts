/**
 * #769 — QUAND LE POINTEUR EST EXIGÉ AU CENTRE D'UN ÉLÉMENT (paysage mobile).
 *
 * Source unique pour `sprint-101-fab-landscape.spec.ts`. Le centre doit être peint :
 * dans la fenêtre. TODO #769 : l'en-tête collant en recouvre aussi le haut.
 */
export function pointerRequiredAtCenter(
  centerY: number,
  viewportHeight: number,
  headerBottom: number,
): boolean {
  void headerBottom
  return centerY >= 0 && centerY < viewportHeight
}
