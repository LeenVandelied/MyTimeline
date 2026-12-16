---
pack: backend-core
kind: technical
name: Socle backend
generated_at: 2026-12-16T10:00:00Z
generator: synth/1
base_sha256: e81cad5e8c046e0d960a0b47d5ae25a889bdc1088c4de281c812430f635ad62e
facts_in_base: 700
facts_in_pool: 696
facts_cited: 125
sections: backend-core.sections.json
details: [backend-core.details.md, backend-core.details-2.md]
lang: fr
curated_at: 2026-12-14T12:00:00+01:00
curation: backend-core.curation.json
---
## 1. Quand activer {#activate}

Ce pack s'active quand la demande ou le code touche l'un de ces éléments.

- Chemins : `^backend:(?!src/main/resources/db/migration/)src/(main|test)/(java|resources)/`

## 2. Lexique {#lexicon}

Aucun fait de la base ne relève de cette section.

## 3. Conventions {#rules}

### Invariants
- Le domaine ne porte aucune annotation Spring ou JPA, aucune classe de base, et n'importe que java.time, java.util ou java.io. [#218fa7e0d9fd0779-1] [#75de4fc0cca95343-1] [#2da4b5325766143a-1]
- Selon la javadoc de ExportJobEntity, le mapping d'une entité reflète exactement la migration Flyway, car ddl-auto vaut validate et tout écart casse le démarrage. [#725f86b833e8e35d-1]
- Selon les javadocs de RecurrenceUnit et ThemePreference, le mapping de persistance se déclare côté entité d'infrastructure, et un enum à valeur externe se persiste par un AttributeConverter et non par @Enumerated(STRING). [#81fbc160dfec500c-1] [#de88930e68701c8b-1]
- Les services importent les ports du domaine et jamais une implémentation, et un port de service prend des commandes domaine en record, pas des DTO. [#e4aaf26e0d4de788-2] [#3649497eed73f9f7-1]
- Les méthodes de compte reçoivent un User caller issu du JWT, pas un identifiant brut. [#1fe54efea17b3195-2] [#d6d5911c6a9ed32f-1]
- Selon le commentaire d'ErrorCode, EVENT_QUOTA_EXCEEDED fait exception à la taxonomie des codes par statut HTTP et ne se généralise pas sans décision. [#624d668bd2ba6e53-1] [#c13537303f095796-2]
- La validation de configuration se fait au démarrage en fail-fast (@PostConstruct), et aucun message d'erreur ne reprend la valeur de la clé ou le message de l'exception sous-jacente. [#3372992d7afb3aab-1] [#1e299e939b17e348-2] [#b1ac55bc69cc26ab-1]
- Une propriété jwt.private-key vide déclenche une paire RSA éphémère, et selon la javadoc le profil prod impose une clé explicite (ProfileSafetyGuard). [#891330b9b1514b8d-1] [#edcab557b4d9c282-1]
- Un modulus RSA de moins de 2048 bits est refusé, et au démarrage cela remonte en IllegalStateException qui mentionne 2048. La clé jwt.previous-public-key sert à la rotation, avec le même contrôle de taille. [#8e460cfa0d38cc5a-1] [#13ca8a70bb1017d7-1] [#cbb6a95eeba00a25-1] [#4779a60e4f36c94a-1] [#6ee3ac6acb97d718-1]
- Les jetons sont signés en RS256, la vérification fige le même algorithme, et chaque jeton porte un jti unique utilisé pour la révocation par session. [#0e3f907dd14ff23f-2] [#0e3f907dd14ff23f-1]
- Selon la javadoc, ALLOWED_ORIGINS_EXPRESSION est la seule déclaration de l'expression d'origines CORS et ne se duplique pas. [#64ad286ed4c63f09-1] [#194e8d457b258769-1] [#f6eff35f5e88fbf7-1]
- Chaque créneau de limitation de débit a une clé app.rate-limit.<créneau>-per-minute et un plafond par défaut dans RateLimitingFilter. [#041f332d5d9bd462-1]
### Quotas et règles d'écriture
- La création d'événement appelle PlanPolicy.canCreateEvent avant la persistance et lève EventQuotaExceededException en cas de refus. [#9ac458935b628952-2]
- Pour un lot de créations, le quota se vérifie rang par rang, et un refus annule toute la création. [#b30ddcca7e325716-3]
- Les seuils de monétisation ont des valeurs par défaut (désactivée, 20 événements en gratuit, 200 en plus), lues par @Value dans PlanPolicy. [#6b4c945219ed2479-1]
- Une catégorie assignée à un produit passe par resolveAssignableCategory, qui vérifie l'appartenance ou la nature système. [#cda3e64821e0e389-1]
- Les services lisent par findDomain...ById puis orElseThrow vers une XNotFoundException, les écritures portent @Transactional et les lectures readOnly. [#9ac458935b628952-1] [#cda3e64821e0e389-2] [#b30ddcca7e325716-6] [#6261ee76eb0c8523-1]
- Selon le commentaire de ProductServiceImpl, l'identifiant reste null à la création pour que @GeneratedValue et @Version s'initialisent. [#b30ddcca7e325716-4]
### Récurrence
### Validation des requêtes
- Un DTO de requête est une classe sans Lombok, avec contraintes jakarta et accesseurs écrits à la main. [#af65da57da3bf335-1] [#573a55d2f0e0cdad-4]
- Sur une mise à jour partielle, le nom utilise @Pattern et non @NotBlank. [#e5c0483643898852-1] [#00242f1143423b22-1]
- Une validation croisée s'écrit en getter booléen @AssertTrue et @JsonIgnore qui renvoie true quand elle ne s'applique pas. [#6debc896782afd1c-1]
- Une valeur d'enum reçue est portée en String avec @Pattern ancré, pour obtenir le même 400 qu'un champ absent. [#69f6f66bf1af7815-1]
- Selon la javadoc, les bornes de saisie se valident au contrôleur et le service ne les revalide pas. [#400999427ef1f4c9-1]
### Projections de sortie
- Une projection se construit par fromDomain à partir du modèle domaine, sans entité d'infrastructure. [#09081dcf1f5463ff-1] [#8870cb8fb2aa9b0e-1] [#7af72517414f59fa-1]
- Selon la javadoc, une sortie n'expose jamais le hash de mot de passe, le jti ni userId, sauf version exposée sur EventResponse. [#5042f4433ac0d445-1] [#795dadaac9fca189-1] [#415041a13e235254-1]
### Export de données
- Un format du mauvais mode (inline ou async) lève ExportFormatNotSupportedException avant tout traitement. [#58d5194058c204c1-1]
- Le worker capture RuntimeException et Error, marque le job FAILED avec un code borné, et ne relance que les Error. [#5c775b34bd544ed0-3] [#65c6df8733fd5a4c-1]
- Seuls les codes de la liste blanche sortent vers l'API, et le journal d'erreur ne garde que l'identifiant du job et la classe d'exception. [#37231da7f30593c0-1] [#e225b4d3e8ce3948-1] [#5c775b34bd544ed0-10]
- Le plafond app.export.max-events vaut 100000 par défaut, les événements sont comptés avant tout chargement, et le fichier expire après 24 heures. [#c1746fd053bf151d-1] [#5c775b34bd544ed0-5] [#96769bfb2678cd5c-1]
- Les renderers rendent dans un flux appartenant à l'appelant, qu'ils ne ferment pas. [#42792ba0c9db528d-1] [#a5460e6ebb9b7667-2]
### Stockage et avatars
### Contrôleurs et erreurs
- Un appelant absent donne 401, et la propriété se vérifie avant tout traitement par requireOwner. [#81e743caa09fb708-2] [#7002f8717b619ad4-3]
- Une mise à jour d'événement convertit un échec de verrou optimiste en EventConflictException avec l'état serveur. [#706deb2946cbc390-1]
- Un code d'erreur est une constante snake_case d'ErrorCode, passée à buildBody avec le statut et le message. [#c13537303f095796-1] [#9ec61920bf74fa94-2]
### Persistance et mappers
- Un adaptateur JPA étend SimpleJpaRepository, implémente le port du domaine, porte le suffixe JpaImpl et ses recherches s'appellent findDomainX. [#38c73b1abe488c53-1] [#8e360bad8f6c9fdc-3] [#a8f182716b144f07-1]
- Le save de UserRepositoryJpaImpl met à jour l'entité gérée si l'id est renseigné, sinon crée avec id forcé à null. [#bc3922c7b4736430-1] [#bc3922c7b4736430-3] [#bc3922c7b4736430-2]
- Un mapper est un @Component avec toDomain et toEntity écrits à la main, et pour une relation LAZY il lit getId() sur le proxy. [#a9d9259a5df83dc3-1] [#efd7101cc2aa00d6-1] [#4a1a214e2e2d8711-2]
- Les énumérations sont persistées en STRING, ou par un @Convert dédié (sans autoApply) quand la forme stockée diffère. [#46119bdcfa9f904b-1] [#b1d9d61fa2e29a19-1] [#7921767bc7b0b9f9-1]
### Tests
- Les règles ArchUnit historiquement violées sont gelées par FreezingArchRule.freeze, et chacune finit par .because(...) en français. [#005e9b3100070e4b-4] [#a5b8c322f614ec48-2] [#005e9b3100070e4b-5]
- Un test de contrôleur utilise MockitoExtension, mocke les ports de domaine et monte MockMvc en standaloneSetup avec GlobalExceptionHandler. [#74732f44fb010fce-1] [#19cebe143dfff828-1] [#28333728bd072ed2-1]

## 4. Structure {#structure}

Aucun fait de la base ne relève de cette section.

## 5. Points d'entrée du socle {#surface}

- Les comptages d'événements suivent un motif unique, une JPQL en chaîne passée à createQuery avec son type de retour, un paramètre nommé, puis getSingleResult. Modèle dans `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/EventRepositoryJpaImpl.java:169-175`. [#60a63c56d1f79db0-1]
- La lecture d'un événement par identifiant passe par super.findById, puis eventMapper convertit l'entité en modèle de domaine. [#241827d4d4210b33-1]
- Le comptage par catégorie se fait en une requête groupée qui renvoie une Map, et les catégories sans produit en sont absentes. Le appelant doit traiter l'absence comme zéro. [#5604227826e2474a-1]
- L'export des données utilisateur lit les produits par pages et s'arrête au premier lot plus court que la taille demandée. Le nombre d'événements est délégué au repository sans charger les produits. [#54b9d0b674d660de-1] [#ad3b2ef0a331ecd3-1]
- Dans les tests d'intégration, l'état en base (archivé, présence physique, comptage par catégorie) se vérifie par SQL natif sur em, pour voir les lignes archivées que le repository cache. [#1dca422aecf95eee-1] [#9bbe4b9f50aed966-1] [#9e97158c12a8a368-1]

## 6. Fichiers critiques {#files}

Fichiers du pool au poids le plus élevé (11 sur 144), le poids étant la somme des scores de spécificité de leurs faits. Liste complète : annexe.

| Fichier | Faits | Sortes dominantes |
|---|---|---|
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/ProductControllerOwnershipTest.java` | 23 | convention 15, test_case 5, suspicious 3 |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/ProductServiceImplTest.java` | 19 | convention 14, test_case 3, suspicious 2 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/ProductServiceImpl.java` | 16 | convention 14, suspicious 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/UserRepositoryJpaImpl.java` | 16 | convention 11, persistence_query 3, suspicious 2 |
| `backend:src/test/java/com/matimeline/eventmanager/build/BomDriftTest.java` | 17 | convention 14, test_case 2, suspicious 1 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/AsyncExportRunner.java` | 16 | convention 15, config 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/security/JwtServiceRs256Test.java` | 18 | test_case 9, convention 5, config 2 |
| `backend:src/test/java/com/matimeline/eventmanager/architecture/ArchitectureTest.java` | 13 | convention 11, suspicious 1, test_case 1 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/CategoryDeleteReassignIntegrationTest.java` | 13 | convention 5, test_case 4, persistence_query 2 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/EventController.java` | 11 | convention 10, suspicious 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/ProductRepositoryJpaImpl.java` | 14 | convention 6, persistence_query 6, other 2 |

## 7. Relations avec d'autres packs {#relations}

Packs liés par des faits repris, des faits équivalents écartés à la déduplication ou le catalogue.

| Pack | Faits repris | Faits équivalents | Catalogue |
|---|---|---|---|
| product | 143 | 64 |  |
| event | 124 | 51 |  |
| user | 101 | 43 |  |
| export | 107 | 35 |  |
| session | 41 | 20 |  |
| category | 35 | 13 |  |

- Faits du pool par pack d'origine : backend-core 145, product 143, event 124, export 107, user 101, session 41, category 35

## 8. Tests attendus {#tests}

- Le test de suppression de compte seede le second compte dans une transaction committée et compte les lignes en natif, pour voir les produits archivés masqués par @SQLRestriction. [#80de83998f7d8b90-4] [#45fa6a1bfbc2c38b-1]
- Les tests fixent qu'un rejet ne persiste rien, avec verify never sur save ou sur le service, y compris pour une validation @Valid qui répond 400. [#b36e33b6c6b14af8-1] [#8ccee0097639357c-2] [#bed6862ddda560c7-1] [#1d92cb7338726446-2]
- Selon la javadoc, un test de validation ne stubbe pas l'identité de l'appelant, car la validation échoue avant le corps du contrôleur. [#1d92cb7338726446-1]
- Les tests de service se construisent à la main avec des mocks Mockito ou MockitoExtension, sans contexte Spring. [#050ca75f70ba7498-1] [#d468f061532819b7-2] [#4580355a31887c2f-1]
- Les tests JWT fixent qu'un jeton vide lève JwtException et non IllegalArgumentException, que validateToken renvoie false sans exception, et que les jetons d'attaque sont forgés à la main. [#f596a9537d38c223-1] [#4709b05cbdd803a6-1] [#19cdf77ff40c8284-1]
- Le JWKS publie un ensemble exact de propriétés, un modulus de 256 octets, et la clé publiée vérifie un jeton réellement émis. [#79f9cb61c8ea5bd6-1] [#306e6b8b8e01a3f3-1] [#f0226d464073714c-1]
- Les tests de non-fuite fixent l'absence du mot de passe dans l'export, de la clé API dans le health, et de la valeur de clé dans le message de démarrage. [#9f71574cdc37938b-1] [#2ed7f484b7341552-1] [#8d1256177e1a2b3a-1]
- Le test golden d'export normalise CRLF en LF et vérifie que le fichier de référence ne contient que des adresses example.test ou example.com et des UUID synthétiques. [#ee83bb41ef24e393-1] [#012f1476814cd58b-1] [#012f1476814cd58b-2]
- Une propriété ou variable d'environnement blanche de limitation de débit se lie à null et applique le défaut, testé sur un contexte minimal. [#efb4e2cff5ff33f2-2] [#0ca4ba330bd811c4-1]

## 9. Questions ouvertes {#questions}

- Le 404 sur liste vide de getEventsByProductId est-il voulu ? Selon le commentaire, la règle BR-PRO-008 prévoit une liste vide en 200, mais le comportement est conservé car le frontend le reçoit, et un ticket doit trancher. [#b74f3e301a0a2e92-1]

## 10. Alertes {#alerts}

- La surcharge generateToken(String) ne pose aucun jti, alors que le commentaire de la surcharge Authentication dit que chaque jeton en porte un, et un test s'appuie sur cette différence. Pour un jeton qui doit porter un jti, passer par la surcharge Authentication. [#46b3392f051dc8d7-1] [#25502744b7e06967-1]
- ProductServiceImpl.createProduct construit Event avec 11 arguments, sans color ni archived, alors que EventServiceImpl.createEvent en passe 14. Les événements créés avec un produit n'ont pas ces valeurs, donc aligner les deux constructions si on touche à ces champs. [#356115a38b706fe0-2]
- Le setter de Event s'appelle setProduct alors que le champ et le getter sont productId et getProductId. Un code qui cherche setProductId ne le trouve pas, utiliser setProduct. [#92290e00ccdddfec-1]
- Le champ events de ProductCreationRequest n'a pas @Valid, donc les contraintes de EventCreationRequest ne se déclenchent pas via cette classe. Ajouter @Valid si la validation imbriquée est attendue. [#d58358f7f920e99c-1]
- Product.addEvent appelle events.add sans contrôle de nullité alors que hasEvents teste cette même liste. Initialiser la liste avant d'appeler addEvent. [#7609dab35d65be14-1]
- ProductRepository.deleteById renvoie void, contrairement aux autres suppressions qui renvoient le nombre de lignes touchées. On ne peut pas y tester le compte, ne pas copier le patron des autres ports. [#9b7746546e555a11-1] [#2be94c02109264c2-1]

## 11. Couverture {#coverage}

- Fichiers du pack : 290 ; avec au moins un fait en base : 144 ; sans fait après remise en file : 0.
- Faits en base : 700, repris d'autres packs : +0, hors périmètre : -0, doublons écartés à la déduplication : -4, soit 696 dans le pool.
- Faits du pool venus d'un autre pack : 551 (par pack : section Relations).
- Destination des 696 faits du pool : Conventions 399 ; Points d'entrée du socle 16 ; Tests attendus 168 ; Alertes / Questions ouvertes 67 ; annexe seule 14 ; écartés (sorte `other` ou inconnue) 32.
- Passe technique : scope 290 fichiers, lus 144 (49 %), non lus 146 : ce pack décrit le socle sur un échantillon, pas sur tout son scope.
- Base : sha256 e81cad5e8c04…, générée le 2026-12-16.
