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
 * au motif. #867 : compte imbriqué (`ACCOUNTS.shared`), forme à crochets
 * (`PROD['storageState']`), chaînage optionnel (`PROD?.storageState`), clé entre guillemets,
 * blocs de commentaire sans étoile suivis, `newContext` replié.
 *
 * Limites assumées, non détectées : indirection par variable (`const s = PROD.storageState`),
 * déstructuration (`const { storageState } = PROD`), compte à crochets indexé
 * (`ACCOUNTS[key].storageState`), contrôle conditionnel écrit sur deux lignes.
 */
// Compte : identifiant, éventuellement imbriqué (`PROD`, `ACCOUNTS.shared`).
const ACCOUNT = String.raw`[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*`
const RAW_SESSION = new RegExp(
  String.raw`['"]?storageState['"]?:\s*(${ACCOUNT})(?:\??\.storageState\b|\??\.?\[\s*['"]storageState['"]\s*\])`,
)
const NEW_CONTEXT = /browser\.newContext\(/

/** Texte de code de chaque ligne ('' pour un commentaire ou une ligne vide). */
function codeOfLines(lines: string[]): string[] {
  let inBlock = false
  return lines.map((line) => {
    let t = line.trim()
    if (inBlock) {
      const end = t.indexOf('*/')
      if (end < 0) return ''
      inBlock = false
      t = t.slice(end + 2).trim()
    } else if (t.startsWith('/*')) {
      const end = t.indexOf('*/', 2)
      if (end < 0) {
        inBlock = true
        return ''
      }
      t = t.slice(end + 2).trim()
    }
    return t.startsWith('//') || t.startsWith('*') ? '' : t
  })
}

const braceNet = (code: string): number =>
  (code.match(/\{/g)?.length ?? 0) - (code.match(/\}/g)?.length ?? 0)

/** Ligne qui ouvre l'instruction ou le littéral dont `code[j]` est la dernière ligne ; -1 sinon. */
function openerOf(code: string[], j: number): number {
  let balance = 0
  for (let k = j; k >= 0; k--) {
    balance += braceNet(code[k])
    if (balance >= 0 && code[k] !== '') return k
  }
  return -1
}

/** Ligne du `browser.newContext(` qui enveloppe la ligne `i` (elle-même ou une ouvrante), sinon -1. */
function enclosingNewContext(code: string[], i: number): number {
  if (NEW_CONTEXT.test(code[i])) return i
  let balance = 0
  for (let k = i - 1; k >= 0; k--) {
    balance += braceNet(code[k])
    if (balance > 0) return NEW_CONTEXT.test(code[k]) ? k : -1
  }
  return -1
}

export function rawSessionViolations(file: string, text: string): string[] {
  const violations: string[] = []
  const lines = text.split('\n')
  const code = codeOfLines(lines)
  code.forEach((line, i) => {
    if (line === '') return
    const match = line.match(RAW_SESSION)
    if (match === null) return
    const account = match[1]
    const where = `${file}:${i + 1}`
    const opener = enclosingNewContext(code, i)
    if (opener < 0) {
      violations.push(
        `${where} — \`storageState: ${account}.storageState\` : écrire sessionState(${account})`,
      )
      return
    }
    // Remonter au-dessus des `newContext` précédents (repliés ou non) jusqu'à la première
    // instruction qui n'en est pas une.
    let j = opener - 1
    while (j >= 0) {
      if (code[j] === '') j--
      else {
        const start = openerOf(code, j)
        if (start >= 0 && NEW_CONTEXT.test(code[start])) j = start - 1
        else break
      }
    }
    const check = new RegExp(
      String.raw`^(?:await\s+)?assertUsableSession\(\s*${account.replace(/[.$]/g, '\\$&')}\s*\)\s*;?$`,
    )
    if (j < 0 || !check.test(code[j])) {
      violations.push(`${where} — newContext sans assertUsableSession(${account}) juste avant`)
    }
  })
  return violations
}
