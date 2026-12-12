---
pack: batch
kind: transversal
name: Tâches planifiées et asynchrones
generated_at: 2026-12-07T10:05:56Z
generator: synth/1
base_sha256: 17826bf8acc52c37dfb01b5ad2f165427256ec208c3f11980148d9f15cb17f81
facts_in_base: 31
facts_in_pool: 31
facts_cited: 23
sections: batch.sections.json
details: [batch.details.md]
lang: fr
curated_at: 2026-12-08T08:54:48Z
curation: batch.curation.json
---
## 1. Quand activer {#activate}

Ce pack s'active quand la demande ou le code touche l'un de ces éléments.

- Mots-clés : batch, scheduler, scheduled, cron, purge, async
- Chemins : `^backend:src/.*/(PasswordResetTokenPurgeScheduler|ExportPurgeScheduler|SchedulingConfig|AsyncConfig|AsyncExportRunner)[^/]*\.java$`

## 2. Lexique {#lexicon}

Aucun fait de la base ne relève de cette section.

## 3. Règles du motif {#rules}

### Export asynchrone
- Le job d'export passe de RUNNING à COMPLETED avec une expiration à 24 heures si assemblage, rendu et stockage réussissent. [#92871d4006ddb92f-2] [#44dd721f941d7c5b-1]
- Toute RuntimeException pendant la génération met le job en FAILED avec le code GENERATION_ERROR et n'est pas propagée. [#92871d4006ddb92f-3]
### Purges planifiées
- La purge des exports expirés tourne en fixedDelay, par défaut toutes les 3600000 ms avec un premier passage à 300000 ms. [#975432c3f0e38e69-1] [#2bdf2db83a151dc3-1]
- Le fichier d'un job expiré est supprimé avant sa ligne, chaque job a son try/catch et un échec est retenté au tick suivant. [#5715b77c36e0dbb9-2] [#d40ee25765e10173-1]
- La purge des tokens de reset tourne par défaut toutes les 86400000 ms et supprime les tokens consommés ou expirés au-delà de la rétention (24 h par défaut). [#99a2df300c170ed7-1] [#7c0346410c8ee205-1] [#69a4d4a588e40595-1]
### Mot de passe oublié
- requestReset est async sur un executor de 2 à 4 threads (file de 100), et un email inconnu donne un retour silencieux, selon la javadoc pour une réponse indistinguable. [#eeb34aa142262593-2] [#c856ebdf3b1791e2-1] [#eda0213cb31236d8-1] [#dee487f1a42e30d1-3]
- Toute RuntimeException de cette tâche est journalisée par nom de type, sans propagation. [#dee487f1a42e30d1-2]

## 4. Structure {#structure}

#### backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| AsyncExportRunner.run | Lorsque l'assemblage, le rendu et le stockage réussissent, le job passe de RUNNING à COMPLETED avec la référence de stockage et une expiration à 24 heures. (partiel) | L70-79 | [#92871d4006ddb92f-2] |
| AsyncExportRunner.run | En cas de RuntimeException pendant la génération, le job passe de RUNNING à FAILED avec le code borné GENERATION_ERROR, et l'exception n'est pas propagée. (partiel) | L80-85 | [#92871d4006ddb92f-3] |

## 5. Mise en œuvre par domaine {#surface}

Aucun fait de la base ne relève de cette section.

## 6. Fichiers critiques {#files}

Fichiers du pool au poids le plus élevé (7 sur 9), le poids étant la somme des scores de spécificité de leurs faits. Liste complète : annexe.

| Fichier | Faits | Sortes dominantes |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java` | 5 | convention 2, state_transition 2, config 1 |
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
| export | 13 | 13 | oui |
| user | 12 | 8 | oui |
| backend-core | 6 | 0 |  |

- Faits du pool par pack d'origine : export 13, user 12, backend-core 6

## 8. Tests attendus {#tests}

- Les tests fixent que la purge des exports supprime le fichier via exportStorage et la ligne d'un job COMPLETED expiré [#815e9e20772d0aa5-1] [#976217c793029b36-1], voir `backend:src/test/java/com/matimeline/eventmanager/application/services/ExportPurgeSchedulerIntegrationTest.java:93-106`.
- Les tests fixent qu'un job COMPLETED non expiré garde son fichier et sa ligne [#4d438c4f5ca95c37-1], et qu'un job expiré dont le fichier est déjà absent est purgé sans exception [#3e2957bcbbbe0496-1].
- Les tests fixent que la purge des tokens de réinitialisation supprime un token consommé et un token expiré depuis 48 heures, et garde un token valide et un token expiré depuis 30 minutes [#1ffca7439a8f14e1-1], voir `backend:src/test/java/com/matimeline/eventmanager/application/services/PasswordResetTokenPurgeSchedulerIntegrationTest.java:88-116`.
- Le test async fixe que requestReset appelé via le proxy revient en moins de 4000 ms alors que l'envoi d'email est bloqué 5 secondes, puis que l'envoi et la création du token ont bien lieu [#0457acca23533817-1], voir `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ForgotPasswordAsyncTest.java:87-113`.
- Selon la javadoc du test de purge des tokens, il garde les propriétés par défaut (rétention 24h, sans override) pour partager le contexte SpringBootTest commun [#0ef78d8bbde88b98-1].

## 9. Questions ouvertes {#questions}

Aucun fait de la base ne relève de cette section.

## 10. Alertes {#alerts}

- Le test `forgotPassword_unknownEmail_returns200_noEmailSent_throwsNothing` annonce qu'aucun email n'est envoyé, mais il ne vérifie que le statut 200 et l'absence d'exception [#9c0729d39059d8b1-1]. Un changement qui enverrait un email pour une adresse inconnue passerait ce test, donc il faut ajouter la vérification d'absence d'appel à `emailService` dans `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ForgotPasswordAsyncTest.java:119-132` avant de s'y fier.

## 11. Couverture {#coverage}

- Fichiers du pack : 9 ; avec au moins un fait en base : 9 ; sans fait après remise en file : 0.
- Faits en base : 31, repris d'autres packs : +0, hors périmètre : -0, doublons écartés à la déduplication : -0, soit 31 dans le pool.
- Faits du pool venus d'un autre pack : 31 (par pack : section Relations).
- Destination des 31 faits du pool : Règles du motif 22 ; Tests attendus 7 ; Alertes / Questions ouvertes 2 ; annexe seule 0 ; écartés (sorte `other` ou inconnue) 0.
- Passe transversale : scope 9 fichiers, tous lus.
- Base : sha256 17826bf8acc5…, générée le 2026-12-07.
