---
pack: event
kind: domain
name: Événement
generated_at: 2026-12-07T10:05:56Z
generator: synth/1
base_sha256: 66ec517cea8b1512e89758aa77ca7a032d6f9ce40c4e4fe3a192eac7115f6406
facts_in_base: 368
facts_in_pool: 460
facts_cited: 73
sections: event.sections.json
details: [event.details.md]
lang: fr
curated_at: 2026-12-08T08:54:48Z
curation: event.curation.json
---
## 1. Quand activer {#activate}

Ce pack s'active quand la demande ou le code touche l'un de ces éléments.

- Mots-clés : event, événement, evenement, recurrence, récurrence, timeline, passwordresettoken
- Routes : `/api/events`
- Entités : EventEntity, PasswordResetTokenEntity

## 2. Lexique {#lexicon}

| Terme | Sens dans ce projet | Faits |
|---|---|---|
| Event et EventEntity | Deux représentations distinctes, le modèle domaine sans annotation JPA et l'entité JPA mappée sur la table events. | [#9f47cf2ed415c352-1] [#14dc8524b3c647c3-1] |
| capped | Drapeau du résultat d'expansion de récurrence, rendu avec la liste des occurrences. | [#effb4c4f551b2278-1] |
| RecurrenceUnit | Unité de récurrence de l'événement, persistée sous forme de chaîne dans la colonne recurrence_unit. | [#53c142807d114b66-1] [#b93c87fb9794fe92-1] |
| version | Champ non nul qui active le verrouillage optimiste de l'entité. | [#ac2feb0c65d695b0-1] |
| product | Produit auquel chaque événement appartient obligatoirement, via la colonne product_id. | [#e728103885db3ab0-1] |

## 3. Règles {#rules}

### Création
- Le quota n'est contrôlé que si le produit a un propriétaire, et un refus du plan lève EventQuotaExceededException (402) [#1426ab5c3f700cf3-2] [#cdf027b2e9c1f145-1].
- Le comptage du quota exclut les événements archivés et ceux des produits archivés [#58fd475d5616bbd9-1].
- Le type (duration ou single) est validé après le quota, sinon 422 [#3763682fea712bd5-1] [#46a69cbe989ff7c9-1].
- recurrenceUnit est exigée si isRecurring vaut true, et le contrôle est ignoré sinon [#6a6a2db764ed3efc-1] [#7977434abbbee36a-1].
- Sans date dans la commande, startDate vaut la date du jour [#1426ab5c3f700cf3-3].
### Modification partielle
- Un champ null du PATCH n'est pas appliqué [#469d0ef9c8a70cdc-1].
- Si la version fournie diffère de la version courante, EventConflictException renvoie un 409 avec serverVersion et serverEvent, et sans version le contrôle n'est pas armé [#f429173d1849e6cf-2] [#c1e0541b0e22e2d8-1].
- Un événement récurrent sans recurrenceUnit après fusion renvoie un 400 [#98cf4b5faf0ea7a3-1] [#e627418030325863-1].
- La suppression bulk ne filtre pas sur la version et lève EventNotFoundException si aucune ligne n'est touchée [#bec625ceb1fa0d16-1] [#b2c8a12ba0d6c2cb-1].
### Récurrence et durées
- L'expansion s'arrête à 4000 occurrences, et une série sans fin court 5 ans après startDate [#88be71a4931b03eb-1] [#592a138d8cdd8079-1] [#fa69178877d2f4c1-1].
- RecurrenceUnit.fromString accepte la casse et les pluriels, renvoie null si vide et lève sinon IllegalArgumentException [#248944a8cbcae2ab-1] [#d7ffd89a5f60b2e5-1].
### Vérifié dans le code
- Dans RecurrencePreviewController.previewRecurrence, l'IllegalArgumentException de RecurrenceExpansionServiceImpl.expand pour une borne antérieure est traduite en RecurrenceEndDateBeforeStartException (422) [#260f81d202fbedaa-1] [#2b0d742a9f9403eb-1] `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/RecurrencePreviewController.java:71-74`.
- RecurrencePreviewRequest impose @NotNull sur startDate et recurrenceUnit, donc dans previewRecurrence l'IllegalArgumentException de expand ne vient que de recurrenceEndDate antérieure à startDate. Garder ces contraintes si le catch reste large [#4b5df5d3a2b86beb-1] [#791d421bf48e8583-1] [#aeb33821be3d7854-1] `backend:src/main/java/com/matimeline/eventmanager/application/dtos/RecurrencePreviewRequest.java:27-32`.

## 4. Structure {#structure}

#### backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/EventController.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| EventController.createEvent | POST /api/events valide un EventCreationRequest, renvoie 401 sans utilisateur courant, 404 si le produit est absent, et 201 avec EventResponse en cas de succès. | L46-69 | [#c2d52af73209c0c3-1] |
| EventController.updateEvent | PATCH /api/events/{id} vérifie l'ownership, appelle updateEvent avec une EventUpdateCommand et renvoie 200 avec EventResponse. | L71-95 | [#15b09c65b34b16dc-1] |
| EventController.deleteEvent | DELETE /api/events/{id} vérifie l'ownership, appelle deleteById, puis renvoie 200 sans corps. | L97-105 | [#b47e4a8d8516d040-1] |
#### backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/RecurrencePreviewController.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| RecurrencePreviewController.previewRecurrence | POST /api/events/recurrence-preview calcule le nombre d'occurrences et le flag capped sans rien persister, et renvoie 200 avec RecurrencePreviewResponse. | L56-76 | [#2b0d742a9f9403eb-1] |
#### backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/EventRepositoryJpaImpl.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| EventRepositoryJpaImpl | Le repository étend SimpleJpaRepository<EventEntity, UUID> et implémente le port EventRepository. | L19-22 | [#2fb21fb412b8029c-1] |
#### backend:src/main/java/com/matimeline/eventmanager/infrastructure/entities/EventEntity.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| EventEntity | EventEntity est une entité JPA mappée sur la table events, avec AuditingEntityListener. | L16-19 | [#14dc8524b3c647c3-1] |
| EventEntity.id | L'identifiant est un UUID généré par GenerationType.AUTO. | L21-23 | [#3e68e4ea930a64c2-1] |

## 5. Endpoints et écrans {#surface}

- Le PATCH appelle ce contrôle avant toute modification et renvoie sa réponse de refus si elle n'est pas nulle [#27e1056000133833-1].
- Le POST de création lève AccessDeniedException si le produit n'a pas d'utilisateur ou n'appartient pas à l'appelant, en plus des 401 et 404 [#c2d52af73209c0c3-1] [#fab4dd8e4fbda1d1-1].
- Le service de création contrôle le quota du propriétaire avant d'enregistrer, et le comptage ne retient que les événements non archivés [#1426ab5c3f700cf3-1] [#50723623759efc57-1].
- DELETE renvoie 200 sans corps et le service deleteById ne renvoie rien, alors que le port de dépôt déclare une suppression qui renvoie un nombre de lignes [#b47e4a8d8516d040-1] [#69da93800195325a-1] [#92ea5b8b1d75d1d3-1].
- Le PATCH vérifie la version optimiste, n'applique que les champs non null, recalcule endDate et contrôle les dates [#98cf4b5faf0ea7a3-4]. Le dépôt ne recopie ni version ni createdAt sur l'entité gérée [#185e3db446432160-1].
- POST /api/events/recurrence-preview ne persiste rien et délègue le calcul au port d'expansion, le front valide sa réponse par schéma [#2b0d742a9f9403eb-1] [#ea1092bc6cc9c87e-1] [#233f4b0dbeb05d4c-1].
- La purge d'un utilisateur supprime ses événements en SQL natif, produits archivés inclus (`backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/EventRepositoryJpaImpl.java:105-113`) [#ceb0c8ee122ce658-2] [#a37dd85e63f881fe-2].

## 6. Fichiers critiques {#files}

Fichiers du pool au poids le plus élevé (11 sur 55), le poids étant la somme des scores de spécificité de leurs faits. Liste complète : annexe.

| Fichier | Faits | Sortes dominantes |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/GlobalExceptionHandler.java` | 29 | business_rule 13, convention 6, validation 6 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/EventServiceImpl.java` | 28 | business_rule 12, convention 6, service_method 5 |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/EventServiceImplTest.java` | 41 | test_case 19, business_rule 9, validation 7 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/EventController.java` | 21 | convention 10, role_check 4, endpoint 3 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/EventOptimisticLockConflictIntegrationTest.java` | 18 | test_case 8, business_rule 4, convention 2 |
| `backend:src/main/java/com/matimeline/eventmanager/utils/Utils.java` | 10 | convention 5, validation 3, business_rule 1 |
| `frontend:services/eventService.ts` | 14 | convention 5, service_method 4, suspicious 3 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/RecurrenceExpansionServiceImpl.java` | 9 | business_rule 4, validation 2, other 1 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/EventRepositoryJpaImpl.java` | 14 | persistence_query 4, convention 3, business_rule 2 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/EventCreationRequest.java` | 9 | validation 5, other 2, business_rule 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/ports/repositories/EventRepository.java` | 9 | persistence_query 4, convention 3, business_rule 1 |

## 7. Relations avec d'autres packs {#relations}

Packs liés par des faits repris, des faits équivalents écartés à la déduplication ou le catalogue.

| Pack | Faits repris | Faits équivalents | Catalogue |
|---|---|---|---|
| backend-core | 73 | 22 |  |
| integrations | 42 | 26 |  |
| frontend-core | 14 | 1 |  |

## 8. Tests attendus {#tests}

- Les tests fixent qu'isRecurring à true sans recurrenceUnit est rejeté, sauf si la base en porte déjà une. [#69148eba8dd8493d-1] [#756d399c4e29e8ed-1]
- Les tests fixent qu'un PATCH de startDate sur un event duration recalcule endDate, et qu'une endDate avant le début est rejetée. [#ab019567865d197b-1] [#87275881e94e34de-1]
- Les tests fixent qu'une suppression coûte une seule instruction JDBC et l'emporte sur une édition concurrente. [#b1309cfd2133ba3c-1] [#c3bb287829b2fbd5-1]
- Les tests fixent que le quota compte hors archivés et produits archivés, et qu'au plafond POST renvoie 402. [#a91b37e741acff02-1] [#65854e5316a4e8ea-1] [#0b302ddb9fbb3d54-1]
- Un test de contrainte CHECK insère en SQL natif la valeur interdite. [#2a86b0d26690dd42-1]
- Les tests d'intégration persistent leurs données par des helpers puis em.flush(), et passent par les ports de service. [#backend-core/f9e8e65baaee9128-1] [#backend-core/b55a7ec212a15aa8-1]
- Les tests MVC authentifiés portent le JWT dans un cookie jwt. [#backend-core/d857dcc49f297361-2]

## 9. Questions ouvertes {#questions}

- Le front doit-il échouer quand le PATCH de updateEvent ne renvoie pas de corps ? La fonction est typée sans valeur de retour mais lève une erreur si response.data est falsy. [#3ce22bef0fa348e3-1]

## 10. Alertes {#alerts}

- Le constructeur de corps d'erreur de `GlobalExceptionHandler` rejette les valeurs null, alors que plusieurs handlers lui passent ex.getMessage() sans contrôle, ce qui peut lever une NullPointerException au lieu de la réponse d'erreur. Garantir un message non nul dans tout nouveau handler. [#15f0bcb754a6e4ad-1]
- La suppression d'un événement abandonne le verrou optimiste (perte assumée selon la javadoc du port), un test fige que la suppression l'emporte sur une édition concurrente, et le contrôleur répond 200 sans contrôler le résultat. Ne pas ajouter de contrôle de version à la suppression sans revoir ce test et cette décision. [#8634b19eb71898e8-2] [#c3bb287829b2fbd5-1] [#19d5aee4350efd9d-1]
- Le commentaire de updateEvent dit que startDate n'est pas modifiable via EventUpdateRequest, alors que le code applique command.startDate() et valide ensuite la borne de récurrence contre la startDate persistée, voir `backend:src/main/java/com/matimeline/eventmanager/application/services/EventServiceImpl.java:159-163`. Se fier au code et corriger le commentaire. [#818442b52d5bb0f8-1] [#98cf4b5faf0ea7a3-4] [#98cf4b5faf0ea7a3-5]
- Le handler de conflit d'événement renvoie un corps plat (error en texte, serverVersion, serverEvent) sans timestamp, status ni message, et un test le fige comme non migré. Un client qui attend le corps structuré des autres handlers échoue sur ce cas, ne pas l'uniformiser sans migrer le test et les clients. [#integrations/8018bd7e83e4ddae-1]
- Deux tests de contrainte CHECK en base attendent n'importe quelle Exception, et le test de conflit optimiste vérifie seulement que la clé error existe. Ils passent pour une autre erreur que celle visée, donc ne pas les prendre pour une preuve de la contrainte ou du message. [#integrations/4fbf396f6a3e1bc6-1] [#6e7f988b3d4eb7f7-1] [#4ae1f1d59f05c17d-1]
- Le setter de Event s'appelle setProduct alors que le champ et le getter s'appellent productId et getProductId. Chercher setProduct pour toute affectation du produit, et ne pas le renommer sans suivre ses appelants. [#backend-core/92290e00ccdddfec-1]

## 11. Couverture {#coverage}

- Fichiers du pack : 53 ; avec au moins un fait en base : 53 ; sans fait après remise en file : 0.
- Faits en base : 368, repris d'autres packs : +178, hors périmètre : -0, doublons écartés à la déduplication : -86, soit 460 dans le pool.
- Faits du pool venus d'un autre pack : 129 (par pack : section Relations).
- Destination des 460 faits du pool : Lexique 12 ; Règles 85 ; Endpoints et écrans 38 ; Tests attendus 117 ; Alertes / Questions ouvertes 36 ; annexe seule 111 ; écartés (sorte `other` ou inconnue) 61.
- Base : sha256 66ec517cea8b…, générée le 2026-12-07.
