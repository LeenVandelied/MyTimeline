#!/usr/bin/env bash
#
# test-quiet.sh — lanceur de tests à sortie condensée pour MyTimeline.
#
# Isole la sortie verbeuse Maven/Testcontainers du contexte appelant (agent
# test-runner, briefings de sprint) et ne remonte que l'essentiel : la ligne
# "Tests run: ..." et le statut BUILD SUCCESS/FAILURE. En cas d'échec, la
# sortie complète est conservée dans un fichier de log dont le chemin est
# affiché.
#
# Usage (appelable depuis la racine du repo OU n'importe où) :
#   ./scripts/test-quiet.sh [scope]
#
# Scopes :
#   unit | backend   (défaut) → suite backend Spring Boot (Testcontainers Postgres, Docker requis)
#   coverage                  → idem + rapport de couverture si jacoco est configuré
#   frontend                  → vérification frontend COMPLÈTE, alignée sur le job CI `frontend` :
#                               build (next build) → tests unitaires (vitest run) → typecheck
#                               (tsc --noEmit) → lint (eslint .) → format (prettier --check, `npm run format:check`).
#                               S'arrête au premier échec.
#                               E2E NON inclus. Ordre de grandeur mesuré (#434, cache .next
#                               chaud, macOS/M-series) : ~90 s au total (build 49 s, vitest 27 s,
#                               typecheck 7 s, lint 5 s). Un cache .next froid rallonge le build.
#   frontend-unit             → tests unitaires frontend Vitest SEULS (npm test = "vitest run",
#                               ~27 s). Boucle de dev rapide. ⚠ Un vert ici ne dit RIEN du build :
#                               `next build` a déjà attrapé des erreurs invisibles à Vitest et à
#                               tsc (PIT-S22-001, PIT-S41-005). Ne jamais conclure « frontend
#                               vert » sur ce scope — c'est exactement le malentendu PIT-S60-009
#                               que le scope `frontend` ci-dessus corrige.
#   e2e                       → tests E2E Playwright (npm run test:e2e ; navigateurs + stack requis)
#   ⚠ `frontend`, `frontend-unit` et `all` INSTALLENT les dépendances (`npm ci` dans frontend/) si
#     node_modules est absent ou vide (#272) : le réseau est requis, la première exécution est plus
#     longue, et les scripts d'installation des paquets s'exécutent. Un node_modules rempli n'est
#     jamais réinstallé. Un node_modules en lien symbolique est refusé (sortie 3).
#   all                       → backend puis vérification frontend complète (idem scope `frontend`).
#                               E2E NON inclus (nécessite la stack complète — lancer `e2e` séparément).
#
# ⚠ Arbre de travail PARTAGÉ (fan-out de sprint) : les scopes `frontend` et `all` lancent
#   `next build`, qui RÉÉCRIT frontend/.next. Un `next dev` tenu par un autre agent dans le même
#   worktree meurt sans autre signal que la mort de sa tâche de fond (PIT-S62-009). Utiliser
#   `frontend-unit` quand un serveur Next tourne à côté.
#
# Commande sous-jacente backend (la sortie verbeuse part dans un log, seul
# l'agrégat "Tests run:" + le verdict sont affichés) :
#   cd backend && SKIP_DELEGATION=1 ./mvnw test
# La variante quiet validée manuellement reste équivalente et fonctionne :
#   cd backend && SKIP_DELEGATION=1 ./mvnw -q test
# (SKIP_DELEGATION=1 neutralise le hook qui bloque `mvn test` nu ; le profil de
#  test injecte la datasource via Testcontainers, aucun DB_PASSWORD requis.)
#
set -euo pipefail

# --- Résolution du repo root depuis l'emplacement réel du script -------------
# Sans sous-processus : sous Windows (Git Bash) chaque `$(…)`, `dirname` ou `grep` coûte
# 0,1 à 0,2 s, et le test #272 lance ce script plusieurs fois (délai Vitest de 5 s).
# Chemin Windows natif (antislashs) accepté, comme le faisait `dirname`. Conversion limitée à
# Git Bash / Cygwin : sous Linux un nom de dossier peut contenir un antislash.
_script_path="${BASH_SOURCE[0]}"
case "${OSTYPE:-}" in
  msys*|cygwin*) _script_path="${_script_path//\\//}" ;;
