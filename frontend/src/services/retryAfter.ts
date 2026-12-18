/**
 * Squelette inerte (#872) : le comportement réel arrive avec le code de production.
 * Rend toujours « rien » pour que le test compile.
 */
export function readRetryAfterSeconds(_error: unknown): number | undefined {
  return undefined
}
