// @vitest-environment node
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * #404 — `docker-compose.yml` doit transmettre les variables Brevo au service backend.
 *
 * Sans elles dans le bloc `environment`, un développeur qui renseigne son `.env` ne les
 * voit pas arriver au backend sous `docker compose up`. Les défauts de l'expéditeur
 * restent NON VIDES : une variable vide écrase les défauts de `application.properties`
 * (`no-reply@mytimeline.app` / `MyTimeline`) et casse l'envoi. Seule la clé est vide par
 * défaut (envoi désactivé).
 *
 * Lecture statique du compose et de `.env.example`. Les copies de travail Windows sont
 * en CRLF : on normalise en LF.
 */
const repoRoot = resolve(__dirname, '..', '..', '..')

function readNormalised(file: string): string {
  return readFileSync(resolve(repoRoot, file), 'utf8').replace(/\r\n/g, '\n')
}

// Bloc `environment` du service `backend` (service de premier niveau, indentation 2).
function backendEnvironment(compose: string): string {
  const service = compose.match(/^ {2}backend:\n((?: {3,}.*\n|\s*\n)*)/m)?.[1] ?? ''
  return service.match(/^ {4}environment:\n((?: {6,}.*\n|\s*\n)*)/m)?.[1] ?? ''
}

function declared(env: string, name: string): string | undefined {
  return env.match(new RegExp(`^ {6}${name}:\\s*(.*)$`, 'm'))?.[1]?.trim()
}

describe('#404 — variables Brevo transmises par docker-compose.yml', () => {
  const env = backendEnvironment(readNormalised('docker-compose.yml'))

  it('T1 — backend service forwards BREVO_API_KEY with empty default', () => {
    expect(declared(env, 'BREVO_API_KEY')).toBe('${BREVO_API_KEY:-}')
  })

  it('T2 — backend service forwards BREVO_SENDER_EMAIL', () => {
    expect(declared(env, 'BREVO_SENDER_EMAIL') ?? '').toMatch(/\$\{BREVO_SENDER_EMAIL(:-[^}]*)?\}/)
  })

  it('T3 — backend service forwards BREVO_SENDER_NAME', () => {
    expect(declared(env, 'BREVO_SENDER_NAME') ?? '').toMatch(/\$\{BREVO_SENDER_NAME(:-[^}]*)?\}/)
  })

  it('T4 — sender defaults are never an empty string', () => {
    for (const name of ['BREVO_SENDER_EMAIL', 'BREVO_SENDER_NAME']) {
      const fallback = declared(env, name)?.match(new RegExp(`\\$\\{${name}:-([^}]*)\\}`))?.[1]
      expect(fallback, `${name} doit avoir un défaut \${${name}:-…}`).toBeTruthy()
      expect(fallback?.trim()).not.toBe('')
    }
  })

  it('T5 — env example no longer says compose omits BREVO variables', () => {
    const example = readNormalised('.env.example').replace(/\s*\n#\s*/g, ' ')
    expect(example).not.toMatch(/ne propage AUCUNE des trois variables BREVO_\*/)
  })
})
