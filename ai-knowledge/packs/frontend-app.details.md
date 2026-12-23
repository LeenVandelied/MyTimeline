# Annexe : frontend-app

## Index des fichiers {#files-index}

| Fichier | Faits | Sortes |
|---|---|---|
| `frontend-app:global-not-found.test.tsx` | 17 | test_case 16, suspicious 1 |
| `frontend-app:[locale]/(app)/dashboard/loading.tsx` | 12 | convention 11, config 1 |
| `frontend-app:[locale]/register/page.tsx` | 12 | convention 11, suspicious 1 |
| `frontend-app:[locale]/(app)/dashboard/loading.test.tsx` | 11 | test_case 5, convention 4, other 1 |
| `frontend-app:[locale]/forgot-password/page.tsx` | 11 | convention 11 |
| `frontend-app:global-not-found-screen.tsx` | 10 | convention 8, suspicious 2 |
| `frontend-app:[locale]/login/page.tsx` | 9 | convention 8, suspicious 1 |
| `frontend-app:[locale]/register/page.test.tsx` | 9 | test_case 8, suspicious 1 |
| `frontend-app:[locale]/rate-limit-generic.test.tsx` | 8 | test_case 6, convention 1, other 1 |
| `frontend-app:[locale]/reset-password/page.test.tsx` | 8 | test_case 7, suspicious 1 |
| `frontend-app:[locale]/(app)/products/loading.tsx` | 7 | convention 7 |
| `frontend-app:[locale]/forgot-password/page.test.tsx` | 7 | test_case 6, convention 1 |
| `frontend-app:[locale]/login/page.test.tsx` | 7 | test_case 7 |
| `frontend-app:global-error.tsx` | 7 | convention 6, suspicious 1 |
| `frontend-app:[locale]/(app)/products/page.tsx` | 6 | convention 6 |
| `frontend-app:[locale]/(app)/timeline/page.tsx` | 6 | convention 6 |
| `frontend-app:[locale]/(app)/dashboard/page.tsx` | 5 | convention 5 |
| `frontend-app:[locale]/(app)/timeline/loading.tsx` | 5 | convention 5 |
| `frontend-app:[locale]/error.tsx` | 5 | convention 5 |
| `frontend-app:[locale]/reset-password/page.tsx` | 5 | convention 5 |
| `frontend-app:[locale]/terms/page.tsx` | 5 | convention 4, suspicious 1 |
| `frontend-app:global-error.test.tsx` | 5 | test_case 4, convention 1 |
| `frontend-app:[locale]/(app)/products/[productId]/page.tsx` | 4 | convention 4 |
| `frontend-app:[locale]/(app)/products/[productId]/loading.tsx` | 3 | convention 3 |
| `frontend-app:[locale]/(app)/settings/page.tsx` | 3 | convention 3 |
| `frontend-app:fonts.ts` | 3 | convention 3 |
| `frontend-app:layout.tsx` | 3 | convention 2, suspicious 1 |
| `frontend-app:[locale]/(app)/products/loading.test.tsx` | 2 | test_case 2 |
| `frontend-app:[locale]/(app)/settings/loading.test.tsx` | 2 | test_case 2 |
| `frontend-app:[locale]/(app)/settings/loading.tsx` | 2 | convention 2 |
| `frontend-app:[locale]/(app)/timeline/loading.test.tsx` | 2 | test_case 2 |
| `frontend-app:[locale]/privacy/page.test.tsx` | 2 | test_case 2 |
| `frontend-app:[locale]/terms/page.test.tsx` | 2 | test_case 2 |
| `frontend-app:global-not-found.tsx` | 2 | convention 1, suspicious 1 |
| `frontend-app:[locale]/(app)/products/[productId]/loading.test.tsx` | 1 | test_case 1 |
| `frontend-app:page.tsx` | 1 | convention 1 |

