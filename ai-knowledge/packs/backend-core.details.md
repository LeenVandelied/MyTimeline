# Annexe : backend-core (partie 1/2)

## Index des fichiers {#files-index}

| Fichier | Faits | Sortes |
|---|---|---|
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ProductControllerOwnershipTest.java` | 23 | convention 15, test_case 5, suspicious 3 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/AuthController.java` | 19 | convention 15, config 2, other 1 |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/ProductServiceImplTest.java` | 19 | convention 14, test_case 3, suspicious 2 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceRs256Test.java` | 18 | test_case 9, convention 5, config 2 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ProductServiceImpl.java` | 17 | convention 15, suspicious 2 |
| `backend:src/test/java/com/matimeline/eventmanager/build/BomDriftTest.java` | 17 | convention 14, test_case 2, suspicious 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java` | 16 | convention 15, config 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/UserRepositoryJpaImpl.java` | 16 | convention 11, persistence_query 3, suspicious 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/ProductRepositoryJpaImpl.java` | 14 | convention 6, persistence_query 6, other 2 |
| `backend:src/test/java/com/matimeline/eventmanager/architecture/ArchitectureTest.java` | 13 | convention 11, suspicious 1, test_case 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/CategoryDeleteReassignIntegrationTest.java` | 13 | convention 5, test_case 4, persistence_query 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java` | 12 | convention 8, config 2, other 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ProductArchivedDetailIntegrationTest.java` | 12 | test_case 10, convention 1, persistence_query 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/Event.java` | 11 | convention 9, other 1, suspicious 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/EventController.java` | 11 | convention 10, suspicious 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/RsaKeyMaterial.java` | 11 | convention 8, config 2, validation 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/LocalStorageAdapterTest.java` | 11 | test_case 10, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AvatarServiceImpl.java` | 10 | convention 9, config 1 |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/EventServiceImplTest.java` | 10 | convention 5, test_case 4, other 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryControllerTest.java` | 10 | convention 7, test_case 3 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/EventControllerOwnershipTest.java` | 10 | test_case 7, suspicious 2, convention 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/export/JsonExportRendererGoldenTest.java` | 10 | test_case 10 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/ProductArchivedFilterIntegrationTest.java` | 10 | test_case 7, other 1, persistence_query 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/export/ExportJob.java` | 9 | convention 9 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/LocalStorageAdapter.java` | 9 | convention 8, suspicious 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/JwksEndpointIntegrationTest.java` | 9 | test_case 6, convention 2, suspicious 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/RateLimitTunableCeilingTest.java` | 9 | test_case 8, config 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/EventServiceImpl.java` | 8 | convention 8 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/UserDataExportAssembler.java` | 8 | convention 5, persistence_query 2, config 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/CsvExportRenderer.java` | 8 | convention 7, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/utils/Utils.java` | 8 | convention 7, suspicious 1 |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/AsyncExportRunnerTest.java` | 8 | test_case 7, suspicious 1 |
| `backend:src/test/java/com/matimeline/eventmanager/build/NoExplicitDialectTest.java` | 8 | convention 7, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportServiceImpl.java` | 7 | convention 6, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/RecurrenceExpansionServiceImpl.java` | 7 | convention 7 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/EventService.java` | 7 | convention 5, other 1, suspicious 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ProductController.java` | 7 | convention 7 |
| `backend:src/test/java/com/matimeline/eventmanager/application/mappers/EventMapperTest.java` | 7 | test_case 5, convention 2 |
| `backend:src/test/java/com/matimeline/eventmanager/domain/models/export/ExportJobTest.java` | 7 | test_case 7 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/ProductEventCreationIntegrationTest.java` | 7 | test_case 7 |
| `backend:src/test/java/com/matimeline/eventmanager/support/AbstractPostgresIntegrationTest.java` | 7 | convention 5, config 2 |
| `backend:src/main/java/com/matimeline/eventmanager/application/mappers/EventMapper.java` | 6 | convention 3, suspicious 2, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/repositories/ProductRepository.java` | 6 | convention 3, persistence_query 2, suspicious 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/email/BrevoEmailService.java` | 6 | convention 5, config 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/ZipExportRenderer.java` | 6 | convention 3, other 3 |
| `backend:src/test/java/com/matimeline/eventmanager/architecture/ControllerRuleStrictnessTest.java` | 6 | convention 3, test_case 2, config 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/AccountDeletionIntegrationTest.java` | 6 | test_case 6 |
| `backend:src/test/java/com/matimeline/eventmanager/utils/UtilsTest.java` | 6 | test_case 6 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/EventResponse.java` | 5 | convention 4, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ErrorCode.java` | 5 | convention 5 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/GlobalExceptionHandler.java` | 5 | convention 4, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/config/DevCorsStartupLogger.java` | 5 | convention 4, config 1 |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/UserDataExportAssemblerTest.java` | 5 | test_case 5 |
| `backend:src/test/java/com/matimeline/eventmanager/architecture/FreezeStoreGuardTest.java` | 5 | convention 3, other 1, test_case 1 |
| `backend:src/test/java/com/matimeline/eventmanager/build/PomHygieneTest.java` | 5 | convention 3, other 1, test_case 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/UserDetailsServiceSingleBeanIntegrationTest.java` | 5 | convention 2, test_case 2, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/export/UserDataExport.java` | 4 | convention 4 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/repositories/EventRepository.java` | 4 | convention 3, suspicious 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/ExportRenderer.java` | 4 | convention 4 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/StoragePort.java` | 4 | convention 4 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/CategoryEntity.java` | 4 | convention 4 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/EventEntity.java` | 4 | convention 4 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/ExportJobEntity.java` | 4 | convention 4 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/ProductEntity.java` | 4 | convention 4 |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/SessionServiceImplTest.java` | 4 | test_case 3, suspicious 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/GlobalExceptionHandlerErrorCodeTest.java` | 4 | test_case 4 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/RateLimitingDisabledIntegrationTest.java` | 4 | test_case 2, config 1, suspicious 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/ExportJobResponse.java` | 3 | convention 3 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/RegisterRequest.java` | 3 | convention 3 |
| `backend:src/main/java/com/matimeline/eventmanager/application/mappers/ProductMapper.java` | 3 | convention 3 |
| `backend:src/main/java/com/matimeline/eventmanager/application/policy/PlanPolicy.java` | 3 | config 1, convention 1, suspicious 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ExportRendererRegistry.java` | 3 | convention 3 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/Product.java` | 3 | convention 2, suspicious 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/RecurrenceUnit.java` | 3 | convention 2, suspicious 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/export/ExportFormat.java` | 3 | convention 3 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/export/ExportFilenames.java` | 3 | convention 2, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/EventRepositoryJpaImpl.java` | 3 | persistence_query 2, convention 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/PasswordResetTokenEntity.java` | 3 | convention 2, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/SessionEntity.java` | 3 | convention 2, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/converters/ThemePreferenceConverter.java` | 3 | convention 3 |
| `backend:src/test/java/com/matimeline/archfixtures/FakeMisplacedAdvice.java` | 3 | convention 2, other 1 |
| `backend:src/test/java/com/matimeline/archfixtures/FakeMisplacedController.java` | 3 | convention 2, other 1 |
| `backend:src/test/java/com/matimeline/eventmanager/EventmanagerApplicationTests.java` | 3 | convention 1, other 1, test_case 1 |
| `backend:src/test/java/com/matimeline/eventmanager/application/policy/PlanPolicyTest.java` | 3 | test_case 3 |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/PasswordResetServiceImplTest.java` | 3 | test_case 3 |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/RecurrenceExpansionServiceImplTest.java` | 3 | test_case 3 |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/UserServiceImplTest.java` | 3 | test_case 3 |
| `backend:src/test/java/com/matimeline/eventmanager/domain/models/ProductCommandsTest.java` | 3 | test_case 2, suspicious 1 |
| `backend:src/test/java/com/matimeline/eventmanager/domain/models/export/UserDataExportTest.java` | 3 | test_case 3 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ProductControllerEventsListTest.java` | 3 | test_case 3 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ProductControllerPathOwnershipMatrixTest.java` | 3 | test_case 2, convention 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/email/BrevoHealthIndicatorTest.java` | 3 | test_case 2, suspicious 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/config/ClockConfigTest.java` | 3 | test_case 3 |
| `backend:src/main/java/com/matimeline/eventmanager/EventmanagerApplication.java` | 2 | convention 2 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/ArchivedProductResponse.java` | 2 | convention 2 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/DeleteAccountRequest.java` | 2 | convention 2 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/ProductCreationRequest.java` | 2 | convention 1, suspicious 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/ProductUpdateRequest.java` | 2 | convention 2 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/ResetPasswordRequest.java` | 2 | convention 2 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/SessionResponse.java` | 2 | convention 2 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/UserResponse.java` | 2 | convention 2 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/UserUpdateRequest.java` | 2 | convention 1, suspicious 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/mappers/CategoryMapper.java` | 2 | convention 1, persistence_query 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/mappers/PasswordResetTokenMapper.java` | 2 | convention 1, suspicious 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/mappers/SessionMapper.java` | 2 | convention 1, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/validation/StrongPassword.java` | 2 | convention 2 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/exceptions/EventQuotaExceededException.java` | 2 | convention 2 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/Category.java` | 2 | convention 1, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/ThemePreference.java` | 2 | convention 2 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/User.java` | 2 | convention 1, suspicious 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/repositories/UserRepository.java` | 2 | convention 2 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/AvatarService.java` | 2 | convention 2 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/ProductService.java` | 2 | convention 1, suspicious 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/UserService.java` | 2 | convention 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryController.java` | 2 | convention 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/mappers/EventCommandMapper.java` | 2 | convention 1, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/config/ClockConfig.java` | 2 | convention 1, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/config/DefaultTimeZoneLock.java` | 2 | convention 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/UserEntity.java` | 2 | convention 1, suspicious 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/CallerResolver.java` | 2 | convention 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/CustomUserDetails.java` | 2 | convention 1, suspicious 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/CustomUserDetailsService.java` | 2 | convention 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java` | 2 | config 1, convention 1 |
| `backend:src/test/java/com/matimeline/eventmanager/application/dtos/EventCreationRequestContractTest.java` | 2 | other 1, test_case 1 |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/ProductServiceImplQuotaBatchTest.java` | 2 | test_case 2 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/EventControllerValidationTest.java` | 2 | convention 1, test_case 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/email/BrevoEmailServiceHostileLocaleTest.java` | 2 | test_case 2 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/ProductUserNotNullConstraintIntegrationTest.java` | 2 | test_case 2 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/ProductUserNotNullMigrationRerunIntegrationTest.java` | 2 | convention 1, test_case 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/UserTierPersistenceIntegrationTest.java` | 2 | test_case 2 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/ClientIpAnonymizerTest.java` | 2 | other 1, test_case 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/ArchivedProductDetailResponse.java` | 1 | convention 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/AuthRequest.java` | 1 | suspicious 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/AuthResponse.java` | 1 | convention 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/CategoryRequest.java` | 1 | convention 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/CategoryUpdateRequest.java` | 1 | convention 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/ChangePasswordRequest.java` | 1 | convention 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/EventCreationRequest.java` | 1 | convention 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/JwkResponse.java` | 1 | convention 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/JwksResponse.java` | 1 | convention 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/RecurrencePreviewResponse.java` | 1 | convention 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/UpdatePreferencesRequest.java` | 1 | convention 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/mappers/UserMapper.java` | 1 | convention 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/exceptions/ProductNotFoundException.java` | 1 | convention 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/EventCreateCommand.java` | 1 | convention 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/EventUpdateCommand.java` | 1 | convention 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/ProductCreateCommand.java` | 1 | convention 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/ProductUpdateCommand.java` | 1 | convention 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/UserTier.java` | 1 | convention 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/export/RenderedExport.java` | 1 | convention 1 |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/fixtures/FakeConcreteServiceImpl.java` | 1 | other 1 |
| `backend:src/test/java/com/matimeline/eventmanager/domain/models/ThemePreferenceTest.java` | 1 | test_case 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/GlobalExceptionHandlerValidationTest.java` | 1 | test_case 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/fixtures/FakeControllerUsingServiceImpl.java` | 1 | convention 1 |

