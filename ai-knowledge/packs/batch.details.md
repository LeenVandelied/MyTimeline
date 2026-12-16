# Annexe : batch

## Index des fichiers {#files-index}

| Fichier | Faits | Sortes |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java` | 17 | convention 4, config 3, other 3 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportPurgeScheduler.java` | 4 | convention 2, batch_job 1, business_rule 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/PasswordResetServiceImpl.java` | 4 | convention 3, business_rule 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/PasswordResetTokenPurgeScheduler.java` | 4 | batch_job 1, business_rule 1, config 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/config/AsyncConfig.java` | 4 | config 2, convention 1, suspicious 1 |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/ExportPurgeSchedulerIntegrationTest.java` | 4 | test_case 4 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/config/SchedulingConfig.java` | 2 | config 1, convention 1 |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/PasswordResetTokenPurgeSchedulerIntegrationTest.java` | 2 | test_case 2 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ForgotPasswordAsyncTest.java` | 2 | suspicious 1, test_case 1 |

## Lignes rétrogradées {#t-demoted_lines}

| Section | Ligne | Motif |
|---|---|---|
| rules | - Selon la javadoc, le worker d'export est un bean distinct du service, car @Async n'agit que sur un appel inter-bean via proxy. [#ce8a59037f3a80e1-1] [#626250add9b61251-1] | deducible |
| rules | - L'executor d'export a 2 à 4 threads, une file de 50 et un CallerRunsPolicy explicite, qui évite selon la javadoc un job PENDING orphelin. [#3a7fe13cb6f4e406-1] [#3a7fe13cb6f4e406-2] | deducible |

## Règles métier {#t-business_rule}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportPurgeScheduler.java:63-64` | Chaque tick récupère les jobs d'export expirés à l'instant courant via findExpired. | [#2bdf2db83a151dc3-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/PasswordResetServiceImpl.java:103-108` | Dans la tâche async, un email absent du repository entraîne un retour immédiat sans création de token ni envoi d'email. | [#eda0213cb31236d8-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/PasswordResetTokenPurgeScheduler.java:73-75` | Le purge supprime les tokens consommés ou expirés avant l'instant courant moins la fenêtre de rétention, via deleteConsumedOrExpiredBefore. | [#7c0346410c8ee205-1] |

## Validations {#t-validation}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:77-79` | Si le nombre d'événements compté en base dépasse maxEvents avant tout chargement, run appelle failTooLarge et s'arrête. | [#67c4bf6121631349-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:83-87` | Après assemblage, un second contrôle compare le total des événements chargés à maxEvents et appelle failTooLarge si le plafond est dépassé. | [#92871d4006ddb92f-3] |

## Traitements batch {#t-batch_job}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportPurgeScheduler.java:59-62` | La purge des exports expirés est planifiée en fixedDelay, avec un intervalle par défaut de 3600000 ms et un premier passage différé par défaut de 300000 ms. | [#975432c3f0e38e69-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/PasswordResetTokenPurgeScheduler.java:70-73` | La purge des tokens de reset est planifiée en fixedDelay, avec un intervalle par défaut de 86400000 ms et un premier passage différé par défaut de 300000 ms, dans une transaction. | [#99a2df300c170ed7-1] |

## Faits suspects {#t-suspicious}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:60-61` | Selon la javadoc, run ne propage aucune exception, alors que le bloc catch relance les Error (lignes 102-103). | [#91bb3f53baeaffaa-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:71-74` | Le passage à RUNNING et sa sauvegarde sont hors du bloc try, donc une exception levée à cet endroit n'est pas capturée par le catch qui marque le job FAILED. | [#91bb3f53baeaffaa-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/config/AsyncConfig.java:31-43` | La javadoc de passwordResetExecutor affirme un rejet par défaut en CallerRunsPolicy à saturation, alors que ce bean ne définit aucun RejectedExecutionHandler. | [#b3a9a5da67f3212a-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ForgotPasswordAsyncTest.java:119-132` | Le nom du test annonce qu'aucun email n'est envoyé, mais le corps ne vérifie pas l'absence d'appel à emailService et n'assertit que le statut 200 et l'absence d'exception. | [#9c0729d39059d8b1-1] |

## Configuration {#t-config}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:35` | La durée de vie du fichier téléchargeable est fixée par la constante DOWNLOAD_TTL_HOURS à 24 heures. | [#44dd721f941d7c5b-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:48` | Le port de stockage injecté dans le worker est le bean nommé exportStorage, sélectionné par @Qualifier. | [#8fa89295a9d4fd6c-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:50` | Le plafond d'événements par export est lu depuis la propriété app.export.max-events, avec une valeur par défaut de 100000. | [#fe4570ec31b765f6-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/PasswordResetTokenPurgeScheduler.java:55-58` | La fenêtre de rétention des tokens expirés est lue depuis app.password-reset.purge.retention-hours, avec une valeur par défaut de 24. | [#69a4d4a588e40595-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/config/AsyncConfig.java:34-43` | L'executor passwordResetExecutor est un ThreadPoolTaskExecutor avec un cœur de 2 threads, un maximum de 4, une file de 100 et le préfixe pwd-reset-, sans handler de rejet explicite. | [#c856ebdf3b1791e2-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/config/AsyncConfig.java:53-62` | L'executor exportExecutor est un ThreadPoolTaskExecutor avec un cœur de 2 threads, un maximum de 4, une file de 50, le préfixe export- et un ThreadPoolExecutor.CallerRunsPolicy explicite. | [#3a7fe13cb6f4e406-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/config/SchedulingConfig.java:17-19` | La classe SchedulingConfig active @EnableScheduling sans déclarer de TaskScheduler personnalisé. | [#00195f9f0d4bce64-1] |

## Conventions {#t-convention}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:26` | Javadoc : Selon la javadoc, le worker est un bean séparé de ExportServiceImpl parce que @Async n'agit que sur un appel inter-bean via proxy, jamais en self-invocation. | [#ce8a59037f3a80e1-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:29-30` | Le worker d'export est une classe annotée @Component, distincte du service d'export ExportServiceImpl. | [#af07bfc1b3cd065b-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:63` | La méthode run est annotée @Async sur l'executor exportExecutor et @Transactional, et s'exécute dans un bean distinct du service d'export. | [#626250add9b61251-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:98-101` | Le worker ne journalise que le nom simple de la classe d'exception et n'enregistre qu'un code d'erreur borné, sans message ni stack trace. | [#626250add9b61251-2] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportPurgeScheduler.java:66-74` | Pour chaque job expiré, le fichier est supprimé via exportStorage avant la ligne du job, le delete du stockage étant idempotent. | [#5715b77c36e0dbb9-2] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportPurgeScheduler.java:75-79` | Chaque job est traité dans son propre try/catch RuntimeException, et l'échec est journalisé avec le seul nom du type d'exception, le job restant à retenter au tick suivant. | [#d40ee25765e10173-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/PasswordResetServiceImpl.java:78-83` | Javadoc : Selon la javadoc, l'exécution async de requestReset sert à rendre la réponse 200 indistinguable entre email connu et email inconnu. | [#dee487f1a42e30d1-3] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/PasswordResetServiceImpl.java:98-100` | La méthode requestReset est annotée @Async sur l'executor passwordResetExecutor et @Transactional. | [#eeb34aa142262593-2] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/PasswordResetServiceImpl.java:127-131` | Toute RuntimeException de la tâche async est capturée et journalisée avec le seul nom du type d'exception, sans propagation. | [#dee487f1a42e30d1-2] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/PasswordResetTokenPurgeScheduler.java:29-30` | Javadoc : Selon la javadoc, un token valide, non consommé et non expiré, n'est jamais supprimé quelle que soit la fenêtre de rétention. | [#ca82cae005b299e2-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/config/AsyncConfig.java:49-51` | Javadoc : Selon la javadoc, le CallerRunsPolicy explicite applique une contre-pression sans perdre de job, là où le rejet par défaut laisserait un job PENDING orphelin. | [#3a7fe13cb6f4e406-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/config/SchedulingConfig.java:14-15` | Javadoc : Selon la javadoc, un unique scheduler mono-thread suffit pour les tâches planifiées actuelles, sans surcharge du TaskScheduler par défaut. | [#00195f9f0d4bce64-2] |
