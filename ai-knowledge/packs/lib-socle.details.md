# Annexe : lib-socle

## Index des fichiers {#files-index}

| Fichier | Faits | Sortes |
|---|---|---|
| `frontend:lib/isPastEvent.ts` | 9 | convention 9 |
| `frontend:lib/next-occurrence.ts` | 9 | convention 9 |
| `frontend:lib/breakpoints.ts` | 8 | convention 6, config 2 |
| `frontend:lib/density.test.ts` | 5 | test_case 5 |
| `frontend:lib/category-suggestions.ts` | 4 | convention 4 |
| `frontend:lib/color.ts` | 4 | convention 4 |
| `frontend:lib/date-iso.ts` | 4 | convention 4 |
| `frontend:lib/event-palette.ts` | 3 | convention 3 |
| `frontend:lib/ephemeris.test.ts` | 2 | convention 1, test_case 1 |
| `frontend:lib/safe-error.ts` | 2 | convention 2 |
| `frontend:lib/touchTarget.ts` | 2 | convention 2 |
| `frontend:lib/uuid.ts` | 2 | convention 2 |
| `frontend:lib/products-locales.test.ts` | 1 | test_case 1 |
| `frontend:lib/query-keys.ts` | 1 | convention 1 |
| `frontend:lib/state-errors.test.ts` | 1 | test_case 1 |
| `frontend:lib/touchTarget.test.ts` | 1 | test_case 1 |
| `frontend:lib/utils.ts` | 1 | convention 1 |
| `frontend:lib/uuid.test.ts` | 1 | test_case 1 |

## Lignes rétrogradées {#t-demoted_lines}

| Section | Ligne | Motif |
|---|---|---|
| rules | - Le palier sm vaut 640 px et doit rester égal à celui du thème Tailwind, un test dédié le vérifiant selon le commentaire. [#a885d0517ded9fc5-1] [#c15910a05fbb8442-2] | deducible |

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
| `frontend:lib/next-occurrence.ts:66-73` | Un helper de cette couche retourne une borne temporelle en millisecondes via `getTime()`, et une date de fin illisible est traitée comme absente. | [#d351b648f047d432-1] |
| `frontend:lib/next-occurrence.ts:75-77` | Javadoc : Une fonction qui cherche une date unique documente en JSDoc chacun de ses retours `null`, énumérés un à un. | [#1050927b5f915010-1] |
| `frontend:lib/next-occurrence.ts:91-93` | Les occurrences d'une série sont parcourues par indice `k` à partir d'un indice estimé par `lowerBoundIndex`, borné par `MAX_OCCURRENCES`, puis calculées par `occurrenceStart`. | [#1050927b5f915010-2] |
| `frontend:lib/next-occurrence.ts:100-102` | Javadoc : Le calcul des occurrences d'une série part d'un indice estimé, sans parcours pas à pas depuis l'origine, et est plafonné par `MAX_OCCURRENCES`. | [#1934d64907d44fd3-1] |
| `frontend:lib/next-occurrence.ts:106` | Une fonction qui retourne une liste de dates renvoie un tableau vide quand rien ne correspond, et ne renvoie jamais `null`. | [#1934d64907d44fd3-2] |
| `frontend:lib/next-occurrence.ts:108-109` | Une date saisie est lue avec `parseLocalDate`, et une date illisible est détectée par `Number.isNaN(x.getTime())` puis traitée par un retour vide. | [#1934d64907d44fd3-3] |
| `frontend:lib/next-occurrence.ts:110-111` | Les bornes d'une fenêtre de dates sont ramenées à minuit local avec `startOfLocalDay` avant toute comparaison par `getTime()`. | [#1934d64907d44fd3-4] |
| `frontend:lib/next-occurrence.ts:119-124` | Le premier indice de parcours vaut 0 si le départ est dans la fenêtre, sinon il est estimé par `lowerBoundIndex`, et la boucle s'arrête dès que l'occurrence dépasse l'horizon. | [#1934d64907d44fd3-5] |
| `frontend:lib/next-occurrence.ts:130` | Javadoc : Un jour civil est porté en chaîne `YYYY-MM-DD` interprétée en heure locale, et ce format est documenté en JSDoc sur le champ. | [#af6584af4cd4c07d-1] |
| `frontend:lib/query-keys.ts:19-76` | Les clés de requête TanStack Query sont centralisées par domaine dans un objet unique, chaque clé est un tuple as const, et la clé liste sert de préfixe à la clé détail. | [#ce8c3a1a7449d1bc-1] |
| `frontend:lib/safe-error.ts:4-6` | Javadoc : Le commentaire du module interdit de journaliser l'objet error brut, au motif qu'il porte le corps de requête et l'en-tête Authorization. | [#09f8451dd4bdb777-1] |
| `frontend:lib/safe-error.ts:12-23` | Une erreur arbitraire se journalise par safeErrorMessage, qui ne garde que le statut HTTP éventuel et le message court, sans l'objet erreur brut. | [#09f8451dd4bdb777-2] |
| `frontend:lib/touchTarget.ts:25-28` | Les cibles tactiles mobiles s'expriment par des classes max-md: posées en className par le consommateur, et non dans la primitive Button, pour ne rien changer au desktop. | [#41f7c040c9ac6456-1] |
| `frontend:lib/touchTarget.ts:30-42` | Pour les rangées denses, la zone tactile de 44 px est une pseudo-élément ::before centré, posé avec un ancrage relative sans préfixe. | [#af507d03675aeccb-1] |
| `frontend:lib/utils.ts:4-6` | La fusion des classes Tailwind se fait par la fonction cn, qui enchaîne clsx puis twMerge. | [#fd3fcc3a2c57fd6d-1] |
| `frontend:lib/uuid.ts:1` | Un motif de validation se déclare en constante module non exportée, en majuscules, avec le flag i. | [#e0367611ac3bc9f9-1] |
| `frontend:lib/uuid.ts:3-4` | Javadoc : Un prédicat exporté retourne boolean, est documenté par un JSDoc court en français, et délègue à test() d'une regex constante. | [#a90e85f254915cf8-1] |
