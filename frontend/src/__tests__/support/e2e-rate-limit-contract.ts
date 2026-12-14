/**
 * Noyau d'analyse du recompte du budget de requêtes des tests de bout en bout, extrait tel quel
 * de `e2e-rate-limit-budget.test.ts` (#691) : le contrôle du contrat « retry sur échec de requête »
 * y est durci sans toucher le fichier de test verrouillé. Pas de `.test.` dans le nom : Vitest
 * ne collecte pas ce module.
 */

import { dirname, resolve } from 'node:path'

import * as ts from 'typescript'

export interface Signature {
  /** `data-testid` du bouton de soumission qui déclenche l'appel (absent si aucun écran). */
  uiSubmit?: string
  /** Chemin API émis en appel direct (`request.post('/api/…')`). */
  apiPath: string
}

const HTTP_METHODS = new Set(['post', 'fetch', 'patch', 'put'])

export function literalText(node: ts.Node | undefined): string | null {
  if (!node) return null
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text
  if (ts.isTemplateExpression(node)) return node.getText()
  return null
}

/** Vrai si `call` émet directement le créneau (clic sur le bouton OU appel HTTP direct). */
function isDirectEmission(call: ts.CallExpression, signature: Signature): boolean {
  if (!ts.isPropertyAccessExpression(call.expression)) return false
  const method = call.expression.name.text
  const first = literalText(call.arguments[0])
  if (first === null) return false // ANGLE MORT ASSUMÉ : argument non littéral.
  if (method === 'getByTestId')
    return signature.uiSubmit !== undefined && first === signature.uiSubmit
  if (HTTP_METHODS.has(method)) {
    const escaped = signature.apiPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    // Ancré à droite : `/api/auth/login-history` n'est PAS `/api/auth/login`.
    return new RegExp(`${escaped}(?![\\w-])`).test(first)
  }
  return false
}

const numericConstantsCache = new WeakMap<ts.SourceFile, Map<string, ts.Expression>>()

/** Initialiseurs des `const X = …` de niveau module, pour résoudre une borne de boucle. */
function moduleConstants(source: ts.SourceFile): Map<string, ts.Expression> {
  const cached = numericConstantsCache.get(source)
  if (cached) return cached
  const constants = new Map<string, ts.Expression>()
  for (const statement of source.statements) {
    if (!ts.isVariableStatement(statement)) continue
    if (!(statement.declarationList.flags & ts.NodeFlags.Const)) continue
    for (const decl of statement.declarationList.declarations) {
      if (ts.isIdentifier(decl.name) && decl.initializer)
        constants.set(decl.name.text, decl.initializer)
    }
  }
  numericConstantsCache.set(source, constants)
  return constants
}

/** Littéral, ou constante de module qui en est un ; sinon `null`. */
function resolveConstant(node: ts.Expression): ts.Expression {
  if (!ts.isIdentifier(node)) return node
  return moduleConstants(node.getSourceFile()).get(node.text) ?? node
}

function numericValue(node: ts.Expression): number | null {
  const resolved = resolveConstant(node)
  return ts.isNumericLiteral(resolved) ? Number(resolved.text) : null
}

/** Opérandes d'une chaîne `a && b && c` (une condition simple est sa propre chaîne). */
function conjuncts(node: ts.Expression): ts.Expression[] {
  if (ts.isParenthesizedExpression(node)) return conjuncts(node.expression)
  if (
    ts.isBinaryExpression(node) &&
    node.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken
  )
    return [...conjuncts(node.left), ...conjuncts(node.right)]
  return [node]
}

/** Vrai si `incrementor` avance `counter` de exactement 1 (`i++`, `++i`, `i += 1`). */
function stepsByOne(incrementor: ts.Expression | undefined, counter: string): boolean {
  if (!incrementor) return false
  if (ts.isPostfixUnaryExpression(incrementor) || ts.isPrefixUnaryExpression(incrementor)) {
    return (
      incrementor.operator === ts.SyntaxKind.PlusPlusToken &&
      ts.isIdentifier(incrementor.operand) &&
      incrementor.operand.text === counter
    )
  }
  return (
    ts.isBinaryExpression(incrementor) &&
    incrementor.operatorToken.kind === ts.SyntaxKind.PlusEqualsToken &&
    ts.isIdentifier(incrementor.left) &&
    incrementor.left.text === counter &&
    numericValue(incrementor.right) === 1
  )
}