esac
case "${_script_path}" in
  */*) _script_dir="${_script_path%/*}" ;;
  *) _script_dir="." ;;
esac
_start_dir="${PWD}"
cd "${_script_dir:-/}" >/dev/null 2>&1
SCRIPT_DIR="${PWD}"
cd .. >/dev/null 2>&1
REPO_ROOT="${PWD}"
if ! cd "${_start_dir}" >/dev/null 2>&1; then
  echo "✗ Impossible de revenir au répertoire de départ : ${_start_dir}" >&2
  exit 1
fi
BACKEND_DIR="${REPO_ROOT}/backend"
FRONTEND_DIR="${REPO_ROOT}/frontend"

SCOPE="${1:-unit}"

# --- Backend : sélectionne le wrapper si présent, sinon mvn système ----------
backend_mvn_cmd() {
  if [ -x "${BACKEND_DIR}/mvnw" ]; then
    echo "./mvnw"
  elif command -v mvn >/dev/null 2>&1; then
    echo "mvn"
  else
    echo "" # ni wrapper ni mvn
  fi
}

run_backend() {
  local goals=( "$@" ) # ex. ("test") ou ("test" "jacoco:report")
  local mvn_bin
  mvn_bin="$(backend_mvn_cmd)"
  if [ -z "${mvn_bin}" ]; then
    echo "✗ Ni ./mvnw (backend) ni mvn système trouvés — impossible de lancer les tests backend." >&2
    return 127
  fi

  local logfile
  logfile="$(mktemp -t mytimeline-backend-tests.XXXXXX.log)"

  echo "▶ Backend : ${mvn_bin} ${goals[*]}  (cwd=backend, SKIP_DELEGATION=1)"
  echo "  log complet → ${logfile}"

  local status=0
  # Sortie verbeuse complète capturée dans le log ; seul l'essentiel est affiché.
  # (Pas de -q ici, sinon surefire masque l'agrégat "Tests run:" et "BUILD SUCCESS"
  #  qu'on veut justement remonter. Le -q manuel reste valide hors script.)
  ( cd "${BACKEND_DIR}" && SKIP_DELEGATION=1 "${mvn_bin}" "${goals[@]}" ) \
    >"${logfile}" 2>&1 || status=$?

  # Résumé condensé : agrégat surefire (ligne "Tests run:" SANS suffixe "- in ...",
  # c.-à-d. le total du bloc Results) + le verdict du build.
  grep -E "^\[INFO\] Tests run:|^Tests run:" "${logfile}" | grep -v -- "- in " | tail -n 1 || true
  grep -E "BUILD (SUCCESS|FAILURE)" "${logfile}" | tail -n 1 || true

  if [ "${status}" -ne 0 ]; then
    # En cas d'échec, remonter aussi les classes/tests en échec pour le diagnostic.
    grep -E "Tests run:.*(Failures: [1-9]|Errors: [1-9])|FAIL|\[ERROR\]" "${logfile}" | tail -n 30 || true
    echo "✗ Backend : échec (exit ${status}). Sortie complète : ${logfile}" >&2
    return "${status}"
  fi
  echo "✓ Backend : OK"
  rm -f "${logfile}"
  return 0
}

# --- Préflight frontend (#308) -----------------------------------------------
# Mode d'échec visé : `node_modules` absent ou incomplet dans le répertoire
# RÉELLEMENT testé. Le symptôme brut est trompeur — la suite
# src/__tests__/console-error-guard.test.ts charge la config ESLint réelle
# (`new ESLint().calculateConfigForFile`), donc exécute les imports de
# frontend/eslint.config.mjs ; un plugin manquant y produit
#   Error: Cannot find package 'eslint-plugin-storybook' imported from …
# qui se lit comme une régression de la garde anti-fuite credentials #160/#258
# alors que seul l'environnement est en cause. Cas déjà survenu deux fois
# (PIT-S41-004, PIT-S53-006 : rapport d'agent entièrement faux mais plausible).
# #272 — dépendances absentes ou vides : le préflight lance lui-même `npm ci` dans la copie
# testée, puis poursuit. Si l'installation échoue (hors ligne, erreur), sortie 3 avec le
# diagnostic et la commande manuelle. Un node_modules déjà rempli n'est jamais réinstallé.
# Un paquet manquant malgré un dossier rempli échoue toujours AVANT vitest, avec le diagnostic.
frontend_env_hint() {
  cat >&2 <<EOF
  ─────────────────────────────────────────────────────────────────────────────
  Ce n'est PAS une régression du code testé : l'environnement Node du
  répertoire ci-dessous est absent ou incomplet.
    répertoire testé : ${FRONTEND_DIR}
    script exécuté   : ${SCRIPT_DIR}/test-quiet.sh  (les chemins sont résolus
                       depuis la position du script, jamais depuis le cwd)
  Correctif :
    ( cd "${FRONTEND_DIR}" && npm ci )
  Chaque worktree de sprint (.claude/worktrees/…) a son PROPRE node_modules :
  lancer ce script depuis le dépôt principal ne teste PAS le code du worktree,
  et inversement. Vérifier le dépôt visé :
    /usr/bin/git -C "${REPO_ROOT}" rev-parse --show-toplevel
    /usr/bin/git -C "${REPO_ROOT}" branch --show-current
  Le script installe lui-même les dépendances d'une copie neuve (#272). Ce message
  n'apparaît que si cette installation a échoué ou si le dossier est incomplet.
  ─────────────────────────────────────────────────────────────────────────────
EOF
}

# --- Installation automatique des dépendances frontend (#272) ----------------
# Verrou par `mkdir` (atomique, portable : pas de `flock` sous Git Bash) dans frontend/, ignoré par
# git. Le second appelant attend (délai borné) puis revérifie node_modules au lieu de réinstaller.
# Un verrou périmé (processus tué sans trap) se supprime à la main : le message d'échec le dit.
FRONTEND_INSTALL_LOCK=".install-deps.lock"
FRONTEND_INSTALL_LOCK_WAIT=300 # secondes

# Équivalent de `ls -A` non vide, sans sous-processus (le lien mort compte comme une entrée).
frontend_deps_present() {
  local dir="${FRONTEND_DIR}/node_modules" entry
  [ -d "${dir}" ] || return 1
  for entry in "${dir}"/* "${dir}"/.[!.]* "${dir}"/..?*; do
    if [ -e "${entry}" ] || [ -L "${entry}" ]; then
      return 0
    fi
  done
  return 1
}

# Le package.json du frontend déclare-t-il ce script npm ? Lecture par `read`, sans `grep`.
frontend_has_script() {
  local pkg="${FRONTEND_DIR}/package.json" content re
  [ -f "${pkg}" ] || return 1
  read -r -d '' content <"${pkg}" || true
  re="\"$1\"[[:blank:]]*:"
  [[ "${content}" =~ ${re} ]]
}

frontend_release_lock() {
  rmdir "${FRONTEND_DIR}/${FRONTEND_INSTALL_LOCK}" 2>/dev/null || true
}

frontend_run_install() {
  if ! command -v npm >/dev/null 2>&1; then
    echo "✗ Frontend : 'npm' introuvable dans le PATH — impossible d'installer les dépendances." >&2
    return 127
  fi
  local logfile
  logfile="$(mktemp -t mytimeline-frontend-install.XXXXXX.log)"
  echo "▶ Frontend : dépendances absentes ou vides — installation pour cette copie (npm ci, cwd=frontend)"
  echo "  log complet → ${logfile}"
  if ! ( cd "${FRONTEND_DIR}" && npm ci ) >"${logfile}" 2>&1; then
    echo "✗ Frontend : l'installation automatique des dépendances (npm ci) a échoué. Sortie complète : ${logfile}" >&2
    tail -n 20 "${logfile}" >&2 || true
    frontend_env_hint
    return 3
  fi
  rm -f "${logfile}"
  echo "✓ Frontend : dépendances installées (npm ci)"
  return 0
}

frontend_install_deps() {
  local lock="${FRONTEND_DIR}/${FRONTEND_INSTALL_LOCK}"
  local waited=0
  until mkdir "${lock}" 2>/dev/null; do
    if [ "${waited}" -ge "${FRONTEND_INSTALL_LOCK_WAIT}" ]; then
      echo "✗ Frontend : verrou d'installation ${lock} tenu depuis plus de ${FRONTEND_INSTALL_LOCK_WAIT} s." >&2
      echo "  Si aucune installation ne tourne, le supprimer : rmdir \"${lock}\"" >&2
      return 3
    fi
    [ "${waited}" -eq 0 ] && echo "⏳ Frontend : une autre installation est en cours dans cette copie — attente du verrou."
    sleep 2
    waited=$((waited + 2))
  done
  # Verrou libéré à la sortie, y compris sur interruption.
  trap frontend_release_lock EXIT
  trap 'exit 130' INT
  trap 'exit 143' TERM

  local status=0
  # Revérification sous verrou : l'appelant précédent a pu terminer l'installation.
  if frontend_deps_present && [ "${waited}" -gt 0 ]; then
    echo "✓ Frontend : dépendances installées par un autre appelant — pas de réinstallation."
  elif ! frontend_deps_present; then
    frontend_run_install || status=$?
  fi
  frontend_release_lock
  trap - EXIT INT TERM
  return "${status}"
}

frontend_preflight() {
  # Un lien symbolique est refusé : l'installation écrirait à travers le lien, dans une autre
  # copie, et le lien pourrait être commité. Chaque copie a son propre dossier.
  if [ -L "${FRONTEND_DIR}/node_modules" ]; then
    echo "✗ Frontend : ${FRONTEND_DIR}/node_modules est un lien symbolique — refus (rien n'est installé à travers le lien)." >&2
    echo "  Le supprimer (rm \"${FRONTEND_DIR}/node_modules\") : le script installera les dépendances de cette copie." >&2
    return 3
  fi
  # Absent, ou présent mais vide (install interrompue), ou installation en cours par un autre
  # appelant (verrou) : installation propre dans cette copie, sans nouvel essai en cas d'échec.
  if ! frontend_deps_present || [ -d "${FRONTEND_DIR}/${FRONTEND_INSTALL_LOCK}" ]; then
    frontend_install_deps || return $?
  fi

  if ! command -v node >/dev/null 2>&1; then
    echo "✗ Frontend : 'node' introuvable dans le PATH — impossible de lancer Vitest." >&2
    return 127
  fi

  # Résolvabilité des paquets importés par eslint.config.mjs. Limites assumées :
  # ne couvre QUE les imports mono-ligne de ce seul fichier (un import multi-ligne
  # ou un `require()` dynamique passe sous le radar), et ne valide pas le reste de
  # l'arbre de dépendances — c'est un détecteur du cas de figure documenté
  # ci-dessus, pas une vérification d'intégrité de node_modules.
  local missing=""
  local probe_status=0
  # Sans eslint.config.mjs le sondage n'a rien à lire (il sortait déjà à vide) : pas de spawn `node`.
  # Le corps du `if` n'est pas indenté : le heredoc quoté se termine par PREFLIGHT_JS en colonne 0.
  if [ -f "${FRONTEND_DIR}/eslint.config.mjs" ]; then
  missing="$(PREFLIGHT_FRONTEND_DIR="${FRONTEND_DIR}" node - <<'PREFLIGHT_JS'
const fs = require('fs')
const path = require('path')
const { createRequire } = require('module')

const dir = process.env.PREFLIGHT_FRONTEND_DIR
const cfgPath = path.join(dir, 'eslint.config.mjs')
if (!fs.existsSync(cfgPath)) process.exit(0)

const src = fs.readFileSync(cfgPath, 'utf8')
const specs = new Set()
const importRe = /^\s*import\s[^'"]*['"]([^'"]+)['"]/gm
let m
while ((m = importRe.exec(src)) !== null) specs.add(m[1])

const req = createRequire(path.join(dir, '__preflight__.cjs'))
const missing = []
for (const spec of specs) {
  if (spec.startsWith('.') || spec.startsWith('/') || spec.startsWith('node:')) continue
  try {
    req.resolve(spec)
  } catch (err) {
    // Seul un paquet INTROUVABLE compte. Un paquet présent mais non exposé en
    // CJS échoue avec ERR_PACKAGE_PATH_NOT_EXPORTED : ce n'est pas un manque.
    if (err.code === 'MODULE_NOT_FOUND' || err.code === 'ERR_MODULE_NOT_FOUND') missing.push(spec)
  }
}
process.stdout.write(missing.join(' '))
PREFLIGHT_JS
  )" || probe_status=$?
  fi

  if [ "${probe_status}" -ne 0 ]; then
    # Le préflight ne doit jamais empêcher de lancer les tests : on prévient et on passe.
    echo "⚠ Frontend : préflight de résolution non concluant (exit ${probe_status}) — poursuite vers Vitest." >&2
    return 0
  fi

  if [ -n "${missing}" ]; then
    echo "✗ Frontend : paquet(s) importé(s) par eslint.config.mjs non résolvable(s) : ${missing}" >&2
    echo "  Sans ce préflight, le symptôme est \"Cannot find package …\" dans" >&2
    echo "  src/__tests__/console-error-guard.test.ts (il charge la config ESLint réelle)," >&2
    echo "  ce qui se lit à tort comme une régression de la garde console.error #160/#258." >&2
    frontend_env_hint
    return 3
  fi
  return 0
}

# --- Frontend unitaires : Vitest ("test" = "vitest run") ---------------------
# $1 = "required" (optionnel), $2 = "preflight-done" (optionnel).
# Revue du S78, cycle 2 : ces deux paramètres remplacent une garde `grep` que
# `run_frontend` portait en double. Deux `grep` sur la même clé, c'est DEUX
# sources de vérité — le jour où l'une dérive, `run_frontend` passe sa garde puis
# `run_frontend_unit` skippe à 0, et le « ✓ OK » final ment de nouveau.
run_frontend_unit() {
  local required="${1:-}"
  local preflight_done="${2:-}"
  # Suite unitaire Vitest. Skip explicite si aucun script "test" (plutôt qu'un
  # faux échec) — sauf en mode `required`, cf. run_frontend_npm_step. Code de
  # sortie de Vitest propagé : un test rouge => script rouge (critère #133).
  if frontend_has_script test; then
    # #308 — échouer avec un diagnostic actionnable plutôt que de laisser Vitest
    # cracher un « Cannot find package » qui accuse le code.
    if [ "${preflight_done}" != "preflight-done" ]; then
      local pre=0
      frontend_preflight || pre=$?
      if [ "${pre}" -ne 0 ]; then
        return "${pre}"
      fi
    fi
    echo "▶ Frontend (unitaires) : npm test  (vitest run, cwd=frontend)"
    local status=0
    ( cd "${FRONTEND_DIR}" && npm test --silent ) || status=$?
    if [ "${status}" -ne 0 ]; then
      echo "✗ Frontend (unitaires) : échec Vitest (exit ${status})." >&2
      return "${status}"
    fi
    echo "✓ Frontend (unitaires) : OK"
  elif [ "${required}" = "required" ]; then
    echo "✗ Frontend (unitaires) : aucun script \"test\" dans ${FRONTEND_DIR}/package.json." >&2
    echo "  Le scope 'frontend' annonce les tests unitaires : les sauter rendrait son" >&2
    echo "  verdict faux. Rétablir le script, ou utiliser le scope 'frontend-unit'." >&2
    return 3
  else
    echo "⊘ Frontend : aucun script \"test\" (Vitest) dans package.json — skip."
  fi
  return 0
}

# --- Frontend : une étape npm générique (build / typecheck / lint) -----------
# $1 = nom du script npm, $2 = libellé affiché, $3 = "required" (optionnel).
#
# POURQUOI $3 EXISTE (revue du S78, MAJEUR). La politique « script absent => skip
# retour 0 » vient de run_frontend_unit et se défend pour un scope OPTIONNEL. Elle
# est INTENABLE dans le scope `frontend`, qui ANNONCE « build + tests + typecheck
# + lint » : un script renommé ou supprimé y produirait un skip silencieux suivi
# d'un « ✓ OK (build + tests unitaires + typecheck + lint) » mentant sur ce qui a
# tourné. C'est exactement le défaut que l'issue #434 corrige — le réintroduire
# par la porte de derrière serait un comble (famille PIT-S64-007 : un gate dont
# une étape ne peut pas échouer ne prouve rien).
# En mode required, un script manquant est une ERREUR de configuration : sortie 3,
# le même code que le préflight, avec un diagnostic actionnable.
run_frontend_npm_step() {
  local script="$1"
  local label="$2"
  local required="${3:-}"
  if ! frontend_has_script "${script}"; then
    if [ "${required}" = "required" ]; then
      echo "✗ Frontend (${label}) : aucun script \"${script}\" dans ${FRONTEND_DIR}/package.json." >&2
      echo "  Le scope 'frontend' annonce build + tests + typecheck + lint + format : une étape" >&2
      echo "  manquante rendrait son verdict faux. Rétablir le script, ou retirer l'étape" >&2
      echo "  de run_frontend ET de son message final." >&2
      return 3
    fi
    # NOTE (revue S78, cycle 2) : cette branche n'a plus AUCUN appelant — les
    # 5 appels de run_frontend passent `required`. Conservée délibérément : elle est
    # la politique par défaut de la fonction, et un futur scope optionnel qui
    # réutiliserait ce helper la voudrait. Si elle survit sans appelant plusieurs
    # sprints de plus, la supprimer plutôt que de la laisser documenter une
    # politique que personne n'exerce.
    echo "⊘ Frontend (${label}) : aucun script \"${script}\" dans package.json — skip."
    return 0
  fi
  echo "▶ Frontend (${label}) : npm run ${script}  (cwd=frontend)"
  local status=0
  ( cd "${FRONTEND_DIR}" && npm run "${script}" ) || status=$?
  if [ "${status}" -ne 0 ]; then
    echo "✗ Frontend (${label}) : échec (exit ${status})." >&2
    if [ "${script}" = "format:check" ]; then
      echo "  Pour corriger la mise en forme : (cd frontend && npm run format)" >&2
    fi
    return "${status}"
  fi
  echo "✓ Frontend (${label}) : OK"
  return 0
}

# --- Frontend : vérification COMPLÈTE, alignée sur le job CI `frontend` -------
# #434 — le scope `frontend` ne lançait QUE Vitest alors que le README et les
# briefings de sprint le décrivaient comme « tests + build + typecheck + lint ».
# Ce malentendu a produit un rapport de vérification entièrement faux (PIT-S60-009).
# Arbitrage : étendre le scope plutôt que le renommer, pour que son nom redevienne
# vrai (détail et coût : docs/memory/sprints/sprint-78/issue-434-done.md).
#
# ORDRE = celui du job CI `frontend` (build → tests → typecheck → lint → format), et pas
# l'ordre « le moins cher d'abord » : tsconfig.json inclut `.next/types/**`, donc
# un typecheck lancé AVANT le build lit les types d'un build antérieur et peut
# rougir sur une route fantôme (PIT-S60-007). Le build doit les régénérer d'abord.
# S'arrête au PREMIER échec — le code de sortie remonté est celui de l'étape rouge.
run_frontend() {
  local pre=0
  frontend_preflight || pre=$?
  if [ "${pre}" -ne 0 ]; then
    return "${pre}"
  fi

  echo "▶ Frontend : vérification complète (build → tests → typecheck → lint → format)"
  # `|| return $?` EXPLICITE sur chaque étape (revue du S78, MAJEUR).
  # `set -euo pipefail` en tête de fichier suffisait tant que run_frontend est
  # appelé nûment (c'est le cas aujourd'hui : `case` plus bas), mais `set -e` est
  # DÉSARMÉ dès qu'une fonction est appelée en contexte conditionnel
  # (`run_frontend || x`, `if run_frontend`, `$(run_frontend)`). Le jour où un
  # appelant l'enveloppe ainsi, les 5 étapes s'enchaîneraient malgré un rouge et
  # la fonction rendrait 0 en affichant « ✓ OK ». La propagation ne doit pas
  # dépendre du contexte d'appel : on la rend explicite.
  run_frontend_npm_step build "build" required || return $?
  # `required` : même exigence que les étapes npm — un skip ici rendrait faux le
  # « tests unitaires » du message final. `preflight-done` : le préflight vient
  # d'être joué ci-dessus, inutile de relancer son spawn `node`.
  run_frontend_unit required preflight-done || return $?
  run_frontend_npm_step typecheck "typecheck" required || return $?
  run_frontend_npm_step lint "lint" required || return $?
  # Même dernière étape que le job CI `frontend` (#660). Prettier ne corrige pas : l'aide
  # `npm run format` est affichée par run_frontend_npm_step en cas d'échec.
  run_frontend_npm_step format:check "format" required || return $?
  echo "✓ Frontend : OK (build + tests unitaires + typecheck + lint + format)"
  return 0
}

# --- E2E : Playwright ("test:e2e" = "playwright test") -----------------------
run_e2e() {
  # Suite E2E Playwright. Nécessite les navigateurs Playwright ET la stack
  # (backend + frontend) accessibles là où le script tourne (local + CI, cf. job
  # `e2e` de .github/workflows/ci.yml). Skip explicite si aucun script "test:e2e".
  # Code de sortie de Playwright propagé (critère #207).
  if frontend_has_script test:e2e; then
    echo "▶ E2E : npm run test:e2e  (Playwright, cwd=frontend)"
    local status=0
    ( cd "${FRONTEND_DIR}" && npm run test:e2e ) || status=$?
    if [ "${status}" -ne 0 ]; then
      echo "✗ E2E : échec Playwright (exit ${status}). Vérifier navigateurs (npx playwright install) et stack up." >&2
      return "${status}"
    fi
    echo "✓ E2E : OK"
  else
    echo "⊘ E2E : aucun script \"test:e2e\" (Playwright) dans package.json — skip."
  fi
  return 0
}

case "${SCOPE}" in
  unit|backend)
    run_backend test
    ;;
  coverage)
    # #169 — jacoco-maven-plugin est desormais PRESENT dans backend/pom.xml, donc
    # c'est la branche `test jacoco:report` qui s'execute (rapport dans
    # backend/target/site/jacoco/). Le `else` est conserve comme filet : il resterait
    # vrai si le plugin etait un jour retire. SEULE cette ligne de commentaire a ete
    # touchee ici — le branchement lui-meme, arbitre par #434, est inchange.
    if grep -q "jacoco" "${BACKEND_DIR}/pom.xml" 2>/dev/null; then
      run_backend test jacoco:report
    else
      echo "ℹ jacoco non configuré dans backend/pom.xml — exécution de la suite sans rapport de couverture."
      run_backend test
    fi
    ;;
  frontend)
    run_frontend
    ;;
  frontend-unit)
    run_frontend_unit
    ;;
  e2e)
    run_e2e
    ;;
  all)
    run_backend test
    run_frontend
    ;;
  -h|--help|help)
    sed -n '2,/^set -euo pipefail/{/^set -euo pipefail/!p}' "${BASH_SOURCE[0]}"
    ;;
  *)
    echo "Scope inconnu : '${SCOPE}'. Scopes valides : unit | backend | coverage | e2e | frontend | frontend-unit | all" >&2
    exit 2
    ;;
esac
