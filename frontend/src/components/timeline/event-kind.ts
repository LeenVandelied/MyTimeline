import type { FullCalendarEvent } from '@/types/event'

/**
 * #594 — Deux rendus distincts sur la frise (handoff « Traitement visuel des barres ») :
 * `duration` = barre pleine proportionnelle à la durée, `single` = pin compact centré
 * sur la date + libellé à droite en encre de page. Seul `type === 'single'` produit un
 * pin : toute autre valeur garde la barre (comportement historique, aucune donnée
 * existante ne change de rendu par défaut).
 */
export type EventKind = 'single' | 'duration'

export function eventKind(event: Pick<FullCalendarEvent, 'extendedProps'>): EventKind {
  return event.extendedProps?.type === 'single' ? 'single' : 'duration'
}
