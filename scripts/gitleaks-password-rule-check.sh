#!/usr/bin/env bash
# =============================================================
# gitleaks-password-rule-check.sh — Cas de test de la règle gitleaks « mot de passe en clair »
# (#436, sprint 60, audit d'exposition #249 §3.1). Cas T1 à T4 et T7 du ticket.
#
# CE QUE FAIT CE SCRIPT : un dépôt git JETABLE par cas (mktemp -d, nettoyé par trap) reçoit le
# `.gitleaks.toml` du dépôt, puis `gitleaks git` le scanne (--redact, rapport JSON). Chaque cas
# donne un verdict PASS/FAIL, le script sort en code 1 si un cas échoue. Aucune valeur n'est un
# secret réel : ce sont des mots de passe de démonstration inventés.
#
# USAGE :
#   GITLEAKS_BIN=/chemin/gitleaks ./scripts/gitleaks-password-rule-check.sh        # tous les cas
#   ./scripts/gitleaks-password-rule-check.sh T1 T3                                # cas choisis
#
# PRÉ-REQUIS : gitleaks 8.30.1 (version épinglée par la CI), via GITLEAKS_BIN ou le PATH.
# CODES DE SORTIE : 0 tous les cas passent, 1 au moins un cas échoue, 3 gitleaks absent ou
# d'une autre version.
# =============================================================
set -euo pipefail

EXPECTED_VERSION="8.30.1"
RULE_ID="spring-config-password"

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CONFIG="$ROOT/.gitleaks.toml"
CI_FILE="$ROOT/.github/workflows/ci.yml"

BIN="${GITLEAKS_BIN:-gitleaks}"
if ! command -v "$BIN" >/dev/null 2>&1; then
  echo "ERREUR : gitleaks introuvable (GITLEAKS_BIN='${GITLEAKS_BIN:-}', PATH). Version requise : $EXPECTED_VERSION." >&2
  exit 3
fi
actual_version="$("$BIN" version 2>/dev/null | tr -d '\r' | tail -n 1 | sed 's/^v//')"
if [ "$actual_version" != "$EXPECTED_VERSION" ]; then
  echo "ERREUR : gitleaks $actual_version trouvé, la CI épingle $EXPECTED_VERSION." >&2
  exit 3
fi

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

RES="backend/src/main/resources"
FAILED=0
FINDINGS=""

# Mot de passe de démonstration : 10 lettres minuscules, forme de la valeur de l'audit §3.1.
WITNESS_LINE='spring.datasource.password=quietriver'

# new_repo <nom> : crée un dépôt jetable, y copie la config, laisse le répertoire courant dedans.
new_repo() {
  REPO="$WORK/$1"
  mkdir -p "$REPO/$RES"
  git -C "$REPO" init -q
  git -C "$REPO" config core.autocrlf false
  cp "$CONFIG" "$REPO/.gitleaks.toml"
  cd "$REPO"
}

# commit_all : commit des seuls fichiers de configuration (pas le .gitleaks.toml).
commit_all() {
  git add backend
  git -c user.name=check -c user.email=check@example.invalid commit -q -m "fixture"
}