## Lignes rétrogradées {#t-demoted_lines}

| Section | Ligne | Motif |
|---|---|---|
| rules | - Un conflit de verrou optimiste sur un événement lève EventConflictException avec l'état et la version du serveur. [#706deb2946cbc390-1] | deducible |
| rules | - Le type d'un avatar (JPEG, PNG, WebP) se déduit de ses octets et non des déclarations du client. [#eed71e5fe54ebc4c-1] [#7ad98dadd151539e-2] [#2f88ba661d416e11-1] | deducible |
| tests | - Les tests fixent le 403 sans appel au service sur l'événement d'autrui, et le 404 sur le détail archivé d'autrui. [#d2d920c619e1501c-1] [#1a5f0ca741d7023c-1] | deducible |
| tests | - Selon un commentaire, le compte témoin est semé sans événements pour que `fk_events_product` ne masque pas une purge trop large. [#80de83998f7d8b90-3] | deducible |
| tests | - Les tests fixent un JWKS sans paramètre privé, une erreur de clé qui tait sa valeur et une `JwtException` sur jeton vide. [#79f9cb61c8ea5bd6-1] [#8d1256177e1a2b3a-1] [#f596a9537d38c223-1] | deducible |
| tests | - Le fichier de référence de l'export n'admet que des adresses et des UUID synthétiques. [#012f1476814cd58b-1] [#012f1476814cd58b-2] | deducible |

## Validations {#t-validation}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/RsaKeyMaterial.java:184-190` | Un modulus RSA plus court que MIN_MODULUS_BITS est refusé par une GeneralSecurityException dont le message est construit à partir de la taille, sans valeur de clé. | [#13ca8a70bb1017d7-1] |

## Faits suspects {#t-suspicious}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/AuthRequest.java:7-8` | Les messages de validation d'AuthRequest sont en anglais, alors que le message de la contrainte StrongPassword est en français. | [#7b325878a35f1cd9-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/ProductCreationRequest.java:32` | Le champ events est une liste de EventCreationRequest sans annotation @Valid dans ce fichier, donc les contraintes des éléments ne sont pas déclenchées par cette classe seule. | [#d58358f7f920e99c-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/UserUpdateRequest.java:15-25` | Les contraintes name, username et email sont dupliquées à l'identique entre UserUpdateRequest et RegisterRequest, sans classe de base ni annotation partagée. | [#b37dcc376a256425-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/mappers/EventMapper.java:13` | EventMapper et ProductMapper indentent avec deux espaces, alors que UserMapper et UserResponse indentent avec quatre espaces. | [#54469c34d2df645e-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/mappers/EventMapper.java:32` | Le corps de toDomain est indenté à 6 espaces, alors que les autres fichiers de ce lot utilisent 4 espaces. | [#54469c34d2df645e-2] |
| `backend:src/main/java/com/matimeline/eventmanager/application/mappers/PasswordResetTokenMapper.java:5-6` | Le mapper de application importe directement l'entité JPA PasswordResetTokenEntity depuis le package infrastructure, ce qui est un écart à la séparation des couches à vérifier au regard de la règle hexagonale. | [#4f2220ade3e1f28a-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/policy/PlanPolicy.java:14-18` | La javadoc signale une limite connue : le décompte d'événements se fait sans verrou, donc des créations simultanées peuvent dépasser le plafond, point à traiter avant l'activation de la monétisation. | [#4e600512eb9ee88d-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ProductServiceImpl.java:89` | Le commentaire renvoie à une ligne « L63 » qui ne correspond plus au code visé, la référence est périmée. | [#356115a38b706fe0-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ProductServiceImpl.java:98` | Le constructeur Event est appelé ici avec 11 arguments, sans color ni archived, alors que EventServiceImpl.createEvent en passe 14 : écart de construction entre les deux services. | [#356115a38b706fe0-2] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/Event.java:83` | Le setter de Event s'appelle setProduct, alors que le champ et le getter s'appellent productId et getProductId. | [#92290e00ccdddfec-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/Product.java:66-68` | addEvent appelle events.add sans contrôle de nullité, alors que hasEvents teste la nullité de la même liste. | [#7609dab35d65be14-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/RecurrenceUnit.java:11-12` | Le commentaire de l'enum signale que recurrenceUnit ne doit pas être confondu avec durationUnit, qui reste une String libre distincte. | [#1608f5ebcc4a8f0b-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/User.java:89-95` | La javadoc de withThemePreference signale une dette gelée, dont le respect est contrôlé par ArchitectureTest. | [#a4ac4a7cc27abeed-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/repositories/EventRepository.java:37-39` | La javadoc de deleteByIdReturningRowCount signale une perte assumée du verrou optimiste, à relire avec le test cité dans le commentaire. | [#3192581c3303835b-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/repositories/ProductRepository.java:40` | deleteById renvoie void, alors que deleteAllByUserId et updateCategoryForProducts renvoient le nombre de lignes touchées. | [#9b7746546e555a11-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/EventService.java:24` | Écart de nommage : cette méthode de liste porte le préfixe Domain dans son nom, alors que les autres méthodes de recherche de la même interface (findEventById, findVersionById) n'en ont pas. | [#e80527f303f09257-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/ProductService.java:14-20` | La javadoc de ProductService est rédigée en anglais, alors que la javadoc des ports EventRepository et UserRepository est en français. | [#31bf259fc45c65c4-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/LocalStorageAdapter.java:114-115` | Le commentaire signale qu'un fichier .part resté après un arrêt brutal du processus n'est pas nettoyé, la purge des exports ne balayant pas le dossier. | [#381de5f82f4b6817-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/AuthController.java:65` | Le paramètre CustomUserDetailsService userDetailsService du constructeur n'est jamais affecté à un champ, il est donc inutilisé. | [#e12ca633078ebb87-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/EventController.java:58-61` | La vérification de propriété est écrite en ligne dans createEvent et répétée presque à l'identique dans checkEventOwnership, sans helper commun. | [#1317ea35e0aad668-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/UserRepositoryJpaImpl.java:71-77` | Un commentaire signale qu'une entité reconstruite via le mapper a une version nulle, ce qui fait router save vers persist et lever une erreur sur un id déjà assigné. | [#0b75615d5a53d17a-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/UserRepositoryJpaImpl.java:107` | Le mapping de themePreference et tier est fait hors de UserMapper pour ne pas ajouter de dépendance application vers infrastructure, car ArchitectureTest signale cette dépendance comme dette gelée. | [#c80d27d6b30ff41c-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/UserEntity.java:47-51` | Le commentaire cite la migration V17 pour la colonne tier, alors que les notes du projet indiquent V17 comme prochaine migration à créer. Il faut vérifier que V17 existe. | [#08e56129443b6fcf-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/CustomUserDetails.java:40-59` | Les quatre flags de UserDetails renvoient true, et un commentaire indique que la logique reste à implémenter. | [#0322518d1bd1aa5e-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:205-216` | La surcharge generateToken(String) ne pose aucun claim jti, alors que le commentaire de la surcharge Authentication affirme que chaque jeton émis en porte un. | [#46b3392f051dc8d7-1] |
| `backend:src/main/java/com/matimeline/eventmanager/utils/Utils.java:21-22` | Le commentaire de validateEventType indique qu'une DataIntegrityViolationException non gérée serait masquée en 401 par le dispatch /error, et renvoie à SecurityConfig. | [#b88b2f870d7e4421-2] |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/AsyncExportRunnerTest.java:47` | Un test de la couche application importe LocalStorageAdapter de infrastructure, écart à la séparation des couches observée ailleurs dans le lot. | [#f797543a3fe37d56-1] |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/ProductServiceImplTest.java:14` | L'import org.mockito.ArgumentCaptor est placé avant les imports java.util, hors du groupe des imports org.mockito (lignes 24-25), ce qui s'écarte de l'ordre des imports du reste du fichier. | [#f66db36b899cb58d-1] |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/ProductServiceImplTest.java:220-221` | Le test écrit le nom pleinement qualifié de Event en ligne alors que la classe est déjà importée ligne 32, ce qui s'écarte de l'usage d'import observé dans le reste du fichier. | [#e36f5adf028b56e4-1] |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/SessionServiceImplTest.java:3` | Ce test utilise les assertions JUnit, alors que EventCreationRequestContractTest utilise AssertJ, ce qui fait un écart entre les deux tests du lot. | [#d468f061532819b7-1] |
| `backend:src/test/java/com/matimeline/eventmanager/architecture/ArchitectureTest.java:32` | La Javadoc de la classe renvoie à RECOMMAND_FOLLOWUP, une référence qui n'apparaît dans aucun fichier du lot et ne peut pas être vérifiée ici. | [#0fb916843058ded3-4] |
| `backend:src/test/java/com/matimeline/eventmanager/build/BomDriftTest.java:109-112` | La garde Flyway ne vérifie que la version de flyway-core et ne garantit pas la présence du module flyway-database-postgresql, dont la vérification est laissée aux tests Testcontainers. | [#34e020d21533d9ac-3] |
| `backend:src/test/java/com/matimeline/eventmanager/domain/models/ProductCommandsTest.java:3` | Ce test utilise AssertJ, alors que ThemePreferenceTest et ExportJobTest utilisent les Assertions de JUnit Jupiter. | [#1300291d42914575-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/EventControllerOwnershipTest.java:102` | Le test utilise des noms pleinement qualifiés (java.util.List.of, java.time.LocalDate) au lieu d'imports, alors que le reste du fichier importe ses types. | [#893901496dd94b39-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/EventControllerOwnershipTest.java:158-165` | Le scénario propriétaire répète à l'identique le stubbing déjà factorisé dans stubCrossUserOwnership, au lieu de réutiliser le helper pour la partie propriétaire. | [#dfae44a6a52f11fd-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/JwksEndpointIntegrationTest.java:64-70` | La javadoc du test avertit de ne pas modifier l'assertion de statut 200 si le test renvoie 401, car la whitelist de SecurityConfig serait en cause. | [#cc9391c653069640-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ProductControllerOwnershipTest.java:126` | Le fichier utilise un nom pleinement qualifié dans le corps d'un test (java.util.ArrayList), alors que les imports sont déclarés en tête, ce qui s'écarte du reste du fichier. | [#6361daf3d63fc306-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ProductControllerOwnershipTest.java:401-402` | Ce test et celui de la ligne 491 recréent un MockMvc local avec un nouveau ProductController au lieu d'utiliser le champ mockMvc construit dans setUp. | [#b62a7c85c92e028e-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ProductControllerOwnershipTest.java:489-490` | Le test crée un mock de ProductService avec org.mockito.Mockito.mock en nom pleinement qualifié, alors que la classe importe déjà les méthodes statiques de Mockito en tête. | [#fa423788e0254de2-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/email/BrevoHealthIndicatorTest.java:6-7` | L'import org.springframework.boot.health.contributor ne correspond peut-être pas à Spring Boot 3.4.13 indiqué dans les notes du projet. Cette version n'est pas vérifiée ici. | [#c9d81d542fd7b219-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/CategoryDeleteReassignIntegrationTest.java:34-36` | La javadoc de la classe cite Flyway V1..V8, alors que le dossier de migrations contient désormais des versions plus récentes, ce qui fait un écart avec le code actuel. | [#8007fdf1da2f5027-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/CategoryDeleteReassignIntegrationTest.java:355-359` | Un commentaire de test indique que le service ne revérifie pas la propriété de la catégorie et que le 403 est porté par le contrôleur. | [#639e1e6fae5358e0-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/ProductArchivedFilterIntegrationTest.java:35` | Le commentaire de classe cite Flyway V1..V7 seulement, et aucune mise à jour de cette numérotation n'apparaît dans le fichier. | [#023c0677862d0e7c-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceRs256Test.java:154-156` | Ce test recrée un KeyPairGenerator RSA 2048 en ligne au lieu d'appeler le helper newKeyPair() défini plus haut dans la même classe. | [#b1f26d4df009cc4a-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceRs256Test.java:355-359` | Ce test reconstruit un UserDetails alice en ligne au lieu d'appeler le helper alice() déjà défini dans la classe. | [#82ae2d4a98b3022b-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/RateLimitingDisabledIntegrationTest.java:8` | L'import org.springframework.boot.webmvc.test.autoconfigure ne correspond peut-être pas à Spring Boot 3.4.13 indiqué dans les notes du projet. Cette version n'est pas vérifiée ici. | [#be83eaf46bae5d54-1] |

## Requêtes de persistance {#t-persistence_query}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/mappers/CategoryMapper.java:23-25` | Commentaire : toEntity ne rattache pas le propriétaire, le rattachement se fait côté repository via entityManager.getReference à partir de l'ownerId. | [#4c0af118243a6b48-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/UserDataExportAssembler.java:55` | Le compte d'événements délègue à productRepository.countEventsByUserId, sans charger les produits dans l'assembleur. | [#ad3b2ef0a331ecd3-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/UserDataExportAssembler.java:69` | La lecture des produits boucle par page sur findByUserId(ownerId, page, PRODUCT_BATCH_SIZE) et s'arrête dès qu'un lot est plus court que la taille demandée. | [#54b9d0b674d660de-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/repositories/ProductRepository.java:71` | Les comptages par catégorie pour un utilisateur sont faits en une requête groupée renvoyant une Map, dont les catégories sans produit sont absentes. | [#5604227826e2474a-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/repositories/ProductRepository.java:97` | Javadoc : Les requêtes qui doivent voir les produits archivés, masqués par @SQLRestriction, sont écrites en SQL natif avec un filtre archived posé à la main. | [#a1a8926114a48638-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/EventRepositoryJpaImpl.java:169-175` | Les requêtes de comptage sont des JPQL en chaîne passées à entityManager.createQuery avec le type de retour en second argument, le paramètre nommé posé par setParameter, puis le résultat lu par getSingleResult. | [#60a63c56d1f79db0-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/EventRepositoryJpaImpl.java:179-180` | La lecture par identifiant délègue à super.findById de SimpleJpaRepository, et l'entité trouvée est ensuite convertie par eventMapper en modèle de domaine. | [#241827d4d4210b33-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/ProductRepositoryJpaImpl.java:76` | Les requêtes JPQL de cette couche s'écrivent en chaîne avec entityManager.createQuery(jpql, type), un paramètre nommé (:userId) posé par setParameter, puis getSingleResult ou getResultList. | [#84f409805e30bbe3-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/ProductRepositoryJpaImpl.java:86` | La requête paginant les identifiants de produits trie sur p.id (ORDER BY p.id) pour obtenir un ordre stable. | [#3b913557cfa4f0e5-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/ProductRepositoryJpaImpl.java:89` | La pagination des produits d'un utilisateur se fait en deux requêtes : les identifiants sont paginés avec setFirstResult(page * size) et setMaxResults(size), la commande au commentaire précisant qu'une pagination de LEFT JOIN FETCH de collection se ferait en mémoire. | [#3b913557cfa4f0e5-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/ProductRepositoryJpaImpl.java:96` | La seconde requête de pagination charge les produits de la page avec SELECT DISTINCT p suivi de LEFT JOIN FETCH p.events, la clause WHERE filtrant sur p.user.id et p.id IN :ids. | [#3b913557cfa4f0e5-3] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/ProductRepositoryJpaImpl.java:300` | Les lectures d'archivés de cet adaptateur passent par entityManager.createNativeQuery avec une entité cible, des paramètres nommés posés par setParameter et le prédicat archived = true dans le SQL, car @SQLRestriction masque les archivés en HQL et findById. | [#04c5835db1c5c76b-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/ProductRepositoryJpaImpl.java:316` | Les événements d'un archivé sont lus par une requête native sur la table events, filtrée par product_id et triée par start_date puis id, avec EventEntity.class comme type de résultat. | [#04c5835db1c5c76b-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/UserRepositoryJpaImpl.java:36` | Les recherches par champ métier utilisent une JPQL écrite en chaîne avec paramètre nommé via entityManager.createQuery, getResultList, puis Optional.empty si la liste est vide ou le premier élément convertit en domaine. | [#7eb991e8170a2193-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/UserRepositoryJpaImpl.java:51` | Commentaire : La recherche par email lit le résultat avec getResultList puis le premier élément, et non getSingleResult, même lorsqu'une contrainte unique garantit au plus un résultat. | [#b347d0f6255939c8-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/UserRepositoryJpaImpl.java:153` | La suppression d'un utilisateur surcharge deleteById avec une requête native DELETE bindée et executeUpdate, sans passer par SimpleJpaRepository, et laisse les enfants non cascade au service. | [#532a4737c8a07e80-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ProductArchivedDetailIntegrationTest.java:104-109` | La vérification d'état en base passe par une requête native scalaire sur em (getSingleResult), et non par le repository. | [#1dca422aecf95eee-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/CategoryDeleteReassignIntegrationTest.java:99-107` | Le comptage de produits dans les tests passe par une requête SQL native via em.createNativeQuery, pour voir aussi les produits archivés. | [#9bbe4b9f50aed966-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/CategoryDeleteReassignIntegrationTest.java:186-187` | Commentaire : Une requête native est utilisée dans les tests pour contourner @SQLRestriction et compter aussi les produits archivés. | [#75b3d2ac8a8c86a7-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/ProductArchivedFilterIntegrationTest.java:217-218` | Pour vérifier la présence physique d'une ligne archivée, le test lit la table par em.createNativeQuery avec un paramètre nommé. | [#9e97158c12a8a368-1] |

## Configuration {#t-config}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/policy/PlanPolicy.java:30-32` | Les seuils de monétisation sont lus par @Value avec des valeurs par défaut : app.monetization.enabled à false, app.monetization.free-limit à 20 et app.monetization.plus-limit à 200. | [#6b4c945219ed2479-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java:50` | Le plafond d'événements est lu par @Value sur la propriété app.export.max-events, avec 100000 comme valeur par défaut. | [#c1746fd053bf151d-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AvatarServiceImpl.java:44` | La propriété app.storage.avatar-max-bytes a une valeur par défaut de 5242880 octets (5 Mo). | [#2f88ba661d416e11-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/UserDataExportAssembler.java:35` | La taille de lot de lecture des produits est une constante publique PRODUCT_BATCH_SIZE fixée à 500. | [#ca55527408e253e0-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/AuthController.java:77` | La durée de vie du cookie JWT est une constante de 2 jours exprimée en secondes, soit 60 × 60 × 24 × 2. | [#546ecf09b0a4e9ab-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/AuthController.java:82-86` | Les attributs Secure et Domain du cookie JWT sont lus par @Value depuis les propriétés app.cookie.secure et app.cookie.domain, définies par profil. | [#f60859aa5d8b4aff-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/email/BrevoEmailService.java:68-71` | Un adaptateur de cette couche reçoit ses paramètres externes par constructeur via @Value avec une valeur par défaut, par exemple brevo.api.key vide par défaut. | [#6f7f1c03462890c6-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/config/DevCorsStartupLogger.java:25` | Le logger de démarrage CORS n'est actif qu'en profil dev hors profil e2e, déclaré par l'annotation @Profile. | [#1dec19dbcf2e4e7e-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:43` | La clé privée de signature se lit via @Value avec la propriété jwt.private-key, dont la valeur par défaut est vide, ce qui déclenche une paire RSA éphémère. | [#891330b9b1514b8d-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java:52` | La clé publique précédente, utilisée pour la rotation, se lit via @Value avec la propriété jwt.previous-public-key et une valeur par défaut vide. | [#4779a60e4f36c94a-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/RsaKeyMaterial.java:50-53` | La taille minimale du modulus est fixée à 2048 bits, et les paires éphémères sont générées sur EPHEMERAL_KEY_BITS également à 2048. | [#8e460cfa0d38cc5a-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/RsaKeyMaterial.java:99-103` | Javadoc : La paire éphémère n'est générée que lorsqu'aucune clé n'est configurée, et le profil prod impose une clé explicite selon ProfileSafetyGuard. | [#edcab557b4d9c282-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/SecurityConfig.java:80` | La propriété app.cors.allowed-origins est lue par une expression de placeholder publique dont la valeur par défaut est http://localhost:3000. | [#f6eff35f5e88fbf7-1] |
| `backend:src/test/java/com/matimeline/eventmanager/architecture/ControllerRuleStrictnessTest.java:38-39` | Les tests de gel activent la création de store via la propriété ArchConfiguration freeze.store.default.allowStoreCreation, réglée à true dans le test. | [#9718cfa53c50b2e2-2] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceRs256Test.java:300-310` | La taille minimale de clé RSA acceptée est 2048 bits, et un test génère une clé 1024 bits pour attendre une IllegalStateException dont le message mentionne 2048. | [#cbb6a95eeba00a25-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceRs256Test.java:366-376` | Commentaire : Une clé vide ou blanche déclenche une paire RSA éphémère en dev et en test, et deux instances produisent deux paires distinctes. | [#1b55f55ba2c415ec-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/RateLimitTunableCeilingTest.java:172-178` | Chaque créneau de limitation a une clé app.rate-limit.<créneau>-per-minute, une variable d'environnement APP_RATE_LIMIT_<CRÉNEAU>_PER_MINUTE et un plafond par défaut DEFAULT_<CRÉNEAU>_PER_MINUTE de RateLimitingFilter. | [#041f332d5d9bd462-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/RateLimitingDisabledIntegrationTest.java:22-30` | La propriété app.rate-limit.enabled est forcée à false par @TestPropertySource dans ce test, la valeur par défaut étant true. | [#4557ea74e00d46f6-1] |
| `backend:src/test/java/com/matimeline/eventmanager/support/AbstractPostgresIntegrationTest.java:25-27` | Javadoc : Le profil test démarre Postgres officiel avec Flyway qui rejoue V1 puis V2 sur un schéma vierge, Hibernate en ddl-auto=validate, sans H2. | [#f80eb06fa76e91f7-1] |
| `backend:src/test/java/com/matimeline/eventmanager/support/AbstractPostgresIntegrationTest.java:40-44` | Javadoc : Les coordonnées du conteneur écrasent, avant le démarrage du contexte, les valeurs par défaut localhost:5432/eventmanager de application.properties. | [#5ae938dd8089dc1e-1] |
