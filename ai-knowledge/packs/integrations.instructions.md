---
pack: integrations
kind: transversal
name: Intégrations et services externes
generated_at: 2026-12-07T10:05:56Z
generator: synth/1
base_sha256: 6e7d07dcf32f8c8843047c22469b404cc12bafc8a1782743c12a0cd1fecdc58c
facts_in_base: 378
facts_in_pool: 204
facts_cited: 47
sections: integrations.sections.json
details: [integrations.details.md]
lang: fr
curated_at: 2026-12-08T08:54:48Z
curation: integrations.curation.json
---
## 1. Quand activer {#activate}

Ce pack s'active quand la demande ou le code touche l'un de ces éléments.

- Mots-clés : integration, intégration, storage, stockage, brevo, renderer, apiclient
- Chemins : `^backend:src/.*/(ZipExportRenderer|MarkdownExportRenderer|JsonExportRenderer|CsvExportRenderer|LocalStorageAdapter|BrevoEmailService|BrevoHealthIndicator)[^/]*\.java$`, `^frontend:.*/apiClient[^/]*$`

## 2. Lexique {#lexicon}

Aucun fait de la base ne relève de cette section.

## 3. Règles du motif {#rules}

### Invariants
- Selon le commentaire de productService, l'objet axios brut n'est jamais journalisé car il porte corps et en-têtes d'authentification, on journalise un message assaini. [#bdb861ee54c6c577-2] [#0d952a09524edf62-1]
### Stockage de fichiers
- Le nom stocké est un UUID plus une extension [a-z0-9] de 1 à 5 caractères, jamais le nom fourni par le client. [#a3b8181473ac234b-1] [#eb4a963db93f2f39-1]
- Une référence vide, avec séparateur ou .., ou dont le chemin normalisé sort du répertoire de base, lève IllegalArgumentException. [#68cad5d7a30c3ac4-1] [#68cad5d7a30c3ac4-2]
- Une IOException à l'écriture devient une UncheckedIOException au message générique. [#b7c7165d3a6fcdda-1]
### Export de données
- Le registre retient le premier renderer dont supports accepte le format, sinon ExportFormatNotSupportedException. [#93753e4c74dda84a-1] [#2159cc39fc42ef57-1]
### Email Brevo
- Si la clé API est vide, l'envoi est ignoré sans appel HTTP avec un warning, et en profil prod seulement le health Brevo passe DOWN [#25504d1bcaa2eac3-1] [#37647c145151234c-2]
- Une erreur d'appel Brevo est journalisée sans clé et n'est jamais propagée à l'appelant. [#825c5740d504fe2d-2] [#d1ec0fa0c1cb7fa1-1]
- Nom et lien sont échappés en HTML dans le contenu, le champ to.name reçoit la valeur brute. [#d01536aff913607e-1]
### Erreurs HTTP côté frontend
- Un 401 hors endpoints inline affiche un toast de session expirée puis redirige vers le login après 1500 ms. [#ebe8f14e30148918-3]
- Les toasts 403 et 500 se suppriment par requête via handlesStatusInline, et le toast 400 est exclu pour /me/change-password. [#ebe8f14e30148918-1] [#ebe8f14e30148918-7] [#0ef3c42e524af8fe-1]
### Vérifié dans le code
- Le client Brevo (BrevoEmailService) n'a aucun timeout explicite : un Brevo lent bloque l'appelant de forgot-password [#422854ae40cf9c80-1] `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/email/BrevoEmailService.java:69`.
- Si JwksEndpointIntegrationTest renvoie 401, restaurer le permitAll de JwksController.JWKS_PATH dans SecurityConfig sans toucher à l'assertion [#session/ca4e294476944c3f-3] [#authorization/6bf025d08b434efd-1] `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:172-177`.

## 4. Structure {#structure}

#### frontend:services/apiClient.ts
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| apiClient.interceptors.response | Une réponse 401 hors endpoints inline passe isRedirecting à true, affiche un toast de session expirée, puis redirige vers la page de login de la locale courante après 1500 ms. (partiel) | L223-232 | [#ebe8f14e30148918-3] |
#### backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/testsupport/E2eResetTokenEndpointIntegrationTest.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| E2eResetTokenEndpointIntegrationTest.ENDPOINT | Le test cible la route de test-support /api/test-support/password-reset-token, appelée en GET avec un paramètre email. | L47 | [#8e6a9b9608499d60-1] |
#### backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/JwksEndpointIntegrationTest.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| JwksEndpointIntegrationTest.jwks_isReachableAnonymously_andExposesOneRs256SigningKey | Le test vérifie que GET /.well-known/jwks.json répond 200 JSON sans cookie ni Bearer, avec Cache-Control contenant max-age=300 et une seule clé RSA de signature RS256. | L71-84 | [#55d8b6063ef603d7-1] |
#### backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/PasswordResetEndpointsIntegrationTest.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| PasswordResetEndpointsIntegrationTest.forgotPassword_unknownEmail_noToken_returns200 | Le test fixe que POST /api/auth/forgot-password est appelable sans token et répond 200 pour un e-mail inconnu. | L39-47 | [#20c09aee2ec1f179-1] |

## 5. Mise en œuvre par domaine {#surface}

### Clés de signature publiques (JWKS)
- Le test d'intégration fixe que GET /.well-known/jwks.json répond 200 sans cookie ni Bearer, avec un Cache-Control à max-age=300 et une seule clé RSA de signature RS256, voir `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/JwksEndpointIntegrationTest.java:71-84` [#55d8b6063ef603d7-1].
### Réinitialisation de mot de passe
- Une route de test-support GET /api/test-support/password-reset-token prend un paramètre email, voir `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/testsupport/E2eResetTokenEndpointIntegrationTest.java:47` [#8e6a9b9608499d60-1].

## 6. Fichiers critiques {#files}

Fichiers du pool au poids le plus élevé (12 sur 53), le poids étant la somme des scores de spécificité de leurs faits. Liste complète : annexe.

| Fichier | Faits | Sortes dominantes |
|---|---|---|
| `frontend:services/apiClient.ts` | 16 | convention 12, config 1, external_call 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/email/BrevoEmailService.java` | 11 | convention 5, external_call 3, config 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/LocalStorageAdapter.java` | 10 | validation 3, config 2, convention 2 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/testsupport/E2eResetTokenEndpointIntegrationTest.java` | 9 | convention 3, test_case 3, endpoint 2 |
| `frontend:services/productService.ts` | 6 | convention 5, suspicious 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/JwksEndpointIntegrationTest.java` | 7 | test_case 4, config 1, endpoint 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/EventOptimisticLockConflictIntegrationTest.java` | 8 | test_case 4, other 2, convention 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/email/BrevoHealthIndicator.java` | 4 | convention 4 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/CsvExportRenderer.java` | 4 | convention 4 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/ZipExportRenderer.java` | 4 | convention 4 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ProductRestoreIntegrationTest.java` | 11 | other 5, convention 3, test_case 3 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/ProductEventCreationIntegrationTest.java` | 6 | convention 3, test_case 3 |

## 7. Relations avec d'autres packs {#relations}

Packs liés par des faits repris, des faits équivalents écartés à la déduplication ou le catalogue.

| Pack | Faits repris | Faits équivalents | Catalogue |
|---|---|---|---|
| export | 31 | 20 | oui |
| event | 29 | 13 | oui |
| product | 28 | 12 | oui |
| user | 24 | 11 | oui |
| backend-core | 34 | 0 |  |
| frontend-core | 30 | 0 |  |
| session | 12 | 7 | oui |
| category | 9 | 8 | oui |
| frontend-app | 7 | 0 |  |

- Faits du pool par pack d'origine : backend-core 34, export 31, frontend-core 30, event 29, product 28, user 24, session 12, category 9, frontend-app 7

## 8. Tests attendus {#tests}

- Les tests fixent que le JWKS ne publie que kty, use, alg, kid, n et e, avec deux clés quand une clé précédente existe, et un modulus de 256 octets sans octet de signe [#1a4b52a04a5ce838-1] [#5049264d01165a15-1] [#b4948134aa5100d5-1].
- Les tests fixent qu'un jeton de l'ancienne clé sans session active reçoit 401, et qu'un refresh émet un cookie signé par la clé courante [#2d73c7817bef6558-1] [#a76028b650713dd2-1]. Un nouveau test forge le jeton et crée la session à la main [#e5de3599e53c2cb7-1].
- Les tests fixent que Brevo sans clé API n'envoie rien, que le health indicator passe DOWN sans fuiter la clé, et que le nom du destinataire est échappé dans le HTML [#09a37a45eae01aae-1] [#8803c3c2db66a608-1] [#d0b0e4666b224c10-1] [#d1466f3125d055e6-1].
- Les tests fixent que l'export CSV neutralise les débuts de champ de formule par une apostrophe et que le JSON n'expose jamais le hash du mot de passe [#37c0d7455e6beb36-1] [#3c6450bbae77f0ab-1] [#ee835f4d91e2a8c5-1].
- Les tests fixent que le stockage local rejette extension et référence avec parcours de répertoire, et qu'un second delete est sans effet [#6088a4bc8a147988-1] [#43b2edbc9209445c-1] [#b194bc3ae8e99e9d-1].
- Côté frontend, les tests fixent qu'un FormData garde un timeout de 0 et que 403 sans opt-out déclenche un toast, alors que HANDLES_FORBIDDEN_INLINE transmet [403] [#55f5e5ec1f18de4b-2] [#1faea9b005c2fedd-2] [#935d8f1c3b232423-1].

## 9. Questions ouvertes {#questions}

- L'absence de validation Zod dans getProducts est-elle voulue ? Il retourne response.data brut, alors que getArchivedProductDetail valide dans le même fichier [#bdb861ee54c6c577-1] (`frontend:services/productService.ts:15-16`).

## 10. Alertes {#alerts}

- Le test de rejet par CHECK sur le type de durée sans unité accepte n'importe quelle Exception, donc il passe aussi pour une autre erreur que ck_events_duration_unit_required . Si la contrainte change ou saute, le test peut rester vert ⇒ il faut resserrer l'assertion sur la contrainte visée (`backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/EventConditionalCheckConstraintIntegrationTest.java:91-98`) [#4fbf396f6a3e1bc6-1]
- Le test du rôle NULL attend n'importe quelle Exception au lieu d'une violation NOT NULL, donc il ne prouve pas la cause du rejet [#6b0208a6d8ccf83d-1]. Ne pas s'y fier pour valider une migration, et préciser le type d'erreur attendu (`backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/UserRoleConstraintIntegrationTest.java:60-63`).
- Selon la javadoc, le test de conflit de verrou optimiste n'est volontairement pas @Transactional car il faut de vrais commits, et le code étend bien AbstractPostgresIntegrationTest sans cette annotation ⇒ Ajouter @Transactional à la classe masquerait le conflit (`backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/EventOptimisticLockConflictIntegrationTest.java:50-54`) [#67ab29dec5293812-1]

## 11. Couverture {#coverage}

- Fichiers du pack : 112 ; avec au moins un fait en base : 84 ; sans fait après remise en file : 0.
- Faits en base : 378, repris d'autres packs : +0, hors périmètre : -174, doublons écartés à la déduplication : -0, soit 204 dans le pool.
- Faits du pool venus d'un autre pack : 204 (par pack : section Relations).
- Destination des 204 faits du pool : Règles du motif 103 ; Mise en œuvre par domaine 4 ; Tests attendus 63 ; Alertes / Questions ouvertes 10 ; annexe seule 3 ; écartés (sorte `other` ou inconnue) 21.
- Passe transversale : scope 112 fichiers, lus 94 (83 %), non lus 18 : ce pack décrit le motif sur un échantillon, pas sur tout son scope.
- Base : sha256 6e7d07dcf32f…, générée le 2026-12-07.
