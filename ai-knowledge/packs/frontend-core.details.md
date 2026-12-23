# Annexe : frontend-core (partie 1/2)

## Index des fichiers {#files-index}

| Fichier | Faits | Sortes |
|---|---|---|
| `frontend:i18n/locale-orphans.test.ts` | 24 | convention 15, test_case 5, suspicious 3 |
| `frontend:components/products/CategoriesView.tsx` | 20 | convention 19, suspicious 1 |
| `frontend:styles/__tests__/breakpoints.test.ts` | 20 | convention 10, test_case 6, other 2 |
| `frontend:components/timeline/lib.ts` | 19 | convention 18, suspicious 1 |
| `frontend:types/event.ts` | 19 | convention 17, suspicious 2 |
| `frontend:components/shared/DeleteConfirmDialog.tsx` | 18 | convention 15, suspicious 2, other 1 |
| `frontend:components/timeline/useTimelineViewport.ts` | 17 | convention 15, config 1, suspicious 1 |
| `frontend:services/apiClient.ts` | 16 | convention 14, config 1, other 1 |
| `frontend:components/timeline/TimelineMobilePortrait.tsx` | 15 | convention 15 |
| `frontend:components/timeline/useTimelineMobileState.ts` | 15 | convention 13, config 1, suspicious 1 |
| `frontend:components/landing/HeroSection.tsx` | 14 | convention 11, suspicious 3 |
| `frontend:components/products/ArchivedProductsView.test.tsx` | 14 | convention 13, suspicious 1 |
| `frontend:contexts/AuthContext.tsx` | 14 | convention 14 |
| `frontend:components/timeline/TimelineResponsive.tsx` | 13 | convention 12, config 1 |
| `frontend:components/timeline/TimelineSidebar.tsx` | 13 | convention 12, suspicious 1 |
| `frontend:hooks/useExportFlow.ts` | 13 | convention 13 |
| `frontend:components/events/EventFormDrawer.tsx` | 12 | convention 12 |
| `frontend:components/products/ArchivedProductsView.tsx` | 12 | convention 12 |
| `frontend:components/dashboard/densityOccurrences.recurringDuration.test.ts` | 11 | test_case 6, convention 4, other 1 |
| `frontend:components/timeline/EventPill.tsx` | 11 | convention 10, suspicious 1 |
| `frontend:components/timeline/TimelineView.zoom-cache.test.tsx` | 11 | test_case 11 |
| `frontend:components/timeline/zoom.ts` | 11 | convention 11 |
| `frontend:services/eventService.ts` | 11 | convention 7, suspicious 3, other 1 |
| `frontend:components/dashboard/densityOccurrences.ts` | 10 | convention 9, suspicious 1 |
| `frontend:components/dashboard/dashboard-components.test.tsx` | 9 | test_case 5, convention 4 |
| `frontend:components/timeline/TimelineView.fit-shortcut.test.tsx` | 9 | test_case 9 |
| `frontend:components/timeline/lib-a11y.test.ts` | 9 | test_case 7, suspicious 2 |
| `frontend:hooks/useAssignProductCategory.ts` | 9 | convention 8, suspicious 1 |
| `frontend:styles/__tests__/landing-palette.test.ts` | 9 | convention 5, test_case 3, suspicious 1 |
| `frontend:styles/__tests__/unused-lane-primitive.test.ts` | 9 | convention 7, test_case 2 |
| `frontend:types/api-error.ts` | 9 | convention 8, suspicious 1 |
| `frontend:__tests__/i18n-key-parity.test.ts` | 8 | other 3, test_case 3, convention 2 |
| `frontend:__tests__/i18n-namespaces.test.ts` | 8 | convention 4, test_case 3, other 1 |
| `frontend:__tests__/support/mediaQuerySource.ts` | 8 | convention 7, other 1 |
| `frontend:components/dashboard/kpis.ts` | 8 | convention 7, config 1 |
| `frontend:components/landing/FooterSection.tsx` | 8 | convention 5, suspicious 2, other 1 |
| `frontend:components/landing/HowItWorksSection.tsx` | 8 | convention 8 |
| `frontend:components/timeline/TimelineMobileLandscape.tsx` | 8 | convention 7, suspicious 1 |
| `frontend:hooks/useArchiveProduct.ts` | 8 | convention 8 |
| `frontend:hooks/useArchivedProductDetail.ts` | 8 | convention 8 |
| `frontend:hooks/useRestoreProduct.ts` | 8 | convention 8 |
| `frontend:i18n/former-event-content-keys.test.ts` | 8 | convention 3, test_case 3, config 1 |
| `frontend:__tests__/ds-type-scale.test.ts` | 7 | convention 4, test_case 2, suspicious 1 |
| `frontend:components/auth/AuthSplitLayout.test.tsx` | 7 | convention 4, test_case 3 |
| `frontend:components/dashboard/GreetingHeader.tsx` | 7 | convention 7 |
| `frontend:components/products/ArchivedProductsView.filter.test.tsx` | 7 | test_case 7 |
| `frontend:hooks/useIsProductArchivedHere.restore.test.tsx` | 7 | test_case 7 |
| `frontend:services/inlineErrorHandling.ts` | 7 | convention 7 |
| `frontend:styles/__tests__/de-letter-spacing-relaxed.test.ts` | 7 | convention 6, test_case 1 |
| `frontend:styles/__tests__/eyebrow-consumers.test.tsx` | 7 | test_case 4, convention 3 |
| `frontend:styles/__tests__/key-value-pattern-alias.test.ts` | 7 | convention 4, test_case 3 |
| `frontend:__tests__/console-error-guard.test.ts` | 6 | convention 4, test_case 2 |
| `frontend:components/dashboard/WeekAgenda.tsx` | 6 | convention 6 |
| `frontend:components/landing/CtaSection.test.tsx` | 6 | convention 4, test_case 2 |
| `frontend:components/landing/FooterSection.test.tsx` | 6 | convention 4, test_case 2 |
| `frontend:components/timeline/virtualization.ts` | 6 | convention 6 |
| `frontend:contexts/AuthContext.test.tsx` | 6 | test_case 6 |
| `frontend:hooks/useThemeChoice.ts` | 6 | convention 6 |
| `frontend:services/authService.ts` | 6 | convention 5, suspicious 1 |
| `frontend:services/exportService.ts` | 6 | convention 6 |
| `frontend:services/retryAfter.ts` | 6 | convention 5, other 1 |
| `frontend:types/event.test.ts` | 6 | test_case 6 |
| `frontend:__tests__/e2e-local-warmup-config.test.ts` | 5 | convention 5 |
| `frontend:__tests__/e2e-rate-limit-contract.test.ts` | 5 | test_case 4, convention 1 |
| `frontend:__tests__/seed-cleanup-outcome.test.ts` | 5 | test_case 4, other 1 |
| `frontend:__tests__/seed-cleanup-trash-race.test.ts` | 5 | test_case 4, convention 1 |
| `frontend:__tests__/support/visualViewport.ts` | 5 | convention 4, other 1 |
| `frontend:components/landing/HowItWorksSection.test.tsx` | 5 | test_case 3, convention 2 |
| `frontend:components/settings/ExportDataFlow.test.tsx` | 5 | test_case 5 |
| `frontend:components/shared/LoadingSkeleton.test.tsx` | 5 | test_case 4, convention 1 |
| `frontend:components/timeline/useFocusTrap.ts` | 5 | convention 5 |
| `frontend:contexts/NetworkStatusContext.test.tsx` | 5 | test_case 5 |
| `frontend:hooks/useArchivedProductDetail.test.tsx` | 5 | test_case 5 |
| `frontend:hooks/useAssignProductCategory.test.tsx` | 5 | test_case 5 |
| `frontend:hooks/useExportFlow.test.ts` | 5 | test_case 5 |
| `frontend:hooks/useRecurrencePreview.ts` | 5 | convention 4, external_call 1 |
| `frontend:styles/__tests__/nav-label-class.test.ts` | 5 | convention 2, test_case 2, suspicious 1 |
| `frontend:styles/__tests__/storybook-font-shell.test.ts` | 5 | test_case 3, convention 2 |
| `frontend:__tests__/compose-brevo-env.test.ts` | 4 | convention 3, test_case 1 |
| `frontend:__tests__/e2e-navigation-budget-guard.test.ts` | 4 | convention 3, test_case 1 |
| `frontend:__tests__/i18n-request-config.test.ts` | 4 | convention 2, test_case 2 |
| `frontend:__tests__/keyboard-listeners-audit.test.ts` | 4 | convention 2, other 1, test_case 1 |
| `frontend:__tests__/support/e2e-rate-limit-contract.ts` | 4 | convention 3, suspicious 1 |
| `frontend:components/dashboard/DensityRibbon.tsx` | 4 | convention 3, other 1 |
| `frontend:contexts/AuthContext.themeSaveToast.test.tsx` | 4 | test_case 3, other 1 |
| `frontend:contexts/NetworkStatusContext.tsx` | 4 | convention 4 |
| `frontend:contexts/QueryProvider.tsx` | 4 | config 2, convention 2 |
| `frontend:hooks/useDensity.ts` | 4 | convention 4 |
| `frontend:i18n/locales.ts` | 4 | convention 4 |
| `frontend:services/apiErrorMessages.ts` | 4 | convention 4 |
| `frontend:services/eventService.test.ts` | 4 | convention 2, suspicious 1, test_case 1 |
| `frontend:services/exportService.test.ts` | 4 | test_case 3, suspicious 1 |
| `frontend:services/productService.ts` | 4 | convention 4 |
| `frontend:services/retryAfter.ceiling.test.ts` | 4 | convention 3, suspicious 1 |
| `frontend:styles/__tests__/i18n-intl-classes.test.ts` | 4 | test_case 2, convention 1, suspicious 1 |
| `frontend:__tests__/e2e-dashboard-loading-testid.test.ts` | 3 | convention 2, test_case 1 |
| `frontend:__tests__/e2e-dev-warmup-scope.test.ts` | 3 | convention 2, test_case 1 |
| `frontend:__tests__/e2e-visual-platform-guard.test.ts` | 3 | test_case 2, convention 1 |
| `frontend:__tests__/seed-cleanup-recorder.test.ts` | 3 | test_case 2, other 1 |
| `frontend:__tests__/worktree-node-modules-guard.test.ts` | 3 | test_case 3 |
| `frontend:components/EventEditForm.offline-close.test.tsx` | 3 | test_case 3 |
| `frontend:components/dashboard/kpis.archivedOngoing.test.ts` | 3 | test_case 3 |
| `frontend:components/landing/reminderPromiseGuard.ts` | 3 | convention 2, other 1 |
| `frontend:components/layout/CreateEventContext.tsx` | 3 | convention 3 |
| `frontend:components/products/drawer-swipe-comments.test.ts` | 3 | test_case 3 |
| `frontend:components/settings/ExportDataFlow.tsx` | 3 | convention 2, other 1 |
| `frontend:components/shared/DeleteConfirmDialog.locales.test.ts` | 3 | test_case 2, suspicious 1 |
| `frontend:components/timeline/TimelineResponsive.today-button.test.tsx` | 3 | test_case 3 |
| `frontend:components/timeline/label-reserve.far-pin.test.ts` | 3 | test_case 2, suspicious 1 |
| `frontend:hooks/useCreateCategory.ts` | 3 | convention 3 |
| `frontend:hooks/useMediaQuery.ts` | 3 | convention 3 |
| `frontend:hooks/useProductsWithEvents.test.tsx` | 3 | test_case 3 |
| `frontend:hooks/useRestoreProduct.test.tsx` | 3 | test_case 3 |
| `frontend:hooks/useSectionAnimation.ts` | 3 | convention 3 |
| `frontend:hooks/useSettings.ts` | 3 | convention 2, suspicious 1 |
| `frontend:i18n/key-parity.ts` | 3 | convention 2, other 1 |
| `frontend:services/apiClient.test.ts` | 3 | test_case 3 |
| `frontend:services/authService.test.ts` | 3 | test_case 3 |
| `frontend:services/networkStatus.ts` | 3 | convention 3 |
| `frontend:services/productService.test.ts` | 3 | test_case 3 |
| `frontend:styles/__tests__/container-xs-neutralised.test.ts` | 3 | test_case 3 |
| `frontend:styles/__tests__/ink-faint-non-text.test.ts` | 3 | convention 2, test_case 1 |
| `frontend:types/category.ts` | 3 | convention 2, other 1 |
| `frontend:types/product.ts` | 3 | convention 3 |
| `frontend:__tests__/auth-corner-single-definition.test.ts` | 2 | test_case 2 |
| `frontend:__tests__/docker-base-image-pin.test.ts` | 2 | convention 2 |
| `frontend:__tests__/e2e-trace-privacy.test.ts` | 2 | test_case 2 |
| `frontend:__tests__/prod-proxy-invariant.test.ts` | 2 | convention 2 |
| `frontend:__tests__/smoke.test.tsx` | 2 | convention 1, suspicious 1 |
| `frontend:__tests__/support/rawSessionGuard.ts` | 2 | convention 1, suspicious 1 |
| `frontend:components/auth/AuthCornerControls.test.tsx` | 2 | test_case 2 |
| `frontend:components/auth/AuthCornerControls.tsx` | 2 | convention 1, suspicious 1 |
| `frontend:components/events/EventPreviewTimeline.tsx` | 2 | convention 2 |
| `frontend:components/landing/CtaSection.tsx` | 2 | convention 2 |
| `frontend:components/settings/mobile/SettingsIndex.test.tsx` | 2 | test_case 2 |
| `frontend:components/timeline/EventDrawer.tsx` | 2 | convention 2 |
| `frontend:components/timeline/useTimelineMobileSelection.ts` | 2 | convention 1, other 1 |
| `frontend:components/timeline/useVisibleSpanAnnouncer.ts` | 2 | convention 2 |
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
| `frontend:services/retryAfter.test.ts` | 2 | convention 2 |
| `frontend:services/sessionService.ts` | 2 | convention 2 |
| `frontend:services/userService.test.ts` | 2 | test_case 2 |
| `frontend:styles/__tests__/i18n-date-long-declarations.test.ts` | 2 | test_case 2 |
| `frontend:styles/__tests__/lane-header-width-alias.test.ts` | 2 | convention 1, test_case 1 |
| `frontend:styles/viewport-variants.ts` | 2 | convention 2 |
| `frontend:types/product.test.ts` | 2 | test_case 2 |
| `frontend:types/settings.ts` | 2 | convention 2 |
| `frontend:types/user.ts` | 2 | convention 1, suspicious 1 |
| `frontend:__tests__/test-quiet-format-gate.test.ts` | 1 | convention 1 |
| `frontend:components/auth/AuthIdealDayTimeline.test.tsx` | 1 | test_case 1 |
| `frontend:components/auth/auth-quote.i18n.test.ts` | 1 | test_case 1 |
| `frontend:components/products/isPastEvent.ts` | 1 | convention 1 |
| `frontend:components/settings/ExportDataFlow.intl.test.tsx` | 1 | test_case 1 |
| `frontend:components/settings/touchTarget.ts` | 1 | convention 1 |
| `frontend:components/shared/LoadingSkeleton.tsx` | 1 | convention 1 |
| `frontend:hooks/useArchivedProducts.ts` | 1 | convention 1 |
| `frontend:hooks/useAuth.ts` | 1 | convention 1 |
| `frontend:hooks/useCurrentUser.ts` | 1 | convention 1 |
| `frontend:hooks/useRestoreProduct.pendingArchive.test.tsx` | 1 | test_case 1 |
| `frontend:hooks/useUpdateProduct.ts` | 1 | convention 1 |
| `frontend:types/auth.ts` | 1 | convention 1 |
| `frontend:types/user.test.ts` | 1 | test_case 1 |

