---
pack: integrations
kind: transversal
name: Intégrations et services externes
generated_at: 2026-12-23T22:36:30
generator: synth/1
base_sha256: deed9a4b74454647595f137c8ab50c4f172c3faf366a8f3d490699897831f432
facts_in_base: 460
facts_in_pool: 260
facts_cited: 58
sections: integrations.sections.json
details: [integrations.details.md]
lang: fr
curated_at: 2026-12-16T10:00:00Z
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
- Une clé API Brevo nulle ou vide fait abandonner l'envoi avant tout appel HTTP et met le health à DOWN, ce health n'existant qu'en profil prod. [#25504d1bcaa2eac3-1] [#37647c145151234c-2] [#178a2c7117dea14c-1]
### Stockage local
- Une référence nulle, vide, avec séparateur ou .., ou résolue hors du répertoire de base, lève IllegalArgumentException. [#68cad5d7a30c3ac4-1] [#68cad5d7a30c3ac4-2]
- Le fichier stocké est nommé par UUID et extension [a-z0-9]{1,5} (sinon IllegalArgumentException), jamais d'après le nom client. [#a3b8181473ac234b-1] [#eb4a963db93f2f39-1]
- storeStreaming écrit un .part puis le déplace en ATOMIC_MOVE, et supprime le temporaire si le déplacement échoue. [#21f8db5b50957ec3-1] [#21f8db5b50957ec3-2]
### Exports
- Un champ CSV commençant par = + - @ tabulation CR ou LF reçoit une apostrophe en préfixe. [#0bcf5a6ce1ee7408-1]
- Le ZIP contient data.json, data.md et data.csv, et renderTo n'écrit data.csv qu'en flux. [#19b3fc4ec346a739-1] [#90c612d7305f2c56-1]
- Les erreurs de rendu JSON et ZIP sont relancées avec un message générique. [#3ed2319e7c91780d-1] [#956bcf8c3be783c0-1]
### Email de réinitialisation
- Le {locale} de la base du lien est remplacé par la langue du gabarit résolu, et son absence dans app.frontend.reset-url-base est signalée par un warning à la construction du service. [#5051ad54cf7f58e0-2] [#34158f5b5cd49dab-1]
- L'expéditeur vient de brevo.sender.email, avec no-reply@mytimeline.app par défaut. [#9f0dbb480dac20fb-1]
- L'URL Brevo est une constante et le constructeur du service ne configure aucun timeout sur son client HTTP. [#6e099f05854af74d-1] [#422854ae40cf9c80-1]
### Client HTTP frontend
- Un 401 hors endpoints inline affiche un toast de session expirée puis redirige vers le login après 1500 ms. [#ebe8f14e30148918-3]
- Timeout et 5xx alimentent networkStatusStore, sauf un 500 déclaré traité inline. [#ebe8f14e30148918-8]
- Les corps FormData perdent leur Content-Type et leur timeout (15 s sinon). [#708cf9ff39788961-1] [#4406c434ee5030c8-1]
- Les formulaires login, register, mot de passe oublié et réinitialisation traduisent un 429 par rateLimitMessage et les erreurs non prévues par le message generic. [#1fd3e0d06da4af39-1] [#020410921b3a9085-1] [#2c5ae1e753045878-2] [#f7b19726a0e51c6f-2]
- Un 401 au login donne invalidCredentials, un 409 à l'inscription une erreur sur le champ username et un 400 à la réinitialisation invalidToken. [#1fd3e0d06da4af39-1] [#020410921b3a9085-1] [#f7b19726a0e51c6f-2]

## 4. Structure {#structure}

#### frontend:services/apiClient.ts
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| apiClient.interceptors.response | Une réponse 401 hors endpoints inline passe isRedirecting à true, affiche un toast de session expirée, puis redirige vers la page de login de la locale courante après 1500 ms. (partiel) | L226 | [#ebe8f14e30148918-3] |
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

### Clés publiques JWT (JWKS)
- Le test d'intégration fixe que GET /.well-known/jwks.json est joignable sans cookie ni Bearer, avec un cache de 300 secondes et une seule clé RSA de signature RS256, voir `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/JwksEndpointIntegrationTest.java:71-84` [#55d8b6063ef603d7-1]
### Réinitialisation du mot de passe
### Support des tests E2E
- La route de test-support GET /api/test-support/password-reset-token prend un paramètre email, voir `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/testsupport/E2eResetTokenEndpointIntegrationTest.java:47` [#8e6a9b9608499d60-1]
- Derrière cette route, l'adaptateur lit en lecture seule la seule colonne token et ne retient que les jetons non utilisés et non expirés, avec au plus un résultat, voir `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/testsupport/E2eResetTokenFinderJpaAdapter.java:36-68` [#12e77eb7b9e6d0c0-2]

## 6. Fichiers critiques {#files}

Fichiers du pool au poids le plus élevé (12 sur 59), le poids étant la somme des scores de spécificité de leurs faits. Liste complète : annexe.

| Fichier | Faits | Sortes dominantes |
|---|---|---|
| `frontend:services/apiClient.ts` | 19 | convention 14, config 1, external_call 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/LocalStorageAdapter.java` | 15 | convention 6, validation 3, config 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/email/BrevoEmailService.java` | 15 | external_call 7, convention 5, config 3 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/ZipExportRenderer.java` | 8 | convention 7, suspicious 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/testsupport/E2eResetTokenEndpointIntegrationTest.java` | 9 | convention 3, test_case 3, endpoint 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/CsvExportRenderer.java` | 7 | convention 6, external_call 1 |
| `frontend:services/productService.ts` | 6 | convention 5, suspicious 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/JwksEndpointIntegrationTest.java` | 7 | test_case 4, config 1, endpoint 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/email/BrevoEmailServiceLocaleTest.java` | 9 | test_case 6, external_call 2, convention 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/export/JsonExportRendererGoldenTest.java` | 8 | convention 3, test_case 3, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportRendererRegistry.java` | 5 | convention 3, other 1, validation 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/export/ExportRenderersTest.java` | 12 | test_case 8, convention 2, other 2 |

## 7. Relations avec d'autres packs {#relations}

Packs liés par des faits repris, des faits équivalents écartés à la déduplication ou le catalogue.

| Pack | Faits repris | Faits équivalents | Catalogue |
|---|---|---|---|
| export | 50 | 26 | oui |
| backend-core | 53 | 0 |  |
| user | 36 | 15 | oui |
| event | 29 | 13 | oui |
| product | 28 | 12 | oui |
| frontend-core | 35 | 0 |  |
| session | 12 | 7 | oui |
| category | 9 | 8 | oui |
| frontend-app | 8 | 0 |  |

- Faits du pool par pack d'origine : backend-core 53, export 50, user 36, frontend-core 35, event 29, product 28, session 12, category 9, frontend-app 8

## 8. Tests attendus {#tests}

- Un export trop volumineux ou en erreur finit FAILED, sans fichier partiel en stockage. [#b382400a451bd98d-1] [#d52fe6494e322e81-1]
- L'export JSON exclut le hash du mot de passe, et le CSV neutralise les formules par une apostrophe. [#ee835f4d91e2a8c5-1] [#37c0d7455e6beb36-1]
- Le stockage local refuse la traversée de chemin au chargement, à la suppression et dans l'extension. [#43b2edbc9209445c-1] [#3c465cdba93f63b6-1] [#6088a4bc8a147988-1]
- L'e-mail de réinitialisation échappe le nom dans le HTML et ramène une locale inconnue ou hostile vers /fr/. [#d1466f3125d055e6-1] [#68aa933793216a69-1] [#8bdd40d915cc6bf9-1]
- Le JWKS ne publie aucun paramètre privé, et un refresh après rotation signe avec la clé courante puis invalide l'ancien cookie. [#1a4b52a04a5ce838-1] [#a76028b650713dd2-1]
- Un FormData part hors application/json avec un timeout nul, alors qu'un appel JSON garde un timeout positif. [#71a4895a27ccd52b-1] [#55f5e5ec1f18de4b-2] [#71a4895a27ccd52b-2]
- Sans opt-out, chaque 403 déclenche son toast, et HANDLES_FORBIDDEN_INLINE déclare ce statut géré localement. [#fc8e923984346ff1-4] [#935d8f1c3b232423-1]
- La référence JSON de l'export n'admet que des données synthétiques (domaines d'exemple, UUID fixes). [#aaed9701ddd9a379-1] [#5730c304b18168ee-1]
- Pour tester la rotation, forger le jeton avec l'ancienne clé et créer la session active de son jti. [#e5de3599e53c2cb7-1]
- Le détail de santé Brevo n'expose jamais la clé API. [#d0b0e4666b224c10-1]

## 9. Questions ouvertes {#questions}

- Faut-il un timeout sur l'appel HTTP vers Brevo ? Le RestClient est construit depuis le builder injecté avec la seule URL de base, sans timeout configuré dans ce constructeur `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/email/BrevoEmailService.java:72`. [#422854ae40cf9c80-1]
- L'absence de validation Zod dans getProducts est-elle voulue ? Elle retourne response.data brut, alors que getArchivedProductDetail valide dans le même fichier `frontend:services/productService.ts:15-16`. [#bdb861ee54c6c577-1]

## 10. Alertes {#alerts}

- Selon le commentaire du test JWKS, un 401 sur l'endpoint anonyme signifie que la whitelist de SecurityConfig a sauté et que la découverte de clé du middleware Next boucle sur elle-même, alors que le test attend 200 sans cookie ni Bearer. En cas d'échec, corriger la whitelist et ne pas modifier l'assertion `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/JwksEndpointIntegrationTest.java:67-84`. [#f3b5f265303d01f1-1] [#55d8b6063ef603d7-1]
- LocalStorageAdapter.deleteQuietly ignore toute IOException, et selon le commentaire un fichier .part reste après un arrêt brutal car la purge ne balaye pas le dossier `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/LocalStorageAdapter.java:111-115`. Une suppression ratée ne remonte aucune erreur, donc ne pas compter sur elle pour libérer l'espace et prévoir un nettoyage explicite si c'est requis. [#51c3167dbb97172c-1] [#07eef995a0be2c70-1]
- Les tests de rejet par contrainte CHECK et par rôle NULL attendent n'importe quelle Exception, donc ils passent même si le rejet vient d'une autre cause que la contrainte visée `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/UserRoleConstraintIntegrationTest.java:60-63`. Si l'on touche à ces contraintes, resserrer l'assertion sur la violation précise avant de se fier au vert. [#4fbf396f6a3e1bc6-1] [#6b0208a6d8ccf83d-1]

## 11. Couverture {#coverage}

- Fichiers du pack : 122 ; avec au moins un fait en base : 92 ; sans fait après remise en file : 0.
- Faits en base : 460, repris d'autres packs : +0, hors périmètre : -200, doublons écartés à la déduplication : -0, soit 260 dans le pool.
- Faits du pool venus d'un autre pack : 260 (par pack : section Relations).
- Destination des 260 faits du pool : Règles du motif 135 ; Mise en œuvre par domaine 4 ; Tests attendus 81 ; Alertes / Questions ouvertes 12 ; annexe seule 4 ; écartés (sorte `other` ou inconnue) 24.
- Passe transversale : scope 122 fichiers, lus 107 (87 %), non lus 15 : ce pack décrit le motif sur un échantillon, pas sur tout son scope.
- Base : sha256 deed9a4b7445…, générée le 2026-12-23.
