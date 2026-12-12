---
pack: product
kind: domain
name: Produit
generated_at: 2026-12-08T08:44:30Z
generator: synth/1
base_sha256: 3d6619ac3acc9525a76370be6320568ba2a66e782ffd6585eb44eaed1e5db7c0
facts_in_base: 287
facts_in_pool: 401
facts_cited: 67
sections: product.sections.json
details: [product.details.md]
lang: fr
curated_at: 2026-12-08T08:54:48Z
curation: product.curation.json
---
## 1. Quand activer {#activate}

Ce pack s'active quand la demande ou le code touche l'un de ces éléments.

- Mots-clés : product, produit, products
- Entités : ProductEntity

## 2. Lexique {#lexicon}

| Terme | Sens dans ce projet | Faits |
|---|---|---|
| Produit archivé | Produit dont le booléen archived vaut true, c'est la suppression logique (soft delete) du produit, et les lectures Hibernate de `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/ProductEntity.java:17-26` ne le renvoient plus. | [#20889a4396f284ce-1] [#c4ef1fa41bcce10a-1] |
| Réponse de produit archivé | Vue réduite d'un produit qui expose id, name, color et category, sans liste d'événements, construite par `backend:src/main/java/com/matimeline/eventmanager/application/dtos/ArchivedProductResponse.java:26-38`. | [#4979ae4bbfdaa717-1] |
| Événements d'un produit | Relation OneToMany en cascade ALL avec orphanRemoval, donc les événements suivent le cycle de vie de leur produit (`backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/ProductEntity.java:46-48`). | [#03a123b1e509bf2d-1] |

## 3. Règles {#rules}

### Création
- Le quota d'événements est vérifié pour chaque événement du lot (actifs plus rang dans le lot), et un dépassement lève EventQuotaExceededException avant toute persistance. [#14ee1b6e889854a1-3] [#8236045f458a8db1-1]
- Le quota est toujours accordé si la monétisation est désactivée ou l'utilisateur nul, sinon FREE et PLUS exigent un nombre d'actifs sous freeLimit ou plusLimit. [#11e0f21a84422e3d-1] [#11e0f21a84422e3d-2] [#11e0f21a84422e3d-3]
- Le userId de la commande vient du path et non du body. [#b912bc34cf89d67a-1] [#ac0af14df9d9010e-1]
- Un utilisateur introuvable lève UserNotFoundException. [#8236045f458a8db1-2]
- Une liste d'événements nulle crée un produit sans événement, et une date absente vaut la date du jour. [#14ee1b6e889854a1-6] [#14ee1b6e889854a1-4]
- Le nom est obligatoire, non blanc, de 1 à 100 caractères, et la couleur éventuelle est en #RRGGBB. [#757eb13f1c44ca86-1] [#757eb13f1c44ca86-2] [#b147dbf13fec084b-1]
### Mise à jour
- clearColor prime sur color et remet la couleur à null (héritée de la catégorie). [#1f81adc7889b6ff7-4] [#c3df36a6d528c473-1]
- Une couleur non nulle pose la surcharge, une couleur nulle ne change rien. [#1f81adc7889b6ff7-2]
### Archivage et restauration
- DELETE archive le produit sans suppression physique, et archiveById ne contrôle pas le propriétaire. [#db49122981cfd745-1] [#ea2bf742bafe45ad-1] [#7e4b226aac0bc03f-1]
- La restauration ne touche qu'un produit archivé du propriétaire, sinon elle lève ProductNotFoundException. [#ee944d529b683e6d-1] [#ee944d529b683e6d-2] [#b94a2c6577ba3262-1]

## 4. Structure {#structure}

#### backend:src/main/java/com/matimeline/eventmanager/application/services/ProductServiceImpl.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| ProductServiceImpl.archiveById | Passe un produit non archivé à archivé par archiveById, sans contrôle du propriétaire. (partiel) | L190-195 | [#7e4b226aac0bc03f-1] |
| ProductServiceImpl.restoreProduct | Passe un produit archivé à actif par restoreProduct, à condition qu'il appartienne à userId, en passant par restoreArchivedByIdAndUserId. (partiel) | L209-216 | [#ee944d529b683e6d-1] |
#### frontend:services/productService.ts
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| restoreProduct | Le produit archivé repasse actif par restoreProduct, qui appelle POST sur la route restore de l'utilisateur, le test backend associé vérifie archived à false. (partiel) | L131-133 | [#dee6282dc7223ca5-1] |
#### backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ProductRestoreIntegrationTest.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| ProductRestoreIntegrationTest.restore_ownArchivedProduct_returns204_andProductWithEventsIsVisibleAgain | Le produit passe de archivé à actif par POST /api/users/{id}/products/{productId}/restore, pour l'appelant propriétaire avec le rôle ROLE_USER, le test vérifie archived à false en base après la requête. (partiel) | L184-189 | [#1f05bdf8c5eb0f2a-1] |
#### backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/ProductRepositoryJpaImpl.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| ProductRepositoryJpaImpl.restoreArchivedByIdAndUserId | restoreArchivedByIdAndUserId passe archived de true à false et incrémente version, si id et user_id correspondent et archived vaut true, pour le propriétaire du produit. (partiel) | L300-309 | [#b94a2c6577ba3262-1] |
#### backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/ProductArchivedFilterIntegrationTest.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| ProductService.archiveById | Le produit passe de actif à archivé par archiveById, sans suppression physique de la ligne, selon le test archiveById_softDeletes_rowSurvivesButHidden. (partiel) | L209 | [#ea2bf742bafe45ad-1] |
#### backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ProductController.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| ProductController.createProduct | POST /api/users/{userId}/products contrôle requireOwner puis crée le produit et renvoie 201 avec ProductResponse. | L55-67 | [#08ca27937943ea62-1] |
| ProductController.getProducts | GET /api/users/{userId}/products renvoie les produits du caller via productService.getProductsByUser, sans try/catch. | L69-83 | [#38b72c1d6851ad52-1] |

## 5. Endpoints et écrans {#surface}

- Les endpoints produits sont dans `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ProductController.java:55-286`, et le service front correspondant est `frontend:services/productService.ts:115-157` [#08ca27937943ea62-1] [#dc5c91c6d819800b-1].
- Un PATCH ou un DELETE sur le produit d'autrui répond 403 sans appeler le service (ni updateProduct ni archiveById), le contrôle doit rester dans le contrôleur avant l'appel [#integrations/25068b338c5f8b14-1] [#integrations/c8091f7bc266881b-1] [#b8e07eeec1904e4d-1].
- La liste des archivés (GET .../archived) lit en SQL natif, triée par updated_at décroissant, sans événements, alors que la liste normale charge les événements par jointure [#2ba17dfa95093054-1] [#2f24c825d05e665c-1] [#a404ffbc862a833b-1].
- La fiche archivée (GET .../archived/{productId}) renvoie ProductNotFoundException si le produit n'est pas à l'utilisateur, et charge tous ses événements, actifs comme archivés, par requête native [#d4434f9d1c37b845-1] [#57ae14b413d49fba-1] [#cd81f33337122019-1].
- Le restore passe par POST .../{productId}/restore, répond 204 sans contenu, et le test attend la version 1 après restauration [#214af15c4a16cfc3-1] [#0ec6802f2a932147-1].

## 6. Fichiers critiques {#files}

Fichiers du pool au poids le plus élevé (11 sur 31), le poids étant la somme des scores de spécificité de leurs faits. Liste complète : annexe.

| Fichier | Faits | Sortes dominantes |
|---|---|---|
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ProductControllerOwnershipTest.java` | 50 | convention 19, test_case 19, role_check 4 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ProductServiceImpl.java` | 35 | convention 9, business_rule 8, service_method 4 |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/ProductServiceImplTest.java` | 35 | test_case 17, convention 14, business_rule 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ProductController.java` | 23 | endpoint 9, convention 6, other 3 |
| `frontend:services/productService.ts` | 23 | convention 10, suspicious 4, other 3 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ProductRestoreIntegrationTest.java` | 27 | test_case 11, business_rule 4, convention 4 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/ProductRepositoryJpaImpl.java` | 20 | persistence_query 8, convention 6, other 3 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ProductArchivedDetailIntegrationTest.java` | 21 | test_case 10, convention 5, business_rule 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/ProductArchivedFilterIntegrationTest.java` | 24 | test_case 17, suspicious 2, business_rule 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/ProductCreationRequest.java` | 7 | validation 5, convention 1, suspicious 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/ProductEntity.java` | 12 | entity 7, convention 4, other 1 |

## 7. Relations avec d'autres packs {#relations}

Packs liés par des faits repris, des faits équivalents écartés à la déduplication ou le catalogue.

| Pack | Faits repris | Faits équivalents | Catalogue |
|---|---|---|---|
| backend-core | 93 | 34 |  |
| integrations | 42 | 23 |  |
| frontend-core | 6 | 1 |  |
| authorization | 3 | 0 |  |

## 8. Tests attendus {#tests}

- Les tests fixent le quota gratuit : 18 événements possédés plus un lot de 3 sont refusés sans sauvegarde, 17 plus 3 sont acceptés. [#4de9547380354437-1] [#d87e112a6ce3fdf3-1]
- Les tests fixent que clearColor remet la couleur à null et l'emporte sur une couleur fournie, et qu'un PATCH sans couleur la laisse inchangée. [#abe44a2a3ad1bbde-1] [#ab04586cc2314a7e-1]
- Les tests fixent qu'une restauration réussie porte la version SQL à 1, et qu'un produit actif restauré en 404 reste à zéro. [#abb0f9977662a1c1-1] [#441bfc843eb29e7f-1]
- Les tests d'intégration créent leurs données par em.persist avec un suffixe UUID, sans repository, et appellent em.flush puis em.clear avant de relire. [#backend-core/c754abc75744fc9b-1] [#backend-core/783dfa46ee122137-1] [#backend-core/6cfa6e3b8e5d6422-2]
- Les tests de service se montent à la main avec des mocks Mockito et une vraie PlanPolicy, sans contexte Spring. [#backend-core/050ca75f70ba7498-1]
- Selon le commentaire du test, les tests de validation @Valid de ProductControllerOwnershipTest attendent un 400 sans stub d'identité, car la validation échoue avant le contrôleur, et vérifient never() sur le service. [#backend-core/1d92cb7338726446-1]

## 9. Questions ouvertes {#questions}

- Faut-il journaliser en console toute erreur de création de produit côté frontend ? Les 403, 404 et 409 le sont aussi, sans le filtre des statuts attendus de categoryService. [#integrations/dda27156f28e13ec-1]

## 10. Alertes {#alerts}

- archiveById ne reçoit que l'id du produit et ne vérifie pas le propriétaire, contrairement à restoreProduct qui reçoit userId. Un appelant qui passe l'id d'autrui archive son produit, donc garantir l'ownership avant l'appel (selon le commentaire de updateProduct, le contrôleur le fait). [#0ff980658b0bc0d8-1] [#7e4b226aac0bc03f-1] [#0aa4a870d183575f-1]
- Selon le commentaire de PlanPolicy, le décompte du quota est une lecture sans verrou, donc des créations simultanées peuvent dépasser le plafond, alors que createProduct refuse toute la création sur dépassement. Ne pas supposer le plafond strict tant que la concurrence n'est pas traitée. [#b77b7efbc9559640-1] [#8236045f458a8db1-1]
- GET des événements d'un produit renvoie 404 quand le produit existe, appartient à l'appelant et n'a aucun événement, alors que le commentaire de createProduct autorise un produit sans événement. Un client ne distingue pas produit absent et liste vide, donc ne pas s'appuyer sur ce 404. [#4593c850244cd3aa-1] [#14ee1b6e889854a1-2]
- createProduct construit Event avec 11 arguments, sans color ni archived, alors que EventServiceImpl.createEvent en passe 14. Les événements créés avec un produit peuvent différer de ceux créés seuls, donc aligner les deux constructions avant d'ajouter un champ. [#backend-core/356115a38b706fe0-2]
- Le champ events de ProductCreationRequest n'a pas @Valid dans ce fichier, et createProduct remplace une date d'événement absente par la date du jour. Les contraintes des éléments ne partent pas de cette classe, donc vérifier la validation côté contrôleur avant de compter dessus. [#backend-core/d58358f7f920e99c-1] [#14ee1b6e889854a1-4]
- save du repository JPA, avec un id de domaine absent en base, passe à la branche de création en gardant cet id, alors que le commentaire de createProduct veut un id null. Ne pas fournir d'id à la création et ne pas attendre de save qu'il détecte un id inconnu. [#47fa25977ab07f8c-1] [#14ee1b6e889854a1-1]
- ArchivedProductDetailResponse.fromDomain et Product.addEvent appellent la liste d'événements sans contrôle de null, alors que ProductResponse.fromDomain et hasEvents le testent. Une liste nulle y casse, donc garantir une liste non nulle ou ajouter le contrôle. [#b9323253bb16a540-1] [#backend-core/7609dab35d65be14-1]
- Côté frontend, getProducts et getArchivedProducts renvoient response.data sans validation de schéma, alors que getArchivedProductDetail valide la réponse. Une réponse mal formée passe sans erreur, donc ajouter un schéma Zod. [#8071243914e1a748-1] [#integrations/bdb861ee54c6c577-1]

## 11. Couverture {#coverage}

- Fichiers du pack : 31 ; avec au moins un fait en base : 31 ; sans fait après remise en file : 0.
- Faits en base : 287, repris d'autres packs : +202, hors périmètre : -0, doublons écartés à la déduplication : -88, soit 401 dans le pool.
- Faits du pool venus d'un autre pack : 144 (par pack : section Relations).
- Destination des 401 faits du pool : Lexique 9 ; Règles 33 ; Endpoints et écrans 42 ; Tests attendus 110 ; Alertes / Questions ouvertes 53 ; annexe seule 117 ; écartés (sorte `other` ou inconnue) 37.
- Base : sha256 3d6619ac3acc…, générée le 2026-12-07.
