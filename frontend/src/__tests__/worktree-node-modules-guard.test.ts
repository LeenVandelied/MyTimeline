// @vitest-environment node
import { spawnSync } from 'node:child_process'
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, join, resolve } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'

/**
 * #272 — `scripts/test-quiet.sh frontend` prépare lui-même `frontend/node_modules` dans une copie
 * de travail neuve. Garde par lecture statique (README), par git réel dans un dépôt temporaire
 * (.gitignore) et par exécution du script avec un `npm` factice (pas de réinstallation).
 * Les cas « installation automatique » (T1) et « échec d'installation, sortie 3 » (T2) restent manuels.
 */
const frontendRoot = resolve(__dirname, '..', '..')
const repoRoot = resolve(frontendRoot, '..')
// Normalise les fins de ligne : les fichiers sont en CRLF sur les postes Windows.
const read = (rel: string) => readFileSync(resolve(repoRoot, rel), 'utf8').replace(/\r\n/g, '\n')

const tmpDirs: string[] = []
const makeTmp = () => {
  const dir = mkdtempSync(join(tmpdir(), 'wt-nm-guard-'))
  tmpDirs.push(dir)
  return dir
}
afterAll(() => {
  for (const dir of tmpDirs) rmSync(dir, { recursive: true, force: true })
})

describe('#272 — node_modules cannot be committed by mistake', () => {
  it('gitignore covers node_modules as a symlink', () => {
    // Dépôt temporaire avec le .gitignore réel : `frontend/node_modules` y est un vrai lien.
    // Repli si le système refuse de créer un lien (droits Windows) : un simple fichier, qui n'est
    // pas un dossier non plus. Le motif `node_modules/` (slash final) ne couvre que les dossiers,
    // donc les deux formes distinguent la règle manquante de la règle suffisante.
    const repo = makeTmp()
    const git = (...args: string[]) => spawnSync('git', args, { cwd: repo, encoding: 'utf8' })
    expect(git('init', '--quiet').status).toBe(0)
    copyFileSync(resolve(repoRoot, '.gitignore'), join(repo, '.gitignore'))
    mkdirSync(join(repo, 'frontend'))
    const target = join(repo, 'elsewhere')
    mkdirSync(target)
    const link = join(repo, 'frontend', 'node_modules')
    try {
      symlinkSync(target, link, 'dir')
    } catch {
      writeFileSync(link, '')
    }

    // Sans barre finale : c'est le chemin tel que git le voit pour un lien ou un fichier.
    const res = git('check-ignore', '--no-index', '--verbose', 'frontend/node_modules')
    expect(res.status, `frontend/node_modules non ignoré en tant que lien\n${res.stdout}`).toBe(0)
  })
})

describe('#272 — a populated node_modules is not reinstalled', () => {
  it('script skips install when node_modules is populated', () => {
    // Copie minimale du dépôt : le script résout ses chemins depuis sa propre position.
    const root = makeTmp()
    mkdirSync(join(root, 'scripts'))
    copyFileSync(
      resolve(repoRoot, 'scripts', 'test-quiet.sh'),
      join(root, 'scripts', 'test-quiet.sh'),
    )
    mkdirSync(join(root, 'frontend', 'node_modules', 'some-dep'), { recursive: true })
    writeFileSync(join(root, 'frontend', 'node_modules', 'some-dep', 'index.js'), '')
    writeFileSync(join(root, 'frontend', 'package.json'), '{"scripts":{"test":"vitest run"}}\n')

    // `npm` factice en tête du PATH : journalise ses arguments et réussit.
    const bin = makeTmp()
    const log = join(bin, 'npm.log')
    writeFileSync(join(bin, 'npm'), '#!/usr/bin/env bash\necho "$*" >> "$NPM_FAKE_LOG"\nexit 0\n')
    chmodSync(join(bin, 'npm'), 0o755)

    const res = spawnSync('bash', [join(root, 'scripts', 'test-quiet.sh'), 'frontend-unit'], {
      encoding: 'utf8',
      env: { ...process.env, PATH: `${bin}${delimiter}${process.env.PATH}`, NPM_FAKE_LOG: log },
    })
    const calls = existsSync(log)
      ? readFileSync(log, 'utf8').split('\n').filter(Boolean)
      : []

    // Preuve que le faux npm est bien celui appelé : la suite unitaire a été lancée.
    expect(calls, `sortie du script\n${res.stdout}\n${res.stderr}`).toContain('test --silent')
    // Aucune installation (npm ci, npm install, npm i) n'a été lancée.
    expect(calls.filter((c) => /^(ci|install|i|add)\b/.test(c))).toEqual([])
    expect(res.status).toBe(0)
  })
})

describe('#272 — README describes automatic provisioning', () => {
  it('README describes automatic provisioning', () => {
    const readme = read('README.md')
    const start = readme.indexOf('### 4. `node_modules`')
    expect(start, 'piège 4 introuvable dans README.md').toBeGreaterThan(-1)
    const next = readme.indexOf('\n### ', start + 1)
    const section = readme.slice(start, next === -1 ? undefined : next)

    // Les dépendances sont préparées (installées) automatiquement par le script.
    expect(section).toMatch(
      /(install|prépar)\w*[\s\S]{0,80}automatiquement|automatiquement[\s\S]{0,80}(install|prépar)/i,
    )
    // L'ancienne mention « pas traité » (issue #272) ne doit plus subsister.
    expect(section).not.toMatch(/n'est pas traité/)
  })
})
