---
pack: backend-core
kind: technical
name: Socle backend
generated_at: 2026-12-23T22:36:30
generator: synth/1
base_sha256: 480511e92bb46cc368a3f141de5b16029edd2aaef186ecdf877c918927cdf463
facts_in_base: 760
facts_in_pool: 756
facts_cited: 76
sections: backend-core.sections.json
details: [backend-core.details.md, backend-core.details-2.md]
lang: fr
curated_at: 2026-12-23T22:36:30
curation: backend-core.curation.json
---
## 1. Quand activer {#activate}

Ce pack s'active quand la demande ou le code touche l'un de ces éléments.

- Chemins : `^backend:(?!src/main/resources/db/migration/)src/(main|test)/(java|resources)/`

## 2. Lexique {#lexicon}

Aucun fait de la base ne relève de cette section.

## 3. Conventions {#rules}

### Invariants
- Les services implémentent un port du domaine et reçoivent des ports par constructeur, en champs final. [#e4aaf26e0d4de788-2] [#e4aaf26e0d4de788-3] [#236210d6c8422c75-1]
- Les ports de service ne reçoivent pas de DTO : le contrôleur les traduit en commandes du domaine (EventService) ou en valeurs séparées (CategoryService) [#3649497eed73f9f7-1] [#81e743caa09fb708-4] [#5894a378162b1569-1]
- Les opérations du compte connecté (UserService, AvatarService) reçoivent l'appelant, tiré du JWT selon la javadoc, alors que la réinitialisation de mot de passe part d'un email fourni par le client [#1fe54efea17b3195-2] [#55e7d17002289562-1] [#d6d5911c6a9ed32f-1]
- Les réponses n'exposent ni hash de mot de passe, ni jti, ni userId de session (javadoc). [#5042f4433ac0d445-1] [#795dadaac9fca189-1]
### Erreurs et codes HTTP
- Les corps d'erreur construits par AuthController ne portent que le code stable (les échecs @Valid, traités par GlobalExceptionHandler, portent d'autres champs), et un échec inattendu du login est journalisé puis renvoyé en 500 [#88c006e57300e31a-3] [#88c006e57300e31a-1]
### Sécurité et sessions
- Un modulus RSA sous 2048 bits est refusé, clé privée comme clé publique précédente. [#13ca8a70bb1017d7-1] [#8e460cfa0d38cc5a-1] [#6ee3ac6acb97d718-1] [#cbb6a95eeba00a25-1]
- Sans `jwt.private-key`, une paire RSA éphémère est générée, et le profil prod impose une clé explicite (javadoc). [#891330b9b1514b8d-1] [#edcab557b4d9c282-1]
- Les jetons émis par `JwtService` sont en RS256 figé, et `jwt.previous-public-key` sert à leur rotation [#0e3f907dd14ff23f-2] [#4779a60e4f36c94a-1]
- Le refresh valide le token, refuse un jti révoqué, puis révoque l'ancienne session avant d'enregistrer la nouvelle. [#312447127500603b-1]
- Les valeurs CORS viennent de app.cors.allowed-origins par profil, et SecurityConfig comme DevCorsStartupLogger les lisent via SecurityConfig.ALLOWED_ORIGINS_EXPRESSION [#64ad286ed4c63f09-1] [#f6eff35f5e88fbf7-1] [#194e8d457b258769-1]
- L'IP est anonymisée avant l'enregistrement de la session et le User-Agent tronqué à 255 caractères. [#ec06065e5156dcd5-1] [#7a4c1e334d329ebe-1]
### DTO et validation
- Les bornes de saisie se posent sur le DTO avec `@Valid` au contrôleur, et le service produit ne les revalide pas (javadoc). [#81e743caa09fb708-1] [#400999427ef1f4c9-1]
- Dans la mise à jour partielle d'un produit, null signifie inchangé, le nom refuse le blanc sans être obligatoire et `clearColor` efface la couleur, avec priorité [#1c94bdd8a0e7389a-1] [#e5c0483643898852-1] [#00242f1143423b22-1] [#1c94bdd8a0e7389a-2]
- La mise à jour d'une catégorie fait exception, un null sur la couleur ou la description efface la valeur (javadoc). [#58ec2cfab8be5abc-1]
- Un enum reçu en requête reste une chaîne contrôlée par motif, pour qu'une valeur invalide donne le même 400 qu'un champ absent. [#69f6f66bf1af7815-1]
### Persistance et services
- Le soft delete des produits repose sur `@SQLRestriction`, et la suppression par le contrôleur archive puis répond 204. [#1cde148ce35ea68c-1] [#c533da6b54a752d5-1]
- `themePreference` et `tier` sont posés dans l'adaptateur en plus du mapper. [#bc3922c7b4736430-2] [#8e02cfb568502cc0-1]
- La catégorie d'un produit doit appartenir à l'appelant ou être une catégorie système. [#cda3e64821e0e389-1]
- Le quota d'événements se contrôle avant persistance, rang par rang sur un lot, et un refus annule toute la création du produit. [#9ac458935b628952-2] [#b30ddcca7e325716-3]
- Les écritures de service sont transactionnelles, les lectures en lecture seule. [#b30ddcca7e325716-6] [#fc2238d30009d3ee-1] [#6261ee76eb0c8523-1]
### Exports et fichiers
- Les transitions de job n'ont aucune garde dans le modèle, l'appelant répond de leur ordre. [#66742a1c0e93eafc-1]
### Tests et build
- Tout `@SpringBootTest` étend `AbstractPostgresIntegrationTest` (profil `test`, Postgres jetable). [#784c974edb4c82c0-3] [#9b3b36b46f6db347-2] [#941a5e416123c04c-2]
- Une règle ArchUnit gelée ne casse que sur une nouvelle violation, une règle stricte s'exécute sans gel. [#005e9b3100070e4b-4] [#a5b8c322f614ec48-2]
### Vérifié dans le code
- `EventService.findDomainEventByProductId` rend une liste vide, sans exception, pour un produit sans événement [#event/8eb38ee0a12469c3-1] `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/EventRepositoryJpaImpl.java:38-47`.

## 4. Structure {#structure}

Aucun fait de la base ne relève de cette section.

## 5. Points d'entrée du socle {#surface}

- Les comptages d'événements suivent un motif unique, une JPQL en chaîne passée à createQuery avec son type de retour, un paramètre nommé, puis getSingleResult. Modèle dans `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/EventRepositoryJpaImpl.java:169-175`. [#60a63c56d1f79db0-1]
- La lecture d'un événement par identifiant passe par super.findById, puis eventMapper convertit l'entité en modèle de domaine. [#241827d4d4210b33-1]
- Le comptage par catégorie se fait en une requête groupée qui renvoie une Map, et les catégories sans produit en sont absentes. Le appelant doit traiter l'absence comme zéro. [#5604227826e2474a-1]
- L'export des données utilisateur lit les produits par pages et s'arrête au premier lot plus court que la taille demandée. Le nombre d'événements est délégué au repository sans charger les produits. [#54b9d0b674d660de-1] [#ad3b2ef0a331ecd3-1]
- Dans les tests d'intégration, l'état en base (archivé, présence physique, comptage par catégorie) se vérifie par SQL natif sur em, pour voir les lignes archivées que le repository cache. [#1dca422aecf95eee-1] [#9bbe4b9f50aed966-1] [#9e97158c12a8a368-1]

## 6. Fichiers critiques {#files}

Fichiers du pool au poids le plus élevé (11 sur 154), le poids étant la somme des scores de spécificité de leurs faits. Liste complète : annexe.

| Fichier | Faits | Sortes dominantes |
|---|---|---|
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ProductControllerOwnershipTest.java` | 23 | convention 15, test_case 5, suspicious 3 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ProductServiceImpl.java` | 17 | convention 15, suspicious 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/AuthController.java` | 19 | convention 15, config 2, other 1 |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/ProductServiceImplTest.java` | 19 | convention 14, test_case 3, suspicious 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/UserRepositoryJpaImpl.java` | 16 | convention 11, persistence_query 3, suspicious 2 |
| `backend:src/test/java/com/matimeline/eventmanager/build/BomDriftTest.java` | 17 | convention 14, test_case 2, suspicious 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java` | 16 | convention 15, config 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceRs256Test.java` | 18 | test_case 9, convention 5, config 2 |
| `backend:src/test/java/com/matimeline/eventmanager/architecture/ArchitectureTest.java` | 13 | convention 11, suspicious 1, test_case 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/CategoryDeleteReassignIntegrationTest.java` | 13 | convention 5, test_case 4, persistence_query 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/EventController.java` | 11 | convention 10, suspicious 1 |

## 7. Relations avec d'autres packs {#relations}

Packs liés par des faits repris, des faits équivalents écartés à la déduplication ou le catalogue.

| Pack | Faits repris | Faits équivalents | Catalogue |
|---|---|---|---|
| product | 148 | 62 |  |
| event | 144 | 59 |  |
| user | 129 | 57 |  |
| export | 107 | 35 |  |
| session | 41 | 20 |  |
| category | 35 | 13 |  |

- Faits du pool par pack d'origine : backend-core 152, product 148, event 144, user 129, export 107, session 41, category 35

## 8. Tests attendus {#tests}

- Un test d'intégration étend `AbstractPostgresIntegrationTest`, sème par `em.persist` avec suffixe UUID, puis fait `flush` et `clear` avant de relire. [#73b12e1b6316535e-1] [#783dfa46ee122137-1] [#6cfa6e3b8e5d6422-2]
- La purge de compte se vérifie par comptage natif, qui voit les lignes masquées par `@SQLRestriction`. [#45fa6a1bfbc2c38b-1]
- Un refus de quota ou de version périmée ne persiste rien. [#8ccee0097639357c-2] [#b36e33b6c6b14af8-1]
- Le champ `error` d'une réponse d'erreur porte un code stable en snake_case. [#d857dcc49f297361-3] [#e10813059dc06889-1]

## 9. Questions ouvertes {#questions}

Aucun fait de la base ne relève de cette section.

## 10. Alertes {#alerts}

- La surcharge generateToken(String) ne pose aucun jti, alors que le commentaire de la surcharge Authentication dit que chaque jeton en porte un, et un test s'appuie sur cette différence. Pour un jeton qui doit porter un jti, passer par la surcharge Authentication. [#46b3392f051dc8d7-1] [#25502744b7e06967-1]
- ProductServiceImpl.createProduct construit Event avec 11 arguments, sans color ni archived, alors que EventServiceImpl.createEvent en passe 14. Les événements créés avec un produit n'ont pas ces valeurs, donc aligner les deux constructions si on touche à ces champs. [#356115a38b706fe0-2]
- Le setter de Event s'appelle setProduct alors que le champ et le getter sont productId et getProductId. Un code qui cherche setProductId ne le trouve pas, utiliser setProduct. [#92290e00ccdddfec-1]
- Le champ events de ProductCreationRequest n'a pas @Valid, donc les contraintes de EventCreationRequest ne se déclenchent pas via cette classe. Ajouter @Valid si la validation imbriquée est attendue. [#d58358f7f920e99c-1]
- Product.addEvent appelle events.add sans contrôle de nullité alors que hasEvents teste cette même liste. Initialiser la liste avant d'appeler addEvent. [#7609dab35d65be14-1]
- ProductRepository.deleteById renvoie void, contrairement aux autres suppressions qui renvoient le nombre de lignes touchées. On ne peut pas y tester le compte, ne pas copier le patron des autres ports. [#9b7746546e555a11-1] [#2be94c02109264c2-1]

## 11. Couverture {#coverage}

- Fichiers du pack : 298 ; avec au moins un fait en base : 154 ; sans fait après remise en file : 0.
- Faits en base : 760, repris d'autres packs : +0, hors périmètre : -0, doublons écartés à la déduplication : -4, soit 756 dans le pool.
- Faits du pool venus d'un autre pack : 604 (par pack : section Relations).
- Destination des 756 faits du pool : Conventions 431 ; Points d'entrée du socle 16 ; Tests attendus 189 ; Alertes / Questions ouvertes 72 ; annexe seule 14 ; écartés (sorte `other` ou inconnue) 34.
- Passe technique : scope 298 fichiers, lus 154 (51 %), non lus 144 : ce pack décrit le socle sur un échantillon, pas sur tout son scope.
- Base : sha256 480511e92bb4…, générée le 2026-12-23.
