---
pack: backend-core
kind: technical
name: Socle backend
generated_at: 2026-12-08T08:44:30Z
generator: synth/1
base_sha256: 61f1a22b2ebf045c044fb1baffba6340250b1e45f89353408819bd6733bde04a
facts_in_base: 537
facts_in_pool: 534
facts_cited: 81
sections: backend-core.sections.json
details: [backend-core.details.md, backend-core.details-2.md]
lang: fr
curated_at: 2026-12-08T08:54:48Z
curation: backend-core.curation.json
---
## 1. Quand activer {#activate}

Ce pack s'active quand la demande ou le code touche l'un de ces éléments.

- Chemins : `^backend:(?!src/main/resources/db/migration/)src/(main|test)/(java|resources)/`

## 2. Lexique {#lexicon}

Aucun fait de la base ne relève de cette section.

## 3. Conventions {#rules}

### Invariants
- Un modulus RSA inférieur à 2048 bits est refusé, et une clé de 1024 bits produit une IllegalStateException qui mentionne 2048 [#13ca8a70bb1017d7-1] [#cbb6a95eeba00a25-1]
- Les jetons sont signés et lus en RS256 uniquement, et les jetons émis à la connexion et au rafraîchissement (generateToken avec Authentication) portent un jti unique pour la révocation par session, la surcharge par nom d'utilisateur n'en pose pas [#0e3f907dd14ff23f-2] [#0e3f907dd14ff23f-1]
### Validation et DTO
- Un DTO de requête est une classe sans Lombok avec contraintes jakarta.validation et accesseurs écrits à la main, sauf quelques DTO de requête déclarés en record [#af65da57da3bf335-1] [#09081dcf1f5463ff-1] [#8870cb8fb2aa9b0e-1]
- Dans un PATCH, null signifie inchangé, donc le nom utilise @Pattern au lieu de @NotBlank et la couleur se réinitialise par un drapeau clearColor prioritaire [#e5c0483643898852-1] [#00242f1143423b22-1] [#1c94bdd8a0e7389a-2]
- Une validation entre deux champs est un getter booléen @AssertTrue qui renvoie true quand la condition ne s'applique pas [#6debc896782afd1c-1]
### Services et quotas
- Les écritures des services métier portent @Transactional et lèvent une exception de domaine quand l'agrégat est absent, le plus souvent après findDomain...ById et orElseThrow, et la plupart des lectures portent readOnly [#9ac458935b628952-1] [#6261ee76eb0c8523-1]
- Les seuils de monétisation par défaut sont enabled à false, free-limit à 20 et plus-limit à 200 [#6b4c945219ed2479-1]
- Toute catégorie assignée à un produit passe par resolveAssignableCategory, qui vérifie l'appartenance ou la nature système [#cda3e64821e0e389-1]
### Avatar et export
- L'ancien avatar n'est supprimé qu'après une sauvegarde réussie et si la référence diffère, et la suppression sans avatar est sans erreur [#7ad98dadd151539e-3] [#c3965a32d1dabe6a-1]
- Un échec d'export passe le job en FAILED avec un code fixe et ne journalise que l'identifiant du job et la classe d'exception [#5c775b34bd544ed0-2] [#5c775b34bd544ed0-3]
- Un format du mauvais mode lève ExportFormatNotSupportedException avant tout traitement, et le fichier reste téléchargeable 24 heures [#58d5194058c204c1-1] [#96769bfb2678cd5c-1]
- Les lectures de job filtrent sur le propriétaire et les transitions mark* de ExportJob n'ont aucune garde [#7f1c5ea0ed429d31-1] [#66742a1c0e93eafc-1]
### Contrôleurs et erreurs
- Dans ProductController, une route commence par requireOwner, tandis qu'EventController résout l'appelant par callerResolver.currentUser() puis traduit le DTO en commande par un mapper statique, l'appelant absent donnant 401 dans les deux cas [#7002f8717b619ad4-3] [#81e743caa09fb708-4] [#81e743caa09fb708-2]
- Une mise à jour d'événement attrape l'échec de verrou optimiste et relance EventConflictException avec l'état serveur [#706deb2946cbc390-1]
### Persistance
- Un enum à valeur externe passe par un AttributeConverter posé par @Convert et non par @Enumerated(STRING), qui reste la règle pour les autres enums [#de88930e68701c8b-1] [#b1d9d61fa2e29a19-1] [#46119bdcfa9f904b-1]
- La sauvegarde d'un User recharge l'entité gérée pour une mise à jour, et pour une création force l'id à null puis pose themePreference et tier dans l'adaptateur [#bc3922c7b4736430-1] [#bc3922c7b4736430-2]
### Tests d'intégration et architecture
- Les règles ArchUnit sont importées dans un @BeforeAll sans les classes de test, et chacune finit par .because(...) en français. Une règle déjà violée passe par FreezingArchRule.freeze, une règle stricte appelle rule.check [#e8a4a537d4a3d9e3-1] [#005e9b3100070e4b-5] [#005e9b3100070e4b-4] [#a5b8c322f614ec48-2]
- Le store de gel est versionné sous /archunit_store/stored.rules, et un test de gel l'isole dans un @TempDir via freeze.store.default.path et allowStoreCreation à true [#33554d684b04312c-1] [#b1bb860d85b192e8-2] [#9718cfa53c50b2e2-1] [#9718cfa53c50b2e2-2]
- La propriété app.rate-limit.enabled vaut true par défaut et un test dédié la force à false par @TestPropertySource [#4557ea74e00d46f6-1]
### Tests unitaires et web
- Dans les tests de services comme ProductServiceImplTest, un refus se vérifie par assertThatThrownBy puis isInstanceOf, l'absence d'écriture par verify(repository, never()).save(any()), et le contenu persisté par un ArgumentCaptor, d'autres tests utilisant assertThrows [#4d7d6e4f41a00ce0-4] [#4d7d6e4f41a00ce0-5] [#af2a01a5e80be7bb-1]
- Les tests de contrôleur sans contexte Spring utilisent MockMvc standaloneSetup, souvent avec GlobalExceptionHandler enregistré (certains sans), et ceux qui passent par CallerResolver doivent stubber currentUser(), sinon Mockito renvoie Optional.empty() et la réponse est 401 [#28333728bd072ed2-1] [#74732f44fb010fce-1] [#0ade4231f006ea16-1] [#393bb524bf62eb13-1]
- Un userId de chemin différent de celui de l'appelant donne 403 et un appelant absent donne 401, et le test vérifie qu'aucun appel service n'a eu lieu [#30075e7a1f58f09f-1] [#6207318cb3691bbe-1]
- Pour tester le mapping d'une exception vers un statut HTTP, le test construit un MockMvc dédié avec GlobalExceptionHandler ajouté par setControllerAdvice, et l'absence de champs internes se vérifie par doesNotExist() après jsonPath [#d4a821518ac43e66-1] [#fb8127c6459ffcd9-1]
- Un test d'intégration web ajoute @AutoConfigureMockMvc, s'authentifie par le post-processeur user avec ROLE_USER (ou un cookie nommé jwt), et crée ses données par des helpers persistX avec suffixe UUID [#6e374741eeb59c25-1] [#14cf77e4ac1639bd-1] [#6757bf4353efa808-1] [#8adb46bb9421bb40-1] [#e29b4a088a466ab0-2]
- Les méthodes de test suivent méthode_scénario_résultat, et les assertions AssertJ de certains tests, comme ceux de sécurité, portent un message français via as(...), sans que ce soit systématique [#53e2b6d620d2bb90-1] [#4d7d6e4f41a00ce0-1] [#e29b4a088a466ab0-1] [#a90d7e0759df7a9c-1]

## 4. Structure {#structure}

Aucun fait de la base ne relève de cette section.

## 5. Points d'entrée du socle {#surface}

- Le socle réutilisable côté backend est le port `backend:src/main/java/com/matimeline/eventmanager/domain/ports/repositories/ProductRepository.java:38-58` et ses adaptateurs JPA du dossier `infrastructure/adapters/repositories/jpa`, dont les comptages groupés par catégorie ne renvoient pas les catégories sans produit [#5604227826e2474a-1]
- Pour lire les archivés de produits, il faut passer par une requête native avec le prédicat archived = true écrit dans le SQL, car @SQLRestriction masque les archivés en HQL et dans findById, selon `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/ProductRepositoryJpaImpl.java:255-263` [#04c5835db1c5c76b-1]
- Les événements d'un produit archivé sont aussi lus en SQL natif, filtrés par product_id et triés par start_date puis id, voir `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/ProductRepositoryJpaImpl.java:277-282` [#04c5835db1c5c76b-2]
- La suppression d'un utilisateur surcharge deleteById par un DELETE natif sans passer par SimpleJpaRepository, et les enfants non cascadés restent à la charge du service, voir `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/UserRepositoryJpaImpl.java:150-156` [#532a4737c8a07e80-1]
- Les comptages et recherches par champ métier s'écrivent en JPQL chaîne via entityManager.createQuery avec paramètre nommé, et la recherche par nom renvoie Optional.empty si la liste est vide, voir `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/EventRepositoryJpaImpl.java:169-175` et `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/UserRepositoryJpaImpl.java:35-46` [#60a63c56d1f79db0-1] [#7eb991e8170a2193-1]
- La lecture d'un événement par identifiant délègue à super.findById puis convertit l'entité par eventMapper en modèle de domaine, voir `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/EventRepositoryJpaImpl.java:179-180` [#241827d4d4210b33-1]
- Les tests d'intégration vérifient l'état archivé en base par requête native via l'EntityManager et non par le repository, par exemple dans `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/ProductArchivedFilterIntegrationTest.java:217-218` [#9e97158c12a8a368-1] [#1dca422aecf95eee-1]

## 6. Fichiers critiques {#files}

Fichiers du pool au poids le plus élevé (11 sur 129), le poids étant la somme des scores de spécificité de leurs faits. Liste complète : annexe.

| Fichier | Faits | Sortes dominantes |
|---|---|---|
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ProductControllerOwnershipTest.java` | 23 | convention 15, test_case 5, suspicious 3 |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/ProductServiceImplTest.java` | 19 | convention 14, test_case 3, suspicious 2 |
| `backend:src/test/java/com/matimeline/eventmanager/build/BomDriftTest.java` | 17 | convention 14, test_case 2, suspicious 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ProductServiceImpl.java` | 14 | convention 12, suspicious 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/UserRepositoryJpaImpl.java` | 13 | convention 9, persistence_query 3, suspicious 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceRs256Test.java` | 18 | test_case 9, convention 5, config 2 |
| `backend:src/test/java/com/matimeline/eventmanager/architecture/ArchitectureTest.java` | 13 | convention 11, suspicious 1, test_case 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/CategoryDeleteReassignIntegrationTest.java` | 13 | convention 5, test_case 4, persistence_query 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/EventController.java` | 11 | convention 10, suspicious 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/JwtService.java` | 12 | convention 8, config 2, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/security/RsaKeyMaterial.java` | 11 | convention 8, config 2, validation 1 |

## 7. Relations avec d'autres packs {#relations}

Packs liés par des faits repris, des faits équivalents écartés à la déduplication ou le catalogue.

| Pack | Faits repris | Faits équivalents | Catalogue |
|---|---|---|---|
| product | 127 | 54 |  |
| event | 94 | 41 |  |
| user | 73 | 29 |  |
| export | 45 | 21 |  |
| session | 41 | 20 |  |
| category | 33 | 11 |  |

- Faits du pool par pack d'origine : product 127, backend-core 121, event 94, user 73, export 45, session 41, category 33

## 8. Tests attendus {#tests}

- Les tests d'erreur lisent le champ error, code stable en snake_case, et authentifient par un cookie nommé jwt [#d857dcc49f297361-3] [#d857dcc49f297361-2].
- Un test d'intégration étend AbstractPostgresIntegrationTest avec @SpringBootTest et @Transactional, crée ses données par em.persist avec un suffixe UUID, puis appelle em.flush et em.clear avant de relire [#3d63d52c8bd69b5d-2] [#89243418fb9f9921-1] [#b3b46de9925ac047-1].
- Le test de suppression de compte seede le second compte dans une transaction committée via TransactionTemplate et compte en SQL natif, ce qui voit les lignes archivées masquées par @SQLRestriction [#80de83998f7d8b90-4] [#45fa6a1bfbc2c38b-1].

## 9. Questions ouvertes {#questions}

- Le plafond d'événements est-il protégé contre les créations simultanées ? La javadoc de PlanPolicy dit que le décompte est sans verrou, aucun fait de code ne le traite [#4e600512eb9ee88d-1].

## 10. Alertes {#alerts}

- Selon la javadoc, la purge des événements doit être appelée avant celle des produits, et celle du compte en dernier, après events, products et categories. Respecter cet ordre dans tout enchaînement de suppression, aucun fait de code ne le vérifie ici [#6239eff43eb8e207-1] [#9ef29fb80f63c528-1].
- Le setter de Event s'appelle setProduct mais pose productId, alors que le getter est getProductId. Chercher setProduct et non setProductId, et ne pas y passer une entité, voir `backend:src/main/java/com/matimeline/eventmanager/domain/models/Event.java:79` [#92290e00ccdddfec-1].

## 11. Couverture {#coverage}

- Fichiers du pack : 284 ; avec au moins un fait en base : 129 ; sans fait après remise en file : 0.
- Faits en base : 537, repris d'autres packs : +0, hors périmètre : -0, doublons écartés à la déduplication : -3, soit 534 dans le pool.
- Faits du pool venus d'un autre pack : 413 (par pack : section Relations).
- Destination des 534 faits du pool : Conventions 312 ; Points d'entrée du socle 10 ; Tests attendus 117 ; Alertes / Questions ouvertes 59 ; annexe seule 12 ; écartés (sorte `other` ou inconnue) 24.
- Passe technique : scope 284 fichiers, lus 129 (45 %), non lus 155 : ce pack décrit le socle sur un échantillon, pas sur tout son scope.
- Base : sha256 61f1a22b2ebf…, générée le 2026-12-08.
