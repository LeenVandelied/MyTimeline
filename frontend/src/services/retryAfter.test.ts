import { describe, expect, it } from 'vitest'
import { AxiosError, AxiosHeaders } from 'axios'

import { readRetryAfterSeconds } from './retryAfter'

/**
 * #872 — Le délai de réessai d'un 429 est lu de l'en-tête Retry-After.
 * Seule une durée entière et strictement positive en secondes est retenue,
 * tout le reste (absent, 0, négatif, décimal, texte, date HTTP) est ignoré.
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

describe('readRetryAfterSeconds (#872)', () => {
  it('readsPositiveIntegerSeconds_andIgnoresAnythingElse', () => {
    expect(readRetryAfterSeconds(make429('30'))).toBe(30)

    expect(readRetryAfterSeconds(make429())).toBeUndefined()
    expect(readRetryAfterSeconds(make429('0'))).toBeUndefined()
    expect(readRetryAfterSeconds(make429('-5'))).toBeUndefined()
    expect(readRetryAfterSeconds(make429('1.5'))).toBeUndefined()
    expect(readRetryAfterSeconds(make429('abc'))).toBeUndefined()
    expect(readRetryAfterSeconds(make429('Wed, 21 Oct 2015 07:28:00 GMT'))).toBeUndefined()
    expect(readRetryAfterSeconds(new Error('network'))).toBeUndefined()
  })
})
