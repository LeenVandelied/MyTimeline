---
pack: frontend-app
kind: technical
name: Routes et pages Next.js
generated_at: 2026-12-07T10:05:56Z
generator: synth/1
base_sha256: fabd08bfe9fd25272e256ef172982e05cf9de2c83874a1020c80662fe9d36bee
facts_in_base: 144
facts_in_pool: 144
facts_cited: 46
sections: frontend-app.sections.json
details: [frontend-app.details.md]
lang: fr
curated_at: 2026-12-08T08:54:48Z
curation: frontend-app.curation.json
---
## 1. Quand activer {#activate}

Ce pack s'active quand la demande ou le code touche l'un de ces éléments.

- Chemins : `^frontend-app:`

## 2. Lexique {#lexicon}

Aucun fait de la base ne relève de cette section.

## 3. Conventions {#rules}

### Invariants
- global-error importe globals.css lui-même, car aucun layout ne le monte, et inline ses messages par locale faute de provider next-intl. [#a9a3bfc89eae1e73-1] [#35eb2e637ab761d4-1]
- Selon la javadoc, les documents racine sans providers utilisent fetch direct avec credentials include, sans apiClient ni authService. [#34d67ae242ff007c-1]
- Selon la javadoc, TimelineEditHost doit vivre sous un AuthProvider fourni par les providers racine du layout [locale]. [#87c5362de9ed8877-2]
### Pages et formulaires
- Les pages client qui lisent la locale reçoivent params en Promise et la lisent avec use(params), et les pages serveur async l'attendent avec await, mais la page client products/[productId] lit son paramètre avec useParams [#799f6e4da3288542-1] [#56dfc456ee1b1204-1]
- Un formulaire utilise useForm avec zodResolver et un schéma fabriqué à partir de t. [#161671a13789cc97-2] [#608c8c1c9eab8f9d-1]
- À l'inscription, une AxiosError 409 est rattachée au champ username. À la connexion, un 401 donne invalidCredentials et le reste un message generic. [#4928ecc974e583ab-1] [#4169eeab8b96e08e-1]
- Les seuils de média viennent de lib/breakpoints et le seuil mobile vaut BREAKPOINT_MD_PX moins 1 dans useMediaQuery. [#19fd9e3b3606b1c1-1] [#2ab9af86d9b9970b-1]
### Fallbacks de chargement
- Un fallback rend LoadingSkeleton avec un libellé issu d'une clé de traduction et un testId distinct, jamais une chaîne en dur. [#de7e2f0ed7095ba3-2] [#60e83af7fd4c9b52-3] [#9935ac2669628575-1]
- Selon la javadoc, un loading.tsx enveloppe aussi ses enfants, donc un segment au fallback différent déclare le sien. [#de7e2f0ed7095ba3-1]
### Tests
- Les tests Vitest sont à côté de la route, citent le numéro de ticket et analysent les classes Tailwind, jsdom n'évaluant pas le CSS. [#a7f76a8696d9e042-1] [#0e29d30115ce01cb-1] [#7a8549cd769f16c8-1]

## 4. Structure {#structure}

Aucun fait de la base ne relève de cette section.

## 5. Points d'entrée du socle {#surface}

Aucun fait de la base ne relève de cette section.

## 6. Fichiers critiques {#files}

Fichiers du pool au poids le plus élevé (12 sur 31), le poids étant la somme des scores de spécificité de leurs faits. Liste complète : annexe.

| Fichier | Faits | Sortes dominantes |
|---|---|---|
| `frontend-app:global-not-found-screen.tsx` | 10 | convention 8, suspicious 2 |
| `frontend-app:[locale]/register/page.tsx` | 10 | convention 9, suspicious 1 |
| `frontend-app:[locale]/(app)/dashboard/loading.tsx` | 10 | convention 9, config 1 |
| `frontend-app:global-error.tsx` | 7 | convention 6, suspicious 1 |
| `frontend-app:[locale]/(app)/dashboard/loading.test.tsx` | 11 | test_case 5, convention 4, other 1 |
| `frontend-app:global-not-found.test.tsx` | 17 | test_case 16, suspicious 1 |
| `frontend-app:[locale]/forgot-password/page.tsx` | 7 | convention 7 |
| `frontend-app:[locale]/login/page.tsx` | 6 | convention 5, suspicious 1 |
| `frontend-app:[locale]/(app)/dashboard/page.tsx` | 5 | convention 5 |
| `frontend-app:[locale]/(app)/timeline/page.tsx` | 5 | convention 5 |
| `frontend-app:[locale]/error.tsx` | 5 | convention 5 |
| `frontend-app:[locale]/register/page.test.tsx` | 9 | test_case 8, suspicious 1 |

## 7. Relations avec d'autres packs {#relations}

- Faits du pool par pack d'origine : frontend-app 144

## 8. Tests attendus {#tests}

- Les tests mockent next-intl par vi.mock et useTranslations renvoie la clé, donc les assertions portent sur des clés et non sur du texte traduit. [#d679d18eecb2b3a9-1] [#98b1a65dc3f3bcba-2] [#32ebd2b5525d9f4f-2]
- Un test de sonde remplace fetch par vi.stubGlobal et l'adaptateur d'apiClient, défait tout en afterEach, et attend qu'aucun toast ne sorte sur erreur réseau. [#fa73fe807687d3ad-1] [#fa73fe807687d3ad-2] [#d533936f68bec9ce-1] [#970d54c5ca43caab-6]
- Un test qui dépend de la date fixe l'horloge sur Date seulement et rétablit les vrais timers en afterEach. [#ed6723b14e16397e-1]
- Les tests fixent que chaque fallback de chargement expose une seule région status, des classes Tailwind de structure, et plus les anciens testId. [#d0b6197e7ba40a12-2] [#d0b6197e7ba40a12-3] [#711e6b2b55e3971f-2]
- Le test du dashboard lit les requêtes média dans le source de la page et les seuils de breakpoints, ce que montre `frontend-app:[locale]/(app)/dashboard/loading.test.tsx:245-251`. [#46dedbb405d62f8e-1] [#1ff1421efb795809-1]
- Les tests de la page register mockent useAuth, remettent les mocks à zéro en beforeEach et fabriquent l'erreur 409 par une AxiosError. [#32ebd2b5525d9f4f-1] [#32a768902f328631-1] [#74de13c07fb16b8a-1]
- Les tests de tokens vérifient par querySelector la présence des classes attendues et l'absence des classes décoratives interdites. [#5df4adccc1101e69-1] [#723eb26f3eb70ce8-2]

## 9. Questions ouvertes {#questions}

- Le placeholder du champ identifiant de la page de connexion doit-il passer par une clé de traduction ? La base montre une chaîne codée en dur alors que le reste du fichier utilise des clés. [#82a91552396e6e94-1] `frontend-app:[locale]/login/page.tsx:107`

## 10. Alertes {#alerts}

- Les écrans `global-error.tsx` et `global-not-found-screen.tsx` posent la variable de police en littéral inline sur la balise html, sans importer ce que fonts.ts exporte pour cela, donc un changement de la dérivation dans fonts.ts ne les atteint pas. Modifie les deux fichiers en même temps que fonts.ts. [#27d6940a021f46a6-1] [#4a72ffec01bdd565-1] `frontend-app:global-error.tsx:120-124` `frontend-app:global-not-found-screen.tsx:192-196`
- Selon le commentaire de la page d'inscription, la classe relative du conteneur racine n'est pas décorative, et le code la pose bien ainsi que le coin absolu des contrôles de thème et de langue. Sans elle, ces contrôles s'ancrent au document, donc ne retire pas relative en nettoyant les classes (même règle sur la page mot de passe oublié). [#260c2e7a812bc537-1] [#56dfc456ee1b1204-3] [#161671a13789cc97-8] `frontend-app:[locale]/register/page.tsx:66-89`
- Selon le commentaire de `global-not-found.tsx`, le titre de la 404 non matchée n'est pas localisé volontairement, et le prérendu a été mesuré. Ne le localise pas sans re-mesurer le décompte du prérendu, la page exportant ses metadata depuis un Server Component parent qui ne rend que l'écran client. [#5152fca597b37a27-1] [#46f33cf1a8b53c3e-1] `frontend-app:global-not-found.tsx:49-63`
- Selon le commentaire de `global-not-found-screen.tsx`, les liens y sont des balises a et non des Link, car ce document remplace le layout racine et une navigation client repartirait d'un arbre sans providers. Ne les remplace pas par Link. [#5ea3a89d38aab0d1-1] `frontend-app:global-not-found-screen.tsx:210-216`

## 11. Couverture {#coverage}

- Fichiers du pack : 43 ; avec au moins un fait en base : 31 ; sans fait après remise en file : 0.
- Faits en base : 144, repris d'autres packs : +0, hors périmètre : -0, doublons écartés à la déduplication : -0, soit 144 dans le pool.
- Faits du pool venus d'un autre pack : 0 (par pack : section Relations).
- Destination des 144 faits du pool : Conventions 80 ; Tests attendus 42 ; Alertes / Questions ouvertes 18 ; annexe seule 2 ; écartés (sorte `other` ou inconnue) 2.
- Passe technique : scope 43 fichiers, lus 31 (72 %), non lus 12 : ce pack décrit le socle sur un échantillon, pas sur tout son scope.
- Base : sha256 fabd08bfe9fd…, générée le 2026-12-07.
