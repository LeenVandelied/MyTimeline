---
pack: export
kind: domain
name: Export de données
generated_at: 2026-12-16T11:30:00+01:00
generator: synth/1
base_sha256: 4793f70166398f1abaf181cf77402bfeaf783827a0341d2aa5cc6585e7d07885
facts_in_base: 232
facts_in_pool: 330
facts_cited: 69
sections: export.sections.json
details: [export.details.md]
lang: fr
curated_at: 2026-12-16T10:00:00Z
curation: export.curation.json
---
## 1. Quand activer {#activate}

Ce pack s'active quand la demande ou le code touche l'un de ces éléments.

- Mots-clés : export, exportjob, zip, csv, markdown, téléchargement
- Routes : `/api/export`
- Entités : ExportJobEntity

## 2. Lexique {#lexicon}

| Terme | Sens dans ce projet | Faits |
|---|---|---|
| ownerId / userId | Le même propriétaire de l'export, nommé ownerId dans le modèle métier et userId dans l'entité (colonne user_id, non nulle, sans association @ManyToOne). | [#b99866367a7951cd-1] [#997ec849433df630-1] |
| ExportJob / ExportJobEntity | Deux représentations de la même tâche d'export, le modèle métier sans framework et l'entité JPA mappée sur la table export_jobs. | [#b99866367a7951cd-1] [#fc63aac0048954d1-1] |
| format / status | Deux colonnes texte non nulles de longueur 16 dans l'entité, stockées comme des chaînes et non comme des types dédiés. | [#87e3a056e37071cf-1] |
| errorCode | Code d'erreur facultatif de l'export, limité à 64 caractères. | [#e507314132deba19-1] |
| completedAt / expiresAt | Dates facultatives de fin et d'expiration de l'export, alors que createdAt est obligatoire. | [#81419955ed1da561-1] |
| Égalité d'entité | Deux ExportJobEntity sont égales seulement si leur id est non nul et identique, le hashCode étant celui de la classe. | [#17e8d24e13b59e81-1] |

## 3. Règles {#rules}

### Génération asynchrone
- Un export est refusé si le nombre d'événements compté ou chargé dépasse maxEvents, et le job passe à FAILED avec EXPORT_TOO_LARGE. [#5686ec4dee42298d-5] [#3022eecb67051870-2] [#batch/c1f581b881352ff5-1]
- Toute RuntimeException ou Error pendant la génération passe le job à FAILED, et seule une Error est relancée. [#batch/92871d4006ddb92f-5] [#5686ec4dee42298d-6]
- Le fichier expire 24 heures après la complétion. [#batch/92871d4006ddb92f-4]
- Un job introuvable est abandonné avec un avertissement, sans changement d'état. [#5686ec4dee42298d-2]
### Formats et téléchargement
- JSON et MARKDOWN sont synchrones, ZIP et CSV asynchrones, et un format soumis dans le mauvais mode lève ExportFormatNotSupportedException. [#4bd95503fc046d97-1] [#23f4df0fb15daa38-2] [#3eab0f691637f6a9-2]
- Un téléchargement n'est servi que si le job est COMPLETED, avec un fichier, avant son expiration. [#916a992fa5c873bb-1] [#78b030e5b637f431-3]
- Seuls EXPORT_TOO_LARGE et GENERATION_ERROR sont exposés comme codes d'erreur publics, les autres donnent null. [#321e9349f94df66d-1] [#0fc0274d305ddda5-1]
### Jeton de téléchargement
- Le secret de signature doit être du Base64 standard d'au moins 32 octets, sinon le démarrage échoue. [#14dc8c12f2d89795-1]
- Un jeton est rejeté si la signature, l'expiration (Clock injecté) ou le claim typ export-download est invalide. [#f823965740137381-1] [#1a5dc55516cc4fdf-1]
### Purge et stockage
- La purge supprime le fichier puis la ligne, et un job en erreur est retenté au tick suivant. [#450d17525574aab3-2] [#450d17525574aab3-3]
- Les cellules CSV commençant par une formule reçoivent une apostrophe en préfixe. [#83fd00ed9710ea05-2]
### Vérifié dans le code
- LocalStorageAdapter.storeStreaming écrit dans reference+".part", fait un ATOMIC_MOVE et supprime le temporaire en finally : pas de fichier final partiel si ContentWriter échoue [#backend-core/2e7865a1e5427c6c-2] [#1408db43e14d2e23-1] [#integrations/21f8db5b50957ec3-1] `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/LocalStorageAdapter.java:67-84`.

## 4. Structure {#structure}

#### backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| AsyncExportRunner.run | Le job trouvé par findDomainById est passé à RUNNING par markRunning puis sauvegardé avant la génération. (partiel) | L66 | [#5686ec4dee42298d-3] |
| AsyncExportRunner.run | Lorsque le stockage réussit, le job passe de RUNNING à COMPLETED via markCompleted avec la référence de stockage et une expiration à 24 heures. (partiel) | L94-95 | [#batch/92871d4006ddb92f-4] |
| AsyncExportRunner.run | Toute RuntimeException ou Error levée dans le bloc try fait passer le job à FAILED via markFailed avec le code ERROR_GENERATION. (partiel) | L97-100 | [#batch/92871d4006ddb92f-5] |
| AsyncExportRunner.failTooLarge | failTooLarge fait passer le job à FAILED via markFailed avec le code ERROR_EXPORT_TOO_LARGE, puis le sauvegarde. (partiel) | L108-110 | [#batch/c1f581b881352ff5-1] |
#### backend:src/main/java/com/matimeline/eventmanager/domain/models/export/ExportJob.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| ExportJob.markRunning | markRunning passe le statut à RUNNING, sans vérifier le statut précédent. (partiel) | L55 | [#79d4aa70838aab63-1] |
| ExportJob.markCompleted | markCompleted passe le statut à COMPLETED et renseigne storageRef, completedAt et expiresAt. (partiel) | L59 | [#99122a29b71383fb-1] |
| ExportJob.markFailed | markFailed passe le statut à FAILED et renseigne errorCode. (partiel) | L66 | [#64e186046ab03d57-1] |
#### backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ExportController.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| ExportController.exportInline | Le contrôleur est exposé sous /api/export, et GET /api/export avec le paramètre format renvoie l'export en réponse inline. | L45-66 | [#319b045aa097c00f-1] |
| ExportController.exportInline | GET /api/export parse le paramètre format et renvoie le fichier rendu inline, avec 401 si aucun caller n'est résolu. | L66-73 | [#integrations/a1af8840ed91bbb5-1] |

## 5. Endpoints et écrans {#surface}

- Le contrôleur d'export est exposé sous /api/export, avec un GET pour le rendu inline et un POST pour le job asynchrone, voir `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ExportController.java:45-102`. [#319b045aa097c00f-1] [#071643b5944b880b-1]
- Tous les endpoints du contrôleur (inline, soumission, statut, téléchargement) renvoient 401 quand CallerResolver ne fournit aucun utilisateur. [#c86feeadc072b9fe-1]
- Le statut d'un job renvoie 404 si le job est absent ou appartient à un autre utilisateur, et le filtre par propriétaire est fait en SQL, jamais après lecture. [#542c65ac19d97770-1] [#integrations/d0d4c3b6873c2877-1]
- Le téléchargement exige un token vérifié dont jobId et ownerId correspondent au job et au caller, sinon 404. [#integrations/1953bae609178bc1-1]
- Le token de téléchargement est un JWT HS256 dont le sujet est le jobId, avec les claims uid et typ export-download, qui expire à expiresAt du job. [#41542a3ee2b2eb0f-1]
- Le POST répond 202 avec le job, que submitAsync a persisté en PENDING avant de déclencher AsyncExportRunner.run avec son id. [#071643b5944b880b-1] [#3eab0f691637f6a9-1] [#771720b2508a4345-1]
- Le runner passe le job à RUNNING, génère le fichier, puis le marque COMPLETED ou FAILED, hors de la requête HTTP. [#5686ec4dee42298d-1]
- Le GET inline ne sert que les formats synchrones, et le rendu vient du premier ExportRenderer dont supports(format) est vrai. [#23f4df0fb15daa38-1] [#08bf3e5134168e9b-1]
- Une écriture impossible dans le stockage local lève une UncheckedIOException au message stockage indisponible, et load renvoie un Optional vide si le fichier est absent. [#integrations/b7c7165d3a6fcdda-1] [#integrations/2dff3849dfa0b56d-1]
- findExpired ne retient que les jobs dont expiresAt est non nul et antérieur à now. [#23f40870088204f8-1]

## 6. Fichiers critiques {#files}

Fichiers du pool au poids le plus élevé (11 sur 36), le poids étant la somme des scores de spécificité de leurs faits. Liste complète : annexe.

| Fichier | Faits | Sortes dominantes |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java` | 27 | convention 12, business_rule 5, state_transition 4 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AvatarServiceImpl.java` | 22 | convention 6, business_rule 4, validation 4 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/LocalStorageAdapter.java` | 22 | convention 10, validation 4, business_rule 2 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/export/ExportJob.java` | 15 | convention 7, business_rule 4, state_transition 3 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ExportController.java` | 13 | endpoint 6, role_check 3, suspicious 2 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportServiceImpl.java` | 15 | convention 5, other 3, service_method 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/CsvExportRenderer.java` | 20 | convention 9, other 8, business_rule 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/ExportTokenService.java` | 16 | other 7, business_rule 4, config 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/ZipExportRenderer.java` | 13 | convention 8, other 4, suspicious 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/ExportJobEntity.java` | 11 | entity 7, convention 3, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/StoragePort.java` | 11 | convention 6, service_method 3, business_rule 1 |

## 7. Relations avec d'autres packs {#relations}

Packs liés par des faits repris, des faits équivalents écartés à la déduplication ou le catalogue.

| Pack | Faits repris | Faits équivalents | Catalogue |
|---|---|---|---|
| backend-core | 89 | 18 |  |
| integrations | 38 | 27 |  |
| batch | 10 | 16 |  |
| authorization | 1 | 5 |  |

## 8. Tests attendus {#tests}

- Les tests fixent qu'une IOException pendant l'écriture donne FAILED avec GENERATION_ERROR et ne laisse aucun fichier dans le stockage [#633289af8025ac5a-1].
- Les tests fixent que getPublicErrorCode n'expose que les codes en liste blanche (null sinon) et que markCompleted garde completedAt tel que fourni [#290b3c692432c626-1] [#542eb1c1541ea9af-1].
- Les tests fixent que les stockages avatar et export sont deux beans distincts, et que l'absence de app.storage.export-path fait échouer le démarrage [#eb9cd80429fb3f30-1] [#9d07ba752a943c26-1].
- Le test du worker instancie le runner à la main avec des mocks, une horloge Clock.fixed et une capture de chaque save du job [#backend-core/4580355a31887c2f-1] [#backend-core/30e8c1a8ee6efe53-1] [#backend-core/30e8c1a8ee6efe53-2].
- Le test de nettoyage utilise un LocalStorageAdapter réel sur un @TempDir, et le test d'intégration de purge neutralise le tick @Scheduled par des délais de 3600000 ms [#backend-core/36a4f66db60f3852-1] [#batch/815e9e20772d0aa5-1].

## 9. Questions ouvertes {#questions}

- La purge capture-t-elle correctement les échecs par job dans une méthode transactionnelle ? Le try/catch par job est dans une méthode @Transactional et le code ne traite pas l'état de la transaction après une exception capturée. [#bb8b6ba05aa82340-1]

## 10. Alertes {#alerts}

- Le passage du job à RUNNING et sa sauvegarde sont hors du try de `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:71-74`, donc une exception à cet endroit n'est pas marquée FAILED par le catch. Ne comptez pas sur ce catch pour couvrir ces deux lignes, et déplacez-les dans le try si le statut FAILED est attendu. [#batch/91bb3f53baeaffaa-2]
- Le token de téléchargement est signé avec job.getExpiresAt() comme expiration, alors que les javadocs annoncent une capacité de 24h. Changer expiresAt change donc la validité des liens, il faut se fier au code et corriger la javadoc. [#a01408ee42f6a4d7-2] [#integrations/f4d2f5c000695439-1]
- Dans uploadAvatar, le nouveau fichier est stocké avant la sauvegarde du User, sans nettoyage si la sauvegarde échoue. Un échec laisse un fichier orphelin, il faut supprimer la référence stockée dans le chemin d'erreur si vous touchez à cet ordre. [#53c5a2e3b939148a-3]
- Le message d'erreur d'avatar annonce « max 5 Mo » en dur, alors que la limite vient de app.storage.avatar-max-bytes. Si la propriété change, le message devient faux, il faut le dériver de la configuration. [#53c5a2e3b939148a-1]
- Les noms et descriptions de catégorie saisis par l'utilisateur sont insérés dans le Markdown sans échappement. Un contenu avec des caractères spéciaux altère l'export, il faut échapper ces valeurs avant d'ajouter un nouveau champ utilisateur. [#6ba3206513155819-1]
- La javadoc de classe d'ExportServiceImpl dit que chaque demande est journalisée, mais getJob et download n'appellent aucun log. Ne comptez pas sur ces traces pour un audit, il faut les ajouter ou corriger la javadoc. [#78b030e5b637f431-1]
- Contrairement à render(), renderTo() du renderer ZIP laisse propager l'IOException. Les appelants de renderTo doivent la traiter eux-mêmes. [#integrations/dc0e1fd9e7723d09-1]

## 11. Couverture {#coverage}

- Fichiers du pack : 36 ; avec au moins un fait en base : 36 ; sans fait après remise en file : 0.
- Faits en base : 232, repris d'autres packs : +204, hors périmètre : -0, doublons écartés à la déduplication : -106, soit 330 dans le pool.
- Faits du pool venus d'un autre pack : 138 (par pack : section Relations).
- Destination des 330 faits du pool : Lexique 8 ; Règles 50 ; Endpoints et écrans 27 ; Tests attendus 39 ; Alertes / Questions ouvertes 29 ; annexe seule 123 ; écartés (sorte `other` ou inconnue) 54.
- Base : sha256 4793f7016639…, générée le 2026-12-12.
