---
pack: lib-socle
kind: technical
name: Socle d'interface (frontend)
generated_at: 2026-12-16T10:00:00Z
generator: synth/1
base_sha256: d51ecfdda8d3191ad349557abbd4c65f1fb46fdd4519f31908f91eb6e30f8007
facts_in_base: 110
facts_in_pool: 108
facts_cited: 33
sections: lib-socle.sections.json
details: [lib-socle.details.md]
lang: fr
curated_at: 2026-12-16T10:00:00Z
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
- Selon le commentaire de `frontend:lib/breakpoints.ts:11-12`, un palier modifié se reporte dans le thème Tailwind et dans ce module, un test les compare. [#c15910a05fbb8442-2] [#a885d0517ded9fc5-1]
- Selon le commentaire de `frontend:lib/breakpoints.ts:4-6`, ce module n'importe rien via `@/` et n'a aucun effet de bord, car Tailwind le charge hors de Next. [#c15910a05fbb8442-1]
- Les surfaces et la palette d'événements copient les tokens CSS et un test relit les fichiers de tokens pour les verrouiller (`frontend:lib/color.ts:152-164`, `frontend:lib/event-palette.ts:52-65`). [#d8f1105597b0de72-1] [#3eadc1c5b7d5068e-2]
- Selon le commentaire de `frontend:lib/safe-error.ts:4-6`, l'objet erreur brut n'est jamais journalisé (il porte le corps de requête et l'en-tête Authorization), on passe par safeErrorMessage. [#09f8451dd4bdb777-1] [#09f8451dd4bdb777-2]
### Dates et récurrence
- Une date civile backend se lit par parseLocalDate et non new Date, un horodatage sans offset par parseServerDateTime qui ajoute Z. [#895ff383e6631fc3-2] [#aaf0e11be7d28585-1]
- Une série sans date de fin a pour borne par défaut un nombre d'années fixé par MAX_UNBOUNDED_EXPANSION_YEARS (`frontend:lib/recurrence.ts:89`). [#3ae61d7618d3b90f-3]
- Une date de fin illisible fait traiter la série comme sans fin, et une date de départ illisible donne un tableau vide. [#d351b648f047d432-2] [#1934d64907d44fd3-3]
- isPastEvent reçoit la date du jour en paramètre et rend false pour une date illisible. [#0c6fe9b29afdd77d-2] [#0c6fe9b29afdd77d-4]
- Selon le commentaire de `frontend:lib/date-iso.dst-midnight.test.ts:15-16`, un fichier de test force un seul fuseau. [#b1b6765edb64cbcb-2]
### Couleurs et clés
- L'encre d'un fond se choisit par contraste WCAG, avec repli sur la variable de thème si la couleur est absente ou invalide. [#21cc456704d9af76-1]
- Les cibles tactiles mobiles se posent en max-md: chez le consommateur, pas dans Button. [#41f7c040c9ac6456-1]

## 4. Structure {#structure}

Aucun fait de la base ne relève de cette section.

## 5. Points d'entrée du socle {#surface}

Aucun fait de la base ne relève de cette section.

## 6. Fichiers critiques {#files}

Fichiers du pool au poids le plus élevé (12 sur 23), le poids étant la somme des scores de spécificité de leurs faits. Liste complète : annexe.

| Fichier | Faits | Sortes dominantes |
|---|---|---|
| `frontend:lib/next-occurrence.ts` | 22 | convention 21, suspicious 1 |
| `frontend:lib/isPastEvent.ts` | 9 | convention 9 |
| `frontend:lib/breakpoints.ts` | 8 | convention 6, config 2 |
| `frontend:lib/query-keys.ts` | 6 | convention 6 |
| `frontend:lib/schemas/export.ts` | 6 | convention 6 |
| `frontend:lib/date-iso.dst-midnight.test.ts` | 11 | test_case 9, convention 2 |
| `frontend:lib/recurrence.ts` | 4 | convention 3, suspicious 1 |
| `frontend:lib/category-suggestions.ts` | 4 | convention 4 |
| `frontend:lib/color.ts` | 4 | convention 4 |
| `frontend:lib/date-iso.ts` | 4 | convention 4 |
| `frontend:lib/next-occurrence.test.ts` | 5 | test_case 4, suspicious 1 |
| `frontend:lib/event-palette.ts` | 3 | convention 3 |

## 7. Relations avec d'autres packs {#relations}

- Faits du pool par pack d'origine : lib-socle 108

## 8. Tests attendus {#tests}

- Les tests fixent que le fuseau du process est forcé dans beforeAll puis restauré dans afterAll, la variable étant supprimée si elle était absente, dans `frontend:lib/date-iso.dst-midnight.test.ts:25-33`. [#7673edca9e150c26-1] [#7673edca9e150c26-2]
- Un test de garde prouve d'abord que le fuseau forcé saute minuit le jour du changement d'heure, sinon le test passerait à vide, dans `frontend:lib/date-iso.dst-midnight.test.ts:92-96`. [#521b79f22cb60f96-1]
- Un test de prochaine occurrence vérifie la précondition de fuseau (décalage positif) avant l'assertion de date, dans `frontend:lib/next-occurrence.test.ts:136-137`. [#86e2289b6df161f5-1]
- Les composants et hooks affichant une date reçoivent une date du jour figée (prop now ou fixedNow), dans `frontend:lib/date-iso.local-date.test.tsx:147-152`. [#d4e1569651b7e1ae-1] [#01111761730bce36-1]
- Le script d'initialisation de densité est testé sous sa forme de chaîne brute exécutée par new Function, et un localStorage inaccessible est simulé par un espion sur Storage.prototype.getItem. [#a483849d2d05c805-1] [#c429da0225301742-1]
- Les tests des cibles tactiles fixent que les alias sont égaux à la source et qu'aucune classe de dimensionnement n'échappe au préfixe max-md, dans `frontend:lib/touchTarget.test.ts:15-46`. [#c010975d18f725ea-1]
- Les libellés d'éphéméride sont comparés en entier pour les locales fr, en, es et de, dans `frontend:lib/ephemeris.test.ts:39-61`. [#040888a3827fac97-2]
- Un nouveau test suit les usages du dossier: imports explicites depuis vitest sans globals, describe préfixé du ticket entre dièse, it.each avec noms en français. [#40155ae94dbc1ddf-1] [#9faf21655ccde2b1-1] [#a632eb27d20422d3-1] [#f261d758b4932945-1]

## 9. Questions ouvertes {#questions}

- L'écart entre l'horizon de la prochaine échéance et la borne de la série est-il voulu tel quel, jusqu'à un ticket de suite ? Selon la JSDoc de `frontend:lib/next-occurrence.ts:77`, l'écart est assumé [#88e5120111ec13a8-1], et selon celle de `frontend:lib/recurrence.ts:85` next-occurrence utilise un horizon glissant depuis #715 [#4c926900f5fd0c44-1], mais les faits de code montrent seulement qu'une fin illisible vaut série sans fin [#d351b648f047d432-2] et que la borne par défaut de seriesHorizon dépend du début [#3ae61d7618d3b90f-3].

## 10. Alertes {#alerts}

Aucun fait de la base ne relève de cette section.

## 11. Couverture {#coverage}

- Fichiers du pack : 42 ; avec au moins un fait en base : 23 ; sans fait après remise en file : 0.
- Faits en base : 110, repris d'autres packs : +0, hors périmètre : -0, doublons écartés à la déduplication : -2, soit 108 dans le pool.
- Faits du pool venus d'un autre pack : 0 (par pack : section Relations).
- Destination des 108 faits du pool : Conventions 77 ; Tests attendus 27 ; Alertes / Questions ouvertes 4 ; annexe seule 0 ; écartés (sorte `other` ou inconnue) 0.
- Passe technique : scope 42 fichiers, lus 23 (54 %), non lus 19 : ce pack décrit le socle sur un échantillon, pas sur tout son scope.
- Base : sha256 d51ecfdda8d3…, générée le 2026-12-16.