/**
 * Nombre MAXIMAL de tours d'une boucle, lu statiquement, ou `null` s'il n'est pas lisible.
 * Résolus : `for (let i = A; i < B | i <= B [&& …]; i++)` avec A et B littéraux ou `const` de
 * module, et `for (… of [littéral de tableau])`. Une condition `&& !fini` ne fait que
 * RACCOURCIR la boucle : la borne reste un majorant, c'est ce qu'un pire cas veut.
 */
function loopBound(loop: ts.IterationStatement): number | null {
  if (ts.isForOfStatement(loop)) {
    const iterable = resolveConstant(loop.expression)
    return ts.isArrayLiteralExpression(iterable) && !iterable.elements.some(ts.isSpreadElement)
      ? iterable.elements.length
      : null
  }
  if (!ts.isForStatement(loop) || !loop.initializer || !loop.condition) return null
  if (!ts.isVariableDeclarationList(loop.initializer)) return null
  const [decl, ...others] = loop.initializer.declarations
  if (others.length > 0 || !ts.isIdentifier(decl.name) || !decl.initializer) return null
  const counter = decl.name.text
  const start = numericValue(decl.initializer)
  if (start === null || !stepsByOne(loop.incrementor, counter)) return null
  for (const operand of conjuncts(loop.condition)) {
    if (!ts.isBinaryExpression(operand) || !ts.isIdentifier(operand.left)) continue
    if (operand.left.text !== counter) continue
    const end = numericValue(operand.right)
    if (end === null) return null
    if (operand.operatorToken.kind === ts.SyntaxKind.LessThanToken) return Math.max(0, end - start)
    if (operand.operatorToken.kind === ts.SyntaxKind.LessThanEqualsToken)
      return Math.max(0, end - start + 1)
    return null
  }
  return null
}

function where(node: ts.Node): string {
  const source = node.getSourceFile()
  const { line } = source.getLineAndCharacterOfPosition(node.getStart())
  return `${source.fileName}:${line + 1}`
}

/**
 * CONVENTION « retry sur échec de requête » (arbitrage dev du 2026-09-14, revue S88).
 *
 * Pourquoi une annotation plutôt qu'un retry encapsulé dans un helper : un helper qui reçoit
 * l'émission en callback (`withRetry(() => click())`) serait compté 1 par l'ANGLE MORT du
 * compteur, pour n'importe quelle raison de retenter, sans que rien ne le dise. L'annotation
 * rend l'exception VISIBLE et VÉRIFIÉE : la boucle doit (1) garder une borne lisible,
 * (2) ne continuer que sur `<issue> === 'retry'`, (3) n'assigner `<issue>` que par un
 * classificateur de statuts dont la table est testée ci-dessous, (4) ne contenir aucun
 * try/catch (une page lente ou une assertion ratée deviendrait sinon une raison de retenter),
 * (5) classer un statut de PROVENANCE VÉRIFIÉE (#685, revue S88 cycle 2 n°2) : les clauses 1-4
 * ne lisaient que le corps de la boucle, et une attente glissée dans le helper qui émet (renvoyant
 * `null` sur page lente) aurait ré-émis après un 201 sans rien rougir. Voir `provenanceViolation`.
 * Et le dépôt n'en compte qu'UNE BOUCLE (pas un fichier), dans `auth.setup.ts` — en ajouter une,
 * même dans ce fichier, rougit l'ancrage.
 */
export const RETRY_ON_FAILURE_ANNOTATION = 'rate-limit-budget: retry-on-request-failure'
const RETRY_CLASSIFIERS = new Set(['classifyRegisterResponse'])
/** Seul module d'où le classificateur est reconnu (`e2e/support/register-retry`). */
const RETRY_CLASSIFIER_MODULE = 'register-retry'
const REAL_CLASSIFIER_MODULE = resolve(__dirname, '../../../e2e/support/register-retry')

/** Relecture des statuts DÉJÀ observés (201 tardif) : seul statut non mesuré admis à être classé. */
const STATUS_REREADS = new Set(['acceptedRegisterStatus'])

