---
pack: frontend-core
kind: technical
name: Socle frontend
generated_at: 2026-12-23T22:36:30
generator: synth/1
base_sha256: 889b2dbff3b56c6882f13c5941e68846d2d03a622e537325c8409fcde11b4bae
facts_in_base: 953
facts_in_pool: 952
facts_cited: 117
sections: frontend-core.sections.json
details: [frontend-core.details.md, frontend-core.details-2.md]
lang: fr
curated_at: 2026-12-14T12:00:00+01:00
curation: frontend-core.curation.json
---
## 1. Quand activer {#activate}

Ce pack s'active quand la demande ou le code touche l'un de ces éléments.

- Chemins : `^frontend:(?!(src/)?(components/ui|lib)/)`

## 2. Lexique {#lexicon}

Aucun fait de la base ne relève de cette section.

## 3. Conventions {#rules}

### Invariants
- Selon `frontend:types/api-error.ts:3`, `ErrorCode.java` (backend) fait foi pour les codes d'erreur, à modifier avant le frontend. [#ff1617f0f9e40430-1]
- Selon le commentaire du schéma, un champ nullable côté backend se déclare `.nullable()`, jamais `.nullish()`. `version`, parfois absent, est `.nullable().optional()`. [#87ba3444819c3487-1] [#c77e6bd5bb2b79fd-1]
- Une vue passe par les hooks de `hooks`, sans appeler de service. [#efc344d7aa330e5f-1] [#3a4d3e74e275e47d-1]
- Les clés de cache viennent de `queryKeys` et les appels réseau des services existants. [#b74b5ae3b5d7b964-1] [#d3bf888bc230900f-2] [#6a740351cac23fc7-4]
- L'objet axios ou d'erreur brut n'est jamais journalisé, seul `safeErrorMessage` l'est. `login` relance l'erreur pour l'affichage en ligne. [#f0743ae2811da4ab-1] [#a73bcbbbd218dbe5-1] [#eb86943f3e7064a8-1] [#30dcc47e790a4078-1]
- Selon la javadoc, les langues ne se modifient que dans `frontend:i18n/locales.ts:11-20`, sans dépendance Node car importé par `proxy.ts`. Défaut `fr`. [#4c6a2bd11979ecc5-4] [#4c6a2bd11979ecc5-1] [#4c6a2bd11979ecc5-3]
### Erreurs et services
- Un 401 affiche un toast puis redirige après 1,5 s vers la connexion localisée, une seule fois. [#2da5f9f87ce62f1b-1]
- Les endpoints d'authentification de `frontend:services/apiClient.ts:114` échappent au traitement global, par comparaison du pathname et non d'une sous-chaîne. [#4bd6c9a0ca5cfb53-1] [#e3fbeeb501198437-1] [#528c00a94b191ba5-1]
- Une requête ne peut déclarer traiter elle-même que le 403 ou le 500, sinon un toast s'affiche (sans redirection pour le 403). [#c975e2c29b3fd7b4-1] [#2da5f9f87ce62f1b-3] [#2da5f9f87ce62f1b-2]
- Services et hooks transmettent les options reçues jusqu'à axios. [#9e7f9fd5d5dce53c-1] [#876005b9cadbc864-1] [#a1e17816b7c682ab-1]
- Timeouts et 5xx alimentent `networkStatusStore`, sauf un 500 déclaré traité (dérogation exclue pour 502, 503, 504 selon la javadoc). [#9bc256ea7132e8fc-1] [#2da5f9f87ce62f1b-6] [#c975e2c29b3fd7b4-2]
- Le toast d'un 400 n'est retiré que pour les routes de `frontend:services/apiClient.ts:170`, dont le formulaire affiche le détail. [#f0014c0cd2d8fdc5-1]
- Le dialogue de suppression traduit 403, 404, 409 en ligne avec repli, et distingue `CATEGORY_IN_USE` par son code (`frontend:components/shared/DeleteConfirmDialog.tsx:202-218`). [#9c1ed833927587e2-1] [#9c1ed833927587e2-2] [#9c1ed833927587e2-3]
- Une fonction de service journalise puis relance l'erreur, sauf `refreshToken` qui retourne `false`. [#11c90a5f14af66cf-2] [#a686691688a9b338-1] [#30dcc47e790a4078-1]
- Les réponses sont validées par Zod avant retour, et l'échec se propage. [#11c90a5f14af66cf-3] [#3cbbab13fce5ee82-2] [#43402f730d804b80-1]
- Les chemins s'écrivent sans `/api`, déjà porté par le client. [#e210b0e92345b935-1] [#f61c95693fc0d41d-1]
- Selon la javadoc, `deleteProduct` archive le produit (soft delete) malgré son nom. [#a1e17816b7c682ab-2]
### Requêtes et mutations
- Tout changement d'utilisateur passe par `commitUser`, et seule la réponse de la dernière écriture de thème est appliquée. [#b1e27c2cc2aad1cc-1] [#4a8f5cc5f6dbd604-1]
- L'affectation de catégorie est optimiste (annulation, instantané, restauration des caches présents) puis invalide catégories et produits dans tous les cas. [#6a14cfdb9ad482b4-1] [#8792a8bb111b46db-1] [#039126d0cb7fd1b4-1]
- Créer une catégorie invalide les catégories, la supprimer aussi les produits, créer un produit la liste puis la vue avec événements si `userId` est défini. [#e9c670ebdfda0644-1] [#36a903a593206682-1] [#ad6a52eb8fcc1a24-1]
- Une requête reste désactivée sans son identifiant, et la fiche archivée exige un `productId` UUID. [#475836769764d23d-1] [#d3bf888bc230900f-1] [#6a740351cac23fc7-6]
- L'écriture du thème passe par `setThemeChoice` (applique puis persiste). `useApplyAccountTheme`, réservé à `AuthProvider`, n'écrit rien. [#b32f2fc5b7361648-1] [#3048fb34681746ef-1]
### Composants et styles
- Les couleurs viennent des tokens ou variables CSS, sans hexadécimal en dur. [#a5d901377ceb2ab2-2] [#2cddc7aebdda7434-4] [#a37d14bb215d96cf-1]
- Une classe du design system, hors layer, ne se combine pas avec `text-*` ou `tracking-*`, car elle l'emporte. [#0a66016217483edc-5]
- Un contrôle dans une carte cliquable arrête la propagation, et une liste déroulante y est un `select` natif (un portail Radix sortirait de la carte). [#20905ddee7ec33df-1] [#0adabb17a80b5e36-1]
- Les cibles tactiles viennent des constantes de `@/lib/touchTarget`, source unique (`frontend:components/settings/touchTarget.ts:9-12`). [#25bd67fddb393dfe-1] [#a5d901377ceb2ab2-6] [#80480e35b32dc805-1] [#ee34d4b3eb8ec2fc-1]
- Les largeurs `sm`, `md`, `lg` (640, 768, 1024 px) sont déclarées dans `@theme`, et le TS utilise les constantes de palier, sans nombre en dur. [#16b9701464eed6aa-1] [#095475ade0dfd7b7-1] [#6d00979aae0cc5e8-1] [#cc9fd77cb60351a8-1]
- Une clé lue par gabarit se déclare dans `DYNAMIC_KEY_EXCEPTIONS`, sinon elle n'est pas protégée du contrôle des orphelines. [#cb957134c3c87ad6-2] [#cb957134c3c87ad6-3]
### Dates et frise
- Les calculs de tableau de bord sont purs et reçoivent la date courante en paramètre ou prop. [#33ec7f6a037a894f-1] [#534ac6f3ca84f4e8-1] [#dd96f50d488b5db6-1]
- Récurrence et dates passent par les helpers de `@/lib`, sans réimplémentation. [#d4feda366c32f04c-1] [#8585cd66d054cdd0-1]
- Les jours se comptent en calendrier local avec arrondi, non en durée brute, et la semaine commence le lundi. [#1b5bcc93b5259271-1] [#d697539834b17a2f-6] [#cad2170f51fa3218-1] [#13158b9b0364ad7c-1] [#eb6cae0c8c5c00ad-1]
- Le `useLayoutEffect` de reprojection du zoom reste déclaré avant `useTimelineViewport`, pour s'exécuter en premier. [#703c2ba0fd22d08a-1]
### Tests
- Les tests qui lisent le disque ou chargent une configuration Node déclarent l'environnement node en première ligne. [#22da00ac042d9712-1] [#cb8b47629ac5735e-1] [#48f0fd4551d0f890-1]
- Les `data-testid` existants sont conservés pour les tests E2E. [#77e0abb34c17a1ae-1]

## 4. Structure {#structure}

Aucun fait de la base ne relève de cette section.

## 5. Points d'entrée du socle {#surface}

Aucun fait de la base ne relève de cette section.

## 6. Fichiers critiques {#files}

Fichiers du pool au poids le plus élevé (12 sur 173), le poids étant la somme des scores de spécificité de leurs faits. Liste complète : annexe.

| Fichier | Faits | Sortes dominantes |
|---|---|---|
| `frontend:i18n/locale-orphans.test.ts` | 24 | convention 15, test_case 5, suspicious 3 |
| `frontend:components/products/CategoriesView.tsx` | 20 | convention 19, suspicious 1 |
| `frontend:types/event.ts` | 19 | convention 17, suspicious 2 |
| `frontend:components/timeline/lib.ts` | 19 | convention 18, suspicious 1 |
| `frontend:components/shared/DeleteConfirmDialog.tsx` | 18 | convention 15, suspicious 2, other 1 |
| `frontend:components/timeline/useTimelineViewport.ts` | 17 | convention 15, config 1, suspicious 1 |
| `frontend:components/landing/HeroSection.tsx` | 14 | convention 11, suspicious 3 |
| `frontend:components/timeline/useTimelineMobileState.ts` | 15 | convention 13, config 1, suspicious 1 |
| `frontend:components/products/ArchivedProductsView.test.tsx` | 14 | convention 13, suspicious 1 |
| `frontend:components/timeline/TimelineMobilePortrait.tsx` | 15 | convention 15 |
| `frontend:services/apiClient.ts` | 16 | convention 14, config 1, other 1 |
| `frontend:styles/__tests__/breakpoints.test.ts` | 20 | convention 10, test_case 6, other 2 |

## 7. Relations avec d'autres packs {#relations}

Packs liés par des faits repris, des faits équivalents écartés à la déduplication ou le catalogue.

| Pack | Faits repris | Faits équivalents | Catalogue |
|---|---|---|---|
| event | 31 | 11 |  |
| user | 18 | 10 |  |
| product | 7 | 3 |  |
| session | 2 | 2 |  |

- Faits du pool par pack d'origine : frontend-core 894, event 31, user 18, product 7, session 2

## 8. Tests attendus {#tests}

- Une garde prouve qu'elle n'est pas vide (témoin négatif ou injection à détecter, CSS bien parsé). [#e2be46433429256f-1] [#a7c1f4897187be22-1] [#b624ef68e7fdbbc6-1] [#82d4c005d5ae0fe0-1] [#975b4954bee408ab-1]
- Un balayage de sources ou locales exige un minimum de fichiers ou clés lus (contre un mauvais cwd). [#31221e2b46abb172-1] [#72bf30f53d4d727e-1]
- en, es, de ont les clés de fr, sans clé fr orpheline. [#09c4aaf302a25a02-1] [#d22ef1c43a4fa48f-1]
- Pas de donnée personnelle dans localStorage, upload en FormData sans Content-Type forcé. [#e5fcd6dc41398642-1] [#0b961296c4139571-1]
- Produits : un échec d'affectation de catégorie restaure les caches, un désarchivage retire la seule fiche concernée, un 404 n'est pas relancé. [#cef3a05b7d42c9b2-1] [#dd37d7b93608ba2d-1] [#7d1eccea962fb9f7-2]
- Hooks : wrapper avec QueryClient sans retry. Un test de mutation peut neutraliser le onError du MutationCache. [#3567e8ecf8cbb6a3-1] [#feb8698a477ab0b9-1]
- Le mock next-intl rend namespace.clé ou la clé seule selon le fichier. Selon un commentaire, celui du dashboard n'a pas rich : tester t.rich exige un autre fichier avec les vrais messages. [#31e4140d2a82fdf7-1] [#9223494b21896973-1]
- Schémas Zod : `*.test.ts` colocalisés (vitest), objet de base surchargé par spread, refus vérifiés par `safeParse`. [#1442e9ee19881b01-1] [#201139984c5c07cd-1] [#6bc71d9700937882-2]
- jsdom : API absentes stubées puis restaurées, clientWidth forcé (jsdom ne mesure rien, selon un commentaire). [#ac0732780e7fee17-1] [#7a5341c67604499c-1]

## 9. Questions ouvertes {#questions}

- Le backend rejette-t-il avec un 400 les unités de récurrence en minuscules ? La javadoc de previewRecurrence l'affirme et exige la majuscule, mais aucun fait de code ne le confirme. `frontend:services/eventService.ts:20-21` [#48dc777ac33dd99d-1]

## 10. Alertes {#alerts}

- registerUser retourne l'appel post sans await dans son try, donc le catch ne voit pas un rejet asynchrone, contrairement à login et getUserProfile. Si vous y ajoutez un traitement d'erreur, ajoutez d'abord await, sinon il ne s'exécutera jamais. `frontend:services/authService.ts:32-36` [#9444328f3c65b8bc-1]
- Le message de la borne max(100) du nom d'événement dit « est requis », et le superRefine de eventCreationSchema code des messages français en dur, hors fabrique i18n. Les autres langues et l'utilisateur voient un message faux ou non traduit. Passez par une fabrique comme createEventEditSchema(t) et corrigez le message de longueur. `frontend:types/event.ts:91` [#b7b7c6d036cba012-1] [#46fd71e61415be33-1]
- createEvent renvoie response.data sans parse Zod, alors que previewRecurrence et getArchivedProductDetail valident leur réponse. Une réponse mal formée atteint l'interface sans contrôle. Ajoutez un parse si vous en dépendez. `frontend:services/eventService.ts:54` [#3d145358e8989a38-1]
- Selon le commentaire de DeleteConfirmDialog, le message 403 inline est lié à l'option HANDLES_FORBIDDEN_INLINE (toast global coupé), donc le retirer rendrait le dialogue muet sur un refus d'accès. Conservez les deux ensemble. `frontend:components/shared/DeleteConfirmDialog.tsx:209` [#3dc1d62b86db7d75-1]
- Le test de locale-orphans redéclare la liste des langues et sa propre fonction flatten, au lieu d'utiliser SUPPORTED_LOCALES et flattenKeys. Ajouter une langue ou changer l'aplatissement ne se répercute pas dans ce test. Mettez à jour les deux copies ou importez les sources. `frontend:i18n/locale-orphans.test.ts:36` [#2619b9fadd533bab-1] [#f4fbafa5c7a12958-1]
- Le test nav-label-class retient tout sélecteur contenant la sous-chaîne 'de', pas seulement l'allemand. Il peut vérifier des règles étrangères à la langue. Précisez le filtre avant de vous fier à ce test. `frontend:styles/__tests__/nav-label-class.test.ts:114` [#6a2bcbdb525af722-1]
- Selon la javadoc de scanWidthQueries, les fichiers .js, .jsx et .scss ne sont pas balayés. Une media query écrite dans ces fichiers échappe au test des points de rupture. `frontend:styles/__tests__/breakpoints.test.ts:43-56` [#4d7231b87df11baa-1]

## 11. Couverture {#coverage}

- Fichiers du pack : 381 ; avec au moins un fait en base : 173 ; sans fait après remise en file : 0.
- Faits en base : 953, repris d'autres packs : +0, hors périmètre : -0, doublons écartés à la déduplication : -1, soit 952 dans le pool.
- Faits du pool venus d'un autre pack : 58 (par pack : section Relations).
- Destination des 952 faits du pool : Conventions 610 ; Tests attendus 241 ; Alertes / Questions ouvertes 59 ; annexe seule 16 ; écartés (sorte `other` ou inconnue) 26.
- Passe technique : scope 381 fichiers, lus 173 (45 %), non lus 208 : ce pack décrit le socle sur un échantillon, pas sur tout son scope.
- Base : sha256 889b2dbff3b5…, générée le 2026-12-23.
