---
pack: migrations
kind: technical
name: Migrations de base
generated_at: 2026-12-16T10:00:00Z
generator: synth/1
base_sha256: df2bb252a5d439422e1db210d0faaa8cb5f218af0a3faf377cfc7439debbc0fa
facts_in_base: 28
facts_in_pool: 28
facts_cited: 16
sections: migrations.sections.json
details: [migrations.details.md]
lang: fr
curated_at: 2026-12-16T10:00:00Z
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
- Selon le commentaire de V10, une migration déjà appliquée n'est jamais éditée, toute modification passe par une nouvelle migration V{N} suivante. [#e4bbf5c299b5cff5-2]
- Selon le commentaire de V10, le schéma d'une table reflète exactement son entité JPA, car ddl-auto=validate s'applique à tous les profils. [#8fb5ac9e1a1bd779-1]
- Selon le commentaire de V10, une migration se nomme V{N}__description_snake_case.sql et son en-tête cite l'issue. [#e4bbf5c299b5cff5-1]
- Les migrations récentes (comme V13) finissent par un bloc ROLLBACK manuel en commentaire, mais pas V2__unique_constraints [#bbce7f6d84146283-1]
- Selon le commentaire de V13, les types suivent une grille fixe (uuid pour clés, varchar, timestamp) et la colonne version est absente sans @Version. [#454fff3fc53fa747-1]
### Nommage
- Selon le commentaire de V16, tout CHECK est nommé, sinon son nom automatique échappe au drop constraint if exists. [#13fb68686a3b86a7-1]
- Une colonne énumérée est un varchar borné par un CHECK dont la liste reprend l'enum Java. [#a90b094c8792fdd0-1]
### Rejouabilité et durcissement
- Chaque CHECK ajouté à une table existante par alter table est précédé d'un drop constraint if exists du même nom, mais les CHECK déclarés dans un create table ne le sont pas [#67278f77aca4c76f-1] [#40c035e935fae1d6-1]
- Sur une table peuplée, un bloc do $$ peut compter les lignes non conformes et lever une exception sans corriger les données. [#d9c47a5d258e4ce3-1]
### Colonnes et clés
- Le verrou optimiste et l'audit s'ajoutent en integer not null default 0 et timestamp not null default now(). [#20d423176902d752-1] [#eef63b6f4bcf88bc-1]
- Toute clé étrangère reçoit un index explicite, PostgreSQL n'en créant pas. [#23e6ccafd3906cf1-1]
- Les tables de sessions, de jetons de réinitialisation et de jobs d'export ont une clé vers users en cascade, mais la clé de propriété des catégories n'a pas de cascade [#a56e52c557fc0098-1]
- Une colonne de propriété est nullable, sans backfill et sans cascade. [#86e64cf2e82b78f8-1]

## 4. Structure {#structure}

Aucun fait de la base ne relève de cette section.

## 5. Points d'entrée du socle {#surface}

Aucun fait de la base ne relève de cette section.

## 6. Fichiers critiques {#files}

Fichiers du pool au poids le plus élevé (6 sur 16), le poids étant la somme des scores de spécificité de leurs faits. Liste complète : annexe.

| Fichier | Faits | Sortes dominantes |
|---|---|---|
| `backend:src/main/resources/db/migration/V10__create_sessions.sql` | 5 | convention 4, suspicious 1 |
| `backend:src/main/resources/db/migration/V8__category_ownership.sql` | 3 | convention 2, suspicious 1 |
| `backend:src/main/resources/db/migration/V13__export_jobs.sql` | 3 | convention 3 |
| `backend:src/main/resources/db/migration/V9__neutralize_invalid_recurrence_unit.sql` | 2 | convention 1, suspicious 1 |
| `backend:src/main/resources/db/migration/V16__user_theme_preference.sql` | 2 | convention 2 |
| `backend:src/main/resources/db/migration/V4__reconcile_events_constraints.sql` | 2 | convention 2 |

## 7. Relations avec d'autres packs {#relations}

- Faits du pool par pack d'origine : migrations 28

## 8. Tests attendus {#tests}

Aucun fait de la base ne relève de cette section.

## 9. Questions ouvertes {#questions}

- Le préfixe d'index ix_ est-il voulu pour les catégories, alors que les autres migrations du lot utilisent idx_ ? La base montre seulement l'écart dans `backend:src/main/resources/db/migration/V8__category_ownership.sql:43` [#5d29ca418c49ce28-1]

## 10. Alertes {#alerts}

Aucun fait de la base ne relève de cette section.

## 11. Couverture {#coverage}

- Fichiers du pack : 17 ; avec au moins un fait en base : 16 ; sans fait après remise en file : 0.
- Faits en base : 28, repris d'autres packs : +0, hors périmètre : -0, doublons écartés à la déduplication : -0, soit 28 dans le pool.
- Faits du pool venus d'un autre pack : 0 (par pack : section Relations).
- Destination des 28 faits du pool : Conventions 23 ; Alertes / Questions ouvertes 2 ; annexe seule 1 ; écartés (sorte `other` ou inconnue) 2.
- Passe technique : scope 17 fichiers, lus 16 (94 %), non lus 1 : ce pack décrit le socle sur un échantillon, pas sur tout son scope.
- Base : sha256 df2bb252a5d4…, générée le 2026-12-07.
