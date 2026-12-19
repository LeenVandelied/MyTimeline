import axios, { AxiosHeaders, type RawAxiosHeaders } from 'axios'

const MAX_RETRY_AFTER_SECONDS = 3600

/**
 * #872 — Lit l'en-tête Retry-After d'une erreur Axios.
 * Seule une durée entière strictement positive en secondes est retenue,
 * le reste (absent, texte, 0, négatif, décimal, date HTTP) rend undefined.
 * Au-delà d'une heure le délai n'est pas affiché non plus (undefined).
 */
export function readRetryAfterSeconds(error: unknown): number | undefined {
  if (!axios.isAxiosError(error)) return undefined
  const headers = error.response?.headers
  if (!headers) return undefined
  // get() ignore la casse du nom d'en-tête.
  const raw: unknown = AxiosHeaders.from(headers as RawAxiosHeaders).get('retry-after')
  if (typeof raw !== 'string' && typeof raw !== 'number') return undefined
  const value = String(raw).trim()
  if (!/^\d+$/.test(value)) return undefined
  const seconds = Number(value)
  return Number.isSafeInteger(seconds) && seconds > 0 && seconds <= MAX_RETRY_AFTER_SECONDS
    ? seconds
    : undefined
}

/**
 * #872 — Message d'un 429 : le délai si Retry-After est exploitable,
 * sinon le message générique de la page (fallbackKey).
 */
export function rateLimitMessage(
  error: unknown,
  t: (key: string, values?: { seconds: number }) => string,
  fallbackKey: string,
): string {
  const seconds = readRetryAfterSeconds(error)
  return seconds ? t('common.rateLimit.retryAfter', { seconds }) : t(fallbackKey)
}
