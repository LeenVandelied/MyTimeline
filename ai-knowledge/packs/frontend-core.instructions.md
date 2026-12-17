---
pack: frontend-core
kind: technical
name: Socle frontend
generated_at: 2026-12-16T10:00:00Z
generator: synth/1
base_sha256: cd9e293d2f6492657f2845aa1ac7607477d0c60e0b9adbe0e8e12a503f89ce90
facts_in_base: 894
facts_in_pool: 893
facts_cited: 158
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
- Une clé i18n lue par un gabarit t(`...${x}`) se déclare dans DYNAMIC_KEY_EXCEPTIONS (préfixe, valeurs, fichier, raison), sinon le test d'orphelins la voit inutilisée. [#cb957134c3c87ad6-2] [#cb957134c3c87ad6-3] [#cb957134c3c87ad6-1]
- Le choix de thème s'écrit uniquement par setThemeChoice, et useApplyAccountTheme est réservé à AuthProvider. [#b32f2fc5b7361648-1] [#55a1b5b35827b5d5-1] [#3048fb34681746ef-1]
- La source de vérité des codes d'erreur est ErrorCode.java côté backend. Toute évolution s'y fait d'abord, puis se reporte dans `frontend:types/api-error.ts:3`. [#ff1617f0f9e40430-1]
- Un champ nullable côté backend se déclare avec .nullable() et jamais .nullish() (`frontend:types/event.ts:12`). Un champ possiblement absent se déclare .nullable().optional(). [#87ba3444819c3487-1] [#c77e6bd5bb2b79fd-1]
- Les couleurs passent par les tokens sémantiques du design system (variables --color-*), jamais par une valeur hexadécimale ou codée en dur. [#2cddc7aebdda7434-2] [#2cddc7aebdda7434-4] [#a5d901377ceb2ab2-2] [#a37d14bb215d96cf-1] [#9bbd454190ee993b-1] [#fba4633617d5975f-1]
- Les logs ne reçoivent jamais l'objet erreur brut, seulement le message passé par safeErrorMessage. [#eb86943f3e7064a8-1] [#30dcc47e790a4078-1] [#f0743ae2811da4ab-1]
- apiClient porte déjà /api dans sa baseURL, donc les services passent des chemins relatifs sans ce préfixe. [#e210b0e92345b935-1] [#f61c95693fc0d41d-1]
- Un plugin Tailwind importe ses seuils par chemin relatif, car Tailwind le charge hors de Next sans l'alias @/ (`frontend:styles/viewport-variants.ts:4`). [#3f6fc618033e98fc-1]
### Erreurs HTTP et API
- Un 401 affiche un toast de session expirée puis redirige vers le login de la locale courante après 1,5 s, une seule fois grâce au verrou isRedirecting (`frontend:services/apiClient.ts:225`). [#2da5f9f87ce62f1b-1]
- Un 403 affiche un toast d'accès refusé et un 500 un toast de service indisponible, sauf si la requête déclare les traiter inline. [#2da5f9f87ce62f1b-3] [#2da5f9f87ce62f1b-2]
- Seuls 403 et 500 peuvent être déclarés inline, via inlineHandledStatuses (`frontend:services/inlineErrorHandling.ts:34`). L'écran qui affiche le 403 passe HANDLES_FORBIDDEN_INLINE en dernier argument du service. [#c975e2c29b3fd7b4-1] [#17e239e98b0ea0ef-1] [#33e300379e3b7a2a-1] [#06b87f0f578820c1-1] [#edf5993ca3440446-1]
- Le toast d'un 400 n'est retiré que pour INLINE_VALIDATION_ENDPOINTS, et les endpoints d'authentification sont exclus du traitement global (`frontend:services/apiClient.ts:114`). [#f0014c0cd2d8fdc5-1] [#4bd6c9a0ca5cfb53-1]
- Les URL se comparent par pathname, en égalité stricte ou suffixe ancré, jamais par sous-chaîne. [#e3fbeeb501198437-1] [#528c00a94b191ba5-1]
- Le client axios a un timeout de 15 s, remis à 0 pour les corps FormData. [#b447c3abf3e52946-1] [#b54423cc4f5616aa-1]
- Les libellés d'erreur passent par API_ERROR_KEYS (namespace errors). translateApiError renvoie le repli français si le traducteur manque, si le message est vide ou égal à la clé. [#79ffd29ca4758da0-1] [#9beb4cc78e39f147-1] [#29908fd724114309-1]
- Le pont de traduction enregistre le traducteur par setApiErrorTranslator dans un effet et le remet à null au nettoyage. [#f45db71acb10e9f9-1] [#f45db71acb10e9f9-2] [#a2b5fd0077a77f84-1]
### Services et types
- Un service est un export const async qui appelle apiClient, journalise l'échec puis relance l'erreur. Exception, refreshToken retourne false. [#c834d42a21853a7f-1] [#11c90a5f14af66cf-2] [#a686691688a9b338-1] [#e9714435ca4b9b4f-2] [#30dcc47e790a4078-1]
- La réponse est validée par un schéma Zod avant retour, et les options inline sont transmises en dernier argument de l'appel axios. [#11c90a5f14af66cf-3] [#43402f730d804b80-1] [#876005b9cadbc864-1] [#a9fb1de07bed325f-1] [#a1e17816b7c682ab-1]
- Chaque DTO est un schéma Zod camelCase suffixé Schema, son type dérive par z.infer. Un PATCH partiel exige par .refine au moins un champ. [#85929289f5d61052-1] [#b4893864ee9de6f0-1] [#baa3dabad9217424-1] [#e08a2298e3f018c0-1]
- Les champs ajoutés à extendedProps sont optionnels et mappés sans transformation par mapToFullCalendarEvent. [#337e87bc0bf75dcf-1] [#dfa4fdeed293fbb1-2]
### Contextes et hooks de données
- useAuth lève une erreur hors AuthProvider. Tout changement de user passe par commitUser (ref et state ensemble). [#f5fbb7ad9178a368-1] [#b1e27c2cc2aad1cc-1] [#b1e27c2cc2aad1cc-2]
- Les écritures asynchrones du thème sont numérotées et seule la dernière réponse est recopiée, après contrôle de l'id du user. [#4a8f5cc5f6dbd604-1]
- Les clés de cache viennent de queryKeys, et les lectures sont désactivées tant que userId manque. [#b74b5ae3b5d7b964-2] [#475836769764d23d-1] [#d3bf888bc230900f-1]
- La suppression de catégorie invalide categories.all et products.all. L'affectation de catégorie est optimiste, restaure l'instantané en erreur et invalide dans onSettled. [#36a903a593206682-1] [#6a14cfdb9ad482b4-1] [#8792a8bb111b46db-1] [#039126d0cb7fd1b4-1]
- Un 404 sur la restauration invalide la liste archivée, un 409 sur l'archivage d'événement invalide la liste. [#1b1a02d9d5690415-1] [#2e5f9afb95d39ad1-1]
- Le QueryClient vit dans un useState paresseux (staleTime 30 s, gcTime 5 min, retry 1). [#6bb76eee3fee0bd9-2] [#57f9dbca2e609908-1] [#0fba5219ca765845-1]
### Tests
- Les tests de garde vivent sous src/__tests__ et non sous e2e/, et ceux qui lisent le disque déclarent @vitest-environment node en première ligne. [#e578e3e4bb6795c8-1] [#48f0fd4551d0f890-1] [#cb8b47629ac5735e-1] [#22da00ac042d9712-1]
- Une boucle de retry e2e porte avant elle le commentaire rate-limit-budget: retry-on-request-failure. [#8c907ef52e5fc960-1] [#1a1c6660501a690e-1]
- Une garde statique lit les sources par readFileSync sans les exécuter, retire les commentaires et exclut son propre fichier. Les messages sont en français et nomment le fichier. [#6d5db99dfc9a9f3b-1] [#d82e079ea155ff06-1] [#6bf3356182d30030-1] [#2438aac9fa665a6a-1] [#dee4adfcb828ee55-1] [#a73c0352f2d52333-1]
- Les tests mockent next-intl pour asserter sur les clés, ciblent par data-testid et utilisent des fabriques de données. [#906542001f6cb2fb-1] [#40403067a0cc5404-1] [#735b16e6e0073be7-1] [#c53d2e336fc0ddb7-1] [#d4a4fae7daf296d7-1]
### Styles et composants
- Un titre sur bg-accent porte text-accent-ink. Une classe du design system ne se combine pas avec text-* ou tracking-*. Chaque p avec text-* déclare un leading-*. [#ff5f7573cfcba6f5-1] [#0a66016217483edc-5] [#513aea8b4ed6132b-3]
- Les boutons tactiles reçoivent TOUCH_TARGET_BUTTON ou TOUCH_TARGET_HITBOX, et les icônes lucide-react portent aria-hidden et une taille explicite. [#80480e35b32dc805-1] [#ee34d4b3eb8ec2fc-1] [#a5d901377ceb2ab2-6] [#25bd67fddb393dfe-1] [#753258a2c04893db-8] [#67856327fe183f47-2] [#f3b25383393d2071-1]
- Un composant a une interface Props, un export nommé puis par défaut, et use client côté client. Les imports inter-dossiers passent par @/. [#0a66016217483edc-2] [#a5d901377ceb2ab2-7] [#edf99a1c55fc464d-4] [#a5d75451d6216285-3] [#753258a2c04893db-1] [#d538729d6126f67b-1] [#edf99a1c55fc464d-1]
- Les liens internes préfixent l'href par la locale, et les data-testid sont en kebab-case préfixés par la vue. [#a5d901377ceb2ab2-5] [#be3835e3fd8ac126-4] [#be3835e3fd8ac126-3] [#0a66016217483edc-4] [#a6a4af07c4cb9fe5-1] [#753258a2c04893db-5]
- Le drawer d'événement piège le focus, rend le fond inerte par hideOthers et rend via createPortal vers document.body. [#753258a2c04893db-2] [#753258a2c04893db-3] [#753258a2c04893db-4]
### Frise et dates
- Les écarts en jours passent par civilDaysBetween, et la date du jour est injectée par prop avec repli sur new Date(). [#1b5bcc93b5259271-1] [#2aa1003a827592c9-1] [#dd96f50d488b5db6-1] [#61ce9f1c68773f47-2] [#858f242a1530a2cf-2]
- Les bascules responsive utilisent useMediaQuery sur des constantes issues de @/lib/breakpoints, et la semaine commence le lundi. [#81932248c96c248c-1] [#27de39300b34233d-1] [#eb6cae0c8c5c00ad-1] [#13158b9b0364ad7c-1]
- L'encre d'un libellé se calcule sur la couleur rendue et le contraste se vérifie contre WCAG_AA_NORMAL. [#6cfa1868602b9944-1] [#c33919bf7624456f-1]
- Un piège à focus ignore Escape déjà consommé et restaure le focus au nettoyage. [#a7643996dcc58e88-3] [#a7643996dcc58e88-4]

## 4. Structure {#structure}

Aucun fait de la base ne relève de cette section.

## 5. Points d'entrée du socle {#surface}

Aucun fait de la base ne relève de cette section.

## 6. Fichiers critiques {#files}

Fichiers du pool au poids le plus élevé (12 sur 165), le poids étant la somme des scores de spécificité de leurs faits. Liste complète : annexe.

| Fichier | Faits | Sortes dominantes |
|---|---|---|
| `frontend:i18n/locale-orphans.test.ts` | 24 | convention 15, test_case 5, suspicious 3 |
| `frontend:components/products/CategoriesView.tsx` | 20 | convention 19, suspicious 1 |
| `frontend:types/event.ts` | 19 | convention 17, suspicious 2 |
| `frontend:components/timeline/lib.ts` | 19 | convention 18, suspicious 1 |
| `frontend:components/shared/DeleteConfirmDialog.tsx` | 18 | convention 15, suspicious 2, other 1 |
| `frontend:components/timeline/useTimelineViewport.ts` | 17 | convention 15, config 1, suspicious 1 |
| `frontend:components/landing/HeroSection.tsx` | 14 | convention 11, suspicious 3 |
| `frontend:components/products/ArchivedProductsView.test.tsx` | 14 | convention 13, suspicious 1 |
| `frontend:components/timeline/TimelineMobilePortrait.tsx` | 15 | convention 15 |
| `frontend:services/apiClient.ts` | 16 | convention 14, config 1, other 1 |
| `frontend:styles/__tests__/breakpoints.test.ts` | 20 | convention 10, test_case 6, other 2 |
| `frontend:components/timeline/TimelineSidebar.tsx` | 13 | convention 12, suspicious 1 |

## 7. Relations avec d'autres packs {#relations}

Packs liés par des faits repris, des faits équivalents écartés à la déduplication ou le catalogue.

| Pack | Faits repris | Faits équivalents | Catalogue |
|---|---|---|---|
| event | 27 | 10 |  |
| user | 18 | 10 |  |
| product | 7 | 3 |  |
| session | 2 | 2 |  |

- Faits du pool par pack d'origine : frontend-core 839, event 27, user 18, product 7, session 2

## 8. Tests attendus {#tests}

- Tout balayage de sources pose d'abord un plancher sur le nombre de fichiers ou clés lus, pour qu'un mauvais cwd ne rende pas le test vert [#31221e2b46abb172-1] [#9c4a0553fa3b8479-1] [#a4c0295be152f9c9-1]
- Chaque garde statique a un témoin négatif qui applique le détecteur à une fixture écrite dans le test [#e2be46433429256f-1] [#b624ef68e7fdbbc6-1] [#a7c1f4897187be22-1]
- Les gardes de styles attendent une liste d'infractions vide, voir `frontend:styles/__tests__/unused-lane-primitive.test.ts:105-134` [#e14e9f51bbbafc80-1] [#653e9021f664b0a9-1]
- Le mock de next-intl renvoie la clé seule ou préfixée du namespace selon le fichier, donc s'aligner sur le composant voisin [#31e4140d2a82fdf7-1] [#99a254c970c4acd8-1] [#67b6193be51eb5f8-2]
- Les schémas Zod se testent par parse ou safeParse sur un fixture commun surchargé par spread, voir `frontend:types/event.test.ts:141-164` [#6bc71d9700937882-2] [#201139984c5c07cd-1] [#6af7fc0a606ac814-1]
- Les tests de hooks utilisent un QueryClient sans retry et un wrapper QueryClientProvider [#feb8698a477ab0b9-1] [#f16c662a90c9fdd1-1] [#9ca3ebac108c3813-1]
- Aucune donnée personnelle ne reste dans localStorage après les tests d'auth [#e5fcd6dc41398642-1]
- Le test de la police Storybook relit le fichier sur disque, voir `frontend:styles/__tests__/storybook-font-shell.test.ts:155-157` [#8a53cb094ab455c4-1]

## 9. Questions ouvertes {#questions}

- Le backend rejette-t-il avec un 400 les unités de récurrence en minuscules ? La javadoc de previewRecurrence l'affirme et exige la majuscule, mais aucun fait de code ne le confirme. `frontend:services/eventService.ts:20-21` [#48dc777ac33dd99d-1]

## 10. Alertes {#alerts}

- registerUser retourne l'appel post sans await dans son try, donc le catch ne voit pas un rejet asynchrone, contrairement à login et getUserProfile. Si vous y ajoutez un traitement d'erreur, ajoutez d'abord await, sinon il ne s'exécutera jamais. `frontend:services/authService.ts:32-36` [#9444328f3c65b8bc-1]
- Le message de la borne max(100) du nom d'événement dit « est requis », et le superRefine de eventCreationSchema code des messages français en dur, hors fabrique i18n. Les autres langues et l'utilisateur voient un message faux ou non traduit. Passez par une fabrique comme createEventEditSchema(t) et corrigez le message de longueur. `frontend:types/event.ts:91` [#b7b7c6d036cba012-1] [#46fd71e61415be33-1]
- createEvent renvoie response.data sans parse Zod, alors que previewRecurrence et getArchivedProductDetail valident leur réponse. Une réponse mal formée atteint l'interface sans contrôle. Ajoutez un parse si vous en dépendez. `frontend:services/eventService.ts:54` [#3d145358e8989a38-1]
- Selon le commentaire de DeleteConfirmDialog, le message 403 inline est lié à l'option HANDLES_FORBIDDEN_INLINE (toast global coupé), donc le retirer rendrait le dialogue muet sur un refus d'accès. Conservez les deux ensemble. `frontend:components/shared/DeleteConfirmDialog.tsx:209` [#3dc1d62b86db7d75-1]
- TimelineMobileLandscape extrait railRef et setScrollNode de state avant le JSX, car passer l'objet state entier en ref fait traiter tout l'objet comme une ref par react-hooks/refs. Gardez cette extraction lors d'un remaniement. `frontend:components/timeline/TimelineMobileLandscape.tsx:104-108` [#387b7a54c0d1c577-1]
- Le test de locale-orphans redéclare la liste des langues et sa propre fonction flatten, au lieu d'utiliser SUPPORTED_LOCALES et flattenKeys. Ajouter une langue ou changer l'aplatissement ne se répercute pas dans ce test. Mettez à jour les deux copies ou importez les sources. `frontend:i18n/locale-orphans.test.ts:36` [#2619b9fadd533bab-1] [#f4fbafa5c7a12958-1]
- Le test nav-label-class retient tout sélecteur contenant la sous-chaîne 'de', pas seulement l'allemand. Il peut vérifier des règles étrangères à la langue. Précisez le filtre avant de vous fier à ce test. `frontend:styles/__tests__/nav-label-class.test.ts:114` [#6a2bcbdb525af722-1]
- Selon la javadoc de scanWidthQueries, les fichiers .js, .jsx et .scss ne sont pas balayés. Une media query écrite dans ces fichiers échappe au test des points de rupture. `frontend:styles/__tests__/breakpoints.test.ts:43-56` [#4d7231b87df11baa-1]

## 11. Couverture {#coverage}

- Fichiers du pack : 374 ; avec au moins un fait en base : 165 ; sans fait après remise en file : 0.
- Faits en base : 894, repris d'autres packs : +0, hors périmètre : -0, doublons écartés à la déduplication : -1, soit 893 dans le pool.
- Faits du pool venus d'un autre pack : 54 (par pack : section Relations).
- Destination des 893 faits du pool : Conventions 566 ; Tests attendus 232 ; Alertes / Questions ouvertes 55 ; annexe seule 15 ; écartés (sorte `other` ou inconnue) 25.
- Passe technique : scope 374 fichiers, lus 165 (44 %), non lus 209 : ce pack décrit le socle sur un échantillon, pas sur tout son scope.
- Base : sha256 cd9e293d2f64…, générée le 2026-12-16.
