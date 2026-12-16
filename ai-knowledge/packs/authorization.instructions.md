---
pack: authorization
kind: transversal
name: Autorisation et sécurité
generated_at: 2026-12-16T10:00:00Z
generator: synth/1
base_sha256: d4a21fa07196436b1f6a9e03a74ab1c8838f7adb41388c6f5efed191e393b3e5
facts_in_base: 278
facts_in_pool: 176
facts_cited: 35
sections: authorization.sections.json
details: [authorization.details.md]
lang: fr
curated_at: 2026-12-14T12:00:00+01:00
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
- Une clé RSA de moins de 2048 bits fait échouer l'initialisation, y compris pour la clé précédente. [#105846cf9aaec1b8-1] [#64bec9020ef6d204-2] [#c6230b4b8d33fca0-1]
- Hors profil prod, sans clé privée configurée, JwtService génère une paire RSA éphémère au démarrage au lieu de lever une erreur, et le profil prod refuse de démarrer sans clé [#2acb131f0ebd7c9c-1] [#de3d42ef1df5bea7-1]
- Le secret HMAC des tokens d'export doit être du Base64 d'au moins 32 octets, sinon le démarrage échoue. [#8848356f2c8c0732-1]
- Les erreurs d'initialisation des clés nomment la propriété sans reprendre la valeur. [#da5705e3190095f0-1] [#cb1af19c9f283162-1]
### Authentification par jeton
- Le filtre lit le cookie jwt puis l'en-tête Bearer, et n'authentifie que si signature, expiration et jti actif en session sont valides. [#fef399d03b004ac4-1] [#fef399d03b004ac4-3] [#7592b341eaabca2a-1]
- Les chemins /api/auth ne passent pas par le filtre JWT. [#e18907b3ce64ed01-1]
- Les jetons émis par generateToken(Authentication), seul chemin utilisé par AuthController, valent deux jours et portent un jti UUID aléatoire [#1d5bb827d7e881fd-1] [#40d48297b0756461-1]
- Après un échec de signature, la clé précédente n'est essayée que pour un jeton sans kid et si une clé précédente est configurée, et un kid inconnu est refusé [#23ecabbb7b430cab-1] [#74bb72cbd9e8ffdd-1]
- Un jeton de la clé précédente est refusé sans jti, iat ou exp, ou si sa durée dépasse la validité. [#01f8eb0ca04f50da-1]
- Le login pose le JWT uniquement dans le cookie, et le logout révoque le jti sans remonter d'erreur. [#9807c0fff40d65d4-2] [#0f5088adcf6210ee-1] [#6f4fd7175cc688af-2]
### Tokens d'export
- verify refuse un token dont le claim typ n'est pas export-download, et renvoie Optional.empty pour toute RuntimeException. [#ca82dcefc6247794-1] [#ca82dcefc6247794-2]
### Limitation par utilisateur
- Un appelant authentifié sans identifiant de compte reçoit un 401 sans passer par la limitation. [#7a92a5b41b351244-1]
### Vérifié dans le code
- JwtService.parseClaims lève MalformedJwtException pour un jeton null ou blanc : les appelants n'ont besoin de catcher que JwtException [#session/8c65c6d6ba12890e-1] [#006c110809de4e75-1] [#backend-core/d4b7e95551c98baf-1] `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:280-283`.
- Le 401 des requêtes anonymes est produit par SecurityConfig.authenticationEntryPoint, pas par JwtFilter [#ad28b56cd87034dc-3] [#session/4484e84ec6ec2278-1] `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:190-191`.

## 4. Structure {#structure}

#### backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtFilter.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| JwtFilter.doFilterInternal | Le contexte de sécurité passe de anonyme à authentifié quand le jeton est valide et que la session est active. (partiel) | L82-85 | [#899c7ea5383e6ca6-2] |
#### backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/AuthController.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| AuthController.logout | Le logout révoque le jti courant en base via revokeSessionSilently, puis efface le cookie jwt en lui appliquant les mêmes attributs. (partiel) | L258 | [#0f5088adcf6210ee-1] |
#### backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| SecurityConfig.securityFilterChain | Les chemins /actuator/health, /error, le JWKS et /api/auth/** sont accessibles sans authentification via permitAll. | L176 | [#6bf025d08b434efd-1] |

## 5. Mise en œuvre par domaine {#surface}

### Accès public et authentification
- La chaîne de filtres déclare sans authentification (permitAll) les chemins de santé actuator, la page d'erreur, le point JWKS et tout /api/auth/**, dans `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:176`. [#6bf025d08b434efd-1]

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
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/AuthController.java` | 6 | convention 3, config 1, role_check 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/UserRateLimitingFilter.java` | 7 | config 3, convention 2, other 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/ExportTokenServiceTest.java` | 9 | test_case 6, config 1, convention 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/RsaKeyMaterial.java` | 3 | validation 2, config 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/AuthControllerSecurityTest.java` | 13 | test_case 13 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/UserRateLimitingFilterTest.java` | 11 | test_case 7, other 2, config 1 |

## 7. Relations avec d'autres packs {#relations}

Packs liés par des faits repris, des faits équivalents écartés à la déduplication ou le catalogue.

| Pack | Faits repris | Faits équivalents | Catalogue |
|---|---|---|---|
| session | 69 | 38 | oui |
| user | 51 | 22 | oui |
| backend-core | 49 | 0 |  |
| export | 6 | 5 | oui |
| product | 1 | 0 |  |

- Faits du pool par pack d'origine : session 69, user 51, backend-core 49, export 6, product 1

## 8. Tests attendus {#tests}

- Les tests fixent la rotation : clé précédente acceptée si le jeton n'est pas expiré, nouveaux jetons signés par la clé courante seule, JWKS courante puis précédente. [#95a2497249efa77a-1] [#560b05f67a1a2e3e-1] [#16fc4e410e3f8f48-1]
- Un test fixe qu'un cookie jwt vide sur /api/auth/me produit un 401 de code unauthorized et non une erreur interne, en simulant une MalformedJwtException levée par l'extraction du nom d'utilisateur, voir `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/AuthControllerSecurityTest.java:236-243`. [#6f069449c511560e-1] [#6f069449c511560e-2]

## 9. Questions ouvertes {#questions}

Aucun fait de la base ne relève de cette section.

## 10. Alertes {#alerts}

Aucun fait de la base ne relève de cette section.

## 11. Couverture {#coverage}

- Fichiers du pack : 38 ; avec au moins un fait en base : 36 ; sans fait après remise en file : 0.
- Faits en base : 278, repris d'autres packs : +0, hors périmètre : -101, doublons écartés à la déduplication : -1, soit 176 dans le pool.
- Faits du pool venus d'un autre pack : 176 (par pack : section Relations).
- Destination des 176 faits du pool : Règles du motif 79 ; Mise en œuvre par domaine 1 ; Tests attendus 72 ; Alertes / Questions ouvertes 7 ; annexe seule 1 ; écartés (sorte `other` ou inconnue) 16.
- Passe transversale : scope 38 fichiers, tous lus.
- Base : sha256 d4a21fa07196…, générée le 2026-12-16.
