import axios, { AxiosHeaders, type RawAxiosHeaders } from 'axios'

/**
 * #872 — Lit l'en-tête Retry-After d'une erreur Axios.
 * Seule une durée entière strictement positive en secondes est retenue,
 * le reste (absent, texte, 0, négatif, décimal, date HTTP) rend undefined.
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
  return Number.isSafeInteger(seconds) && seconds > 0 ? seconds : undefined
}
