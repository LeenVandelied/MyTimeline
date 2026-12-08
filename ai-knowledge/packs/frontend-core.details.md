# Annexe : frontend-core (partie 1/2)

## Index des fichiers {#files-index}

| Fichier | Faits | Sortes |
|---|---|---|
| `frontend:components/products/CategoriesView.tsx` | 20 | convention 19, suspicious 1 |
| `frontend:i18n/locale-orphans.test.ts` | 20 | convention 11, test_case 5, suspicious 3 |
| `frontend:styles/__tests__/breakpoints.test.ts` | 20 | convention 10, test_case 6, other 2 |
| `frontend:components/timeline/lib.ts` | 19 | convention 18, suspicious 1 |
| `frontend:components/timeline/useTimelineViewport.ts` | 17 | convention 15, config 1, suspicious 1 |
| `frontend:components/timeline/TimelineMobilePortrait.tsx` | 15 | convention 15 |
| `frontend:components/products/ArchivedProductsView.test.tsx` | 14 | convention 13, suspicious 1 |
| `frontend:contexts/AuthContext.tsx` | 14 | convention 14 |
| `frontend:services/apiClient.ts` | 14 | convention 12, config 1, other 1 |
| `frontend:components/products/ArchivedProductsView.tsx` | 12 | convention 12 |
| `frontend:types/event.ts` | 12 | convention 10, suspicious 2 |
| `frontend:components/dashboard/densityOccurrences.recurringDuration.test.ts` | 11 | test_case 6, convention 4, other 1 |
| `frontend:components/timeline/EventPill.tsx` | 11 | convention 10, suspicious 1 |
| `frontend:components/timeline/TimelineView.zoom-cache.test.tsx` | 11 | test_case 11 |
| `frontend:components/timeline/zoom.ts` | 11 | convention 11 |
| `frontend:components/dashboard/dashboard-components.test.tsx` | 9 | test_case 5, convention 4 |
| `frontend:components/dashboard/densityOccurrences.ts` | 9 | convention 8, suspicious 1 |
| `frontend:components/timeline/TimelineView.fit-shortcut.test.tsx` | 9 | test_case 9 |
| `frontend:hooks/useAssignProductCategory.ts` | 9 | convention 8, suspicious 1 |
| `frontend:types/api-error.ts` | 9 | convention 8, suspicious 1 |
| `frontend:utils/time-utils.ts` | 9 | convention 8, suspicious 1 |
| `frontend:__tests__/i18n-key-parity.test.ts` | 8 | other 3, test_case 3, convention 2 |
| `frontend:__tests__/i18n-namespaces.test.ts` | 8 | convention 4, test_case 3, other 1 |
| `frontend:__tests__/support/mediaQuerySource.ts` | 8 | convention 7, other 1 |
| `frontend:components/timeline/TimelineMobileLandscape.tsx` | 8 | convention 7, suspicious 1 |
| `frontend:hooks/useArchivedProductDetail.ts` | 8 | convention 8 |
| `frontend:__tests__/ds-type-scale.test.ts` | 7 | convention 4, test_case 2, suspicious 1 |
| `frontend:components/dashboard/GreetingHeader.tsx` | 7 | convention 7 |
| `frontend:components/products/ArchivedProductsView.filter.test.tsx` | 7 | test_case 7 |
| `frontend:services/eventService.ts` | 7 | convention 4, suspicious 2, other 1 |
| `frontend:__tests__/console-error-guard.test.ts` | 6 | convention 4, test_case 2 |
| `frontend:components/shared/DeleteConfirmDialog.tsx` | 6 | convention 5, suspicious 1 |
| `frontend:components/timeline/virtualization.ts` | 6 | convention 6 |
| `frontend:contexts/AuthContext.test.tsx` | 6 | test_case 6 |
| `frontend:hooks/useThemeChoice.ts` | 6 | convention 6 |
| `frontend:services/authService.ts` | 6 | convention 5, suspicious 1 |
| `frontend:services/exportService.ts` | 6 | convention 6 |
| `frontend:__tests__/e2e-local-warmup-config.test.ts` | 5 | convention 5 |
| `frontend:__tests__/seed-cleanup-outcome.test.ts` | 5 | test_case 4, other 1 |
| `frontend:__tests__/support/visualViewport.ts` | 5 | convention 4, other 1 |
| `frontend:components/timeline/TimelineResponsive.tsx` | 5 | convention 5 |
| `frontend:components/timeline/useFocusTrap.ts` | 5 | convention 5 |
| `frontend:contexts/NetworkStatusContext.test.tsx` | 5 | test_case 5 |
| `frontend:hooks/useArchivedProductDetail.test.tsx` | 5 | test_case 5 |
| `frontend:hooks/useAssignProductCategory.test.tsx` | 5 | test_case 5 |
| `frontend:hooks/useExportFlow.ts` | 5 | convention 5 |
| `frontend:services/inlineErrorHandling.ts` | 5 | convention 5 |
| `frontend:styles/__tests__/eyebrow-consumers.test.tsx` | 5 | test_case 3, convention 2 |
| `frontend:styles/__tests__/landing-palette.test.ts` | 5 | convention 3, test_case 2 |
| `frontend:styles/__tests__/nav-label-class.test.ts` | 5 | convention 2, test_case 2, suspicious 1 |
| `frontend:styles/__tests__/storybook-font-shell.test.ts` | 5 | test_case 3, convention 2 |
| `frontend:__tests__/e2e-navigation-budget-guard.test.ts` | 4 | convention 3, test_case 1 |
| `frontend:__tests__/i18n-request-config.test.ts` | 4 | convention 2, test_case 2 |
| `frontend:components/auth/AuthSplitLayout.test.tsx` | 4 | test_case 3, convention 1 |
| `frontend:components/dashboard/DensityRibbon.tsx` | 4 | convention 3, other 1 |
| `frontend:contexts/AuthContext.themeSaveToast.test.tsx` | 4 | test_case 3, other 1 |
| `frontend:contexts/NetworkStatusContext.tsx` | 4 | convention 4 |
| `frontend:contexts/QueryProvider.tsx` | 4 | config 2, convention 2 |
| `frontend:hooks/useArchiveProduct.ts` | 4 | convention 4 |
| `frontend:hooks/useDensity.ts` | 4 | convention 4 |
| `frontend:i18n/locales.ts` | 4 | convention 4 |
| `frontend:services/apiErrorMessages.ts` | 4 | convention 4 |
| `frontend:services/productService.ts` | 4 | convention 4 |
| `frontend:styles/__tests__/i18n-intl-classes.test.ts` | 4 | test_case 2, convention 1, suspicious 1 |
| `frontend:__tests__/e2e-dev-warmup-scope.test.ts` | 3 | convention 2, test_case 1 |
| `frontend:__tests__/seed-cleanup-recorder.test.ts` | 3 | test_case 2, other 1 |
| `frontend:components/landing/FooterSection.test.tsx` | 3 | test_case 2, convention 1 |
| `frontend:components/layout/CreateEventContext.tsx` | 3 | convention 3 |
| `frontend:components/shared/LoadingSkeleton.test.tsx` | 3 | test_case 2, convention 1 |
| `frontend:hooks/useCreateCategory.ts` | 3 | convention 3 |
| `frontend:hooks/useMediaQuery.ts` | 3 | convention 3 |
| `frontend:hooks/useProductsWithEvents.test.tsx` | 3 | test_case 3 |
| `frontend:hooks/useRecurrencePreview.ts` | 3 | convention 3 |
| `frontend:hooks/useRestoreProduct.test.tsx` | 3 | test_case 3 |
| `frontend:hooks/useRestoreProduct.ts` | 3 | convention 3 |
| `frontend:hooks/useSectionAnimation.ts` | 3 | convention 3 |
| `frontend:hooks/useSettings.ts` | 3 | convention 2, suspicious 1 |
| `frontend:i18n/key-parity.ts` | 3 | convention 2, other 1 |
| `frontend:services/authService.test.ts` | 3 | test_case 3 |
| `frontend:services/networkStatus.ts` | 3 | convention 3 |
| `frontend:services/productService.test.ts` | 3 | test_case 3 |
| `frontend:styles/__tests__/container-xs-neutralised.test.ts` | 3 | test_case 3 |
| `frontend:styles/__tests__/ink-faint-non-text.test.ts` | 3 | convention 2, test_case 1 |
| `frontend:types/category.ts` | 3 | convention 2, other 1 |
| `frontend:types/event.test.ts` | 3 | test_case 3 |
| `frontend:types/product.ts` | 3 | convention 3 |
| `frontend:__tests__/smoke.test.tsx` | 2 | convention 1, suspicious 1 |
| `frontend:components/dashboard/WeekAgenda.tsx` | 2 | convention 2 |
| `frontend:components/dashboard/kpis.ts` | 2 | convention 2 |
| `frontend:components/events/EventPreviewTimeline.tsx` | 2 | convention 2 |
| `frontend:components/landing/CtaSection.test.tsx` | 2 | test_case 2 |
| `frontend:components/landing/CtaSection.tsx` | 2 | convention 2 |
| `frontend:components/settings/mobile/SettingsIndex.test.tsx` | 2 | test_case 2 |
| `frontend:components/timeline/EventDrawer.tsx` | 2 | convention 2 |
| `frontend:components/timeline/useTimelineMobileSelection.ts` | 2 | convention 1, other 1 |
| `frontend:hooks/useCategories.ts` | 2 | convention 2 |
| `frontend:hooks/useCreateProduct.ts` | 2 | convention 2 |
| `frontend:hooks/useDeleteCategory.ts` | 2 | convention 2 |
| `frontend:hooks/useProductsWithEvents.ts` | 2 | convention 2 |
| `frontend:hooks/useReturnFocus.ts` | 2 | convention 2 |
| `frontend:hooks/useSessionManager.test.tsx` | 2 | test_case 2 |
| `frontend:hooks/useSessionManager.ts` | 2 | convention 2 |
| `frontend:hooks/useSetEventArchived.ts` | 2 | convention 1, suspicious 1 |
| `frontend:hooks/useUpdateProduct.test.tsx` | 2 | suspicious 1, test_case 1 |
| `frontend:i18n/locales.test.ts` | 2 | convention 1, test_case 1 |
| `frontend:services/ApiErrorTranslatorBridge.intl.test.tsx` | 2 | test_case 2 |
| `frontend:services/ApiErrorTranslatorBridge.tsx` | 2 | convention 2 |
| `frontend:services/exportService.test.ts` | 2 | suspicious 1, test_case 1 |
| `frontend:services/sessionService.ts` | 2 | convention 2 |
| `frontend:services/userService.test.ts` | 2 | test_case 2 |
| `frontend:styles/__tests__/i18n-date-long-declarations.test.ts` | 2 | test_case 2 |
| `frontend:styles/viewport-variants.ts` | 2 | convention 2 |
| `frontend:types/settings.ts` | 2 | convention 2 |
| `frontend:types/user.ts` | 2 | convention 1, suspicious 1 |
| `frontend:components/auth/AuthIdealDayTimeline.test.tsx` | 1 | test_case 1 |
| `frontend:components/auth/auth-quote.i18n.test.ts` | 1 | test_case 1 |
| `frontend:components/products/isPastEvent.ts` | 1 | convention 1 |
| `frontend:components/settings/touchTarget.ts` | 1 | convention 1 |
| `frontend:hooks/useArchivedProducts.ts` | 1 | convention 1 |
| `frontend:hooks/useAuth.ts` | 1 | convention 1 |
| `frontend:hooks/useCurrentUser.ts` | 1 | convention 1 |
| `frontend:hooks/useUpdateProduct.ts` | 1 | convention 1 |
| `frontend:types/auth.ts` | 1 | convention 1 |
| `frontend:types/product.test.ts` | 1 | test_case 1 |
| `frontend:types/user.test.ts` | 1 | test_case 1 |

