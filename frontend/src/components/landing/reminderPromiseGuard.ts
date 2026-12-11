/**
 * Garde anti-promesse de rappel (#797, #867) : renvoie les termes de promesse trouvés
 * dans `text`, tableau vide si aucun. Seuls les termes de promesse comptent (pas de terme
 * générique comme « alerte »).
 *
 * fr : rappel, prévenu, prévien, averti(r) · en : remind, warned, notif(ication/ied)
 * es : recordatorio, avisa(mos) · de : erinnerung, informiert, benachrichtig(t), warnt,
 * mitteilung
 */
const PROMISE_TERMS =
  /rappel|prévenu|prévien|averti|remind|warned|notif|recordatorio|avisa|erinnerung|informiert|benachrichtig|warnt|mitteilung/gi

export function findReminderPromises(text: string): string[] {
  return text.match(PROMISE_TERMS) ?? []
}
