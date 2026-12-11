// @vitest-environment node
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * #251 — LES IMAGES DE BASE DOCKER SONT FIGÉES PAR EMPREINTE SHA256.
 *
 * Périmètre (décision du plan de sprint) : les deux Dockerfiles et la composition de
 * production. La composition de développement et les services de CI restent flottants.
 * Les images applicatives ghcr de la composition de production (backend, frontend, tag de
 * version) sont produites par le projet : elles sont HORS PÉRIMÈTRE de ce garde.
 */
const repoRoot = resolve(__dirname, '..', '..', '..')
const read = (rel: string) => readFileSync(resolve(repoRoot, rel), 'utf8').replace(/\r\n/g, '\n')

const DIGEST = /@sha256:[0-9a-f]{64}$/

// Références d'image des FROM, hors `FROM <étape>` qui pointe une étape précédente.
function fromImages(dockerfile: string): string[] {
  const stages = new Set<string>()
  const images: string[] = []
  for (const line of dockerfile.split('\n')) {
    const m = /^\s*FROM\s+(?:--\S+\s+)*(\S+)(?:\s+AS\s+(\S+))?/i.exec(line)
    if (!m) continue
    if (!stages.has(m[1].toLowerCase())) images.push(m[1])
    if (m[2]) stages.add(m[2].toLowerCase())
  }
  return images
}

const unpinned = (images: string[]) => images.filter((i) => !DIGEST.test(i))

const stripComments = (text: string) =>
  text
    .split('\n')
    .map((l) => l.replace(/(^|\s)#.*$/, ''))
    .join('\n')

// Valeur `image:` d'un service Compose.
function serviceImage(compose: string, name: string): string {
  const lines = stripComments(compose).split('\n')
  const start = lines.findIndex((l) => l === `  ${name}:`)
  if (start === -1) throw new Error(`service ${name} introuvable dans docker-compose.prod.yml`)
  for (let i = start + 1; i < lines.length; i++) {
    if (/^ {0,2}\S/.test(lines[i])) break
    const m = /^ {4}image:\s*(\S+)/.exec(lines[i])
    if (m) return m[1].replace(/^["']|["']$/g, '')
  }
  throw new Error(`service ${name} sans image dans docker-compose.prod.yml`)
}

// Section du guide consacrée au figeage des images, jusqu'au prochain titre de même niveau.
function pinningSection(runbook: string): string {
  const m = /^(#{2,3}) .*(?:figeage|empreinte).*$/im.exec(runbook)
  if (!m) return ''
  const rest = runbook.slice(m.index + m[0].length)
  const next = new RegExp(`^#{1,${m[1].length}} `, 'm').exec(rest)
  return next ? rest.slice(0, next.index) : rest
}

describe('#251 — Docker base images pinned by digest', () => {
  it('every FROM in the Dockerfiles carries a sha256 digest', () => {
    // Le contrôle lui-même : une image flottante est détectée, une étape référencée est ignorée.
    const sample = ['FROM node:22-alpine AS deps', 'FROM deps AS build', 'FROM node:22-alpine'].join('\n')
    expect(unpinned(fromImages(sample))).toEqual(['node:22-alpine', 'node:22-alpine'])

    for (const file of ['backend/Dockerfile', 'frontend/Dockerfile']) {
      const images = fromImages(read(file))
      expect(images.length, `${file} : aucun FROM trouvé`).toBeGreaterThan(0)
      expect(unpinned(images), `${file} : image(s) non figée(s)`).toEqual([])
    }
  })

  it('service images of the in-scope compose files carry a sha256 digest', () => {
    const compose = read('docker-compose.prod.yml')
    for (const service of ['caddy', 'postgres']) {
      expect(serviceImage(compose, service), `service ${service}`).toMatch(DIGEST)
    }
  })

  it('runbook records the dev versus prod pinning decision', () => {
    const section = pinningSection(read('docs/runbook/deploiement-profils.md'))
    expect(section, 'section sur le figeage des images absente').not.toBe('')
    // Périmètre : production figée, développement et CI flottants.
    expect(section).toMatch(/production[^\n]*(figé|épinglé)/i)
    expect(section).toMatch(/(développement|dev)[^\n]*flottant/i)
    expect(section).toMatch(/CI[^\n]*flottant|flottant[^\n]*CI/i)
    // Raisons de la décision.
    expect(section).toMatch(/raisons?\b|parce que|\bcar\b/i)
  })

  it('dependabot watches the docker ecosystem for each Dockerfile directory', () => {
    const entries = read('.github/dependabot.yml').split(/^\s*-\s+package-ecosystem:\s*/m).slice(1)
    const dockerDirs = entries
      .filter((e) => /^["']?docker["']?\s*$/m.test(e.split('\n')[0]))
      .map((e) => /^\s*directory:\s*["']?([^"'\s]+)/m.exec(e)?.[1])
    expect(dockerDirs).toEqual(expect.arrayContaining(['/backend', '/frontend']))
  })

  it('runbook states the digest bump cadence', () => {
    const section = pinningSection(read('docs/runbook/deploiement-profils.md'))
    expect(section, 'section sur le figeage des images absente').not.toBe('')
    expect(section).toMatch(/hebdomadaire|weekly|alerte de sécurité/i)
  })
})