# scan : lance gitleaks, remplit FINDINGS avec une ligne « <RuleID> <fichier> » par détection.
scan() {
  rm -f report.json
  "$BIN" git . --config .gitleaks.toml --redact --report-format json --report-path report.json \
    --exit-code 0 --no-banner --log-level error >/dev/null
  local rules files
  rules="$(grep -o '"RuleID": *"[^"]*"' report.json | sed 's/.*: *"\(.*\)"/\1/' || true)"
  files="$(grep -o '"File": *"[^"]*"' report.json | sed 's/.*: *"\(.*\)"/\1/' || true)"
  if [ -n "$rules" ]; then
    FINDINGS="$(paste -d' ' <(echo "$rules") <(echo "$files"))"
  else
    FINDINGS=""
  fi
}

# flagged <règle> <fichier> : vrai si la règle signale ce fichier.
flagged() { grep -qxF "$1 $2" <<<"$FINDINGS"; }
# flagged_any <fichier> : vrai si une règle quelconque signale ce fichier.
flagged_any() { grep -q " $1\$" <<<"$FINDINGS"; }

show_findings() { echo "    détections : ${FINDINGS:-aucune}" | sed 's/$/ /' | tr '\n' ' '; echo; }

verdict() { # <T> <0|1> <message>
  if [ "$2" -eq 0 ]; then
    echo "$1 PASS — $3"
  else
    echo "$1 FAIL — $3"
    FAILED=1
  fi
}

case_T1() {
  new_repo t1
  echo "$WITNESS_LINE" > "$RES/application.properties"
  commit_all
  scan
  if flagged "$RULE_ID" "$RES/application.properties"; then
    verdict T1 0 "le mot de passe littéral de 10 lettres est signalé par la règle $RULE_ID"
  else
    verdict T1 1 "attendu : détection $RULE_ID sur $RES/application.properties"
    show_findings
  fi
}

case_T2() {
  new_repo t2
  echo "$WITNESS_LINE" > "$RES/application.properties"
  echo 'spring.datasource.password=${DB_PASSWORD}' > "$RES/application-prod.properties"
  commit_all
  scan
  local bad=0
  # Témoin positif : sans lui, « rien signalé » passerait par vacuité tant que la règle manque.
  if ! flagged "$RULE_ID" "$RES/application.properties"; then
    echo "T2 témoin positif absent : $RULE_ID devrait signaler $RES/application.properties"
    bad=1
  fi
  if flagged_any "$RES/application-prod.properties"; then
    echo "T2 la référence \${DB_PASSWORD} sans défaut ne doit pas être signalée"
    bad=1
  fi
  if [ "$bad" -eq 0 ]; then
    verdict T2 0 "la référence \${DB_PASSWORD} passe, le témoin positif est signalé"
  else
    verdict T2 1 "témoin positif ou exclusion de la référence non conforme"
    show_findings
  fi
}

case_T3() {
  new_repo t3
  # Décision du plan : défaut en clair exclu pour le fichier de développement seulement.
  echo 'spring.datasource.password=${DB_PASSWORD:devpassword}' > "$RES/application-dev.properties"
  echo 'spring.datasource.password=${DB_PASSWORD:devpassword}' > "$RES/application.properties"
  commit_all
  scan
  local bad=0
  if ! flagged "$RULE_ID" "$RES/application.properties"; then
    echo "T3 attendu : défaut en clair signalé par $RULE_ID dans $RES/application.properties"
    bad=1
  fi
  if flagged_any "$RES/application-dev.properties"; then
    echo "T3 attendu : défaut en clair non signalé dans $RES/application-dev.properties"
    bad=1
  fi
  if [ "$bad" -eq 0 ]; then
    verdict T3 0 "défaut en clair ignoré en dev, signalé dans application.properties"
  else
    verdict T3 1 "traitement du défaut en clair non conforme à la décision du plan"
    show_findings
  fi
}

case_T4() {
  new_repo t4
  echo "$WITNESS_LINE" > "$RES/application.properties"
  printf '%s\n' \
    'app.rate-limit.reset-password.max-attempts=5' \
    'app.rate-limit.reset-password.window-seconds=900' > "$RES/application-e2e.properties"
  commit_all
  scan
  local bad=0
  if ! flagged "$RULE_ID" "$RES/application.properties"; then
    echo "T4 témoin positif absent : $RULE_ID devrait signaler $RES/application.properties"
    bad=1
  fi
  if flagged_any "$RES/application-e2e.properties"; then
    echo "T4 les plafonds numériques de limite de débit ne doivent pas être signalés"
    bad=1
  fi
  if [ "$bad" -eq 0 ]; then
    verdict T4 0 "les clés de plafond numériques passent, le témoin positif est signalé"
  else
    verdict T4 1 "témoin positif ou exclusion des plafonds non conforme"
    show_findings
  fi
}

# flatten <fichier> : aplatit les commentaires `#` sur une ligne pour chercher une phrase coupée.
flatten() { tr -d '\r' < "$1" | tr '\n' ' ' | sed 's/ *# */ /g; s/  */ /g'; }

case_T7() {
  local bad=0 text
  text="$(flatten "$CONFIG")"
  if grep -qE "n'a PAS détecté le .DB_PASSWORD. historique|n'attrape PAS un mot de passe court" <<<"$text"; then
    echo "T7 .gitleaks.toml dit encore que le mot de passe de l'audit n'est pas détecté"
    bad=1
  fi
  text="$(flatten "$CI_FILE")"
  if grep -qE "ne détecte PAS le .DB_PASSWORD. de l'audit|CE QUE CE JOB N'ATTRAPE PAS" <<<"$text"; then
    echo "T7 ci.yml (job secret-scan) dit encore que le mot de passe de l'audit n'est pas détecté"
    bad=1
  fi
  if [ "$bad" -eq 0 ]; then
    verdict T7 0 "en-tête de .gitleaks.toml et commentaire du job secret-scan à jour"
  else
    verdict T7 1 "phrase obsolète encore présente"
  fi
}

CASES=("$@")
[ "${#CASES[@]}" -gt 0 ] || CASES=(T1 T2 T3 T4 T7)
for c in "${CASES[@]}"; do
  case "$c" in
    T1|T2|T3|T4|T7) "case_$c"; cd "$ROOT" ;;
    *) echo "Cas inconnu : $c (attendus : T1 T2 T3 T4 T7)" >&2; exit 2 ;;
  esac
done

if [ "$FAILED" -ne 0 ]; then
  echo "RÉSULTAT : au moins un cas FAIL"
  exit 1
fi
echo "RÉSULTAT : tous les cas PASS"