/**
 * Seuls appels permis dans la fonction qui ÉMET la requête classée : attendre SA réponse, cliquer,
 * lire le statut — ou relire les statuts observés. Forme FIGÉE (#685) : toute autre attente
 * (`toBeVisible`, `waitForTimeout`, `waitForURL`…) peut transformer une page lente en « aucune
 * réponse » après un 201.
 */
const SUBMITTER_CALLS = new Set([
  'all',
  'waitForResponse',
  'getByTestId',
  'click',
  'status',
  'url',
  ...STATUS_REREADS,
])

function unwrap(node: ts.Expression): ts.Expression {
  let current = node
  while (ts.isParenthesizedExpression(current) || ts.isAwaitExpression(current))
    current = current.expression
  return current
}

function calleeName(call: ts.CallExpression): string {
  if (ts.isIdentifier(call.expression)) return call.expression.text
  if (ts.isPropertyAccessExpression(call.expression)) return call.expression.name.text
  return call.expression.getText()
}

/** Première descendance de `node` qui satisfait `predicate` (parcours préfixe), ou `undefined`. */
function findNode<T extends ts.Node>(
  node: ts.Node,
  predicate: (n: ts.Node) => n is T,
): T | undefined {
  let found: T | undefined
  const visit = (n: ts.Node): void => {
    if (found) return
    if (predicate(n)) {
      found = n
      return
    }
    ts.forEachChild(n, visit)
  }
  ts.forEachChild(node, visit)
  return found
}

/** Valeurs renvoyées par un corps de fonction (hors callbacks imbriqués) ; `null` = `return;`. */
function returnedValues(body: ts.Node): (ts.Expression | null)[] {
  if (!ts.isBlock(body)) return [body as ts.Expression]
  const values: (ts.Expression | null)[] = []
  const visit = (n: ts.Node): void => {
    if (ts.isFunctionLike(n)) return
    if (ts.isReturnStatement(n)) values.push(n.expression ?? null)
    ts.forEachChild(n, visit)
  }
  ts.forEachChild(body, visit)
  return values
}

function isRereadCall(node: ts.Expression): boolean {
  const e = unwrap(node)
  return (
    ts.isCallExpression(e) && ts.isIdentifier(e.expression) && STATUS_REREADS.has(e.expression.text)
  )
}

/** `acceptedRegisterStatus(…)`, ou une `const` de `scope` initialisée par cet appel. */
function isStatusReread(value: ts.Expression, scope: ts.Node): boolean {
  const e = unwrap(value)
  if (isRereadCall(e)) return true
  if (!ts.isIdentifier(e)) return false
  return (
    findNode(
      scope,
      (n): n is ts.VariableDeclaration =>
        ts.isVariableDeclaration(n) &&
        ts.isIdentifier(n.name) &&
        n.name.text === e.text &&
        ts.isVariableDeclarationList(n.parent) &&
        (n.parent.flags & ts.NodeFlags.Const) !== 0 &&
        n.initializer !== undefined &&
        isRereadCall(n.initializer),
    ) !== undefined
  )
}

/** `<réponse>.status()` : le statut MESURÉ de la réponse attendue. */
function isMeasuredStatus(value: ts.Expression): boolean {
  const e = unwrap(value)
  return (
    ts.isCallExpression(e) &&
    ts.isPropertyAccessExpression(e.expression) &&
    e.expression.name.text === 'status' &&
    e.arguments.length === 0
  )
}

/**
 * Clause (5) du contrat : le statut passé au classificateur PROVIENT de l'émission, sans détour.
 *
 *   - la boucle n'émet que DANS l'argument du classificateur ;
 *   - cet argument est l'appel d'une fonction de CE fichier (ou une relecture des statuts) ;
 *   - une fonction intermédiaire ne renvoie qu'une relecture ou l'appel d'une fonction de la chaîne,
 *     et n'émet nulle part ailleurs que dans cette valeur de retour ;
 *   - la fonction qui émet a une forme figée (`SUBMITTER_CALLS`) et ne renvoie que
 *     `<réponse>.status()` ou une relecture.
 *
 * ANGLE MORT ASSUMÉ : les ARGUMENTS de la relecture ne sont pas vérifiés (un `acceptedRegisterStatus([]…)`
 * écrit exprès passerait). Le contrat ferme le glissement accidentel, pas la malveillance.
 */
