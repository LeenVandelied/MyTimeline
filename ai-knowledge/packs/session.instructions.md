---
pack: session
kind: domain
name: Session et jetons
generated_at: 2026-12-16T10:00:00Z
generator: synth/1
base_sha256: 75e111cb18cbf72f78d7d4d0c5058da00adee3c49b288dcd6f4769eb0663c00b
facts_in_base: 205
facts_in_pool: 272
facts_cited: 50
sections: session.sections.json
details: [session.details.md]
lang: fr
curated_at: 2026-12-16T10:00:00Z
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
| jti | Identifiant propre à chaque session, colonne non nulle et unique en base. | [#97667c4e427f282c-1] [#5f9266f4536bd3d7-1] |
| userId (session) | Référence à l'utilisateur stockée comme simple UUID, sans relation JPA vers l'utilisateur. | [#7f18ac021244ba2a-1] |

## 3. Règles {#rules}

### Authentification des requêtes
- Le filtre n'authentifie que si le jeton est valide et si isSessionActive vaut vrai pour son jti, et un jeton sans jti passe ce contrôle de session. [#aea9c4e6ee386f14-1] [#authorization/7592b341eaabca2a-1]
- Une session est active pour le service si expiresAt est absent ou futur et si revokedAt est null, un jti inconnu donne false. [#6a0da51faf97aa4c-1]
### Révocation
- Les révocations par id ou par jti ne touchent que les sessions dont revokedAt est null, donc elles sont idempotentes. [#1c55879186386ba2-1] [#integrations/62340bc039986dfd-1]
- Si cookie jwt et header Bearer coexistent, le jti du cookie sert à révoquer les autres sessions. [#923691090fc40de0-1]
### Jetons JWT
- Un jeton vérifié par la clé précédente doit avoir jti, iat et exp, et une durée au plus égale à TOKEN_VALIDITY_MS. [#a01b1edabe5a3e57-2]
- Au démarrage, une clé privée vide donne une paire RSA éphémère. [#6769c7a7beb96ee0-2]
- Une clé précédente de moins de 2048 bits, ou une clé privée collée à sa place, fait échouer le démarrage. [#authorization/c6230b4b8d33fca0-1] [#authorization/587ab2d0fa63dd26-1]
### Vérifié dans le code
- En cas de 401 sur le test JWKS, rétablir permitAll sur JwksController.JWKS_PATH dans SecurityConfig sans toucher à l'assertion [#authorization/6bf025d08b434efd-1] [#ca4e294476944c3f-3] `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:171-176`.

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

- Supprimer la session d'un autre utilisateur renvoie 404 et non 403, par anti-énumération, et la session du propriétaire reste utilisable [#b02b89ecab5f6e75-1] [#a91119d810dc7730-1].
- DELETE /api/sessions/others garde la session du jti courant, alors que revokeAllSessions passe un exceptJti null et révoque tout [#fe07a72c7029b105-1] [#38af0486d696291c-1].
- GET /api/sessions ne renvoie que les sessions non révoquées et non expirées, triées par dernière activité décroissante, avec current calculé sur le jti du token courant [#7ea75b50e37269a6-1] [#7ea75b50e37269a6-2] [#5b71784eb4015ed1-1].
- Le test d'intégration attend du JWKS un cache max-age=300 et une seule clé RSA RS256 de signature [#3118c08c3daf1a98-1].
- Côté front, getActiveSessions valide la réponse avec SessionListSchema.parse avant de la renvoyer [#495f2c265c65c644-1].

## 6. Fichiers critiques {#files}

Fichiers du pool au poids le plus élevé (11 sur 26), le poids étant la somme des scores de spécificité de leurs faits. Liste complète : annexe.

| Fichier | Faits | Sortes dominantes |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java` | 28 | convention 9, validation 6, business_rule 3 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java` | 33 | config 10, other 8, role_check 7 |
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

- Les tests fixent qu'un jeton de la clé précédente est accepté si son kid la désigne [#7875692585c5f73e-1], et refusé par SignatureException si le kid désigne la courante ou est inconnu [#authorization/1997b7fee73c7031-1] [#18cce7e80832deb9-1].
- Les tests fixent le refus des jetons alg none et HS256 signés avec la clé publiée [#eb16c532f38fe3b1-1] [#authorization/46f022e81a701cfb-1], et l'expiration reste ExpiredJwtException [#16fcb6c5e53b7fc3-1].
- Les tests fixent qu'une session révoquée (DELETE, logout) rend le cookie inutilisable en 401 sur sessions, me et refresh [#e8702e2e8b84b510-1] [#974887b2ab9e5056-1] [#45ca44ddedec74ce-1].
- Les tests fixent que revokeSession d'une session d'autrui lève SessionNotFoundException sans révoquer [#cc657e2c785c1f7b-1], et que le jti n'est jamais sérialisé [#1f74ef3f450205c2-1].
- Les tests fixent que DELETE /api/sessions/others garde la session courante [#b8f1900ebbd8769a-1], avec un jti pris du Bearer ou du cookie [#5762506a39094d45-1] [#ac879a4ffcbc1f3e-1].
- Les tests fixent que le JWKS ne publie que kty, use, alg, kid, n et e, deux clés si une précédente existe [#781ac327fdc9ffe0-1] [#db09f49800002a25-1].
- Les tests fixent le WARN de rotation avec le kid précédent, sans la valeur publique [#952ce4acdaa32882-1], et l'absence de requête anonyme créant une HttpSession [#7cb3ad7cd9d81378-1].

## 9. Questions ouvertes {#questions}

- Le profil prod refuse-t-il vraiment le mode de clés éphémères ? Le commentaire de `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:150-152` l'affirme, mais ce fichier ne contient aucun contrôle de profil [#006947cc53eba39f-1].
- La rotation de session est-elle testée ? La javadoc de `backend:src/test/java/com/matimeline/eventmanager/application/services/SessionServiceImplTest.java:25-28` annonce sa couverture, aucun test de rotation n'apparaît dans ce fichier [#2731b3f667dbf6bb-1].

## 10. Alertes {#alerts}

- Quand currentJti vaut null, `backend:src/main/java/com/matimeline/eventmanager/application/services/SessionServiceImpl.java:99-101` révoque toutes les sessions du user, y compris celle de l'appelant [#aadbb406fc45f69a-1]. Qui appelle revokeOtherSessions doit garantir un jti non null, sinon l'utilisateur est déconnecté.
- generateToken(String) émet un jeton sans jti (`backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:205-216`), alors que la javadoc de generateToken(Authentication) dit que chaque jeton en porte un [#18ac6a4eeb2d5d37-1]. Le filtre laisse passer un jeton sans jti au contrôle de session [#aea9c4e6ee386f14-1], donc un tel jeton ne peut pas être révoqué. Se fier au code, n'utiliser que la variante qui pose un jti pour les jetons de session, et corriger la javadoc.

## 11. Couverture {#coverage}

- Fichiers du pack : 26 ; avec au moins un fait en base : 26 ; sans fait après remise en file : 0.
- Faits en base : 205, repris d'autres packs : +146, hors périmètre : -0, doublons écartés à la déduplication : -79, soit 272 dans le pool.
- Faits du pool venus d'un autre pack : 92 (par pack : section Relations).
- Destination des 272 faits du pool : Lexique 5 ; Règles 30 ; Endpoints et écrans 29 ; Tests attendus 72 ; Alertes / Questions ouvertes 8 ; annexe seule 77 ; écartés (sorte `other` ou inconnue) 51.
- Base : sha256 75e111cb18cb…, générée le 2026-12-12.
