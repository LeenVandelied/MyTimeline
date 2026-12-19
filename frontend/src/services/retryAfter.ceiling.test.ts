import { describe, expect, it } from 'vitest'
import { AxiosError, AxiosHeaders } from 'axios'

import { readRetryAfterSeconds, rateLimitMessage } from './retryAfter'

/**
 * #872 — Plafond du délai affiché : au-delà d'une heure, le délai est ignoré
 * et la page retombe sur son message générique.
 */

function make429(retryAfter?: string): AxiosError {
  const headers = new AxiosHeaders(retryAfter === undefined ? {} : { 'Retry-After': retryAfter })
  return new AxiosError('Too Many Requests', '429', undefined, undefined, {
    status: 429,
    data: {},
    statusText: 'Too Many Requests',
    headers,
    config: { headers: new AxiosHeaders() },
  })
}

describe('readRetryAfterSeconds, plafond (#872)', () => {
  it('accepts3600_andRejects3601', () => {
    expect(readRetryAfterSeconds(make429('3600'))).toBe(3600)
    expect(readRetryAfterSeconds(make429('3601'))).toBeUndefined()
  })

  it('rejectsHugeValue_andValueBeyondSafeInteger', () => {
    expect(readRetryAfterSeconds(make429('999999999'))).toBeUndefined()
    expect(readRetryAfterSeconds(make429('9007199254740993'))).toBeUndefined()
    expect(readRetryAfterSeconds(make429('9'.repeat(400)))).toBeUndefined()
  })

  // Le code retire les espaces autour de la valeur (trim) avant de la valider :
  // la RFC 9110 autorise des espaces autour d'une valeur d'en-tête, ce n'est pas une saisie suspecte.
  it('trimsSurroundingSpaces_thenAppliesTheSameRules', () => {
    expect(readRetryAfterSeconds(make429('  30  '))).toBe(30)
    expect(readRetryAfterSeconds(make429(' 3600 '))).toBe(3600)
    expect(readRetryAfterSeconds(make429(' 3601 '))).toBeUndefined()
    expect(readRetryAfterSeconds(make429('3 0'))).toBeUndefined()
  })
})

describe('rateLimitMessage (#872)', () => {
  const t = (key: string, values?: { seconds: number }) =>
    values ? `${key}:${values.seconds}` : key

  it('usesTheDelayKey_whenRetryAfterIsUsable', () => {
    expect(rateLimitMessage(make429('30'), t, 'fallback.key')).toBe(
      'common.rateLimit.retryAfter:30',
    )
  })

  it('usesTheFallbackKey_whenRetryAfterIsMissingOrAboveCeiling', () => {
    expect(rateLimitMessage(make429(), t, 'fallback.key')).toBe('fallback.key')
    expect(rateLimitMessage(make429('3601'), t, 'fallback.key')).toBe('fallback.key')
  })
})