## Lignes rétrogradées {#t-demoted_lines}

| Section | Ligne | Motif |
|---|---|---|
| rules | - Le thème s'écrit par le seul point setThemeChoice, qui appelle setTheme puis le persisteur injecté, et useApplyAccountTheme est réservé à AuthProvider [#b32f2fc5b7361648-1] [#55a1b5b35827b5d5-1] [#3048fb34681746ef-1]. | framework |
| rules | - Les couleurs de statut et de fond passent par des variables CSS de tokens, jamais en dur [#9bbd454190ee993b-1] [#fba4633617d5975f-1]. | framework |
| rules | - Les requêtes ont par défaut staleTime 30 s, gcTime 5 min, pas de refetch au focus et un seul retry, voir `frontend:contexts/QueryProvider.tsx:26-33` [#57f9dbca2e609908-1]. | framework |
| rules | - Les clés de cache viennent de la fabrique queryKeys, et le QueryClient est créé une seule fois par useState paresseux [#b74b5ae3b5d7b964-2] [#6a740351cac23fc7-4] [#6bb76eee3fee0bd9-2]. | framework |
| rules | - Une requête dépendant de l'utilisateur est désactivée par enabled tant que userId manque, et la fiche archivée exige en plus un UUID valide [#475836769764d23d-1] [#d3bf888bc230900f-1] [#6a740351cac23fc7-6]. | framework |
| rules | - Les mutations s'écrivent en forme objet TanStack Query v5 avec types génériques explicites, les services axios restant la couche de transport [#6444084be90fe31a-2] [#d11a1393e21ef55a-2] [#edf5993ca3440446-3] [#d3bf888bc230900f-2]. | framework |
| rules | - Les codes métier viennent de api-error, le 409 de suppression de catégorie se distingue par apiErrorCodeOf contre CATEGORY_IN_USE, et chaque statut devient un message inline sous errors avec errors.generic en repli [#12fa02c880153274-1] [#9c1ed833927587e2-2] [#9c1ed833927587e2-3]. | framework |
| rules | - Après succès, une mutation invalide par préfixe les listes touchées, par exemple products.all et categories.all [#6444084be90fe31a-3] [#36a903a593206682-1] [#e9c670ebdfda0644-1] [#ad6a52eb8fcc1a24-1]. | framework |
| rules | - La mise à jour optimiste annule les requêtes, prend un instantané, restaure dans onError et invalide dans onSettled, voir `frontend:hooks/useAssignProductCategory.ts:44-93` [#6a14cfdb9ad482b4-1] [#8792a8bb111b46db-1] [#039126d0cb7fd1b4-1]. | framework |
| rules | - Le polling d'export s'arrête sur COMPLETED ou FAILED, sinon repart toutes les 4 s [#ee885d22ba15ca33-2] [#ed9b1d59ca2728a9-1]. | framework |
| rules | - useAuth lève une erreur hors AuthProvider, alors que le contexte réseau a une valeur par défaut fail-open sans garde [#f5fbb7ad9178a368-1] [#eea9101b867d8ce5-1]. | framework |
| rules | - Tout changement de user passe par commitUser, qui met à jour le ref et le state ensemble [#b1e27c2cc2aad1cc-1] [#b1e27c2cc2aad1cc-2]. | framework |
| rules | - Les écritures asynchrones sont numérotées par un compteur, seule la réponse du dernier appel est recopiée, après contrôle de l'identifiant du user courant [#4a8f5cc5f6dbd604-1]. | framework |
| rules | - Un hook dépendant du navigateur renvoie une valeur sûre avant l'hydratation (false pour useMediaQuery, DEFAULT_DENSITY pour useDensity) et protège localStorage par try/catch [#fde12194f4bd5717-1] [#ba005718baeaff6c-1] [#079354f747ef4c65-1] [#37d909bf39856aa5-1]. | framework |
| rules | - Le piège à focus lit le dernier onEscape par ref, ignore Escape si defaultPrevented et restaure le focus précédent au nettoyage [#a7643996dcc58e88-2] [#a7643996dcc58e88-3] [#a7643996dcc58e88-4] [#4c7b4f3a8f592b73-1]. | framework |
| rules | - La conversion formulaire vers payload passe par toEventCreationPayload, seul endroit des renommages de champs, voir `frontend:types/event.ts:436-439` [#e1f61a0325088578-1]. | framework |
| rules | - Un schéma de formulaire traduit est une fabrique qui reçoit t, un seul builder servant les versions brute et i18n [#dc66ca8a8c68863e-1] [#04a7111d53ad84bd-1] [#175f8623ec27e05a-1]. | framework |
| rules | - Les jours se calculent en calendrier local, la semaine commence le lundi, et l'écart en jours arrondit la différence de millisecondes [#13158b9b0364ad7c-1] [#eb6cae0c8c5c00ad-1] [#cad2170f51fa3218-1] [#1b5bcc93b5259271-1]. | framework |
| rules | - L'encre d'un libellé se calcule sur la couleur rendue (grisée si archivé), contrôlée contre WCAG_AA_NORMAL [#9c6a83fbe05b2548-1] [#6cfa1868602b9944-1] [#c33919bf7624456f-1]. | framework |
| rules | - Une classe du design system n'est pas combinée avec des utilitaires text-* ou tracking-* sur le même élément, et un titre sur fond accent prend text-accent-ink [#0a66016217483edc-5] [#ff5f7573cfcba6f5-1]. | framework |
| rules | - Un plugin Tailwind importe ses seuils par chemin relatif, sans alias @/, voir `frontend:styles/viewport-variants.ts:4` [#3f6fc618033e98fc-1] [#ab107f09dec18486-1]. | framework |
| rules | - Les requêtes de largeur TS n'acceptent qu'un identifiant BREAKPOINT_<PALIER>_PX importé, sans nombre en dur [#6d00979aae0cc5e8-1] [#cc9fd77cb60351a8-1] [#e0e1c53fd380d8df-1]. | framework |
| rules | - Les gardes statiques lisent les sources sans les exécuter, retirent les commentaires avant balayage et listent leurs exceptions dans un Set commenté [#6d5db99dfc9a9f3b-1] [#8a81048d26d0f4bc-1] [#6bf3356182d30030-1] [#f5e1f4afc9b16364-1]. | framework |
| rules | - Un hook de mutation reçoit HANDLES_FORBIDDEN_INLINE quand la vue affiche elle-même le 403, ce qui retire la requête du toast global, voir `frontend:components/products/CategoriesView.tsx:66-76` [#a7515a44b42279f2-1]. | framework |
| rules | - Une vue lit ses données par des hooks du dossier hooks et jamais par un appel direct à un service [#efc344d7aa330e5f-1]. | framework |
| rules | - Une vue lit ses libellés par useTranslations sur un namespace de feature, puis appelle t avec une clé relative [#c296472642956d2a-1]. | framework |
| rules | - Les imports passent par l'alias @/, avec la directive use client en tête d'un composant client, et les modules du même dossier timeline s'importent en relatif [#a5d75451d6216285-1] [#edf99a1c55fc464d-1]. | framework |
| rules | - Un composant est exporté en nommé puis aussi en default en fin de fichier, avec une interface de props exportée [#a5d75451d6216285-2] [#a5d75451d6216285-3] [#edf99a1c55fc464d-4] [#b2d0aa0eb227a70d-1]. | framework |
| rules | - Un composant de frise se déclare en const typé React.FC, et ses props optionnelles ont des valeurs par défaut dans la déstructuration, voir `frontend:components/timeline/EventPill.tsx:71-82` [#edf99a1c55fc464d-2]. | framework |
| rules | - La date de référence d'un calcul est injectée par une prop optionnelle (today) avec repli sur new Date(), et un verdict déjà calculé peut arriver par la prop past [#dd96f50d488b5db6-1]. | framework |
| rules | - Le chargement d'une liste passe par LoadingSkeleton, l'erreur locale par un paragraphe role alert, et l'état vide par EmptyState avec une prop action, chacun avec un testId [#a440b01ec68fdf9b-1] [#bab4311de431b231-1] [#c48926c08f7e1287-1]. | framework |
| rules | - Les data-testid d'items suivent le motif préfixe de vue, nom de l'élément, puis identifiant de l'item [#a6a4af07c4cb9fe5-1]. | framework |
| rules | - Les cibles tactiles utilisent TOUCH_TARGET_BUTTON pour les boutons et TOUCH_TARGET_HITBOX combiné par cn pour les petites icônes [#80480e35b32dc805-1] [#ee34d4b3eb8ec2fc-1]. | framework |
| rules | - Une carte cliquable en div role button ignore les événements venus d'un enfant, réagit à Enter et Espace, arrête la propagation du clic de ses contrôles imbriqués et y place un select natif plutôt qu'un Radix Select à cause du portail, voir `frontend:components/products/CategoriesView.tsx:244-256` [#8de10809ff0c7a24-1] [#20905ddee7ec33df-1] [#0adabb17a80b5e36-1]. | framework |
| rules | - Un drawer d'édition réutilisé reçoit une key égale à l'identifiant de l'élément, et la suppression passe par DeleteConfirmDialog dont onConfirm relance l'erreur de mutateAsync [#64587ac779dd28b3-1] [#9b22e1f1909641d4-1]. | framework |
| rules | - La couleur du texte sur une couleur de catégorie vient de contrastInk et celle d'une pastille de frise de eventInkColor, posée dans une variable CSS de l'attribut style [#f9a1501717b4402f-1] [#36597638e4421a19-1]. | framework |
| rules | - Les classes conditionnelles s'écrivent avec cn, et un titre répété à l'extérieur d'une pastille reçoit aria-hidden seulement dans ce cas [#1d07d38ac4cbed8a-1] [#18900e33d2be201d-1]. | framework |
| rules | - Une pastille de frise est un button natif dont tabIndex, onKeyDown, data-evt-nav et pillRef sont pilotés par le parent pour le roving tabindex [#edf99a1c55fc464d-3]. | framework |
| rules | - Un test de composant mocke next-intl pour renvoyer la clé sous la forme namespace.key et fixe la date par une constante passée en prop now, voir `frontend:components/dashboard/dashboard-components.test.tsx:16-22` [#906542001f6cb2fb-1] [#534ac6f3ca84f4e8-1]. | framework |
| rules | - Les données de test viennent de fabriques fléchées typées, avec des valeurs par défaut et un objet overrides de type Partial fusionné après [#a2f2e0aed38dcada-1] [#c53d2e336fc0ddb7-1]. | framework |
| rules | - Un composant type ses props par une interface <Composant>Props, se déclare en export const React.FC et est réexporté par défaut en fin de fichier [#52693afe876aa3f7-1] [#d85fac870ff28d14-2] [#d85fac870ff28d14-3]. | framework |
| rules | - Les hooks d'état d'un composant sont toujours appelés, puis la source est choisie par injectedX ?? ownX pour permettre l'injection depuis un parent, et les refs sont déstructurées de l'état avant le JSX [#c01e8acc80aad3e1-1] [#8a78b77a5c1cedaf-1]. | framework |
| rules | - Les classes CSS suivent la nomenclature BEM préfixée mt- par className, les classes conditionnelles passent par cn de '@/lib/utils' et les variables CSS par une clé calculée castée as string dans style [#59ea93c6df4d6aae-1] [#d15e7ba8f717c784-1] [#ca2855e299952508-1]. | framework |
| rules | - Les textes passent par const t = useTranslations() et des clés pointées à namespace, les icônes lucide-react portent aria-hidden, les boutons icône un aria-label traduit et le texte pour lecteurs d'écran un span sr-only [#dda6f6276678aa56-1] [#f3b25383393d2071-1] [#d5e5f7e7a031e1e9-1]. | framework |
| rules | - Les lignes d'une liste virtualisée portent role listitem avec aria-posinset et aria-setsize calculés sur le rang réel, et les éléments interactifs gardent un data-testid stable pour les tests E2E [#443f34d3d43fa8eb-1] [#77e0abb34c17a1ae-1]. | framework |
| rules | - Quand la largeur mesurée du conteneur de la frise est nulle, useTimelineViewport publie UNBOUNDED_BAND avec measurable à false et rend tous les éléments sans fenêtrage, voir `frontend:components/timeline/useTimelineViewport.ts:164-175` [#f7d7da7729a53a55-2]. | framework |
| rules | - Une bande n'est recalculée avec OVERSCAN_X_PX que si la fenêtre visible n'est plus couverte ou si force ou wasUnmeasurable est vrai, et le setState est ignoré quand bandes et métriques sont égales aux précédentes [#137954829b5b3d5f-1] [#bb9efe9086b3ab09-1] [#f7d7da7729a53a55-3]. | framework |
| rules | - Les événements de scroll sont écoutés sur window en capture et en passive, coalescés en une mesure par frame et retenus seulement si leur cible contient le conteneur de la frise, le cleanup annulant le rAF en attente [#dbfa531a97aa251f-1] [#777b11631300438a-1] [#027bd4c6e149b77c-1] [#14feda724e947bd1-1]. | framework |
| rules | - Le recalage différé attend RESYNC_SETTLE_MS (400 ms), est relancé à chaque appel après clearTimeout et annulé au démontage [#79e9bff6b56c8da3-1] [#8fe872292eea7c4a-1]. | framework |
| rules | - Le miroir d'état du hook est mis à jour dans un useLayoutEffect et non au rendu, et ensureVisible renvoie previous quand rien ne change [#449ade5979028c45-1] [#53ba1ee5a43a4f46-1]. | framework |
| rules | - Un test de composant mocke next-intl pour que useTranslations renvoie la clé préfixée de son namespace, et react-hot-toast avec success et error, ce qui permet d'asserter sur les clés [#40403067a0cc5404-1] [#33d5b815257333c2-1]. | framework |
| rules | - Un mock référencé dans une fabrique vi.mock se déclare avec vi.hoisted, et un hook se mocke par son alias '@/hooks/...' avec une fabrique qui délègue à un vi.fn de niveau module, voir `frontend:components/products/ArchivedProductsView.test.tsx:22-24` [#43a87001bcdb99d9-1] [#2b579ecabee40020-1]. | framework |
| rules | - Le describe réinitialise les mocks par vi.clearAllMocks dans un beforeEach, et un helper applique des surcharges partielles à l'état de requête simulé par défaut [#06b4599319c6a9a9-1] [#d4a4fae7daf296d7-1]. | framework |
| rules | - Les éléments se ciblent par data-testid au format products-archived-* via getByTestId, les interactions passent par userEvent.setup() avec await sur user.click, et les effets asynchrones par waitFor [#735b16e6e0073be7-1] [#db237a50e707d23f-1] [#dc14ba922681b723-1]. | framework |
| rules | - Pour tester un changement de props par état, un composant Harness local tient l'état avec useState et le transmet au composant testé [#71a410fb620506e1-1]. | framework |
| rules | - Un composant de vue est exporté en fonction nommée (ou typé React.FC), avec une interface de props exportée nommée NomProps, et aussi en export par défaut en fin de fichier, voir `frontend:components/products/ArchivedProductsView.tsx:45-49` [#a5d901377ceb2ab2-1] [#a5d901377ceb2ab2-7] [#67856327fe183f47-1]. | framework |
| rules | - Les textes passent par useTranslations, avec un namespace de clés dans ArchivedProductsView et sans namespace (clés en chemin complet) dans TimelineMobileLandscape, et les liens internes préfixent l'href avec la locale de useLocale [#6e70411b56256248-1] [#7199ee9d4ab2140f-1] [#a5d901377ceb2ab2-5]. | framework |
| rules | - Les données et mutations viennent de hooks métier dédiés qui reçoivent l'identifiant issu de useAuth, voir `frontend:components/products/ArchivedProductsView.tsx:56-57` [#3a4d3e74e275e47d-1]. | framework |
| rules | - Un gestionnaire de confirmation lève une erreur si la cible est absente, attend mutateAsync et n'affiche le toast de succès qu'après réussite, les erreurs restant gérées par le dialogue [#aaa6bcb93be7b86f-1] [#aaa6bcb93be7b86f-2]. | framework |
| rules | - Un composant reçoit son état et sa sélection par props optionnelles et retombe sur un hook local avec ?? sur chaque couple, voir `frontend:components/timeline/TimelineMobileLandscape.tsx:92-95` [#04e672237ca6c3ac-1]. | framework |
| rules | - Les styles utilisent les jetons sémantiques Tailwind plutôt que des couleurs brutes, composent les classes conditionnelles avec cn, et les boutons tactiles ajoutent TOUCH_TARGET_HITBOX [#a5d901377ceb2ab2-2] [#67856327fe183f47-4] [#a5d901377ceb2ab2-6]. | framework |
| rules | - Les icônes décoratives reçoivent aria-hidden à true, avec une taille par classe size-N ou par props size et strokeWidth pour lucide-react [#a5d901377ceb2ab2-3] [#67856327fe183f47-2]. | framework |
| rules | - Les chargements utilisent LoadingSkeleton et les états vides EmptyState, chacun avec un testId, et les éléments répétés portent un data-testid préfixe-suivi-de-l'id, voir `frontend:components/products/ArchivedProductsView.tsx:126-132` [#b8d8a027df6407b3-1] [#a5d901377ceb2ab2-4]. | framework |
| rules | - Les listes virtualisées exposent aria-posinset et aria-setsize calculés sur la fenêtre complète de la liste, voir `frontend:components/timeline/TimelineMobileLandscape.tsx:309-310` [#67856327fe183f47-3]. | framework |
| tests | - Les tests fixent que chaque garde par balayage de fichiers commence par un plancher sur le nombre de fichiers ou de clés lus, pour qu'un mauvais cwd ne rende pas le test vert [#31221e2b46abb172-1] [#9c4a0553fa3b8479-1] [#e2ec2c45cde31e9c-1] [#a4c0295be152f9c9-1]. | deducible |

## Faits suspects {#t-suspicious}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `frontend:__tests__/ds-type-scale.test.ts:62` | Le fichier signale que stripComments est une approximation lexicale : un // dans une chaîne est traité comme commentaire, ce qui peut produire un faux négatif. | [#ef46af165567e658-1] |
| `frontend:__tests__/smoke.test.tsx:4-7` | Le JSDoc indique que ce test de fumée doit être supprimé dès qu'un vrai test composant existe. | [#750e57b4d39a7168-1] |
| `frontend:components/dashboard/densityOccurrences.ts:18-20` | La documentation signale un écart volontaire avec la frise : la fin d'une durée est incluse ici et traitée comme exclue dans timeline/recurrence-marks.ts. | [#5f97f13eaf4db6b0-1] |
| `frontend:components/products/ArchivedProductsView.test.tsx:153` | Le titre de ce test est en anglais alors que les autres titres du fichier sont en français, écart à la convention de langue observée dans le lot. | [#0174cb6caf06d53f-1] |
| `frontend:components/products/CategoriesView.tsx:231` | Un TODO de performance indique qu'il faudrait virtualiser la liste au-delà de 50 éléments, sans que la virtualisation soit en place. | [#f2769b1a10c9e2db-1] |
| `frontend:components/shared/DeleteConfirmDialog.tsx:183-186` | Un commentaire lie le message 403 inline à l'option HANDLES_FORBIDDEN_INLINE : retirer ce message rendrait le dialogue muet sur un refus d'accès. | [#3dc1d62b86db7d75-1] |
| `frontend:components/timeline/EventPill.tsx:1` | Ce fichier importe React par défaut (import React from 'react'), alors que CategoriesView.tsx importe React en espace de noms (import * as React), ce qui est un écart de style entre fichiers du lot. | [#008598c025d425ae-1] |
| `frontend:components/timeline/TimelineMobileLandscape.tsx:104-108` | Un commentaire signale qu'il ne faut pas passer l'objet state entier en ref JSX, car react-hooks/refs traite alors tout l'objet comme une ref, d'où l'extraction de railRef et setScrollNode avant le JSX. | [#387b7a54c0d1c577-1] |
| `frontend:components/timeline/lib.ts:13-14` | Le type EventLabelStatus est dupliqué depuis zoom.ts pour éviter un cycle d'import, alors qu'un type identique EventStatus existe plus bas. | [#c4d8438d39caf588-1] |
| `frontend:components/timeline/useTimelineViewport.ts:283` | Un commentaire signale un piège : un recalage à la frame suivante lirait l'ancienne position de scroll animée, ce qui est pour cette raison évité au profit d'un délai. | [#82f0ddd872ef5ba2-1] |
| `frontend:hooks/useAssignProductCategory.ts:21-23` | Le JSDoc indique que le retour à l'instantané n'est sûr que sans envoi concurrent, la vue devant désactiver les choix pendant isPending. | [#8a7182f59b74f427-1] |
| `frontend:hooks/useSetEventArchived.ts:50` | Le hook expose aussi un export par défaut en plus de l'export nommé, alors que les autres hooks du lot n'exportent que des fonctions nommées. | [#4e4584fb79103749-1] |
| `frontend:hooks/useSettings.ts:29-36` | Un commentaire signale que l'invalidation de la clé auth.me ne resynchronise pas AuthContext, car AuthContext ne relit pas cette clé. | [#5d52ca0e74653b11-1] |
| `frontend:hooks/useUpdateProduct.test.tsx:65-67` | Un commentaire indique que le rejet d'une mutation TanStack v5 n'est pas testé en isolation, à cause d'une unhandled rejection dans jsdom, et que la propagation est couverte par un test de bout en bout. | [#46d70f075e3f275e-1] |
| `frontend:i18n/locale-orphans.test.ts:25-30` | Le commentaire du fichier signale que le test ne voit pas les littéraux construits à la volée ni les clés définies dans un fichier et lues dans un autre. | [#2a146d3f8766044d-1] |
| `frontend:i18n/locale-orphans.test.ts:36` | Le test redéclare la liste des langues au lieu d'importer SUPPORTED_LOCALES de locales.ts, alors que locales.ts se présente comme source de vérité unique des locales. | [#2619b9fadd533bab-1] |
| `frontend:i18n/locale-orphans.test.ts:270-282` | Le test redéclare sa propre fonction flatten, qui aplatit les namespaces en chemins complets, au lieu de réutiliser flattenKeys de key-parity.ts. | [#f4fbafa5c7a12958-1] |
| `frontend:services/authService.ts:32-36` | registerUser fait return apiClient.post sans await à l'intérieur du try, si bien que le try/catch ne capture pas un rejet asynchrone, à la différence de login et getUserProfile qui utilisent await. | [#9444328f3c65b8bc-1] |
| `frontend:services/eventService.ts:54` | createEvent renvoie response.data sans parse Zod, contrairement à previewRecurrence et getArchivedProductDetail qui valident leur réponse. | [#3d145358e8989a38-1] |
| `frontend:services/eventService.ts:80` | Les messages console.error de eventService sont en anglais dans updateEventColor et updateEvent, et en français dans les autres fonctions du fichier. | [#d9495e70bdb7be7f-1] |
| `frontend:services/exportService.test.ts:12` | Les tests mockent apiClient par chemin relatif './apiClient', alors qu'authService.test et userService.test le mockent par alias '@/services/apiClient'. | [#5f19d1e9416bc5ba-1] |
| `frontend:styles/__tests__/breakpoints.test.ts:43-56` | Le balayage lexical ne lit pas les fichiers `.js`, `.jsx` et `.scss`, et ne reconnaît pas les littéraux regex ni les apostrophes du texte JSX. | [#4d7231b87df11baa-1] |
| `frontend:styles/__tests__/i18n-intl-classes.test.ts:186` | Le titre de ce test est rédigé en anglais alors que les autres titres du même fichier sont en français, écart à la convention observée dans le lot. | [#28fe290b48c5bd28-1] |
| `frontend:styles/__tests__/nav-label-class.test.ts:114` | Le filtre des règles de détente retient tout sélecteur contenant la sous-chaîne 'de', et ne se limite pas à la langue allemande. | [#6a2bcbdb525af722-1] |
| `frontend:types/api-error.ts:44` | Dans apiErrorCodeOf, la chaîne lue est convertie en ApiErrorCode par un cast sans vérifier qu'elle appartient à l'union, ce qui contredit la règle de remontée des codes inconnus énoncée en commentaire. | [#458e7cf87c38ef47-1] |
| `frontend:types/event.ts:91` | Le message de la borne max(100) de eventCreationSchema.name reprend le texte « est requis », qui ne décrit pas une longueur maximale, et il est codé en dur en français hors fabrique i18n. | [#b7b7c6d036cba012-1] |
| `frontend:types/event.ts:104` | Le superRefine de eventCreationSchema code en dur des messages français, alors que le schéma d'édition du même fichier passe par la fabrique i18n createEventEditSchema(t). | [#46fd71e61415be33-1] |
| `frontend:types/user.ts:8` | Le message d'erreur du schéma UserSchema est en anglais, alors que les autres schémas de la couche portent des messages français ou des clés i18n. | [#6ed86820a433f2e0-1] |
| `frontend:utils/time-utils.ts:24` | Le calcul des jours ajoute 1 au reste de la division par 30, alors que les mois sont calculés sur un autre reste, ce qui est un écart à la lecture du code seul. | [#075c383c8509607d-2] |

## Configuration {#t-config}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `frontend:components/timeline/useTimelineViewport.ts:77` | Le délai d'apaisement avant recalage forcé est une constante de module fixée à 400 ms. | [#79e9bff6b56c8da3-1] |
| `frontend:contexts/QueryProvider.tsx:26-33` | Les valeurs par défaut des requêtes sont staleTime 30 s, gcTime 5 min, refetchOnWindowFocus à false et retry à 1. | [#57f9dbca2e609908-1] |
| `frontend:contexts/QueryProvider.tsx:40` | Les devtools TanStack Query ne sont rendus que lorsque NODE_ENV vaut development. | [#0fba5219ca765845-1] |
| `frontend:services/apiClient.ts:15` | Le timeout par défaut des requêtes API vaut 15 secondes, fixé par une constante nommée en tête de module. | [#b447c3abf3e52946-1] |
| `frontend:styles/__tests__/breakpoints.test.ts:528-541` | Les tokens de largeur `sm`, `md` et `lg` valent 640px, 768px et 1024px, et le test exige que chacun soit déclaré une seule fois dans un bloc `@theme`. | [#16b9701464eed6aa-1] |
