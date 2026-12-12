// @vitest-environment node
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * #686 — LE BACKEND N'EST JOIGNABLE QUE PAR LE PROXY, QUI ÉCRASE L'ADRESSE CLIENT.
 *
 * Le plafond de tentatives par adresse lit `X-Forwarded-For` quand
 * `APP_RATE_LIMIT_TRUST_FORWARDED_HEADER=true`. C'est sûr uniquement si (1) aucun
 * port du backend n'est publié vers l'hôte et (2) Caddy ne déclare ni
 * `trusted_proxies` ni `header_up X-Forwarded-For` (il remplace alors l'en-tête
 * entrant par l'adresse réelle). Un garde au démarrage ne voit pas cette topologie :
 * on lit donc les fichiers de configuration (décision du plan de sprint).
 */
const repoRoot = resolve(__dirname, '..', '..', '..')
const read = (rel: string) => readFileSync(resolve(repoRoot, rel), 'utf8').replace(/\r\n/g, '\n')

const stripComments = (text: string) =>
  text
    .split(/\r?\n/)
    .map((l) => l.replace(/(^|\s)#.*$/, ''))
    .join('\n')

// Bloc d'un service Compose : de `  <nom>:` jusqu'au prochain service ou clé de premier niveau.
function serviceBlock(compose: string, name: string): string {
  const lines = stripComments(compose).split(/\r?\n/)
  const start = lines.findIndex((l) => l === `  ${name}:`)
  if (start === -1) throw new Error(`service ${name} introuvable dans docker-compose.prod.yml`)
  let end = lines.length
  for (let i = start + 1; i < lines.length; i++) {
    if (/^ {0,2}\S/.test(lines[i])) {
      end = i
      break
    }
  }
  return lines.slice(start, end).join('\n')
}

const backendPublishesNoPort = () => {
  const block = serviceBlock(read('docker-compose.prod.yml'), 'backend')
  return !/^ {4}ports:/m.test(block)
}

const caddyKeepsDefaultForwardedFor = () => {
  const caddy = stripComments(read('Caddyfile'))
  return !/trusted_proxies/.test(caddy) && !/header_up\s+X-Forwarded-For/i.test(caddy)
}

describe('#686 — proxy-only backend and client address overwrite', () => {
  it('runbook states the proxy-only and overwrite invariant', () => {
    const runbook = read('docs/runbook/deploiement-profils.md')
    const section = runbook.split(/^## /m).find((s) => s.startsWith('Derrière un reverse-proxy'))
    expect(section, 'section « Derrière un reverse-proxy »').toBeDefined()
    const text = section as string
    // Le backend n'est joignable que par le proxy (aucun port publié).
    expect(text).toMatch(/backend[^.]*(joignable (uniquement|que)|aucun port publi|non publi)/i)
    // Le proxy écrase l'adresse client transmise.
    expect(text).toMatch(/(remplace|écrase)[^.]*X-Forwarded-For/i)
    // Conduite à tenir si un proxy amont est ajouté.
    expect(text).toMatch(/proxy amont/i)
    expect(text).toMatch(/trusted_proxies/)
  })

  it('backend service publishes no port in the prod compose', () => {
    expect(backendPublishesNoPort()).toBe(true)
  })

  it('Caddyfile declares no trusted_proxies and no forwarded-for header_up', () => {
    expect(caddyKeepsDefaultForwardedFor()).toBe(true)
  })

  it('trust-forwarded flag is only true while the proxy invariants hold', () => {
    const compose = stripComments(read('docker-compose.prod.yml'))
    const trusted = /APP_RATE_LIMIT_TRUST_FORWARDED_HEADER:\s*"?true"?/.test(
      serviceBlock(compose, 'backend'),
    )
    // Drapeau vrai => les deux invariants doivent tenir.
    expect(trusted && !(backendPublishesNoPort() && caddyKeepsDefaultForwardedFor())).toBe(false)
    // Garde-fou du test : le drapeau est bien posé en production (sinon la preuve serait vide).
    expect(trusted).toBe(true)
  })
})
