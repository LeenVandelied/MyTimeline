---
pack: frontend-core
kind: technical
name: Socle frontend
generated_at: 2026-12-08T08:54:48Z
generator: synth/1
base_sha256: 85e94f1487d959e0e4dfccf8a3c7e8023173447cb4467aecafa8bd92e73c2491
facts_in_base: 641
facts_in_pool: 640
facts_cited: 51
sections: frontend-core.sections.json
details: [frontend-core.details.md, frontend-core.details-2.md]
lang: fr
curated_at: 2026-12-08T08:54:48Z
curation: frontend-core.curation.json
---
## 1. Quand activer {#activate}

Ce pack s'active quand la demande ou le code touche l'un de ces éléments.

- Chemins : `^frontend:(?!(src/)?(components/ui|lib)/)`

## 2. Lexique {#lexicon}

Aucun fait de la base ne relève de cette section.

## 3. Conventions {#rules}

### Invariants
- Les erreurs journalisées passent par safeErrorMessage, jamais par l'objet erreur ou axios brut [#f0743ae2811da4ab-1] [#dfc0144d9d3416d2-1] [#eb86943f3e7064a8-1].
- La source de vérité des codes d'erreur est ErrorCode.java côté backend, et un champ nullable se déclare avec .nullable() jamais .nullish() [#ff1617f0f9e40430-1] [#87ba3444819c3487-1].
### Client HTTP et erreurs globales
- Une 401 sur une requête hors endpoints d'authentification inline affiche un toast de session expirée puis redirige vers le login de la locale après 1,5 s, une seule fois grâce à isRedirecting [#2da5f9f87ce62f1b-1].
- Hors endpoints d'authentification inline, un 403 affiche un toast sans redirection et un 500 un toast de service indisponible, sauf si la requête les déclare traités inline [#2da5f9f87ce62f1b-3] [#2da5f9f87ce62f1b-2] [#9a2304aa51a7ee92-1].
- Une requête ne peut déclarer inline que 403 et 500, via HANDLES_FORBIDDEN_INLINE ou HANDLES_SERVER_ERROR_INLINE passées en dernier argument du service, puis de l'appel axios [#c975e2c29b3fd7b4-1] [#06b87f0f578820c1-1] [#dbf68a0923a86507-1] [#8abfede98026db4d-2] [#876005b9cadbc864-1] [#a9fb1de07bed325f-1].
- Le toast d'un 400 n'est retiré que pour les routes de INLINE_VALIDATION_ENDPOINTS, voir `frontend:services/apiClient.ts:170`, et les endpoints de INLINE_AUTH_ENDPOINTS sont exclus du traitement global [#f0014c0cd2d8fdc5-1] [#4bd6c9a0ca5cfb53-1].
- Les URL sont comparées par pathname, par égalité ou suffixe ancré, jamais par sous-chaîne [#e3fbeeb501198437-1] [#528c00a94b191ba5-1].
- Un corps FormData remet le timeout (15 s par défaut) à 0 et retire le Content-Type JSON [#b447c3abf3e52946-1] [#b54423cc4f5616aa-1].
### Services et schémas
- translateApiError renvoie le repli français si le traducteur manque, si le message est vide ou égal à la clé, ou si t() lève, voir `frontend:services/apiErrorMessages.ts:81-93` [#9beb4cc78e39f147-1] [#29908fd724114309-1].
- Selon le commentaire de `frontend:components/timeline/EventPill.tsx:89-97`, data-archived sert de crochet d'assertion aux tests unitaires et E2E [#445c01228a8641d0-1].
### Tests
- Le contrôle des clés orphelines exclut le namespace legal et déclare les clés dynamiques dans DYNAMIC_KEY_EXCEPTIONS, voir `frontend:i18n/locale-orphans.test.ts:42-58` [#29bdaea36dd4dac5-1] [#cb957134c3c87ad6-1] [#abe64e7a7ce521c7-1].
- Selon le commentaire de `frontend:components/products/ArchivedProductsView.test.tsx:152`, un test est annoté par le numéro d'issue au format // #NNN suivi d'une phrase en français [#457529c8a69f8b0c-2].

## 4. Structure {#structure}

Aucun fait de la base ne relève de cette section.

## 5. Points d'entrée du socle {#surface}

Aucun fait de la base ne relève de cette section.

## 6. Fichiers critiques {#files}

Fichiers du pool au poids le plus élevé (12 sur 125), le poids étant la somme des scores de spécificité de leurs faits. Liste complète : annexe.

| Fichier | Faits | Sortes dominantes |
|---|---|---|
| `frontend:components/products/CategoriesView.tsx` | 20 | convention 19, suspicious 1 |
| `frontend:components/timeline/lib.ts` | 19 | convention 18, suspicious 1 |
| `frontend:i18n/locale-orphans.test.ts` | 20 | convention 11, test_case 5, suspicious 3 |
| `frontend:components/timeline/useTimelineViewport.ts` | 17 | convention 15, config 1, suspicious 1 |
| `frontend:components/products/ArchivedProductsView.test.tsx` | 14 | convention 13, suspicious 1 |
| `frontend:components/timeline/TimelineMobilePortrait.tsx` | 15 | convention 15 |
| `frontend:styles/__tests__/breakpoints.test.ts` | 20 | convention 10, test_case 6, other 2 |
| `frontend:contexts/AuthContext.tsx` | 14 | convention 14 |
| `frontend:types/event.ts` | 12 | convention 10, suspicious 2 |
| `frontend:services/apiClient.ts` | 14 | convention 12, config 1, other 1 |
| `frontend:components/products/ArchivedProductsView.tsx` | 12 | convention 12 |
| `frontend:components/timeline/EventPill.tsx` | 11 | convention 10, suspicious 1 |

## 7. Relations avec d'autres packs {#relations}

Packs liés par des faits repris, des faits équivalents écartés à la déduplication ou le catalogue.

| Pack | Faits repris | Faits équivalents | Catalogue |
|---|---|---|---|
| user | 18 | 10 |  |
| event | 15 | 4 |  |
| product | 7 | 3 |  |
| session | 2 | 2 |  |

- Faits du pool par pack d'origine : frontend-core 598, user 18, event 15, product 7, session 2

## 8. Tests attendus {#tests}

- Les tests fixent que chaque détecteur de styles a un témoin négatif sur une fixture écrite dans le test, ou une injection en mémoire qui doit faire rougir la garde [#e2be46433429256f-1] [#b624ef68e7fdbbc6-1] [#82d4c005d5ae0fe0-1].
- Les tests fixent que les clés fr servent de référence pour les autres langues, et que le namespace legal existe dans chacune [#09c4aaf302a25a02-1] [#79ab37385230537d-1] [#4b7f79446e4b86e1-1].
- Les mocks lus par une factory vi.mock sont créés par vi.hoisted ou déclarés au niveau du module, puis réinitialisés en beforeEach [#2bced97a8b32cc87-1] [#5b130d2b720f6816-1] [#0d1c19772e7e890d-1].
- Les tests fixent que l'authentification ne laisse aucune donnée personnelle dans localStorage [#e5fcd6dc41398642-1], et qu'une erreur 404 sur une fiche archivée n'est pas rejouée [#7d1eccea962fb9f7-2].

## 9. Questions ouvertes {#questions}

- La fin d'une durée est-elle vraiment à traiter différemment entre la densité et la frise ? Selon la javadoc, elle est incluse ici et exclue par recurrence-marks.ts, écart dit volontaire, mais aucun fait de code ne le confirme (`frontend:components/dashboard/densityOccurrences.ts:18-20`). [#5f97f13eaf4db6b0-1]
- Les limites du balayage des media queries sont-elles couvertes ailleurs ? Selon la javadoc, les fichiers .js, .jsx et .scss ne sont pas lus, et regex et apostrophes JSX ne sont pas reconnus, sans pair de code qui le confirme (`frontend:styles/__tests__/breakpoints.test.ts:43-56`). [#4d7231b87df11baa-1]
- Pourquoi createEvent renvoie-t-il response.data sans parse Zod, alors que previewRecurrence et getArchivedProductDetail valident leur réponse ? La base montre l'écart, sans règle écrite (`frontend:services/eventService.ts:54`). [#3d145358e8989a38-1]
- Le +1 sur le reste modulo 30 des jours est-il voulu dans calculateRemainingTime ? Les mois sont calculés sur un autre reste, et la base n'explique pas l'écart (`frontend:utils/time-utils.ts:24`). [#075c383c8509607d-2]

## 10. Alertes {#alerts}

- registerUser retourne l'appel apiClient.post sans await dans son try, donc le catch ne voit jamais un rejet asynchrone, contrairement à login et getUserProfile (`frontend:services/authService.ts:32-36`). Si vous comptez sur ce catch pour traduire ou journaliser l'erreur, ajoutez await ou gérez le rejet chez l'appelant. [#9444328f3c65b8bc-1]
- apiErrorCodeOf convertit toute chaîne lue en ApiErrorCode par un simple cast, sans vérifier l'appartenance à l'union, ce qui contredit la règle de remontée des codes inconnus énoncée en commentaire (`frontend:types/api-error.ts:44`). Un code inconnu du client passe donc comme connu dans les comparaisons telles que celle de CATEGORY_IN_USE. Ne vous fiez pas au type, validez la valeur avant de brancher. [#458e7cf87c38ef47-1]
- Le message de la borne max(100) du nom d'événement dit « est requis » au lieu d'indiquer une longueur maximale, et il est écrit en dur en français (`frontend:types/event.ts:91`). Un nom trop long affiche donc un message trompeur, hors i18n. Corrigez le texte et passez par la fabrique i18n comme le schéma d'édition. [#b7b7c6d036cba012-1]
- Le superRefine de eventCreationSchema code en dur des messages français, alors que le schéma d'édition passe par createEventEditSchema(t) (`frontend:types/event.ts:104`). Ces messages restent non traduits dans les autres langues. Ne copiez pas ce modèle, utilisez la fabrique i18n pour tout nouveau message. [#46fd71e61415be33-1]
- Le test d'orphelins redéclare la liste des langues et sa propre fonction flatten, au lieu d'importer SUPPORTED_LOCALES de locales.ts et flattenKeys de key-parity.ts (`frontend:i18n/locale-orphans.test.ts:36`, `frontend:i18n/locale-orphans.test.ts:270-282`). Ajouter une langue ou changer les règles d'aplatissement ne met pas ce test à jour, il peut passer à tort. Modifiez les deux endroits ou remplacez les copies par les imports. [#2619b9fadd533bab-1] [#f4fbafa5c7a12958-1]
- Dans le test de nav-label, le filtre des règles allemandes retient tout sélecteur contenant la sous-chaîne 'de' (`frontend:styles/__tests__/nav-label-class.test.ts:114`). Un sélecteur sans rapport avec l'allemand peut fausser l'assertion. Resserrez le filtre sur le sélecteur de langue exact avant d'ajouter des règles. [#6a2bcbdb525af722-1]
- Le composant mobile paysage extrait railRef et setScrollNode de state avant le JSX, car passer state entier en ref ferait traiter tout l'objet comme une ref par la règle react-hooks/refs (`frontend:components/timeline/TimelineMobileLandscape.tsx:104-108`). Si vous ajoutez une ref à ce composant, extrayez-la de la même façon et ne passez jamais state en bloc. [#387b7a54c0d1c577-1]

## 11. Couverture {#coverage}

- Fichiers du pack : 338 ; avec au moins un fait en base : 125 ; sans fait après remise en file : 0.
- Faits en base : 641, repris d'autres packs : +0, hors périmètre : -0, doublons écartés à la déduplication : -1, soit 640 dans le pool.
- Faits du pool venus d'un autre pack : 42 (par pack : section Relations).
- Destination des 640 faits du pool : Conventions 421 ; Tests attendus 150 ; Alertes / Questions ouvertes 46 ; annexe seule 4 ; écartés (sorte `other` ou inconnue) 19.
- Passe technique : scope 338 fichiers, lus 125 (36 %), non lus 213 : ce pack décrit le socle sur un échantillon, pas sur tout son scope.
- Base : sha256 85e94f1487d9…, générée le 2026-12-08.
