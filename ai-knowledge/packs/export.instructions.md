---
pack: export
kind: domain
name: Export de données
generated_at: 2026-12-07T10:05:56Z
generator: synth/1
base_sha256: f2b295f2c315f2c4acd9d2e62a328fd72d2cc86b11662cdeeea350ce0b949830
facts_in_base: 196
facts_in_pool: 236
facts_cited: 65
sections: export.sections.json
details: [export.details.md]
lang: fr
curated_at: 2026-12-08T08:54:48Z
curation: export.curation.json
---
## 1. Quand activer {#activate}

Ce pack s'active quand la demande ou le code touche l'un de ces éléments.

- Mots-clés : export, exportjob, zip, csv, markdown, téléchargement
- Routes : `/api/export`
- Entités : ExportJobEntity

## 2. Lexique {#lexicon}

Aucun fait de la base ne relève de cette section.

## 3. Règles {#rules}

### Formats et soumission
- JSON et MARKDOWN sont synchrones, ZIP et CSV asynchrones [#4bd95503fc046d97-1]. Un format async demandé en inline ou un format sync soumis en async lève ExportFormatNotSupportedException [#23f4df0fb15daa38-2] [#3eab0f691637f6a9-2].
### Cycle d'un job
- Le job passe à RUNNING sans contrôle du statut précédent, puis à COMPLETED avec une expiration à 24 heures [#79d4aa70838aab63-1] [#batch/92871d4006ddb92f-2] [#5686ec4dee42298d-4].
- Une RuntimeException de génération met le job en FAILED avec GENERATION_ERROR et n'est pas propagée [#batch/92871d4006ddb92f-3].
- Le téléchargement est refusé sauf si le job est COMPLETED, a un storageRef et n'a pas expiré [#916a992fa5c873bb-1] [#78b030e5b637f431-3].
### Token de téléchargement
- verify renvoie vide si le claim typ n'est pas export-download, et sur toute RuntimeException [#1a5dc55516cc4fdf-1] [#d7eb038aa775ae0e-2]. L'expiration se contrôle avec le Clock injecté [#f823965740137381-1].
### Purge planifiée
- La purge tourne en fixedDelay (1 h par défaut, premier passage après 5 min) sur les jobs expirés [#batch/975432c3f0e38e69-1].
### Stockage et CSV
- Le stockage local nomme le fichier par UUID, extension [a-z0-9] de 1 à 5 caractères, et refuse toute référence avec séparateur ou .. [#773091294adeea81-1] [#1d69cc7d64ef1ede-1] [#790e58e7428b8de3-1].
### Vérifié dans le code
- findExpired (ExportJobRepositoryJpaImpl) ne remonte que les jobs avec expiresAt non nul, posé uniquement par ExportJob.markCompleted [#integrations/183b61942b485193-1] [#23f40870088204f8-1] `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/ExportJobRepositoryJpaImpl.java:85-92`.

## 4. Structure {#structure}

#### backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| AsyncExportRunner.run | Le job trouvé par findDomainById est passé à RUNNING par markRunning puis sauvegardé avant la génération. (partiel) | L62-68 | [#5686ec4dee42298d-3] |
| AsyncExportRunner.run | Lorsque l'assemblage, le rendu et le stockage réussissent, le job passe de RUNNING à COMPLETED avec la référence de stockage et une expiration à 24 heures. (partiel) | L70-79 | [#batch/92871d4006ddb92f-2] |
| AsyncExportRunner.run | En cas de RuntimeException pendant la génération, le job passe de RUNNING à FAILED avec le code borné GENERATION_ERROR, et l'exception n'est pas propagée. (partiel) | L80-85 | [#batch/92871d4006ddb92f-3] |
#### backend:src/main/java/com/matimeline/eventmanager/domain/models/export/ExportJob.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| ExportJob.markRunning | markRunning passe le statut à RUNNING, sans vérifier le statut précédent. (partiel) | L48-50 | [#79d4aa70838aab63-1] |
| ExportJob.markCompleted | markCompleted passe le statut à COMPLETED et renseigne storageRef, completedAt et expiresAt. (partiel) | L52-57 | [#99122a29b71383fb-1] |
| ExportJob.markFailed | markFailed passe le statut à FAILED et renseigne errorCode. (partiel) | L59-62 | [#64e186046ab03d57-1] |
#### backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ExportController.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| ExportController.exportInline | Le contrôleur est exposé sous /api/export, et GET /api/export avec le paramètre format renvoie l'export en réponse inline. | L45-66 | [#319b045aa097c00f-1] |
| ExportController.exportInline | GET /api/export parse le paramètre format et renvoie le fichier rendu inline, avec 401 si aucun caller n'est résolu. | L66-73 | [#integrations/a1af8840ed91bbb5-1] |

## 5. Endpoints et écrans {#surface}

- Le point d'entrée HTTP est `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ExportController.java:45-66`, exposé sous /api/export, avec GET en réponse inline [#319b045aa097c00f-1]. Aucun fait du lot ne désigne de dossier front.
- Un export passe par deux chemins de service distincts : exportInline rend directement un format synchrone, submitAsync crée un job PENDING pour un format asynchrone [#23f4df0fb15daa38-1] [#3eab0f691637f6a9-1].
- POST /api/export renvoie 202 avec la réponse du job, qui peut contenir l'URL de téléchargement, et déclenche le traitement après la persistance du job, détail dans `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportServiceImpl.java:76-87` [#071643b5944b880b-1] [#integrations/1df5c599c86dd243-1] [#771720b2508a4345-1].
- Les quatre endpoints (inline, soumission, statut, téléchargement) répondent 401 quand CallerResolver ne fournit aucun utilisateur, voir `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ExportController.java:67-70` [#c86feeadc072b9fe-1].
- GET /api/export/job/{jobId} répond 404 pour un job absent comme pour un job d'un autre utilisateur, sans distinguer les deux cas [#542c65ac19d97770-1] [#integrations/477aa0cd75160647-1].
- Dans la recherche par id et propriétaire, le filtre est posé en SQL et un job étranger n'est pas chargé par cette méthode, mais la recherche par id seul charge tout job [#integrations/d0d4c3b6873c2877-1].
- Le téléchargement exige un token vérifié dont jobId et ownerId correspondent au job et à l'appelant, sinon 404 (`backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ExportController.java:118-124`) [#integrations/1953bae609178bc1-1].
- Le token de téléchargement est un JWT HS256 de sujet jobId, avec les claims uid et typ export-download, qui expire à l'expiration du job (`backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/ExportTokenService.java:94-103`) [#41542a3ee2b2eb0f-1].
- Le traitement de fond fait passer le job à RUNNING puis COMPLETED ou FAILED, et stocke le fichier via le StoragePort qualifié exportStorage (`backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:59-86`) [#5686ec4dee42298d-1] [#81c3e02dc7f7691e-1].
- Le format d'un export est résolu par le premier ExportRenderer dont supports est vrai, donc l'ordre des renderers compte (`backend:src/main/java/com/matimeline/eventmanager/application/services/ExportRendererRegistry.java:28-38`) [#08bf3e5134168e9b-1].
- La recherche des jobs expirés ne retient que ceux dont expiresAt est non nul et dépassé, un job sans expiration n'est donc jamais purgé par ce critère (`backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/ExportJobRepositoryJpaImpl.java:84-98`) [#23f40870088204f8-1].

## 6. Fichiers critiques {#files}

Fichiers du pool au poids le plus élevé (11 sur 35), le poids étant la somme des scores de spécificité de leurs faits. Liste complète : annexe.

| Fichier | Faits | Sortes dominantes |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AvatarServiceImpl.java` | 22 | convention 6, business_rule 4, validation 4 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ExportController.java` | 13 | endpoint 6, role_check 3, suspicious 2 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java` | 12 | convention 5, state_transition 3, business_rule 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportServiceImpl.java` | 15 | convention 5, other 3, service_method 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/ExportTokenService.java` | 16 | other 7, business_rule 4, config 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/LocalStorageAdapter.java` | 11 | validation 4, convention 2, other 2 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/export/ExportJob.java` | 9 | convention 4, state_transition 3, business_rule 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/ExportJobEntity.java` | 11 | entity 7, convention 3, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportPurgeScheduler.java` | 6 | business_rule 3, batch_job 1, convention 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/MarkdownExportRenderer.java` | 7 | business_rule 3, other 2, convention 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/config/StorageConfig.java` | 7 | convention 4, config 3 |

## 7. Relations avec d'autres packs {#relations}

Packs liés par des faits repris, des faits équivalents écartés à la déduplication ou le catalogue.

| Pack | Faits repris | Faits équivalents | Catalogue |
|---|---|---|---|
| integrations | 26 | 20 |  |
| backend-core | 36 | 9 |  |
| batch | 6 | 7 |  |
| authorization | 1 | 5 |  |

## 8. Tests attendus {#tests}

- Les tests fixent que la purge supprime le fichier et la ligne d'un job COMPLETED expiré [#b1133c4f22973caa-1] et laisse intact un job non expiré [#db8c6b4bd7c1bc1e-1].
- Les tests fixent que markCompleted garde completedAt tel que fourni, sans le déduire de expiresAt moins 24 heures [#542eb1c1541ea9af-1]. Le test part de la fabrique pending [#backend-core/16b553bae5d184fe-2].
- Les tests fixent que les stockages avatar et export sont deux beans distincts et qu'un export s'écrit sous export-path [#eb9cd80429fb3f30-1]. Un export-path absent fait échouer le démarrage [#9d07ba752a943c26-1].
- Les tests fixent qu'un avatar de plus de 5 Mo est rejeté avant le contrôle des magic bytes [#588e1e3917aa9900-1]. Un fichier vide ou non image est aussi rejeté sans appel à store [#8938e9fffd7bf429-1] [#b282546a26cdd2d8-1].
- Les tests fixent que le format d'avatar vient des magic bytes, avec les extensions jpg, png et webp [#9c04cddd4bfe931b-1] [#737c3305c41c4b4a-1] [#e0264cc270531712-1].
- Les tests fixent que remplacer un avatar supprime l'ancien fichier [#27f1b93952bb319a-1], que deleteAvatar remet la référence à null [#83bbcce0a761f327-1] et ne fait rien sans avatar [#597c64719d35ee57-1].
- Les tests fixent que getAvatar lève AvatarNotFoundException sans référence ou sans fichier [#8142833c9904614b-1] [#4da7d9df67898b83-1], et dérive le type de contenu de la référence [#07f0b35b07e5d67c-1].
- Les noms de test suivent le motif methode_comportement_condition [#backend-core/16b553bae5d184fe-1] et les assertions portent un message d'échec en français [#backend-core/16b553bae5d184fe-3].

## 9. Questions ouvertes {#questions}

- La purge est-elle sûre si un job échoue ? Le try/catch par job est dans une méthode transactionnelle et le code ne traite pas l'état de la transaction après une exception capturée, voir `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportPurgeScheduler.java:61-79` [#bb8b6ba05aa82340-1].

## 10. Alertes {#alerts}

- Dans `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:67-84`, la javadoc dit que run ne propage aucune exception, mais seule RuntimeException est capturée et markRunning ainsi que save sont avant le try [#5686ec4dee42298d-2]. Une erreur à ces deux appels ou une exception non RuntimeException sort de run, donc ne pas supposer que le job passe en échec de lui-même, et placer ces appels sous le try si on veut tenir la promesse.
- Le token de téléchargement est signé avec l'expiration du job, alors que la javadoc de `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ExportController.java:106-148` annonce 24h . La durée de validité suit donc expiresAt du job [#a01408ee42f6a4d7-2] [#integrations/f4d2f5c000695439-1]
- Dans `backend:src/main/java/com/matimeline/eventmanager/application/services/AvatarServiceImpl.java:90-100`, le fichier est stocké avant la sauvegarde du User et rien ne le nettoie si la sauvegarde échoue [#53c5a2e3b939148a-3]. Un échec laisse un fichier orphelin dans le stockage, donc ajouter un nettoyage si on touche à cet enchaînement.
- Le message d'erreur de `backend:src/main/java/com/matimeline/eventmanager/application/services/AvatarServiceImpl.java:71-73` écrit 5 Mo en dur alors que la limite vient de app.storage.avatar-max-bytes [#53c5a2e3b939148a-1]. Changer la propriété laisse un message faux, donc dériver la valeur du message de la configuration.
- Les noms et descriptions de catégorie saisis par l'utilisateur sont insérés sans échappement dans `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/MarkdownExportRenderer.java:65-70` [#6ba3206513155819-1]. Un caractère spécial dans une catégorie altère le Markdown exporté, donc échapper ces champs avant d'ajouter un nouveau rendu.
- Selon le commentaire de `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/ExportTokenService.java:128-134`, le catch de verify est volontairement RuntimeException pour éviter une NullPointerException sur un token signé sans claim sub ou uid ⇒ Ne pas restreindre ce catch à JwtException sans traiter ce cas [#ac160ab52e306a11-2]

## 11. Couverture {#coverage}

- Fichiers du pack : 35 ; avec au moins un fait en base : 35 ; sans fait après remise en file : 0.
- Faits en base : 196, repris d'autres packs : +110, hors périmètre : -0, doublons écartés à la déduplication : -70, soit 236 dans le pool.
- Faits du pool venus d'un autre pack : 69 (par pack : section Relations).
- Destination des 236 faits du pool : Lexique 8 ; Règles 42 ; Endpoints et écrans 26 ; Tests attendus 22 ; Alertes / Questions ouvertes 21 ; annexe seule 77 ; écartés (sorte `other` ou inconnue) 40.
- Base : sha256 f2b295f2c315…, générée le 2026-12-07.
