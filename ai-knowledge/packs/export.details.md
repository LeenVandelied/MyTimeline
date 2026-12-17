# Annexe : export

## Index des fichiers {#files-index}

| Fichier | Faits | Sortes |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java` | 27 | convention 12, business_rule 5, state_transition 4 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AvatarServiceImpl.java` | 22 | convention 6, business_rule 4, validation 4 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/LocalStorageAdapter.java` | 22 | convention 10, validation 4, business_rule 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/CsvExportRenderer.java` | 20 | convention 9, other 8, business_rule 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/ExportTokenService.java` | 16 | other 7, business_rule 4, config 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportServiceImpl.java` | 15 | convention 5, other 3, service_method 2 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/export/ExportJob.java` | 15 | convention 7, business_rule 4, state_transition 3 |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/AsyncExportRunnerTest.java` | 14 | test_case 12, convention 1, suspicious 1 |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/AvatarServiceImplTest.java` | 14 | test_case 12, other 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ExportController.java` | 13 | endpoint 6, role_check 3, suspicious 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/ZipExportRenderer.java` | 13 | convention 8, other 4, suspicious 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/StoragePort.java` | 11 | convention 6, service_method 3, business_rule 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/ExportJobEntity.java` | 11 | entity 7, convention 3, other 1 |
| `backend:src/test/java/com/matimeline/eventmanager/domain/models/export/ExportJobTest.java` | 10 | test_case 9, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportRendererRegistry.java` | 9 | convention 5, business_rule 1, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/ExportJobResponse.java` | 8 | other 4, convention 3, business_rule 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/repositories/ExportJobRepository.java` | 7 | persistence_query 3, other 2, role_check 2 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/ExportRenderer.java` | 7 | convention 6, service_method 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/MarkdownExportRenderer.java` | 7 | business_rule 3, other 2, convention 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/ExportJobRepositoryJpaImpl.java` | 7 | convention 3, other 2, persistence_query 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/config/StorageConfig.java` | 7 | convention 4, config 3 |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/ExportPurgeSchedulerIntegrationTest.java` | 7 | test_case 4, other 2, suspicious 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportPurgeScheduler.java` | 6 | business_rule 3, batch_job 1, convention 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/ExportJobMapper.java` | 6 | convention 5, other 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/config/StorageConfigTest.java` | 6 | convention 2, test_case 2, config 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/AvatarService.java` | 5 | convention 2, service_method 2, role_check 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/ExportService.java` | 5 | service_method 2, business_rule 1, role_check 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/export/ExportFormat.java` | 4 | convention 2, business_rule 1, validation 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/JsonExportRenderer.java` | 4 | convention 2, config 1, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/ExportFilenames.java` | 3 | convention 3 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/exceptions/AvatarNotFoundException.java` | 2 | other 2 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/exceptions/ExportFormatNotSupportedException.java` | 2 | other 2 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/exceptions/InvalidAvatarException.java` | 2 | other 2 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/AvatarContent.java` | 1 | other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/export/ExportJobStatus.java` | 1 | other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/export/RenderedExport.java` | 1 | convention 1 |

## Structure (suite) {#t-structure_overflow}

| Pointeur | Symbole | Énoncé | Fait |
|---|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ExportController.java:77-88` | ExportController.submitAsync | POST /api/export avec le paramètre format soumet un job asynchrone et renvoie 202 avec un ExportJobResponse. | [#071643b5944b880b-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ExportController.java:86-87` | ExportController.submitAsync | POST /api/export soumet un job asynchrone et renvoie 202 avec la réponse du job, dont l'URL de téléchargement éventuelle. | [#integrations/1df5c599c86dd243-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ExportController.java:91-102` | ExportController.jobStatus | GET /api/export/job/{jobId} renvoie le statut du job de l'appelant, et 404 si le job est absent ou appartient à un autre utilisateur. | [#542c65ac19d97770-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/export/ExportJob.java:17` | ExportJob | ExportJob est un modèle métier POJO sans framework, avec id, ownerId, format, status, storageRef, errorCode, createdAt, completedAt et expiresAt. | [#b99866367a7951cd-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/ExportJobEntity.java:23-25` | ExportJobEntity | ExportJobEntity est une entité JPA mappée sur la table export_jobs. | [#fc63aac0048954d1-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/ExportJobEntity.java:27-29` | ExportJobEntity.id | L'identifiant UUID est généré par GenerationType.AUTO. | [#cb21bdca3437f31e-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/ExportJobEntity.java:31-32` | ExportJobEntity.userId | userId est une colonne user_id UUID non nulle, sans association @ManyToOne. | [#997ec849433df630-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/ExportJobEntity.java:34-38` | ExportJobEntity.format | format et status sont des colonnes String non nulles de longueur 16. | [#87e3a056e37071cf-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/ExportJobEntity.java:43-44` | ExportJobEntity.errorCode | errorCode est une colonne facultative de longueur 64. | [#e507314132deba19-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/ExportJobEntity.java:46-53` | ExportJobEntity.createdAt | createdAt est obligatoire, tandis que completedAt et expiresAt sont facultatifs. | [#81419955ed1da561-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/ExportJobEntity.java:127-138` | ExportJobEntity.equals | equals considère deux entités égales si leur id est non nul et identique, et hashCode renvoie le hash de la classe. | [#17e8d24e13b59e81-1] |

## Lignes rétrogradées {#t-demoted_lines}

| Section | Ligne | Motif |
|---|---|---|
| tests | - Les tests fixent qu'un export ZIP est écrit par storeStreaming et jamais par store, puis que le job passe COMPLETED avec la référence stockée [#2fa66ab20551e6df-1] [#integrations/0cf875bbf96b2462-1]. | deducible |
| tests | - Les tests fixent qu'un export au-dessus du plafond finit FAILED avec EXPORT_TOO_LARGE, sans écriture, et sans e-mail ni nom dans le code d'erreur [#ed1e25a7ac0c10b3-1] [#integrations/b382400a451bd98d-1]. | deducible |
| tests | - Les tests fixent que la purge supprime fichier et ligne d'un job expiré, laisse intact un job non expiré, et tolère un fichier déjà absent [#b1133c4f22973caa-1] [#db8c6b4bd7c1bc1e-1] [#09fc7d2e43ffd52d-1]. | deducible |

## Règles métier {#t-business_rule}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/ExportJobResponse.java:28-29` | Javadoc : Selon la javadoc, errorCode est un code borné, non nul seulement pour un job FAILED, et storageRef et ownerId ne sont pas exposés. | [#a1f6daee0695ed41-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:67-69` | Si le job est introuvable, il est abandonné avec un log d'avertissement, sans changement d'état. | [#5686ec4dee42298d-2] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:76-79` | Si le nombre d'événements compté en base dépasse maxEvents, le job est refusé avant tout chargement. | [#5686ec4dee42298d-5] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:83-87` | Après chargement, si le nombre d'événements chargés dépasse maxEvents, le job est refusé avec EXPORT_TOO_LARGE. | [#3022eecb67051870-2] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:93` | L'expiration du fichier est fixée à maintenant plus DOWNLOAD_TTL_HOURS heures au moment de la complétion. | [#5686ec4dee42298d-4] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:102-104` | Une Error est relancée après la sauvegarde du job en FAILED, une RuntimeException ne l'est pas. | [#5686ec4dee42298d-6] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AvatarServiceImpl.java:104-106` | L'ancien fichier est supprimé via storagePort.delete après la sauvegarde, uniquement si la référence change. | [#1c4324c9ad92e299-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AvatarServiceImpl.java:125-127` | Si le caller n'a pas d'avatar, deleteAvatar ne fait rien. | [#b3152e5f4c94517d-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AvatarServiceImpl.java:145-164` | detectImageType reconnaît JPEG (FF D8 FF), PNG (signature de 8 octets) et WebP (RIFF à l'offset 0, WEBP à l'offset 8) par magic bytes. | [#b93731ef872c106d-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AvatarServiceImpl.java:171-180` | Le type MIME servi est dérivé de l'extension de la référence stockée, avec repli sur application/octet-stream. | [#b32708b7692c1012-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportPurgeScheduler.java:63-64` | Chaque tick récupère les jobs d'export expirés à l'instant courant via findExpired. | [#batch/2bdf2db83a151dc3-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportPurgeScheduler.java:68-73` | Pour chaque job expiré, le fichier est supprimé via StoragePort.delete avant la suppression de la ligne en base, si storageRef n'est pas nul. | [#450d17525574aab3-2] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportPurgeScheduler.java:75-79` | Une RuntimeException sur un job est capturée, seul le nom de la classe d'exception est journalisé, et le traitement passe au job suivant. | [#450d17525574aab3-3] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportRendererRegistry.java:31` | Javadoc : Selon la javadoc, ExportFormatNotSupportedException est levée si aucun renderer ne gère le format. | [#275dc4b9812a11c5-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportServiceImpl.java:101-105` | Le téléchargement est refusé, avec retour vide, si ExportJob.isDownloadable renvoie faux pour l'instant courant. | [#78b030e5b637f431-3] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/export/ExportFormat.java:19-24` | JSON et MARKDOWN sont synchrones (sync à true), tandis que ZIP et CSV sont asynchrones (sync à false). | [#4bd95503fc046d97-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/export/ExportJob.java:14` | Javadoc : Selon la javadoc, completedAt et expiresAt ne sont renseignés qu'à la complétion. | [#e3c2a9d978c03c6e-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/export/ExportJob.java:22` | Seuls les codes EXPORT_TOO_LARGE et GENERATION_ERROR sont dans la liste blanche PUBLIC_ERROR_CODES. | [#321e9349f94df66d-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/export/ExportJob.java:72` | Un job est téléchargeable s'il est COMPLETED, possède un storageRef et un expiresAt, et si l'instant courant est antérieur à expiresAt. | [#916a992fa5c873bb-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/export/ExportJob.java:103-104` | getPublicErrorCode renvoie le code d'erreur stocké seulement s'il est dans la liste blanche, sinon null. | [#0fc0274d305ddda5-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/ExportService.java:46-51` | Javadoc : Selon la javadoc, download ne charge que le fichier d'un job terminé, non expiré et possédé par ownerId. | [#11e3ca65abecd7cb-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/StoragePort.java:40` | Javadoc : Selon la javadoc, si writer échoue, aucun fichier partiel ne doit rester dans le stockage. | [#0c8e1f54f4a72629-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/LocalStorageAdapter.java:49` | store génère le nom de fichier sous la forme UUID suivi de l'extension validée, sans reprendre le nom fourni par le client. | [#773091294adeea81-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/LocalStorageAdapter.java:111-113` | deleteQuietly supprime le fichier temporaire et ignore toute IOException. | [#b00890b55bef87fa-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ExportController.java:144-151` | buildDownloadUrl construit une URL de téléchargement signée uniquement si le job est COMPLETED avec une date d'expiration. | [#a01408ee42f6a4d7-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/CsvExportRenderer.java:125` | Un champ est entouré de guillemets s'il contient une virgule, un guillemet, un LF ou un CR, et ses guillemets internes sont doublés. | [#be3acd5573f80a77-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/CsvExportRenderer.java:146` | neutralizeFormula préfixe une apostrophe aux champs commençant par =, +, -, @, tabulation, retour chariot ou saut de ligne. | [#83fd00ed9710ea05-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/MarkdownExportRenderer.java:53-55` | La préférence de thème est affichée telle quelle, ou « aucune » si elle est null. | [#3f1b1d0facae734d-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/MarkdownExportRenderer.java:58-63` | Lorsque la liste de catégories est vide, le Markdown écrit « _Aucune catégorie._ » à la place des entrées. | [#0a36f4823b0f4237-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/MarkdownExportRenderer.java:98-110` | Un événement affiche « récurrent » avec son unité uniquement si isRecurring vaut TRUE et que recurrenceUnit n'est pas null. | [#bd5f408bcdb70cc9-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/ExportTokenService.java:109-111` | verify renvoie Optional.empty pour un token null ou blanc, sans tenter de parsing. | [#d7eb038aa775ae0e-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/ExportTokenService.java:114-119` | verify contrôle la signature HS256 avec la clé d'export et l'expiration contre le Clock injecté, et non contre l'horloge système. | [#f823965740137381-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/ExportTokenService.java:120-122` | verify renvoie Optional.empty si le claim typ n'est pas export-download, ce qui isole ces tokens des tokens d'authentification. | [#1a5dc55516cc4fdf-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/ExportTokenService.java:126-134` | verify renvoie Optional.empty pour toute RuntimeException levée pendant le parsing ou la conversion des UUID, sans exposer de détail d'erreur. | [#d7eb038aa775ae0e-2] |

## Validations {#t-validation}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AvatarServiceImpl.java:68-70` | Un contenu null ou vide lève InvalidAvatarException. | [#1046ffacd8962da9-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AvatarServiceImpl.java:71-73` | Un contenu dont la taille dépasse maxBytes lève InvalidAvatarException. | [#1046ffacd8962da9-2] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AvatarServiceImpl.java:77-79` | Un contenu dont la signature binaire n'est ni JPEG, ni PNG, ni WebP lève InvalidAvatarException. | [#1046ffacd8962da9-3] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AvatarServiceImpl.java:113-117` | Une référence d'avatar nulle ou blanche lève AvatarNotFoundException, de même qu'un fichier introuvable dans le stockage. | [#b53297ab9e295a1a-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportRendererRegistry.java:47` | Si aucun renderer ne supporte le format, l'exception ExportFormatNotSupportedException est levée. | [#d00e645c46e4b1e1-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportServiceImpl.java:66-69` | Un format asynchrone demandé en inline lève ExportFormatNotSupportedException. | [#23f4df0fb15daa38-2] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportServiceImpl.java:77-80` | Un format synchrone soumis en async lève ExportFormatNotSupportedException. | [#3eab0f691637f6a9-2] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/export/ExportFormat.java:55-65` | Une valeur null, vide ou non reconnue après trim et mise en majuscules lève ExportFormatNotSupportedException. | [#294fa6ab1b481935-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/ExportService.java:24-25` | Javadoc : Selon la javadoc, exportInline lève ExportFormatNotSupportedException pour un format asynchrone. | [#74014cca439447c1-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/LocalStorageAdapter.java:125` | resolveWithinBase rejette une référence nulle, vide ou contenant un séparateur de chemin ou « .. » en levant IllegalArgumentException. | [#790e58e7428b8de3-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/LocalStorageAdapter.java:126` | resolveWithinBase rejette une référence nulle, vide, ou contenant un séparateur de chemin ou .., avec IllegalArgumentException. | [#integrations/68cad5d7a30c3ac4-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/LocalStorageAdapter.java:131` | resolveWithinBase rejette un chemin résolu qui ne commence pas par le répertoire de base. | [#790e58e7428b8de3-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/LocalStorageAdapter.java:139` | sanitizeExtension rejette une extension nulle ou qui ne correspond pas à [a-z0-9] sur 1 à 5 caractères. | [#1d69cc7d64ef1ede-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/ExportTokenService.java:65-83` | Au démarrage, validateSecret appelle getSigningKey et lève IllegalStateException si le secret n'est pas du Base64 standard décodant à au moins 32 octets, sans inclure la valeur ni le message de la cause. | [#14dc8c12f2d89795-1] |

## Contrôles de rôle {#t-role_check}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/repositories/ExportJobRepository.java:21-22` | Javadoc : Selon la javadoc, findDomainById ne filtre pas sur le propriétaire et sert au worker async interne. | [#73ceb45e7f0e975b-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/repositories/ExportJobRepository.java:24-29` | Javadoc : Selon la javadoc, findByIdAndOwnerId ne renvoie un job que si son propriétaire correspond, sinon Optional vide. | [#c6d5c5929511c555-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/AvatarService.java:9-11` | Javadoc : Selon la javadoc, chaque opération agit uniquement sur le caller issu du JWT, jamais sur un id fourni par le client. | [#ed90f2a700352da1-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/ExportService.java:40-44` | Javadoc : Selon la javadoc, getJob renvoie vide pour un job inconnu ou appartenant à un autre utilisateur. | [#12f4d4e4f93e7f30-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ExportController.java:67-70` | Lorsque CallerResolver ne fournit aucun utilisateur, l'endpoint renvoie 401 (même contrôle dans submitAsync, jobStatus et download). | [#c86feeadc072b9fe-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ExportController.java:98-101` | Le statut d'un job est lu via exportService.getJob scopé au caller, et renvoie 404 si le job est inconnu ou appartient à un autre utilisateur. | [#integrations/477aa0cd75160647-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ExportController.java:118-124` | Le téléchargement exige un token vérifié dont jobId et ownerId correspondent au job et au caller, sinon 404. | [#integrations/1953bae609178bc1-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/ExportJobRepositoryJpaImpl.java:70-81` | La recherche d'un job d'export filtre sur userId en SQL, si bien qu'un job appartenant à un autre utilisateur n'est jamais renvoyé. | [#integrations/d0d4c3b6873c2877-1] |

## Traitements batch {#t-batch_job}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportPurgeScheduler.java:59-62` | La purge des exports expirés est planifiée en fixedDelay, avec un intervalle par défaut de 3600000 ms et un premier passage différé par défaut de 300000 ms. | [#batch/975432c3f0e38e69-1] |

## Faits suspects {#t-suspicious}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:60-61` | Selon la javadoc, run ne propage aucune exception, alors que le bloc catch relance les Error (lignes 102-103). | [#batch/91bb3f53baeaffaa-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:71-74` | Le passage à RUNNING et sa sauvegarde sont hors du bloc try, donc une exception levée à cet endroit n'est pas capturée par le catch qui marque le job FAILED. | [#batch/91bb3f53baeaffaa-2] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AvatarServiceImpl.java:71-73` | Le message d'erreur annonce « max 5 Mo » en dur, alors que la limite est lue depuis app.storage.avatar-max-bytes (ligne 44). | [#53c5a2e3b939148a-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AvatarServiceImpl.java:90-100` | Le nouveau fichier est stocké (ligne 90) avant la sauvegarde du User (ligne 100), et aucun nettoyage de ce nouveau fichier n'est prévu si la sauvegarde échoue. | [#53c5a2e3b939148a-3] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportPurgeScheduler.java:61-79` | Le try/catch par job (lignes 67-79) est placé dans une méthode annotée @Transactional (ligne 61), et le code ne traite pas l'état de la transaction après une exception capturée. | [#bb8b6ba05aa82340-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportServiceImpl.java:89-111` | La javadoc de la classe annonce que chaque demande est journalisée, mais getJob (lignes 89-93) et download (lignes 95-111) n'appellent aucun log. | [#78b030e5b637f431-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/LocalStorageAdapter.java:114-115` | Le commentaire signale qu'un fichier .part resté après un arrêt brutal du processus n'est pas nettoyé, la purge des exports ne balayant pas le dossier. | [#backend-core/381de5f82f4b6817-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ExportController.java:39-43` | La javadoc de classe annonce une URL signée valable 24h, alors que le code fixe l'expiration du token à job.expiresAt, valeur non définie dans ce fichier. | [#integrations/f4d2f5c000695439-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ExportController.java:106-148` | Le token est signé avec job.getExpiresAt() comme expiration, alors que la javadoc de download annonce une expiration de 24h. | [#a01408ee42f6a4d7-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/MarkdownExportRenderer.java:65-70` | Les noms et descriptions de catégorie, fournis par l'utilisateur, sont insérés dans le Markdown sans échappement des caractères spéciaux. | [#6ba3206513155819-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/ZipExportRenderer.java:60` | Contrairement à render(), renderTo() ne capture pas l'IOException et la laisse propager via throws IOException. | [#integrations/dc0e1fd9e7723d09-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/ExportTokenService.java:128-134` | Selon le commentaire, le catch est volontairement RuntimeException et non JwtException ou IllegalArgumentException, pour éviter une NullPointerException sur un token signé sans claim sub ou uid. | [#ac160ab52e306a11-2] |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/AsyncExportRunnerTest.java:47` | Un test de la couche application importe LocalStorageAdapter de infrastructure, écart à la séparation des couches observée ailleurs dans le lot. | [#backend-core/f797543a3fe37d56-1] |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/ExportPurgeSchedulerIntegrationTest.java:31` | Le commentaire de classe cite les migrations V1..V14, alors que le contexte projet fourni mentionne V16 comme dernière migration (non vérifié dans ce lot). | [#f8a6bef674a5d793-1] |

## Endpoints {#t-endpoint}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ExportController.java:31` | Javadoc : Selon la javadoc, les endpoints d'export sont protégés par JwtFilter et l'identité est toujours dérivée du JWT. | [#integrations/3a45b8a567290bb0-1] |

## Méthodes de service {#t-service_method}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:23-24` | Javadoc : Selon la javadoc, le worker reprend le job PENDING committé par le use case, le passe à RUNNING, génère et stocke le fichier, puis le marque COMPLETED ou FAILED. | [#fa8b1207528e140d-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:65` | Traite un job d'export en tâche de fond : le passe à RUNNING, génère le fichier, puis le marque COMPLETED ou FAILED. | [#5686ec4dee42298d-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AvatarServiceImpl.java:66-107` | Valide, stocke et enregistre l'avatar du caller, puis supprime l'ancien fichier si la référence change. | [#a29596f684cad574-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AvatarServiceImpl.java:111-119` | Renvoie les octets et le type MIME de l'avatar du caller, ou lève AvatarNotFoundException. | [#bd6a75005b957bab-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AvatarServiceImpl.java:122-138` | Met l'avatar du caller à null en base, puis supprime le fichier via storagePort.delete. | [#60e94109b2c58235-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportRendererRegistry.java:34` | Renvoie le rendu produit par le premier ExportRenderer dont supports(format) est vrai. | [#08bf3e5134168e9b-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportServiceImpl.java:64-73` | Assemble les données de l'utilisateur et renvoie le rendu inline d'un format synchrone. | [#23f4df0fb15daa38-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportServiceImpl.java:76-87` | Crée un job PENDING pour un format asynchrone, le persiste, déclenche asyncRunner.run et renvoie le job. | [#3eab0f691637f6a9-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/AvatarService.java:29` | Le port déclare uploadAvatar, qui valide, stocke et enregistre l'avatar du caller. | [#7fd134a9589bef9c-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/AvatarService.java:39-43` | Javadoc : Selon la javadoc, deleteAvatar est idempotent et ne fait rien si le caller n'a pas d'avatar. | [#ec482b9e0dfedcea-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/ExportRenderer.java:23` | La méthode render produit un RenderedExport à partir d'un UserDataExport. | [#bf566ad86e4de6d9-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/ExportService.java:21-29` | Javadoc : Selon la javadoc, exportInline génère l'export inline des formats synchrones et renvoie les octets prêts. | [#e11f043a562d7345-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/ExportService.java:31-38` | Javadoc : Selon la javadoc, submitAsync crée la ligne PENDING, déclenche la génération en tâche de fond et renvoie le job. | [#1486bfcf62e8b910-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/StoragePort.java:23` | Javadoc : Selon la javadoc, store persiste le contenu et renvoie une référence opaque permettant de le relire. | [#c16fc89fe325f17f-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/StoragePort.java:46` | Javadoc : Selon la javadoc, load renvoie le contenu associé à la référence, ou vide si la référence est inconnue ou le fichier absent. | [#ec2571057ca266ac-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/StoragePort.java:52` | Javadoc : Selon la javadoc, delete est idempotent et ne lève pas d'exception pour une référence inconnue. | [#28b190196a9b2962-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/ExportTokenService.java:94-103` | sign produit un JWT signé HS256 dont le sujet est le jobId, avec les claims uid (ownerId) et typ export-download, émis à l'instant du clock et expirant à expiresAt. | [#41542a3ee2b2eb0f-1] |

## Appels externes {#t-external_call}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:88-90` | storagePort.storeStreaming écrit le rendu du format du job dans le flux de stockage, via rendererRegistry.renderTo, et renvoie la référence stockée. | [#81c3e02dc7f7691e-2] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportServiceImpl.java:84-85` | Après la persistance du job, AsyncExportRunner.run est appelé avec l'id du job. | [#771720b2508a4345-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/LocalStorageAdapter.java:57` | En cas d'IOException à l'écriture, store lève une UncheckedIOException au message stockage indisponible. | [#integrations/b7c7165d3a6fcdda-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/LocalStorageAdapter.java:91` | load renvoie un Optional vide si le fichier est absent. | [#integrations/2dff3849dfa0b56d-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/CsvExportRenderer.java:40-41` | Commentaire : Selon le commentaire, l'IOException capturée dans render() ne peut pas survenir avec un StringBuilder, et elle est relancée en UncheckedIOException. | [#integrations/8ddf25354c905fa9-1] |

## Requêtes de persistance {#t-persistence_query}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AvatarServiceImpl.java:87-88` | L'utilisateur est rechargé par son id pour lire l'ancienne référence d'avatar, avec repli sur caller.getAvatar() si absent. | [#1c4324c9ad92e299-2] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AvatarServiceImpl.java:92-100` | Un User est recréé avec la nouvelle référence d'avatar, puis sauvegardé via UserRepository.save. | [#923847c0b3d5f908-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/repositories/ExportJobRepository.java:18-19` | Javadoc : Selon la javadoc, save crée le job si son id est nul, sinon met à jour son statut, sa référence et son expiration. | [#5d0883cf5e4d5d73-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/repositories/ExportJobRepository.java:31-37` | Javadoc : Selon la javadoc, findExpired renvoie les jobs dont expires_at est non nul et antérieur à now, et seuls les jobs COMPLETED portent une expiration. | [#bcfed93cfd6069d7-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/repositories/ExportJobRepository.java:39-40` | deleteById supprime la ligne d'un job à partir de son id. | [#13c123b0dd26d250-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/ExportJobRepositoryJpaImpl.java:84-98` | findExpired sélectionne, en transaction readOnly, les jobs dont expiresAt est non nul et antérieur à now. | [#23f40870088204f8-1] |

## Configuration {#t-config}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:50` | Le plafond d'événements est lu par @Value sur la propriété app.export.max-events, avec 100000 comme valeur par défaut. | [#backend-core/c1746fd053bf151d-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AvatarServiceImpl.java:44` | La propriété app.storage.avatar-max-bytes a une valeur par défaut de 5242880 octets (5 Mo). | [#backend-core/2f88ba661d416e11-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/LocalStorageAdapter.java:20` | Javadoc : Selon la javadoc, chaque usage de stockage (avatars, exports) a sa propre clé de répertoire de base distincte. | [#integrations/74e2f13b9e1f877d-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/JsonExportRenderer.java:28-31` | Le ObjectMapper dédié désactive l'écriture des dates en timestamps et active l'indentation de la sortie. | [#96d1dec0c4a12cab-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/config/StorageConfig.java:33-36` | avatarStorage crée un LocalStorageAdapter sur la valeur de la clé app.storage.avatar-path, sans valeur par défaut dans le placeholder. | [#c340f5acdb15448d-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/config/StorageConfig.java:33-36` | Le bean avatarStorage instancie LocalStorageAdapter sur le chemin lu dans app.storage.avatar-path. | [#integrations/c18dfab551049351-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/config/StorageConfig.java:43-46` | exportStorage crée un LocalStorageAdapter sur la valeur de la clé app.storage.export-path, sans valeur par défaut dans le placeholder. | [#5cd043c52d47ab6a-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/ExportTokenService.java:50` | Le secret de signature est injecté depuis la propriété app.export.token-secret, sans valeur par défaut. | [#4b922b766b80b7a4-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/config/StorageConfigTest.java:42-44` | Le test fournit app.storage.avatar-path et app.storage.export-path comme propriétés distinctes, chacune pointant un répertoire temporaire. | [#15ab20197e968f0c-1] |

## Conventions {#t-convention}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/ExportJobResponse.java:19-31` | Javadoc : La projection HTTP documente sa forme JSON dans la javadoc et n'expose pas les champs internes storageRef et ownerId. | [#backend-core/58b4e362fb4faea9-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/ExportJobResponse.java:40-41` | Commentaire : Le champ errorCode ne porte qu'un code borné issu de la liste blanche de ExportJob, jamais un texte libre. | [#backend-core/2647d4bf2e9058de-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/ExportJobResponse.java:50-51` | Une projection HTTP se construit depuis le modèle domaine par une méthode statique fromDomain, qui convertit les enums avec name(). | [#backend-core/3b986abf6d6c758a-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:23-24` | Javadoc : La javadoc du worker décrit les transitions PENDING vers RUNNING puis COMPLETED ou FAILED, avec un code borné et jamais de donnée personnelle. | [#backend-core/b0e52f743efbfc1d-2] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:26` | Javadoc : Le worker asynchrone est un bean séparé du service appelant, car @Async n'agit que sur un appel passant par le proxy. | [#backend-core/b0e52f743efbfc1d-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:29-30` | Le worker d'export est une classe annotée @Component, distincte du service d'export ExportServiceImpl. | [#batch/af07bfc1b3cd065b-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:32` | Le worker déclare un logger SLF4J static final nommé log, obtenu par LoggerFactory.getLogger de sa propre classe. | [#backend-core/4f6e4b9a4cae0469-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:35` | La durée de vie du fichier téléchargeable est une constante publique fixée à 24 heures. | [#backend-core/96769bfb2678cd5c-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:48` | Le port de stockage d'export est injecté par constructeur avec @Qualifier nommant le bean, au lieu de dépendre d'une implémentation infra. | [#backend-core/7bde5fed83444f14-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:63` | Le traitement asynchrone est porté par une méthode annotée @Async avec un nom d'executor, et @Transactional, dans un bean distinct du service appelant. | [#backend-core/5c775b34bd544ed0-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:76` | Le worker compte les événements par assembler.countEvents avant tout chargement, puis contrôle le total relu après assemble. | [#backend-core/5c775b34bd544ed0-5] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:92` | Le worker calcule l'heure d'expiration à partir du Clock injecté par constructeur. | [#backend-core/5c775b34bd544ed0-7] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:96` | Les journaux du worker sont en français, avec un message court suivi de paires clé=valeur comme job et format. | [#backend-core/5c775b34bd544ed0-9] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:97-104` | Le worker capture RuntimeException et Error, marque le job FAILED avec un code borné, puis relance seulement les Error. | [#backend-core/5c775b34bd544ed0-3] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:101` | Le journal d'erreur ne contient que l'identifiant du job et le nom simple de la classe d'exception. | [#backend-core/5c775b34bd544ed0-10] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AvatarServiceImpl.java:25` | Javadoc : Le type d'image est déterminé par la signature binaire du fichier, jamais par le Content-Type ni par l'extension fournis par le client. | [#backend-core/eed71e5fe54ebc4c-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AvatarServiceImpl.java:42` | Le service d'avatar reçoit ses ports par constructeur, avec @Qualifier pour le stockage, et une valeur de configuration injectée par @Value. | [#backend-core/66b8acb6643833aa-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AvatarServiceImpl.java:51-63` | Les formats d'image autorisés sont une énumération privée portant une extension et un type MIME. | [#backend-core/6ab2449702f89fac-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AvatarServiceImpl.java:77-79` | La détection renvoie un Optional qui est converti en InvalidAvatarException par orElseThrow si le type n'est pas JPEG, PNG ou WebP. | [#backend-core/7ad98dadd151539e-2] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AvatarServiceImpl.java:104-106` | L'ancien fichier est supprimé après la sauvegarde réussie, et seulement s'il diffère de la nouvelle référence. | [#backend-core/7ad98dadd151539e-3] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AvatarServiceImpl.java:114` | L'absence de référence ou de fichier stocké lève AvatarNotFoundException. | [#backend-core/af0ff8c8941ca4fd-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportPurgeScheduler.java:75-79` | Chaque job est traité dans son propre try/catch RuntimeException, et l'échec est journalisé avec le seul nom du type d'exception, le job restant à retenter au tick suivant. | [#batch/d40ee25765e10173-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportRendererRegistry.java:18` | Javadoc : Selon la javadoc, ajouter un format revient à ajouter un renderer, sans modifier le use case. | [#b7658060f6952471-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportRendererRegistry.java:26` | Le registre reçoit par injection la liste ExportRenderer par le constructeur et la conserve telle quelle. | [#integrations/2e6cf784ac3cce57-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportRendererRegistry.java:34-35` | La méthode render délègue la sélection du renderer à rendererFor, puis appelle sa méthode render. | [#backend-core/cae2d88381d03394-2] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportRendererRegistry.java:39-40` | La variante renderTo écrit dans un OutputStream fourni par l'appelant, déclare IOException et délègue au renderer retourné. | [#backend-core/377d277d836ecadf-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportRendererRegistry.java:45` | Le registre reçoit la liste des ExportRenderer par constructeur et choisit le renderer par supports(format), en levant ExportFormatNotSupportedException si aucun ne correspond. | [#backend-core/cae2d88381d03394-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportServiceImpl.java:33-34` | Javadoc : La méthode submitAsync n'est pas transactionnelle : la sauvegarde du job en PENDING est validée avant le déclenchement du worker. | [#backend-core/0083fe9a94454321-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportServiceImpl.java:66-68` | Un format du mauvais mode, asynchrone demandé en inline ou synchrone demandé en async, lève ExportFormatNotSupportedException avant tout traitement. | [#backend-core/58d5194058c204c1-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportServiceImpl.java:84` | L'horodatage d'un job est calculé avec LocalDateTime.now(clock), à partir d'une horloge Clock injectée par constructeur. | [#backend-core/0083fe9a94454321-2] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportServiceImpl.java:92` | Les lectures de job passent par une requête findByIdAndOwnerId qui filtre sur le propriétaire. | [#backend-core/7f1c5ea0ed429d31-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportServiceImpl.java:113-117` | Les identifiants utilisateur sont masqués dans les journaux par la méthode statique maskId, qui ne garde que les huit premiers caractères suivis de ***. | [#backend-core/a785ba7f77afbf96-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/export/ExportFormat.java:15-17` | Javadoc : La javadoc indique que fromParam lève ExportFormatNotSupportedException, mappée en 400, et ne renvoie jamais null. | [#backend-core/2698035b77e78775-2] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/export/ExportFormat.java:49-65` | fromParam normalise la valeur par trim et toUpperCase, cherche la constante par name, et lève l'exception domaine pour null ou une valeur inconnue. | [#backend-core/2698035b77e78775-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/export/ExportJob.java:3-5` | Le modèle de domaine n'importe que des classes java.time et java.util, sans aucune annotation ni classe de framework. | [#backend-core/75de4fc0cca95343-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/export/ExportJob.java:20-22` | Les codes d'erreur d'un modèle sont des constantes publiques de type String, et une liste blanche Set.of restreint ceux qui peuvent sortir vers l'API. | [#backend-core/e225b4d3e8ce3948-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/export/ExportJob.java:24` | Les champs d'identité et de création d'un agrégat de domaine sont déclarés final, les champs d'état restent mutables et n'exposent que des getters. | [#backend-core/b46a3d24d7d811c1-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/export/ExportJob.java:49` | Un agrégat de domaine est créé par une fabrique statique pending qui fixe le statut initial et laisse id à null, généré ensuite par la couche persistance. | [#backend-core/10c17a2eae05786b-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/export/ExportJob.java:65` | Les transitions d'état d'un agrégat sont des méthodes mark* void qui modifient status et les champs liés, sans garde de transition, la séquence étant pilotée par le use case. | [#backend-core/66742a1c0e93eafc-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/export/ExportJob.java:71` | Une règle d'état est exprimée par une méthode booléenne du modèle qui combine le statut, la présence de la référence de stockage et la date d'expiration par rapport à un instant passé en paramètre. | [#backend-core/abea0044c630798d-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/export/ExportJob.java:107-109` | Les accesseurs du modèle sont des méthodes publiques getX qui renvoient le champ sans traitement. | [#backend-core/d4fffaaaa989408e-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/export/RenderedExport.java:8` | Un résultat de rendu est un record Java immuable qui porte le contenu en octets, le type MIME et le nom de fichier. | [#backend-core/79a44e55ca73f460-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/AvatarService.java:9` | Javadoc : Les opérations d'un service de port agissent sur l'utilisateur appelant transmis en paramètre (User caller) et jamais sur un identifiant fourni par le client, l'appartenance étant structurelle. | [#backend-core/55e7d17002289562-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/AvatarService.java:19-29` | Javadoc : Les erreurs de validation d'un service de port sont déclarées par une balise @throws pointant vers une exception du package domain.exceptions. | [#backend-core/55e7d17002289562-2] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/ExportRenderer.java:6-8` | Le port de rendu n'importe que des types du domaine, sans bibliothèque technique. | [#backend-core/9b270e8a87cf5652-2] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/ExportRenderer.java:12-14` | Javadoc : Les implémentations d'un port de rendu vivent dans la couche infrastructure, une par format, car elles dépendent de bibliothèques techniques. | [#backend-core/9b270e8a87cf5652-3] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/ExportRenderer.java:12` | Javadoc : Selon la javadoc, il existe une implémentation de ExportRenderer par format, côté infrastructure. | [#3b073ba23a4b94cc-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/ExportRenderer.java:15` | Javadoc : Un port de rendu suit un patron stratégie : une méthode supports(format) indique si l'implémentation gère le format, et une méthode render porte le rendu, une implémentation par format. | [#backend-core/9b270e8a87cf5652-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/ExportRenderer.java:20` | Le port déclare supports(ExportFormat) comme méthode abstraite qui indique si un renderer gère un format. | [#integrations/39d194a0d0d72617-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/ExportRenderer.java:25-28` | La méthode renderTo est une méthode default qui lève UnsupportedOperationException, et la javadoc la réserve aux renderers ZIP et CSV. | [#backend-core/03db748d97b3af8e-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/StoragePort.java:3-5` | Le port de stockage n'importe que des types java.io et java.util, sans type technique d'infrastructure. | [#backend-core/2da4b5325766143a-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/StoragePort.java:8` | Javadoc : Selon la javadoc, StoragePort est un port du domaine dont l'adapter concret LocalStorageAdapter vit en infrastructure, avec une référence opaque. | [#de619ef6c4765f43-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/StoragePort.java:33-36` | Un callback d'écriture en flux est déclaré comme interface imbriquée annotée @FunctionalInterface dans le port. | [#backend-core/2798d81811435594-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/StoragePort.java:35` | ContentWriter est une interface fonctionnelle dont writeTo écrit dans un OutputStream et peut lever une IOException. | [#68318f145b524b49-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/StoragePort.java:38-43` | Javadoc : La variante storeStreaming prend un ContentWriter au lieu d'un tableau d'octets, et la javadoc exige qu'aucun fichier partiel ne reste si le writer échoue. | [#backend-core/c1773995fd0e217f-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/StoragePort.java:45-49` | La méthode load renvoie Optional vide pour une référence inconnue ou un fichier absent. | [#backend-core/cfbd75725b809b18-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/LocalStorageAdapter.java:8` | L'adaptateur de stockage n'importe que l'API JDK (java.io, java.nio.file, java.util) et aucun SDK vendor. | [#backend-core/cb0cc9f7db9673b0-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/LocalStorageAdapter.java:24` | Javadoc : Selon la javadoc, un passage à S3 ou MinIO se fait par une nouvelle implémentation de StoragePort, sans toucher au service ni au contrôleur. | [#4956078abe582050-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/LocalStorageAdapter.java:42` | La classe implémente StoragePort et normalise le répertoire de base en chemin absolu à la construction. | [#753dced5855a7e30-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/LocalStorageAdapter.java:55-56` | Commentaire : Selon le commentaire, le message renvoyé au client est générique afin de ne pas exposer le chemin ou la stack. | [#integrations/a3b8181473ac234b-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/LocalStorageAdapter.java:63` | La méthode storeStreaming prend un ContentWriter en paramètre, qui reçoit le flux de sortie, et renvoie la référence générée. | [#backend-core/2e7865a1e5427c6c-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/LocalStorageAdapter.java:69-76` | storeStreaming écrit d'abord dans un fichier temporaire suffixé .part du même répertoire, puis le renomme en fichier final avec Files.move et StandardCopyOption.ATOMIC_MOVE. | [#backend-core/2e7865a1e5427c6c-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/LocalStorageAdapter.java:76` | storeStreaming écrit dans un fichier .part puis le renomme vers la cible par Files.move en ATOMIC_MOVE. | [#integrations/21f8db5b50957ec3-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/LocalStorageAdapter.java:79` | Une IOException de stockage est enveloppée dans UncheckedIOException avec le message fixe « stockage indisponible ». | [#backend-core/412e97ac3608fc1e-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/LocalStorageAdapter.java:80-83` | Dans le bloc finally de storeStreaming, le fichier temporaire est supprimé par deleteQuietly tant que le déplacement n'a pas réussi. | [#backend-core/2e7865a1e5427c6c-3] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/LocalStorageAdapter.java:119-121` | Javadoc : Toute référence de stockage passe par resolveWithinBase, qui rejette une référence hors du répertoire de base avec IllegalArgumentException. | [#backend-core/532515f59dfa3968-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/CsvExportRenderer.java:32` | CsvExportRenderer est un @Component qui ne supporte que le format CSV. | [#4d519c4bcafec9e6-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/CsvExportRenderer.java:36-46` | render retourne un RenderedExport construit avec le contenu en UTF-8, le type MIME du format et le nom de fichier produit par ExportFilenames.forFormat. | [#backend-core/9054d46aab449f7b-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/CsvExportRenderer.java:44` | Le contenu CSV est encodé en UTF-8 et le nom de fichier est fourni par ExportFilenames.forFormat. | [#integrations/93efbe870a5e7725-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/CsvExportRenderer.java:52-55` | renderTo écrit dans un BufferedWriter UTF-8 puis appelle flush, sans fermer le flux reçu, qui appartient à l'appelant. | [#backend-core/42792ba0c9db528d-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/CsvExportRenderer.java:58-63` | Les sections CSV sont écrites par writeSections via un paramètre Appendable, partagé entre le StringBuilder de render et le Writer de renderTo. | [#backend-core/c6b256e2a827d509-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/CsvExportRenderer.java:66-67` | Chaque section CSV commence par une ligne « # NOM » suivie d'une ligne d'en-têtes de colonnes, puis des lignes de données. | [#backend-core/2f1084725b2816a7-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/CsvExportRenderer.java:73-75` | Les sections suivantes sont précédées d'une ligne vide, le marqueur de section étant écrit avec un \n en tête. | [#backend-core/ea970cea3bdb7de2-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/CsvExportRenderer.java:76` | Les lignes d'une section sont produites par une boucle for sur la liste du snapshot, chaque élément étant écrit via row. | [#backend-core/ea970cea3bdb7de2-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/CsvExportRenderer.java:124` | Chaque champ est neutralisé contre l'injection de formule puis encadré de guillemets s'il contient virgule, guillemet, LF ou CR, avec guillemets doublés. | [#integrations/1323a64f4a7c32e4-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/ExportFilenames.java:9-12` | Javadoc : Selon la javadoc, le nom de fichier ne contient ni userId ni email, afin d'éviter une fuite via Content-Disposition ou le disque. | [#integrations/a3a5749ce49457fe-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/ExportFilenames.java:13` | La fabrique de noms d'export est une classe finale package-private à constructeur privé et méthodes statiques. | [#backend-core/bdc843a547ec6c03-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/ExportFilenames.java:21-23` | Un nom de fichier d'export est construit à partir d'un préfixe fixe, de la date de génération au format yyyyMMdd et de l'extension du format. | [#backend-core/7b1867a70311fc84-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/JsonExportRenderer.java:16-20` | Javadoc : Selon la javadoc, le snapshot ne contient que des champs de portabilité, jamais le hash du mot de passe. Le fichier ne définit pas UserDataExport, donc ce point n'est pas vérifiable ici. | [#957ab4de0a3bb6bb-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/JsonExportRenderer.java:44-48` | Une JacksonException lors du rendu JSON est relancée en IllegalStateException au message générique, sans détail technique. | [#integrations/3ed2319e7c91780d-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/MarkdownExportRenderer.java:31-43` | Le rendu Markdown est construit par StringBuilder sans bibliothèque externe, puis encodé en UTF-8. | [#integrations/9957b692e263dfee-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/ZipExportRenderer.java:21` | Javadoc : Selon la javadoc, l'archive est produite avec java.util.zip.ZipOutputStream du JDK, sans dépendance externe. | [#integrations/1fa3a7d69ef2dbc2-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/ZipExportRenderer.java:30` | Le renderer ZIP reçoit par constructeur les renderers JSON, Markdown et CSV et les compose sans dupliquer la logique de rendu. | [#integrations/1fa3a7d69ef2dbc2-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/ZipExportRenderer.java:45-46` | render() ouvre le ZipOutputStream dans un try-with-resources adossé à un ByteArrayOutputStream. | [#integrations/19b3fc4ec346a739-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/ZipExportRenderer.java:47` | L'archive ZIP contient les entrées data.json, data.md et data.csv, chacune produite par le renderer correspondant. | [#integrations/19b3fc4ec346a739-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/ZipExportRenderer.java:51` | Une IOException pendant la construction du ZIP est relancée en UncheckedIOException avec un message générique. | [#integrations/956bcf8c3be783c0-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/ZipExportRenderer.java:62-67` | renderTo écrit l'entrée data.csv directement via csvRenderer.renderTo, tandis que data.json et data.md restent rendus en mémoire par render. | [#backend-core/a5460e6ebb9b7667-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/ZipExportRenderer.java:69` | renderTo appelle zip.finish() sans fermer le flux de sortie, qui appartient au stockage appelant. | [#backend-core/a5460e6ebb9b7667-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/ZipExportRenderer.java:72-74` | Un helper addEntry ouvre une entrée ZipEntry, écrit le contenu puis ferme l'entrée. | [#backend-core/36eb83061bbf5147-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/ExportJobMapper.java:11-13` | Javadoc : Selon la javadoc, le mapper ExportJob est placé en infrastructure et non dans application.mappers, pour respecter la dépendance hexagonale. | [#integrations/a9e34352fa452303-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/ExportJobMapper.java:15` | Javadoc : Selon la javadoc, les enums sont persistés par leur nom, avec un varchar borné par les CHECK de V13. | [#f573fad7ad0ef495-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/ExportJobMapper.java:17-18` | ExportJobMapper est un @Component d'infrastructure qui convertit ExportJobEntity vers ExportJob et inversement. | [#f573fad7ad0ef495-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/ExportJobMapper.java:20-31` | toDomain reconstruit les enums par ExportFormat.valueOf et ExportJobStatus.valueOf à partir des noms stockés. | [#b0912d0ce3107693-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/ExportJobMapper.java:33-38` | Le format et le statut du job sont persistés par leur nom d'enum, et relus par ExportFormat.valueOf et ExportJobStatus.valueOf. | [#integrations/85ab7ded07735e96-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/ExportJobRepositoryJpaImpl.java:25-38` | ExportJobRepositoryJpaImpl étend SimpleJpaRepository et implémente le port ExportJobRepository, avec un constructeur qui reçoit EntityManager et ExportJobMapper. | [#312d7661b42058a0-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/ExportJobRepositoryJpaImpl.java:40-46` | Commentaire : Selon le commentaire, save est transactionnel en REQUIRED car il est appelé par submitAsync, non transactionnel, afin que le statut PENDING soit commité avant le démarrage du worker asynchrone. | [#integrations/89cb2baa33276845-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/ExportJobRepositoryJpaImpl.java:47-58` | Lors d'une mise à jour, l'entité gérée est rechargée et seuls les champs status, storageRef, errorCode, completedAt et expiresAt sont recopiés. | [#integrations/89cb2baa33276845-3] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/config/StorageConfig.java:21` | Javadoc : Selon la javadoc, aucun défaut n'est prévu en prod et le boot échoue si la clé est absente. | [#498348c6aac59433-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/config/StorageConfig.java:26-27` | Javadoc : Selon la javadoc, chaque point d'injection de StoragePort doit être désambiguïsé par un @Qualifier. | [#fada5f37b1a96b73-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/config/StorageConfig.java:26-27` | Javadoc : Selon la javadoc, deux beans StoragePort coexistent et chaque point d'injection doit être désambiguïsé par un @Qualifier. | [#integrations/e8e2c5107fa7ce69-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/config/StorageConfig.java:29-47` | StorageConfig déclare deux beans StoragePort distincts, avatarStorage et exportStorage, chacun sur un LocalStorageAdapter. | [#fada5f37b1a96b73-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/ExportJobEntity.java:16` | Javadoc : Selon la javadoc, le mapping d'une entité reflète exactement la migration Flyway correspondante, car ddl-auto vaut validate. | [#backend-core/725f86b833e8e35d-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/ExportJobEntity.java:18-19` | Javadoc : Une entité à writer unique, comme un job d'export, n'a pas de @Version, à l'image de SessionEntity. | [#backend-core/725f86b833e8e35d-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/ExportJobEntity.java:20-21` | Javadoc : Une référence vers l'utilisateur est une colonne UUID simple, sans association ManyToOne, la clé étrangère restant portée par le DDL. | [#backend-core/8e548078901a5b78-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/ExportTokenService.java:94-103` | sign place dans le token les claims sub (jobId), uid (ownerId) et typ export-download, avec une expiration fournie et une signature HS256. | [#authorization/81394489244fcd13-1] |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/AsyncExportRunnerTest.java:120-125` | Le test fixe que l'export ZIP passe par storage.storeStreaming avec un StoragePort.ContentWriter, le rendu étant écrit dans le flux fourni par le stockage. | [#integrations/91c2b1c31e1e579c-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/config/StorageConfigTest.java:30-33` | Commentaire : Selon le commentaire, l'ajout de PropertyPlaceholderAutoConfiguration rend les placeholders non résolus en échec, comme au boot réel de Spring Boot. | [#e9294f948fc7fd2c-2] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/config/StorageConfigTest.java:61-62` | Commentaire : Selon le commentaire, aucune valeur par défaut n'est prévue en prod pour app.storage.export-path, le démarrage échoue en fail-fast selon la convention #34. | [#4a2ff1aaa1c34c31-1] |
