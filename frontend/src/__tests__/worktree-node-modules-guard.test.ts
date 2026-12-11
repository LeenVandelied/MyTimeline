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
const tmpFiles: string[] = []
const makeTmp = () => {
  const dir = mkdtempSync(join(tmpdir(), 'wt-nm-guard-'))
  tmpDirs.push(dir)
  return dir
}
afterAll(() => {
  for (const dir of tmpDirs) rmSync(dir, { recursive: true, force: true })
  for (const file of tmpFiles) rmSync(file, { force: true })
})

describe('#272 — node_modules cannot be committed by mistake', () => {
  it('gitignore covers node_modules as a symlink', () => {
    // Dépôt temporaire avec le .gitignore réel : `frontend/node_modules` y est un vrai lien.
    // Repli si le système refuse de créer un lien (droits Windows) : un simple fichier, qui n'est
    // pas un dossier non plus. Le motif `node_modules/` (slash final) ne couvre que les dossiers,
    // donc les deux formes distinguent la règle manquante de la règle suffisante.
    const repo = makeTmp()
    // Git isolé du poste : aucune config globale ni système (core.excludesFile compris).
    const emptyConfig = join(repo, '..', `empty-gitconfig-${process.pid}`)
    writeFileSync(emptyConfig, '')
    tmpFiles.push(emptyConfig)
    const env = {
      ...process.env,
      GIT_CONFIG_GLOBAL: emptyConfig,
      GIT_CONFIG_SYSTEM: emptyConfig,
      GIT_CONFIG_NOSYSTEM: '1',
    }
    const git = (...args: string[]) =>
      spawnSync('git', ['-c', 'core.excludesFile=', ...args], { cwd: repo, encoding: 'utf8', env })
    expect(git('init', '--quiet').status).toBe(0)
    copyFileSync(resolve(repoRoot, '.gitignore'), join(repo, '.gitignore'))
    mkdirSync(join(repo, 'frontend'))
    const target = join(repo, 'elsewhere')
    mkdirSync(target)
    const link = join(repo, 'frontend', 'node_modules')
    let form = 'lien symbolique'
    try {
      symlinkSync(target, link, 'dir')
    } catch {
      writeFileSync(link, '')
      form = 'fichier de repli (lien impossible à créer sur ce poste)'
    }

    // Sans barre finale : c'est le chemin tel que git le voit pour un lien ou un fichier.
    const res = git('check-ignore', '--no-index', '--verbose', 'frontend/node_modules')
    const detail = `forme testée : ${form}\nstdout : ${res.stdout}\nstderr : ${res.stderr}`
    expect(res.status, `frontend/node_modules non ignoré\n${detail}`).toBe(0)
    // La règle qui ignore doit venir du .gitignore du dépôt, pas d'une config du poste.
    expect(res.stdout, `règle hors .gitignore\n${detail}`).toMatch(/^\.gitignore:\d+:/)
  })
})

describe('#272 — a populated node_modules is not reinstalled', () => {
  it('script skips install when node_modules is populated', () => {
    // `npm` factice en tête du PATH : journalise ses arguments et réussit.
    const bin = makeTmp()
    const log = join(bin, 'npm.log')
    writeFileSync(join(bin, 'npm'), '#!/usr/bin/env bash\necho "$*" >> "$NPM_FAKE_LOG"\nexit 0\n')
    chmodSync(join(bin, 'npm'), 0o755)

    // Les deux portées passent par le préflight : `frontend-unit` et `frontend` (5 étapes).
    for (const scope of ['frontend-unit', 'frontend']) {
      // Copie minimale du dépôt : le script résout ses chemins depuis sa propre position.
      const root = makeTmp()
      mkdirSync(join(root, 'scripts'))
      copyFileSync(
        resolve(repoRoot, 'scripts', 'test-quiet.sh'),
        join(root, 'scripts', 'test-quiet.sh'),
      )
      // Jeu de données proche d'une installation réelle : lockfile racine et lockfile caché
      // identiques, un paquet installé.
      const lock = '{"name":"fake","lockfileVersion":3,"packages":{}}\n'
      const fe = join(root, 'frontend')
      mkdirSync(join(fe, 'node_modules', 'some-dep'), { recursive: true })
      writeFileSync(join(fe, 'node_modules', 'some-dep', 'index.js'), '')
      writeFileSync(join(fe, 'package-lock.json'), lock)
      writeFileSync(join(fe, 'node_modules', '.package-lock.json'), lock)
      const scripts = {
        build: 'next build',
        test: 'vitest run',
        typecheck: 'tsc --noEmit',
        lint: 'eslint .',
        'format:check': 'prettier --check .',
      }
      writeFileSync(join(fe, 'package.json'), JSON.stringify({ scripts }) + '\n')

      rmSync(log, { force: true })
      const res = spawnSync('bash', [join(root, 'scripts', 'test-quiet.sh'), scope], {
        encoding: 'utf8',
        env: { ...process.env, PATH: `${bin}${delimiter}${process.env.PATH}`, NPM_FAKE_LOG: log },
      })
      const calls = existsSync(log) ? readFileSync(log, 'utf8').split('\n').filter(Boolean) : []
      const out = `portée ${scope}\nsortie du script\n${res.stdout}\n${res.stderr}`

      // Preuve que le faux npm est bien celui appelé : la suite unitaire a été lancée.
      expect(calls, out).toContain('test --silent')
      // Aucune commande d'installation, où qu'elle soit dans les arguments.
      const installs = calls.filter((c) => /(^|\s)(ci|install|i|add|clean-install)(\s|$)/.test(c))
      expect(installs, out).toEqual([])
      expect(res.status, out).toBe(0)
    }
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
      /(install|prépar)\w*[\s\S]{0,80}automatique(ment)?|automatique(ment)?[\s\S]{0,80}(install|prépar)/i,
    )
    // Pas de négation proche (« ne sont pas … automatiquement »).
    expect(section).not.toMatch(/\bne\s+(sont|est)\s+pas\b[^.]{0,80}automatique/i)
    // L'ancienne mention « pas traité » (issue #272) ne doit plus subsister.
    expect(section).not.toMatch(/n['’]est pas traité/)
  })
})