## Faits suspects {#t-suspicious}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `frontend-app:[locale]/(app)/dashboard/loading.test.tsx:118` | Le titre de ce test est en anglais alors que les autres titres it() du fichier sont en français, écart à la convention de langue des titres observée dans le lot. | [#465b9f2a4fd85c3b-1] |
| `frontend-app:[locale]/login/page.tsx:88` | Le placeholder du champ identifiant est une chaîne codée en dur, hors des clés de traduction utilisées ailleurs dans le fichier. | [#82a91552396e6e94-1] |
| `frontend-app:[locale]/register/page.test.tsx:126` | Le titre de ce test est en anglais, alors que les autres titres du fichier sont en français. | [#7afc413581145eee-1] |
| `frontend-app:[locale]/register/page.tsx:73` | L'en-tête lit la clé register.title sans préfixe common, alors que la page de connexion lit common.login.title. | [#c054765bf94f4722-1] |
| `frontend-app:[locale]/reset-password/page.test.tsx:147` | Le titre de ce test de mise en page est en anglais, alors que les autres tests du fichier ont des titres en français. | [#aca4bc46bb1792b8-1] |
| `frontend-app:[locale]/terms/page.tsx:69` | Le corps du texte écrit chaque section en dur alors que la table des matières reçoit la constante TERMS_SECTIONS, ce qui fait coexister deux sources pour les mêmes ancres. | [#9e66fb2a12aed207-1] |
| `frontend-app:global-error.tsx:120-124` | La balise html pose la variable --font-ui en littéral inline, au lieu d'importer fontUiStyle exporté par fonts.ts, alors que le commentaire de fonts.ts présente cette dérivation comme source unique. | [#27d6940a021f46a6-1] |
| `frontend-app:global-not-found-screen.tsx:31-38` | Le commentaire signale que cet écran rend toujours en thème clair, car il est hors ThemeProvider et qu'aucun cookie de thème n'existe. | [#1e32eb4f50b246ba-1] |
| `frontend-app:global-not-found-screen.tsx:192-196` | La balise html pose la variable --font-ui en littéral inline, au lieu d'importer fontUiStyle exporté par fonts.ts, comme le fait aussi global-error.tsx. | [#4a72ffec01bdd565-1] |
| `frontend-app:global-not-found.test.tsx:245` | Les noms des tests de la sonde de session sont en anglais, alors que la plupart des autres noms du fichier sont en français. | [#fc63db35ab157aa1-1] |
| `frontend-app:global-not-found.tsx:49-55` | Le commentaire signale que le titre n'est pas localisé et qu'il ne faut pas l'améliorer sans re-mesurer le décompte du prérendu. | [#5152fca597b37a27-1] |
| `frontend-app:layout.tsx:14-18` | Le commentaire liste des voies écartées pour la locale du layout racine (headers, mise à jour DOM après hydratation), avec consigne de ne pas les réintroduire. | [#43ccc71866a0844a-1] |

## Configuration {#t-config}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `frontend-app:[locale]/(app)/dashboard/loading.tsx:30` | Javadoc : La variante Tailwind dashboard-landscape: est construite depuis DASHBOARD_LANDSCAPE_QUERY, selon le commentaire du fichier. | [#a317c5d45d56c02a-1] |

## Conventions {#t-convention}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `frontend-app:[locale]/(app)/dashboard/loading.test.tsx:4-5` | Un test de composant de cette couche importe render et screen de @testing-library/react et describe, expect, it, vi de vitest. | [#0fb0ffa51dd21496-1] |
| `frontend-app:[locale]/(app)/dashboard/loading.test.tsx:18` | Le test est placé à côté du fichier de route et importe le composant par son export par défaut depuis le chemin relatif './loading'. | [#a7f76a8696d9e042-1] |
| `frontend-app:[locale]/(app)/dashboard/loading.test.tsx:29` | Les blocs describe et it portent le numéro de ticket entre parenthèses ou en préfixe, par exemple (#698) ou #623. | [#0e29d30115ce01cb-1] |
| `frontend-app:[locale]/(app)/dashboard/loading.test.tsx:80-115` | Les tests de mise en page analysent les classes Tailwind avec des helpers locaux au fichier (splitClass, trackCount, isVerticalStack) plutôt que de passer par le DOM calculé, jsdom n'évaluant pas le CSS. | [#7a8549cd769f16c8-1] |
| `frontend-app:[locale]/(app)/dashboard/loading.tsx:10` | Javadoc : Un fallback de segment est un Client Component qui utilise useTranslations, monté sous le NextIntlClientProvider du layout. | [#60e83af7fd4c9b52-1] |
| `frontend-app:[locale]/(app)/dashboard/loading.tsx:36` | Javadoc : Un seul élément role status par fallback, la région de LoadingSkeleton, et les autres blocs de squelette sont aria-hidden. | [#32dff7774a310336-1] |
| `frontend-app:[locale]/(app)/dashboard/loading.tsx:46` | Les blocs de squelette sont une fonction locale Block qui fusionne ses classes avec cn de lib/utils, sur la base bg-surface-2 animate-pulse rounded-md et aria-hidden. | [#b5cbb7f28ce9879c-1] |
| `frontend-app:[locale]/(app)/dashboard/loading.tsx:51` | Chaque sous-composant de squelette est une fonction nommée XxxSkeleton qui reçoit un testId et le pose en data-testid sur sa racine. | [#726bdc9776b4a24c-1] |
| `frontend-app:[locale]/(app)/dashboard/loading.tsx:72` | Javadoc : Chaque squelette porte un commentaire JSDoc qui nomme le composant réel qu'il reproduit, sous la forme « — `Composant` ». | [#6d161bb83dc9e226-1] |
| `frontend-app:[locale]/(app)/dashboard/loading.tsx:122-123` | Les libellés d'un composant client de chargement viennent du namespace common via useTranslations('common'). | [#8456a1c73c2e9317-1] |
| `frontend-app:[locale]/(app)/dashboard/loading.tsx:128` | Le relais d'annonce est un élément p avec aria-live polite et classe sr-only, affiché par dashboard-landscape:block et max-md:block, qui rend t('loading.default'). | [#60e83af7fd4c9b52-2] |
| `frontend-app:[locale]/(app)/dashboard/loading.tsx:131-132` | La bascule entre mises en page mobile et bureau se fait en classes Tailwind littérales (max-md:, md:, dashboard-landscape:) sans hook de média. | [#60e83af7fd4c9b52-5] |
| `frontend-app:[locale]/(app)/dashboard/loading.tsx:137` | Les variantes de mise en page sont des classes Tailwind littérales (max-md:hidden, dashboard-landscape:hidden), sans hook de média dans le fallback. | [#60e83af7fd4c9b52-4] |
| `frontend-app:[locale]/(app)/dashboard/loading.tsx:177` | Le label accessible d'un fallback vient d'une clé de traduction du namespace common, par exemple spinner.loading, et non d'une chaîne écrite en dur. | [#60e83af7fd4c9b52-3] |
| `frontend-app:[locale]/(app)/dashboard/loading.tsx:178` | La zone agenda du fallback passe par LoadingSkeleton avec variant, rows, label issu de common et un testId fixe. | [#32dff7774a310336-2] |
| `frontend-app:[locale]/(app)/dashboard/page.tsx:13` | Les seuils de média sont importés depuis lib/breakpoints via BREAKPOINT_MD_PX et DASHBOARD_LANDSCAPE_QUERY. | [#19fd9e3b3606b1c1-1] |
| `frontend-app:[locale]/(app)/dashboard/page.tsx:32` | Javadoc : Les données de la page passent uniquement par le hook useDashboardData, les composants réutilisés recevant les données en props. | [#2dba5174781f1616-1] |
| `frontend-app:[locale]/(app)/dashboard/page.tsx:74` | La fonction logout est lue depuis le hook useAuth dans la page. | [#b2ed3aff016549d0-1] |
| `frontend-app:[locale]/(app)/dashboard/page.tsx:76` | Les données du tableau de bord sont lues via useDashboardData(user?.id), qui renvoie events, products et kpis. | [#3f94c6415be399a0-1] |
| `frontend-app:[locale]/(app)/dashboard/page.tsx:77-80` | Les bascules d'affichage se font avec useMediaQuery, appelé avec une requête construite à partir de BREAKPOINT_MD_PX ou avec DASHBOARD_LANDSCAPE_QUERY. | [#60456e340623ee38-1] |
| `frontend-app:[locale]/(app)/products/[productId]/loading.tsx:22` | Le fallback de la fiche lit ses libellés dans le namespace `products`, passé à useTranslations. | [#43a9e243f3c78c96-1] |
| `frontend-app:[locale]/(app)/products/[productId]/loading.tsx:28` | Le fallback réserve l'emplacement du bouton retour par un bloc `animate-pulse` marqué aria-hidden, de hauteur h-9. | [#43a9e243f3c78c96-3] |
| `frontend-app:[locale]/(app)/products/[productId]/loading.tsx:32` | Le fallback de la fiche produit rend un LoadingSkeleton de variante timeline à 3 rows, avec un libellé issu de la clé detail.loading du namespace products. | [#43a9e243f3c78c96-2] |
| `frontend-app:[locale]/(app)/products/[productId]/page.tsx:12` | Javadoc : Le JSDoc d'une route de page commence par le numéro de ticket (#NN) suivi du titre de la route. | [#6e9d2c6ce79f8626-1] |
| `frontend-app:[locale]/(app)/products/[productId]/page.tsx:26-39` | Une page protégée du groupe (app) lit useAuth, redirige vers /{locale}/login dans un useEffect et rend null tant qu'il n'y a pas d'utilisateur. | [#6e9d2c6ce79f8626-2] |
| `frontend-app:[locale]/(app)/products/[productId]/page.tsx:32-38` | Commentaire : La page ne déclare pas de branche de chargement de session, car AppShell ne monte children qu'une fois la session chargée, le chargement des données restant dans le composant enfant. | [#6e9d2c6ce79f8626-3] |
| `frontend-app:[locale]/(app)/products/[productId]/page.tsx:44-50` | En l'absence de paramètre d'identifiant, la page affiche un paragraphe role alert avec un libellé traduit du namespace products. | [#6e9d2c6ce79f8626-4] |
| `frontend-app:[locale]/(app)/products/loading.tsx:20` | Javadoc : Chaque segment enfant qui doit garder un fallback différent déclare son propre loading.tsx, car un loading.tsx enveloppe aussi ses segments enfants. | [#de7e2f0ed7095ba3-1] |
| `frontend-app:[locale]/(app)/products/loading.tsx:23` | Un fallback de segment est une fonction `export default` nommée dans un fichier `'use client'`, qui lit ses libellés avec useTranslations. | [#de7e2f0ed7095ba3-3] |
| `frontend-app:[locale]/(app)/products/loading.tsx:24` | Le fallback lit ses libellés dans le namespace de sa route, passé à useTranslations. | [#de7e2f0ed7095ba3-5] |
| `frontend-app:[locale]/(app)/products/loading.tsx:28` | Le fallback reprend l'enveloppe du `page.tsx` du segment avec les mêmes classes Tailwind (max-w-7xl, paddings). | [#de7e2f0ed7095ba3-6] |
| `frontend-app:[locale]/(app)/products/loading.tsx:29` | Les éléments décoratifs du fallback sont marqués aria-hidden et reprennent les classes du design system (mt-tabs, mt-tab) au lieu des composants réels. | [#de7e2f0ed7095ba3-4] |
| `frontend-app:[locale]/(app)/products/loading.tsx:30` | Les onglets du fallback sont des span `mt-tab` qui affichent le libellé réel de la clé list.title. | [#de7e2f0ed7095ba3-7] |
| `frontend-app:[locale]/(app)/products/loading.tsx:51` | Un fallback de segment rend le squelette via le composant partagé LoadingSkeleton, avec variant, rows, label issu d'une clé de namespace et testId. | [#de7e2f0ed7095ba3-2] |
| `frontend-app:[locale]/(app)/products/page.tsx:34` | La page client récupère l'utilisateur via le hook useAuthGuard et se sert de la valeur user comme garde. | [#e518bdffdde4a66d-2] |
| `frontend-app:[locale]/(app)/products/page.tsx:51` | Commentaire : Les hooks de données de la couche (useCategories) sont appelés dans la page avec le même paramètre que la vue qui partage la requête, ce qui partage le cache entre les deux. | [#e518bdffdde4a66d-5] |
| `frontend-app:[locale]/(app)/products/page.tsx:60` | Les onglets du composant Tabs DS reçoivent un tableau d'objets {value, label} construit dans useMemo à partir de t, et l'onglet courant est un état local typé ProductsTab. | [#341afaff83a5f29f-1] |
| `frontend-app:[locale]/(app)/products/page.tsx:67` | Commentaire : La page ne déclare pas de branche loading de session, car ce chargement est porté par le shell applicatif, et elle ne rend rien tant que user est absent via un filet if (!user) return null. | [#e518bdffdde4a66d-6] |
| `frontend-app:[locale]/(app)/products/page.tsx:74` | Une page protégée rend `null` si `user` est absent, après l'appel de ses hooks, sans UI de chargement propre. | [#e518bdffdde4a66d-1] |
| `frontend-app:[locale]/(app)/products/page.tsx:77` | Le conteneur racine porte un data-testid `<nom>-page` et les classes `bg-bg text-ink flex flex-1 flex-col`. | [#e518bdffdde4a66d-3] |
| `frontend-app:[locale]/(app)/settings/loading.tsx:28` | Le fallback des réglages lit ses libellés dans le namespace settings via useTranslations('settings'). | [#f6fc1f69dbd3ffb6-2] |
| `frontend-app:[locale]/(app)/settings/loading.tsx:36` | Le fallback réserve la place du bouton retour par un div vide aria-hidden de même taille que le bouton réel, avec les classes h-11 w-11 et lg:hidden, pour éviter un décalage du titre. | [#f6fc1f69dbd3ffb6-3] |
| `frontend-app:[locale]/(app)/settings/page.tsx:38` | Commentaire : Le hook useMediaQuery renvoie false au rendu serveur, donc la version desktop s'affiche au premier paint puis bascule après hydratation. | [#2c7b8b18c5ba7b97-1] |
| `frontend-app:[locale]/(app)/settings/page.tsx:42` | Le seuil mobile se construit avec useMediaQuery à partir de BREAKPOINT_MD_PX - 1 importé de '@/lib/breakpoints', selon la convention partagée avec le dashboard. | [#2ab9af86d9b9970b-1] |
| `frontend-app:[locale]/(app)/settings/page.tsx:55-65` | Un bouton icône de retour est rendu par Button avec asChild autour d'un Link, avec aria-label traduit et une cible tactile de 44 px via h-11 w-11. | [#391488fec73bd7dc-1] |
| `frontend-app:[locale]/(app)/timeline/loading.tsx:23` | Javadoc : Le fallback est un composant client qui utilise useTranslations et est monté sous le NextIntlClientProvider du layout [locale]. | [#6c6a5005a986a168-1] |
| `frontend-app:[locale]/(app)/timeline/loading.tsx:27` | Le fallback lit ses libellés dans le namespace `shell.timeline`, passé à useTranslations. | [#2d843752608be005-1] |
| `frontend-app:[locale]/(app)/timeline/loading.tsx:34` | L'eyebrow du fallback utilise la classe de design system mt-eyebrow, identique à celle de la page, pour éviter un saut au chargement. | [#6c6a5005a986a168-2] |
| `frontend-app:[locale]/(app)/timeline/loading.tsx:36` | L'icône décorative du titre est `GanttChartSquare` en aria-hidden, comme dans la page. | [#6c6a5005a986a168-3] |
| `frontend-app:[locale]/(app)/timeline/loading.tsx:46` | Le fallback de la frise rend LoadingSkeleton en variante timeline avec rows 6, un libellé shell.timeline.loading et un testId distinct timeline-loading-skeleton. | [#9935ac2669628575-1] |
| `frontend-app:[locale]/(app)/timeline/page.tsx:32` | Javadoc : TimelineEditHost doit être rendu sous un AuthProvider, garanti par les providers racine du layout [locale]. | [#87c5362de9ed8877-2] |
| `frontend-app:[locale]/(app)/timeline/page.tsx:53` | Une page protégée récupère `user` via useAuthGuard, avant d'appeler ses hooks de données. | [#1370ba4bb014b3f4-4] |
| `frontend-app:[locale]/(app)/timeline/page.tsx:54` | La page frise récupère events, resources et isLoading via le hook useDashboardData appelé avec user?.id. | [#1370ba4bb014b3f4-1] |
| `frontend-app:[locale]/(app)/timeline/page.tsx:79` | Le chargement des données de la page affiche un LoadingSkeleton de variante timeline identique à celle du fallback de segment, avec un testId timeline-data-loading. | [#1370ba4bb014b3f4-2] |
| `frontend-app:[locale]/(app)/timeline/page.tsx:93` | L'état vide utilise le composant EmptyState avec la prop track et un action qui enveloppe un Link dans Button asChild, le lien étant préfixé par la locale. | [#1370ba4bb014b3f4-3] |
| `frontend-app:[locale]/(app)/timeline/page.tsx:106` | La page monte TimelineEditHost avec les props events, resources, locale et layout="screen", seule page à passer ce layout. | [#87c5362de9ed8877-1] |
| `frontend-app:[locale]/error.tsx:16-42` | Javadoc : Le crash boundary du segment [locale] est un composant client qui reçoit les props error et reset, et s'appuie sur ces deux props pour afficher l'écran d'erreur et relancer le rendu. | [#4ac83ca054b2de57-6] |
| `frontend-app:[locale]/error.tsx:36-37` | Le crash boundary est déclaré comme export default de fonction nommée, avec ses props typées inline sous la forme error: Error & { digest?: string } et reset: () => void. | [#4ac83ca054b2de57-1] |
| `frontend-app:[locale]/error.tsx:43-45` | Le composant lit sa locale avec useLocale et choisit son namespace de traduction selon la branche (errors.forbidden ou errors.crash) via useTranslations. | [#4ac83ca054b2de57-3] |
| `frontend-app:[locale]/error.tsx:47-51` | Commentaire : La journalisation d'erreur se fait par console.error dans un useEffect dépendant de error, et la ligne est précédée d'un commentaire eslint-disable-next-line ciblant la règle no-restricted-syntax avec un numéro d'issue. | [#4ac83ca054b2de57-4] |
| `frontend-app:[locale]/error.tsx:54-56` | L'écran d'erreur est rendu avec le composant partagé StateScreen, avec un testId et un code différenciés selon la branche 403 ou 500. | [#61b77c57cf76feed-1] |
| `frontend-app:[locale]/forgot-password/page.test.tsx:2` | Les tests d'interaction importent userEvent de @testing-library/user-event, et render, screen, waitFor de @testing-library/react, avec Vitest. | [#22715475f14bef84-1] |
| `frontend-app:[locale]/forgot-password/page.tsx:5` | Les formulaires d'auth utilisent react-hook-form avec le resolver zodResolver de @hookform/resolvers, et leurs champs et boutons viennent de components/ui. | [#f31eb2e7b25e3b88-1] |
| `frontend-app:[locale]/forgot-password/page.tsx:9` | Les champs de formulaire d'auth sont importés depuis components/ui, par exemple Input. | [#57c93de0b8eca35d-1] |
| `frontend-app:[locale]/forgot-password/page.tsx:22` | Les schémas Zod de formulaire viennent de lib/schemas/auth sous forme de fabrique createXxxSchema(t). | [#c752a9a31125d21e-1] |
| `frontend-app:[locale]/forgot-password/page.tsx:24` | Le contenu des pages d'auth est enveloppé dans AuthSplitLayout importé de components/auth. | [#dcaed8533689378e-1] |
| `frontend-app:[locale]/forgot-password/page.tsx:34` | La page reçoit params sous la forme Promise<{ locale: string }> et lit la locale via use(params). | [#799f6e4da3288542-1] |
| `frontend-app:[locale]/forgot-password/page.tsx:37` | Le formulaire utilise useForm avec zodResolver appliqué à un schéma créé à partir de t, importé depuis lib/schemas/auth. | [#161671a13789cc97-2] |
| `frontend-app:[locale]/forgot-password/page.tsx:46` | Un appel de service d'authentification reçoit la locale de la route en second argument. | [#91f557f367acf92c-1] |
| `frontend-app:[locale]/forgot-password/page.tsx:52` | Une erreur 429 se traduit avec rateLimitMessage(error, t, clé générique), et les autres erreurs prennent directement la clé generic de la page. | [#707df68a178d851d-1] |
| `frontend-app:[locale]/forgot-password/page.tsx:61` | Les pages d'auth ancrent le coin de contrôles par un conteneur racine relative, avec AuthCornerControls en premier enfant. | [#161671a13789cc97-1] |
| `frontend-app:[locale]/forgot-password/page.tsx:127` | Le bouton de soumission est désactivé et porte aria-busy pendant loading, et affiche un Spinner avec le libellé common.spinner.loading. | [#161671a13789cc97-7] |
| `frontend-app:[locale]/forgot-password/page.tsx:147` | Une page d'auth se termine par AppFooter compact, après AuthSplitLayout. | [#edfa6e77964e4b6c-1] |
| `frontend-app:[locale]/login/page.tsx:28` | Une page de route déclare params typé Promise<{ locale: string }> dans sa signature. | [#f4a196fc94aea5ef-4] |
| `frontend-app:[locale]/login/page.tsx:29` | Les pages d'auth appellent useTranslations() sans namespace et utilisent des clés complètes du type common.login.*. | [#f4a196fc94aea5ef-1] |
| `frontend-app:[locale]/login/page.tsx:31` | La page de connexion récupère login, loading et user depuis le hook useAuth. | [#f4a196fc94aea5ef-2] |
| `frontend-app:[locale]/login/page.tsx:34` | La page déballe params avec use(params) pour lire locale. | [#2e92517bcee25d58-1] |
| `frontend-app:[locale]/login/page.tsx:46` | Un useEffect redirige vers le tableau de bord préfixé par la locale via router.replace dès que user est renseigné. | [#02a2468c5b5164c5-1] |
| `frontend-app:[locale]/login/page.tsx:55` | Les erreurs de connexion sont classées avec axios.isAxiosError. Le statut 401 donne le message invalidCredentials, le 429 passe par rateLimitMessage, et les autres erreurs prennent le message generic. | [#4169eeab8b96e08e-1] |
| `frontend-app:[locale]/login/page.tsx:136` | Pendant loading, le bouton de connexion affiche un Spinner avec le libellé common.spinner.loading suivi de common.login.loading. | [#f4a196fc94aea5ef-3] |
| `frontend-app:[locale]/login/page.tsx:169` | La page de connexion se termine par AppFooter compact, après AuthSplitLayout, comme les autres pages d'auth. | [#e5cb4df3a123cfaa-1] |
| `frontend-app:[locale]/rate-limit-generic.test.tsx:19-21` | Les tests mockent les hooks par vi.mock, avec une fabrique qui renvoie uniquement les membres utilisés par le composant, ici register et loading de useAuth. | [#397bed2405b1024a-1] |
| `frontend-app:[locale]/register/page.tsx:23` | Le schéma Zod du formulaire d'inscription vient de lib/schemas/auth sous forme de fabrique createRegisterFormSchema(t). | [#4024332fd25367fe-1] |
| `frontend-app:[locale]/register/page.tsx:30` | Les libellés passent par useTranslations() sans namespace, avec des clés complètes du type register.form.email ou common.register.errors.generic. | [#56dfc456ee1b1204-2] |
| `frontend-app:[locale]/register/page.tsx:36` | Une page de cette couche déclare params comme Promise et le déballe avec use(params) avant de lire locale. | [#56dfc456ee1b1204-1] |
| `frontend-app:[locale]/register/page.tsx:39` | Un formulaire utilise useForm avec zodResolver appliqué à un schéma fabriqué par createRegisterFormSchema(t) et des defaultValues explicites. | [#608c8c1c9eab8f9d-1] |
| `frontend-app:[locale]/register/page.tsx:56` | Une AxiosError de statut 409 est rattachée au champ username via form.setError, et les autres erreurs vont dans un état serverError affiché avec la clé common.register.errors.generic. | [#4928ecc974e583ab-1] |
| `frontend-app:[locale]/register/page.tsx:70` | Les pages d'authentification encadrent le formulaire par AuthCornerControls et AuthSplitLayout, avec AppFooter en pied de page. | [#56dfc456ee1b1204-3] |
| `frontend-app:[locale]/register/page.tsx:92` | Chaque champ est un FormField avec FormItem, FormLabel, FormControl et FormMessage, et l'Input porte un data-testid au format register-champ. | [#9350794b3935d39b-1] |
| `frontend-app:[locale]/register/page.tsx:116` | Les Input de champ reçoivent la classe bg-surface-2 border-rule-emphasis après le spread de field. | [#5ca47f702b9a49e6-1] |
| `frontend-app:[locale]/register/page.tsx:190` | Les erreurs serveur sont un p avec role alert et data-testid register-error, et le succès est un p avec role status et data-testid register-success. | [#56dfc456ee1b1204-4] |
| `frontend-app:[locale]/register/page.tsx:216` | Pendant loading, le Spinner reçoit son label de la clé common.spinner.loading, suivi du libellé de soumission en cours. | [#c7eaaa79da3b4592-1] |
| `frontend-app:[locale]/register/page.tsx:229` | Les liens internes de la page s'écrivent avec un template /${locale}/chemin, où la locale vient de use(params). | [#a21a50d5ce1127d0-1] |
| `frontend-app:[locale]/reset-password/page.tsx:23` | Les schémas Zod de formulaire viennent de lib/schemas/auth sous forme de fabrique createXxxSchema(t). | [#222d09049eab3376-1] |
| `frontend-app:[locale]/reset-password/page.tsx:55` | Les erreurs de réinitialisation sont classées avec axios.isAxiosError. Le statut 400 donne invalidToken, le 429 passe par rateLimitMessage avec la clé generic de la page, et les autres erreurs prennent generic. | [#957bbf1741462453-1] |
| `frontend-app:[locale]/reset-password/page.tsx:175` | La page déballe `params` avec `use(params)` pour obtenir la locale de la route. | [#c495f9f9d21e13f0-2] |
| `frontend-app:[locale]/reset-password/page.tsx:195` | La page enveloppe le sous-composant ResetPasswordForm, qui lit useSearchParams, dans un Suspense dont le fallback est un Spinner. | [#c495f9f9d21e13f0-1] |
| `frontend-app:[locale]/reset-password/page.tsx:207` | La page de réinitialisation se termine par AppFooter compact, après AuthSplitLayout. | [#86fdb322799efcbe-1] |
| `frontend-app:[locale]/terms/page.tsx:15-33` | Les pages légales sont des Server Components async qui attendent params, puis lisent les traductions avec getTranslations de next-intl/server dans le namespace legal. | [#726b54dc4ad6fa36-1] |
| `frontend-app:[locale]/terms/page.tsx:42-48` | Un lien retour enveloppe un Button ghost via Link avec passHref, et son libellé est lu dans le namespace common sous navigation.back. | [#7a147aa22152dae4-1] |
| `frontend-app:[locale]/terms/page.tsx:76-175` | Chaque section légale est un élément section avec un id d'ancre, la classe scroll-mt-24, un h2 en break-words hyphens-auto, et les sections sont séparées par hr border-rule. | [#726b54dc4ad6fa36-2] |
| `frontend-app:[locale]/terms/page.tsx:181-189` | La date de mise à jour est rendue dans un élément time dont dateTime reprend la constante LEGAL_LAST_UPDATED_ISO, le libellé passant par formatLegalDate(locale). | [#83a94578df601c12-1] |
| `frontend-app:fonts.ts:15-21` | Les polices sont déclarées avec next/font/google, sous forme de constante exportée, avec un sous-ensemble latin, display swap et une propriété variable CSS nommée. | [#4694f836fb39a2fa-1] |
| `frontend-app:fonts.ts:31` | Les variables de police sont regroupées dans une chaîne exportée unique, à poser sur la balise html. | [#caf354edf4dd81d3-1] |
| `frontend-app:fonts.ts:57-65` | La variable --font-ui est dérivée une seule fois dans ce module, sous forme de constantes FONT_UI_VARIABLE et FONT_UI_VALUE et d'un objet de style exporté fontUiStyle typé CSSProperties. | [#0a42282bf039e763-1] |
| `frontend-app:global-error.test.tsx:11` | Dans les tests Vitest, la feuille globals.css est neutralisée par vi.mock avec un module vide, pour éviter le bruit de parsing CSS sur stderr. | [#e4e73302877cbf54-1] |
| `frontend-app:global-error.tsx:1-3` | Le composant de racine de remplacement commence par la directive use client et importe explicitement la feuille globals.css, car aucun layout ne la monte au-dessus. | [#a9a3bfc89eae1e73-1] |
| `frontend-app:global-error.tsx:66-96` | Les messages sont inlinés dans une constante typée Record par code de locale, avec un type GlobalErrorMessages, faute de provider next-intl sur ce document. | [#35eb2e637ab761d4-1] |
| `frontend-app:global-error.tsx:98-102` | La locale est lue depuis le premier segment de window.location.pathname, avec retour à DEFAULT_LOCALE hors navigateur ou si le segment n'est pas supporté. | [#eb3039b22898acac-1] |
| `frontend-app:global-error.tsx:104-117` | Commentaire : Une erreur de boundary est journalisée dans un useEffect dépendant de error, avec une directive eslint-disable-next-line no-restricted-syntax accompagnée de la justification. | [#a9a3bfc89eae1e73-2] |
| `frontend-app:global-error.tsx:126-127` | L'écran d'erreur est rendu avec le composant partagé StateScreen, un testId explicite et un code HTTP passé en prop. | [#98e5a657613e5a5b-1] |
| `frontend-app:global-error.tsx:149-153` | La référence d'incident (error.digest) est affichée via le composant partagé IncidentReference, avec un libellé localisé et un testId. | [#a62fda43c05ab05d-2] |
| `frontend-app:global-not-found-screen.tsx:91-95` | Javadoc : Les messages de 404 sont des copies typées Record<Locale, NotFoundMessages> de notFound.* de errors.json, à resynchroniser à la main en cas de changement. | [#da27a7b668cd53e5-1] |
| `frontend-app:global-not-found-screen.tsx:146-150` | Javadoc : Sur ces documents racine sans providers, les appels réseau utilisent fetch direct avec credentials include, et non apiClient ni authService, pour éviter d'importer leurs dépendances. | [#34d67ae242ff007c-1] |
| `frontend-app:global-not-found-screen.tsx:155-159` | L'URL d'API est composée à partir de process.env.NEXT_PUBLIC_API_URL, avec suppression des slashs finaux, et retombe sur un chemin relatif /auth/me si la variable est absente. | [#656fc96513b88fc6-1] |
| `frontend-app:global-not-found-screen.tsx:164-179` | La sonde de session est lancée dans un useEffect avec un AbortController, annulé au démontage, et les erreurs sont avalées par un catch vide. | [#80cd31550d140647-1] |
| `frontend-app:global-not-found-screen.tsx:167-172` | Commentaire : Une réponse non ok a son corps annulé par res.body?.cancel() avant retour, pour que la requête soit considérée comme terminée par le navigateur. | [#80cd31550d140647-2] |
| `frontend-app:global-not-found-screen.tsx:184-186` | La locale n'est lue depuis l'URL qu'après hydratation, via le hook useHydrated, le rendu prérendu utilisant DEFAULT_LOCALE. | [#f61a1c6de3075432-2] |
| `frontend-app:global-not-found-screen.tsx:202-205` | Les placeholders ICU comme {week} sont substitués à la main par String.replace dans la prop formatWeek, faute de formateur next-intl sur ce document. | [#dc25882da52b7bc9-1] |
| `frontend-app:global-not-found-screen.tsx:210-216` | Commentaire : Les liens de ce document sont des balises a et non des Link, car une navigation client repartirait d'un arbre sans providers. | [#5ea3a89d38aab0d1-1] |
| `frontend-app:global-not-found.tsx:57-63` | La route 404 non matchée exporte metadata depuis un Server Component parent, qui rend uniquement le composant client GlobalNotFoundScreen. | [#46f33cf1a8b53c3e-1] |
| `frontend-app:layout.tsx:28-31` | Le layout racine exporte un objet metadata littéral, que Next agrège pour le head quel que soit le layout qui porte le html. | [#fe8ef626f0c0e295-1] |
| `frontend-app:layout.tsx:33-35` | Le layout racine est transparent : il prend children en props typées ReactNode et les renvoie tels quels, sans balise html ni body. | [#3da9c19469b4af1b-1] |
| `frontend-app:page.tsx:6-8` | La page racine de l'application redirige côté serveur vers la racine de locale /fr, via redirect de next/navigation appelé dans le corps du composant par défaut. | [#40791f61e3c318fa-1] |
