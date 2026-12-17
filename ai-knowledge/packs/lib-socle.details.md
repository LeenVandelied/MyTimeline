# Annexe : lib-socle

## Index des fichiers {#files-index}

| Fichier | Faits | Sortes |
|---|---|---|
| `frontend:lib/next-occurrence.ts` | 22 | convention 21, suspicious 1 |
| `frontend:lib/date-iso.dst-midnight.test.ts` | 11 | test_case 9, convention 2 |
| `frontend:lib/isPastEvent.ts` | 9 | convention 9 |
| `frontend:lib/breakpoints.ts` | 8 | convention 6, config 2 |
| `frontend:lib/query-keys.ts` | 6 | convention 6 |
| `frontend:lib/schemas/export.ts` | 6 | convention 6 |
| `frontend:lib/density.test.ts` | 5 | test_case 5 |
| `frontend:lib/next-occurrence.test.ts` | 5 | test_case 4, suspicious 1 |
| `frontend:lib/category-suggestions.ts` | 4 | convention 4 |
| `frontend:lib/color.ts` | 4 | convention 4 |
| `frontend:lib/date-iso.local-date.test.tsx` | 4 | test_case 4 |
| `frontend:lib/date-iso.ts` | 4 | convention 4 |
| `frontend:lib/recurrence.ts` | 4 | convention 3, suspicious 1 |
| `frontend:lib/event-palette.ts` | 3 | convention 3 |
| `frontend:lib/ephemeris.test.ts` | 2 | convention 1, test_case 1 |
| `frontend:lib/safe-error.ts` | 2 | convention 2 |
| `frontend:lib/touchTarget.ts` | 2 | convention 2 |
| `frontend:lib/uuid.ts` | 2 | convention 2 |
| `frontend:lib/products-locales.test.ts` | 1 | test_case 1 |
| `frontend:lib/state-errors.test.ts` | 1 | test_case 1 |
| `frontend:lib/touchTarget.test.ts` | 1 | test_case 1 |
| `frontend:lib/utils.ts` | 1 | convention 1 |
| `frontend:lib/uuid.test.ts` | 1 | test_case 1 |

## Lignes rétrogradées {#t-demoted_lines}

