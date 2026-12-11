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

// Images de tous les services Compose, hors images applicatives ghcr (hors périmètre).
function externalServiceImages(compose: string): string[] {
  return stripComments(compose)
    .split('\n')
    .map((l) => /^ {4}image:\s*(\S+)/.exec(l)?.[1]?.replace(/^["']|["']$/g, ''))
    .filter((i): i is string => !!i && !i.startsWith('ghcr.io/'))
}

// Section du guide consacrée au figeage des images, jusqu'au prochain titre de même niveau.
// Les lignes d'un bloc de code (```) ne sont jamais des titres.
function pinningSection(runbook: string): string {
  const lines = runbook.split('\n')
  let inFence = false
  let level = 0
  const out: string[] = []
  for (const line of lines) {
    const fence = /^\s*```/.test(line)
    const h = !inFence && !fence ? /^(#{1,6}) (.*)$/.exec(line) : null
    if (level === 0) {
      if (h && h[1].length >= 2 && h[1].length <= 3 && /figeage|empreinte/i.test(h[2])) level = h[1].length
    } else {
      if (h && h[1].length <= level) break
      out.push(line)
    }
    if (fence) inFence = !inFence
  }
  return out.join('\n')
}

// Dossiers d'une entrée dependabot : `directory:` ou `directories:` (liste en ligne ou en tirets).
function entryDirs(entry: string): string[] {
  const dirs: string[] = []
  const single = /^\s*directory:\s*["']?([^"'\s]+)/m.exec(entry)
  if (single) dirs.push(single[1])
  const inline = /^\s*directories:\s*\[([^\]]*)\]/m.exec(entry)
  if (inline) dirs.push(...inline[1].split(',').map((d) => d.trim().replace(/^["']|["']$/g, '')))
  const block = /^\s*directories:\s*\n((?:\s*-\s*\S+\n?)+)/m.exec(entry)
  if (block) dirs.push(...[...block[1].matchAll(/-\s*["']?([^"'\s]+)/g)].map((m) => m[1]))
  return dirs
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
    const images = externalServiceImages(compose)
    expect(images.length, 'aucune image de service trouvée').toBeGreaterThan(0)
    expect(unpinned(images), 'image(s) de service non figée(s)').toEqual([])
  })

  it('runbook records the dev versus prod pinning decision', () => {
    const section = pinningSection(read('docs/runbook/deploiement-profils.md'))
    expect(section, 'section sur le figeage des images absente').not.toBe('')
    // Périmètre : production figée, développement et CI flottants.
    expect(section).toMatch(/production[^\n]*(figé|épinglé)/i)
    expect(section).toMatch(/\b(d[ée]veloppement|dev)\b[^\n]*flottant/i)
    expect(section).toMatch(/\bCI\b[^\n]*flottant|flottant[^\n]*\bCI\b/)
    // Raisons de la décision.
    expect(section).toMatch(/raisons?\b|parce que|\bcar\b/i)
  })

  it('dependabot watches the docker ecosystem for each Dockerfile directory', () => {
    const entries = read('.github/dependabot.yml').split(/^\s*-\s+package-ecosystem:\s*/m).slice(1)
    const dockerDirs = entries
      .filter((e) => /^["']?docker["']?\s*$/m.test(e.split('\n')[0]))
      .flatMap(entryDirs)
    expect(dockerDirs).toEqual(expect.arrayContaining(['/backend', '/frontend']))
  })

  it('runbook states the digest bump cadence', () => {
    const section = pinningSection(read('docs/runbook/deploiement-profils.md'))
    expect(section, 'section sur le figeage des images absente').not.toBe('')
    expect(section).toMatch(/hebdomadaire|weekly|chaque semaine|mensuel|monthly|alertes? de sécurité/i)
  })
})
