---
pack: batch
kind: transversal
name: Tâches planifiées et asynchrones
generated_at: 2026-12-16T10:00:00Z
generator: synth/1
base_sha256: fc7cb6691d0a414c04da87cba36d3f8372d02f78ec44a0faad148a9438448ef6
facts_in_base: 44
facts_in_pool: 43
facts_cited: 29
sections: batch.sections.json
details: [batch.details.md]
lang: fr
curated_at: 2026-12-16T10:00:00Z
curation: batch.curation.json
---
## 1. Quand activer {#activate}

Ce pack s'active quand la demande ou le code touche l'un de ces éléments.

- Mots-clés : batch, scheduler, scheduled, cron, purge, async
- Chemins : `^backend:src/.*/(PasswordResetTokenPurgeScheduler|ExportPurgeScheduler|SchedulingConfig|AsyncConfig|AsyncExportRunner)[^/]*\.java$`

## 2. Lexique {#lexicon}

Aucun fait de la base ne relève de cette section.

## 3. Règles du motif {#rules}

### Invariants
- Les tâches planifiées partagent un seul scheduler mono-thread, sans TaskScheduler personnalisé, selon la javadoc. [#00195f9f0d4bce64-2] [#00195f9f0d4bce64-1]
### Export asynchrone
- Au-delà de app.export.max-events (100000 par défaut), contrôlé avant chargement puis après assemblage, le job passe FAILED avec ERROR_EXPORT_TOO_LARGE. [#fe4570ec31b765f6-1] [#67c4bf6121631349-1] [#92871d4006ddb92f-3] [#c1f581b881352ff5-1]
- Si le stockage réussit, le job passe de RUNNING à COMPLETED avec une expiration à 24 heures. [#92871d4006ddb92f-4] [#44dd721f941d7c5b-1]
### Purges planifiées
- La purge des exports expirés tourne en fixedDelay (1 h par défaut, premier passage après 5 min) et supprime le fichier avant la ligne du job. [#975432c3f0e38e69-1] [#2bdf2db83a151dc3-1] [#5715b77c36e0dbb9-2]
- Un échec sur un job expiré est journalisé sans interrompre les autres, et le job est retenté au tick suivant. [#d40ee25765e10173-1]
- La purge des tokens de reset tourne toutes les 24 h et supprime les tokens consommés ou expirés depuis plus de app.password-reset.purge.retention-hours (24 par défaut). [#99a2df300c170ed7-1] [#7c0346410c8ee205-1] [#69a4d4a588e40595-1]
### Réinitialisation de mot de passe
- requestReset est @Async sur passwordResetExecutor (2 à 4 threads, file de 100, sans handler de rejet explicite), pour une réponse indistinguable selon la javadoc. [#eeb34aa142262593-2] [#c856ebdf3b1791e2-1] [#dee487f1a42e30d1-3]
- Un email inconnu provoque un retour silencieux, et toute RuntimeException est journalisée par son seul type sans propagation. [#eda0213cb31236d8-1] [#dee487f1a42e30d1-2]

## 4. Structure {#structure}

#### backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| AsyncExportRunner.run | Lorsque le stockage réussit, le job passe de RUNNING à COMPLETED via markCompleted avec la référence de stockage et une expiration à 24 heures. (partiel) | L94-95 | [#92871d4006ddb92f-4] |
| AsyncExportRunner.run | Toute RuntimeException ou Error levée dans le bloc try fait passer le job à FAILED via markFailed avec le code ERROR_GENERATION. (partiel) | L97-100 | [#92871d4006ddb92f-5] |
| AsyncExportRunner.failTooLarge | failTooLarge fait passer le job à FAILED via markFailed avec le code ERROR_EXPORT_TOO_LARGE, puis le sauvegarde. (partiel) | L108-110 | [#c1f581b881352ff5-1] |

## 5. Mise en œuvre par domaine {#surface}

Aucun fait de la base ne relève de cette section.

## 6. Fichiers critiques {#files}

Fichiers du pool au poids le plus élevé (7 sur 9), le poids étant la somme des scores de spécificité de leurs faits. Liste complète : annexe.

| Fichier | Faits | Sortes dominantes |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java` | 17 | convention 4, config 3, other 3 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportPurgeScheduler.java` | 4 | convention 2, batch_job 1, business_rule 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/PasswordResetTokenPurgeScheduler.java` | 4 | batch_job 1, business_rule 1, config 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/config/AsyncConfig.java` | 4 | config 2, convention 1, suspicious 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/PasswordResetServiceImpl.java` | 4 | convention 3, business_rule 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ForgotPasswordAsyncTest.java` | 2 | suspicious 1, test_case 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/config/SchedulingConfig.java` | 2 | config 1, convention 1 |

## 7. Relations avec d'autres packs {#relations}

Packs liés par des faits repris, des faits équivalents écartés à la déduplication ou le catalogue.

| Pack | Faits repris | Faits équivalents | Catalogue |
|---|---|---|---|
| export | 25 | 21 | oui |
| user | 12 | 8 | oui |
| backend-core | 6 | 0 |  |

- Faits du pool par pack d'origine : export 25, user 12, backend-core 6

## 8. Tests attendus {#tests}

- Les tests fixent que la purge des exports supprime le fichier via exportStorage et la ligne d'un job COMPLETED expiré, et laisse intact un job COMPLETED non expiré (`backend:src/test/java/com/matimeline/eventmanager/application/services/ExportPurgeSchedulerIntegrationTest.java:93-118`). [#976217c793029b36-1] [#4d438c4f5ca95c37-1]
- Les tests fixent que la purge d'un job expiré dont le fichier est déjà absent réussit sans exception et supprime quand même la ligne, donc la suppression du fichier doit rester idempotente. [#3e2957bcbbbe0496-1]
- Les tests fixent que la purge des tokens de réinitialisation supprime un token consommé et un token expiré depuis 48 heures, et conserve un token valide et un token expiré depuis 30 minutes (`backend:src/test/java/com/matimeline/eventmanager/application/services/PasswordResetTokenPurgeSchedulerIntegrationTest.java:88-116`). [#1ffca7439a8f14e1-1]
- Les tests fixent que requestReset répond en moins de 4000 ms alors que l'envoi d'email est bloqué 5 secondes, puis que l'envoi et la création du token ont lieu en asynchrone. L'appel doit passer par le proxy Spring (`backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ForgotPasswordAsyncTest.java:87-113`). [#0457acca23533817-1]
- Le test de purge des exports neutralise le tick planifié en portant les délais initial et d'intervalle à 3600000 ms, pour que seul l'appel explicite de purgeExpired agisse (`backend:src/test/java/com/matimeline/eventmanager/application/services/ExportPurgeSchedulerIntegrationTest.java:43-47`). [#815e9e20772d0aa5-1]

## 9. Questions ouvertes {#questions}

Aucun fait de la base ne relève de cette section.

## 10. Alertes {#alerts}

- Dans `run`, le passage à RUNNING et sa sauvegarde sont hors du bloc try, donc une exception levée là n'est pas rattrapée par le catch qui marque le job FAILED [#91bb3f53baeaffaa-2]. Pour qui modifie, un échec à cet endroit ne produit pas de statut FAILED, la consigne est de garder ce code hors du try seulement si c'est voulu, sinon de l'y inclure (`backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:71-74`).
- Le test `forgotPassword_unknownEmail_returns200_noEmailSent_throwsNothing` annonce qu'aucun email n'est envoyé, mais il ne vérifie que le statut 200 et l'absence d'exception [#9c0729d39059d8b1-1]. Pour qui modifie, une régression qui enverrait un email ne le ferait pas échouer, la consigne est d'ajouter la vérification d'absence d'appel à emailService (`backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ForgotPasswordAsyncTest.java:119-132`).

## 11. Couverture {#coverage}

- Fichiers du pack : 9 ; avec au moins un fait en base : 9 ; sans fait après remise en file : 0.
- Faits en base : 44, repris d'autres packs : +0, hors périmètre : -0, doublons écartés à la déduplication : -1, soit 43 dans le pool.
- Faits du pool venus d'un autre pack : 43 (par pack : section Relations).
- Destination des 43 faits du pool : Règles du motif 29 ; Tests attendus 7 ; Alertes / Questions ouvertes 4 ; annexe seule 0 ; écartés (sorte `other` ou inconnue) 3.
- Passe transversale : scope 9 fichiers, tous lus.
- Base : sha256 fc7cb6691d0a…, générée le 2026-12-12.
