---
pack: migrations
kind: technical
name: Migrations de base
generated_at: 2026-12-23T22:36:30
generator: synth/1
base_sha256: ece15869582ef6dd8606fca200e2a1fdb18cab62ecde03ddcb2d61d4556460a5
facts_in_base: 37
facts_in_pool: 37
facts_cited: 16
sections: migrations.sections.json
details: [migrations.details.md]
lang: fr
curated_at: 2026-12-23T22:36:30
curation: migrations.curation.json
---
## 1. Quand activer {#activate}

Ce pack s'active quand la demande ou le code touche l'un de ces éléments.

- Mots-clés : migrations
- Chemins : `^backend:src/main/resources/db/migration/`

## 2. Lexique {#lexicon}

Aucun fait de la base ne relève de cette section.

## 3. Conventions {#rules}

### Invariants
- Selon les commentaires, une migration appliquée ne s'édite jamais, tout changement passe par la version suivante. [#e4bbf5c299b5cff5-2] [#c65a2bda050cb41b-1]
- Selon les commentaires, `ddl-auto=validate` exige des colonnes et des types conformes au mapping JPA, mais ne contrôle ni les CHECK ni les UNIQUE [#8fb5ac9e1a1bd779-1] [#d26fba164d91807a-1]
- Selon le commentaire de V10, nommer `V{N}__description_snake_case.sql` et citer l'issue en en-tête. [#e4bbf5c299b5cff5-1]
- Selon le commentaire de V13, terminer une migration par un bloc ROLLBACK manuel en commentaires, motif suivi à partir de V4 mais absent de V1, V2 et V3 [#bbce7f6d84146283-1]
### Contraintes et index
- Préfixer les noms par uq_, fk_, idx_ ou ck_, suivis de la table et des colonnes (V8 fait exception avec l'index ix_categories_owner_id) [#a33a26eefece2755-1] [#a90b094c8792fdd0-1]
- Selon le commentaire de V16, un CHECK anonyme échappe au drop par nom, donc toujours le nommer. [#13fb68686a3b86a7-1]
- Précéder l'ajout d'un CHECK d'un `drop constraint if exists`, pour rester rejouable. [#67278f77aca4c76f-1]
- Borner une colonne énumérée (varchar) par un CHECK reprenant l'enum Java. [#a90b094c8792fdd0-1]
- Indexer explicitement chaque clé étrangère. [#23e6ccafd3906cf1-1]
### Tables peuplées
- Avant NOT NULL ou CHECK, traiter les lignes non conformes : les corriger (V12) ou arrêter la migration avec un message sans les modifier (V4, V18) [#f577509d29c8efd4-1]
- Sans correction, compter les lignes non conformes et lever une exception actionnable. [#d9c47a5d258e4ce3-1]
### Colonnes
- Les colonnes d'audit et de version sont NOT NULL avec une valeur par défaut. [#eef63b6f4bcf88bc-1] [#20d423176902d752-1]

## 4. Structure {#structure}

Aucun fait de la base ne relève de cette section.

## 5. Points d'entrée du socle {#surface}

Aucun fait de la base ne relève de cette section.

## 6. Fichiers critiques {#files}

Fichiers du pool au poids le plus élevé (7 sur 17), le poids étant la somme des scores de spécificité de leurs faits. Liste complète : annexe.

| Fichier | Faits | Sortes dominantes |
|---|---|---|
| `backend:src/main/resources/db/migration/V18__products_user_id_not_null.sql` | 9 | db_change 6, convention 2, other 1 |
| `backend:src/main/resources/db/migration/V10__create_sessions.sql` | 5 | convention 4, suspicious 1 |
| `backend:src/main/resources/db/migration/V8__category_ownership.sql` | 3 | convention 2, suspicious 1 |
| `backend:src/main/resources/db/migration/V13__export_jobs.sql` | 3 | convention 3 |
| `backend:src/main/resources/db/migration/V9__neutralize_invalid_recurrence_unit.sql` | 2 | convention 1, suspicious 1 |
| `backend:src/main/resources/db/migration/V16__user_theme_preference.sql` | 2 | convention 2 |
| `backend:src/main/resources/db/migration/V4__reconcile_events_constraints.sql` | 2 | convention 2 |

## 7. Relations avec d'autres packs {#relations}

- Faits du pool par pack d'origine : migrations 37

## 8. Tests attendus {#tests}

Aucun fait de la base ne relève de cette section.

## 9. Questions ouvertes {#questions}

- Le préfixe d'index ix_ est-il voulu pour les catégories, alors que les autres migrations du lot utilisent idx_ ? La base montre seulement l'écart dans `backend:src/main/resources/db/migration/V8__category_ownership.sql:43` [#5d29ca418c49ce28-1]

## 10. Alertes {#alerts}

Aucun fait de la base ne relève de cette section.

## 11. Couverture {#coverage}

- Fichiers du pack : 18 ; avec au moins un fait en base : 17 ; sans fait après remise en file : 0.
- Faits en base : 37, repris d'autres packs : +0, hors périmètre : -0, doublons écartés à la déduplication : -0, soit 37 dans le pool.
- Faits du pool venus d'un autre pack : 0 (par pack : section Relations).
- Destination des 37 faits du pool : Conventions 25 ; Alertes / Questions ouvertes 2 ; annexe seule 7 ; écartés (sorte `other` ou inconnue) 3.
- Passe technique : scope 18 fichiers, lus 17 (94 %), non lus 1 : ce pack décrit le socle sur un échantillon, pas sur tout son scope.
- Base : sha256 ece15869582e…, générée le 2026-12-23.
