---
pack: event
kind: domain
name: Événement
generated_at: 2026-12-16T10:00:00Z
generator: synth/1
base_sha256: 30e1622d4fb2f2a1b0d951de692bbbf1a774c141146d8c9a47ec4e3e9c3d4c89
facts_in_base: 407
facts_in_pool: 523
facts_cited: 73
sections: event.sections.json
details: [event.details.md]
lang: fr
curated_at: 2026-12-14T12:00:00+01:00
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
| Event et EventEntity | Deux représentations distinctes : le modèle domaine sans annotation JPA ni framework, et l'entité JPA mappée sur la table events avec AuditingEntityListener. | [#9f47cf2ed415c352-1] [#14dc8524b3c647c3-1] |
| capped | Drapeau du résultat d'expansion de récurrence, porté avec la liste des occurrences. | [#effb4c4f551b2278-1] |
| RecurrenceUnit | Unité de récurrence de l'événement, stockée en base sous forme de chaîne dans la colonne recurrence_unit. | [#53c142807d114b66-1] [#b93c87fb9794fe92-1] |
| version | Champ de verrouillage optimiste, non nul sur l'entité. | [#ac2feb0c65d695b0-1] |
| product | Rattachement obligatoire de chaque événement à un ProductEntity via la colonne product_id. | [#e728103885db3ab0-1] |

## 3. Règles {#rules}

### Création
- La création est refusée (EventQuotaExceededException) quand le produit a un propriétaire et que la politique de plan refuse, le comptage excluant les événements et produits archivés. [#1426ab5c3f700cf3-2] [#58fd475d5616bbd9-1]
- Le type (duration ou single) est validé après le quota et avant le calcul de la fin. [#3763682fea712bd5-1] [#0b4bcf2c88504a14-1]
- Sans date, startDate vaut la date du jour. [#1426ab5c3f700cf3-3]
- Si isRecurring est vrai, recurrenceUnit est obligatoire. [#6a6a2db764ed3efc-1]
### Modification partielle
- Seuls les champs non null du PATCH sont appliqués. [#469d0ef9c8a70cdc-1]
- Le recalcul de endDate se déclenche si type, durée ou startDate sont fournis. Un type duration écrase l'endDate du payload, un autre type la colle à startDate sauf si elle est fournie. [#469d0ef9c8a70cdc-4] [#469d0ef9c8a70cdc-3] [#469d0ef9c8a70cdc-2]
- Les contrôles portent sur l'état fusionné et lèvent EndDateBeforeStartException, RecurrenceEndDateBeforeStartException ou RecurrenceUnitRequiredException. [#98cf4b5faf0ea7a3-6] [#98cf4b5faf0ea7a3-5] [#98cf4b5faf0ea7a3-1]
- Le contrôle de conflit de version n'est armé que si le PATCH fournit une version. [#f429173d1849e6cf-2] [#77dd8c981ff18eea-1]
### Récurrence
- L'expansion est plafonnée à 4000 occurrences. Sans recurrenceEndDate, elle s'arrête à startDate plus 5 ans. [#88be71a4931b03eb-1] [#fa69178877d2f4c1-1] [#592a138d8cdd8079-6]
- Une startDate ou une unité null fait lever IllegalArgumentException à expand. [#1a1f018e6f7eaffc-3] [#1a1f018e6f7eaffc-1]
### Réponses d'erreur

## 4. Structure {#structure}

#### backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/EventController.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| EventController.createEvent | POST /api/events valide un EventCreationRequest, renvoie 401 sans utilisateur courant, 404 si le produit est absent, et 201 avec EventResponse en cas de succès. | L46-69 | [#c2d52af73209c0c3-1] |
| EventController.updateEvent | PATCH /api/events/{id} vérifie l'ownership, appelle updateEvent avec une EventUpdateCommand et renvoie 200 avec EventResponse. | L71-95 | [#15b09c65b34b16dc-1] |
| EventController.deleteEvent | DELETE /api/events/{id} vérifie l'ownership, appelle deleteById, puis renvoie 200 sans corps. | L97-105 | [#b47e4a8d8516d040-1] |
#### backend:src/main/java/com/matimeline/eventmanager/application/dtos/EventResponse.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| EventResponse.archived | EventResponse déclare le champ archived en boolean primitif, exposé dans la réponse. | L47 | [#28e2a29f895b8f69-1] |
| EventResponse.version | EventResponse déclare le champ version de type Integer, exposé dans la réponse. | L48 | [#399c158263fcafeb-1] |
| EventResponse.createdAt | EventResponse déclare le champ createdAt de type LocalDateTime. | L50 | [#d56e9723ebf494c8-1] |
#### backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/RecurrencePreviewController.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| RecurrencePreviewController.previewRecurrence | POST /api/events/recurrence-preview calcule le nombre d'occurrences et le flag capped sans rien persister, et renvoie 200 avec RecurrencePreviewResponse. | L56-76 | [#2b0d742a9f9403eb-1] |
#### backend:src/main/java/com/matimeline/eventmanager/domain/models/Event.java
| Symbole | Énoncé | Lignes | Fait |
|---|---|---|---|
| Event | Event est un modèle domaine sans annotation JPA ni framework, portant id, titre, type, durée, récurrence, dates, productId, isAllDay, color, archived et version. | L7 | [#9f47cf2ed415c352-1] |

## 5. Endpoints et écrans {#surface}

- POST /api/events renvoie 401 sans utilisateur courant, 404 si le produit est absent et 201 en succès [#c2d52af73209c0c3-1]. Si le produit n'a pas d'utilisateur ou n'appartient pas à l'appelant, le contrôleur lève AccessDeniedException au lieu de renvoyer une réponse [#fab4dd8e4fbda1d1-1].
- PATCH et DELETE appellent d'abord checkEventOwnership et renvoient sa réponse de refus si elle n'est pas nulle [#27e1056000133833-1] [#b47e4a8d8516d040-1]. Cette réponse ne couvre que 401 et 404, car l'appelant propriétaire donne null [#f682242ac63c57d5-1].
- DELETE /api/events/{id} renvoie 200 sans corps ; la suppression à nombre de lignes du port est appelée par EventServiceImpl.deleteById, qui lève EventNotFoundException quand aucune ligne n'est supprimée [#b47e4a8d8516d040-1] [#69da93800195325a-1] [#92ea5b8b1d75d1d3-1].
- Le PATCH passe par updateEvent, qui contrôle la version optimiste, n'applique que les champs non null, recalcule endDate et contrôle les dates [#98cf4b5faf0ea7a3-4]. La copie vers l'entité gérée ne reprend ni version ni createdAt [#185e3db446432160-1].
- createEvent du service contrôle le quota du propriétaire avant d'enregistrer, et le comptage ne retient que les événements non archivés [#1426ab5c3f700cf3-1] [#50723623759efc57-1].
- POST /api/events/recurrence-preview ne persiste rien, calcule le nombre d'occurrences et un flag capped, et délègue le calcul au port d'expansion [#2b0d742a9f9403eb-1] [#ea1092bc6cc9c87e-1]. L'implémentation génère les dates jusqu'à la borne ou l'horizon et s'arrête au plafond MAX_OCCURRENCES [#592a138d8cdd8079-2].
- Côté front, previewRecurrence transmet le payload sans normaliser recurrenceUnit, alors que la javadoc impose la majuscule, voir `frontend:services/eventService.ts:20-27` [#233f4b0dbeb05d4c-1].
- La purge par utilisateur supprime en SQL natif tous les événements de ses produits, archivés inclus [#ceb0c8ee122ce658-2] [#a37dd85e63f881fe-2].

## 6. Fichiers critiques {#files}

Fichiers du pool au poids le plus élevé (11 sur 57), le poids étant la somme des scores de spécificité de leurs faits. Liste complète : annexe.

| Fichier | Faits | Sortes dominantes |
|---|---|---|
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/GlobalExceptionHandler.java` | 29 | business_rule 13, convention 6, validation 6 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/EventServiceImpl.java` | 28 | business_rule 12, convention 6, service_method 5 |
| `backend:src/test/java/com/matimeline/eventmanager/application/services/EventServiceImplTest.java` | 41 | test_case 19, business_rule 9, validation 7 |
| `frontend:services/eventService.ts` | 20 | convention 8, suspicious 5, business_rule 3 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/controllers/EventController.java` | 21 | convention 10, role_check 4, endpoint 3 |
| `backend:src/main/java/com/matimeline/eventmanager/application/services/RecurrenceExpansionServiceImpl.java` | 20 | business_rule 9, convention 5, other 2 |
| `backend:src/test/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/EventOptimisticLockConflictIntegrationTest.java` | 18 | test_case 8, business_rule 4, convention 2 |
| `backend:src/main/java/com/matimeline/eventmanager/utils/Utils.java` | 10 | convention 5, validation 3, business_rule 1 |
| `backend:src/main/java/com/matimeline/eventmanager/domain/models/Event.java` | 15 | convention 8, entity 3, other 3 |
| `backend:src/main/java/com/matimeline/eventmanager/infrastructure/adapters/repositories/jpa/EventRepositoryJpaImpl.java` | 14 | persistence_query 4, convention 3, business_rule 2 |
| `backend:src/main/java/com/matimeline/eventmanager/application/dtos/EventCreationRequest.java` | 9 | validation 5, other 2, business_rule 1 |

## 7. Relations avec d'autres packs {#relations}

Packs liés par des faits repris, des faits équivalents écartés à la déduplication ou le catalogue.

| Pack | Faits repris | Faits équivalents | Catalogue |
|---|---|---|---|
| backend-core | 98 | 28 |  |
| integrations | 42 | 27 |  |
| frontend-core | 26 | 1 |  |

## 8. Tests attendus {#tests}

- Les tests fixent qu'un PATCH ne touche que les champs fournis, et qu'une version cliente périmée lève EventConflictException sans sauvegarde. [#08a1a691c6416d10-1] [#e0a72ccdd3f0ae4c-1] [#backend-core/b36e33b6c6b14af8-1]
- Les tests fixent que le conflit de version renvoie 409 avec serverVersion et serverEvent, sans timestamp ni status. [#9b56260c09ef229d-1] [#365518b77f1f3771-1]
- Les tests fixent qu'une suppression coûte une seule instruction JDBC et l'emporte sur une édition concurrente. [#b1309cfd2133ba3c-1] [#c3bb287829b2fbd5-1]
- Les tests fixent que changer startDate d'un event duration recalcule endDate malgré celle envoyée. Une endDate avant startDate est rejetée. [#ab019567865d197b-1] [#87275881e94e34de-1]
- Les tests fixent qu'isRecurring à true sans recurrenceUnit connue est rejeté. [#69148eba8dd8493d-1] [#e4ee60f9a1180bbd-1]
- Les tests fixent l'expansion mensuelle depuis le 31 janvier (28 février puis 31 mars) et le plafond des séries sans fin avec capped à true. [#4df6cb5afcfd21bf-1] [#cb1e25dda93d2d08-1] [#9929933438d8d655-1]
- Les tests fixent que le quota ignore archivés et produits archivés, et répond 402 event_quota_exceeded. [#a91b37e741acff02-1] [#65854e5316a4e8ea-1] [#0b302ddb9fbb3d54-1]

## 9. Questions ouvertes {#questions}

- deleteEvent répond 200 sans contrôler le résultat de deleteById, alors que le port expose un nombre de lignes supprimées. Le comportement pour un identifiant absent n'est pas tranché dans ce lot. [#19d5aee4350efd9d-1] [#92ea5b8b1d75d1d3-1]
- Une série sans borne est-elle toujours marquée capped, comme le dit le commentaire de `backend:src/main/java/com/matimeline/eventmanager/application/services/RecurrenceExpansionServiceImpl.java:70` ? Le code ne pose capped à vrai qu'à l'atteinte du plafond d'occurrences, si la suivante reste dans la fenêtre. [#592a138d8cdd8079-3] [#592a138d8cdd8079-8]

## 10. Alertes {#alerts}

- buildBody utilise Map.of, qui rejette les valeurs null, et plusieurs handlers lui passent ex.getMessage() sans contrôle. Une exception sans message fait lever une NullPointerException au lieu de la réponse d'erreur attendue, donc protéger le message avant d'ajouter un handler. [#15f0bcb754a6e4ad-1]
- handleEventConflict renvoie un corps plat (error en texte, serverVersion, serverEvent) sans timestamp, status ni message, différent du corps structuré des autres handlers. Un client qui lit un format d'erreur unique ne comprend pas le 409, le test de contrat fige cette forme et il faut le modifier avec le handler. [#integrations/8018bd7e83e4ddae-1]
- Deux tests de contrainte CHECK attendent n'importe quelle Exception, sans type ni nom de contrainte. Ils passent même si le rejet vient d'une autre cause, donc ne pas les prendre pour une preuve que la contrainte joue. [#integrations/4fbf396f6a3e1bc6-1] [#6e7f988b3d4eb7f7-1]
- Le setter de Event s'appelle setProduct alors que le champ et le getter sont productId et getProductId. Il reçoit bien un UUID, mais le nom trompe, donc chercher setProduct et non setProductId. [#backend-core/92290e00ccdddfec-1]

## 11. Couverture {#coverage}

- Fichiers du pack : 55 ; avec au moins un fait en base : 55 ; sans fait après remise en file : 0.
- Faits en base : 407, repris d'autres packs : +222, hors périmètre : -0, doublons écartés à la déduplication : -106, soit 523 dans le pool.
- Faits du pool venus d'un autre pack : 166 (par pack : section Relations).
- Destination des 523 faits du pool : Lexique 13 ; Règles 87 ; Endpoints et écrans 41 ; Tests attendus 134 ; Alertes / Questions ouvertes 43 ; annexe seule 139 ; écartés (sorte `other` ou inconnue) 66.
- Base : sha256 30e1622d4fb2…, générée le 2026-12-16.
