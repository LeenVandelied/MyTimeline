---
pack: category
kind: domain
name: Catégorie
generated_at: 2026-12-08T08:44:30Z
generator: synth/1
base_sha256: 43fe984bfba1214989a21b8ffac33ca74c7a1325a0e8ef9078bf64e8ce61cb3c
facts_in_base: 138
facts_in_pool: 162
facts_cited: 55
sections: category.sections.json
details: [category.details.md]
lang: fr
curated_at: 2026-12-08T08:54:48Z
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
| system | Booléen exposé par la réponse de catégorie, distinct des champs descriptifs (nom, couleur, description). Le fait ne dit pas comment il est calculé. | [#c900077dbf944eb3-1] |
| productCount et archivedProductCount | Deux compteurs optionnels distincts de la réponse de catégorie, l'un pour les produits, l'autre pour les produits archivés. | [#c900077dbf944eb3-1] |
| ownerId et owner | Le modèle domaine porte ownerId. L'entité JPA le mappe en relation LAZY vers UserEntity via owner_id, nullable. | [#054a3aaf703706f1-1] [#9f17359f6dd43cea-1] |

## 3. Règles {#rules}

### Suppression
- Supprimer une catégorie référencée par des produits sans cible de réassignation lève CategoryInUseException avec le nombre de produits [#00f0d055b04edef3-1].
- Une cible de réassignation doit exister et différer de la catégorie supprimée, sinon CategoryNotFoundException ou CategoryReassignTargetInvalidException [#fbc822d2b906665b-1] [#3e67bbffd9fd5f2d-3].
- Les produits sont réassignés avant deleteById, dans la même transaction [#00f0d055b04edef3-2] [#6e7fcbb795f82f39-1].
- Le client n'envoie reassignToCategoryId que si une cible est fournie [#3a3600a3832a6249-1].
### Unicité du nom
- Un nom déjà pris par le même propriétaire est refusé à la création par CategoryNameConflictException [#342e2f7788a4475a-2].
- À la mise à jour, l'unicité n'est vérifiée que si le nom change [#cdf300d7c27817be-1].
### Validation
- Le nom est obligatoire et limité à 255 caractères, color et description sont optionnels et limités à 255 [#8e80ca46486e491b-2] [#561baceb460ae705-2] [#7de109025a456fb0-1].
- Un PATCH avec un nom vide renvoie 400 avant tout appel au service [#67d7538d6cd2b940-1].
### Réponse
- Les compteurs de produits sont omis du JSON quand ils valent null, et system vaut vrai quand ownerId est nul [#9f4a8b97996679e0-1] [#aed0f568191a3034-1].
- Des compteurs nuls sont remplacés par CategoryProductCounts.EMPTY [#ebeca9da61b1c1c7-1].
### Vérifié dans le code
- GET /api/categories (CategoryController.getAllCategories) renvoie les catégories du caller et les catégories système via CategoryRepository.findByOwnerIdOrSystem, avec 401 si CallerResolver.currentUser() est vide [#1dd00a56a635f954-1] `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/CategoryRepositoryJpaImpl.java:76-88`.

## 4. Structure {#structure}

#### backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryController.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| CategoryController.createCategory | POST /api/categories valide le corps CategoryRequest, renvoie 401 sans utilisateur courant, puis 201 avec la catégorie créée pour le caller. | L47-57 | [#5d4de9737b8d7fe4-1] |
| CategoryController.getAllCategories | GET /api/categories renvoie les catégories du caller et les catégories système, avec les compteurs produits du caller, et 401 sans utilisateur courant. | L59-80 | [#0170a42b57affd2f-1] |
| CategoryController.getCategoryById | GET /api/categories/{id} renvoie 404 si la catégorie n'est ni possédée par le caller ni système, sans distinguer l'absence d'un autre propriétaire. | L82-96 | [#d1b77c1fd8b164d0-1] |
| CategoryController.updateCategory | PATCH /api/categories/{id} renvoie 404 si la catégorie est absente, 403 si elle n'est pas possédée par le caller, sinon met à jour et renvoie 200. | L98-119 | [#ffff8cb1f53c34f1-1] |
| CategoryController.deleteCategory | DELETE /api/categories/{id} accepte un reassignToCategoryId optionnel, renvoie 404 ou 403 selon l'existence et l'ownership, puis délègue au service et renvoie 204. | L121-155 | [#c3f8c255fa64dbd4-2] |
#### backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/CategoryEntity.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| CategoryEntity | CategoryEntity est mappée sur la table categories, avec une clé id UUID générée en mode AUTO. | L12-13 | [#70949eb0610b171b-1] |
| CategoryEntity.owner | owner est une relation ManyToOne LAZY vers UserEntity, jointe par la colonne owner_id et nullable. | L28-30 | [#9f17359f6dd43cea-1] |
| CategoryEntity.createdAt | createdAt est non modifiable et updatedAt est non nul, tous deux gérés par AuditingEntityListener. | L32-38 | [#0da2ea4cb7546332-1] |

## 5. Endpoints et écrans {#surface}

- GET /api/categories/{id} renvoie 404 pour la catégorie d'un autre utilisateur, comme pour une catégorie absente, alors que PATCH et DELETE renvoient 403 si elle existe mais n'appartient pas au caller [#d1b77c1fd8b164d0-1] [integrations/1d6d36edfc9e1f2d-1] [#ffff8cb1f53c34f1-1] [#9234b7695ca211b0-1].
- GET /api/categories renvoie les catégories du caller et les catégories système, mais les compteurs de produits sont ceux du caller uniquement, lus par une requête dédiée du dépôt produits [#0170a42b57affd2f-1] [#e058eec72b9dbdf2-1] [#0f363444e8ef529b-1].
- Côté front, updateCategory valide la réponse du PATCH avec categorySchema, et deleteCategory relance l'erreur pour qu'elle s'affiche en ligne dans l'écran [#5324d5474548a79d-1] [#4e18165a1bd821ee-1].

## 6. Fichiers critiques {#files}

Fichiers du pool au poids le plus élevé (11 sur 20), le poids étant la somme des scores de spécificité de leurs faits. Liste complète : annexe.

| Fichier | Faits | Sortes dominantes |
|---|---|---|
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/CategoryDeleteReassignIntegrationTest.java` | 34 | test_case 14, convention 8, business_rule 5 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryControllerTest.java` | 29 | test_case 11, convention 9, role_check 7 |
| `frontend:services/categoryService.ts` | 18 | business_rule 6, other 5, convention 4 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/CategoryServiceImpl.java` | 11 | validation 4, business_rule 3, service_method 3 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/CategoryRepositoryJpaImpl.java` | 9 | persistence_query 5, business_rule 2, suspicious 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/CategoryController.java` | 8 | endpoint 5, role_check 3 |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/CategoryServiceImplTest.java` | 13 | test_case 9, convention 2, business_rule 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/CategoryEntity.java` | 8 | convention 3, entity 3, config 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/CategoryResponse.java` | 4 | business_rule 3, entity 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/CategoryRequest.java` | 4 | validation 2, convention 1, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/CategoryUpdateRequest.java` | 3 | convention 1, other 1, validation 1 |

## 7. Relations avec d'autres packs {#relations}

Packs liés par des faits repris, des faits équivalents écartés à la déduplication ou le catalogue.

| Pack | Faits repris | Faits équivalents | Catalogue |
|---|---|---|---|
| backend-core | 26 | 7 |  |
| integrations | 8 | 12 |  |

## 8. Tests attendus {#tests}

- Les tests fixent que la suppression sans produit est directe, et qu'une catégorie référencée sans cible lève CategoryInUseException, renvoyée en 409 category_in_use, sans suppression. [#a6a65602e20c2d2b-1] [#ec943046dcf5e0f7-3] [#b26d369484166c17-1]
- Les tests fixent qu'une cible égale à la source ou inexistante est rejetée (409 category_reassign_target_invalid pour la première), sans réassignation ni suppression. [#ec943046dcf5e0f7-6] [#ec943046dcf5e0f7-7] [#5e7fff071a3605de-1]
- Les tests fixent que les produits archivés comptent: seuls des archivés sans cible donnent 409, et avec cible ils migrent en restant archivés. [#3840d7f06f853e2d-3] [#c8aa8d37f01818e5-2] [#3840d7f06f853e2d-2]
- Les tests fixent que si deleteById échoue après la réassignation, l'exception remonte et la réassignation a déjà eu lieu. [#8b47d0a54f642844-1]
- Les tests fixent que supprimer ou réassigner vers la catégorie d'un autre utilisateur donne 403, produits intacts. [#a52bdcc0a2a77422-2] [#4e9c2c9989a16187-1]
- Les tests fixent le conflit de nom: exception à la création, violation d'unicité convertie, contrôle sauté si le nom est inchangé, 409 category_name_conflict en POST et PATCH. [#12d114f406d44998-1] [#6514cb4f443c9f5a-1] [#1bdbbb2b2b4b24fe-2] [#9252a8285be20136-1] [#8d066dfb3af1b31e-1]
- Selon la javadoc, les tests de requêtes repository tournent sur un vrai Postgres, un mock ne prouvant pas le SQL natif. [#backend-core/aa63956a78dbc69f-1]

## 9. Questions ouvertes {#questions}

Aucun fait de la base ne relève de cette section.

## 10. Alertes {#alerts}

- `getCategoryByName` délègue à une recherche par nom sans filtre propriétaire [#a3a17d70cd819cd5-1] [#25c0b5b76c901770-1], alors que selon le commentaire BR-CAT-004 le nom n'est unique que par utilisateur [#a1737e6c6e07a1f7-1], donc le résultat peut venir d'un autre compte. Ne l'appelez pas pour des données utilisateur et utilisez `findByOwnerAndName`, dont le test montre le cloisonnement [#86e64639017e7df6-1] (voir `backend:src/main/java/com/matimeline/eventmanager/application/services/CategoryServiceImpl.java:103-113`).
- `toEntity` recopie id, nom, couleur et description sans poser le propriétaire [#2ef32b785f357d85-1], et le chemin de création de `save` réutilise l'id domaine sans l'effacer [#7b6ce2f6cec0ab25-2]. Une entité créée par ce seul mapper n'a pas de propriétaire et garde l'id fourni, donc rattachez le propriétaire explicitement et maîtrisez l'id avant toute création (voir `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/CategoryRepositoryJpaImpl.java:111-114`).
- `updateCategory` ne vérifie l'unicité du nom que si le nom change, et le conflit ne porte que sur les catégories du même propriétaire [#cdf300d7c27817be-1]. Un renommage vers le même nom ne déclenche aucun contrôle, donc ne déplacez pas la règle d'unicité en dehors de cette branche sans garder ce cas (voir `backend:src/main/java/com/matimeline/eventmanager/application/services/CategoryServiceImpl.java:65-71`).

## 11. Couverture {#coverage}

- Fichiers du pack : 20 ; avec au moins un fait en base : 20 ; sans fait après remise en file : 0.
- Faits en base : 138, repris d'autres packs : +53, hors périmètre : -0, doublons écartés à la déduplication : -29, soit 162 dans le pool.
- Faits du pool venus d'un autre pack : 34 (par pack : section Relations).
- Destination des 162 faits du pool : Lexique 5 ; Règles 22 ; Endpoints et écrans 26 ; Tests attendus 34 ; Alertes / Questions ouvertes 16 ; annexe seule 33 ; écartés (sorte `other` ou inconnue) 26.
- Base : sha256 43fe984bfba1…, générée le 2026-12-07.
