---
pack: session
kind: domain
name: Session et jetons
generated_at: 2026-12-07T10:05:56Z
generator: synth/1
base_sha256: daa8ad264e607e84ab13646ad92d59d34d0980f4571be5b0425d6deda10f1a48
facts_in_base: 203
facts_in_pool: 269
facts_cited: 49
sections: session.sections.json
details: [session.details.md]
lang: fr
curated_at: 2026-12-08T08:54:48Z
curation: session.curation.json
---
## 1. Quand activer {#activate}

Ce pack s'active quand la demande ou le code touche l'un de ces éléments.

- Mots-clés : session, jwt, jwks, token, jeton
- Routes : `/api/sessions`
- Entités : SessionEntity

## 2. Lexique {#lexicon}

| Terme | Sens dans ce projet | Faits |
|---|---|---|
| jti | Champ de la session, non nul et unique en base, qui identifie chaque session de façon distincte du champ id. | [#97667c4e427f282c-1] [#5f9266f4536bd3d7-1] |
| userId (session) | Simple UUID stocké sur la session, sans relation JPA vers l'utilisateur. | [#7f18ac021244ba2a-1] |

## 3. Règles {#rules}

### Invariants
- Au démarrage, une paire RSA éphémère est générée si la clé privée configurée est vide ou blanche. [#6769c7a7beb96ee0-2]
### Authentification des requêtes
- Le filtre n'authentifie que si le jeton est valide et si isSessionActive vaut vrai pour son jti, et un jeton sans jti passe ce contrôle de session. [#aea9c4e6ee386f14-1] [#authorization/20744147a64efc6a-1]
- Le service tient une session pour active si elle n'est pas révoquée et si expiresAt est absent ou futur, alors que Session.isActive ne regarde que revokedAt. [#6a0da51faf97aa4c-1] [#3f43cda45ff96445-1]
### Rotation de clé
- Si la clé courante échoue et que le jeton n'a pas de kid, la clé précédente est essayée, un jeton avec kid n'a aucune seconde tentative. [#a7bc18bee4ee1c08-1]
- Un kid inconnu lève une SignatureException. [#354c7d9d6d9e4ba3-1]
### Révocation
- Les révocations par id, par jti ou en masse ne touchent que les sessions non révoquées, et la révocation en masse épargne le jti exceptJti s'il est fourni. [#1c55879186386ba2-1] [#integrations/62340bc039986dfd-1] [#bc24459718a8de0e-2]

## 4. Structure {#structure}

#### backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtFilter.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| JwtFilter.doFilterInternal | Le contexte de sécurité passe de anonyme à authentifié quand le jeton est valide et que la session est active. (partiel) | L82-85 | [#authorization/899c7ea5383e6ca6-2] |
#### backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/SessionRepositoryJpaImpl.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| SessionRepositoryJpaImpl.revokeByJti | revokeByJti pose revoked_at à l'instant courant par UPDATE JPQL bulk sans charger l'entité, uniquement sur les sessions dont revokedAt est NULL, donc de façon idempotente. (partiel) | L87-97 | [#integrations/62340bc039986dfd-1] |
| SessionRepositoryJpaImpl.revokeById | revokeById passe la session d'id donné de active à révoquée, en posant revokedAt à l'instant courant, uniquement si elle est encore active. | L100-108 | [#1c55879186386ba2-1] |
| SessionRepositoryJpaImpl.revokeAllByUserIdExcept | revokeAllByUserIdExcept révoque toutes les sessions non révoquées du user si exceptJti est null, sinon il épargne la session dont le jti vaut exceptJti. (partiel) | L111-130 | [#integrations/de24b70baca195e1-1] |
| SessionRepositoryJpaImpl.revokeAllByUserIdExcept | revokeAllByUserIdExcept passe de active à révoquées les sessions du user, sauf celle de exceptJti si cette valeur est fournie, et renvoie le nombre de lignes mises à jour. | L111-130 | [#bc24459718a8de0e-2] |
#### backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/SessionRevocationIntegrationTest.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| SessionRevocationIntegrationTest.login | Le helper login envoie POST /api/auth/login, attend 200 et renvoie le cookie jwt posé dans la réponse. | L130-142 | [#ef69488e9d3a7aed-1] |

## 5. Endpoints et écrans {#surface}

- Les points d'entrée sont `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/SessionController.java:49-93` (sessions) et `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/JwksController.java:61-66` (clé publique), côté front `frontend:services/sessionService.ts:14-25`. [#5b71784eb4015ed1-1] [#ff90bd1f8455cf75-1] [#495f2c265c65c644-1]
- GET /api/sessions renvoie les sessions non révoquées et non expirées, triées par dernière activité décroissante, avec le drapeau current calculé sur le jti du jeton courant. [#5b71784eb4015ed1-1] [#7ea75b50e37269a6-1] [#7ea75b50e37269a6-2]
- DELETE /api/sessions/others révoque toutes les sessions du caller sauf celle du jti courant et répond 204, alors que la révocation totale du service passe null comme jti à exclure. [#fe07a72c7029b105-1] [#38af0486d696291c-1]
- La révocation de la session courante ne fait rien si le jti est null. [#2df1b0746c9671ed-1]
- Le chemin JWKS, /actuator/health et /api/auth/** sont ouverts sans authentification dans `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:166-178`, donc tout nouvel endpoint sous /api/auth/ est public par défaut. [#ca4e294476944c3f-1] [#ca4e294476944c3f-3] [#ca4e294476944c3f-4]
- GET /.well-known/jwks.json répond en JSON sans cookie ni Bearer, avec un Cache-Control max-age=300 et une seule clé RSA de signature RS256, selon le test d'intégration. [#3118c08c3daf1a98-1] [#ff90bd1f8455cf75-1]
- Les autorités de l'utilisateur chargé par UserDetailsService sont reprises telles quelles dans le contexte de sécurité par le filtre JWT. [#authorization/5b34073031bd998e-1]

## 6. Fichiers critiques {#files}

Fichiers du pool au poids le plus élevé (11 sur 26), le poids étant la somme des scores de spécificité de leurs faits. Liste complète : annexe.

| Fichier | Faits | Sortes dominantes |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java` | 28 | convention 9, validation 6, business_rule 3 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java` | 30 | config 10, convention 6, role_check 6 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceKeyRotationTest.java` | 34 | test_case 23, validation 7, convention 3 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtFilter.java` | 14 | convention 6, business_rule 2, other 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/SessionRepositoryJpaImpl.java` | 12 | state_transition 4, other 3, persistence_query 3 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/SessionRevocationIntegrationTest.java` | 15 | test_case 7, convention 3, business_rule 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/JwksEndpointIntegrationTest.java` | 18 | test_case 9, other 3, convention 2 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/KeyRotationSessionIntegrationTest.java` | 16 | test_case 10, convention 3, config 2 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/SessionServiceImpl.java` | 8 | service_method 4, business_rule 1, other 1 |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/SessionServiceImplTest.java` | 14 | test_case 12, suspicious 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/SessionController.java` | 9 | other 4, endpoint 3, convention 1 |

## 7. Relations avec d'autres packs {#relations}

Packs liés par des faits repris, des faits équivalents écartés à la déduplication ou le catalogue.

| Pack | Faits repris | Faits équivalents | Catalogue |
|---|---|---|---|
| authorization | 43 | 32 |  |
| backend-core | 34 | 8 |  |
| integrations | 14 | 13 |  |
| frontend-core | 1 | 1 |  |

## 8. Tests attendus {#tests}

- Les tests fixent que l'algorithme none et un HS256 signé avec les octets de la clé publiée sont refusés par JwtException [#authorization/ce13fd1351c13afe-1] [#authorization/46f022e81a701cfb-1].
- Les tests fixent qu'une session révoquée donne 401 au même cookie, après suppression, logout, ou sur /api/auth/me et refresh [#e8702e2e8b84b510-1] [#cf95e32ee886311d-1] [#974887b2ab9e5056-1] [#45ca44ddedec74ce-1].
- Les tests fixent qu'un jeton de l'ancienne clé sans session active reçoit 401 et que son refresh émet un jeton de la clé courante [#280e551beab3ee36-1] [#0977872d236ba2f3-1].
- Les tests fixent que revokeSession d'une session d'autrui lève SessionNotFoundException sans révoquer, et que revokeCurrentSession avec jti null ne fait rien [#cc657e2c785c1f7b-1] [#00d153f91a247d5f-1].
- Les tests fixent que le JWKS ne publie que kty, use, alg, kid, n et e, avec deux clés si une précédente est configurée et un modulus de 256 octets [#781ac327fdc9ffe0-1] [#db09f49800002a25-1] [#d508bbecc701d810-1].
- Les tests fixent qu'un cookie jwt vide ne lève rien et n'appelle pas isSessionActive, et qu'une requête anonyme ne crée aucun JSESSIONID [#d5bb78fb43ce00de-1] [#7cb3ad7cd9d81378-1].
- Un test de service utilise MockitoExtension avec @Mock et @InjectMocks [#backend-core/d468f061532819b7-2].

## 9. Questions ouvertes {#questions}

Aucun fait de la base ne relève de cette section.

## 10. Alertes {#alerts}

- Quand currentJti vaut null, revokeOtherSessions révoque toutes les sessions de l'utilisateur, y compris celle de l'appelant, qui est alors déconnecté. Garder le jti non null avant l'appel, ou ajouter une garde dans `backend:src/main/java/com/matimeline/eventmanager/application/services/SessionServiceImpl.java:99-101`. [#aadbb406fc45f69a-1]
- generateToken(String) émet un jeton sans jti, alors que la javadoc de generateToken(Authentication) dit que chaque jeton en porte un, et le filtre laisse passer un jeton sans jti au contrôle de session. Un tel jeton échappe donc à la révocation, donc ne pas l'utiliser pour une session utilisateur et ne pas se fier à la javadoc (`backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:205-216`). [#18ac6a4eeb2d5d37-1] [#aea9c4e6ee386f14-1]
- resolveToken traite un cookie jwt vide comme absent et bascule sur le Bearer, alors que JwtFilter ne bascule que si le cookie est null. Un cookie vide donne deux résultats différents selon le chemin, donc aligner les deux lectures avant de toucher à l'une (`backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/SessionController.java:100-103`). [#ff08c9e080d3cf26-1]
- La javadoc de SessionServiceImplTest annonce une couverture de la rotation, mais le fichier ne contient aucun test de rotation. Ne pas considérer la rotation comme testée, et ajouter le test si on la modifie (`backend:src/test/java/com/matimeline/eventmanager/application/services/SessionServiceImplTest.java:25-28`). [#2731b3f667dbf6bb-1] [#backend-core/d468f061532819b7-2]

## 11. Couverture {#coverage}

- Fichiers du pack : 26 ; avec au moins un fait en base : 26 ; sans fait après remise en file : 0.
- Faits en base : 203, repris d'autres packs : +146, hors périmètre : -0, doublons écartés à la déduplication : -80, soit 269 dans le pool.
- Faits du pool venus d'un autre pack : 92 (par pack : section Relations).
- Destination des 269 faits du pool : Lexique 5 ; Règles 30 ; Endpoints et écrans 29 ; Tests attendus 72 ; Alertes / Questions ouvertes 8 ; annexe seule 77 ; écartés (sorte `other` ou inconnue) 48.
- Base : sha256 daa8ad264e60…, générée le 2026-12-07.