## Faits suspects {#t-suspicious}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `frontend:__tests__/ds-type-scale.test.ts:62` | Le fichier signale que stripComments est une approximation lexicale : un // dans une chaîne est traité comme commentaire, ce qui peut produire un faux négatif. | [#ef46af165567e658-1] |
| `frontend:__tests__/smoke.test.tsx:4-7` | Le JSDoc indique que ce test de fumée doit être supprimé dès qu'un vrai test composant existe. | [#750e57b4d39a7168-1] |
| `frontend:__tests__/support/e2e-rate-limit-contract.ts:276` | Le commentaire signale un angle mort assumé : les arguments des relectures de statut ne sont pas vérifiés. | [#dbdc0cabf2820b48-1] |
| `frontend:__tests__/support/rawSessionGuard.ts:17` | Le commentaire liste des cas que la garde ne détecte pas, comme l'indirection par variable, la déstructuration, le compte indexé et le contrôle écrit sur deux lignes. | [#d7dd6a1d5cb79695-1] |
| `frontend:components/auth/AuthCornerControls.tsx:13-15` | Un commentaire indique que la racine relative de chaque page ne doit pas être retirée, faute de quoi le conteneur absolute s'ancre au bloc conteneur initial. | [#b6ab4e8f8ad9c5ee-1] |
| `frontend:components/dashboard/densityOccurrences.ts:22` | La documentation signale un écart volontaire avec la frise : la fin d'une durée est incluse ici et traitée comme exclue dans timeline/recurrence-marks.ts. | [#5f97f13eaf4db6b0-1] |
| `frontend:components/landing/FooterSection.tsx:25` | Le commentaire de tête signale une entrée de mentions légales retirée et un suivi ouvert pour recréer la page et sa clé dans les quatre locales. | [#7872509d3aad1339-1] |
| `frontend:components/landing/FooterSection.tsx:112` | Le texte du copyright écrit le nom de marque « Ma Timeline » en dur, à côté d'une clé i18n, alors que les autres textes du composant passent par `t`. | [#73bf85eb102d382e-1] |
| `frontend:components/landing/HeroSection.tsx:81` | Le commentaire signale que le `min-w-0` de la colonne frise est indispensable et ne doit pas être retiré, faute de quoi la piste animée pousse la page en largeur. | [#8f3d3bd46a652135-1] |
| `frontend:components/landing/HeroSection.tsx:102` | Le commentaire signale que le `leading-normal` du sous-titre est indispensable, car `--text-md--line-height` n'est émis par aucune source. | [#b60185b33d40af52-1] |
| `frontend:components/landing/HeroSection.tsx:111` | Le commentaire indique que le `h1` ne porte volontairement aucune classe `leading-*`, l'interligne étant tenu par `base.css` hors layer. | [#401e2a22914401f1-1] |
| `frontend:components/products/ArchivedProductsView.test.tsx:153` | Le titre de ce test est en anglais alors que les autres titres du fichier sont en français, écart à la convention de langue observée dans le lot. | [#0174cb6caf06d53f-1] |
| `frontend:components/products/CategoriesView.tsx:231` | Un TODO de performance indique qu'il faudrait virtualiser la liste au-delà de 50 éléments, sans que la virtualisation soit en place. | [#f2769b1a10c9e2db-1] |
| `frontend:components/shared/DeleteConfirmDialog.locales.test.ts:8-9` | Un commentaire indique que les clés notFound sont choisies à la volée et que seul ce test les contrôle. | [#45668cf53a616039-1] |
| `frontend:components/shared/DeleteConfirmDialog.tsx:189` | Un commentaire indique que les libellés d'action varient par variante, la variante product archivant et les autres variantes supprimant. | [#36f8ff27d798ff22-1] |
| `frontend:components/shared/DeleteConfirmDialog.tsx:209` | Un commentaire lie le message 403 inline à l'option HANDLES_FORBIDDEN_INLINE : retirer ce message rendrait le dialogue muet sur un refus d'accès. | [#3dc1d62b86db7d75-1] |
| `frontend:components/timeline/EventPill.tsx:1` | Ce fichier importe React par défaut (import React from 'react'), alors que CategoriesView.tsx importe React en espace de noms (import * as React), ce qui est un écart de style entre fichiers du lot. | [#008598c025d425ae-1] |
| `frontend:components/timeline/TimelineMobileLandscape.tsx:104-108` | Un commentaire signale qu'il ne faut pas passer l'objet state entier en ref JSX, car react-hooks/refs traite alors tout l'objet comme une ref, d'où l'extraction de railRef et setScrollNode avant le JSX. | [#387b7a54c0d1c577-1] |
| `frontend:components/timeline/TimelineSidebar.tsx:18-19` | Le commentaire de tête dit que les marques « Occurrence à venir » et « Récurrence » arriveront avec #595, alors que le JSX rend déjà ces marques (commentaire ligne 243 et suivantes). | [#11122fa37f0c69ce-1] |
| `frontend:components/timeline/label-reserve.far-pin.test.ts:14` | La fabrique formate la date ISO locale à la main, alors que densityOccurrences.ts passe par toLocalIsoDate pour le même besoin. | [#9ad4a5f1ad805f33-1] |
| `frontend:components/timeline/lib-a11y.test.ts:226-227` | Un test de ce fichier a son nom en anglais, alors que les autres titres du fichier et son `describe` sont en français. | [#f63582462e2ac6f9-1] |
| `frontend:components/timeline/lib-a11y.test.ts:229` | Le test contourne le typage du fixture par un cast `as never` au lieu de construire un événement typé. | [#2076ef35d06bb57f-1] |
| `frontend:components/timeline/lib.ts:13-14` | Le type EventLabelStatus est dupliqué depuis zoom.ts pour éviter un cycle d'import, alors qu'un type identique EventStatus existe plus bas. | [#c4d8438d39caf588-1] |
| `frontend:components/timeline/useTimelineMobileState.ts:505` | Un commentaire signale une limite connue de la branche fraction de setScrollNode : la fraction reportée peut être sous-estimée si le clamp a mordu, et aucun test ne la couvre. | [#69db9792aaefd063-1] |
| `frontend:components/timeline/useTimelineViewport.ts:283` | Un commentaire signale un piège : un recalage à la frame suivante lirait l'ancienne position de scroll animée, ce qui est pour cette raison évité au profit d'un délai. | [#82f0ddd872ef5ba2-1] |
| `frontend:hooks/useAssignProductCategory.ts:21-23` | Le JSDoc indique que le retour à l'instantané n'est sûr que sans envoi concurrent, la vue devant désactiver les choix pendant isPending. | [#8a7182f59b74f427-1] |
| `frontend:hooks/useSetEventArchived.ts:50` | Le hook expose aussi un export par défaut en plus de l'export nommé, alors que les autres hooks du lot n'exportent que des fonctions nommées. | [#4e4584fb79103749-1] |
| `frontend:hooks/useSettings.ts:29-36` | Un commentaire signale que l'invalidation de la clé auth.me ne resynchronise pas AuthContext, car AuthContext ne relit pas cette clé. | [#5d52ca0e74653b11-1] |
| `frontend:hooks/useUpdateProduct.test.tsx:65-67` | Un commentaire indique que le rejet d'une mutation TanStack v5 n'est pas testé en isolation, à cause d'une unhandled rejection dans jsdom, et que la propagation est couverte par un test de bout en bout. | [#46d70f075e3f275e-1] |
| `frontend:i18n/locale-orphans.test.ts:25` | Le commentaire du fichier signale que le test ne voit pas les littéraux construits à la volée ni les clés définies dans un fichier et lues dans un autre. | [#2a146d3f8766044d-1] |
| `frontend:i18n/locale-orphans.test.ts:36` | Le test redéclare la liste des langues au lieu d'importer SUPPORTED_LOCALES de locales.ts, alors que locales.ts se présente comme source de vérité unique des locales. | [#2619b9fadd533bab-1] |
| `frontend:i18n/locale-orphans.test.ts:271` | Le test redéclare sa propre fonction flatten, qui aplatit les namespaces en chemins complets, au lieu de réutiliser flattenKeys de key-parity.ts. | [#f4fbafa5c7a12958-1] |
| `frontend:services/authService.ts:32-36` | registerUser fait return apiClient.post sans await à l'intérieur du try, si bien que le try/catch ne capture pas un rejet asynchrone, à la différence de login et getUserProfile qui utilisent await. | [#9444328f3c65b8bc-1] |
| `frontend:services/eventService.test.ts:14` | Le nom de ce test est une phrase en anglais avec le nom de la fonction au début, alors que les tests de retryAfter utilisent un nom camelCase joint par underscore, ce qui fait deux styles de nommage dans le même lot. | [#d8de1f53d756deb1-1] |
| `frontend:services/eventService.ts:20-21` | Le commentaire indique que la valeur recurrenceUnit doit rester en majuscules (WEEK, MONTH, YEAR), car le backend rejette les unités minuscules legacy avec un 400. | [#48dc777ac33dd99d-1] |
| `frontend:services/eventService.ts:54` | createEvent renvoie response.data sans parse Zod, contrairement à previewRecurrence et getArchivedProductDetail qui valident leur réponse. | [#3d145358e8989a38-1] |
| `frontend:services/eventService.ts:80` | Les messages console.error de eventService sont en anglais dans updateEventColor et updateEvent, et en français dans les autres fonctions du fichier. | [#d9495e70bdb7be7f-1] |
| `frontend:services/exportService.test.ts:12` | Les tests mockent apiClient par chemin relatif './apiClient', alors qu'authService.test et userService.test le mockent par alias '@/services/apiClient'. | [#5f19d1e9416bc5ba-1] |
| `frontend:services/retryAfter.ceiling.test.ts:11-20` | La fonction make429 est dupliquée à l'identique dans retryAfter.test.ts et retryAfter.ceiling.test.ts au lieu d'être factorisée dans un fichier de fixtures partagé. | [#96e65a388d45c9c9-1] |
| `frontend:styles/__tests__/breakpoints.test.ts:43-56` | Le balayage lexical ne lit pas les fichiers `.js`, `.jsx` et `.scss`, et ne reconnaît pas les littéraux regex ni les apostrophes du texte JSX. | [#4d7231b87df11baa-1] |
| `frontend:styles/__tests__/i18n-intl-classes.test.ts:186` | Le titre de ce test est rédigé en anglais alors que les autres titres du même fichier sont en français, écart à la convention observée dans le lot. | [#28fe290b48c5bd28-1] |
| `frontend:styles/__tests__/landing-palette.test.ts:138` | Un commentaire indique que la landing ne porte plus aucun @keyframe, si bien que la garde de noms ne s'applique plus qu'à la lecture des fichiers. | [#a5548c87477f7566-1] |
| `frontend:styles/__tests__/nav-label-class.test.ts:114` | Le filtre des règles de détente retient tout sélecteur contenant la sous-chaîne 'de', et ne se limite pas à la langue allemande. | [#6a2bcbdb525af722-1] |
| `frontend:types/api-error.ts:44` | Dans apiErrorCodeOf, la chaîne lue est convertie en ApiErrorCode par un cast sans vérifier qu'elle appartient à l'union, ce qui contredit la règle de remontée des codes inconnus énoncée en commentaire. | [#458e7cf87c38ef47-1] |
| `frontend:types/event.ts:95` | Le message de la borne max(100) de eventCreationSchema.name reprend le texte « est requis », qui ne décrit pas une longueur maximale, et il est codé en dur en français hors fabrique i18n. | [#b7b7c6d036cba012-1] |
| `frontend:types/event.ts:108` | Le superRefine de eventCreationSchema code en dur des messages français, alors que le schéma d'édition du même fichier passe par la fabrique i18n createEventEditSchema(t). | [#46fd71e61415be33-1] |
| `frontend:types/user.ts:8` | Le message d'erreur du schéma UserSchema est en anglais, alors que les autres schémas de la couche portent des messages français ou des clés i18n. | [#6ed86820a433f2e0-1] |

## Appels externes {#t-external_call}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `frontend:hooks/useRecurrencePreview.ts:12` | Javadoc : Le hook interroge l'endpoint POST /api/events/recurrence-preview pour obtenir count et capped. | [#7f45b003be6c6451-1] |

## Configuration {#t-config}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `frontend:components/dashboard/kpis.ts:32-33` | L'horizon d'échéance proche vaut 14 jours et est exporté comme constante nommée DUE_SOON_DAYS. | [#0868df4ee05110a5-1] |
| `frontend:components/timeline/TimelineResponsive.tsx:60` | Le prop layout vaut embedded par défaut, et ce même prop est transmis aux variantes mobiles et au desktop. | [#433a2d40c8d94f3a-1] |
| `frontend:components/timeline/useTimelineMobileState.ts:119` | Javadoc : La constante TypeScript MOBILE_LANE_TRACK_OFFSET_PX est le miroir d'un token CSS, porte une note de dérive, et est verrouillée par un test de dérive. | [#d731623ac0846bfa-1] |
| `frontend:components/timeline/useTimelineViewport.ts:77` | Le délai d'apaisement avant recalage forcé est une constante de module fixée à 400 ms. | [#79e9bff6b56c8da3-1] |
| `frontend:contexts/QueryProvider.tsx:26-33` | Les valeurs par défaut des requêtes sont staleTime 30 s, gcTime 5 min, refetchOnWindowFocus à false et retry à 1. | [#57f9dbca2e609908-1] |
| `frontend:contexts/QueryProvider.tsx:40` | Les devtools TanStack Query ne sont rendus que lorsque NODE_ENV vaut development. | [#0fba5219ca765845-1] |
| `frontend:i18n/former-event-content-keys.test.ts:12` | Les tests de la couche i18n lisent les fichiers de langue via LOCALES_ROOT, calculé depuis process.cwd() sur public/locales. | [#a2c51e4701f83511-1] |
| `frontend:services/apiClient.ts:15` | Le timeout par défaut des requêtes API vaut 15 secondes, fixé par une constante nommée en tête de module. | [#b447c3abf3e52946-1] |
| `frontend:styles/__tests__/breakpoints.test.ts:528-541` | Les tokens de largeur `sm`, `md` et `lg` valent 640px, 768px et 1024px, et le test exige que chacun soit déclaré une seule fois dans un bloc `@theme`. | [#16b9701464eed6aa-1] |

## Conventions {#t-convention}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `frontend:__tests__/compose-brevo-env.test.ts:1-4` | Commentaire : Un fichier de test de cette couche commence par la directive `// @vitest-environment node`, puis importe `readFileSync` et `resolve` depuis node:fs et node:path, et `describe`, `expect` et `it` depuis vitest. | [#8883faca728ac6cc-1] |
| `frontend:__tests__/compose-brevo-env.test.ts:18` | La racine du dépôt est calculée à partir de `__dirname` en remontant de trois niveaux, puis sert de base à toutes les lectures de fichiers. | [#d1165e80c26379a3-1] |
| `frontend:__tests__/compose-brevo-env.test.ts:20-22` | La lecture d'un fichier du dépôt passe par une fonction locale qui lit en UTF-8 depuis la racine du dépôt puis remplace les fins de ligne CRLF par LF. | [#819a96cbf8462233-1] |
| `frontend:__tests__/console-error-guard.test.ts:4-18` | Javadoc : Les fichiers de test de garde ouvrent par un bloc JSDoc qui cite le numéro d'issue, décrit ce qui est figé et sépare les volets FREEZE et COMPORTEMENT. | [#5629a04f4911833b-1] |
| `frontend:__tests__/console-error-guard.test.ts:19` | Les titres de describe citent le numéro d'issue entre parenthèses ou en tête, par exemple #558 ou #160/#258. | [#a73c0352f2d52333-1] |
| `frontend:__tests__/console-error-guard.test.ts:24-25` | Un test de garde charge la configuration ESLint réelle du projet avec new ESLint() puis calculateConfigForFile, sans recopier la règle dans le test. | [#798b9517c2d6f0bd-1] |
| `frontend:__tests__/console-error-guard.test.ts:40-49` | Un helper local crée une instance ESLint avec overrideConfigFile à true et la règle injectée, puis compte les messages de cette règle sur un texte lintés. | [#ef081f26cbcd33fd-1] |
| `frontend:__tests__/docker-base-image-pin.test.ts:6-7` | Javadoc : Le bloc JSDoc d'en-tête d'un test de garde commence par le numéro de ticket suivi d'un tiret cadratin et d'un énoncé en majuscules qui décrit l'invariant garanti. | [#4d3b9b533b282961-1] |
| `frontend:__tests__/docker-base-image-pin.test.ts:72` | Les assertions passent en second argument de `expect` un message en français qui nomme le fichier ou la portée en cause. | [#dee4adfcb828ee55-1] |
| `frontend:__tests__/ds-type-scale.test.ts:45-47` | Les chemins de lecture source sont résolus depuis process.cwd() avec join, et la regex de détection est une constante nommée en majuscules. | [#a1674ad0e8c8f291-1] |
| `frontend:__tests__/ds-type-scale.test.ts:67-69` | Avant le balayage par regex, les commentaires de bloc et de ligne sont retirés du texte source par une fonction dédiée. | [#8a81048d26d0f4bc-1] |
| `frontend:__tests__/ds-type-scale.test.ts:81-94` | Un parcours récursif de dossiers renvoie un tableau vide si le dossier est absent, ignore les dossiers listés dans SKIP_DIRS et ne retient que les extensions de EXTENSIONS. | [#d1e3c86bd0d27984-1] |
| `frontend:__tests__/ds-type-scale.test.ts:112` | Le test exclut son propre fichier du balayage avec une comparaison à fileURLToPath(import.meta.url). | [#2438aac9fa665a6a-1] |
| `frontend:__tests__/e2e-dashboard-loading-testid.test.ts:1` | Commentaire : Un test statique qui lit les sources e2e déclare en première ligne l'environnement node par le commentaire @vitest-environment. | [#22da00ac042d9712-1] |
| `frontend:__tests__/e2e-dashboard-loading-testid.test.ts:17-19` | Avant analyse, les sources lues retirent les commentaires de bloc et de ligne par des replace successifs sur des regex, pour ne viser que le code. | [#d82e079ea155ff06-1] |
| `frontend:__tests__/e2e-dev-warmup-scope.test.ts:1` | Commentaire : Un test sans besoin de DOM ouvre par le pragma @vitest-environment node en première ligne. | [#cc7ab3c70abf4016-1] |
| `frontend:__tests__/e2e-dev-warmup-scope.test.ts:3-4` | Les tests de configuration importent les fixtures e2e par chemin relatif vers e2e/support, comme les constantes de comptes. | [#a6f8d4978eea2758-1] |
| `frontend:__tests__/e2e-local-warmup-config.test.ts:1` | Commentaire : Les tests qui chargent une configuration Node ouvrent par le pragma @vitest-environment node. | [#cb8b47629ac5735e-1] |
| `frontend:__tests__/e2e-local-warmup-config.test.ts:19` | La racine du frontend se calcule depuis __dirname en remontant de deux niveaux, puis sert de base aux lectures de fichiers. | [#e3c1a6cd27d3d7c2-1] |
| `frontend:__tests__/e2e-local-warmup-config.test.ts:29-37` | Un helper de test pose ou supprime les variables d'environnement, appelle vi.resetModules, puis importe le module de configuration à la demande. | [#265b2ff71c002f2a-1] |
| `frontend:__tests__/e2e-local-warmup-config.test.ts:54-68` | Le describe sauvegarde les variables d'environnement dans saved, les supprime en beforeEach et les restaure en afterEach. | [#cfeacf572134e453-1] |
| `frontend:__tests__/e2e-local-warmup-config.test.ts:111-139` | Une garde statique lit des sources et fichiers du dépôt avec readFileSync et resolve depuis frontendRoot, sans les exécuter, puis vérifie des occurrences par expect. | [#6d5db99dfc9a9f3b-1] |
| `frontend:__tests__/e2e-navigation-budget-guard.test.ts:11-13` | La garde statique lit le fichier de spec et la config Playwright par readFileSync au niveau du module, dans des constantes nommées. | [#ccadcde1845bec5d-1] |
| `frontend:__tests__/e2e-navigation-budget-guard.test.ts:17-23` | Un bloc de test est extrait par son titre exact trouvé avec indexOf, puis coupé au test suivant grâce à une regex sur les titres. | [#6725a96801656a56-1] |
| `frontend:__tests__/e2e-navigation-budget-guard.test.ts:25-27` | Un helper local retire les commentaires bloc et ligne par expressions régulières avant toute analyse de la source. | [#6bf3356182d30030-1] |
| `frontend:__tests__/e2e-rate-limit-contract.test.ts:30` | Une boucle de retry dans un test e2e porte un commentaire d'annotation au format rate-limit-budget suivi de retry-on-request-failure, placé juste avant la boucle. | [#8c907ef52e5fc960-1] |
| `frontend:__tests__/e2e-visual-platform-guard.test.ts:19-20` | Javadoc : Les tests de cette couche sont placés sous src/__tests__ et non sous e2e/, parce que Vitest exclut e2e/** et que Playwright prendrait un *.test.ts de son testDir pour une spec. | [#e578e3e4bb6795c8-1] |
| `frontend:__tests__/i18n-key-parity.test.ts:1` | Commentaire : Le test de parité des clés ouvre par le pragma @vitest-environment node, car il lit le disque. | [#48f0fd4551d0f890-1] |
| `frontend:__tests__/i18n-key-parity.test.ts:5` | Les tests d'un module pur importent leurs fonctions via l'alias @/ depuis src/i18n. | [#3ffb5642dbb1e16d-1] |
| `frontend:__tests__/i18n-namespaces.test.ts:69-77` | Le test recharge les messages d'une locale en lisant chaque fichier JSON du dossier public/locales, avec une clé de premier niveau égale au nom du fichier, en dupliquant volontairement la logique de i18n.ts. | [#b47f08fcdf30517a-1] |
| `frontend:__tests__/i18n-namespaces.test.ts:94-107` | Le parcours de fichiers exclut les fichiers de test, spec et stories par la regex NOT_PRODUCTION en plus des dossiers SKIP_DIRS. | [#88cd9d892f334cae-1] |
| `frontend:__tests__/i18n-namespaces.test.ts:119-125` | L'extraction des namespaces capture l'argument de chaque useTranslations(...) par matchAll, puis extrait tous les littéraux entre apostrophes de cet argument. | [#07d932fcebef860e-1] |
| `frontend:__tests__/i18n-namespaces.test.ts:161-172` | Commentaire : Le message d'une assertion est passé en second argument de expect, et il est construit en plusieurs lignes avec la liste des fautifs. | [#41bc1783d9c4812b-1] |
| `frontend:__tests__/i18n-request-config.test.ts:3` | Les tests de i18n importent les helpers par chemin relatif vers le dossier i18n racine. | [#2957290cab8f6272-1] |
| `frontend:__tests__/i18n-request-config.test.ts:16-19` | Javadoc : Quand le default export n'est pas testable sous Vitest, le test cible le helper resolveLocale qu'il appelle. | [#2957290cab8f6272-2] |
| `frontend:__tests__/keyboard-listeners-audit.test.ts:27` | Javadoc : Les clés de l'inventaire AUDIT sont des chemins relatifs à frontend, séparés par /, et la table est typée Record avec une interface Audit (count, verdict, reason). | [#22858942a413d1e6-1] |
| `frontend:__tests__/keyboard-listeners-audit.test.ts:87` | Les chemins relatifs trouvés sont normalisés avec split sur le séparateur Windows puis join sur /, pour correspondre aux clés de AUDIT. | [#c4e4a33f4b6410a1-1] |
| `frontend:__tests__/prod-proxy-invariant.test.ts:19` | Avant une lecture par motif, les commentaires de fin de ligne sont retirés du texte par une fonction locale `stripComments` qui découpe les lignes sur `#`. | [#f39693858be77eb0-1] |
| `frontend:__tests__/prod-proxy-invariant.test.ts:25-29` | Un bloc de service Compose est extrait par indentation, et l'absence du service lève une Error avec un message en français qui nomme le fichier. | [#c40f203791756b67-1] |
| `frontend:__tests__/seed-cleanup-trash-race.test.ts:4` | Le test importe la fonction testée depuis le dossier e2e/support par chemin relatif, et le type APIRequestContext depuis @playwright/test. | [#510f33bc84d9a17e-1] |
| `frontend:__tests__/smoke.test.tsx:9-13` | Un test de composant rend l'élément avec render de @testing-library/react, cherche par getByRole, puis assert avec toBeInTheDocument de jest-dom. | [#de38840dc3dbc640-1] |
| `frontend:__tests__/support/e2e-rate-limit-contract.ts:4-5` | Javadoc : Un module d'aide de test placé dans le dossier support n'a pas .test. dans son nom, pour que Vitest ne le collecte pas comme suite de tests. | [#11c74fab565c4709-1] |
| `frontend:__tests__/support/e2e-rate-limit-contract.ts:10` | Le module d'analyse statique utilise le compilateur TypeScript importé en espace de noms. | [#ab52e7379b6bcd64-1] |
| `frontend:__tests__/support/e2e-rate-limit-contract.ts:159` | La chaîne d'annotation de retry est exportée comme constante et doit correspondre à la forme rate-limit-budget suivie de retry-on-request-failure. | [#1a1c6660501a690e-1] |
| `frontend:__tests__/support/mediaQuerySource.ts:1-21` | Javadoc : Les helpers partagés des tests se rangent dans un dossier support sous __tests__, et leur bloc JSDoc cite les consommateurs. | [#1287c2927ccac17f-1] |
| `frontend:__tests__/support/mediaQuerySource.ts:25-26` | Les seuils de largeur suivent le nom BREAKPOINT_<PALIER>_PX, reconnu par une expression régulière exportée. | [#b431dd7379cf5687-1] |
| `frontend:__tests__/support/mediaQuerySource.ts:28-29` | Le chemin du module lu se calcule depuis process.cwd(), Vitest étant lancé depuis le dossier frontend. | [#c7b16e943014e29e-1] |
| `frontend:__tests__/support/mediaQuerySource.ts:40-43` | Un module chargé à l'exécution se charge par chemin calculé dans un import() précédé du commentaire @vite-ignore. | [#cfc8f19ab3cb17f7-1] |
| `frontend:__tests__/support/mediaQuerySource.ts:45-52` | Javadoc : Le helper de retrait des commentaires conserve les retours à la ligne pour que les numéros de ligne restent fidèles. | [#5be85d3e37ffc57c-1] |
| `frontend:__tests__/support/mediaQuerySource.ts:113-126` | Une extraction de parenthèses équilibrées s'arrête en fin de ligne par défaut, et accepte un mode multiligne par paramètre booléen. | [#48979c72311bdd82-1] |
| `frontend:__tests__/support/mediaQuerySource.ts:355-375` | Un helper de simulation renvoie une fonction de requête construite par fermeture sur la largeur et la hauteur de l'écran simulé. | [#1a4b09ef573a6f93-1] |
| `frontend:__tests__/support/rawSessionGuard.ts:74` | Le dossier support contient un module sans describe ni directive vitest, qui exporte une fonction de lecture ligne à ligne renvoyant des chaînes `fichier:ligne` décrivant chaque violation. | [#a2df3de387cfa3f7-1] |
| `frontend:__tests__/support/visualViewport.ts:9-11` | Javadoc : Le stub modifie la géométrie puis émet un événement du même type, et l'implémentation testée doit dériver son état de cet événement. | [#1484fc630d0e983f-2] |
| `frontend:__tests__/support/visualViewport.ts:13-33` | Le stub étend EventTarget et expose une méthode emit qui met à jour les champs demandés puis dispatche un Event du type donné. | [#1484fc630d0e983f-1] |
| `frontend:__tests__/support/visualViewport.ts:39-46` | Le helper d'installation fige window.innerHeight et définit visualViewport par Object.defineProperty avec configurable à true. | [#54b10b173cfe8835-1] |
| `frontend:__tests__/support/visualViewport.ts:48-51` | Le helper de retrait supprime visualViewport par delete sur window pour revenir à l'absence native de la propriété dans jsdom. | [#a7377197efc17350-1] |
| `frontend:__tests__/test-quiet-format-gate.test.ts:20-26` | Pour tester un script shell, la couche extrait le corps d'une fonction en cherchant `name() {` puis en s'arrêtant à la première accolade fermante située en colonne 0. | [#9d8f07d10593db8c-1] |
| `frontend:components/auth/AuthCornerControls.tsx:27-30` | Le coin des pages d'authentification est un composant sans prop qui rend un conteneur absolute portant data-testid, avec la bascule de thème passée en enfant direct avec un testId. | [#d072be9d4b4b549a-1] |
| `frontend:components/auth/AuthSplitLayout.test.tsx:6` | Les messages de test sont importés directement depuis le fichier JSON de locale public/locales/fr/auth.json. | [#55766039cd518ffd-1] |
| `frontend:components/auth/AuthSplitLayout.test.tsx:14` | Javadoc : La largeur réelle d'une mise en page est mesurée par le test e2e/auth-split-layout.spec.ts, et les tests unitaires lisent seulement les classes. | [#0c20fbe9f8ffa669-1] |
| `frontend:components/auth/AuthSplitLayout.test.tsx:29-40` | Les zones d'un gabarit sont repérées par data-testid, et l'emboîtement se vérifie avec within et contains. | [#0c20fbe9f8ffa669-2] |
| `frontend:components/auth/AuthSplitLayout.test.tsx:62-71` | L'absence d'ombre se vérifie en filtrant les classes de l'élément avec une expression régulière qui couvre les variantes préfixées, comme dark: ou hover:. | [#ee94cc0618233f04-1] |
| `frontend:components/dashboard/DensityRibbon.tsx:22-23` | Un composant de tableau de bord importe la géométrie (fonctions pures) depuis le module frère densityWindow et la projection des occurrences depuis le module frère densityOccurrences, sans y mettre de logique inline. | [#7d2221f31cd3f28f-1] |
| `frontend:components/dashboard/DensityRibbon.tsx:127` | La date de référence d'un composant est mémoïsée avec useMemo sur les composantes civiles (année, mois, jour) et non sur l'objet Date reçu en prop. | [#2aa1003a827592c9-1] |
| `frontend:components/dashboard/DensityRibbon.tsx:132-135` | Les données dérivées du rendu (buckets de densité) sont calculées dans un useMemo dont les dépendances sont les événements, la date de départ et rangeDays. | [#8476606c0b3f9e79-1] |
| `frontend:components/dashboard/GreetingHeader.tsx:1-4` | Un composant client de cette couche commence par la directive 'use client' et lit ses textes avec useTranslations de next-intl. | [#0a66016217483edc-1] |
| `frontend:components/dashboard/GreetingHeader.tsx:17-22` | Javadoc : Les props d'un composant sont déclarées dans une interface exportée, et une dépendance temporelle est injectée par une prop optionnelle avec valeur par défaut. | [#204166386505ba1b-1] |
| `frontend:components/dashboard/GreetingHeader.tsx:31` | Un composant est déclaré comme constante exportée typée React.FC avec une interface de props, et il est aussi réexporté par défaut en fin de fichier. | [#0a66016217483edc-2] |
| `frontend:components/dashboard/GreetingHeader.tsx:36` | Le composant ouvre son namespace de traduction avec useTranslations en passant le chemin de la section, puis appelle t avec une clé et des paramètres. | [#0a66016217483edc-3] |
| `frontend:components/dashboard/GreetingHeader.tsx:46` | La racine du composant porte un attribut data-testid dont la valeur est un identifiant en kebab-case, et les sous-éléments utilisés par les tests suivent le même préfixe. | [#0a66016217483edc-4] |
| `frontend:components/dashboard/GreetingHeader.tsx:52` | Une classe du design system déjà posée sur un élément n'est pas combinée avec des utilitaires text-* ou tracking-* sur le même élément. | [#0a66016217483edc-5] |
| `frontend:components/dashboard/GreetingHeader.tsx:56` | Les styles sont écrits en classes Tailwind qui reprennent les tokens du design system (text-ink, text-md, text-ink-muted) directement dans className. | [#0a66016217483edc-6] |
| `frontend:components/dashboard/WeekAgenda.tsx:10-11` | Les imports vers un autre dossier passent par l'alias @/, et ceux du même dossier par un chemin relatif ./. | [#d538729d6126f67b-1] |
| `frontend:components/dashboard/WeekAgenda.tsx:15` | Javadoc : Les listes de cette section se rendent en filets et non en composant Card de shadcn. | [#d538729d6126f67b-2] |
| `frontend:components/dashboard/WeekAgenda.tsx:123` | Commentaire : Une date d'agenda se rend dans un élément time portant la classe mt-date--long du design system, qui fixe la fonte mono, les chiffres tabulaires et le nowrap. | [#10b874a493705444-1] |
| `frontend:components/dashboard/WeekAgenda.tsx:126` | Commentaire : L'attribut dateTime d'un time d'agenda est calculé par toLocalIsoDate et non par toISOString, afin de rester dans le fuseau du navigateur comme le libellé affiché. | [#73592ce4c5d18069-1] |
| `frontend:components/dashboard/WeekAgenda.tsx:146-153` | Les data-testid des indicateurs de ligne suivent le patron dashboard-week-agenda-ongoing suivi de l'identifiant de l'événement. | [#d538729d6126f67b-3] |
| `frontend:components/dashboard/WeekAgenda.tsx:154-156` | Un texte secondaire est masqué sous le palier sm avec la classe hidden, puis réaffiché par sm:inline. | [#d538729d6126f67b-4] |
| `frontend:components/dashboard/dashboard-components.test.tsx:16-19` | Un test de composant dashboard mocke next-intl avec useTranslations qui renvoie la clé sous la forme namespace.key, afin que les assertions soient indépendantes de la locale. | [#906542001f6cb2fb-1] |
| `frontend:components/dashboard/dashboard-components.test.tsx:21-22` | Les tests de composants dashboard fixent la date de référence par une constante de test passée au composant par la prop now, au lieu de lire l'horloge. | [#534ac6f3ca84f4e8-1] |
| `frontend:components/dashboard/dashboard-components.test.tsx:24-33` | Les données de test sont produites par une fabrique fléchée typée qui prend l'identifiant et les champs variables, avec des valeurs par défaut pour le reste. | [#a2f2e0aed38dcada-1] |
| `frontend:components/dashboard/dashboard-components.test.tsx:116-123` | Les produits de test sont produits par une fabrique fléchée qui prend un identifiant et un objet overrides de type Partial, fusionné après les valeurs par défaut. | [#c53d2e336fc0ddb7-1] |
| `frontend:components/dashboard/densityOccurrences.recurringDuration.test.ts:2` | Les types sont importés avec `import type` depuis l'alias '@/types/event'. | [#dba7376d8ed026e8-1] |
| `frontend:components/dashboard/densityOccurrences.recurringDuration.test.ts:16-39` | Les événements de test sont fabriqués par une fabrique locale `duration` qui renvoie un FullCalendarEvent avec tous les extendedProps renseignés. | [#8cbc0f82e96ed1ea-1] |
| `frontend:components/dashboard/densityOccurrences.recurringDuration.test.ts:41-44` | Un helper local enchaîne la fonction testée et buildDensityBuckets, puis renvoie la liste des compteurs par jour. | [#229a6062d2a94260-1] |
| `frontend:components/dashboard/densityOccurrences.recurringDuration.test.ts:46-47` | Un helper local convertit une liste de compteurs en indices de jours marqués, utilisés comme assertion commune. | [#c279fdfd63641628-1] |
| `frontend:components/dashboard/densityOccurrences.ts:5` | Les imports de cette couche utilisent l'alias '@/lib/...' pour les modules partagés et './kpis' pour un module frère du dossier. | [#d697539834b17a2f-1] |
| `frontend:components/dashboard/densityOccurrences.ts:8` | Javadoc : La JSDoc de la fonction commence par le numéro de ticket, puis décrit la projection en français. | [#d697539834b17a2f-2] |
| `frontend:components/dashboard/densityOccurrences.ts:23` | Javadoc : La fonction est documentée comme pure, et la date courante est injectée par le paramètre `today`. | [#d697539834b17a2f-3] |
| `frontend:components/dashboard/densityOccurrences.ts:25` | La fonction exportée prend les événements, la date today et days (30 par défaut), et renvoie une nouvelle liste d'événements copiés. | [#d697539834b17a2f-4] |
| `frontend:components/dashboard/densityOccurrences.ts:31-32` | Les bornes de fenêtre sont calculées en jours civils locaux avec startOfLocalDay et addDays, importés depuis @/lib. | [#d697539834b17a2f-6] |
| `frontend:components/dashboard/densityOccurrences.ts:36` | Un helper local crée une copie de l'événement dont start et end valent le jour ISO, et ignore la date sans ISO valide. | [#fb067bb483c640ef-1] |
| `frontend:components/dashboard/densityOccurrences.ts:50` | Les dates d'une durée sont parsées par parseLocalDate, et une date invalide ou une fin antérieure au début est ignorée. | [#d697539834b17a2f-5] |
| `frontend:components/dashboard/densityOccurrences.ts:63` | Les occurrences viennent de occurrencesInRange sur une fenêtre élargie vers l'arrière de la durée d'origine. | [#96f0f2af4c0cc3fe-1] |
| `frontend:components/dashboard/densityOccurrences.ts:73` | Pour une durée, les jours marqués sont dédupliqués par index dans un Set de nombres. | [#58104c75da73cff8-1] |
| `frontend:components/dashboard/kpis.ts:3-5` | La logique de récurrence et de dates se délègue aux helpers mutualisés de @/lib/next-occurrence, @/lib/recurrence et @/lib/date-iso, sans être réimplémentée. | [#d4feda366c32f04c-1] |
| `frontend:components/dashboard/kpis.ts:7-30` | Les types de résultat sont des interfaces exportées dont chaque champ porte sa docstring JSDoc. | [#f42292dc4287f418-1] |
| `frontend:components/dashboard/kpis.ts:35-45` | Un adaptateur local seriesOf convertit un FullCalendarEvent vers la forme attendue par les helpers de récurrence, avant chaque appel. | [#8585cd66d054cdd0-1] |
| `frontend:components/dashboard/kpis.ts:56` | Les fonctions de calcul de cette couche sont pures et reçoivent la date courante en paramètre now de type Date. | [#33ec7f6a037a894f-1] |
| `frontend:components/dashboard/kpis.ts:75` | La validité d'une date se teste avec la fonction locale isValid, qui s'appuie sur Number.isNaN(date.getTime()). | [#a485057af9de9967-1] |
| `frontend:components/dashboard/kpis.ts:78` | L'écart entre deux dates en jours se calcule avec civilDaysBetween, qui compare les composantes civiles locales via Date.UTC et divise par 86 400 000 ms. | [#1b5bcc93b5259271-1] |
| `frontend:components/dashboard/kpis.ts:151-157` | Les libellés servant à départager des ex æquo se comparent avec un Intl.Collator à locale figée en, indépendante de l'interface. | [#1319069ef1af9790-1] |
| `frontend:components/events/EventFormDrawer.tsx:74` | Le contenu variable est injecté par render-prop : la prop `children` est une fonction qui reçoit `EventFormDrawerSlots` et renvoie un `ReactNode`. | [#4ad37aa5b7e128ca-1] |
| `frontend:components/events/EventFormDrawer.tsx:77` | Le composant de coque est un `React.FC` exporté nommément, typé par l'interface `EventFormDrawerProps`, et le fichier démarre par `'use client'`. | [#753258a2c04893db-1] |
| `frontend:components/events/EventFormDrawer.tsx:93` | La variante compacte se détecte par le hook `useMediaQuery` avec une requête `max-width` construite à partir de `BREAKPOINT_LG_PX - 1`. | [#0711db5086cd9786-1] |
| `frontend:components/events/EventFormDrawer.tsx:103-107` | Un callback de fermeture passé par les appelants est stabilisé via une ref `onCloseRef` mise à jour dans un effet, puis exposé par un `useCallback` sans dépendance. | [#d7edf6ef3436604a-1] |
| `frontend:components/events/EventFormDrawer.tsx:109` | Le piège de focus s'applique par le hook `useFocusTrap` sur une ref de panneau, avec l'état `open` et le callback de fermeture. | [#753258a2c04893db-2] |
| `frontend:components/events/EventFormDrawer.tsx:124-129` | Le fond inerte est posé par `hideOthers(panel)` dans un effet dont la seule dépendance est `[open]`, et l'effet renvoie la fonction de nettoyage fournie par `hideOthers`. | [#753258a2c04893db-3] |
| `frontend:components/events/EventFormDrawer.tsx:138-144` | Les nœuds de portail sont stockés en state par un ref callback (`setFooterNode`, `setPreviewNode`), jamais dans un `useRef` lu pendant le rendu. | [#6355a0a3f1f2ff57-1] |
| `frontend:components/events/EventFormDrawer.tsx:146-158` | Le composant renvoie `null` si fermé ou sans `document`, puis rend son contenu par `createPortal` vers `document.body`. | [#753258a2c04893db-4] |
| `frontend:components/events/EventFormDrawer.tsx:163` | Les `data-testid` des parties dérivent de la racine `testId` fournie en props, suffixée par `-overlay`, `-close`, `-preview` ou `-footer`. | [#753258a2c04893db-5] |
| `frontend:components/events/EventFormDrawer.tsx:172` | Le verrou de défilement passe par `RemoveScroll` avec une ref sur le panneau et `forwardProps`, sans nœud DOM ajouté. | [#753258a2c04893db-6] |
| `frontend:components/events/EventFormDrawer.tsx:215` | Le libellé accessible du bouton de fermeture passe par `useTranslations` avec le namespace `common`, clé `buttons.close`, stocké dans `tCommon`. | [#753258a2c04893db-7] |
| `frontend:components/events/EventFormDrawer.tsx:218` | Les icônes lucide-react du composant portent `strokeWidth={1.5}` et `aria-hidden="true"`. | [#753258a2c04893db-8] |
| `frontend:components/events/EventPreviewTimeline.tsx:238-241` | Commentaire : La classe mt-date--long du design system porte la taille et la fonte des dates longues, la taille d'une date longue appartient au DS et non au text de la légende. | [#61ce9f1c68773f47-1] |
| `frontend:components/events/EventPreviewTimeline.tsx:242-247` | Dans la légende de l'aperçu, la date prochaine occurrence se rend dans un time dont dateTime vient de toLocalIsoDate avec repli sur undefined, le texte visible étant produit par dateFormatter.format. | [#61ce9f1c68773f47-2] |
| `frontend:components/landing/CtaSection.test.tsx:27` | Javadoc : Un test de régression porte en JSDoc le numéro d'issue qu'il couvre, par exemple #295, et renvoie au test voisin pour le détail. | [#0da9ef1b8b8cacdb-1] |
| `frontend:components/landing/CtaSection.test.tsx:28-33` | Un test de régression vérifie qu'aucun contrôle interactif n'est imbriqué dans un autre, en cherchant a button et button a dans le DOM rendu. | [#0da9ef1b8b8cacdb-2] |
| `frontend:components/landing/CtaSection.test.tsx:40-46` | La classe d'interligne d'un paragraphe est posée explicitement et vérifiée par classList.contains, sans dépendre de l'héritage. | [#972d8bf31263b290-1] |
| `frontend:components/landing/CtaSection.test.tsx:56-76` | Un test compare les classes de taille du bouton final à celles du bouton de référence rendu par HeroSection, en exigeant la classe utilitaire cta-lg sur les deux. | [#0da9ef1b8b8cacdb-3] |
| `frontend:components/landing/CtaSection.tsx:51` | Un titre posé sur fond bg-accent porte la couleur de texte text-accent-ink, token du design system, et non text-ink. | [#ff5f7573cfcba6f5-1] |
| `frontend:components/landing/CtaSection.tsx:52` | Les composants de cette couche appellent useTranslations sans namespace et passent la clé complète à t, par exemple common.landing.cta.title. | [#ff5f7573cfcba6f5-2] |
| `frontend:components/landing/FooterSection.test.tsx:5-8` | Les tests du pied de page mockent next-intl de la même façon, avec useTranslations qui renvoie la clé et useLocale qui renvoie fr. | [#2f667088aaa8b4c0-1] |
| `frontend:components/landing/FooterSection.test.tsx:40` | Commentaire : Les tests de régression citent dans un commentaire le numéro de ticket qui a motivé le retrait d'une section ou d'une ancre. | [#a6da7ba155ed6d0d-1] |
| `frontend:components/landing/FooterSection.test.tsx:46-49` | Un test d'hygiène vérifie qu'aucune couleur hexadécimale n'apparaît dans le HTML rendu, comme dans CtaSection.test. | [#fd95289ef81d61bd-1] |
| `frontend:components/landing/FooterSection.test.tsx:51-61` | La couleur d'un élément se teste par une classe de token positive, text-ink, et par une liste d'exclusion des classes d'accent filtrées par regex. | [#fd95289ef81d61bd-2] |
| `frontend:components/landing/FooterSection.tsx:50-53` | Un composant de section de la landing est une fonction exportée qui reçoit ses props typées par une interface `XxxProps` dont les champs sont optionnels, avec une valeur par défaut `= {}`, et qui retombe sur une valeur de contexte (`useLocale`) si la prop est absente. | [#be3835e3fd8ac126-1] |
| `frontend:components/landing/FooterSection.tsx:51` | Le composant appelle `useTranslations()` sans namespace et passe à `t` la clé complète, par exemple `common.landing.footer.description`. | [#b147cc77d21b7b2b-1] |
| `frontend:components/landing/FooterSection.tsx:57-58` | Le conteneur racine de la section utilise les tokens du design system (`bg-bg`, `border-rule`) et la classe de largeur `container-landing`. | [#be3835e3fd8ac126-2] |
| `frontend:components/landing/FooterSection.tsx:69` | Les ancres vers une section de la même page utilisent une balise `a` brute avec `href` en fragment, et non `Link`. | [#be3835e3fd8ac126-3] |
| `frontend:components/landing/FooterSection.tsx:79` | Les liens vers les pages légales et de compte sont des `Link` de next/link dont le href est préfixé par la locale courante, selon le motif `/${currentLocale}/chemin`. | [#be3835e3fd8ac126-4] |
| `frontend:components/landing/HeroSection.tsx:46` | Javadoc : Selon la JSDoc, dans une rangée qui peut revenir à la ligne, l'espacement se fait par `gap-*` et non par `space-x-*`. | [#2cddc7aebdda7434-1] |
| `frontend:components/landing/HeroSection.tsx:92` | Javadoc : Selon la JSDoc, les tailles de texte doivent suivre l'échelle du DS et non les défauts Tailwind (`text-4xl`, `text-5xl`), ces derniers étant proscrits. | [#6d32d730478556e2-1] |
| `frontend:components/landing/HeroSection.tsx:121` | Le composant est une fonction nommée exportée, dont les props sont typées par l'interface `HeroSectionProps` déclarée au-dessus. | [#6b701761d1d14fba-1] |
| `frontend:components/landing/HeroSection.tsx:122-129` | Les traductions s'obtiennent par `useTranslations()` sans namespace, et les clés sont écrites en chemin complet, par exemple `common.landing.hero.title`. | [#29f7ba4f9a789fe3-1] |
| `frontend:components/landing/HeroSection.tsx:128` | Le titre applique l'échelle typographique du DS avec `text-xl md:text-2xl lg:text-3xl`. | [#6d32d730478556e2-2] |
| `frontend:components/landing/HeroSection.tsx:136-141` | Un lien d'action se construit avec `Button` en `asChild` et le `Link` à l'intérieur, de sorte que l'ancre est le seul élément interactif. | [#6b701761d1d14fba-2] |
| `frontend:components/landing/HeroSection.tsx:137` | Le CTA primaire combine les tokens sémantiques du DS (`bg-accent`, `text-accent-ink`), l'utilitaire `cta-lg` et `min-w-min`, sans couleur en dur. | [#2cddc7aebdda7434-2] |
| `frontend:components/landing/HeroSection.tsx:146` | Le CTA secondaire utilise le token de bordure du DS `border-rule-emphasis` plutôt qu'une couleur brute. | [#2cddc7aebdda7434-3] |
| `frontend:components/landing/HeroSection.tsx:155` | Les surfaces utilisent les tokens sémantiques du DS (`bg-surface`, `border-rule-strong`) avec `rounded-xl`, sans valeur hexadécimale. | [#2cddc7aebdda7434-4] |
| `frontend:components/landing/HeroSection.tsx:156` | Commentaire : Les éléments décoratifs sont marqués `aria-hidden="true"`, comme la barre de chrome du panneau, et le commentaire JSX le signale. | [#487589864355a2ea-1] |
| `frontend:components/landing/HeroSection.tsx:164-165` | Commentaire : Le style d'un élément propre à la landing passe par une classe nommée dont le CSS est décrit comme vivant dans un fichier dédié, `hero-timeline.css`. | [#59fb2cd9310293b8-1] |
| `frontend:components/landing/HowItWorksSection.test.tsx:7-9` | Les messages réels sont importés directement depuis `public/locales/<locale>/common.json` pour que les tests résolvent les vraies clés dans chaque locale. | [#2f80accd0c945128-1] |
| `frontend:components/landing/HowItWorksSection.test.tsx:56-60` | Un helper récursif `collectStrings` aplatit toutes les valeurs texte d'un bloc de messages, et sert à vérifier une garde sur l'ensemble des textes. | [#16b54409794f27e4-1] |
| `frontend:components/landing/HowItWorksSection.tsx:29` | Javadoc : Selon le commentaire de tête, l'accent de couleur est réservé à today, à l'élément actif, aux liens et aux CTA, et les étiquettes restent en `ink-muted`. | [#513aea8b4ed6132b-1] |
| `frontend:components/landing/HowItWorksSection.tsx:62-67` | Les données d'une liste rendue sont une constante exportée typée `ReadonlyArray` de couples `{ key, role }`, où le rôle est typé `EventPaletteRole` issu de la palette partagée. | [#60bdceac62a72cc9-1] |
| `frontend:components/landing/HowItWorksSection.tsx:70` | La section lit ses messages avec `useTranslations` sur un namespace complet, puis appelle `t` avec des clés relatives à ce namespace, y compris des clés construites par template (`milestones.${key}.tag`). | [#580a419910c72cf2-1] |
| `frontend:components/landing/HowItWorksSection.tsx:74` | La section enveloppe son contenu dans un `div` de classe `container-landing`, et porte un `id` d'ancre stable sur la balise `section`. | [#513aea8b4ed6132b-2] |
| `frontend:components/landing/HowItWorksSection.tsx:75` | Chaque `p` qui porte une classe `text-*` déclare aussi un `leading-*` explicite, alors que les `h2` et `h3` n'en reçoivent pas. | [#513aea8b4ed6132b-3] |
| `frontend:components/landing/HowItWorksSection.tsx:82-90` | La frise est une liste ordonnée `ol` avec un `data-testid`, dont chaque jalon est un `li` qui porte un `data-role`, et les classes responsives utilisent les préfixes `sm:` et `lg:`. | [#513aea8b4ed6132b-4] |
| `frontend:components/landing/HowItWorksSection.tsx:94` | Les éléments purement décoratifs portent `aria-hidden="true"` et un `data-testid` dédié, nommé `landing-frieze-*`. | [#a31f0abc672376e5-1] |
| `frontend:components/landing/HowItWorksSection.tsx:101` | Une couleur de pastille se peint par variable CSS `var(--evt-<rôle>)` passée en `backgroundColor` inline, jamais par une valeur hexadécimale. | [#a37d14bb215d96cf-1] |
| `frontend:components/landing/reminderPromiseGuard.ts:12` | Les termes de garde sont une regex unique, insensible à la casse (flag `gi`), déclarée en constante de module, qui couvre quatre langues. | [#c33dd56d2cb3a098-1] |
| `frontend:components/landing/reminderPromiseGuard.ts:14-15` | Le helper est une fonction exportée nommée, qui normalise le texte en NFC puis renvoie les correspondances, ou un tableau vide via `?? []`. | [#fb80a72fc5d7e4ca-1] |
| `frontend:components/layout/CreateEventContext.tsx:48-54` | Une valeur d'origine non fiable est normalisée par un helper qui ne garde qu'un objet simple dont la propriété productId est une chaîne non vide, et renvoie undefined sinon. | [#89ca58da9690a122-1] |
| `frontend:components/layout/CreateEventContext.tsx:56` | Un contexte React est créé avec createContext et une valeur par défaut null, et le hook d'accès renvoie useContext tel quel, donc null hors du provider. | [#92178b6bcafe792f-1] |
| `frontend:components/layout/CreateEventContext.tsx:64-66` | Le provider reçoit une fonction stable en prop, typée par une interface de props dédiée, et l'expose par CreateEventContext.Provider avec children. | [#7959ea54bc78a8b6-1] |
| `frontend:components/products/ArchivedProductsView.test.tsx:2-4` | Un test de composant importe render, screen et waitFor de Testing Library, userEvent pour les interactions, et describe, it, expect, vi et beforeEach de vitest. | [#457529c8a69f8b0c-1] |
| `frontend:components/products/ArchivedProductsView.test.tsx:17` | Un mock référencé dans une fabrique vi.mock est déclaré avec vi.hoisted, comme toastSuccessMock. | [#43a87001bcdb99d9-1] |
| `frontend:components/products/ArchivedProductsView.test.tsx:22-24` | Les hooks sont mockés par vi.mock avec un chemin en alias '@/hooks/...' et une fabrique qui délègue à un vi.fn déclaré au niveau du module. | [#2b579ecabee40020-1] |
| `frontend:components/products/ArchivedProductsView.test.tsx:31-34` | next-intl est mocké de sorte que useTranslations renvoie la clé préfixée par son namespace, ce qui permet d'asserter sur les clés de traduction. | [#40403067a0cc5404-1] |
| `frontend:components/products/ArchivedProductsView.test.tsx:35-38` | react-hot-toast est mocké avec success et error, et les succès sont asservis sur le mock success avec la clé de traduction. | [#33d5b815257333c2-1] |
| `frontend:components/products/ArchivedProductsView.test.tsx:40` | Les données de test sont des constantes de niveau module typées avec le type du domaine importé depuis '@/types/product'. | [#620498bb32535257-1] |
| `frontend:components/products/ArchivedProductsView.test.tsx:55-59` | Un helper construit l'état de requête simulé par défaut puis applique des surcharges partielles passées en paramètre. | [#d4a4fae7daf296d7-1] |
| `frontend:components/products/ArchivedProductsView.test.tsx:61-64` | Le describe réinitialise tous les mocks avec vi.clearAllMocks dans un beforeEach. | [#06b4599319c6a9a9-1] |
| `frontend:components/products/ArchivedProductsView.test.tsx:78` | Les états et éléments sont ciblés par data-testid au format products-archived-*, via getByTestId, et l'absence d'un élément se vérifie avec queryByTestId. | [#735b16e6e0073be7-1] |
| `frontend:components/products/ArchivedProductsView.test.tsx:119-124` | Les interactions utilisateur se font avec userEvent.setup() puis des clics attendus avec await sur user.click. | [#db237a50e707d23f-1] |
| `frontend:components/products/ArchivedProductsView.test.tsx:128-130` | Les effets asynchrones sont vérifiés avec waitFor autour d'une assertion sur les arguments du mock de mutation. | [#dc14ba922681b723-1] |
| `frontend:components/products/ArchivedProductsView.test.tsx:152` | Commentaire : Les tests sont annotés par le numéro d'issue dans un commentaire, au format // #NNN suivi d'une phrase en français. | [#457529c8a69f8b0c-2] |
| `frontend:components/products/ArchivedProductsView.test.tsx:205-214` | Pour tester un changement de props par état, un composant Harness local déclaré dans le test tient l'état avec useState et le transmet au composant testé. | [#71a410fb620506e1-1] |
| `frontend:components/products/ArchivedProductsView.tsx:45-49` | Un composant de vue de cette couche est exporté en fonction nommée, avec des props optionnelles typées par une interface exportée et un objet de props par défaut vide. | [#a5d901377ceb2ab2-1] |
| `frontend:components/products/ArchivedProductsView.tsx:50-52` | Les textes d'un composant sont lus avec useTranslations suivi d'un namespace de clés, et la locale courante avec useLocale. | [#6e70411b56256248-1] |
| `frontend:components/products/ArchivedProductsView.tsx:56-57` | Les données et mutations sont lues par des hooks métier dédiés (useArchivedProducts, useRestoreProduct) recevant l'identifiant utilisateur issu de useAuth. | [#3a4d3e74e275e47d-1] |
| `frontend:components/products/ArchivedProductsView.tsx:68-72` | Un gestionnaire de confirmation asynchrone attend la mutation par mutateAsync et n'affiche le toast de succès qu'après réussite, les erreurs restant gérées par le dialogue. | [#aaa6bcb93be7b86f-1] |
| `frontend:components/products/ArchivedProductsView.tsx:69` | Un gestionnaire de confirmation lève une erreur explicite si la cible sélectionnée est absente avant d'agir. | [#aaa6bcb93be7b86f-2] |
| `frontend:components/products/ArchivedProductsView.tsx:96` | Les classes de style utilisent des jetons sémantiques Tailwind (text-ink, text-ink-muted, text-destructive, bg-surface, border-rule) plutôt que des couleurs brutes. | [#a5d901377ceb2ab2-2] |
| `frontend:components/products/ArchivedProductsView.tsx:120` | Les icônes décoratives reçoivent aria-hidden à true et une taille par classe Tailwind size-N. | [#a5d901377ceb2ab2-3] |
| `frontend:components/products/ArchivedProductsView.tsx:126-132` | Les états de chargement utilisent le composant partagé LoadingSkeleton avec variant, rows, label et testId, et les états vides utilisent EmptyState avec testId. | [#b8d8a027df6407b3-1] |
| `frontend:components/products/ArchivedProductsView.tsx:167` | Les éléments répétés portent un data-testid construit avec l'identifiant de l'entité, sous la forme préfixe-suivi-id. | [#a5d901377ceb2ab2-4] |
| `frontend:components/products/ArchivedProductsView.tsx:177-178` | Les liens internes d'un composant préfixent l'href avec la locale courante lue par useLocale. | [#a5d901377ceb2ab2-5] |
| `frontend:components/products/ArchivedProductsView.tsx:198` | Les boutons d'action tactiles ajoutent la classe TOUCH_TARGET_HITBOX via cn pour garder une zone de touche suffisante. | [#a5d901377ceb2ab2-6] |
| `frontend:components/products/ArchivedProductsView.tsx:226` | Un composant de cette couche est exporté à la fois en nommé et en export par défaut en fin de fichier. | [#a5d901377ceb2ab2-7] |
| `frontend:components/products/CategoriesView.tsx:7-23` | Les imports de la couche utilisent l'alias de chemin @/ pour les lib, components, hooks, services et types, et le fichier de composant client commence par la directive use client. | [#a5d75451d6216285-1] |
| `frontend:components/products/CategoriesView.tsx:60` | Un composant de vue est exporté en export function nommé, avec une interface de props exportée et un paramètre par défaut vide, et il est aussi exporté en default. | [#a5d75451d6216285-2] |
| `frontend:components/products/CategoriesView.tsx:61` | Chaque vue lit ses libellés avec useTranslations appelé sur un namespace de feature, ici products.categories, puis appelle t avec une clé relative. | [#c296472642956d2a-1] |
| `frontend:components/products/CategoriesView.tsx:63-65` | Les données de la vue viennent de hooks dédiés du dossier hooks, par exemple useCategories ou useProductsWithEvents, et la vue n'appelle pas de service directement. | [#efc344d7aa330e5f-1] |
| `frontend:components/products/CategoriesView.tsx:66-76` | Les hooks de mutation reçoivent HANDLES_FORBIDDEN_INLINE quand la vue affiche elle-même le 403, ce qui retire la requête du toast global. | [#a7515a44b42279f2-1] |
| `frontend:components/products/CategoriesView.tsx:120-132` | Commentaire : Le retour de focus après fermeture d'un drawer est géré à la main : le handler onCloseAutoFocus appelle toujours event.preventDefault puis place le focus sur un bouton référencé par ref. | [#8181c03961f520a1-1] |
| `frontend:components/products/CategoriesView.tsx:192-200` | Le chargement d'une liste est rendu par LoadingSkeleton avec une variante, un nombre de lignes, un label traduit et un testId. | [#a440b01ec68fdf9b-1] |
| `frontend:components/products/CategoriesView.tsx:201-204` | Une erreur de chargement locale s'affiche dans un paragraphe avec role alert, une couleur destructive et un data-testid suffixé error. | [#bab4311de431b231-1] |
| `frontend:components/products/CategoriesView.tsx:205-228` | L'état vide d'une liste utilise le composant partagé EmptyState avec title, une prop action pour le CTA et un testId, et la prop action peut contenir des boutons de la vue. | [#c48926c08f7e1287-1] |
| `frontend:components/products/CategoriesView.tsx:218-219` | Les boutons d'action tactiles reçoivent la classe fournie par la constante TOUCH_TARGET_BUTTON de lib/touchTarget. | [#80480e35b32dc805-1] |
| `frontend:components/products/CategoriesView.tsx:244-256` | Une carte rendue en div role button porte tabIndex 0, un aria-label, un onKeyDown qui ignore les événements venant d'un enfant et réagit à Enter ou Espace. | [#8de10809ff0c7a24-1] |
| `frontend:components/products/CategoriesView.tsx:261` | Les data-testid des éléments de liste suivent le motif préfixe de la vue, tiret, nom de l'élément, puis identifiant de l'item dans un gabarit de chaîne. | [#a6a4af07c4cb9fe5-1] |
| `frontend:components/products/CategoriesView.tsx:284-289` | Un conteneur de contrôles imbriqués dans une carte cliquable arrête la propagation du clic avec onClick={(e) => e.stopPropagation()}. | [#20905ddee7ec33df-1] |
| `frontend:components/products/CategoriesView.tsx:299-304` | Un contrôle de formulaire placé dans une carte cliquable est un select natif et non un Radix Select, car le portail sortirait le contenu de la carte. | [#0adabb17a80b5e36-1] |
| `frontend:components/products/CategoriesView.tsx:338-341` | La couleur du texte posé sur une couleur de catégorie est calculée par contrastInk de lib/color, et la couleur de fond est passée en style inline. | [#f9a1501717b4402f-1] |
| `frontend:components/products/CategoriesView.tsx:376-381` | Les petites icônes d'action combinent cn avec la constante TOUCH_TARGET_HITBOX pour agrandir la zone de frappe sans changer le visuel. | [#ee34d4b3eb8ec2fc-1] |
| `frontend:components/products/CategoriesView.tsx:407-418` | Un drawer d'édition réutilisé reçoit une key égale à l'identifiant de l'élément, ce qui force un remontage propre lors d'un changement d'élément. | [#64587ac779dd28b3-1] |
| `frontend:components/products/CategoriesView.tsx:421-432` | Une confirmation de suppression utilise DeleteConfirmDialog avec un prop variant, un compteur linkedProductsCount et un onConfirm qui relance l'erreur de mutateAsync. | [#9b22e1f1909641d4-1] |
| `frontend:components/products/CategoriesView.tsx:438` | Le composant de vue est aussi exporté par défaut en fin de fichier, en plus de son export nommé. | [#a5d75451d6216285-3] |
| `frontend:components/products/isPastEvent.ts:3` | Un fichier de composant peut ré-exporter une règle partagée depuis '@/lib/isPastEvent' pour conserver son ancien chemin d'import. | [#5b71fb20c5acb10f-1] |
| `frontend:components/settings/ExportDataFlow.tsx:239` | Les messages d'erreur se lisent par clé dynamique `errors.<clé>` avec une clé de repli `network`, dans le namespace `export`. | [#f15252e597e8019c-1] |
| `frontend:components/settings/ExportDataFlow.tsx:244` | Les boutons d'action du flux reçoivent la constante `SETTINGS_TOUCH_BUTTON`, importée depuis `./touchTarget`, et portent un `data-testid`. | [#aac1fe53a01f1e14-1] |
| `frontend:components/settings/touchTarget.ts:9-12` | Ce module est un alias qui réexporte les constantes de `@/lib/touchTarget` sous des noms propres aux réglages, la source unique restant dans `@/lib/touchTarget`. | [#25bd67fddb393dfe-1] |
| `frontend:components/shared/DeleteConfirmDialog.tsx:26` | Les données de catégories passent par le hook useCategories importé depuis '@/hooks/useCategories'. | [#d97ad5ea9965fd12-1] |
| `frontend:components/shared/DeleteConfirmDialog.tsx:27` | Les codes d'erreur API sont des constantes exportées par '@/types/api-error', comparées avec le helper apiErrorCodeOf. | [#12fa02c880153274-1] |
| `frontend:components/shared/DeleteConfirmDialog.tsx:35` | Javadoc : Un composant de dialogue de cette couche réutilise les primitives de components/ui (Dialog, Select, Button, Spinner) et n'en réimplémente aucune. | [#d242df18d6e81515-1] |
| `frontend:components/shared/DeleteConfirmDialog.tsx:36` | Javadoc : Les couleurs de danger et les états désactivés passent par les tokens Graphite du design system. | [#d242df18d6e81515-2] |
| `frontend:components/shared/DeleteConfirmDialog.tsx:96` | Javadoc : Les props de l'interface portent un commentaire JSDoc, et la prop categoryId est documentée comme propre à la variante category. | [#73608eb04b5a46b3-1] |
| `frontend:components/shared/DeleteConfirmDialog.tsx:118-122` | Les props optionnelles sont déstructurées avec une valeur par défaut, par exemple 0 pour les compteurs et false pour les booléens. | [#d242df18d6e81515-3] |
| `frontend:components/shared/DeleteConfirmDialog.tsx:124` | Le dialogue lit ses libellés avec useTranslations sur le namespace common.deleteDialog. | [#d242df18d6e81515-4] |
| `frontend:components/shared/DeleteConfirmDialog.tsx:172-179` | Le texte explicatif se choisit par situation : sans produit, produits archivés seuls, produits actifs seuls, ou les deux, via une chaîne de ternaires sur les compteurs. | [#42a9f48dd0681e34-1] |
| `frontend:components/shared/DeleteConfirmDialog.tsx:182-185` | Les identifiants aria-describedby se composent par tableau de conditions, filtré par Boolean puis joint par espace, avec undefined si la liste est vide. | [#de2ace8ac0a1ed16-1] |
| `frontend:components/shared/DeleteConfirmDialog.tsx:202` | Le statut HTTP d'une erreur est lu via httpStatusOf, sans type axios. | [#9c1ed833927587e2-1] |
| `frontend:components/shared/DeleteConfirmDialog.tsx:215` | Un code d'erreur métier s'ajoute au statut HTTP : le 409 est testé avec apiErrorCodeOf contre la constante CATEGORY_IN_USE. | [#9c1ed833927587e2-2] |
| `frontend:components/shared/DeleteConfirmDialog.tsx:218` | Chaque statut HTTP du catch se traduit en message inline : 403 vers errors.forbidden, 409 vers errors.conflict, 404 vers la clé gabarit ${variant}.notFound, et errors.generic en repli. | [#9c1ed833927587e2-3] |
| `frontend:components/shared/DeleteConfirmDialog.tsx:240-242` | Le contenu du dialogue est une bottom sheet ancrée en bas sur mobile, puis redevient un modal centré à partir du palier sm, avec des classes Tailwind préfixées sm: passées à cn. | [#d242df18d6e81515-5] |
| `frontend:components/shared/DeleteConfirmDialog.tsx:270-284` | Les éléments du bloc de réassignation portent un data-testid en kebab-case préfixé delete-. | [#d242df18d6e81515-6] |
| `frontend:components/shared/DeleteConfirmDialog.tsx:306-310` | Le SelectTrigger de réassignation reçoit un aria-label traduit, un aria-describedby et un data-testid. | [#5dc5d9ab948399f1-1] |
| `frontend:components/shared/LoadingSkeleton.test.tsx:6` | Javadoc : Les fichiers de test citent en JSDoc, en français, le numéro d'issue qui a motivé le test. | [#8b408c2740e17013-1] |
| `frontend:components/shared/LoadingSkeleton.tsx:94-100` | Chaque lane du squelette timeline reçoit la hauteur de la variable CSS --lane-height et porte data-testid loading-skeleton-item, sa colonne d'en-tête utilisant la classe w-lane-header. | [#364b863d04955d32-1] |
| `frontend:components/timeline/EventDrawer.tsx:83-86` | Commentaire : Une date du drawer se rend en time avec la classe mt-date--long, convention du design system pour les dates. | [#858f242a1530a2cf-1] |
| `frontend:components/timeline/EventDrawer.tsx:87-92` | Les dates de début et de fin du drawer sont rendues en time avec la classe mt-drawer__v et mt-date--long, l'attribut dateTime étant calculé par toLocalIsoDate sur un Date issu de parseLocalDate. | [#858f242a1530a2cf-2] |
| `frontend:components/timeline/EventPill.tsx:2-6` | Les imports de la couche combinent l'alias @/ pour les utilitaires partagés et les chemins relatifs ./ pour les modules du même dossier timeline. | [#edf99a1c55fc464d-1] |
| `frontend:components/timeline/EventPill.tsx:46-69` | Les props d'un composant sont décrites par une interface exportée nommée Props, avec un commentaire JSDoc par prop qui cite le ticket d'origine. | [#b2d0aa0eb227a70d-1] |
| `frontend:components/timeline/EventPill.tsx:71-82` | Un composant de frise est déclaré en const typé React.FC avec l'interface de props, et ses props optionnelles reçoivent des valeurs par défaut dans la déstructuration. | [#edf99a1c55fc464d-2] |
| `frontend:components/timeline/EventPill.tsx:89-97` | Javadoc : Les attributs data-* servent de crochets d'assertion pour les tests unitaires et E2E, à la place d'un data-testid quand ce dernier fausserait les compteurs d'autres surfaces. | [#445c01228a8641d0-1] |
| `frontend:components/timeline/EventPill.tsx:105` | La date de référence d'un calcul de vue est injectée par une prop optionnelle today, avec repli sur new Date() quand elle est absente, et un verdict déjà calculé peut être passé par la prop past. | [#dd96f50d488b5db6-1] |
| `frontend:components/timeline/EventPill.tsx:128-140` | Une pastille de frise est un élément button natif qui reçoit tabIndex, onKeyDown, data-evt-nav et un pillRef pilotés par le parent pour la navigation au clavier en roving tabindex. | [#edf99a1c55fc464d-3] |
| `frontend:components/timeline/EventPill.tsx:177-187` | Les variables CSS dynamiques sont posées dans l'attribut style avec une assertion as string sur la clé, et l'encre de texte est calculée par eventInkColor. | [#36597638e4421a19-1] |
| `frontend:components/timeline/EventPill.tsx:193` | Les classes conditionnelles s'écrivent avec cn, en combinant des chaînes fixes et des expressions booléennes du type condition && 'classe'. | [#1d07d38ac4cbed8a-1] |
| `frontend:components/timeline/EventPill.tsx:207-213` | Le visibilité d'un texte pour les lecteurs d'écran est pilotée par un aria-hidden conditionnel, activé seulement quand le titre est répété à l'extérieur. | [#18900e33d2be201d-1] |
| `frontend:components/timeline/EventPill.tsx:241` | Le composant est aussi exporté par défaut en fin de fichier, en plus de son export nommé. | [#edf99a1c55fc464d-4] |
| `frontend:components/timeline/TimelineMobileLandscape.tsx:59-78` | Un composant de cette couche est typé React.FC avec une interface de props exportée portant le même nom suffixé Props. | [#67856327fe183f47-1] |
| `frontend:components/timeline/TimelineMobileLandscape.tsx:92-95` | Un composant reçoit son état et sa sélection par props optionnelles et retombe sur un hook instancié localement si rien n'est injecté, avec l'opérateur ?? sur chaque couple. | [#04e672237ca6c3ac-1] |
| `frontend:components/timeline/TimelineMobileLandscape.tsx:114` | Les textes sont lus avec un useTranslations sans namespace, et les clés sont écrites en chemin complet dans chaque appel t(). | [#7199ee9d4ab2140f-1] |
| `frontend:components/timeline/TimelineMobileLandscape.tsx:135` | Les icônes lucide-react reçoivent size, strokeWidth et aria-hidden explicites en props. | [#67856327fe183f47-2] |
| `frontend:components/timeline/TimelineMobileLandscape.tsx:170-172` | Commentaire : Un conteneur qui doit restaurer sa position de défilement utilise une ref callback fournie par le hook d'état plutôt qu'une ref objet. | [#3b8105f8632d86da-1] |
| `frontend:components/timeline/TimelineMobileLandscape.tsx:309-310` | Les listes virtualisées exposent aria-posinset et aria-setsize calculés sur la fenêtre complète de la liste. | [#67856327fe183f47-3] |
| `frontend:components/timeline/TimelineMobileLandscape.tsx:353` | Les classes conditionnelles se composent avec la fonction cn, en ajoutant une classe modificatrice par expression logique. | [#67856327fe183f47-4] |
| `frontend:components/timeline/TimelineMobilePortrait.tsx:39` | Javadoc : Le composant est documenté par un bloc JSDoc en français qui cite le numéro d'issue, décrit ce qu'il partage avec la variante desktop et liste les attributs data-testid préservés. | [#d85fac870ff28d14-1] |
| `frontend:components/timeline/TimelineMobilePortrait.tsx:61-73` | Les props d'un composant sont typées par une interface nommée <Composant>Props, et l'état partagé optionnel y est déclaré en champs facultatifs. | [#52693afe876aa3f7-1] |
| `frontend:components/timeline/TimelineMobilePortrait.tsx:75` | Le composant est déclaré en export const typé React.FC<NomProps> avec déstructuration des props dans la signature. | [#d85fac870ff28d14-2] |
| `frontend:components/timeline/TimelineMobilePortrait.tsx:88-99` | Les hooks d'état sont toujours appelés, puis la source est choisie avec injectedX ?? ownX, ce qui permet l'injection depuis un parent ou l'auto-instanciation. | [#c01e8acc80aad3e1-1] |
| `frontend:components/timeline/TimelineMobilePortrait.tsx:102-106` | Les refs et callbacks de ref sont extraits de l'objet d'état par déstructuration avant le JSX, et non passés comme objet entier. | [#8a78b77a5c1cedaf-1] |
| `frontend:components/timeline/TimelineMobilePortrait.tsx:109-112` | Les valeurs dérivées de l'état sont calculées par useMemo avec une dépendance explicite sur la propriété source. | [#948ad65b0c41f9f2-1] |
| `frontend:components/timeline/TimelineMobilePortrait.tsx:119` | Les classes CSS suivent une nomenclature BEM avec le préfixe mt- (blocs mt-tlm, mt-zoom), appliquées par className et non par des classes utilitaires. | [#59ea93c6df4d6aae-1] |
| `frontend:components/timeline/TimelineMobilePortrait.tsx:125` | Les textes sont obtenus par const t = useTranslations() puis t() avec des clés pointées à namespace, par exemple dashboard.timeline.zoom.out. | [#dda6f6276678aa56-1] |
| `frontend:components/timeline/TimelineMobilePortrait.tsx:125-129` | Les icônes lucide-react reçoivent size, strokeWidth et aria-hidden="true", et les boutons icône portent un aria-label traduit. | [#f3b25383393d2071-1] |
| `frontend:components/timeline/TimelineMobilePortrait.tsx:250-255` | Le texte réservé aux lecteurs d'écran est rendu dans un span de classe sr-only et construit par t() avec des paramètres nommés comme category et count. | [#d5e5f7e7a031e1e9-1] |
| `frontend:components/timeline/TimelineMobilePortrait.tsx:295-297` | Les lignes d'une liste virtualisée portent role="listitem" avec aria-posinset et aria-setsize calculés sur le rang réel, et la liste parente porte role="list". | [#443f34d3d43fa8eb-1] |
| `frontend:components/timeline/TimelineMobilePortrait.tsx:302` | Les variables CSS sont passées dans style par clé calculée avec un cast as string, par exemple ['--mt-lane-extra' as string]. | [#ca2855e299952508-1] |
| `frontend:components/timeline/TimelineMobilePortrait.tsx:345` | Les classes conditionnelles sont composées avec le helper cn importé de '@/lib/utils', avec la forme condition && 'classe'. | [#d15e7ba8f717c784-1] |
| `frontend:components/timeline/TimelineMobilePortrait.tsx:360` | Les éléments interactifs portent un data-testid stable, conservé pour les tests E2E, à côté d'attributs data-* qui exposent l'état. | [#77e0abb34c17a1ae-1] |
| `frontend:components/timeline/TimelineMobilePortrait.tsx:465` | Le composant est aussi réexporté par défaut en fin de fichier, en plus de l'export nommé. | [#d85fac870ff28d14-3] |
| `frontend:components/timeline/TimelineResponsive.tsx:4` | Les points de bascule responsive se décident avec le hook useMediaQuery et des requêtes CSS construites à partir des constantes exportées par @/lib/breakpoints. | [#81932248c96c248c-1] |
| `frontend:components/timeline/TimelineResponsive.tsx:11` | Les variantes d'un même écran (portrait, paysage) sont des fichiers frères du dossier, importés par leur nom avec un chemin relatif ./. | [#81932248c96c248c-2] |
| `frontend:components/timeline/TimelineResponsive.tsx:22` | Javadoc : Le choix entre desktop, portrait et paysage se fait dans un composant de commutation distinct de TimelineView. | [#81932248c96c248c-4] |
| `frontend:components/timeline/TimelineResponsive.tsx:25` | Javadoc : Les seuils de bascule sont documentés dans le fichier de constantes de breakpoints et non dans le composant qui les utilise. | [#81932248c96c248c-3] |
| `frontend:components/timeline/TimelineResponsive.tsx:42` | Javadoc : Le hook useMediaQuery renvoie false au premier rendu, si bien que la variante desktop est rendue par défaut avant l'hydratation. | [#281dd2bc5a0919be-1] |
| `frontend:components/timeline/TimelineResponsive.tsx:45` | Les requêtes média sont des constantes de module en majuscules, écrites en template string à partir des constantes de breakpoints. | [#27de39300b34233d-1] |
| `frontend:components/timeline/TimelineResponsive.tsx:66` | Chaque point de bascule est lu par un appel useMediaQuery sur une constante de requête nommée en majuscules et suffixée QUERY. | [#281dd2bc5a0919be-2] |
| `frontend:components/timeline/TimelineResponsive.tsx:73` | Les hooks d'état mobile sont instanciés sans condition au niveau du composant responsive, puis passés aux variantes mobiles par les props state, selection et gestures. | [#6641dccd835b8917-1] |
| `frontend:components/timeline/TimelineResponsive.tsx:79` | L'annonce de la période visible passe par useVisibleSpanAnnouncer, et un useEffect ne l'appelle qu'en mode mobile, avec une liste de dépendances explicite. | [#21a9de5849df229c-1] |
| `frontend:components/timeline/TimelineResponsive.tsx:106-112` | La variante paysage reçoit {...props}, les callbacks d'édition et de suppression, puis layout, state, selection et gestures en props explicites. | [#35c5b4c4bbe06121-1] |
| `frontend:components/timeline/TimelineResponsive.tsx:121-127` | La variante portrait reçoit le même jeu de props que la variante paysage, sans minimapForcedHidden. | [#40e6304eeb562cbf-1] |
| `frontend:components/timeline/TimelineResponsive.tsx:139` | Le rendu desktop transmet ...props à TimelineView, puis les props explicites layout, onEditEvent, onVisibleRangeChange et rangePadDays. | [#81932248c96c248c-6] |
| `frontend:components/timeline/TimelineSidebar.tsx:23-25` | Javadoc : Le composant de présentation ne possède aucun état : l'état est tenu par le composant parent et transmis par props, selon le commentaire de tête. | [#56eb23490740ca2a-1] |
| `frontend:components/timeline/TimelineSidebar.tsx:38` | Un palier de breakpoint est exporté sous forme de constante de requête média construite à partir de `BREAKPOINT_LG_PX`, puis lu par le hook `useMediaQuery`. | [#bbd5bd23f33149d5-1] |
| `frontend:components/timeline/TimelineSidebar.tsx:53-57` | Les props d'un composant de cette couche sont déclarées dans une interface `XxxProps` exportée, et une ref transmise par prop est typée `React.RefObject<HTMLElement \| null>`. | [#ca5e533ebdf507a0-1] |
| `frontend:components/timeline/TimelineSidebar.tsx:67` | Une liste de raccourcis partagée entre plusieurs surfaces est produite par une fonction exportée qui reçoit le traducteur `t` en paramètre, pour servir de source unique. | [#906d55a8bfe6dc66-1] |
| `frontend:components/timeline/TimelineSidebar.tsx:85-133` | La logique d'état d'un panneau est extraite dans un hook exporté `useTimelineSidebarPanel(enabled)` qui retourne `open`, `toggle`, `closeAndRestoreFocus`, `buttonRef` et `panelRef`. | [#27044b61cd31c6d5-1] |
| `frontend:components/timeline/TimelineSidebar.tsx:95-99` | Un changement de valeur dérivée se traite pendant le rendu avec le patron « valeur précédente » stockée dans un `useState`, et non par un `setState` dans un effet. | [#27044b61cd31c6d5-2] |
| `frontend:components/timeline/TimelineSidebar.tsx:129-130` | Un écouteur global posé dans un `useEffect` est retiré dans la fonction de nettoyage de ce même effet. | [#27044b61cd31c6d5-3] |
| `frontend:components/timeline/TimelineSidebar.tsx:136` | Un composant de présentation mémoïsé s'écrit `React.memo<Props>` autour d'une fonction nommée, exportée sous le même nom de constante. | [#56eb23490740ca2a-2] |
| `frontend:components/timeline/TimelineSidebar.tsx:144` | Le composant lit ses textes avec `useTranslations` sur le namespace `dashboard.timeline` et appelle `t` avec des clés relatives comme `sidebar.label`. | [#6798fb518da1d1d7-1] |
| `frontend:components/timeline/TimelineSidebar.tsx:157-158` | Les blocs sont des `section` de classe BEM `mt-tlv-side__*`, étiquetés par `aria-labelledby` pointant vers un identifiant dérivé de la prop `id`. | [#56eb23490740ca2a-3] |
| `frontend:components/timeline/TimelineSidebar.tsx:191-205` | Un bouton de filtre à bascule expose son état par `aria-pressed`, nomme son libellé par `aria-label` avec des paramètres de traduction, et porte un `data-testid` `timeline-sidebar-*`. | [#56eb23490740ca2a-4] |
| `frontend:components/timeline/TimelineSidebar.tsx:207-211` | Une couleur de catégorie absente se traduit par `data-color="none"` sans style inline, le contour neutre étant peint par le CSS, et une couleur présente se pose en style inline et en attribut `data-color="set"`. | [#56eb23490740ca2a-5] |
| `frontend:components/timeline/lib.ts:3` | Un adaptateur de la frise délègue au helper partagé importé depuis '@/lib/isPastEvent' sans dupliquer sa logique. | [#fb3352df9b249e25-1] |
| `frontend:components/timeline/lib.ts:55-59` | Le libellé accessible reçoit la locale et une fonction t en paramètres, au lieu de lire le contexte i18n. | [#572364eced6bde67-1] |
| `frontend:components/timeline/lib.ts:60-62` | Les dates de l'aria-label sont formatées par Intl.DateTimeFormat avec la locale reçue et le style medium. | [#572364eced6bde67-2] |
| `frontend:components/timeline/lib.ts:63` | Les clés de statut sont construites par template littéral à partir du statut de l'événement. | [#572364eced6bde67-3] |
| `frontend:components/timeline/lib.ts:76-78` | Les clés de récurrence sont dérivées de l'enum en majuscules par toLowerCase. | [#572364eced6bde67-4] |
| `frontend:components/timeline/lib.ts:103-108` | Le contraste est vérifié par contrastRatio contre WCAG_AA_NORMAL, sur l'encre renvoyée par contrastInk. | [#c33919bf7624456f-1] |
| `frontend:components/timeline/lib.ts:124-130` | renderedEventColor renvoie la couleur d'origine si elle est absente ou si l'événement n'est pas archivé, sinon la version grisée. | [#9c6a83fbe05b2548-1] |
| `frontend:components/timeline/lib.ts:147-149` | L'encre d'un libellé est calculée par contrastInk sur la couleur rendue, et non sur la couleur d'origine. | [#6cfa1868602b9944-1] |
| `frontend:components/timeline/lib.ts:157-163` | Le champ categoryColor est optionnel et nullable, et se lit via le helper categoryColorsOf. | [#2906e13f8e73b860-1] |
| `frontend:components/timeline/lib.ts:178-181` | Les bornes de jours sont construites en calendrier local avec new Date(année, mois, jour), puis la fin est fixée à 23:59:59.999. | [#13158b9b0364ad7c-1] |
| `frontend:components/timeline/lib.ts:214-229` | Le libellé de jour est découpé en jetons par formatToParts, et le quantième retombe sur date.getDate() si aucune part day n'existe. | [#7f7a9f16934ade04-1] |
| `frontend:components/timeline/lib.ts:231-239` | Le groupement renvoie un Record de tableaux construit par insertion, dans l'ordre d'arrivée des ressources. | [#db99c41fe5cdba42-1] |
| `frontend:components/timeline/lib.ts:253-260` | La couleur d'une catégorie est la première valeur non nulle rencontrée parmi ses ressources. | [#6af8d64cda9a962a-1] |
| `frontend:components/timeline/lib.ts:270-285` | Les compteurs par catégorie rattachent chaque événement à sa catégorie via une Map indexée par l'identifiant de ressource. | [#3d2a2a1ba037b9fd-1] |
| `frontend:components/timeline/lib.ts:288-297` | Les classes de fond de statut sont des classes Tailwind arbitraires qui pointent vers les variables --color-* du design system. | [#fba4633617d5975f-1] |
| `frontend:components/timeline/lib.ts:336-345` | L'index d'un jour est calculé par différence de millisecondes arrondie, et la première couleur rencontrée reste dominante. | [#dc59990a86b77b5a-1] |
| `frontend:components/timeline/lib.ts:361-369` | La semaine commence le lundi, avec un décalage calculé par (getDay() + 6) % 7. | [#eb6cae0c8c5c00ad-1] |
| `frontend:components/timeline/lib.ts:382-386` | Les événements sont filtrés par début dans les bornes, en excluant les dates invalides, puis triés par date de début. | [#1b0b4af954c45eb8-1] |
| `frontend:components/timeline/useFocusTrap.ts:28` | Les éléments focusables sont listés dans une constante de sélecteur CSS partagée par le focus initial et la boucle Tab. | [#63c3201770e280f1-1] |
| `frontend:components/timeline/useFocusTrap.ts:30-34` | Un hook de focus-trap prend une RefObject de conteneur, un booléen active et un callback onEscape optionnel, et il est exporté en nommé et par défaut. | [#a7643996dcc58e88-1] |
| `frontend:components/timeline/useFocusTrap.ts:39-44` | Le dernier callback onEscape est copié dans une ref par useLayoutEffect sans dépendances, et le handler keydown lit cette ref, si bien que l'effet ne dépend que de containerRef et active. | [#a7643996dcc58e88-2] |
| `frontend:components/timeline/useFocusTrap.ts:58` | Le handler Escape ignore la frappe déjà consommée par une couche superposée en testant e.defaultPrevented avant d'agir. | [#a7643996dcc58e88-3] |
| `frontend:components/timeline/useFocusTrap.ts:91` | Le cleanup de l'effet restaure le focus sur l'élément qui était actif avant l'activation du piège. | [#a7643996dcc58e88-4] |
| `frontend:components/timeline/useTimelineMobileSelection.ts:15-28` | Un hook partagé de cette couche exporte une interface nommée qui décrit son retour, une fonction nommée qui s'appuie sur useState, et un export par défaut du même hook. | [#d398f3bfa616b86d-1] |
| `frontend:components/timeline/useTimelineMobileState.ts:33-39` | Le hook réutilise les primitives importées de zoom.ts et de virtualization.ts sans en faire de copie locale. | [#dfb18d9a645318da-6] |
| `frontend:components/timeline/useTimelineMobileState.ts:127` | Un hook de cette couche déclare son retour par une interface exportée nommée sur le modèle useX, avec une fonction nommée exportée. | [#b365323dbb9b0caf-1] |
| `frontend:components/timeline/useTimelineMobileState.ts:200` | L'état de zoom passe par useReducer avec un reducer pur importé d'un module partagé, sans duplication entre vues. | [#dfb18d9a645318da-2] |
| `frontend:components/timeline/useTimelineMobileState.ts:208` | L'horloge est injectable par un paramètre optionnel today de type Date, avec repli sur new Date() mémorisé dans un useMemo. | [#dfb18d9a645318da-1] |
| `frontend:components/timeline/useTimelineMobileState.ts:211` | Les valeurs dérivées se calculent avec useMemo, dont les dépendances sont listées explicitement dans le tableau. | [#dfb18d9a645318da-3] |
| `frontend:components/timeline/useTimelineMobileState.ts:241` | Javadoc : Le défilement se pose par affectation de scrollLeft et non par scrollTo, car jsdom n'implémente pas Element.scrollTo. | [#dfb18d9a645318da-4] |
| `frontend:components/timeline/useTimelineMobileState.ts:245` | Commentaire : Les refs lues par les gestionnaires d'événements sont écrites dans un useInsertionEffect et non pendant le rendu. | [#5c8e4e8015a24e8d-1] |
| `frontend:components/timeline/useTimelineMobileState.ts:265` | Le useLayoutEffect de re-projection du zoom est déclaré avant useTimelineViewport dans le hook, pour que ses effets s'exécutent en premier. | [#703c2ba0fd22d08a-1] |
| `frontend:components/timeline/useTimelineMobileState.ts:409` | Les événements de scroll sont coalescés à une mesure par frame via requestAnimationFrame, et la frame en attente est annulée au démontage. | [#5345237c0075cb86-1] |
| `frontend:components/timeline/useTimelineMobileState.ts:439-448` | Les actions de défilement sont des useCallback qui lisent scrollRef.current, puis affectent directement scrollLeft. | [#0de5b102394201b1-1] |
| `frontend:components/timeline/useTimelineMobileState.ts:478` | Une ref callback est enveloppée dans useCallback à identité stable, reçoit le nœud à l'attachement et null au détachement. | [#b7c4cf7678fd1f79-1] |
| `frontend:components/timeline/useTimelineMobileState.ts:525-532` | Au premier attachement du conteneur, le centrage initial exprime la position du jour en repère rail, en ajoutant MOBILE_LANE_TRACK_OFFSET_PX. | [#90033c8ea38bcd1d-1] |
| `frontend:components/timeline/useTimelineMobileState.ts:595` | Le hook est aussi exporté par défaut, en plus de son export nommé. | [#dfb18d9a645318da-5] |
| `frontend:components/timeline/useTimelineViewport.ts:41-67` | Un hook expose son retour par une interface nommée TimelineViewport, avec les valeurs et les fonctions documentées une par une en JSDoc. | [#ea6c44a2cb54ac28-1] |
| `frontend:components/timeline/useTimelineViewport.ts:130-138` | Le hook reçoit les refs DOM typées RefObject<HTMLDivElement \| null> et une clé de géométrie de type string qui force une remesure quand elle change. | [#6b0864e09f9f7ade-1] |
| `frontend:components/timeline/useTimelineViewport.ts:140-147` | Un miroir de l'état est tenu dans un ref et mis à jour dans un useLayoutEffect, et non pendant le rendu. | [#449ade5979028c45-1] |
| `frontend:components/timeline/useTimelineViewport.ts:155-165` | Les fonctions passées aux effets sont mémoïsées par useCallback avec leurs refs et callbacks en dépendances. | [#f7d7da7729a53a55-1] |
| `frontend:components/timeline/useTimelineViewport.ts:164-175` | Quand la largeur mesurée du conteneur est nulle, le hook publie UNBOUNDED_BAND avec measurable à false, ce qui rend tous les éléments sans fenêtrage. | [#f7d7da7729a53a55-2] |
| `frontend:components/timeline/useTimelineViewport.ts:197-198` | L'identité de l'objet metrics est conservée quand les trois hauteurs sont inchangées, en comparant avec metricsEqual avant de republier. | [#bb9efe9086b3ab09-1] |
| `frontend:components/timeline/useTimelineViewport.ts:200-203` | Une bande n'est recalculée avec expandBand et OVERSCAN_X_PX que si la fenêtre visible n'est plus couverte, ou si force ou wasUnmeasurable est vrai. | [#137954829b5b3d5f-1] |
| `frontend:components/timeline/useTimelineViewport.ts:209-217` | Le setState est ignoré quand les bandes et les métriques sont égales aux valeurs précédentes. | [#f7d7da7729a53a55-3] |
| `frontend:components/timeline/useTimelineViewport.ts:222-230` | Les événements de scroll sont coalescés en une mesure par frame via requestAnimationFrame, avec un identifiant tenu dans frameRef. | [#dbfa531a97aa251f-1] |
| `frontend:components/timeline/useTimelineViewport.ts:252-258` | Un événement scroll n'est retenu que si sa cible contient le conteneur de la frise, par target.contains(scrollEl). | [#777b11631300438a-1] |
| `frontend:components/timeline/useTimelineViewport.ts:263-277` | Le hook écoute scroll en phase de capture sur window avec passive à true, et au cleanup retire les listeners et annule le rAF en attente. | [#027bd4c6e149b77c-1] |
| `frontend:components/timeline/useTimelineViewport.ts:273` | Le rAF en attente est annulé avec cancelAnimationFrame au démontage, puis frameRef est remis à null. | [#14feda724e947bd1-1] |
| `frontend:components/timeline/useTimelineViewport.ts:292-306` | Un recalage différé est planifié par setTimeout, relancé à chaque appel après clearTimeout, et annulé au démontage dans un useEffect de nettoyage. | [#8fe872292eea7c4a-1] |
| `frontend:components/timeline/useTimelineViewport.ts:310-333` | ensureVisible élargit les bandes par un setState à updater fonctionnel qui renvoie previous quand rien ne change. | [#53ba1ee5a43a4f46-1] |
| `frontend:components/timeline/useTimelineViewport.ts:346` | Le hook est exporté en nommé et par défaut en fin de fichier. | [#6b0864e09f9f7ade-2] |
| `frontend:components/timeline/useVisibleSpanAnnouncer.ts:9-13` | Un hook de cette couche est une fonction nommée exportée, qui garde la dernière valeur dans useRef et la remet à null dans un useEffect dépendant du callback. | [#adfed32dae9b5d65-1] |
| `frontend:components/timeline/useVisibleSpanAnnouncer.ts:14-22` | Le callback retourné ne fait rien sans onChange, ignore une valeur identique à la précédente grâce à isSameSpan, puis appelle onChange, le tout dans useCallback. | [#adfed32dae9b5d65-2] |
| `frontend:components/timeline/virtualization.ts:1-2` | Les modules de timeline importent les types avec import type et les autres modules par chemin relatif './'. | [#47cf5f81b5204819-1] |
| `frontend:components/timeline/virtualization.ts:5` | Javadoc : Le module de virtualisation est un cœur pur, sans React ni DOM, dont la doc de tête le décrit comme tel. | [#f2765920e43bd9ad-1] |
| `frontend:components/timeline/virtualization.ts:36` | Les constantes de bande sont typées par l'interface Band et déclarées en export const avec une annotation de type explicite. | [#d69a9b124763ea20-1] |
| `frontend:components/timeline/virtualization.ts:47-53` | Javadoc : Les bandes du premier rendu sont des constantes et jamais dérivées de window, afin que le rendu serveur et le premier rendu client restent identiques. | [#dacb1b5a8f6a248f-1] |
| `frontend:components/timeline/virtualization.ts:163-170` | Une recherche dichotomique privée, non exportée, prend lo, hi et un prédicat monotone, et renvoie le plus petit indice vérifiant le prédicat. | [#d0897c6440967ef6-1] |
| `frontend:components/timeline/virtualization.ts:228` | Une liste vide partagée est exposée comme constante gelée avec Object.freeze et typée readonly. | [#9b8daa52dc1f28bf-1] |
| `frontend:components/timeline/zoom.ts:1-4` | Les imports de cette couche utilisent l'alias de chemin `@/` pour les types et les libellés partagés. | [#d3e7de6600125811-1] |
| `frontend:components/timeline/zoom.ts:6-14` | Javadoc : Ce module regroupe la logique pure de la frise (fenêtre temporelle, positions, graduations), sans React ni réseau, et le composant la consomme via useReducer. | [#f02226708c0f8bfc-1] |
| `frontend:components/timeline/zoom.ts:16-18` | Les niveaux de zoom sont déclarés comme tableau constant, et le type ZoomLevel en est dérivé par indexation de typeof. | [#edc04ecd4da1520e-1] |
| `frontend:components/timeline/zoom.ts:25-31` | Les constantes par niveau de zoom sont des Record indexés par ZoomLevel. | [#452446ec95bdf094-1] |
| `frontend:components/timeline/zoom.ts:72-101` | Un reducer pur prend un état et une action à union discriminée sur type, puis renvoie un nouvel objet construit par spread, ou l'état inchangé dans le cas par défaut. | [#1ea3915a8a95ff10-2] |
| `frontend:components/timeline/zoom.ts:94-97` | Commentaire : Le cas FIT renvoie toujours un objet neuf, même à valeurs égales, pour forcer un nouveau rendu. | [#406ceaa5d3e7de31-1] |
| `frontend:components/timeline/zoom.ts:170-198` | Le zoom continu suit le même patron de reducer, avec une échelle pxPerDay bornée par la fonction zoomTo et des actions ZOOM_BY et FIT. | [#31b3a8d3e556ff35-1] |
| `frontend:components/timeline/zoom.ts:243-253` | Les formateurs Intl sont mis en cache dans une Map par locale, et réutilisés à chaque formatage. | [#33d65cf35d54d8f6-1] |
| `frontend:components/timeline/zoom.ts:300-303` | L'écart en jours entre deux dates se calcule en minuit local via startOfDay, puis Math.round sur la différence en millisecondes divisée par MS_PER_DAY. | [#cad2170f51fa3218-1] |
| `frontend:components/timeline/zoom.ts:632-646` | positionEvents compose indexEventsByResource (géométrie en jours, indépendante du zoom) et scaleEventPositions (échelle en pixels), et les appelants sensibles au zoom appellent les deux passes séparément. | [#3e932b1497511b9c-1] |
| `frontend:components/timeline/zoom.ts:855-865` | Les couleurs de statut passent par des variables CSS de tokens du design system, et non par des valeurs codées en dur. | [#9bbd454190ee993b-1] |
| `frontend:contexts/AuthContext.tsx:13-28` | Les fichiers de contexte importent les services par l'alias @/services/ et les types avec le mot-clé import type. | [#a376aa19524a5f69-1] |
| `frontend:contexts/AuthContext.tsx:36-38` | Les erreurs journalisées passent par la fonction safeErrorMessage, qui renvoie le message d'une Error ou la chaîne 'unknown error', et l'objet erreur brut n'est jamais journalisé. | [#f0743ae2811da4ab-1] |
| `frontend:contexts/AuthContext.tsx:74` | Le contexte d'authentification est créé avec un type de la forme XContextType \| null et une valeur par défaut null. | [#17e649e280d15532-1] |
| `frontend:contexts/AuthContext.tsx:89-97` | Les valeurs lues hors rendu par des callbacks sont portées par des useRef, et tout changement de user passe par la fonction commitUser qui met à jour le ref et le state ensemble. | [#b1e27c2cc2aad1cc-1] |
| `frontend:contexts/AuthContext.tsx:93-97` | La fonction commitUser est un useCallback qui écrit dans le ref puis appelle setUser. | [#b1e27c2cc2aad1cc-2] |
| `frontend:contexts/AuthContext.tsx:105-122` | Le chargement du user est un useCallback en try/catch/finally : en erreur il journalise avec un libellé court et safeErrorMessage, publie null, et remet loading à false dans le finally. | [#dfc0144d9d3416d2-1] |
| `frontend:contexts/AuthContext.tsx:128-138` | Commentaire : La session est restaurée au montage par un useEffect qui appelle loadUser depuis le serveur, sans stockage local de l'utilisateur. | [#8a0daaa5f407f898-1] |
| `frontend:contexts/AuthContext.tsx:136` | Commentaire : Une suppression ESLint est ciblée sur une seule règle, avec le motif écrit après le séparateur --. | [#48024a2a0fa41f86-1] |
| `frontend:contexts/AuthContext.tsx:151-177` | Les écritures asynchrones sont numérotées par un compteur ref, et seule la réponse du dernier appel émis est recopiée dans l'état, après contrôle de l'identifiant du user courant. | [#4a8f5cc5f6dbd604-1] |
| `frontend:contexts/AuthContext.tsx:158-161` | Un appel de service qui gère lui-même son erreur passe la constante HANDLES_SERVER_ERROR_INLINE en second argument pour désactiver le toast global d'erreur serveur. | [#8abfede98026db4d-2] |
| `frontend:contexts/AuthContext.tsx:212-232` | La fonction login journalise l'échec avec safeErrorMessage puis relance l'erreur avec throw error, pour que l'écran puisse la mapper vers un message inline (register suit le même schéma). | [#a73bcbbbd218dbe5-1] |
| `frontend:contexts/AuthContext.tsx:266-269` | La valeur du contexte est mémoïsée avec useMemo, et ses dépendances listent chaque donnée et chaque fonction exposée. | [#39b2701bc587dcb9-1] |
| `frontend:contexts/AuthContext.tsx:271-277` | Un second provider de contexte, celui du thème, est imbriqué dans le provider principal pour injecter une fonction de persistance dans un hook d'un autre module. | [#a0f226f37e480178-2] |
| `frontend:contexts/AuthContext.tsx:284-290` | Le hook consommateur lit le contexte avec useContext, lève une erreur explicite si la valeur est null (hook appelé hors provider) et renvoie la valeur sinon. | [#f5fbb7ad9178a368-1] |
| `frontend:contexts/NetworkStatusContext.tsx:53-55` | Le contexte réseau a une valeur par défaut exportée en mode fail-open (en ligne, sans erreur), et son hook useNetworkStatus n'a pas de garde de provider contrairement à useAuth. | [#eea9101b867d8ce5-1] |
| `frontend:contexts/NetworkStatusContext.tsx:59-73` | L'état en ligne démarre à true et est synchronisé avec navigator.onLine dans un useEffect, qui écoute les événements online et offline et nettoie ses écouteurs au démontage. | [#79aa293ed4a0d313-1] |
| `frontend:contexts/NetworkStatusContext.tsx:75-79` | L'état externe du store réseau est lu avec useSyncExternalStore, avec subscribe et getIssue, et une fonction getServerSnapshot qui renvoie null côté serveur. | [#fe927b263474ae30-1] |
| `frontend:contexts/NetworkStatusContext.tsx:81-105` | La fonction retry relance par refetchQueries uniquement les requêtes de type active dont le state.status vaut error, puis remet le store à zéro et l'état isRetrying à false dans un finally. | [#bd5516099d5c34f6-1] |
| `frontend:contexts/QueryProvider.tsx:1-3` | Les fichiers de contexte commencent par la directive 'use client' et importent les hooks React directement depuis 'react'. | [#6bb76eee3fee0bd9-1] |
| `frontend:contexts/QueryProvider.tsx:22-35` | Le QueryClient est créé dans un useState à initialisation paresseuse, afin qu'une seule instance vive par montage du composant. | [#6bb76eee3fee0bd9-2] |
| `frontend:hooks/useArchiveProduct.ts:49` | Javadoc : Une mutation ne capture pas l'erreur axios, elle la laisse rejeter pour que le dialog appelant l'affiche en ligne, et aucune invalidation n'a lieu sur échec. | [#6444084be90fe31a-1] |
| `frontend:hooks/useArchiveProduct.ts:59` | Une mutation de hook est écrite en forme objet TanStack Query v5, avec mutationKey, mutationFn et onSuccess passés à useMutation avec les types génériques de résultat, d'erreur et de variables. | [#6444084be90fe31a-2] |
| `frontend:hooks/useArchiveProduct.ts:70` | La fonction de mise à jour de setQueryData retire le produit de la liste en filtrant par id, via previous?.filter. | [#faaa9addb1339745-1] |
| `frontend:hooks/useArchiveProduct.ts:73` | Sur succès, la mutation retire d'abord l'élément du cache de liste par setQueryData puis invalide par préfixe queryKeys.products.all et queryKeys.categories.all. | [#6444084be90fe31a-3] |
| `frontend:hooks/useArchiveProduct.ts:84-87` | isArchiveMutationOf est un helper qui renvoie un prédicat de mutation lisant productId dans mutation.state.variables, partagé entre la lecture et le retrait de la trace d'archivage. | [#c5820554da2130c5-1] |
| `frontend:hooks/useArchiveProduct.ts:100` | Une clé de mutation exportée (archiveProductMutationKey) permet de relire l'état d'une mutation depuis un autre composant via useMutationState avec un filtre sur mutationKey et un predicate sur les variables. | [#d2561f92d786aa1e-1] |
| `frontend:hooks/useArchiveProduct.ts:105` | Le predicate de useIsProductArchivedHere combine le prédicat isArchiveMutationOf avec un statut pending ou success. | [#d2561f92d786aa1e-2] |
| `frontend:hooks/useArchiveProduct.ts:108` | useIsProductArchivedHere sélectionne le statut de chaque mutation retenue par le filtre via l'option select de useMutationState. | [#d2561f92d786aa1e-3] |
| `frontend:hooks/useArchivedProductDetail.ts:1-3` | Les hooks de lecture de cette couche sont des fichiers 'use client' qui importent useQuery depuis @tanstack/react-query. | [#6a740351cac23fc7-1] |
| `frontend:hooks/useArchivedProductDetail.ts:9-13` | Un helper local httpStatusOf lit le code HTTP d'une erreur axios et renvoie undefined lorsqu'il n'y a pas de réponse. | [#2b780f211d0c3494-1] |
| `frontend:hooks/useArchivedProductDetail.ts:20-23` | La fonction de relance exportée shouldRetryArchivedDetail(failureCount, error) n'autorise une relance unique que pour les erreurs 5xx et les erreurs sans réponse. | [#4574b23b5b5ac6d0-1] |
| `frontend:hooks/useArchivedProductDetail.ts:26` | Javadoc : Les blocs JSDoc des hooks commencent par le numéro d'issue suivi d'un tiret et d'une phrase en français. | [#6a740351cac23fc7-2] |
| `frontend:hooks/useArchivedProductDetail.ts:32-38` | Le hook de lecture passe la fonction shouldRetryArchivedDetail à l'option retry de useQuery. | [#6a740351cac23fc7-3] |
| `frontend:hooks/useArchivedProductDetail.ts:34` | La clé de requête vient de la fabrique queryKeys.products.archivedDetail, avec userId ?? '' lorsque l'identifiant est absent. | [#6a740351cac23fc7-4] |
| `frontend:hooks/useArchivedProductDetail.ts:35` | La fonction de requête appelle getArchivedProductDetail du service productService avec userId casté en string. | [#6a740351cac23fc7-5] |
| `frontend:hooks/useArchivedProductDetail.ts:36` | La requête est désactivée tant que userId est absent ou que productId n'est pas un UUID, le test passant par isUuid de @/lib/uuid. | [#6a740351cac23fc7-6] |
| `frontend:hooks/useArchivedProducts.ts:15-20` | Un hook de requête expose une fonction nommée prenant userId \| undefined, construit sa queryKey via queryKeys, et désactive la requête avec enabled: Boolean(userId). | [#475836769764d23d-1] |
| `frontend:hooks/useAssignProductCategory.ts:27-30` | Javadoc : Le JSDoc indique que l'intercepteur apiClient signale déjà les 400, 401 et 500, et que la vue passe les options inline (HANDLES_FORBIDDEN_INLINE) pour traiter le 403. | [#edf5993ca3440446-1] |
| `frontend:hooks/useAssignProductCategory.ts:36-37` | Les clés de cache sont calculées en tête du hook à partir de queryKeys, avec products.withEvents pour les produits et categories.all pour les catégories. | [#edf5993ca3440446-2] |
| `frontend:hooks/useAssignProductCategory.ts:39` | Le hook de mutation déclare explicitement les quatre types de useMutation, le contexte étant un type local Snapshot. | [#edf5993ca3440446-3] |
| `frontend:hooks/useAssignProductCategory.ts:40-43` | mutationFn rejette avec une Error 'userId manquant' lorsque userId est absent, sinon appelle updateProduct avec les options d'erreur reçues par le hook. | [#edf5993ca3440446-4] |
| `frontend:hooks/useAssignProductCategory.ts:44-79` | onMutate annule les requêtes des deux clés avec cancelQueries, lit les caches avec getQueryData, puis applique la mise à jour optimiste avec setQueryData. | [#6a14cfdb9ad482b4-1] |
| `frontend:hooks/useAssignProductCategory.ts:78` | onMutate renvoie l'instantané { products, categories } comme contexte de mutation, relu ensuite par onError. | [#6a14cfdb9ad482b4-2] |
| `frontend:hooks/useAssignProductCategory.ts:86-89` | onError restaure chaque cache depuis le contexte d'instantané, uniquement lorsque la valeur de ce cache est présente. | [#8792a8bb111b46db-1] |
| `frontend:hooks/useAssignProductCategory.ts:90-93` | onSettled invalide la clé categories.all et le préfixe products.all, en cas de succès comme en cas d'échec. | [#039126d0cb7fd1b4-1] |
| `frontend:hooks/useAuth.ts:1-7` | Le hook useAuth est une simple façade qui ré-exporte le hook du contexte AuthContext, sans état propre. | [#4bb95549b6c19e52-1] |
| `frontend:hooks/useCategories.ts:1-25` | Un hook de lecture importe la clé de cache depuis queryKeys (de @/lib/query-keys), appelle le service comme queryFn et expose un paramètre enabled booléen avec valeur par défaut true. | [#b74b5ae3b5d7b964-1] |
| `frontend:hooks/useCategories.ts:20-24` | Le hook de lecture utilise useQuery avec une clé centralisée queryKeys.categories.all, une queryFn de service et enabled passé tel quel. | [#b74b5ae3b5d7b964-2] |
| `frontend:hooks/useCreateCategory.ts:16-18` | Javadoc : La documentation du hook indique que la forme objet useMutation({ mutationFn }) est la forme imposée, et que le composant lit le statut HTTP de l'erreur. | [#76f1ca331e29c818-1] |
| `frontend:hooks/useCreateCategory.ts:20-28` | Un hook de mutation accepte un options optionnel de type InlineErrorOptions et le transmet au service appelé dans mutationFn. | [#76f1ca331e29c818-2] |
| `frontend:hooks/useCreateCategory.ts:25-27` | Après une mutation réussie, le hook invalide la clé queryKeys.categories.all pour rafraîchir les listes qui en dépendent. | [#e9c670ebdfda0644-1] |
| `frontend:hooks/useCreateProduct.ts:3` | Les hooks de mutation de cette couche importent useMutation et useQueryClient depuis @tanstack/react-query et déclarent la mutation en forme objet useMutation({ mutationFn }). | [#d11a1393e21ef55a-2] |
| `frontend:hooks/useCreateProduct.ts:31-35` | Après une mutation réussie, le hook invalide par queryKeys la clé de liste, puis la clé withEvents de l'utilisateur quand userId est défini, sans attendre le refetch. | [#ad6a52eb8fcc1a24-1] |
| `frontend:hooks/useCurrentUser.ts:27-41` | Un hook de requête peut relire un état déjà détenu par le contexte (AuthContext) dans sa queryFn, sans appel réseau, avec enabled fondé sur loading et placeholderData sur la valeur courante. | [#b06ccd6db54ce10c-1] |
| `frontend:hooks/useDeleteCategory.ts:29-39` | Un hook de mutation de suppression accepte options?: InlineErrorOptions, prend un objet de variables avec id et reassignToCategoryId optionnel, et le transmet au service. | [#9edab7cbd002bcdc-2] |
| `frontend:hooks/useDeleteCategory.ts:34-38` | Après suppression, le hook invalide à la fois queryKeys.categories.all et queryKeys.products.all, le second couvrant par préfixe les listes de produits. | [#36a903a593206682-1] |
| `frontend:hooks/useDensity.ts:25-32` | La lecture du localStorage est enveloppée dans un try/catch et retourne null si la valeur n'est pas valide ou si le stockage est bloqué. | [#079354f747ef4c65-1] |
| `frontend:hooks/useDensity.ts:38-41` | Un hook compatible SSR n'utilise la valeur persistée qu'une fois le hook useHydrated à vrai, et renvoie DEFAULT_DENSITY avant l'hydratation. | [#ba005718baeaff6c-1] |
| `frontend:hooks/useDensity.ts:47-50` | L'effet qui écrit un attribut sur document.documentElement est gardé par hydrated et dépend de density et hydrated. | [#ba005718baeaff6c-2] |
| `frontend:hooks/useDensity.ts:52-59` | L'écriture dans le localStorage est enveloppée dans un try/catch, et le choix reste appliqué à la session en cas d'échec. | [#37d909bf39856aa5-1] |
| `frontend:hooks/useExportFlow.ts:10-12` | Les appels réseau du hook passent par les fonctions nommées de la couche services, importées via l'alias @/services. | [#ee885d22ba15ca33-1] |
| `frontend:hooks/useExportFlow.ts:18` | Les types et constantes de schéma sont importés depuis l'alias @/lib/schemas, le type étant désigné par un import inline type. | [#ee885d22ba15ca33-4] |
| `frontend:hooks/useExportFlow.ts:20-21` | Javadoc : Le hook est documenté par un bloc de commentaire qui décrit la machine à états, ses étapes et sa séparation de la présentation. | [#ee885d22ba15ca33-5] |
| `frontend:hooks/useExportFlow.ts:36` | Les phases du flux sont une union de littéraux de chaîne exportée (ExportPhase), sans enum. | [#2e584b4a98d0a99a-1] |
| `frontend:hooks/useExportFlow.ts:39` | Les erreurs exposées au composant sont typées par une union de clés littérales (ExportErrorKey) plutôt que par un message texte. | [#92a79ef662f3afb4-1] |
| `frontend:hooks/useExportFlow.ts:41` | L'intervalle de polling est une constante de module nommée en majuscules, exprimée en millisecondes. | [#ed9b1d59ca2728a9-1] |
| `frontend:hooks/useExportFlow.ts:43` | Le retour du hook est déclaré par une interface exportée (UseExportFlowResult) plutôt que par un type inline. | [#0ca0a9409c2d6597-1] |
| `frontend:hooks/useExportFlow.ts:71` | Un flux multi-étapes est géré par des useState locaux pour la phase et les données, avec des useMutation pour les appels d'écriture et un useQuery pour le polling, et il expose un objet de retour typé par une interface UseExportFlowResult. | [#763cbc40b17636a5-1] |
| `frontend:hooks/useExportFlow.ts:104` | Le polling passe par refetchInterval fonction qui renvoie false sur statut terminal COMPLETED ou FAILED et un intervalle constant sinon. | [#ee885d22ba15ca33-2] |
| `frontend:hooks/useExportFlow.ts:109` | Commentaire : Les transitions de phase issues du résultat du polling sont appliquées pendant le rendu, gardées par la phase courante, et non par setState dans un effet. | [#ee885d22ba15ca33-3] |
| `frontend:hooks/useExportFlow.ts:118` | Commentaire : Les commentaires de transition portent le numéro d'issue en tête, par exemple #266 ou #891. | [#ee885d22ba15ca33-6] |
| `frontend:hooks/useExportFlow.ts:119` | Le mapping d'un job en échec vers une clé d'erreur se fait par une expression ternaire sur errorCode, avec une clé générique par défaut. | [#ab534b6bcb3d333e-1] |
| `frontend:hooks/useExportFlow.ts:121` | Une erreur de requête du polling, hors statut terminal, bascule la phase en erreur avec la clé network. | [#4af614b64e37af65-1] |
| `frontend:hooks/useMediaQuery.ts:18-38` | Un hook lisant un media query est écrit avec useSyncExternalStore, un subscribe mémorisé par useCallback sur query, un getSnapshot et un serverSnapshot renvoyant false. | [#fde12194f4bd5717-1] |
| `frontend:hooks/useMediaQuery.ts:26-31` | L'abonnement au media query utilise addEventListener avec repli sur addListener pour les navigateurs anciens, et renvoie la fonction de désabonnement correspondante. | [#e8497c1c5907d5fc-1] |
| `frontend:hooks/useMediaQuery.ts:45` | Le hook est exporté à la fois en nommé et en export default. | [#fde12194f4bd5717-2] |
| `frontend:hooks/useProductsWithEvents.ts:23-29` | Un hook de lecture utilise useQuery en forme objet, la queryFn appelle le service axios existant, et enabled vaut Boolean(userId) pour éviter tout appel sans identifiant. | [#d3bf888bc230900f-1] |
| `frontend:hooks/useProductsWithEvents.ts:26` | La couche transport reste axios et TanStack Query n'ajoute que le cache, la déduplication et le refetch, en réutilisant les services existants comme queryFn. | [#d3bf888bc230900f-2] |
| `frontend:hooks/useRecurrencePreview.ts:7` | Les types de réponse et d'énumération du hook sont importés avec import type depuis '@/types/event'. | [#c2be5e83aee3d7d0-4] |
| `frontend:hooks/useRecurrencePreview.ts:37` | Le drapeau enabled d'une requête est calculé par Boolean de toutes les conditions requises avant appel, et le hook prend un objet de paramètres déstructuré. | [#c2be5e83aee3d7d0-1] |
| `frontend:hooks/useRecurrencePreview.ts:40` | La clé de requête est construite par queryKeys.events.recurrencePreview avec les paramètres de la récurrence, et la requête reçoit enabled. | [#c2be5e83aee3d7d0-2] |
| `frontend:hooks/useRecurrencePreview.ts:55` | Le hook est exporté en nommé et en export default. | [#c2be5e83aee3d7d0-3] |
| `frontend:hooks/useRestoreProduct.ts:6` | Un hook de mutation réutilise la clé et le prédicat exportés par useArchiveProduct.ts en les important depuis '@/hooks/useArchiveProduct'. | [#1b1a02d9d5690415-2] |
| `frontend:hooks/useRestoreProduct.ts:14` | Le code HTTP d'une erreur axios est lu par un helper local qui vérifie le type de l'erreur et de response sans recourir à any. | [#56e4abeb7a6a2796-1] |
| `frontend:hooks/useRestoreProduct.ts:49` | Un hook de mutation appelle useMutation avec les trois types génériques TData, TError et TVariables, puis un objet d'options. | [#1b1a02d9d5690415-3] |
| `frontend:hooks/useRestoreProduct.ts:50` | La mutation déclare sa mutationKey directement dans le hook sous forme de tableau littéral, sans constante exportée. | [#a0e2332d942f1478-2] |
| `frontend:hooks/useRestoreProduct.ts:57` | Les callbacks onSuccess de ces hooks reçoivent le résultat sous le nom _result et déstructurent productId depuis les variables. | [#77f596510ac6339f-1] |
| `frontend:hooks/useRestoreProduct.ts:60-67` | Le retrait des traces de mutation se fait par mutationCache.findAll avec un filtre mutationKey et un predicate, puis mutationCache.remove sur chaque résultat. | [#77f596510ac6339f-2] |
| `frontend:hooks/useRestoreProduct.ts:70` | La fiche archivée d'un produit est retirée du cache par removeQueries sur queryKeys.products.archivedDetail, dans un bloc conditionné par userId. | [#77f596510ac6339f-3] |
| `frontend:hooks/useRestoreProduct.ts:82` | En cas d'erreur 404 sur la restauration, le hook invalide la liste archivée pour la corriger, via le helper httpStatusOf. | [#1b1a02d9d5690415-1] |
| `frontend:hooks/useReturnFocus.ts:45-66` | Un hook de focus renvoie une paire de handlers onOpenAutoFocus et onCloseAutoFocus, mémorise l'élément actif à l'ouverture dans une ref, et ne rend le focus à la fermeture que si l'hôte n'a pas appelé preventDefault. | [#4c7b4f3a8f592b73-1] |
| `frontend:hooks/useReturnFocus.ts:60-63` | Au retour du focus, le hook ignore une cible déconnectée et appelle target.focus avec preventScroll à true. | [#4c7b4f3a8f592b73-2] |
| `frontend:hooks/useSectionAnimation.ts:26` | Un hook d'effet sélectionne les éléments du DOM par document.querySelectorAll après montage, sans ref transmise par les enfants. | [#3b3a70fba161f4bf-1] |
| `frontend:hooks/useSectionAnimation.ts:29-32` | Un hook qui s'appuie sur IntersectionObserver prévoit un repli qui ajoute immédiatement la classe visible quand l'API est absente. | [#3b3a70fba161f4bf-2] |
| `frontend:hooks/useSectionAnimation.ts:48` | L'effet retourne une fonction de nettoyage qui appelle observer.disconnect(). | [#3b3a70fba161f4bf-3] |
| `frontend:hooks/useSessionManager.ts:15-42` | Un hook de feature regroupe la requête de liste et les mutations de la même feature, et expose les données et les mutations dans un objet retourné. | [#091906fcc66cdfe2-1] |
| `frontend:hooks/useSessionManager.ts:25-33` | Les mutations de révocation réutilisent un même helper invalidate défini dans le hook comme callback onSuccess. | [#941a6502faefeca6-1] |
| `frontend:hooks/useSetEventArchived.ts:38-46` | Dans onError, une mutation extrait le statut HTTP de l'erreur et n'invalide la liste que pour un statut 409, les autres erreurs étant propagées sans invalidation. | [#2e5f9afb95d39ad1-1] |
| `frontend:hooks/useSettings.ts:25-93` | Un hook de feature récupère le user et les actions du contexte via useAuth, puis expose chaque mutation sous un nom de propriété dans l'objet retourné. | [#6dac2a8a2fc4cb7b-1] |
| `frontend:hooks/useSettings.ts:65-71` | Après un upload ou une suppression d'avatar, la mutation attend refreshUser du contexte puis invalide queryKeys.auth.me. | [#561ff0681dbe70af-1] |