function provenanceViolation(
  loop: ts.IterationStatement,
  classifierCall: ts.CallExpression,
  signature: Signature,
  emitting: Map<string, number>,
): string | null {
  const classifier = calleeName(classifierCall)
  const rereads = [...STATUS_REREADS].join(', ')
  const [argument] = classifierCall.arguments
  if (!argument) return `${classifier} appelé sans statut`
  if (countIn(loop.statement, signature, emitting) !== countIn(argument, signature, emitting)) {
    return (
      `émission de ${signature.apiPath} hors de l'argument de ${classifier} : ` +
      "le statut classé doit être celui de la requête émise dans l'essai"
    )
  }
  const fns = topLevelFunctions(loop.getSourceFile())
  const seen = new Set<string>()

  const checkChainCall = (value: ts.Expression, from: string): string | null => {
    const e = unwrap(value)
    if (!ts.isCallExpression(e) || !ts.isIdentifier(e.expression) || !fns.has(e.expression.text)) {
      return (
        `${from} : \`${e.getText()}\` n'est ni un statut relu par ${rereads}, ni l'appel d'une ` +
        'fonction de ce fichier — provenance du statut illisible'
      )
    }
    return checkFunction(e.expression.text)
  }

  const checkFunction = (name: string): string | null => {
    if (seen.has(name)) return null
    seen.add(name)
    const body = fns.get(name)!
    const values = returnedValues(body)
    const emitsDirectly =
      findNode(
        body,
        (n): n is ts.CallExpression => ts.isCallExpression(n) && isDirectEmission(n, signature),
      ) !== undefined
    if (emitsDirectly) {
      const forbidden = findNode(
        body,
        (n): n is ts.CallExpression =>
          ts.isCallExpression(n) && !SUBMITTER_CALLS.has(calleeName(n)),
      )
      if (forbidden) {
        return (
          `\`${name}\` émet ${signature.apiPath} et appelle \`${calleeName(forbidden)}\` : sa forme est ` +
          `figée (\`waitForResponse\` + \`click\`, puis le statut ou ${rereads}). Une attente glissée ` +
          'ici transforme une page lente en « aucune réponse » après un 201, et la boucle ré-émettrait'
        )
      }
      for (const value of values) {
        if (value !== null && (isMeasuredStatus(value) || isStatusReread(value, body))) continue
        return (
          `\`${name}\` renvoie \`${value === null ? 'undefined' : value.getText()}\` : seuls ` +
          `\`<réponse>.status()\` ou ${rereads}(…) peuvent atteindre ${classifier} — une valeur ` +
          'fabriquée (`null` sur délai dépassé) ferait ré-émettre après un 201'
        )
      }
      return null
    }
    let viaReturns = 0
    for (const value of values) {
      if (value === null)
        return `\`${name}\` : \`return\` sans valeur dans la chaîne de ${classifier}`
      if (isStatusReread(value, body)) continue
      const violation = checkChainCall(value, `\`${name}\``)
      if (violation !== null) return violation
      viaReturns += countIn(value, signature, emitting)
    }
    if (countIn(body, signature, emitting) !== viaReturns) {
      return (
        `\`${name}\` émet ${signature.apiPath} ailleurs que dans sa valeur de retour : ` +
        `le statut qu'elle renvoie à ${classifier} ne serait pas celui de cette émission`
      )
    }
    return null
  }

  if (isStatusReread(argument, loop)) return null
  return checkChainCall(argument, `l'argument de ${classifier}`)
}

export function isRetryOnFailureLoop(loop: ts.IterationStatement): boolean {
  const source = loop.getSourceFile()
  return (ts.getLeadingCommentRanges(source.text, loop.getFullStart()) ?? []).some((range) =>
    source.text.slice(range.pos, range.end).includes(RETRY_ON_FAILURE_ANNOTATION),
  )
}

/**
 * Vrai si `specifier`, résolu depuis le fichier analysé, désigne le module de support : le vrai
 * `e2e/support/register-retry`, ou le `support/register-retry` voisin d'une source synthétique.
 * Le chemin entier compte, pas son dernier segment (`./ailleurs/register-retry` est refusé).
 */