| Section | Ligne | Motif |
|---|---|---|
| rules | - paletteHex lève une erreur pour un rôle inconnu. [#1c1c91953c0de98b-1] | deducible |

## Faits suspects {#t-suspicious}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `frontend:lib/next-occurrence.test.ts:127` | Le nom du test ligne 127 suit le modèle nextStart_scenario_resultat en anglais, alors que le test ligne 131 utilise une phrase en français, et le test ligne 135 reprend le modèle anglais. | [#e7a61f0dd6105c69-1] |
| `frontend:lib/next-occurrence.ts:77` | La JSDoc signale un écart assumé avec seriesHorizon pour la frise, le compteur du mois et le statut en cours, à aligner par un ticket de suite. | [#88e5120111ec13a8-1] |
| `frontend:lib/recurrence.ts:85` | La JSDoc signale que next-occurrence n'applique pas cette borne mais un horizon glissant depuis #715, écart documenté. | [#4c926900f5fd0c44-1] |

## Configuration {#t-config}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `frontend:lib/breakpoints.ts:26-27` | Le palier `sm` vaut 640 px et doit rester identique à `--breakpoint-sm` dans le thème Tailwind. | [#a885d0517ded9fc5-1] |
| `frontend:lib/breakpoints.ts:35-40` | La hauteur maximale du mode paysage mobile de la frise, incluse, vaut 600 px. | [#34191270a9fb4814-1] |

## Conventions {#t-convention}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `frontend:lib/breakpoints.ts:4-6` | Javadoc : Ce module ne contient que des constantes, sans effet de bord et sans import via l'alias `@/`, car Tailwind le charge hors de Next via jiti. | [#c15910a05fbb8442-1] |
| `frontend:lib/breakpoints.ts:11-12` | Javadoc : L'égalité des paliers JavaScript avec le thème est vérifiée par un test dédié, et toute modification d'un palier doit être reportée dans les deux sources. | [#c15910a05fbb8442-2] |
| `frontend:lib/breakpoints.ts:14-15` | Javadoc : Les seuils de hauteur, qui n'ont pas de palier Tailwind, sont des constantes nommées et documentées dont chaque requête de hauteur tire sa valeur. | [#c15910a05fbb8442-3] |
| `frontend:lib/breakpoints.ts:17-19` | Javadoc : Une requête média porte une seule constante par condition, suivie du suffixe `px`, et le décalage de 1 px s'écrit en soustrayant 1 dans le gabarit. | [#c15910a05fbb8442-4] |
| `frontend:lib/breakpoints.ts:56` | Une requête média de cette couche est une constante de type gabarit qui interpole une constante `*_PX` ou `*_HEIGHT_PX` suivie de `px`. | [#bae348d7048e874b-1] |
| `frontend:lib/breakpoints.ts:63` | Un nom de variante Tailwind personnalisée est exporté comme constante, et le fichier `styles/viewport-variants.ts` la déclare. | [#1800fb224d6f383c-1] |
| `frontend:lib/category-suggestions.ts:6-8` | Javadoc : Le champ id sert de suffixe à une clé i18n de la forme products.categories.suggestions.<id>. | [#b1844349e0d260e6-1] |
| `frontend:lib/category-suggestions.ts:10-13` | L'interface d'entrée de cette couche déclare ses champs en readonly et référence une couleur par son rôle de palette, sans recopier de valeur hex. | [#6391729b25152103-1] |
| `frontend:lib/category-suggestions.ts:15` | Une liste de référence se déclare en constante exportée typée readonly CategorySuggestion[], l'ordre du tableau étant l'ordre d'affichage. | [#459ecd40b60b1877-1] |
| `frontend:lib/category-suggestions.ts:16-22` | Chaque entrée est un littéral objet à deux champs, id et role, sans helper ni transformation à la déclaration. | [#459ecd40b60b1877-2] |
| `frontend:lib/color.ts:61-66` | Le choix de l'encre d'un fond se fait par calcul de contraste WCAG entre l'encre sombre et l'encre claire, jamais par une couleur codée en dur, avec repli sur la variable de thème quand la couleur est absente ou invalide. | [#21cc456704d9af76-1] |
| `frontend:lib/color.ts:152-164` | Les constantes de surface et d'encre par thème sont des copies des tokens CSS, et un test relit les fichiers de tokens pour verrouiller ces copies. | [#d8f1105597b0de72-1] |
| `frontend:lib/color.ts:216-236` | Un calcul de plancher de contraste rend la chaîne de couleur d'origine telle quelle si elle est déjà conforme, et sinon balaie linéairement 256 pas de mélange vers l'encre, en vérifiant le ratio sur la couleur arrondie. | [#2db98241f4b8dec7-2] |
| `frontend:lib/color.ts:324-337` | L'encre d'un glyphe sur une pastille se choisit par comparaison directe des deux ratios de contraste, et sa variante CSS renvoie un token de palette brut (gray-900 ou gray-0) plutôt qu'un alias sémantique. | [#048322ddd6de0a7b-1] |
| `frontend:lib/date-iso.dst-midnight.test.ts:3` | Les imports des tests utilisent l'alias '@/' pour atteindre les modules de src. | [#b1b6765edb64cbcb-1] |
| `frontend:lib/date-iso.dst-midnight.test.ts:15-16` | Javadoc : Un fichier de test force un seul fuseau, et un second fuseau se teste dans un fichier séparé. | [#b1b6765edb64cbcb-2] |
| `frontend:lib/date-iso.ts:31-36` | Une date sans heure s'écrit dans l'attribut datetime d'une balise time par toLocalIsoDate, qui lit les composantes locales et rend null pour une date invalide. | [#2a34364f86c74c56-2] |
| `frontend:lib/date-iso.ts:93-95` | Une date civile venue du backend au format YYYY-MM-DD se lit par parseLocalDate ou parseLocalIsoDate, et non par new Date, pour obtenir minuit en heure locale. | [#895ff383e6631fc3-2] |
| `frontend:lib/date-iso.ts:134-136` | Un horodatage backend naïf (LocalDateTime sans offset) se lit par parseServerDateTime, qui ajoute le suffixe Z sauf si la chaîne porte déjà un offset. | [#aaf0e11be7d28585-1] |
| `frontend:lib/date-iso.ts:149-162` | Le rendu d'un horodatage backend produit à partir d'un seul parsing un libellé Intl en dateStyle medium et timeStyle short, et une valeur machine ISO UTC ou null. | [#20c5f70dd72da5a5-1] |
| `frontend:lib/ephemeris.test.ts:40` | Les tests de date construisent leurs dates par composantes locales avec new Date(année, mois, jour) et groupent les cas dans un it.each avec un libellé de cas par valeur attendue. | [#040888a3827fac97-1] |
| `frontend:lib/event-palette.ts:52-65` | La palette d'événements est un miroir TypeScript typé des tokens --evt-* de la feuille de styles, ordonné comme leur déclaration, et verrouillé par un test qui relit cette feuille. | [#3eadc1c5b7d5068e-2] |
| `frontend:lib/event-palette.ts:73-77` | Une valeur de palette se lit par paletteHex à partir du rôle, et lève une erreur si le rôle est absent plutôt que de rendre undefined. | [#1c1c91953c0de98b-1] |
| `frontend:lib/event-palette.ts:87-91` | La recherche d'une entrée de palette compare les hex en majuscules, est en lecture seule, et renvoie undefined pour une couleur hors palette. | [#76bdef6e2c15cc0a-1] |
| `frontend:lib/isPastEvent.ts:2` | Le calcul des occurrences réutilise les helpers de @/lib/recurrence (MAX_OCCURRENCES, occurrenceStart, seriesHorizon) plutôt que de les recalculer. | [#0c6fe9b29afdd77d-1] |
| `frontend:lib/isPastEvent.ts:30-33` | Le type d'entrée d'une fonction de cette couche se déclare comme Pick d'un type de domaine, limité aux champs réellement lus. | [#cc2783f1b1825253-1] |
| `frontend:lib/isPastEvent.ts:35` | Un helper local ramène une Date à minuit du jour civil local, et les comparaisons de jours passent par ce helper. | [#426438c2559cc8d4-1] |
| `frontend:lib/isPastEvent.ts:37` | La validité d'une date se teste par un helper local qui compare getTime() à NaN. | [#ba35d61d78cc1101-1] |
| `frontend:lib/isPastEvent.ts:40-45` | L'écart entre deux jours civils se calcule avec Date.UTC sur les composantes locales, puis se convertit en jours par division de 86 400 000 ms. | [#54becc9e0958e5c6-1] |
| `frontend:lib/isPastEvent.ts:47` | La fonction exportée reçoit la date du jour en paramètre today: Date au lieu de la lire dans l'horloge. | [#0c6fe9b29afdd77d-2] |
| `frontend:lib/isPastEvent.ts:48` | Les dates ISO de l'entrée sont converties en Date locale par parseLocalDate avant toute comparaison. | [#0c6fe9b29afdd77d-3] |
| `frontend:lib/isPastEvent.ts:50-51` | Une date illisible retourne false sans lever d'exception. | [#0c6fe9b29afdd77d-4] |
| `frontend:lib/isPastEvent.ts:65` | Le parcours des occurrences de récurrence est borné par la constante MAX_OCCURRENCES. | [#0c6fe9b29afdd77d-5] |
| `frontend:lib/next-occurrence.ts:19` | Javadoc : Le bloc JSDoc d'en-tête du module liste ses règles avec les identifiants BR et renvoie à recurrence.ts pour les écarts d'horizon. | [#1050927b5f915010-3] |
| `frontend:lib/next-occurrence.ts:31-32` | Javadoc : Le module s'interdit une boucle pas à pas depuis l'origine de la série et estime d'abord un indice de départ, puis fait 1 à 3 pas. | [#1050927b5f915010-4] |
| `frontend:lib/next-occurrence.ts:81` | La date de fin de récurrence est lue avec parseLocalDate quand elle est renseignée, sinon elle vaut null. | [#d351b648f047d432-1] |
| `frontend:lib/next-occurrence.ts:82` | Une date de fin illisible, testée par Number.isNaN(end.getTime()), devient null, et la série est alors traitée comme sans fin. | [#d351b648f047d432-2] |
| `frontend:lib/next-occurrence.ts:83` | La borne de série est calculée en millisecondes par seriesHorizon(...).getTime(). | [#d351b648f047d432-3] |
| `frontend:lib/next-occurrence.ts:85` | Sans date de fin, l'horizon retenu est le plus lointain entre l'horizon depuis le début et l'horizon depuis la date consultée. | [#d351b648f047d432-4] |
| `frontend:lib/next-occurrence.ts:89` | Javadoc : La JSDoc de nextStart énumère un à un ses retours null (archivé, date illisible, ponctuel passé, série terminée). | [#1050927b5f915010-1] |
| `frontend:lib/next-occurrence.ts:92` | nextStart est exporté avec la signature (event, now) et retourne Date \| null, null signifiant une absence d'échéance. | [#1050927b5f915010-5] |
| `frontend:lib/next-occurrence.ts:99-100` | L'unité de récurrence est lue seulement si l'événement est récurrent, et l'absence d'unité donne null. | [#1050927b5f915010-6] |
| `frontend:lib/next-occurrence.ts:102` | L'horizon de la série est calculé une fois avant la boucle de recherche. | [#1050927b5f915010-7] |
| `frontend:lib/next-occurrence.ts:104` | Les occurrences d'une série sont parcourues par indice k, à partir de lowerBoundIndex, bornées par MAX_OCCURRENCES, puis calculées par occurrenceStart. | [#1050927b5f915010-2] |
| `frontend:lib/next-occurrence.ts:106` | La recherche de nextStart renvoie null dès qu'une occurrence dépasse l'horizon. | [#1050927b5f915010-8] |
| `frontend:lib/next-occurrence.ts:115` | Javadoc : Le calcul des occurrences d'une série part d'un indice estimé, sans parcours pas à pas depuis l'origine, et est plafonné par `MAX_OCCURRENCES`. | [#1934d64907d44fd3-1] |
| `frontend:lib/next-occurrence.ts:119` | Une fonction qui retourne une liste de dates renvoie un tableau vide quand rien ne correspond, et ne renvoie jamais `null`. | [#1934d64907d44fd3-2] |
| `frontend:lib/next-occurrence.ts:122` | Une date de départ illisible, détectée par Number.isNaN(start.getTime()), donne un tableau vide. | [#1934d64907d44fd3-3] |
| `frontend:lib/next-occurrence.ts:123` | La borne de début de fenêtre est ramenée à minuit local avec startOfLocalDay avant toute comparaison par getTime(). | [#1934d64907d44fd3-4] |
| `frontend:lib/next-occurrence.ts:127` | Un élément non récurrent est retenu si son début tombe dans la fenêtre, bornes incluses, par comparaison getTime(). | [#1934d64907d44fd3-6] |
| `frontend:lib/next-occurrence.ts:130` | L'horizon de la fenêtre est le minimum entre horizonOf et la borne de fin last. | [#1934d64907d44fd3-7] |
| `frontend:lib/next-occurrence.ts:132` | Le premier indice de parcours vaut 0 si le départ tombe dans la fenêtre, sinon il est estimé par lowerBoundIndex. | [#1934d64907d44fd3-5] |
| `frontend:lib/next-occurrence.ts:135` | La boucle de occurrencesInRange s'interrompt par break dès qu'une occurrence dépasse l'horizon. | [#1934d64907d44fd3-8] |
| `frontend:lib/next-occurrence.ts:143` | Javadoc : Un jour civil est porté en chaîne `YYYY-MM-DD` interprétée en heure locale, et ce format est documenté en JSDoc sur le champ. | [#af6584af4cd4c07d-1] |
| `frontend:lib/query-keys.ts:22` | Les clés de requête TanStack Query sont centralisées par domaine dans un objet unique, chaque clé est un tuple as const, et la clé liste sert de préfixe à la clé détail. | [#ce8c3a1a7449d1bc-1] |
| `frontend:lib/query-keys.ts:34` | Une clé dérivée de produits archivés se place sous le préfixe 'products' pour être invalidée par products.all. | [#26a56a610d7c1fc3-1] |
| `frontend:lib/query-keys.ts:37` | La clé de fiche d'un produit archivé ajoute productId au tuple formé du préfixe 'products' et de l'objet archived. | [#b2234c87773d6932-1] |
| `frontend:lib/query-keys.ts:40` | Chaque domaine expose une clé all en tuple [domaine] comme préfixe d'invalidation. | [#4951ffc6b247d6f7-1] |
| `frontend:lib/query-keys.ts:41` | Une clé de détail suit la forme [domaine, id] en tuple as const. | [#16fdba7c6c9a52cf-1] |
| `frontend:lib/query-keys.ts:48-49` | Une clé de prévision prend un objet params typé dont les champs startDate, recurrenceUnit et recurrenceEndDate sont optionnels. | [#aa57a64210636b95-1] |
| `frontend:lib/recurrence.ts:83` | Javadoc : La JSDoc de seriesHorizon précise que la borne est inclusive, selon la même règle que le backend. | [#3ae61d7618d3b90f-1] |
| `frontend:lib/recurrence.ts:88` | seriesHorizon est exportée avec la signature (series) et retourne Date. | [#3ae61d7618d3b90f-2] |
| `frontend:lib/recurrence.ts:89` | Sans endDate, la borne par défaut vaut addMonths(start, 12 * MAX_UNBOUNDED_EXPANSION_YEARS), via l'opérateur ??. | [#3ae61d7618d3b90f-3] |
| `frontend:lib/safe-error.ts:4-6` | Javadoc : Le commentaire du module interdit de journaliser l'objet error brut, au motif qu'il porte le corps de requête et l'en-tête Authorization. | [#09f8451dd4bdb777-1] |
| `frontend:lib/safe-error.ts:12-23` | Une erreur arbitraire se journalise par safeErrorMessage, qui ne garde que le statut HTTP éventuel et le message court, sans l'objet erreur brut. | [#09f8451dd4bdb777-2] |
| `frontend:lib/schemas/export.ts:34-35` | Un helper de statut est une fonction fléchée exportée typée en paramètre et en retour, comparant les valeurs littérales de statut. | [#e54982cd8db746c9-1] |
| `frontend:lib/schemas/export.ts:38-40` | Javadoc : La documentation des codes d'erreur précise qu'ils sont une liste blanche côté backend et qu'aucun texte libre n'est transmis. Source commentaire JSDoc en français. | [#a07ee3b7453a5d26-1] |
| `frontend:lib/schemas/export.ts:41` | Les codes d'erreur sont exportés sous forme de constantes nommées en majuscules, réutilisées ensuite dans le schéma Zod qui les liste. | [#3fd7eb7aead3be24-1] |
| `frontend:lib/schemas/export.ts:42-43` | Un enum Zod est déclaré par z.enum sur des constantes exportées, puis le type TypeScript correspondant est dérivé par z.infer du schéma nommé en suffixe Schema. | [#a07ee3b7453a5d26-2] |
| `frontend:lib/schemas/export.ts:51-59` | Une projection HTTP est décrite par un z.object exporté, nommé en suffixe Schema, et son type est dérivé par z.infer dans une ligne export type juste après. | [#46cc4748fd4dd223-1] |
| `frontend:lib/schemas/export.ts:56-57` | Les champs nullables d'un schéma Zod sont déclarés en chaînant .nullable() sur le validateur du champ, les autres champs restant non nullables. | [#46cc4748fd4dd223-2] |
| `frontend:lib/touchTarget.ts:25-28` | Les cibles tactiles mobiles s'expriment par des classes max-md: posées en className par le consommateur, et non dans la primitive Button, pour ne rien changer au desktop. | [#41f7c040c9ac6456-1] |
| `frontend:lib/touchTarget.ts:30-42` | Pour les rangées denses, la zone tactile de 44 px est une pseudo-élément ::before centré, posé avec un ancrage relative sans préfixe. | [#af507d03675aeccb-1] |
| `frontend:lib/utils.ts:4-6` | La fusion des classes Tailwind se fait par la fonction cn, qui enchaîne clsx puis twMerge. | [#fd3fcc3a2c57fd6d-1] |
| `frontend:lib/uuid.ts:1` | Un motif de validation se déclare en constante module non exportée, en majuscules, avec le flag i. | [#e0367611ac3bc9f9-1] |
| `frontend:lib/uuid.ts:3-4` | Javadoc : Un prédicat exporté retourne boolean, est documenté par un JSDoc court en français, et délègue à test() d'une regex constante. | [#a90e85f254915cf8-1] |
