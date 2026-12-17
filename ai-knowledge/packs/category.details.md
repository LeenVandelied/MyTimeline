# Annexe : category

## Index des fichiers {#files-index}

| Fichier | Faits | Sortes |
|---|---|---|
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/CategoryDeleteReassignIntegrationTest.java` | 34 | test_case 14, convention 8, business_rule 5 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryControllerTest.java` | 31 | test_case 12, convention 9, role_check 7 |
| `frontend:services/categoryService.ts` | 18 | business_rule 6, other 5, convention 4 |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/CategoryServiceImplTest.java` | 13 | test_case 9, convention 2, business_rule 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryController.java` | 12 | endpoint 6, role_check 5, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/CategoryServiceImpl.java` | 11 | validation 4, business_rule 3, service_method 3 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/CategoryRepositoryJpaImpl.java` | 9 | persistence_query 5, business_rule 2, suspicious 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/CategoryEntity.java` | 8 | convention 3, entity 3, config 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/CategoryRequest.java` | 4 | validation 2, convention 1, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/CategoryResponse.java` | 4 | business_rule 3, entity 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/repositories/CategoryRepository.java` | 4 | other 4 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/CategoryUpdateRequest.java` | 3 | convention 1, other 1, validation 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/mappers/CategoryMapper.java` | 3 | convention 1, other 1, persistence_query 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/Category.java` | 3 | convention 1, entity 1, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/services/CategoryService.java` | 3 | other 3 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/exceptions/CategoryInUseException.java` | 2 | other 2 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/exceptions/CategoryNameConflictException.java` | 2 | other 2 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/CategoryProductCounts.java` | 2 | business_rule 1, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/exceptions/CategoryNotFoundException.java` | 1 | other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/exceptions/CategoryReassignTargetInvalidException.java` | 1 | other 1 |

## Structure (suite) {#t-structure_overflow}

| Pointeur | Symbole | Énoncé | Fait |
|---|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/CategoryEntity.java:32-38` | CategoryEntity.createdAt | createdAt est non modifiable et updatedAt est non nul, tous deux gérés par AuditingEntityListener. | [#0da2ea4cb7546332-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/CategoryResponse.java:32-45` | CategoryResponse | CategoryResponse expose id, name, color, description, un booléen system, et deux compteurs optionnels productCount et archivedProductCount. | [#c900077dbf944eb3-1] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/Category.java:5-12` | Category | Le modèle domaine Category porte id, name, color, description et ownerId, sans annotation de persistance. | [#054a3aaf703706f1-1] |

## Lignes rétrogradées {#t-demoted_lines}

| Section | Ligne | Motif |
|---|---|---|
| rules | - Les produits sont réassignés à la cible avant deleteById, dans la même transaction. [#00f0d055b04edef3-2] [#6e7fcbb795f82f39-1] | deducible |
| rules | - Avec compteurs, des counts nuls sont remplacés par CategoryProductCounts.EMPTY. [#ebeca9da61b1c1c7-1] | deducible |
| rules | - Le paramètre reassignToCategoryId n'est envoyé que si une cible est fournie. [#3a3600a3832a6249-1] | deducible |
| tests | - Avec une cible, tous les produits actifs et archivés migrent (l'archivé reste archivé) avant la suppression de la source. [#3840d7f06f853e2d-2] [#c8aa8d37f01818e5-2] | deducible |
| tests | - Un nom pris ne sauvegarde pas, une violation d'unicité au save devient un conflit de nom, un nom inchangé saute la vérification. [#12d114f406d44998-1] [#6514cb4f443c9f5a-1] [#1bdbbb2b2b4b24fe-2] | deducible |
| tests | - Un test de validation vérifie que le service n'est jamais appelé. [#backend-core/75fb71ff109cadc0-2] | deducible |

## Règles métier {#t-business_rule}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/CategoryResponse.java:39-45` | Les compteurs productCount et archivedProductCount sont retirés du JSON lorsqu'ils valent null. | [#9f4a8b97996679e0-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/CategoryResponse.java:48-57` | Sans compteurs, fromDomain renseigne system à vrai lorsque ownerId de la catégorie est nul, et laisse les deux compteurs à null. | [#aed0f568191a3034-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/CategoryResponse.java:60-70` | Avec compteurs, fromDomain remplace des counts nuls par CategoryProductCounts.EMPTY puis convertit active et archived en int. | [#ebeca9da61b1c1c7-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/CategoryServiceImpl.java:115-149` | deleteCategory lève CategoryNotFoundException si la catégorie n'existe pas. | [#3e67bbffd9fd5f2d-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/CategoryServiceImpl.java:123-130` | Si des produits référencent la catégorie et qu'aucune cible de réassignation n'est fournie, deleteCategory lève CategoryInUseException avec le nombre de produits. | [#00f0d055b04edef3-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/CategoryServiceImpl.java:145-148` | Les produits de la catégorie sont réassignés à la cible avant deleteById, dans la même transaction. | [#00f0d055b04edef3-2] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/CategoryProductCounts.java:29-31` | total additionne les produits actifs et archivés. | [#b5c50c99e560704c-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/CategoryRepositoryJpaImpl.java:90-115` | save charge l'entité gérée si l'id existe en base et recopie name, color, description et owner, sinon crée une nouvelle entité. | [#16a7922f922f3c0a-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/CategoryRepositoryJpaImpl.java:133-139` | applyOwner rattache le propriétaire via entityManager.getReference à partir de son id, et pose owner à null si ownerId est nul. | [#e93a533ed192fb19-1] |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/CategoryServiceImplTest.java:200-213` | Fixe que, lorsque des produits référencent la catégorie et qu'une cible est fournie, updateCategoryForProducts est appelé avant deleteById. | [#6e7fcbb795f82f39-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/CategoryDeleteReassignIntegrationTest.java:109` | Javadoc : Selon le commentaire BR-CAT-004, l'unicité du nom de catégorie s'applique par utilisateur, deux propriétaires distincts pouvant avoir le même nom. | [#a1737e6c6e07a1f7-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/CategoryDeleteReassignIntegrationTest.java:125-128` | Javadoc : Selon la javadoc, findByOwnerIdOrSystem ne renvoie que les catégories de l'appelant et les catégories système, jamais celles d'un autre utilisateur. | [#3c5b1df7c3fe2fd9-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/CategoryDeleteReassignIntegrationTest.java:150` | Javadoc : Selon le commentaire AP-CAT-05, supprimer une catégorie référencée sans cible renvoie 409 et ne supprime rien. | [#b9dc6ac3070fdcae-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/CategoryDeleteReassignIntegrationTest.java:166-169` | Javadoc : Selon la javadoc, la réassignation est atomique : les produits actifs et archivés migrent vers la cible avant la suppression de la source, en une transaction. | [#8a4c5a3dda6c60e1-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/CategoryDeleteReassignIntegrationTest.java:307-312` | Javadoc : Selon la javadoc, le comptage par catégorie doit être restreint à l'utilisateur appelant, car les catégories système sont partagées entre comptes. | [#719f4099ea964a36-1] |
| `frontend:services/categoryService.ts:15` | Les statuts HTTP 403, 404 et 409 sont définis comme attendus et ne déclenchent pas de journalisation. | [#4b3c68c8626b6d1c-1] |
| `frontend:services/categoryService.ts:27-31` | logUnexpected ne journalise rien pour les statuts attendus et journalise les autres erreurs avec un message assaini. | [#6ce801a7564c560f-1] |
| `frontend:services/categoryService.ts:36` | Javadoc : Selon la javadoc, GET /api/categories renvoie l'union des catégories appartenant à l'appelant et des catégories système. | [#75bd0ae3b51eebaf-1] |
| `frontend:services/categoryService.ts:76` | Javadoc : Selon la javadoc, la mise à jour exige owner_id égal au JWT, avec 403 sinon, et 404 si la catégorie est inexistante ou appartient à autrui. | [#73513e2015b86e8a-1] |
| `frontend:services/categoryService.ts:97-98` | Javadoc : Selon la javadoc, sans cible de réassignation le backend renvoie 409 si des produits référencent la catégorie. | [#3a3600a3832a6249-2] |
| `frontend:services/categoryService.ts:109-113` | Le paramètre de requête reassignToCategoryId n'est envoyé que si une cible de réassignation est fournie. | [#3a3600a3832a6249-1] |

## Validations {#t-validation}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/CategoryRequest.java:18-20` | Le champ name de CategoryRequest est obligatoire (@NotBlank) et limité à 255 caractères. | [#8e80ca46486e491b-2] |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/CategoryRequest.java:22-26` | Les champs color et description de CategoryRequest sont optionnels et limités à 255 caractères. | [#7de109025a456fb0-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/CategoryUpdateRequest.java:18-20` | Le champ name de CategoryUpdateRequest est obligatoire (@NotBlank) et limité à 255 caractères lors d'une mise à jour. | [#561baceb460ae705-2] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/CategoryServiceImpl.java:41-43` | Un nom déjà utilisé par une catégorie du même propriétaire est refusé à la création. | [#342e2f7788a4475a-2] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/CategoryServiceImpl.java:65-71` | L'unicité du nom n'est vérifiée lors d'une mise à jour que si le nom change, et une autre catégorie du même propriétaire portant ce nom provoque CategoryNameConflictException. | [#cdf300d7c27817be-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/CategoryServiceImpl.java:136-138` | Une cible de réassignation identique à la catégorie supprimée est refusée par CategoryReassignTargetInvalidException. | [#3e67bbffd9fd5f2d-3] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/CategoryServiceImpl.java:142-144` | La catégorie cible de réassignation doit exister, sinon CategoryNotFoundException est levée. | [#fbc822d2b906665b-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryControllerTest.java:305` | Fixe qu'un PATCH avec un nom vide renvoie 400 avant tout appel à updateCategory. | [#67d7538d6cd2b940-1] |
| `frontend:services/categoryService.ts:41-49` | getCategories valide la réponse avec categorySchema.array().parse et relance l'erreur en cas de non-conformité, après journalisation si elle est inattendue. | [#418e610ab2bc28a5-1] |

## Contrôles de rôle {#t-role_check}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryController.java:95` | GET /api/categories/{id} renvoie 404 si la catégorie est absente ou n'est ni possédée par le caller ni système. | [#d1b77c1fd8b164d0-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryController.java:103` | Si aucun utilisateur n'est résolu depuis le JWT, la méthode PATCH renvoie 401 sans appeler le service. | [#ffff8cb1f53c34f1-2] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryController.java:146` | Si reassignToCategoryId est fourni, la catégorie cible doit exister (404) et appartenir au caller (403). | [#c3f8c255fa64dbd4-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryController.java:160` | Une catégorie est considérée possédée uniquement si son ownerId est non nul et égal à l'id du caller, ce qui exclut les catégories système. | [#fcf1b8c6dbffd7fb-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryController.java:169` | Une catégorie est visible en lecture si son ownerId est nul ou égal à l'id du caller. | [#45903f846bdb1978-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryControllerTest.java:137` | Sans cookie jwt, GET /api/categories répond 401 et le service de catégories n'est pas appelé. | [#integrations/6fc689174ba67f7f-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryControllerTest.java:265` | GET d'une catégorie appartenant à un autre utilisateur renvoie 404 dans ce test. | [#integrations/1d6d36edfc9e1f2d-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryControllerTest.java:329` | Fixe que PATCH sur une catégorie appartenant à un autre utilisateur renvoie 403 et n'appelle pas updateCategory. | [#adbb3553b558f109-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryControllerTest.java:336` | PATCH d'une catégorie appartenant à un autre utilisateur renvoie 403 et updateCategory n'est pas appelé. | [#integrations/7e1dd26487b95a33-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryControllerTest.java:345` | Fixe que PATCH sur une catégorie système (ownerId null) renvoie 403 et n'appelle pas updateCategory. | [#5217a478cce95886-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryControllerTest.java:451` | Fixe que DELETE avec une cible de réassignation appartenant à un autre utilisateur renvoie 403 et n'appelle pas deleteCategory. | [#1bcba06ae8e16148-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryControllerTest.java:455` | Fixe que DELETE d'une catégorie appartenant à un autre utilisateur renvoie 403 et n'appelle pas deleteCategory. | [#9234b7695ca211b0-1] |

## Faits suspects {#t-suspicious}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/services/CategoryServiceImpl.java:103-113` | getCategoryByName délègue à findDomainCategoryByName, recherche qui ne filtre pas par propriétaire dans le repository JPA. | [#a3a17d70cd819cd5-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/CategoryRepositoryJpaImpl.java:40-54` | Le fichier contient un commentaire qui qualifie findDomainCategoryByName de legacy non scopé par propriétaire, et la requête JPQL ne filtre pas sur owner. | [#25c0b5b76c901770-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/CategoryRepositoryJpaImpl.java:111-114` | Si l'id domaine n'existe pas en base, le chemin de création réutilise cet id via toEntity sans l'effacer. | [#7b6ce2f6cec0ab25-2] |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/CategoryServiceImplTest.java:264-265` | Le commentaire annonce un rollback de la réassignation par la transaction, or le test utilise des mocks et ne vérifie que la propagation de l'exception et l'appel à updateCategoryForProducts, sans contrôle du rollback. | [#bb9ca85f967ae0d7-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryControllerTest.java:260` | Pour une catégorie d'un autre utilisateur, le test GET attend 404 alors que les tests PATCH et DELETE voisins attendent 403, sans que le code de test explique l'écart. | [#integrations/116d755a418b2146-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/CategoryDeleteReassignIntegrationTest.java:34-36` | La javadoc de la classe cite Flyway V1..V8, alors que le dossier de migrations contient désormais des versions plus récentes, ce qui fait un écart avec le code actuel. | [#backend-core/8007fdf1da2f5027-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/CategoryDeleteReassignIntegrationTest.java:357` | La javadoc indique que le service ne revérifie pas la propriété et s'appuie seulement sur existsById, la protection reposant sur le contrôleur. | [#83c43e85f89e84c4-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/CategoryDeleteReassignIntegrationTest.java:391-392` | La javadoc signale que updateCategoryForProducts est un UPDATE natif sans filtre utilisateur, la protection reposant sur le contrôle de propriété de la cible dans le contrôleur. | [#8d725fd4b0fd47c6-1] |

## Méthodes de service {#t-service_method}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/services/CategoryServiceImpl.java:56-84` | updateCategory lève CategoryNotFoundException si la catégorie est absente, puis applique name, color et description et enregistre la catégorie. | [#583475e7062a5eb3-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/CategoryServiceImpl.java:86-91` | getCategoriesForOwner renvoie les catégories du caller et les catégories système via findByOwnerIdOrSystem. | [#e058eec72b9dbdf2-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/CategoryServiceImpl.java:93-101` | getProductCountsForOwner délègue au port productRepository.countByCategoryForUser, en lecture seule, sans recalcul à partir de countByCategoryId. | [#0f363444e8ef529b-1] |
| `frontend:services/categoryService.ts:80-92` | updateCategory envoie PATCH /categories/{id} avec la mise à jour partielle et valide la réponse avec categorySchema. | [#5324d5474548a79d-1] |
| `frontend:services/categoryService.ts:104-118` | deleteCategory envoie DELETE /categories/{id} via apiClient et relance l'erreur pour l'affichage inline. | [#4e18165a1bd821ee-1] |

## Requêtes de persistance {#t-persistence_query}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/mappers/CategoryMapper.java:23-25` | Commentaire : toEntity ne rattache pas le propriétaire, le rattachement se fait côté repository via entityManager.getReference à partir de l'ownerId. | [#backend-core/4c0af118243a6b48-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/CategoryRepositoryJpaImpl.java:19-22` | CategoryRepositoryJpaImpl étend SimpleJpaRepository et implémente le port CategoryRepository. | [#fff4e0646098d59b-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/CategoryRepositoryJpaImpl.java:45-49` | findDomainCategoryByName exécute la JPQL SELECT c FROM CategoryEntity c WHERE c.name = :catName, limitée à un résultat. | [#8385e9b5dcab4425-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/CategoryRepositoryJpaImpl.java:61-68` | findByOwnerAndName exécute une JPQL filtrée sur c.owner.id et c.name, limitée à un résultat. | [#ff43554225b43360-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/CategoryRepositoryJpaImpl.java:79-84` | findByOwnerIdOrSystem exécute une JPQL qui renvoie les catégories dont owner.id vaut ownerId ou dont owner est nul. | [#1dd00a56a635f954-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/CategoryRepositoryJpaImpl.java:122-126` | deleteAllByOwnerId exécute la requête native DELETE FROM categories WHERE owner_id = :ownerId et renvoie le nombre de lignes supprimées. | [#a01bd544d0491d97-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/CategoryDeleteReassignIntegrationTest.java:100-107` | Le helper countProducts exécute un SQL natif qui compte les produits d'une catégorie filtrés par leur indicateur archived. | [#c3f79082b3a05424-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/CategoryDeleteReassignIntegrationTest.java:186-187` | Commentaire : Une requête native est utilisée dans les tests pour contourner @SQLRestriction et compter aussi les produits archivés. | [#backend-core/75b3d2ac8a8c86a7-1] |

## Configuration {#t-config}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/CategoryEntity.java:40-42` | Le champ version porte @Version et ne peut pas être nul, ce qui active le verrouillage optimiste. | [#2e4940d72431828b-1] |

## Conventions {#t-convention}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/CategoryRequest.java:16-20` | Un DTO de requête est une classe simple sans Lombok, dont les contraintes jakarta.validation sont posées sur les champs, avec des getters et setters écrits à la main. | [#backend-core/573a55d2f0e0cdad-4] |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/CategoryUpdateRequest.java:12-14` | Javadoc : Un DTO de mise à jour PATCH porte tous les champs, et une valeur null sur color ou description efface la valeur cible. | [#backend-core/58ec2cfab8be5abc-1] |
| `backend:src/main/java/com/matimeline/eventmanager/application/mappers/CategoryMapper.java:11-19` | Pour une relation LAZY, le mapper lit l'identifiant avec getId() sur le proxy sans charger la relation, et renvoie null si la relation est absente. | [#backend-core/4a1a214e2e2d8711-2] |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/Category.java:26-29` | Un modèle domaine déclare plusieurs constructeurs qui se délèguent par this(...), du plus court au plus complet, avec des accesseurs get et set écrits sur plusieurs lignes. | [#backend-core/c05bf43c9552c3c8-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/CategoryEntity.java:12-15` | Une entité JPA déclare @Entity, @Table avec un nom de table en minuscules, et @EntityListeners(AuditingEntityListener.class) pour l'audit. | [#backend-core/794793eb090afaf8-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/CategoryEntity.java:17-42` | L'identifiant d'une entité est un UUID annoté @GeneratedValue(strategy = GenerationType.AUTO), les dates sont annotées @CreatedDate et @LastModifiedDate, et le verrou optimiste est un Integer annoté @Version. | [#backend-core/cbc477c31e33275c-1] |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/CategoryEntity.java:96-107` | equals compare l'id seulement s'il est non nul, et hashCode renvoie le hash de la classe. | [#backend-core/cfbab8fee77f3517-1] |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/CategoryServiceImplTest.java:35-37` | Javadoc : Selon la javadoc, la classe couvre l'unicité du nom par owner (BR-CAT-004), la réassignation atomique avant suppression et la propagation d'échec avec rollback. | [#df0c09d604e72003-1] |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/CategoryServiceImplTest.java:38` | La classe de test utilise l'extension MockitoExtension avec des dépendances mockées CategoryRepository et ProductRepository. | [#e545aa5d220c1376-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryControllerTest.java:49-53` | Un test de contrôleur de la couche infrastructure utilise MockitoExtension et déclare les services et le CallerResolver comme champs annotés @Mock. | [#backend-core/0ade4231f006ea16-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryControllerTest.java:61-66` | Un test de contrôleur instancie le contrôleur à la main par son constructeur, puis construit un MockMvc standaloneSetup avec le GlobalExceptionHandler en controller advice. | [#backend-core/28333728bd072ed2-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryControllerTest.java:64` | Le test monte le contrôleur en standalone MockMvc avec GlobalExceptionHandler comme controller advice. | [#80d24cafb94faa01-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryControllerTest.java:72-77` | L'identité de l'appelant est résolue via CallerResolver, et le test la fixe par un stub de currentUser() ; sans ce stub, Mockito renvoie Optional.empty() et le contrôleur répond 401. | [#backend-core/393bb524bf62eb13-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryControllerTest.java:72` | Commentaire : Selon le commentaire #93, l'identité de l'appelant est résolue via CallerResolver (SecurityContext) et non plus via le cookie brut. | [#integrations/dde4c0d9b8af559f-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryControllerTest.java:85-96` | Les méthodes de test suivent le nommage méthode_condition_returnsCodeHttp, par exemple createCategory_emptyName_returns400. | [#backend-core/e29b4a088a466ab0-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryControllerTest.java:88-92` | Une requête authentifiée de test transmet le jeton dans un cookie nommé jwt, et le corps JSON est écrit en chaîne littérale. | [#backend-core/e29b4a088a466ab0-2] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryControllerTest.java:111-113` | Commentaire : La réponse JSON n'expose pas ownerId et porte un booléen system dérivé à la place, vérifié par jsonPath doesNotExist et value false. | [#backend-core/71fababe1394b286-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryControllerTest.java:127-129` | Commentaire : Une erreur métier renvoie un code stable dans le champ error de la réponse et un texte humain dans le champ message. | [#backend-core/1ca8ad6d6b2e017c-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/CategoryDeleteReassignIntegrationTest.java:1` | Les tests de la couche infrastructure sont rangés dans un package miroir de celui du code, sous adapters/controllers ou adapters/repositories, et leur nom finit par Test ou IntegrationTest. | [#backend-core/5809e075db798429-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/CategoryDeleteReassignIntegrationTest.java:43` | Javadoc : La javadoc de la classe de test indique que @Transactional provoque un rollback après chaque test. | [#backend-core/5809e075db798429-2] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/CategoryDeleteReassignIntegrationTest.java:45-48` | La classe de test est annotée @SpringBootTest, @AutoConfigureMockMvc et @Transactional et hérite d'AbstractPostgresIntegrationTest pour s'exécuter contre un Postgres réel. | [#a7a0757d68519bab-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/CategoryDeleteReassignIntegrationTest.java:56-66` | Les données de test sont créées par des helpers privés persistX qui instancient l'entité et appellent em.persist, avec un suffixe UUID pour rendre les noms uniques. | [#backend-core/8adb46bb9421bb40-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/CategoryDeleteReassignIntegrationTest.java:56-66` | Le helper persistUser crée un utilisateur à identifiant unique (suffixe UUID), avec le rôle ROLE_USER, et le persiste via EntityManager. | [#8029b80d4c774e2f-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/CategoryDeleteReassignIntegrationTest.java:76-83` | Le helper persistSystemCategory crée une catégorie dont le propriétaire est null, c'est-à-dire une catégorie système partagée. | [#df75fc72747f643e-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/CategoryDeleteReassignIntegrationTest.java:85-93` | Un helper de fixture produit prend l'utilisateur, la catégorie et un indicateur archived, puis persiste l'entité via EntityManager. | [#backend-core/a60b2f52ce3e5b73-1] |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/CategoryDeleteReassignIntegrationTest.java:95-97` | L'authentification d'une requête MockMvc d'intégration passe par SecurityMockMvcRequestPostProcessors.user avec l'autorité ROLE_USER. | [#backend-core/6757bf4353efa808-1] |
| `frontend:services/categoryService.ts:17-24` | Le helper httpStatusOf lit error.response.status sans any et renvoie undefined si la valeur n'est pas un nombre. | [#11bf417038ace5f4-1] |
| `frontend:services/categoryService.ts:27-31` | logUnexpected journalise via safeErrorMessage et n'écrit jamais l'objet axios brut dans la console. | [#d5ed9227cd2f0937-1] |
| `frontend:services/categoryService.ts:41-49` | getCategories appelle le client axios apiClient en GET sur /categories, valide la réponse avec un parse Zod en tableau, puis journalise les erreurs inattendues et les relance. | [#integrations/0dcf2e695ec0d8c8-1] |
| `frontend:services/categoryService.ts:59-71` | createCategory transmet l'options optionnel d'erreur inline comme troisième argument de apiClient.post, valide la réponse avec categorySchema.parse et relance l'erreur axios. | [#integrations/cd5e05d5c5026de5-1] |