function isSupportModule(specifier: string, source: ts.SourceFile): boolean {
  if (!specifier.startsWith('.')) return false
  const directory = dirname(resolve(source.fileName))
  const target = resolve(directory, specifier.replace(/\.ts$/, ''))
  return (
    target === resolve(REAL_CLASSIFIER_MODULE) ||
    target === resolve(directory, 'support', RETRY_CLASSIFIER_MODULE)
  )
}

/** Nom lié (variable, paramètre, déstructuration, fonction) qui reprend celui du classificateur. */
function reboundName(n: ts.Node): ts.Identifier | undefined {
  if (ts.isFunctionDeclaration(n) && n.name)
    return RETRY_CLASSIFIERS.has(n.name.text) ? n.name : undefined
  if (!ts.isVariableDeclaration(n) && !ts.isParameter(n) && !ts.isBindingElement(n))
    return undefined
  if (!ts.isIdentifier(n.name)) return undefined
  const imported = ts.isBindingElement(n) && n.propertyName ? n.propertyName.getText() : null
  return RETRY_CLASSIFIERS.has(n.name.text) ||
    (imported !== null && RETRY_CLASSIFIERS.has(imported))
    ? n.name
    : undefined
}

/**
 * Le classificateur n'est reconnu par son nom que si le fichier ne le redéclare pas (#691) :
 * importé sous un alias, par défaut, via un espace de noms ou d'un autre module que le support,
 * lié par déstructuration ou par un paramètre, ou défini sur place, il pourrait décider de
 * l'issue sans être le vrai. Aucune déclaration : accepté (sources synthétiques sans import,
 * `auth.setup.ts` importe sans renommage).
 */
function foreignClassifier(source: ts.SourceFile): string | null {
  const notSupport = (name: string, why: string): string =>
    `\`${name}\` ${why} : il n'est pas celui du module de support ${RETRY_CLASSIFIER_MODULE}`
  const foreignNamespaces = new Set<string>()
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier))
      continue
    const from = statement.moduleSpecifier.text
    const clause = statement.importClause
    if (clause?.name && RETRY_CLASSIFIERS.has(clause.name.text))
      return notSupport(clause.name.text, `est importé par défaut de \`${from}\``)
    const bindings = clause?.namedBindings
    if (bindings && ts.isNamespaceImport(bindings) && !isSupportModule(from, source))
      foreignNamespaces.add(bindings.name.text)
    if (!bindings || !ts.isNamedImports(bindings)) continue
    for (const element of bindings.elements) {
      const local = element.name.text
      const imported = (element.propertyName ?? element.name).text
      if (!RETRY_CLASSIFIERS.has(local) && !RETRY_CLASSIFIERS.has(imported)) continue
      if (local !== imported)
        return notSupport(local, `est importé sous l'alias de \`${imported}\``)
      if (!isSupportModule(from, source)) return notSupport(local, `est importé de \`${from}\``)
    }
  }
  const viaNamespace = findNode(
    source,
    (n): n is ts.PropertyAccessExpression =>
      ts.isPropertyAccessExpression(n) &&
      ts.isIdentifier(n.expression) &&
      foreignNamespaces.has(n.expression.text) &&
      RETRY_CLASSIFIERS.has(n.name.text),
  )
  if (viaNamespace) return notSupport(viaNamespace.getText(), "vient d'un espace de noms importé")
  const rebound = findNode(source, (n): n is ts.Node => reboundName(n) !== undefined)
  const name = rebound && reboundName(rebound)
  return name
    ? notSupport(name.text, 'est lié dans ce fichier (définition, paramètre ou déstructuration)')
    : null
}

