# MyTimeline

[![CI](https://github.com/LeenVandelied/MyTimeline/actions/workflows/ci.yml/badge.svg)](https://github.com/LeenVandelied/MyTimeline/actions/workflows/ci.yml)

Assistant d'organisation personnel. Vous déclarez des **produits** (véhicule, contrat
d'assurance, aliment, équipement médical…) et les **événements** qui leur sont rattachés
(échéance, renouvellement, contrôle). MyTimeline les restitue sur une **timeline** et un
**tableau de bord** des prochaines échéances.

Application web auto-hébergeable, conçue pour tourner **en local** : PostgreSQL, un backend
Spring Boot et un frontend Next.js, orchestrés par un seul `docker compose`.

## Écrans

| Route | Écran |
| --- | --- |
| `/fr` | Landing publique — présentation, fonctionnalités, témoignages |
| `/fr/register` · `/fr/login` | Création de compte · connexion |
| `/fr/forgot-password` · `/fr/reset-password` | Réinitialisation du mot de passe |
| `/fr/dashboard` | Tableau de bord — prochaines échéances, densité d'affichage réglable |
| `/fr/timeline` | Timeline — événements sur un axe temporel horizontal, zoom |
| `/fr/products` · `/fr/products/<id>` | Liste des produits · détail et événements d'un produit |
| `/fr/settings` | Réglages — profil, sécurité, préférences, compte, export RGPD |
| `/fr/privacy` · `/fr/terms` | Pages légales |

Le préfixe de locale est **obligatoire** (`localePrefix: 'always'`) : `/dashboard` sans locale
ne résout pas. `/` redirige en 307 vers `/fr`. Locales livrées : `fr` (pilote), `en`, `es`, `de`.

## Stack

| Couche | Techno (versions lues dans `backend/pom.xml` et `frontend/package.json`) |
| --- | --- |
| Backend | Java 21, Spring Boot 3.5.16, Spring Security, JWT **RS256** (JJWT), Flyway, Hibernate/JPA |
| Frontend | Next.js 16, React 18, TypeScript 5 strict, Tailwind CSS 4, Radix/shadcn, TanStack Query 5, next-intl |
| Base de données | PostgreSQL 16 (image `postgres:16`) |
| Tests | JUnit + Testcontainers (backend), Vitest + Testing Library (frontend), Playwright (E2E) |

Backend en architecture **hexagonale stricte** : `domain/` (modèles + ports, aucun import
Spring/JPA), `application/` (DTO, mappers, services), `infrastructure/` (entités JPA,
repositories, controllers, sécurité). Décisions d'architecture : [`docs/adr/`](docs/adr/).

## Structure du dépôt

- `backend/` contient l'application Spring Boot en architecture hexagonale, avec les migrations Flyway et les tests JUnit.
- `frontend/` contient l'application Next.js, ses tests Vitest et la suite Playwright (`e2e/`).
- `docs/` rassemble les décisions d'architecture (`adr/`), les runbooks, les audits, la documentation d'exploitation (`ops/`), la sécurité et le design.
- `ai-knowledge/` contient les context packs versionnés du plugin ai-stack, qui décrivent le projet pour les assistants de développement.
- `scripts/` contient les scripts d'aide, dont `test-quiet.sh` pour lancer les tests.
- `.github/` contient les workflows de CI, la configuration Dependabot et le fichier des relecteurs.

Pour proposer une modification, lisez [`CONTRIBUTING.md`](CONTRIBUTING.md).

## Démarrage

### Prérequis

- **Docker Engine + Compose v2**, et rien d'autre. Ni JDK ni Node ne sont nécessaires pour
  lancer l'application : tout est construit dans les images.
- Environ 3 Go d'espace disque et une connexion réseau pour le **premier** build (dépendances
  Maven et npm téléchargées à froid) — comptez plusieurs dizaines de minutes selon la machine.
  Les démarrages suivants prennent quelques secondes.
- Ports **3000**, **8080** et **5432** publiés sur l'hôte (voir « Pièges connus » pour 5432).

### La commande

```bash
docker compose up -d
```

C'est tout. `.env` est **facultatif** : `docker-compose.yml` embarque une valeur de
développement par défaut pour chaque variable, et la base est créée puis migrée (Flyway) au
premier démarrage. Pour changer un réglage (mot de passe de la base, clé de signature JWT,
URL de l'API) :

```bash
cp .env.example .env   # puis éditer ; .env est ignoré par git
```

[`.env.example`](.env.example) documente chaque variable, y compris celles qui n'ont **aucun**
défaut en production.

### Vérifier que la pile est prête

```bash
curl -s http://localhost:8080/actuator/health   # {"status":"UP"}
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:3000/fr   # 200
```

Le backend attend que PostgreSQL soit `healthy` avant de démarrer (Flyway et
`ddl-auto=validate` exigent un schéma joignable) : comptez une bonne minute avant qu'il
réponde. `docker compose ps` reflète fidèlement l'état des trois services : les trois passent
`healthy` une fois la pile prête.

### Créer un premier compte

1. Ouvrir **<http://localhost:3000>** (redirigé vers `/fr`).
2. « Inscription » → <http://localhost:3000/fr/register> : nom (3 à 20 caractères), nom
   d'utilisateur (3 à 20), email, mot de passe (6 caractères minimum).
3. L'inscription redirige vers la connexion. Une fois connecté, vous arrivez sur le tableau de
   bord, où vous pourrez créer un premier produit puis ses événements.

Aucun compte n'est pré-créé et il n'existe **aucun jeu de données de démonstration** : la base
est vide au premier démarrage.

> ⚠ « Mot de passe oublié » ne vous enverra rien : aucun SMTP n'est configuré (le backend
> n'embarque pas d'expéditeur d'email et le token de réinitialisation ne sort pas du système).
> En local, un mot de passe perdu se rattrape en recréant un compte.

### Arrêter

```bash
docker compose down       # arrêt, données CONSERVÉES (volumes)
docker compose down -v    # arrêt + suppression de la base et des avatars
```

## Pièges connus

### 1. Le port 5432 quand un PostgreSQL tourne déjà sur la machine

`docker-compose.yml` publie `5432:5432` en dur. Le symptôme dépend de ce qu'écoute votre
PostgreSQL local :

- s'il écoute sur `0.0.0.0:5432`, le conteneur **refuse de démarrer** (`address already in use`) ;
- s'il n'écoute que sur `127.0.0.1` (cas typique d'un PostgreSQL Homebrew), **tout démarre sans
  la moindre erreur**, mais un `psql -h localhost -p 5432` depuis l'hôte atteint le PostgreSQL
  **de la machine**, pas celui du conteneur. Piège silencieux : vous inspectez la mauvaise base.

L'application n'est pas concernée : le backend joint la base par le réseau interne de Compose
(`postgres:5432`). La publication du port ne sert qu'à vous, depuis l'hôte. Pour la retirer sans
modifier le fichier versionné, créer un `docker-compose.override.yml` à la racine — il est
chargé automatiquement, et **il n'est pas dans `.gitignore` : ne le committez pas**.

```yaml
services:
  postgres:
    ports: !reset [] # ou ["5433:5432"] pour publier ailleurs
```

### 2. Sans `JWT_PRIVATE_KEY`, les sessions ne survivent pas à un redémarrage

`JWT_PRIVATE_KEY` est **vide par défaut** : ce dépôt est public, aucune clé n'y est écrite en
dur. Dans ce cas le backend génère une paire RSA **éphémère** à chaque démarrage et le
journalise explicitement :

```
WARN  JwtService : jwt.private-key (JWT_PRIVATE_KEY) non configurée : paire RS256 ÉPHÉMÈRE
      générée au démarrage. Tous les jetons émis seront invalidés au prochain redémarrage.
INFO  JwtService : Clé PUBLIQUE de vérification RS256 (SPKI Base64) : MIIBIjANBgkq…
```

Conséquence : après un `docker compose restart`, tous les cookies de session émis avant sont
signés par une clé qui n'existe plus, donc **tout le monde est déconnecté**. C'est **voulu**,
ce n'est pas un bug — mais c'est déroutant la première fois.

> Depuis #358, cette valeur journalisée n'est plus à recopier nulle part : le frontend découvre
> la clé publique sur `GET /.well-known/jwks.json`. Le log reste un outil de DIAGNOSTIC (savoir
> d'un coup d'œil quelle clé un backend donné utilise). La variable `AUTH_JWT_PUBLIC_KEY` n'existe
> plus côté frontend — c'est `AUTH_JWKS_URL` qui la remplace.

Pour figer les sessions, générer une clé et la poser dans `.env` (recette complète, avec le
`tr -d '\n'` qui n'est pas cosmétique, en tête de `.env.example`) :

```bash
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out jwt.pem
openssl pkcs8 -topk8 -nocrypt -in jwt.pem -outform DER | base64 | tr -d '\n'
```

En profil `prod`, l'absence de cette variable fait **échouer le démarrage** : elle ne dégrade
jamais silencieusement.

### 3. E2E : le 403 CORS déguisé en « rate-limit », et deux runs simultanés

- Le profil `dev` fige `app.cors.allowed-origins=http://localhost:3000`
  (`backend/src/main/resources/application-dev.properties`, aucun placeholder d'environnement).
  Un frontend servi sur un **autre** port — le runbook E2E utilise `:3100` pour ne pas se faire
  voler la place par le `next dev` d'un autre projet — reçoit un `403 Invalid CORS request` sur
  `POST /api/auth/register` : la page reste sur `/fr/register` et le setup Playwright accuse un
  « rate-limit register 5/min/IP » **qui n'a jamais eu lieu**. Correctif : démarrer le backend
  avec `--app.cors.allowed-origins=http://localhost:3000,http://localhost:3100`.
- **Ne lancez pas deux runs E2E en même temps dans la même copie de travail.** Ils partagent
  `frontend/e2e/.auth/` (identités et sessions) : l'un se retrouve connecté sur le compte de
  l'autre, et quatre specs `settings-*` rougissent sur un `toHaveValue` sans rapport avec le code.
  Un verrou refuse désormais le second run. `workers: 2` est la valeur normale, en local comme
  en CI : les identités sont dérivées d'une graine unique posée avant le démarrage des workers.

### 4. `node_modules` est propre à chaque copie de travail, et son absence ment sur la cause

Chaque worktree (`.claude/worktrees/…`) a **son propre** `frontend/node_modules` ; il n'est pas
partagé avec le dépôt principal. Deux conséquences, l'une gênante, l'autre trompeuse :

- Lancer `./scripts/test-quiet.sh frontend` depuis le dépôt principal **ne teste pas** le code du
  worktree, et inversement. Le script résout ses chemins depuis sa propre position, jamais depuis
  le répertoire courant — c'est donc le script appelé qui décide du code testé.
- Si les dépendances n'ont jamais été installées dans la copie testée, le symptôme brut était
  `Cannot find package 'eslint-plugin-storybook'` dans
  `frontend/src/__tests__/console-error-guard.test.ts`. Ce test charge la configuration ESLint
  **réelle** (`new ESLint().calculateConfigForFile`), donc exécute les imports de
  `frontend/eslint.config.mjs`. L'erreur se lit comme une régression de la garde anti-fuite de
  credentials `#160`/`#258` alors que seul l'environnement est en cause — le cas s'est produit
  deux fois, dont un rapport d'agent entièrement faux mais plausible.

Le préflight précède `next build` : un environnement Node inutilisable est détecté **avant toute
étape**, en sortie 3, avec le répertoire testé, la commande de correction et le rappel ci-dessus.
Si `node_modules` est absent ou vide, ce même préflight **prépare automatiquement** les
dépendances de la copie neuve : il lance `npm ci` dans `frontend/`, puis poursuit (réseau requis,
première exécution plus longue). Cette installation exige le réseau et exécute les scripts d'installation des paquets. Un `node_modules` déjà rempli n'est jamais réinstallé, et un `node_modules` en lien symbolique est refusé en sortie 3 (à supprimer pour laisser le script installer). Si
l'installation échoue, la sortie reste 3, avec le diagnostic et la commande manuelle
`( cd frontend && npm ci )`.

La sortie **3** couvre deux causes distinctes, au diagnostic différent : ce préflight
(installation automatique échouée, ou paquet manquant malgré un `node_modules` rempli → `npm ci`), **et** un script npm attendu manquant dans
`frontend/package.json` (`build`, `test`, `typecheck`, `lint` → rétablir le script, ou passer au
scope `frontend-unit`). Le second cas ne se répare pas par un `npm ci`.

`.gitignore` ignore `node_modules` sans barre finale : un lien symbolique du même nom ne peut pas être
commité par erreur (#272).

Ce que le préflight **n'attrape pas** : il ne lit que les `import` **mono-ligne** de
`frontend/eslint.config.mjs`. Un import réparti sur plusieurs lignes, ou un `import()` dynamique,
passerait sous son radar — et le symptôme trompeur reviendrait tel quel. À garder en tête si un
futur plugin ESLint est ajouté autrement qu'en une ligne.

### 5. Une base locale ancienne reste bloquée en V6 : V7 échoue sur `events_recurrence_unit_check`

Concerne un backend lancé **depuis l'hôte** (`./mvnw spring-boot:run`, IDE) : son `DB_URL` par
défaut vaut `jdbc:postgresql://localhost:5432/eventmanager`, donc il atteint le PostgreSQL **de la
machine** s'il y en a un (voir le piège 1). Le symptôme au démarrage :

```
Migrating schema "public" to version "7 - design v3 schema"
ERROR: Migration of schema "public" to version "7 - design v3 schema" failed! Changes successfully rolled back.
Message    : ERROR: new row for relation "events" violates check constraint "events_recurrence_unit_check"
Location   : V7__design_v3_schema.sql   Line : 88
```

La transaction est annulée : la base reste en V6 à chaque tentative.

**Cause.** Aucune migration ne crée `events_recurrence_unit_check`. C'est le nom qu'attribue
PostgreSQL à une contrainte CHECK **sans nom**, créée avant l'arrivée de Flyway sur une base qui a
ensuite été adoptée telle quelle (`spring.flyway.baseline-on-migrate=true` : la première ligne de
`flyway_schema_history` est alors `<< Flyway Baseline >>`, et V1 n'a jamais tourné dessus). Cette
contrainte n'admet que `weeks`/`months`/`years` en minuscules. V7 retire la contrainte qu'elle
connaît (`ck_events_recurrence_unit`) puis réécrit les valeurs en `WEEK`/`MONTH`/`YEAR` : la
contrainte oubliée rejette la réécriture. Les données, elles, sont valides — le pré-vol de V7 les
accepte, et V9 ne changerait rien (elle ne retire, elle aussi, que `ck_events_recurrence_unit`).

Si la table `events` de la vieille base ne contient **aucune** ligne récurrente, V7 passe et le
démarrage réussit… mais la contrainte survit jusqu'en V15 et refuse ensuite la **création** de
tout événement récurrent (`WEEK`). Même cause, symptôme plus tardif.

**Pourquoi la CI est verte.** Le job `flyway-smoke` démarre le backend sur un PostgreSQL 16
**vierge** et vérifie que V1..V15 ont toutes été rejouées depuis un schéma vide. Une base construite
par Flyway depuis V1 — celle d'un clone neuf, ou d'un volume `docker compose` créé depuis — n'a
jamais eu cette contrainte : elle n'est pas concernée.

**Diagnostic** (lecture seule) :

```sql
SELECT version, description, type FROM flyway_schema_history ORDER BY installed_rank;
SELECT conname, pg_get_constraintdef(oid) FROM pg_constraint WHERE conrelid = 'events'::regclass;
```

Une ligne `BASELINE` en tête et des contraintes nommées `events_*_check` à côté des `ck_events_*`
confirment le cas.

**Remède recommandé, sans perte de données** : laisser la vieille base intacte et pointer le
backend sur une base neuve, que Flyway construit de V1 à V15.

```bash
createdb eventmanager_local
DB_URL=jdbc:postgresql://localhost:5432/eventmanager_local ./mvnw spring-boot:run
```

(`DB_USERNAME` / `DB_PASSWORD` selon le rôle qui possède la nouvelle base.)

**Remède destructif** — à réserver au cas où le contenu de la vieille base ne vous sert plus :
`dropdb eventmanager && createdb eventmanager` pour un PostgreSQL de la machine, ou
`docker compose down -v` si la base en cause est celle du volume Compose. ⚠ `down -v` ne vise pas
« la base » : il supprime **tous les volumes nommés du projet Compose** — la base (`postgres-data`)
**et** les avatars téléversés (`avatars-data`), ainsi que les volumes de la pile e2e
(`postgres-e2e-data`, `avatars-e2e-data`) s'ils ont été créés. À l'inverse, il ne touche **jamais**
une base du PostgreSQL installé sur la machine : pour celle-ci, seul `dropdb` agit. Les deux
commandes **effacent définitivement** comptes, produits et événements ; rien ne permet de revenir en arrière sans
sauvegarde préalable (`pg_dump`).

Ne corrigez pas ce cas par une migration : une `V16` ne s'exécuterait jamais avant V7, et modifier
V7 change son checksum, ce qui fait échouer la validation Flyway sur toutes les bases déjà migrées.

Des bases `eventmanager_e2e` ou `eventmanager_s79` peuvent exister sur un poste de développement :
ce sont des **contournements jetables** créés par des sessions précédentes pour démarrer malgré
ce problème. Elles ne sont ni une référence de schéma ni une source de données.

## Tests

Depuis la racine, [`scripts/test-quiet.sh`](scripts/test-quiet.sh) condense la sortie et ne
remonte que l'agrégat « Tests run » et le verdict ; en cas d'échec, le log complet est conservé
et son chemin affiché.

```bash
./scripts/test-quiet.sh backend        # JUnit + Testcontainers (Docker requis)
./scripts/test-quiet.sh frontend       # build + Vitest + typecheck + lint + format
./scripts/test-quiet.sh frontend-unit  # Vitest SEUL (~30 s) — ne dit rien du build
./scripts/test-quiet.sh all            # backend puis frontend complet (E2E NON inclus)
./scripts/test-quiet.sh e2e            # Playwright (stack complète + navigateurs requis)
```

Équivalents directs, si vous préférez la sortie brute :

```bash
cd backend  && SKIP_DELEGATION=1 ./mvnw test
cd frontend && npm run build       # next build (lint bloquant + typecheck inclus)
cd frontend && npm test            # Vitest
cd frontend && npm run typecheck   # tsc --noEmit
cd frontend && npm run lint        # eslint .
cd frontend && npm run format:check # prettier --check .
```

Avant de lancer la suite E2E, **lire** :

- [`docs/runbook/e2e-local.md`](docs/runbook/e2e-local.md)
  — les 4 réglages non devinables (frontend sur `:3100`, override CORS, base dédiée
  `eventmanager_e2e`, `--workers=1`) et les deux modes de défaillance du serveur de dev ;
- [`frontend/e2e/README.md`](frontend/e2e/README.md) — harnais de contrôle de contraste et de
  troncature des CTA.

`test-quiet.sh frontend` exécute la vérification **complète** dans l'ordre du job CI `frontend` :
`next build` → Vitest → `tsc --noEmit` → `eslint .` → `prettier --check` (`npm run format:check`).
Il s'arrête au premier échec et remonte le code de sortie de l'étape rouge. L'ordre n'est pas
« le moins cher d'abord » à dessein :
`tsconfig.json` inclut `.next/types/**`, donc un typecheck lancé avant le build lit les types d'un
build antérieur et peut rougir sur une route qui n'existe plus — le build doit les régénérer
d'abord. Il sort en **3**, avant toute étape, si les dépendances de la copie testée sont absentes
ou incomplètes (cf. piège 4).

`test-quiet.sh frontend-unit` ne lance **que** Vitest, pour la boucle de dev rapide. Un vert
sur ce scope **ne dit rien du build** : `next build` applique un lint bloquant qui a déjà fait
échouer la CI sur des erreurs invisibles à Vitest *et* à `tsc`. Ne jamais conclure « frontend
vert » sur `frontend-unit` seul — c'est le malentendu que le scope `frontend` corrige (issue
`#434`, mesuré : avec une erreur de type introduite, `frontend` sort en **1** dès l'étape build,
`frontend-unit` sort en **0**).

Les scopes `frontend` et `all` lancent `next build`, qui **réécrit `frontend/.next`** — mais PAS
`frontend-unit`, qui n'exécute que Vitest. Dans un worktree de sprint
partagé, cela tue sans avertissement un `next dev` tenu par un autre agent : utiliser
`frontend-unit` quand un serveur Next tourne à côté.

La CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) rejoue les jobs `backend`,
`frontend`, `e2e`, `flyway-smoke`, `security` et `secret-scan` à chaque push.

## Mise en production

Non couverte ici, pour ne pas la dupliquer : voir
[`docs/runbook/deploiement-profils.md`](docs/runbook/deploiement-profils.md) — liste complète
des variables obligatoires du profil `prod`, garde-fous qui font échouer le démarrage, et ce qui
dégrade silencieusement la sécurité si une variable manque. Détails CORS / cookie / SameSite :
[`docs/runbook/cors-cookie-samesite.md`](docs/runbook/cors-cookie-samesite.md).

## Licence

**Aucune licence n'est déclarée** dans ce dépôt à ce jour : pas de fichier `LICENSE`, le bloc
`<licenses>` de `backend/pom.xml` est vide et `frontend/package.json` ne porte pas de champ
`license`. En l'absence de licence explicite, le code reste sous le droit d'auteur exclusif de
son auteur, même si le dépôt est public. À trancher avant toute réutilisation.
