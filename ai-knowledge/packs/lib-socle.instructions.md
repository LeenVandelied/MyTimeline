---
pack: lib-socle
kind: technical
name: Socle d'interface (frontend)
generated_at: 2026-12-07T10:05:56Z
generator: synth/1
base_sha256: e1dcbe3a07c87c15fff832a6402a9fcb2c044e67da171d144233b87b3cc5af83
facts_in_base: 62
facts_in_pool: 60
facts_cited: 17
sections: lib-socle.sections.json
details: [lib-socle.details.md]
lang: fr
curated_at: 2026-12-08T08:54:48Z
curation: lib-socle.curation.json
---
## 1. Quand activer {#activate}

Ce pack s'active quand la demande ou le code touche l'un de ces éléments.

- Mots-clés : lib, socle
- Chemins : `^frontend:lib/`

## 2. Lexique {#lexicon}

Aucun fait de la base ne relève de cette section.

## 3. Conventions {#rules}

### Invariants
- Selon le commentaire de son en-tête, le module des paliers ne contient que des constantes, sans import par l'alias `@/`, car Tailwind le charge hors de Next. [#c15910a05fbb8442-1]
- Les surfaces et la palette d'événements sont des copies TypeScript des tokens CSS, et un test relit les fichiers de styles pour les verrouiller. [#d8f1105597b0de72-1] [#3eadc1c5b7d5068e-2]
- Selon le commentaire de `frontend:lib/safe-error.ts`, l'objet erreur brut ne se journalise jamais, car il porte le corps de requête et l'en-tête Authorization. [#09f8451dd4bdb777-1] [#09f8451dd4bdb777-2]
### Dates
- Une date civile backend YYYY-MM-DD se lit par parseLocalDate et non par new Date, pour obtenir minuit en heure locale. [#895ff383e6631fc3-2]
- Un horodatage backend sans offset se lit par parseServerDateTime, qui ajoute Z sauf si un offset est présent. [#aaf0e11be7d28585-1]
### Couleurs
- L'encre d'un fond se choisit par contraste WCAG, avec repli sur la variable de thème si la couleur est absente ou invalide. [#21cc456704d9af76-1]
- Lire un rôle de palette inconnu lève une erreur, alors qu'une recherche par couleur hors palette rend undefined. [#1c1c91953c0de98b-1] [#76bdef6e2c15cc0a-1]
### Interface
- Les cibles tactiles mobiles se posent par classes max-md: chez le consommateur, jamais dans la primitive Button. [#41f7c040c9ac6456-1]
- Les clés TanStack Query sont centralisées par domaine, et la clé liste préfixe la clé détail. [#ce8c3a1a7449d1bc-1]

## 4. Structure {#structure}

Aucun fait de la base ne relève de cette section.

## 5. Points d'entrée du socle {#surface}

Aucun fait de la base ne relève de cette section.

## 6. Fichiers critiques {#files}

Fichiers du pool au poids le plus élevé (10 sur 18), le poids étant la somme des scores de spécificité de leurs faits. Liste complète : annexe.

| Fichier | Faits | Sortes dominantes |
|---|---|---|
| `frontend:lib/isPastEvent.ts` | 9 | convention 9 |
| `frontend:lib/next-occurrence.ts` | 9 | convention 9 |
| `frontend:lib/breakpoints.ts` | 8 | convention 6, config 2 |
| `frontend:lib/category-suggestions.ts` | 4 | convention 4 |
| `frontend:lib/color.ts` | 4 | convention 4 |
| `frontend:lib/date-iso.ts` | 4 | convention 4 |
| `frontend:lib/event-palette.ts` | 3 | convention 3 |
| `frontend:lib/safe-error.ts` | 2 | convention 2 |
| `frontend:lib/touchTarget.ts` | 2 | convention 2 |
| `frontend:lib/uuid.ts` | 2 | convention 2 |

## 7. Relations avec d'autres packs {#relations}

- Faits du pool par pack d'origine : lib-socle 60

## 8. Tests attendus {#tests}

- Les tests fixent que le script d'initialisation de la densité est exécuté sous sa forme de chaîne brute via new Function, pas via une fonction TypeScript équivalente, donc toute modification du script doit rester exécutable ainsi `frontend:lib/density.test.ts:18-20` [#a483849d2d05c805-1].
- Les tests fixent que l'application de la densité persistée est vérifiée pour chaque option déclarée, avec un attribut résiduel posé avant chaque test pour qu'un résultat ne soit pas confondu avec lui `frontend:lib/density.test.ts:29-43` [#f261d758b4932945-1] [#da6866c072413b20-1].
- Les tests des cibles tactiles fixent deux invariants sur les chaînes de classes, alias égaux à la source et aucune classe de dimensionnement hors du préfixe max-md `frontend:lib/touchTarget.test.ts:15-46` [#c010975d18f725ea-1].
- Le test de cohérence des locales lit les vrais fichiers JSON de public/locales depuis process.cwd() et vérifie l'absence d'une clé `frontend:lib/products-locales.test.ts:10-24` [#723dbe2fa40352de-1].

## 9. Questions ouvertes {#questions}

Aucun fait de la base ne relève de cette section.

## 10. Alertes {#alerts}

Aucun fait de la base ne relève de cette section.

## 11. Couverture {#coverage}

- Fichiers du pack : 41 ; avec au moins un fait en base : 18 ; sans fait après remise en file : 0.
- Faits en base : 62, repris d'autres packs : +0, hors périmètre : -0, doublons écartés à la déduplication : -2, soit 60 dans le pool.
- Faits du pool venus d'un autre pack : 0 (par pack : section Relations).
- Destination des 60 faits du pool : Conventions 49 ; Tests attendus 10 ; Alertes / Questions ouvertes 1 ; annexe seule 0 ; écartés (sorte `other` ou inconnue) 0.
- Passe technique : scope 41 fichiers, lus 18 (43 %), non lus 23 : ce pack décrit le socle sur un échantillon, pas sur tout son scope.
- Base : sha256 e1dcbe3a07c8…, générée le 2026-12-07.
