---
pack: frontend-app
kind: technical
name: Routes et pages Next.js
generated_at: 2026-12-23T22:36:30
generator: synth/1
base_sha256: b1f07f91d5a2c92e25636b6f29cfee7dde45a7e1bf6cc3946bab693429724d13
facts_in_base: 209
facts_in_pool: 209
facts_cited: 46
sections: frontend-app.sections.json
details: [frontend-app.details.md]
lang: fr
curated_at: 2026-12-23T22:36:30
curation: frontend-app.curation.json
---
## 1. Quand activer {#activate}

Ce pack s'active quand la demande ou le code touche l'un de ces éléments.

- Chemins : `^frontend-app:`

## 2. Lexique {#lexicon}

Aucun fait de la base ne relève de cette section.

## 3. Conventions {#rules}

### Invariants
- Le layout racine renvoie ses enfants sans `html` ni `body`. [#3da9c19469b4af1b-1]
- Sans layout au-dessus, `global-error.tsx` importe `globals.css`, embarque ses messages et lit la locale dans l'URL. [#a9a3bfc89eae1e73-1] [#35eb2e637ab761d4-1] [#eb3039b22898acac-1]
- Selon la javadoc, la 404 globale sonde la session sans `apiClient` ni `authService`, pour éviter leurs dépendances, et le code appelle `fetch`. [#34d67ae242ff007c-1] [#80cd31550d140647-1]
- Selon la javadoc, `TimelineEditHost` doit vivre sous un `AuthProvider`. [#87c5362de9ed8877-2]
### Pages protégées
- Les pages tableau de bord, produits et frise rendent `null` sans utilisateur obtenu par `useAuthGuard`, la fiche produit passe par `useAuth` avec redirection vers la connexion, et la page Réglages n'a pas de garde locale [#e518bdffdde4a66d-1] [#e518bdffdde4a66d-2] [#6e9d2c6ce79f8626-2]
- Selon un commentaire, la fiche produit n'a pas de chargement de session car `AppShell` attend la session avant de monter la page. [#6e9d2c6ce79f8626-3]
- Tableau de bord et frise lisent leurs données par `useDashboardData`. [#3f94c6415be399a0-1] [#1370ba4bb014b3f4-1]
### Fallbacks de chargement
- Selon la javadoc, un segment enfant qui veut un autre fallback déclare son `loading.tsx`, sinon il hérite de celui du parent. [#de7e2f0ed7095ba3-1]
- Selon la javadoc, celui du tableau de bord n'a qu'une région `role="status"`, ses autres squelettes étant `aria-hidden`. [#32dff7774a310336-1]
### Affichage responsive
- Le fallback du tableau de bord bascule par classes Tailwind, sans hook de média. [#60e83af7fd4c9b52-4]
### Pages d'authentification
- Les formulaires valident avec `zodResolver` et une fabrique de schéma de `lib/schemas/auth` qui reçoit `t`. [#161671a13789cc97-2] [#608c8c1c9eab8f9d-1]
- Les erreurs serveur dépendent du statut : 401 à la connexion, 409 à l'inscription (rattaché au nom d'utilisateur), 400 à la réinitialisation (jeton invalide). [#4169eeab8b96e08e-1] [#4928ecc974e583ab-1] [#957bbf1741462453-1]
- Un 429 passe par `rateLimitMessage` à la connexion et sur les deux pages de mot de passe. [#4169eeab8b96e08e-1] [#707df68a178d851d-1] [#957bbf1741462453-1]
- Dans register, login, forgot-password et reset-password, `use(params)` donne la locale des liens internes [#56dfc456ee1b1204-1] [#a21a50d5ce1127d0-1]
### Tests
- Les tests de mise en page analysent les classes Tailwind, car jsdom n'évalue pas le CSS. [#7a8549cd769f16c8-1]

## 4. Structure {#structure}

Aucun fait de la base ne relève de cette section.

## 5. Points d'entrée du socle {#surface}

Aucun fait de la base ne relève de cette section.

## 6. Fichiers critiques {#files}

Fichiers du pool au poids le plus élevé (12 sur 36), le poids étant la somme des scores de spécificité de leurs faits. Liste complète : annexe.

| Fichier | Faits | Sortes dominantes |
|---|---|---|
| `frontend-app:[locale]/register/page.tsx` | 12 | convention 11, suspicious 1 |
| `frontend-app:[locale]/(app)/dashboard/loading.tsx` | 12 | convention 11, config 1 |
| `frontend-app:global-not-found-screen.tsx` | 10 | convention 8, suspicious 2 |
| `frontend-app:[locale]/forgot-password/page.tsx` | 11 | convention 11 |
| `frontend-app:[locale]/login/page.tsx` | 9 | convention 8, suspicious 1 |
| `frontend-app:global-error.tsx` | 7 | convention 6, suspicious 1 |
| `frontend-app:[locale]/(app)/dashboard/loading.test.tsx` | 11 | test_case 5, convention 4, other 1 |
| `frontend-app:global-not-found.test.tsx` | 17 | test_case 16, suspicious 1 |
| `frontend-app:[locale]/(app)/products/loading.tsx` | 7 | convention 7 |
| `frontend-app:[locale]/(app)/products/page.tsx` | 6 | convention 6 |
| `frontend-app:[locale]/(app)/timeline/page.tsx` | 6 | convention 6 |
| `frontend-app:[locale]/terms/page.tsx` | 5 | convention 4, suspicious 1 |

## 7. Relations avec d'autres packs {#relations}

- Faits du pool par pack d'origine : frontend-app 209

## 8. Tests attendus {#tests}

- Sur un 429, la clé de délai reçoit les secondes tirées de `Retry-After`, et sans cet en-tête elle n'est pas traduite. [#0aa144c61675778b-2] [#69491cfdf4880b9d-1]
- Une erreur réseau de la sonde de `global-not-found` n'émet aucun toast et laisse l'URL inchangée. [#970d54c5ca43caab-6]
- Un fallback expose une seule région `status`, et celui des réglages n'emploie pas le libellé générique du spinner. [#d0b6197e7ba40a12-2] [#bdb2f28c8bff0c1c-2]
- Les tests de thème exigent des classes de tokens et interdisent certaines classes, sans calculer les couleurs. [#d5af1037d2064d58-1] [#5df4adccc1101e69-1]
- Les pages d'authentification gardent leurs contrôles dans les zones repérées par `data-testid`. [#582bb3aac6d48c3c-2] [#723eb26f3eb70ce8-3]
- Le mock de `next-intl` renvoie la clé (préfixée du namespace dans les fallbacks), donc les assertions portent sur des clés. [#32ebd2b5525d9f4f-2] [#d679d18eecb2b3a9-1]
- Une page serveur se teste en mockant `next-intl/server`, puis en attendant la page avec `params` en Promise avant `render`. [#fc2e5b3a95286f4d-1] [#fc2e5b3a95286f4d-2]

## 9. Questions ouvertes {#questions}

- Le titre de la page 404 non matchée doit-il rester non localisé ? Selon la javadoc de metadata, il reprend le titre d'avant #413 et ne doit pas être amélioré sans re-mesurer le décompte du prérendu, et le code exporte metadata depuis un Server Component parent sans autre précision. [#5152fca597b37a27-1] [#46f33cf1a8b53c3e-1] `frontend-app:global-not-found.tsx:49-63`
- L'absence du préfixe common sur la clé du titre d'inscription est-elle voulue ? La page register lit register.title alors que la page de connexion lit common.login.title. `frontend-app:[locale]/register/page.tsx:73` [#c054765bf94f4722-1]

## 10. Alertes {#alerts}

- Les pages global-error et global-not-found-screen posent la variable --font-ui en littéral inline sur la balise html, alors que fonts.ts exporte fontUiStyle comme source unique. Un changement de la police d'interface doit donc être répété à deux endroits, sinon ces écrans divergent du reste ⇒ modifier fonts.ts ne suffit pas, importer fontUiStyle ou mettre les deux littéraux à jour. `frontend-app:global-error.tsx:120-124` `frontend-app:global-not-found-screen.tsx:192-196` [#27d6940a021f46a6-1] [#4a72ffec01bdd565-1]
- Selon la javadoc, les messages 404 de global-not-found-screen sont une copie typée de notFound.* de errors.json, sans lien automatique. Modifier errors.json ne change pas cet écran : reporter à la main chaque changement de texte dans `frontend-app:global-not-found-screen.tsx:91-95`. [#da27a7b668cd53e5-1]
- Selon le commentaire, global-not-found-screen utilise des balises a et non des Link, car ce document remplace le layout racine et une navigation client repartirait d'un arbre sans providers. Ne pas remplacer ces liens par Link : `frontend-app:global-not-found-screen.tsx:210-216`. [#5ea3a89d38aab0d1-1]
- Selon la javadoc, error.tsx du segment [locale] doit rester un composant client avec les props error et reset imposées par Next. Ne pas en faire un composant serveur ni changer ces props : `frontend-app:[locale]/error.tsx:16-42`. [#4ac83ca054b2de57-6]

## 11. Couverture {#coverage}

- Fichiers du pack : 46 ; avec au moins un fait en base : 36 ; sans fait après remise en file : 0.
- Faits en base : 209, repris d'autres packs : +0, hors périmètre : -0, doublons écartés à la déduplication : -0, soit 209 dans le pool.
- Faits du pool venus d'un autre pack : 0 (par pack : section Relations).
- Destination des 209 faits du pool : Conventions 117 ; Tests attendus 70 ; Alertes / Questions ouvertes 18 ; annexe seule 2 ; écartés (sorte `other` ou inconnue) 2.
- Passe technique : scope 46 fichiers, lus 36 (78 %), non lus 10 : ce pack décrit le socle sur un échantillon, pas sur tout son scope.
- Base : sha256 b1f07f91d5a2…, générée le 2026-12-23.
