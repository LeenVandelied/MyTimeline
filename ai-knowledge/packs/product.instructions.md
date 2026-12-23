---
pack: product
kind: domain
name: Produit
generated_at: 2026-12-23T22:36:30
generator: synth/1
base_sha256: 37385a931d155a169eceaca30b87895f7f136339ebc3b0d98bc90be684500945
facts_in_base: 328
facts_in_pool: 457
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
| ArchivedProductResponse | Vue d'un produit archivé qui expose id, name, color et category, sans liste d'événements. | [#4979ae4bbfdaa717-1] |
| Catégorie du produit | Référence obligatoire du produit, au même titre que son utilisateur rattaché. | [#415b00e234a6ac37-1] [#ac90b7e3b9deb63d-1] |

## 3. Règles {#rules}

### Archivage et restauration
- La suppression archive le produit sans effacer la ligne, et `archiveById` ne contrôle pas le propriétaire. [#db49122981cfd745-1] [#7e4b226aac0bc03f-1]
- La restauration, réservée au propriétaire, incrémente `version` et lève `ProductNotFoundException` si le produit est inconnu, actif ou à autrui. [#b94a2c6577ba3262-1] [#ee944d529b683e6d-2]
### Création
- Le propriétaire est le `userId` du chemin. Celui du corps est ignoré, bien qu'obligatoire. [#b912bc34cf89d67a-1] [#ac0af14df9d9010e-1] [#c458a8f11ad15bc3-2]
- Le quota se vérifie par événement du lot (actifs plus rang), et un dépassement refuse toute la création avant persistance. [#14ee1b6e889854a1-3] [#8236045f458a8db1-1]
- En FREE ou PLUS, les événements actifs doivent rester sous `freeLimit` ou `plusLimit`, sauf monétisation désactivée ou utilisateur nul. [#11e0f21a84422e3d-2] [#11e0f21a84422e3d-3] [#11e0f21a84422e3d-1]
- Un utilisateur ou une catégorie introuvable bloque la création, et la catégorie se résout avec l'id de cet utilisateur. [#8236045f458a8db1-2] [#a7578002a30f737a-1] [#14ee1b6e889854a1-8]
- Le nom (non blanc, 100 caractères au plus) et la catégorie sont obligatoires. [#757eb13f1c44ca86-1] [#757eb13f1c44ca86-2] [#f1ff1bcbd432dc1a-1]
- Sans date, un événement prend celle du jour. Sans liste d'événements, le produit est créé seul. [#14ee1b6e889854a1-4] [#14ee1b6e889854a1-6]
### Mise à jour
- Un nom absent est ignoré. Fourni, il fait 1 à 100 caractères, non blanc, et le service ne le revalide pas. [#e6032e4c6921b184-1] [#e6032e4c6921b184-2] [#1f81adc7889b6ff7-1]
- `clearColor` prime sur `color` et rend la couleur héritée de la catégorie. Sans lui, une couleur nulle ne change rien. [#1f81adc7889b6ff7-4] [#1f81adc7889b6ff7-2]
- Une couleur fournie, à la création comme à la mise à jour, suit le format `#RRGGBB`. [#b147dbf13fec084b-1] [#85cfb8bf280a8bdd-1]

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
| ProductController.getArchivedProducts | GET /api/users/{userId}/products/archived renvoie les produits archivés du caller après requireOwner. | L90 | [#2ba17dfa95093054-1] |

## 5. Endpoints et écrans {#surface}

- Le DELETE d'un produit l'archive (204) et ne le supprime pas, et le POST restore le rend visible avec 204 [#895ce336064b5985-1] [#214af15c4a16cfc3-1].
- La liste des archivés est triée par updated_at décroissant et ne charge pas les événements [#2f24c825d05e665c-1] [#16047a9dbb90deae-2].
- La fiche archivée charge tous les événements, actifs et archivés, et lève ProductNotFoundException si le produit n'est pas à l'utilisateur [#57ae14b413d49fba-1] [#d4434f9d1c37b845-1].
- Le GET de la liste des produits n'a pas de try/catch et ne filtre pas les événements. La variante paginée du dépôt pagine d'abord les ids triés par id, puis charge produits et événements, et renvoie une liste vide si la page est vide [#38b72c1d6851ad52-1] [#bcb37a03dd33e5f4-1] [#a404ffbc862a833b-1] [#a404ffbc862a833b-2].
- countByCategoryId et updateCategoryForProducts comptent et réaffectent aussi les archivés, en contournant le filtre d'archivage [#6b4c701672dc27f4-1] [#4b4e75c10443fd43-1].
- deleteAllByUserId supprime physiquement tous les produits de l'utilisateur, archivés inclus [#796b2d6fe47571ce-1].

## 6. Fichiers critiques {#files}

Fichiers du pool au poids le plus élevé (10 sur 34), le poids étant la somme des scores de spécificité de leurs faits. Liste complète : annexe.

| Fichier | Faits | Sortes dominantes |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ProductServiceImpl.java` | 42 | business_rule 12, convention 11, suspicious 5 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ProductControllerOwnershipTest.java` | 53 | test_case 22, convention 19, role_check 4 |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/ProductServiceImplTest.java` | 45 | test_case 24, convention 14, business_rule 4 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ProductController.java` | 27 | endpoint 10, convention 7, business_rule 4 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/ProductRepositoryJpaImpl.java` | 35 | persistence_query 14, other 8, convention 7 |
| `frontend:services/productService.ts` | 23 | convention 10, suspicious 4, other 3 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ProductRestoreIntegrationTest.java` | 27 | test_case 11, business_rule 4, convention 4 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ProductArchivedDetailIntegrationTest.java` | 21 | test_case 10, convention 5, business_rule 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/ProductArchivedFilterIntegrationTest.java` | 24 | test_case 17, suspicious 2, business_rule 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/repositories/ProductRepository.java` | 13 | persistence_query 8, convention 3, other 1 |

## 7. Relations avec d'autres packs {#relations}

Packs liés par des faits repris, des faits équivalents écartés à la déduplication ou le catalogue.

| Pack | Faits repris | Faits équivalents | Catalogue |
|---|---|---|---|
| backend-core | 108 | 40 |  |
| integrations | 43 | 24 |  |
| frontend-core | 6 | 1 |  |
| authorization | 3 | 0 |  |

## 8. Tests attendus {#tests}

- Sans appelant, les routes produit répondent 401, et 403 si le `userId` du chemin diffère, sans appel de service. [#69d3e1f981dab48f-1] [#7ac6d3c43d51aac3-1]
- Un PATCH sur le produit d'autrui rend 403, mais sa restauration rend 404 et le laisse archivé. [#039fea85f2572670-1] [#db988d4f7835ee90-1]
- Sous une `PlanPolicy` à 20 et 200, 18 événements actifs plus 3 sont refusés sans sauvegarde, 17 plus 3 passent. [#4de9547380354437-1] [#d87e112a6ce3fdf3-1] [#5191ceb664151ec2-1]
- `clearColor` l'emporte sur une couleur fournie, et un PATCH sans ces champs conserve la couleur. [#abe44a2a3ad1bbde-1] [#ab04586cc2314a7e-1]
- Les champs des commandes de création et de mise à jour forment une liste fermée et ordonnée, à actualiser dans le test. [#3e33f4938e7eb25b-1]
- La réponse produit n'expose ni utilisateur ni propriétaire de catégorie. [#3d1c8f1b7951785a-1]
- En intégration repository, créer les données par `em.persist` avec suffixe UUID, puis `flush` et `clear` avant de relire. [#backend-core/783dfa46ee122137-1] [#backend-core/6cfa6e3b8e5d6422-2]
- La dernière migration doit échouer avec un message clair sur un produit orphelin, puis réussir après son rattachement. [#fbc5643972612d9b-1] [#2be4708a8eb9320c-1]

## 9. Questions ouvertes {#questions}

- Le décompte du quota est-il protégé contre les créations simultanées ? Selon le commentaire de PlanPolicy, la lecture sans verrou laisse passer N créations et doit être traitée avant la monétisation, aucun fait de code ne le confirme [#b77b7efbc9559640-1].
- Quand l'id du domaine est absent en base, save passe à la création avec ce même id : est-ce voulu [#47fa25977ab07f8c-1] ?

## 10. Alertes {#alerts}

- archiveById ne reçoit que l'id du produit et ne contrôle pas le propriétaire, alors que restoreProduct reçoit userId . Tout nouvel appelant peut archiver le produit d'autrui ⇒ poser le contrôle du propriétaire en amont ou ajouter userId au port [#0ff980658b0bc0d8-1] [#7e4b226aac0bc03f-1] [#ee944d529b683e6d-1]
- Le constructeur Event est appelé avec 11 arguments dans la création de produit, sans color ni archived, alors que EventServiceImpl.createEvent en passe 14 [#backend-core/356115a38b706fe0-2]. Les événements créés via un produit peuvent différer de ceux créés seuls : reprendre les mêmes valeurs en cas de changement.
- Une liste d'événements nulle est tolérée à la création , mais Product.addEvent et ArchivedProductDetailResponse.fromDomain appellent la liste sans contrôle de nullité . Un produit sans liste initialisée lève une NullPointerException ⇒ initialiser la liste ou ajouter la garde [#14ee1b6e889854a1-6] [#backend-core/7609dab35d65be14-1] [#b9323253bb16a540-1]
- getProducts et getArchivedProducts renvoient response.data sans validation Zod, alors que getArchivedProductDetail valide la réponse . Un changement de forme côté backend passe sans erreur ⇒ ajouter un schéma si la forme évolue [#integrations/bdb861ee54c6c577-1] [#8071243914e1a748-1] [#3272598cf02bb6fe-1]

## 11. Couverture {#coverage}

- Fichiers du pack : 34 ; avec au moins un fait en base : 34 ; sans fait après remise en file : 0.
- Faits en base : 328, repris d'autres packs : +225, hors périmètre : -0, doublons écartés à la déduplication : -96, soit 457 dans le pool.
- Faits du pool venus d'un autre pack : 160 (par pack : section Relations).
- Destination des 457 faits du pool : Lexique 9 ; Règles 36 ; Endpoints et écrans 51 ; Tests attendus 129 ; Alertes / Questions ouvertes 59 ; annexe seule 128 ; écartés (sorte `other` ou inconnue) 45.
- Base : sha256 37385a931d15…, générée le 2026-12-23.
