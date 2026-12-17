---
pack: frontend-app
kind: technical
name: Routes et pages Next.js
generated_at: 2026-12-16T10:00:00Z
generator: synth/1
base_sha256: 1ff00fbcb0b7ad073f1376ead501c5b5ed28aac3c3afa59bea20c78bcee32b19
facts_in_base: 163
facts_in_pool: 163
facts_cited: 53
sections: frontend-app.sections.json
details: [frontend-app.details.md]
lang: fr
curated_at: 2026-12-16T10:00:00Z
curation: frontend-app.curation.json
---
## 1. Quand activer {#activate}

Ce pack s'active quand la demande ou le code touche l'un de ces éléments.

- Chemins : `^frontend-app:`

## 2. Lexique {#lexicon}

Aucun fait de la base ne relève de cette section.

## 3. Conventions {#rules}

### Pages et routes
- Les pages dashboard, products et timeline prennent user dans useAuthGuard puis rendent null si user est absent, alors que la page settings s'appuie sur la garde d'AppShell [#1370ba4bb014b3f4-4] [#e518bdffdde4a66d-1].
- Les seuils média viennent de lib/breakpoints, et le seuil mobile vaut BREAKPOINT_MD_PX moins 1 [#19fd9e3b3606b1c1-1] [#2ab9af86d9b9970b-1].
- Le layout racine est transparent, sans html ni body, et la page racine redirige côté serveur vers /fr [#3da9c19469b4af1b-1] [#40791f61e3c318fa-1].
### Fallbacks de chargement
- Un fallback de segment est un export default nommé dans un fichier use client et rend LoadingSkeleton, avec un label tiré d'un namespace de traduction (celui de sa route, sauf le dashboard qui lit common) [#de7e2f0ed7095ba3-3] [#de7e2f0ed7095ba3-5] [#de7e2f0ed7095ba3-2].
- Selon la javadoc, un loading.tsx enveloppe aussi ses segments enfants, donc un enfant au fallback différent déclare le sien [#de7e2f0ed7095ba3-1].
- Le fallback reprend l'enveloppe et les classes de la page, et ses éléments décoratifs sont aria-hidden, pour éviter un décalage [#de7e2f0ed7095ba3-6] [#6c6a5005a986a168-2] [#f6fc1f69dbd3ffb6-3].
- Le label accessible vient d'une clé de traduction, jamais d'un texte en dur [#60e83af7fd4c9b52-3].
### Formulaires et authentification
- Les schémas Zod viennent de lib/schemas/auth sous forme de fabrique createXxxSchema(t), passée à zodResolver [#c752a9a31125d21e-1] [#222d09049eab3376-1] [#608c8c1c9eab8f9d-1].
- Les pages d'auth appellent useTranslations() sans namespace avec des clés complètes [#f4a196fc94aea5ef-1] [#56dfc456ee1b1204-2].
### Documents racine sans providers
- global-error importe globals.css, inline ses messages et lit la locale dans le pathname faute de provider next-intl [#a9a3bfc89eae1e73-1] [#35eb2e637ab761d4-1] [#eb3039b22898acac-1].
- Selon la javadoc, global-not-found utilise fetch direct et non apiClient [#34d67ae242ff007c-1].
### Tests
- Les tests des fichiers loading, à côté de leur route, portent un numéro de ticket dans describe, et les tests des fichiers global-error et global-not-found neutralisent globals.css par vi.mock [#a7f76a8696d9e042-1] [#0e29d30115ce01cb-1] [#e4e73302877cbf54-1].

## 4. Structure {#structure}

Aucun fait de la base ne relève de cette section.

## 5. Points d'entrée du socle {#surface}

Aucun fait de la base ne relève de cette section.

## 6. Fichiers critiques {#files}

Fichiers du pool au poids le plus élevé (12 sur 33), le poids étant la somme des scores de spécificité de leurs faits. Liste complète : annexe.

| Fichier | Faits | Sortes dominantes |
|---|---|---|
| `frontend-app:global-not-found-screen.tsx` | 10 | convention 8, suspicious 2 |
| `frontend-app:[locale]/register/page.tsx` | 10 | convention 9, suspicious 1 |
| `frontend-app:[locale]/(app)/dashboard/loading.tsx` | 10 | convention 9, config 1 |
| `frontend-app:[locale]/login/page.tsx` | 7 | convention 6, suspicious 1 |
| `frontend-app:global-error.tsx` | 7 | convention 6, suspicious 1 |
| `frontend-app:[locale]/(app)/dashboard/loading.test.tsx` | 11 | test_case 5, convention 4, other 1 |
| `frontend-app:global-not-found.test.tsx` | 17 | test_case 16, suspicious 1 |
| `frontend-app:[locale]/(app)/products/loading.tsx` | 7 | convention 7 |
| `frontend-app:[locale]/forgot-password/page.tsx` | 7 | convention 7 |
| `frontend-app:[locale]/(app)/products/page.tsx` | 6 | convention 6 |
| `frontend-app:[locale]/(app)/timeline/page.tsx` | 6 | convention 6 |
| `frontend-app:[locale]/(app)/dashboard/page.tsx` | 5 | convention 5 |

## 7. Relations avec d'autres packs {#relations}

- Faits du pool par pack d'origine : frontend-app 163

## 8. Tests attendus {#tests}

- Les tests mockent next-intl par vi.mock, useTranslations renvoie namespace.clé (ou la clé seule), donc on asserte des clés. [#d679d18eecb2b3a9-1] [#98b1a65dc3f3bcba-2] [#32ebd2b5525d9f4f-2]
- Les pages globales passent par renderToStaticMarkup avec une regex exigeant html et body. [#51e2ed2e25cd54bd-1] [#970d54c5ca43caab-1]
- Les libellés inlinés sont comparés aux errors.json de chaque locale par it.each, pour détecter la dérive. [#7635e3cab4ddf4b5-2] [#970d54c5ca43caab-5]
- La sonde de global-not-found est testée sans réseau (fetch stubbé, adaptateur Axios remplacé puis restauré), et une erreur réseau n'émet aucun toast. [#fa73fe807687d3ad-1] [#fa73fe807687d3ad-2] [#d533936f68bec9ce-1] [#970d54c5ca43caab-6]
- Les fallbacks de chargement attendent une seule région status, et les anciens testId de chargement timeline doivent être absents. [#d0b6197e7ba40a12-2] [#711e6b2b55e3971f-2]
- Les tests vérifient la structure et non la géométrie, car jsdom ne mesure rien. [#bdb2f28c8bff0c1c-1]
- Les pages d'authentification vérifient l'absence de classes de tokens interdites et les zones par data-testid avec within. [#5df4adccc1101e69-1] [#723eb26f3eb70ce8-2] [#24f684d744010750-1]
- Un test dépendant de la date fige seulement Date avec useFakeTimers et restaure les vrais timers. [#ed6723b14e16397e-1]

## 9. Questions ouvertes {#questions}

- Le titre de la page 404 non matchée doit-il rester non localisé ? Selon la javadoc de metadata, il reprend le titre d'avant #413 et ne doit pas être amélioré sans re-mesurer le décompte du prérendu, et le code exporte metadata depuis un Server Component parent sans autre précision. [#5152fca597b37a27-1] [#46f33cf1a8b53c3e-1] `frontend-app:global-not-found.tsx:49-63`

## 10. Alertes {#alerts}

- Les pages global-error et global-not-found-screen posent la variable --font-ui en littéral inline sur la balise html, alors que fonts.ts exporte fontUiStyle comme source unique. Un changement de la police d'interface doit donc être répété à deux endroits, sinon ces écrans divergent du reste ⇒ modifier fonts.ts ne suffit pas, importer fontUiStyle ou mettre les deux littéraux à jour. `frontend-app:global-error.tsx:120-124` `frontend-app:global-not-found-screen.tsx:192-196` [#27d6940a021f46a6-1] [#4a72ffec01bdd565-1]
- Selon la javadoc, les messages 404 de global-not-found-screen sont une copie typée de notFound.* de errors.json, sans lien automatique. Modifier errors.json ne change pas cet écran : reporter à la main chaque changement de texte dans `frontend-app:global-not-found-screen.tsx:91-95`. [#da27a7b668cd53e5-1]
- Selon le commentaire, le conteneur racine de register doit garder la classe relative, sans quoi le bloc absolu des contrôles de thème et de langue s'ancre à l'origine du document. Le code pose bien ce bloc en absolute top-4 right-4, donc ne pas retirer relative en nettoyant les classes : `frontend-app:[locale]/register/page.tsx:66-89`. [#56dfc456ee1b1204-3] [#260c2e7a812bc537-1]
- Selon le commentaire, global-not-found-screen utilise des balises a et non des Link, car ce document remplace le layout racine et une navigation client repartirait d'un arbre sans providers. Ne pas remplacer ces liens par Link : `frontend-app:global-not-found-screen.tsx:210-216`. [#5ea3a89d38aab0d1-1]
- Selon la javadoc, error.tsx du segment [locale] doit rester un composant client avec les props error et reset imposées par Next. Ne pas en faire un composant serveur ni changer ces props : `frontend-app:[locale]/error.tsx:16-42`. [#4ac83ca054b2de57-6]

## 11. Couverture {#coverage}

- Fichiers du pack : 45 ; avec au moins un fait en base : 33 ; sans fait après remise en file : 0.
- Faits en base : 163, repris d'autres packs : +0, hors périmètre : -0, doublons écartés à la déduplication : -0, soit 163 dans le pool.
- Faits du pool venus d'un autre pack : 0 (par pack : section Relations).
- Destination des 163 faits du pool : Conventions 95 ; Tests attendus 48 ; Alertes / Questions ouvertes 17 ; annexe seule 2 ; écartés (sorte `other` ou inconnue) 1.
- Passe technique : scope 45 fichiers, lus 33 (73 %), non lus 12 : ce pack décrit le socle sur un échantillon, pas sur tout son scope.
- Base : sha256 1ff00fbcb0b7…, générée le 2026-12-16.
