---
pack: authorization
kind: transversal
name: Autorisation et sécurité
generated_at: 2026-12-07T12:00:13Z
generator: synth/1
base_sha256: 4cc16328e2c7c9271f4160f43641cd7c7ba545c405a6d9a4b28952e7c3b078c7
facts_in_base: 279
facts_in_pool: 175
facts_cited: 31
sections: authorization.sections.json
details: [authorization.details.md]
lang: fr
curated_at: 2026-12-08T08:54:48Z
curation: authorization.curation.json
---
## 1. Quand activer {#activate}

Ce pack s'active quand la demande ou le code touche l'un de ces éléments.

- Mots-clés : authorization, autorisation, security, sécurité, rate limit, role, jwt
- Chemins : `^backend:src/.*/(SecurityConfig|JwtFilter|JwtService|UserRateLimitingFilter|CustomUserDetailsService|ExportTokenService)[^/]*\.java$`

## 2. Lexique {#lexicon}

Aucun fait de la base ne relève de cette section.

## 3. Règles du motif {#rules}

### Invariants
- Selon la javadoc, seule la clé privée JWT courante est configurée, la publique en est dérivée et la précédente reste optionnelle [#9f60a5905f689a63-1]. Une clé RSA sous 2048 bits ou sans paramètres CRT est rejetée [#105846cf9aaec1b8-1] [#48e6f6949702d043-1].
- Le secret HMAC des tokens d'export doit être du Base64 d'au moins 32 octets, sinon IllegalStateException au démarrage [#8848356f2c8c0732-1].
- Hors profil prod, une clé privée JWT vide ou blanche ne fait pas échouer le démarrage et une paire RSA éphémère est générée. En prod, ProfileSafetyGuard refuse de démarrer [#2acb131f0ebd7c9c-1].
### Jetons JWT
- Seul RS256 est accepté et un jeton vide est refusé avant parsing [#591cd24092b70532-2] [#006c110809de4e75-1]. La validité est de deux jours [#1d5bb827d7e881fd-1].
- Après un échec de signature, la clé précédente est essayée sauf si le kid désigne la courante, et un kid inconnu est refusé [#23ecabbb7b430cab-1] [#74bb72cbd9e8ffdd-1].
### Filtre d'authentification
- Le jeton est lu dans le cookie jwt, puis à défaut dans l'en-tête Bearer [#fef399d03b004ac4-1] [#fef399d03b004ac4-3]. Le chemin /api/auth échappe au filtre [#e18907b3ce64ed01-1].
- La requête n'est authentifiée que si signature, expiration et jti actif sont valides [#7592b341eaabca2a-1]. Toute erreur laisse la requête anonyme [#20661afcf565be41-1] [#fef399d03b004ac4-5].
- Le logout révoque le jti courant en base [#0f5088adcf6210ee-1].
### Chaîne de sécurité
- Le cookie jwt est HttpOnly, SameSite Lax, et le login n'y place le JWT que là [#03a820aa895fbd68-1] [#9807c0fff40d65d4-2]. CSRF est désactivé et la session est STATELESS [#ad28b56cd87034dc-1] [#ad28b56cd87034dc-2].
### Limitation de débit
- La limitation par utilisateur se désactive par app.rate-limit.enabled [#4c6f499e43b70a14-1].

## 4. Structure {#structure}

#### backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtFilter.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| JwtFilter.doFilterInternal | Le contexte de sécurité passe de anonyme à authentifié quand le jeton est valide et que la session est active. (partiel) | L82-85 | [#899c7ea5383e6ca6-2] |
#### backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/AuthController.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| AuthController.logout | Le logout révoque le jti courant en base via revokeSessionSilently, puis efface le cookie jwt en lui appliquant les mêmes attributs. (partiel) | L255-261 | [#0f5088adcf6210ee-1] |
#### backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| SecurityConfig.securityFilterChain | Les chemins /actuator/health, /error, le JWKS et /api/auth/** sont accessibles sans authentification via permitAll. | L166-178 | [#6bf025d08b434efd-1] |

## 5. Mise en œuvre par domaine {#surface}

### Accès public et authentification
- La chaîne de filtres de sécurité laisse passer sans authentification la santé de l'actuator, la route d'erreur, le JWKS et tout `/api/auth/**` via permitAll, voir `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:166-178` [#6bf025d08b434efd-1]

## 6. Fichiers critiques {#files}

Fichiers du pool au poids le plus élevé (12 sur 31), le poids étant la somme des scores de spécificité de leurs faits. Liste complète : annexe.

| Fichier | Faits | Sortes dominantes |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java` | 17 | validation 9, config 3, convention 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtFilter.java` | 12 | convention 6, validation 2, other 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceKeyRotationTest.java` | 19 | test_case 12, validation 5, convention 2 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceRs256Test.java` | 21 | test_case 15, validation 4, config 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java` | 14 | convention 7, other 4, config 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/ExportTokenService.java` | 6 | validation 3, convention 2, config 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/AuthController.java` | 6 | convention 4, config 1, state_transition 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/UserRateLimitingFilter.java` | 7 | config 3, convention 2, other 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/ExportTokenServiceTest.java` | 9 | test_case 6, config 1, convention 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/RsaKeyMaterial.java` | 3 | validation 2, config 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/UserRateLimitingFilterTest.java` | 11 | test_case 7, other 2, config 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/AuthControllerSecurityTest.java` | 12 | test_case 12 |

## 7. Relations avec d'autres packs {#relations}

Packs liés par des faits repris, des faits équivalents écartés à la déduplication ou le catalogue.

| Pack | Faits repris | Faits équivalents | Catalogue |
|---|---|---|---|
| session | 69 | 39 | oui |
| user | 50 | 22 | oui |
| backend-core | 49 | 0 |  |
| export | 6 | 5 | oui |
| product | 1 | 0 |  |

- Faits du pool par pack d'origine : session 69, user 50, backend-core 49, export 6, product 1

## 8. Tests attendus {#tests}

- Les tests fixent qu'un jeton vide ou blanc lève JwtException (pas IllegalArgumentException), que validateToken renvoie false, et que le filtre reste non authentifié sans appeler isSessionActive. [#6fddf12db3acfa6d-1] [#8807e283ccfccfe7-1] [#064bed3825247517-1]
- Les tests fixent le plafond par utilisateur sur PUT /api/me/preferences : 429 avec Retry-After, indépendant de l'IP, et 401 pour un principal étranger. [#a6ccf2b05e781477-1] [#7766521a36087fc7-1] [#525f7db1c48296a2-1]

## 9. Questions ouvertes {#questions}

Aucun fait de la base ne relève de cette section.

## 10. Alertes {#alerts}

- La surcharge de génération de jeton prenant un simple nom d'utilisateur produit un jeton sans claim jti, alors que la surcharge prenant une authentification en pose un et que la révocation repose sur le jti, donc un jeton issu de la première ne peut pas être révoqué par ce mécanisme. Pour toute émission de jeton de session, passer par la surcharge avec authentification et ne pas appeler l'autre sans en mesurer l'effet sur la révocation, voir `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:205-216` [#c187525bec906cd0-1].

## 11. Couverture {#coverage}

- Fichiers du pack : 37 ; avec au moins un fait en base : 35 ; sans fait après remise en file : 0.
- Faits en base : 279, repris d'autres packs : +0, hors inventaire : -1, hors périmètre : -102, doublons écartés à la déduplication : -1, soit 175 dans le pool.
- Faits du pool venus d'un autre pack : 175 (par pack : section Relations).
- Destination des 175 faits du pool : Règles du motif 80 ; Mise en œuvre par domaine 1 ; Tests attendus 71 ; Alertes / Questions ouvertes 6 ; annexe seule 1 ; écartés (sorte `other` ou inconnue) 16.
- Passe transversale : scope 37 fichiers, tous lus.
- Base : sha256 4cc16328e2c7…, générée le 2026-12-07.
