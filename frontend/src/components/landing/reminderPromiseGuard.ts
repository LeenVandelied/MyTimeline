/**
 * Garde anti-promesse de rappel (#797, #867) : renvoie les termes de promesse trouvés
 * dans `text`, tableau vide si aucun.
 */
const PROMISE_TERMS =
  /rappel|prévenu|prévien|remind|warned|notif|alert|recordatorio|avisamos|erinnerung|informiert/gi

export function findReminderPromises(text: string): string[] {
  return text.match(PROMISE_TERMS) ?? []
}
