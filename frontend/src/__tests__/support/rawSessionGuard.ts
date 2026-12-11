/**
 * #840 (S115) — PLUS AUCUNE SESSION BRUTE. Toute spec prend sa session par
 * `test.use({ storageState: sessionState(X) })` (#832) : la forme brute
 * `storageState: X.storageState` démarre le test ANONYME quand le fichier manque ou a
 * expiré, et l'échec se lit « dashboard introuvable » loin de sa cause.
 *
 * Seule exception : `browser.newContext({ storageState: X.storageState, … })`, qui ne
 * passe pas par une fixture — la ligne non vide et non commentée qui la précède doit
 * alors être `assertUsableSession(X)` (même contrôle, explicite).
 *
 * Lecture TEXTE, ligne à ligne (PIT-S112-010 : pas d'AST du dépôt entier pour une règle
 * de forme) ; les sessions anonymes `{ cookies: [], origins: [] }` ne correspondent pas
 * au motif.
 */
const RAW_SESSION = /storageState:\s*([A-Za-z_$][\w$]*)\.storageState\b/

export function rawSessionViolations(file: string, text: string): string[] {
  const violations: string[] = []
  const lines = text.split('\n')
  const isCode = (line: string): boolean => {
    const t = line.trim()
    return t.length > 0 && !t.startsWith('//') && !t.startsWith('*') && !t.startsWith('/*')
  }
  lines.forEach((line, i) => {
    if (!isCode(line)) return
    const match = line.match(RAW_SESSION)
    if (match === null) return
    const account = match[1]
    const where = `${file}:${i + 1}`
    if (!/browser\.newContext\(/.test(line)) {
      violations.push(
        `${where} — \`storageState: ${account}.storageState\` : écrire sessionState(${account})`,
      )
      return
    }
    // Remonter au-dessus des `newContext` consécutifs jusqu'à la première ligne de code.
    let j = i - 1
    while (j >= 0 && (!isCode(lines[j]) || /browser\.newContext\(/.test(lines[j]))) j--
    if (j < 0 || lines[j].trim() !== `assertUsableSession(${account})`) {
      violations.push(`${where} — newContext sans assertUsableSession(${account}) juste avant`)
    }
  })
  return violations
}