/** Première clause du contrat violée, ou `null` si la boucle le respecte. */
function retryContractViolation(
  loop: ts.IterationStatement,
  signature: Signature,
  emitting: Map<string, number>,
): string | null {
  if (!ts.isForStatement(loop) || !loop.condition || loopBound(loop) === null)
    return 'une boucle `for` à borne lisible est exigée'
  const guard = conjuncts(loop.condition).find(
    (operand): operand is ts.BinaryExpression =>
      ts.isBinaryExpression(operand) &&
      operand.operatorToken.kind === ts.SyntaxKind.EqualsEqualsEqualsToken &&
      ts.isIdentifier(operand.left) &&
      ts.isStringLiteral(operand.right) &&
      operand.right.text === 'retry',
  )
  if (!guard) return "la condition doit contenir `<issue> === 'retry'`"
  const foreign = foreignClassifier(loop.getSourceFile())
  if (foreign !== null) return foreign
  const outcome = (guard.left as ts.Identifier).text
  const classifiers = [...RETRY_CLASSIFIERS].join(', ')
  const violations: string[] = []
  let classified = 0
  const visit = (n: ts.Node): void => {
    if (ts.isTryStatement(n)) violations.push('try/catch interdit dans la boucle')
    if (
      ts.isBinaryExpression(n) &&
      n.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
      ts.isIdentifier(n.left) &&
      n.left.text === outcome
    ) {
      const call = n.right
      if (
        ts.isCallExpression(call) &&
        ts.isIdentifier(call.expression) &&
        RETRY_CLASSIFIERS.has(call.expression.text)
      ) {
        classified += 1
        const provenance = provenanceViolation(loop, call, signature, emitting)
        if (provenance !== null) violations.push(provenance)
      } else violations.push(`\`${outcome}\` assigné autrement que par ${classifiers}`)
    }
    ts.forEachChild(n, visit)
  }
  visit(loop.statement)
  if (violations.length > 0) return violations[0]
  return classified === 1 ? null : `\`${outcome}\` doit être assigné une fois par ${classifiers}`
}

/**
 * Émissions dans `node` : directes + appels de fonctions émettrices × leur propre compte.
 *
 * Revue S88 : une émission dans une boucle est multipliée par la BORNE de la boucle
 * (`loopBound`). Une boucle qui émet et dont la borne n'est pas lisible fait ÉCHOUER le
 * recompte, explicitement — la compter 1 en silence est exactement le trou qui a laissé
 * passer la boucle `REGISTER_RETRIES` d'`auth.setup.ts`.
 */
export function countIn(
  node: ts.Node,
  signature: Signature,
  emitting: Map<string, number>,
): number {
  let total = 0
  const visit = (n: ts.Node): void => {
    if (ts.isIterationStatement(n, false)) {
      const perTurn = countIn(n.statement, signature, emitting)
      if (perTurn > 0 && isRetryOnFailureLoop(n)) {
        const violation = retryContractViolation(n, signature, emitting)
        if (violation !== null) {
          throw new Error(
            `${where(n)} — boucle annotée « ${RETRY_ON_FAILURE_ANNOTATION} » HORS CONTRAT : ` +
              `${violation}. Elle serait comptée 1 alors qu'elle peut ré-émettre ` +
              `${signature.apiPath} pour une autre raison qu'un échec de requête.`,
          )
        }
        total += perTurn
      } else if (perTurn > 0) {
        const bound = loopBound(n)
        if (bound === null) {
          throw new Error(
            `${where(n)} — boucle qui émet ${signature.apiPath} ` +
              `(${perTurn} par tour) sans borne lisible statiquement. Le budget ne peut pas ` +
              'être recompté : borner la boucle par un littéral ou une `const` de module ' +
              '(`for (let i = 0; i < N; i++)`), ou sortir l’émission de la boucle.',
          )
        }
        total += perTurn * bound
      }
      ts.forEachChild(n, (child) => {
        if (child !== n.statement) visit(child)
      })
      return
    }
    if (ts.isCallExpression(n)) {
      if (isDirectEmission(n, signature)) total += 1
      if (ts.isIdentifier(n.expression)) total += emitting.get(n.expression.text) ?? 0
    }
    ts.forEachChild(n, visit)
  }
  visit(node)
  return total
}

/** Fonctions de niveau module : `function f() {}` et `const f = (…) => {}` / `function () {}`. */
export function topLevelFunctions(source: ts.SourceFile): Map<string, ts.Node> {
  const fns = new Map<string, ts.Node>()
  for (const statement of source.statements) {
    if (ts.isFunctionDeclaration(statement) && statement.name && statement.body) {
      fns.set(statement.name.text, statement.body)
    } else if (ts.isVariableStatement(statement)) {
      for (const decl of statement.declarationList.declarations) {
        const init = decl.initializer
        if (
          ts.isIdentifier(decl.name) &&
          init &&
          (ts.isArrowFunction(init) || ts.isFunctionExpression(init))
        ) {
          fns.set(decl.name.text, init.body)
        }
      }
    }
  }
  return fns
}
