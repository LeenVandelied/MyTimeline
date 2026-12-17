---
pack: product
kind: domain
name: Produit
generated_at: 2026-12-16T10:00:00Z
generator: synth/1
base_sha256: 40dc4e236e433cddabcd217ba6e7bdb0bac2d16e09fdeae318241cac1be07837
facts_in_base: 309
facts_in_pool: 430
facts_cited: 73
sections: product.sections.json
details: [product.details.md]
lang: fr
curated_at: 2026-12-16T10:00:00Z
curation: product.curation.json
---
## 1. Quand activer {#activate}

Ce pack s'active quand la demande ou le code touche l'un de ces éléments.

- Mots-clés : product, produit, products
- Entités : ProductEntity

## 2. Lexique {#lexicon}

| Terme | Sens dans ce projet | Faits |
|---|---|---|
| Produit archivé | Produit dont l'indicateur archived vaut vrai. C'est le soft delete, la ligne reste en base et les lectures Hibernate de l'entité la masquent. | [#20889a4396f284ce-1] [#c4ef1fa41bcce10a-1] |
| ArchivedProductResponse | Vue d'un produit archivé qui expose id, name, color et category, sans liste d'événements. | [#4979ae4bbfdaa717-1] |
| version | Champ de verrouillage optimiste du produit, non nul, sans lien avec une version métier. | [#77a5ca7747268216-1] |
| events (d'un produit) | Relation en cascade complète avec suppression des orphelins, donc retirer un événement de la liste le supprime. | [#03a123b1e509bf2d-1] |
| Catégorie du produit | Référence obligatoire du produit, alors que l'utilisateur rattaché n'a pas de contrainte de nullité déclarée. | [#415b00e234a6ac37-1] [#ac90b7e3b9deb63d-1] |

## 3. Règles {#rules}

### Création
- Le quota d'événements est vérifié pour chaque événement du lot (actifs plus rang dans le lot), et un dépassement lève EventQuotaExceededException avant toute persistance, ce qui refuse toute la création. [#14ee1b6e889854a1-3] [#8236045f458a8db1-1]
- FREE autorise tant que les actifs sont sous freeLimit, PLUS sous plusLimit, et tout est autorisé si la monétisation est désactivée ou l'utilisateur nul. [#11e0f21a84422e3d-2] [#11e0f21a84422e3d-3] [#11e0f21a84422e3d-1]
- Le userId de la commande vient du path et jamais du body. [#b912bc34cf89d67a-1] [#ac0af14df9d9010e-1]
- Une date d'événement absente devient la date du jour, et une liste d'événements nulle crée un produit sans événement. [#14ee1b6e889854a1-4] [#14ee1b6e889854a1-6]
- Le nom est obligatoire (1 à 100 caractères), la catégorie et le userId sont obligatoires, et un utilisateur introuvable lève UserNotFoundException. [#757eb13f1c44ca86-1] [#757eb13f1c44ca86-2] [#f1ff1bcbd432dc1a-1] [#c458a8f11ad15bc3-2] [#8236045f458a8db1-2]
### Mise à jour
- clearColor prime sur color et remet la couleur à null (héritée de la catégorie), une couleur non nulle pose la surcharge, une couleur nulle ne change rien. [#1f81adc7889b6ff7-4] [#1f81adc7889b6ff7-2] [#c3df36a6d528c473-1]
- Le nom n'est modifié que s'il est fourni, et sa validation (1 à 100 caractères, non blanc) est dans le DTO, pas dans le service. [#1f81adc7889b6ff7-1] [#e6032e4c6921b184-2] [#e6032e4c6921b184-1]
### Archivage
- DELETE archive le produit sans suppression physique. [#db49122981cfd745-1] [#ea2bf742bafe45ad-1]
- La restauration ne vaut que pour un produit archivé du propriétaire, sinon aucune ligne n'est modifiée et ProductNotFoundException est levée. [#ee944d529b683e6d-1] [#ee944d529b683e6d-2] [#b94a2c6577ba3262-1]
### Vérifié dans le code
- Les éléments de ProductCreationRequest.events ne sont pas validés par Bean Validation, car le champ n'a pas @Valid et ProductController.toCreateCommand ne les contrôle pas [#backend-core/d58358f7f920e99c-1] `backend:src/main/java/com/matimeline/eventmanager/application/dtos/ProductCreationRequest.java:32`.

## 4. Structure {#structure}

#### backend:src/main/java/com/matimeline/eventmanager/application/services/ProductServiceImpl.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| ProductServiceImpl.archiveById | Passe un produit non archivé à archivé par archiveById, sans contrôle du propriétaire. (partiel) | L196 | [#7e4b226aac0bc03f-1] |
| ProductServiceImpl.restoreProduct | Passe un produit archivé à actif par restoreProduct, à condition qu'il appartienne à userId, en passant par restoreArchivedByIdAndUserId. (partiel) | L215 | [#ee944d529b683e6d-1] |
#### backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/ProductRepositoryJpaImpl.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| ProductRepositoryJpaImpl.restoreArchivedByIdAndUserId | restoreArchivedByIdAndUserId passe archived de true à false et incrémente version, si id et user_id correspondent et archived vaut true, pour le propriétaire du produit. (partiel) | L341 | [#b94a2c6577ba3262-1] |
#### frontend:services/productService.ts
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| restoreProduct | Le produit archivé repasse actif par restoreProduct, qui appelle POST sur la route restore de l'utilisateur, le test backend associé vérifie archived à false. (partiel) | L131-133 | [#dee6282dc7223ca5-1] |
#### backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ProductRestoreIntegrationTest.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| ProductRestoreIntegrationTest.restore_ownArchivedProduct_returns204_andProductWithEventsIsVisibleAgain | Le produit passe de archivé à actif par POST /api/users/{id}/products/{productId}/restore, pour l'appelant propriétaire avec le rôle ROLE_USER, le test vérifie archived à false en base après la requête. (partiel) | L184-189 | [#1f05bdf8c5eb0f2a-1] |
#### backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/ProductArchivedFilterIntegrationTest.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| ProductService.archiveById | Le produit passe de actif à archivé par archiveById, sans suppression physique de la ligne, selon le test archiveById_softDeletes_rowSurvivesButHidden. (partiel) | L209 | [#ea2bf742bafe45ad-1] |
#### backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ProductController.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| ProductController.createProduct | POST /api/users/{userId}/products contrôle requireOwner puis crée le produit et renvoie 201 avec ProductResponse. | L55 | [#08ca27937943ea62-1] |
| ProductController.getProducts | GET /api/users/{userId}/products renvoie les produits du caller via productService.getProductsByUser, sans try/catch. | L70 | [#38b72c1d6851ad52-1] |

## 5. Endpoints et écrans {#surface}

- Sur les routes d'un produit précis, un second contrôle anti-IDOR compare le propriétaire du produit au userId du path, et répond 403 même si ce userId est le caller [#fa80e328df0f56b0-2] [#integrations/b5e740085931eb05-1].
- Le DELETE d'un produit l'archive (204) et ne le supprime pas, et le POST restore le rend visible avec 204 [#895ce336064b5985-1] [#214af15c4a16cfc3-1].
- La liste des archivés est triée par updated_at décroissant et ne charge pas les événements [#2f24c825d05e665c-1] [#16047a9dbb90deae-2].
- La fiche archivée charge tous les événements, actifs et archivés, et lève ProductNotFoundException si le produit n'est pas à l'utilisateur [#57ae14b413d49fba-1] [#d4434f9d1c37b845-1].
- Le GET de la liste des produits n'a pas de try/catch et ne filtre pas les événements. La variante paginée du dépôt pagine d'abord les ids triés par id, puis charge produits et événements, et renvoie une liste vide si la page est vide [#38b72c1d6851ad52-1] [#bcb37a03dd33e5f4-1] [#a404ffbc862a833b-1] [#a404ffbc862a833b-2].
- countByCategoryId et updateCategoryForProducts comptent et réaffectent aussi les archivés, en contournant le filtre d'archivage [#6b4c701672dc27f4-1] [#4b4e75c10443fd43-1].
- deleteAllByUserId supprime physiquement tous les produits de l'utilisateur, archivés inclus [#796b2d6fe47571ce-1].

## 6. Fichiers critiques {#files}

Fichiers du pool au poids le plus élevé (10 sur 31), le poids étant la somme des scores de spécificité de leurs faits. Liste complète : annexe.

| Fichier | Faits | Sortes dominantes |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ProductServiceImpl.java` | 40 | convention 11, business_rule 10, suspicious 5 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ProductControllerOwnershipTest.java` | 50 | convention 19, test_case 19, role_check 4 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ProductController.java` | 28 | endpoint 9, convention 8, business_rule 3 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/ProductRepositoryJpaImpl.java` | 35 | persistence_query 14, other 8, convention 7 |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/ProductServiceImplTest.java` | 35 | test_case 17, convention 14, business_rule 2 |
| `frontend:services/productService.ts` | 23 | convention 10, suspicious 4, other 3 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ProductRestoreIntegrationTest.java` | 27 | test_case 11, business_rule 4, convention 4 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ProductArchivedDetailIntegrationTest.java` | 21 | test_case 10, convention 5, business_rule 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/ProductArchivedFilterIntegrationTest.java` | 24 | test_case 17, suspicious 2, business_rule 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/repositories/ProductRepository.java` | 13 | persistence_query 8, convention 3, other 1 |

## 7. Relations avec d'autres packs {#relations}

Packs liés par des faits repris, des faits équivalents écartés à la déduplication ou le catalogue.

| Pack | Faits repris | Faits équivalents | Catalogue |
|---|---|---|---|
| backend-core | 103 | 40 |  |
| integrations | 42 | 26 |  |
| frontend-core | 6 | 1 |  |
| authorization | 3 | 0 |  |

## 8. Tests attendus {#tests}

- Les tests fixent le quota gratuit à la création en lot : 18 événements plus 3 sont refusés sans sauvegarde, 17 plus 3 passent [#4de9547380354437-1] [#d87e112a6ce3fdf3-1].
- Les tests fixent un 404 identique pour l'archivé d'autrui, le produit actif et l'identifiant inconnu [#2613de5d61faf2c8-1], et la restauration d'un archivé d'autrui ou d'un actif ne modifie rien en base [#db988d4f7835ee90-1] [#441bfc843eb29e7f-1].
- Une restauration réussie répond 204 et la version SQL vaut 1 ensuite [#abb0f9977662a1c1-1], et zéro ligne restaurée lève ProductNotFoundException [#f5c49a417917c2d0-1].
- Un test de service construit le service à la main avec des mocks et une vraie PlanPolicy, sans Spring [#backend-core/050ca75f70ba7498-1], et les tests HTTP d'intégration se connectent par POST /api/auth/login pour obtenir le cookie jwt [#integrations/1e0ee164151873f2-1].

## 9. Questions ouvertes {#questions}

- Le décompte du quota est-il protégé contre les créations simultanées ? Selon le commentaire de PlanPolicy, la lecture sans verrou laisse passer N créations et doit être traitée avant la monétisation, aucun fait de code ne le confirme [#b77b7efbc9559640-1].
- Quand l'id du domaine est absent en base, save passe à la création avec ce même id : est-ce voulu [#47fa25977ab07f8c-1] ?

## 10. Alertes {#alerts}

- Selon le commentaire du contrôleur, BR-PRO-008 veut une liste vide en 200, mais le code renvoie 404 pour un produit existant du demandeur dont la liste d'événements est vide . Un client qui suit la règle reçoit une erreur ⇒ se fier au code, puis aligner l'un des deux avant de modifier cet endpoint [#eb30330df63ce2cd-1] [#4593c850244cd3aa-1]
- archiveById ne reçoit que l'id du produit et ne contrôle pas le propriétaire, alors que restoreProduct reçoit userId . Tout nouvel appelant peut archiver le produit d'autrui ⇒ poser le contrôle du propriétaire en amont ou ajouter userId au port [#0ff980658b0bc0d8-1] [#7e4b226aac0bc03f-1] [#ee944d529b683e6d-1]
- Le constructeur Event est appelé avec 11 arguments dans la création de produit, sans color ni archived, alors que EventServiceImpl.createEvent en passe 14 [#backend-core/356115a38b706fe0-2]. Les événements créés via un produit peuvent différer de ceux créés seuls : reprendre les mêmes valeurs en cas de changement.
- Une liste d'événements nulle est tolérée à la création , mais Product.addEvent et ArchivedProductDetailResponse.fromDomain appellent la liste sans contrôle de nullité . Un produit sans liste initialisée lève une NullPointerException ⇒ initialiser la liste ou ajouter la garde [#14ee1b6e889854a1-6] [#backend-core/7609dab35d65be14-1] [#b9323253bb16a540-1]
- getProducts et getArchivedProducts renvoient response.data sans validation Zod, alors que getArchivedProductDetail valide la réponse . Un changement de forme côté backend passe sans erreur ⇒ ajouter un schéma si la forme évolue [#integrations/bdb861ee54c6c577-1] [#8071243914e1a748-1] [#3272598cf02bb6fe-1]
- Le test getProducts_serviceThrows_propagates_notMaskedAs401 accepte toute Exception . Il reste vert si le type d'erreur change ⇒ préciser le type attendu avant de s'appuyer sur lui [#80aacdf81dad7441-2]

## 11. Couverture {#coverage}

- Fichiers du pack : 31 ; avec au moins un fait en base : 31 ; sans fait après remise en file : 0.
- Faits en base : 309, repris d'autres packs : +221, hors périmètre : -0, doublons écartés à la déduplication : -100, soit 430 dans le pool.
- Faits du pool venus d'un autre pack : 154 (par pack : section Relations).
- Destination des 430 faits du pool : Lexique 9 ; Règles 35 ; Endpoints et écrans 49 ; Tests attendus 110 ; Alertes / Questions ouvertes 58 ; annexe seule 126 ; écartés (sorte `other` ou inconnue) 43.
- Base : sha256 40dc4e236e43…, générée le 2026-12-16.
