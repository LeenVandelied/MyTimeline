---
pack: category
kind: domain
name: Catégorie
generated_at: 2026-12-16T11:30:00+01:00
generator: synth/1
base_sha256: b6154d8520b20279251a75b5320b23ff61bfdabdf40663e58b36152c1db9d57a
facts_in_base: 144
facts_in_pool: 168
facts_cited: 54
sections: category.sections.json
details: [category.details.md]
lang: fr
curated_at: 2026-12-16T10:00:00Z
curation: category.curation.json
---
## 1. Quand activer {#activate}

Ce pack s'active quand la demande ou le code touche l'un de ces éléments.

- Mots-clés : category, catégorie, categorie, categories
- Routes : `/api/categories`
- Entités : CategoryEntity

## 2. Lexique {#lexicon}

| Terme | Sens dans ce projet | Faits |
|---|---|---|
| productCount et archivedProductCount | Deux compteurs optionnels distincts exposés par la réponse de catégorie, l'un pour les produits et l'autre pour les produits archivés, voir `backend:src/main/java/com/matimeline/eventmanager/application/dtos/CategoryResponse.java:32-45`. | [#c900077dbf944eb3-1] |
| system | Booléen exposé par la réponse de catégorie en plus des champs descriptifs, absent du modèle domaine qui ne porte que id, name, color, description et ownerId, voir `backend:src/main/java/com/matimeline/eventmanager/domain/models/Category.java:5-12`. | [#c900077dbf944eb3-1] [#054a3aaf703706f1-1] |
| owner | Propriétaire d'une catégorie, relation LAZY vers l'utilisateur par la colonne owner_id, qui peut être nulle, voir `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/CategoryEntity.java:28-30`. | [#9f17359f6dd43cea-1] [#054a3aaf703706f1-1] |

## 3. Règles {#rules}

### Suppression
- Supprimer une catégorie absente lève CategoryNotFoundException. [#3e67bbffd9fd5f2d-1]
- Si des produits référencent la catégorie et qu'aucune cible de réassignation n'est fournie, la suppression lève CategoryInUseException avec le nombre de produits. [#00f0d055b04edef3-1]
- Une cible identique à la catégorie supprimée est refusée par CategoryReassignTargetInvalidException, et une cible inexistante par CategoryNotFoundException. [#3e67bbffd9fd5f2d-3] [#fbc822d2b906665b-1]
### Création et mise à jour
- Un nom déjà utilisé par une catégorie du même propriétaire est refusé à la création par CategoryNameConflictException. [#342e2f7788a4475a-2]
- À la mise à jour, l'unicité du nom n'est vérifiée que si le nom change, avec la même exception en cas de conflit. [#cdf300d7c27817be-1]
- Un PATCH avec un nom vide renvoie 400 avant tout appel à updateCategory. [#67d7538d6cd2b940-1]
### Réponse et client
- Les compteurs de produits sont absents du JSON quand ils valent null, et system vaut vrai quand ownerId est nul. [#9f4a8b97996679e0-1] [#aed0f568191a3034-1]
- Côté frontend, les statuts 403, 404 et 409 sont attendus et ne sont pas journalisés. [#4b3c68c8626b6d1c-1] [#6ce801a7564c560f-1]

## 4. Structure {#structure}

#### backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryController.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| CategoryController.createCategory | POST /api/categories valide le corps CategoryRequest, renvoie 401 sans utilisateur courant, puis 201 avec la catégorie créée pour le caller. | L48 | [#5d4de9737b8d7fe4-1] |
| CategoryController.getAllCategories | GET /api/categories renvoie les catégories du caller et les catégories système, avec les compteurs produits du caller, et 401 sans utilisateur courant. | L60 | [#0170a42b57affd2f-1] |
| CategoryController.getCategoryById | GET /api/categories/{id} renvoie 404 si la catégorie n'est ni possédée par le caller ni système, sans distinguer l'absence d'un autre propriétaire. | L83 | [#d1b77c1fd8b164d0-1] |
| CategoryController.updateCategory | PATCH /api/categories/{id} renvoie 404 si la catégorie est absente, 403 si elle n'est pas possédée par le caller, sinon met à jour et renvoie 200. | L100 | [#ffff8cb1f53c34f1-1] |
| CategoryController.updateCategory | Le endpoint PATCH /api/categories/{id} reçoit un corps CategoryUpdateRequest validé par @Valid. | L101 | [#83c53fe617a152b8-1] |
| CategoryController.deleteCategory | DELETE /api/categories/{id} accepte un reassignToCategoryId optionnel, renvoie 404 ou 403 selon l'existence et l'ownership, puis délègue au service et renvoie 204. | L123 | [#c3f8c255fa64dbd4-2] |
#### backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/CategoryEntity.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| CategoryEntity | CategoryEntity est mappée sur la table categories, avec une clé id UUID générée en mode AUTO. | L12-13 | [#70949eb0610b171b-1] |
| CategoryEntity.owner | owner est une relation ManyToOne LAZY vers UserEntity, jointe par la colonne owner_id et nullable. | L28-30 | [#9f17359f6dd43cea-1] |

## 5. Endpoints et écrans {#surface}

- Les endpoints des catégories sont dans `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryController.java:48-169` [#5d4de9737b8d7fe4-1], et le client front est `frontend:services/categoryService.ts:80-118` [#5324d5474548a79d-1].
- Sur une catégorie d'un autre propriétaire, GET par id répond 404 sans distinguer l'absence [#d1b77c1fd8b164d0-1], alors que PATCH et DELETE répondent 403 après un 404 pour l'absence [#ffff8cb1f53c34f1-1] [#c3f8c255fa64dbd4-2].
- La lecture et l'écriture n'utilisent pas la même règle d'appartenance. Une catégorie système (ownerId nul) est visible en lecture `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryController.java:169` [#45903f846bdb1978-1], mais n'est jamais possédée `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryController.java:160` [#fcf1b8c6dbffd7fb-1].
- DELETE accepte un reassignToCategoryId optionnel, dont la cible doit exister (404) et appartenir au caller (403) `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryController.java:146` [#c3f8c255fa64dbd4-1]. Une cible d'un autre utilisateur est refusée sans suppression [#1bcba06ae8e16148-1].
- GET /api/categories renvoie les catégories du caller et les catégories système, mais les compteurs produits ne portent que sur le caller [#0170a42b57affd2f-1] [#0f363444e8ef529b-1].
- Le filtre propriétaire ou système de la liste est une JPQL (owner.id égal au caller ou owner nul) dans `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/CategoryRepositoryJpaImpl.java:79-84` [#1dd00a56a635f954-1].
- Sans utilisateur résolu depuis le JWT, POST, GET et PATCH répondent 401, et PATCH n'appelle pas le service [#ffff8cb1f53c34f1-2] [#5d4de9737b8d7fe4-1] [#integrations/6fc689174ba67f7f-1].
- Côté front, deleteCategory relance l'erreur pour un affichage inline, et updateCategory valide la réponse PATCH avec categorySchema [#4e18165a1bd821ee-1] [#5324d5474548a79d-1].

## 6. Fichiers critiques {#files}

Fichiers du pool au poids le plus élevé (11 sur 20), le poids étant la somme des scores de spécificité de leurs faits. Liste complète : annexe.

| Fichier | Faits | Sortes dominantes |
|---|---|---|
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/CategoryDeleteReassignIntegrationTest.java` | 34 | test_case 14, convention 8, business_rule 5 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryControllerTest.java` | 31 | test_case 12, convention 9, role_check 7 |
| `frontend:services/categoryService.ts` | 18 | business_rule 6, other 5, convention 4 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryController.java` | 12 | endpoint 6, role_check 5, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/CategoryServiceImpl.java` | 11 | validation 4, business_rule 3, service_method 3 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/CategoryRepositoryJpaImpl.java` | 9 | persistence_query 5, business_rule 2, suspicious 2 |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/CategoryServiceImplTest.java` | 13 | test_case 9, convention 2, business_rule 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/CategoryEntity.java` | 8 | convention 3, entity 3, config 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/CategoryResponse.java` | 4 | business_rule 3, entity 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/CategoryRequest.java` | 4 | validation 2, convention 1, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/CategoryUpdateRequest.java` | 3 | convention 1, other 1, validation 1 |

## 7. Relations avec d'autres packs {#relations}

Packs liés par des faits repris, des faits équivalents écartés à la déduplication ou le catalogue.

| Pack | Faits repris | Faits équivalents | Catalogue |
|---|---|---|---|
| backend-core | 26 | 9 |  |
| integrations | 8 | 12 |  |

## 8. Tests attendus {#tests}

- Les tests fixent que supprimer une catégorie référencée sans cible lève CategoryInUseException, même si seuls des produits archivés existent, et qu'une catégorie sans produit part directement. [#ec943046dcf5e0f7-3] [#3840d7f06f853e2d-3] [#3840d7f06f853e2d-6]
- Une cible identique ou inconnue lève une exception sans réassignation ni suppression, et un échec de deleteById après réassignation remonte. [#ec943046dcf5e0f7-6] [#ec943046dcf5e0f7-7] [#8b47d0a54f642844-1]
- Le HTTP fixe 409 avec les codes category_name_conflict (POST, PATCH), category_in_use et category_reassign_target_invalid. [#9252a8285be20136-1] [#8d066dfb3af1b31e-1] [#b26d369484166c17-1] [#5e7fff071a3605de-1]
- Supprimer ou viser la catégorie d'un autre utilisateur donne 403 et laisse les produits intacts. [#a52bdcc0a2a77422-2] [#4e9c2c9989a16187-1]
- Les compteurs séparent actifs et archivés, ne comptent que l'appelant, et diffèrent de countByCategoryId. [#be3e33c788251a86-1] [#c0176a0ba45031d2-1] [#e90c8521a757ba43-1]
- Le POST ne renvoie ni compteurs ni ownerId. [#2c1f8c2b2134e263-5] [#2c1f8c2b2134e263-2]
- Selon la javadoc, les tests de requêtes natives tournent sur un vrai Postgres. [#backend-core/aa63956a78dbc69f-1]

## 9. Questions ouvertes {#questions}

Aucun fait de la base ne relève de cette section.

## 10. Alertes {#alerts}

- Selon la javadoc des tests, le service ne revérifie pas la propriété et ne s'appuie que sur existsById, et updateCategoryForProducts est un UPDATE natif sans filtre utilisateur [#83c43e85f89e84c4-1] [#8d725fd4b0fd47c6-1]. Les tests ne prouvent le 403 que via le contrôleur [#a52bdcc0a2a77422-2] [#4e9c2c9989a16187-1]. Tout nouvel appelant du service ou du repository doit refaire le contrôle de propriété de la catégorie et de la cible.
- Le test de suppression en échec annonce un rollback de la réassignation, mais il utilise des mocks et ne contrôle que la propagation de l'exception . L'atomicité décrite par la javadoc est vérifiée seulement sur le cas nominal ⇒ Ne pas s'y fier pour modifier la transaction et ajouter un test d'intégration [#bb9ca85f967ae0d7-1] [#8a4c5a3dda6c60e1-1] [#3840d7f06f853e2d-2]

## 11. Couverture {#coverage}

- Fichiers du pack : 20 ; avec au moins un fait en base : 20 ; sans fait après remise en file : 0.
- Faits en base : 144, repris d'autres packs : +55, hors périmètre : -0, doublons écartés à la déduplication : -31, soit 168 dans le pool.
- Faits du pool venus d'un autre pack : 34 (par pack : section Relations).
- Destination des 168 faits du pool : Lexique 5 ; Règles 22 ; Endpoints et écrans 29 ; Tests attendus 35 ; Alertes / Questions ouvertes 16 ; annexe seule 33 ; écartés (sorte `other` ou inconnue) 28.
- Base : sha256 b6154d8520b2…, générée le 2026-12-12.
