/**
 * Garde anti-promesse de rappel (#797, #867) : renvoie les termes de promesse trouvés
 * dans `text`, tableau vide si aucun. Seuls les termes de promesse comptent (pas de terme
 * générique comme « alerte »).
 *
 * fr : rappel, prévenu, prévien, averti(r) · en : remind, warned, warns, notif(ication/ied)
 * es : recorda(r/torio), recuerd(a), avisa(mos) · de : erinner(n/ung), informiert,
 * benachrichtig(t), warnt, mitteilung
 * Chaque terme a été confronté aux fichiers de messages des quatre langues : aucun texte réel n'y répond.
 */
const PROMISE_TERMS =
  /rappel|prévenu|prévien|averti|remind|warned|warns|notif|recorda|recuerd|avisa|erinner|informiert|benachrichtig|warnt|mitteilung/gi

export function findReminderPromises(text: string): string[] {
  return text.normalize('NFC').match(PROMISE_TERMS) ?? []
}
