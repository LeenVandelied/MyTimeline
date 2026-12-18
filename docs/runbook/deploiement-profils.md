# Runbook — Profils Spring & garde-fou démarrage (#111)

> **Hub déploiement prod.** Ce runbook porte la **liste consolidée des variables
> d'environnement de production obligatoires** (section dédiée ci-dessous). Les
> détails CORS / cookie / SameSite vivent dans
> [`cors-cookie-samesite.md`](cors-cookie-samesite.md) — référencé, pas dupliqué.
> Le figeage des images de base par empreinte et sa mise à jour sont décrits dans la section
> [« Figeage des images par empreinte »](#figeage-des-images-par-empreinte).

## Variables d'environnement de production (liste complète)

À poser **avant** tout déploiement avec `SPRING_PROFILES_ACTIVE=prod`. Aucune
n'a de default deviné : une variable manquante fait soit échouer le boot
(fail-fast), soit dégrader silencieusement la sécurité — voir colonne « si absente ».

| Variable | Rôle | Obligatoire | Si absente |
|----------|------|:-----------:|------------|
| `SPRING_PROFILES_ACTIVE=prod` | Active le profil prod (fail-fast secrets, `ddl-auto=validate`) | ✅ | Fallback `:dev` silencieux → bloqué par le garde-fou #111 si `ENVIRONMENT` posé |
| `ENVIRONMENT=production` | Arme le garde-fou #111 (ceinture + bretelles) | ✅ | Pas de filet : un oubli de profil ferait tourner la config `dev` exposée |
| `DB_PASSWORD` | Mot de passe datasource | ✅ | **Boot échoue** (fail-fast, aucun default secret) |
| `JWT_PRIVATE_KEY` | Clé PRIVÉE RS256 de signature des JWT, PKCS#8 Base64, ≥ 2048 bits (#323) | ✅ | **Boot échoue** (garde-fou #323). ⚠ Sans ce garde-fou l'app démarrerait sur une paire **éphémère** : déconnexion globale à chaque redéploiement, sans symptôme |
| `EXPORT_TOKEN_SECRET` | Secret HMAC DÉDIÉ des tokens de download d'export RGPD (#323), Base64 ≥ 32 o. | ✅ | **Boot échoue** (garde-fou #323) |
| `AUTH_JWKS_URL` *(frontend)* | URL du JWKS du backend (#358) — le middleware Next y **découvre** la clé PUBLIQUE de vérification du cookie `jwt`, ex. `https://api.example.com/.well-known/jwks.json`. **Pas un secret.** ⚠ Doit être joignable **depuis le serveur Next**, pas depuis le navigateur | ⚠️ recommandé | Garde **dégradée** : présence du cookie seule (comportement d'avant #323). Aucun garde-fou frontend ne fait échouer le démarrage ; un `console.warn` one-shot est émis en production |
| `APP_CANONICAL_HOST` *(frontend)* | Origine(s) canonique(s) des redirections émises par `middleware.ts` (#322), liste CSV, **1re entrée = le canonique**. **Poser la forme `https://app.example.com`, PAS l'hôte nu** (voir note ci-dessous). **Pas un secret** | ⚠️ recommandé | **Open-redirect silencieux** : l'origine du `Location` reste héritée de `Host` / `x-forwarded-host`, donc contrôlable par l'appelant (+ empoisonnement de cache si un cache mutualisé mémorise la 307). Aucun garde-fou frontend ne fait échouer le démarrage ; un `console.warn` one-shot est émis en production (revue S50) |
| `CORS_ALLOWED_ORIGINS` | Origine(s) front autorisée(s), liste CSV (#120) | ✅ | **Boot échoue** (bean CORS fail-fast) — détails : [`cors-cookie-samesite.md`](cors-cookie-samesite.md) §1 |
| `COOKIE_DOMAIN` | Domaine du cookie `jwt` (#118), eTLD+1 | ✅ | **Boot REFUSÉ** par `ProfileSafetyGuard` (#253). L'omettre revient à la déclarer vide : `application-prod.properties:38` fournit le défaut `${COOKIE_DOMAIN:}` |
| `STORAGE_AVATAR_PATH` | Répertoire privé des avatars (#75), hors webroot | ✅ | **Boot échoue** — `application-prod.properties:57` la lit sans default |
| `STORAGE_EXPORT_PATH` | Répertoire privé des exports RGPD (#264), distinct des avatars | ✅ | **Boot échoue** — `application-prod.properties:62` la lit sans default |
| `BREVO_API_KEY` | Clé API de l'email transactionnel (reset de mot de passe) | ✅ | Service email en **NO-OP silencieux** : aucun email ne part, aucune erreur (#365) |
| `BREVO_SENDER_EMAIL` | Adresse expéditrice des emails | ✅ | Défaut du code `no-reply@mytimeline.app`, **domaine non détenu** ⇒ Brevo refuse l'envoi, l'exception est journalisée et le reset casse **en silence** |
| `BREVO_SENDER_NAME` | Nom affiché de l'expéditeur | ⚠️ recommandé | Défaut du code `MyTimeline`, alors que la marque est « Ma Timeline » |
| `APP_FRONTEND_RESET_URL_BASE` | Base du lien de réinitialisation envoyé par email | ✅ | **Lien mort vers `localhost:3000`** — voir l'encadré ci-dessous |

> **Correction ADR-009 — cette liste était incomplète.** Les quatre lignes ci-dessus y
> manquaient alors que la section se déclare « liste complète » et « fait foi ». Les deux
> premières font **échouer le boot** ; un opérateur suivant ce runbook à la lettre
> n'arrivait pas à démarrer. `#213` ne couvrait que `STORAGE_AVATAR_PATH`.

> **`BREVO_SENDER_EMAIL` — même famille de panne silencieuse.** `BrevoEmailService` attrape
> l'échec d'envoi et se contente de le journaliser : c'est **délibéré** (BR-AUT-012 interdit que
> la réponse 200 dépende de la disponibilité de Brevo, sinon l'existence d'un compte fuiterait
> par le timing). Conséquence : un expéditeur refusé ne produit **aucun symptôme visible** côté
> utilisateur. Et posséder le domaine ne suffit pas — il doit être **authentifié dans Brevo**
> (DKIM/DMARC), ou l'adresse validée comme expéditeur.

> **`APP_FRONTEND_RESET_URL_BASE` — panne silencieuse la plus coûteuse du déploiement.**
> La propriété `app.frontend.reset-url-base` porte le default `http://localhost:3000/{locale}/reset-password`, et
> `application-prod.properties` **ne le surcharge pas**. Sans cette variable, chaque email
> de réinitialisation part en production avec un lien vers `localhost` : l'envoi réussit,
> aucun log ne signale quoi que ce soit, et la fonctionnalité est simplement inutilisable.
>
> **Le préfixe de locale est obligatoire** : `https://<domaine>/{locale}/reset-password`, où
> `{locale}` est remplacé par la langue de l'email (langues et repli : voir `PasswordResetEmailTemplate`), pas
> `https://<domaine>/reset-password`. Le frontend est en `localePrefix: 'always'`, donc une
> URL non préfixée dépend d'une redirection — et le garde canonique #322 **supprime la query
> string** en redirigeant (comportement délibéré anti-open-redirect, épinglé par
> `frontend/middleware.test.ts:90`). Le `?token=…` serait perdu en route.
>
> Une base sans `{locale}` reste utilisée telle quelle : le lien garde alors la langue figée
> de la configuration.

> **`APP_CANONICAL_HOST` : exiger la forme `https://…`** (revue S50). Une entrée en
> **hôte nu** (`app.example.com`) ne fixe QUE l'hôte : le protocole de la requête est
> conservé tel quel, donc un `x-forwarded-proto: http` menteur produit un `Location`
> en `http://` alors même que le canonique est en HTTPS. La forme complète
> (`https://app.example.com`) impose le schéma en plus de l'hôte. Ni credential ni
> chemin ne sont acceptés (`https://u:p@app.example.com/x` est REJETÉ, donc signalé).

> **#358 — il n'y a PLUS de clé publique à recopier.** `AUTH_JWT_PUBLIC_KEY` a été
> SUPPRIMÉE : le middleware découvre la clé sur `GET /.well-known/jwks.json`, servi par le
> backend **sans authentification**, et la met en cache (10 min ; re-découverte forcée, au
> plus une par minute, quand une signature ne s'explique par aucune clé connue). Deux pannes
> disparaissent avec la variable : la **paire dépareillée** (une clé bien formée mais issue
> d'une autre paire renvoyait 100 % des sessions vers `/login` sans le moindre signal) et la
> **fenêtre de divergence** pendant une rotation. Une rotation se résume désormais à changer
> `JWT_PRIVATE_KEY` et redémarrer le backend : les jetons déjà émis restent signés par
> l'ancienne clé et seront rejetés, donc **prévoir la rotation comme une déconnexion
> globale** (le backend ne publie qu'une clé à la fois — un JWKS à deux clés le temps que
> les jetons expirent reste à faire, cf. `JwksResponse`).
>
> **Nouveau mode de panne à surveiller : JWKS injoignable depuis le serveur Next.** La garde
> retombe alors en dégradé « présence seule » et un `console.warn` one-shot est émis en
> production. Piège classique : poser l'URL vue du NAVIGATEUR. Vérifier depuis le conteneur
> frontend lui-même (`docker compose exec frontend wget -qO- "$AUTH_JWKS_URL"`), pas depuis
> le poste de l'opérateur.

> **`COOKIE_DOMAIN` est obligatoire EN TOUTE TOPOLOGIE — corrigé après le premier
> déploiement réel.** Ce runbook la classait « conditionnel » et jugeait acceptable
> de l'omettre en mono-domaine. **C'était faux** : `ProfileSafetyGuard` (#253) refuse
> le boot sur une valeur blanche, sans considérer la topologie, et l'omettre revient
> exactement à la déclarer vide puisque `application-prod.properties:38` fournit le
> défaut `${COOKIE_DOMAIN:}`. Le backend a bouclé sur un crash pour cette raison.
>
> Valeur : l'**eTLD+1** (`matimeline.com`), jamais un sous-domaine.
>
> Le conseil d'origine reste vrai pour le reste : elle est d'autant plus critique dès
> que front et API sont sur des sous-domaines distincts du même site (ex. `app.mytimeline.app` + `api.mytimeline.app`) :
> poser `COOKIE_DOMAIN=mytimeline.app` (l'eTLD+1, pas un sous-domaine) pour que le
> cookie couvre tous les sous-domaines. En mono-domaine strict, l'omettre est
> acceptable (host-only). Détails cookie / SameSite : [`cors-cookie-samesite.md`](cors-cookie-samesite.md).

## Derrière un reverse-proxy (ADR-009)

`APP_RATE_LIMIT_TRUST_FORWARDED_HEADER=true` est **obligatoire** : sans elle,
`RateLimitingFilter` lit `getRemoteAddr()` = l'IP du conteneur Caddy pour **tout
le monde**, et l'internet entier partage un seul bucket — quelques utilisateurs
légitimes suffisent à verrouiller `/api/auth/*`.

C'est **sûr sans réglage particulier de Caddy**. Vérifié empiriquement (cf.
PIT-S81-002) : Caddy 2 **remplace** `X-Forwarded-For` par l'IP réelle de la
connexion — il ne fait pas confiance au XFF entrant tant que `trusted_proxies`
n'est pas configuré. Le filtre lit donc toujours la vraie source, jamais une
valeur forgée par le client. Test de bout en bout : login avec un `X-Forwarded-For`
rotatif forgé → `10×401 puis 429`, le plafond s'applique sur la vraie IP.

> ⚠ Un `header_up X-Forwarded-For {remote_host}` dans le `Caddyfile` serait
> **redondant** (Caddy émet « Unnecessary header_up ») et deviendrait un **piège**
> le jour où un vrai proxy amont serait placé devant : dans ce cas, configurer
> `trusted_proxies` côté Caddy, surtout pas un `header_up` qui écraserait le XFF
> légitime du proxy amont.

**Invariant à préserver (#686).** Cette confiance n'est sûre que si le backend n'est
joignable que par le proxy : aucun port du backend n'est publié vers l'hôte dans la
composition de production, et Caddy remplace `X-Forwarded-For` par l'adresse réelle
de la connexion. Un port publié permettrait à un client de joindre le backend sans
passer par Caddy et de forger l'en-tête. Si un proxy amont est ajouté devant Caddy,
déclarer `trusted_proxies` côté Caddy et revoir ces deux points avant le déploiement.
`trusted_proxies` se limite aux plages d'adresses de ce proxy, jamais `private_ranges`
ni `0.0.0.0/0`. La limitation de débit côté serveur lit aujourd'hui la première
adresse de `X-Forwarded-For`, qui redevient alors forgeable : il faut changer cette
lecture (adresse de droite avant les proxys de confiance, ou en-tête posé par Caddy
depuis `{client_ip}`). Le test d'invariant de configuration se revoit en même temps.
`frontend/src/__tests__/prod-proxy-invariant.test.ts` échoue si l'un d'eux est rompu.

`SERVER_FORWARD_HEADERS_STRATEGY=framework` est posée en complément pour que Spring
restitue le schéma et l'hôte d'origine à partir des en-têtes `X-Forwarded-*`.

## Basculer d'un CA ACME à l'autre (test ↔ production)

Deux pièges, tous deux constatés en conditions réelles.

**1. Publier le `Caddyfile` ne suffit pas.** C'est un bind-mount : en changer le
contenu ne modifie ni l'image ni la configuration du service, donc
`docker compose up -d` **laisse le conteneur Caddy intact**, avec l'ancienne
configuration en mémoire. Le déploiement doit recharger explicitement :

```bash
docker compose --env-file .env --env-file .env.tag -f docker-compose.prod.yml exec -T caddy caddy reload --config /etc/caddy/Caddyfile
```

*(Signal à surveiller : après un déploiement, `docker compose ps` montre un `Up`
beaucoup plus ancien pour Caddy que pour les autres services.)*

**2. Recharger ne réémet rien non plus.** Caddy retrouve en stockage un
certificat **encore valide** pour chaque nom et le réutilise, quel que soit
l'émetteur : `acme_ca` ne pilote que les émissions **futures**. Il faut
supprimer les certificats de l'ancien CA :

```bash
docker compose --env-file .env --env-file .env.tag -f docker-compose.prod.yml exec -T caddy ls /data/caddy/certificates/
```

puis supprimer le répertoire du CA à abandonner et recharger.

> ⚠ **Le site n'a plus AUCUN certificat entre la suppression et l'émission
> réussie.** La fenêtre est normalement de quelques secondes, mais une émission
> refusée (quota Let's Encrypt : 5 échecs de validation par heure et par nom) la
> prolonge d'autant. Vérifier l'émetteur effectif après coup :
>
> ```bash
> echo | openssl s_client -connect matimeline.com:443 -servername matimeline.com 2>/dev/null | openssl x509 -noout -issuer -dates
> ```

## Contexte

`application.properties` définit :

```properties
spring.profiles.active=${SPRING_PROFILES_ACTIVE:dev}
```

Le default `:dev` est **conservé volontairement** : `mvnw`, l'IDE et les tests
démarrent sans variable d'environnement (confort dev). Le risque historique :
en production, si `SPRING_PROFILES_ACTIVE` est oublié, Spring active
**silencieusement** le profil `dev` avec ses defaults non-secrets (`localhost`,
cookies `Secure=false`, etc.) au lieu du profil `prod` fail-fast.

## Garde-fou : `ProfileSafetyGuard` (#111)

`infrastructure/config/ProfileSafetyGuard` est un
`ApplicationListener<ApplicationEnvironmentPreparedEvent>` enregistré via
`META-INF/spring.factories`. Il s'exécute **avant** la création du contexte.

Règle :

> Si le profil **`dev`** est actif (explicite OU par fallback) **ET** qu'un
> marqueur d'environnement de production est présent
> (`ENVIRONMENT=production|prod` ou `APP_ENV=production|prod`, casse ignorée),
> le démarrage est **REFUSÉ** (`IllegalStateException`).

| Profil actif | Marqueur `ENVIRONMENT`/`APP_ENV` | Résultat boot |
|--------------|----------------------------------|---------------|
| `dev` (ou défaut) | absent / vide / `staging` | ✅ démarre (confort dev intact) |
| `dev` (ou défaut) | `production` / `prod` | ❌ **refusé** (fail-fast #111) |
| `prod` | `production` / `prod` | ✅ démarre |
| `prod` | absent | ✅ démarre |

## Procédure de déploiement production

Poser **toutes** les variables de la section « Variables d'environnement de
production » ci-dessus (la liste fait foi). Exemple :

```bash
# Profil + garde-fou (ceinture + bretelles)
export SPRING_PROFILES_ACTIVE=prod
export ENVIRONMENT=production
# Secrets obligatoires (sinon le profil prod échoue au boot) :
export DB_PASSWORD=...      # via secret manager
# #323 — JWT_SECRET (HS256) N'EXISTE PLUS. Signature asymétrique RS256 :
#   openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out jwt.pem
#   openssl pkcs8 -topk8 -nocrypt -in jwt.pem -outform DER | base64 | tr -d '\n'  # -> JWT_PRIVATE_KEY
# ⚠ `tr -d '\n'` OBLIGATOIRE : le base64 de GNU coreutils (toute image Linux) replie à
# 76 colonnes, et ni un fichier .env ni docker-compose n'acceptent une valeur multi-lignes
# (la clé arriverait TRONQUÉE). Le base64 de macOS/BSD ne replie pas — l'écart ne se voit
# donc pas depuis un poste de dev macOS.
# #358 — il n'y a PLUS de seconde commande openssl : la clé PUBLIQUE n'est plus recopiée
# vers le frontend, elle est publiée par le backend sur /.well-known/jwks.json.
export JWT_PRIVATE_KEY=...       # via secret manager, JAMAIS committée
export EXPORT_TOKEN_SECRET=...   # openssl rand -base64 48
# Côté FRONTEND (variables de runtime, non secrètes). #358 — URL du JWKS, joignable DEPUIS
# LE SERVEUR Next (pas l'URL du navigateur) ; vide => garde dégradée « présence seule » :
export AUTH_JWKS_URL=https://api.mytimeline.app/.well-known/jwks.json
# #322 — origine canonique des redirections. L'OMETTRE laisse un open-redirect silencieux
# (le `Location` hérite de `Host` / `x-forwarded-host`). Liste CSV, 1re entrée = canonique :
export APP_CANONICAL_HOST=https://app.mytimeline.app...
# CORS — origine(s) front, obligatoire, aucun default (#120) :
export CORS_ALLOWED_ORIGINS=https://app.mytimeline.app
# Cookie — obligatoire dès qu'il y a des sous-domaines (#118), eTLD+1 :
export COOKIE_DOMAIN=mytimeline.app
```

- `SPRING_PROFILES_ACTIVE=prod` : active le bon profil.
- `ENVIRONMENT=production` : arme le garde-fou. Si un oubli laisse retomber le
  profil sur `dev`, le boot échoue immédiatement et bruyamment au lieu de tourner
  en configuration dev exposée.
- `CORS_ALLOWED_ORIGINS` / `COOKIE_DOMAIN` : voir le tableau et
  [`cors-cookie-samesite.md`](cors-cookie-samesite.md) pour le détail.

## Diagnostic — boot refusé

Message au démarrage :

```
ARRÊT FAIL-FAST (#111) : un marqueur d'environnement de production est présent
(ENVIRONMENT/APP_ENV) mais le profil Spring actif est 'dev'. ...
```

Action : vérifier que `SPRING_PROFILES_ACTIVE=prod` est bien exporté dans
l'environnement du process (conteneur / systemd / CI). Ne PAS retirer
`ENVIRONMENT` pour contourner — c'est le filet de sécurité.

## Impact confort dev

Aucun. En développement local, `ENVIRONMENT` n'est pas posé (ou vaut `staging`),
donc le garde-fou ne se déclenche jamais et le fallback `:dev` reste effectif.

## Figeage des images par empreinte

Les images de base Docker sont désignées par leur tag et par leur empreinte sha256 (`image:tag@sha256:<empreinte>`). Deux constructions faites à des dates différentes donnent ainsi la même image. Le tag reste dans la référence pour la lisibilité et pour que la veille automatique propose les montées de version.

### Périmètre

- La production est figée. Cela couvre les cinq `FROM` de `backend/Dockerfile` (maven, temurin) et de `frontend/Dockerfile` (node, trois fois), ainsi que `caddy` et `postgres` dans `docker-compose.prod.yml`.
- Le développement et la CI restent flottants. `docker-compose.yml` et les services de `.github/workflows/ci.yml` gardent des tags sans empreinte.
- Les images applicatives de développement héritent pourtant des bases figées, puisqu'elles sont construites depuis les mêmes Dockerfiles. Seules les images de service de la composition de développement (comme postgres) restent flottantes.
- Les images applicatives ghcr (backend et frontend, tag de version) sont produites par le projet et ne sont pas concernées.

Raisons de ce choix. Le proxy et la base de données sont exposés ou critiques en production, et une image qui change sans revue y est un risque. En développement et en CI, recevoir les correctifs de l'image sans attendre vaut mieux qu'une reproductibilité stricte. Figer partout ajouterait aussi des mises à jour d'empreinte sans gain équivalent.

### Mises à jour

- La veille Dependabot (`.github/dependabot.yml`) surveille les écosystèmes `docker` pour `/backend` et `/frontend`, et `docker-compose` pour `/`. Elle tourne chaque semaine et ouvre ses PR vers `dev`. Les montées mineures et le recalcul des empreintes restent automatiques.
- Les montées majeures sont ignorées (`ignore` sur `version-update:semver-major`). Le répertoire de données de postgres demande une migration d'une version majeure à l'autre, et la stack est fixée en Java 21 et Node 22. Une montée majeure se décide et se fait à la main.
- Seule `docker-compose.prod.yml` est lue par la veille de composition. `docker-compose.yml` est exclu (`exclude-paths`), donc la composition de développement ne reçoit aucune PR.
- Il n'y a pas de mise à jour immédiate automatique sur alerte de sécurité. Dependabot ne fait pas de mises à jour de sécurité pour les écosystèmes `docker` et `docker-compose`, et le Trivy de la CI (`trivy fs`) scanne les fichiers du dépôt, pas les images. Quand une faille est annoncée en amont sur une image figée, la mise à jour est manuelle : relever la nouvelle empreinte avec la commande ci-dessous, la reporter dans les fichiers concernés et ouvrir une PR vers `dev`.

### Relever une empreinte

Il faut l'empreinte de l'index multi-architecture (ligne `Digest:` du résultat). La production tourne en arm64 (`deploy.yml`, ADR-009), alors que les postes de développement sont souvent en amd64. Une empreinte propre à une seule architecture ferait échouer la construction sur l'autre.

```bash
docker buildx imagetools inspect node:22-alpine
# Name:      docker.io/library/node:22-alpine
# MediaType: application/vnd.oci.image.index.v1+json
# Digest:    sha256:<empreinte à reporter après le tag>
```

Sous Windows avec Docker dans WSL : `wsl -d Ubuntu -e docker buildx imagetools inspect <image:tag>`.

### Sources

- https://docs.github.com/en/code-security/dependabot/ecosystems-supported-by-dependabot/supported-ecosystems-and-repositories (écosystèmes `docker` et `docker-compose`, colonne des mises à jour de sécurité)
- https://docs.github.com/en/code-security/dependabot/working-with-dependabot/dependabot-options-reference (options `ignore` avec `*` dans `dependency-name`, et `exclude-paths`)
- https://github.com/dependabot/dependabot-core/blob/main/docker/lib/dependabot/docker_compose/file_fetcher.rb (motif de nom de fichier Compose, lu dans le code de Dependabot)
