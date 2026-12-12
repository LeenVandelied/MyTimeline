---
pack: migrations
kind: technical
name: Migrations de base
generated_at: 2026-12-07T10:05:56Z
generator: synth/1
base_sha256: 456cf929db80a802598ee87fd464f2cf9c387f1071e60a44dbf0802b7f81f40a
facts_in_base: 28
facts_in_pool: 28
facts_cited: 17
sections: migrations.sections.json
details: [migrations.details.md]
lang: fr
curated_at: 2026-12-08T08:54:48Z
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
- Selon le commentaire de V10__create_sessions.sql, une migration déjà appliquée ne s'édite jamais, toute modification passe par une nouvelle migration V{N}. [#e4bbf5c299b5cff5-2]
- Selon le commentaire de V10, le schéma d'une table reflète exactement son entité JPA, car ddl-auto=validate tourne sur tous les profils. [#8fb5ac9e1a1bd779-1]
- À partir de V4, une migration se nomme V{N}__description_snake_case.sql, cite l'issue en en-tête et finit par un bloc ROLLBACK manuel (V1 à V3 n'en ont pas) [#e4bbf5c299b5cff5-1] [#bbce7f6d84146283-1]
### Contraintes et index
- Chaque CHECK ajouté par alter table sur une table existante est nommé et précédé d'un drop constraint if exists du même nom, alors que ceux d'un create table sont seulement nommés [#67278f77aca4c76f-1] [#40c035e935fae1d6-1] [#13fb68686a3b86a7-1]
- Chaque clé étrangère reçoit un index explicite, PostgreSQL n'en créant pas. [#23e6ccafd3906cf1-1]
- Les tables propres à un utilisateur ont une FK vers users(id) en on delete cascade, alors qu'une colonne de propriété ajoutée nullable sans backfill a une FK sans cascade. [#a56e52c557fc0098-1] [#86e64cf2e82b78f8-1]
### Durcissement et verrous
- Pour durcir une colonne, la migration fait update vers une valeur sûre, set not null, puis drop et add du CHECK. [#f577509d29c8efd4-1] [#bc12c21792839901-1]
- Sur une table peuplée, un bloc do $$ peut lever une exception si des lignes sont non conformes, sans corriger les données. [#d9c47a5d258e4ce3-1]
- Les migrations qui ajoutent une colonne à users en V16 et V17 posent un set local lock_timeout de 5 secondes avant un seul alter table [#60d03ad1ee427f99-1] [#4fb665d4a5d4cc11-1]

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

- Le préfixe d'index à utiliser est-il ix_ ou idx_ ? La migration V8 nomme son index ix_categories_owner_id alors que les autres migrations du lot utilisent idx_, voir `backend:src/main/resources/db/migration/V8__category_ownership.sql:43` [#5d29ca418c49ce28-1].

## 10. Alertes {#alerts}

- Selon le commentaire de `backend:src/main/resources/db/migration/V9__neutralize_invalid_recurrence_unit.sql:28`, il ne faut pas créer de V10 (réservée #158), alors que V10 existe dans le lot . Pour numéroter une nouvelle migration ⇒ ne pas se fier à ce commentaire périmé et vérifier les fichiers présents dans le dossier de migrations [#fc693c3c5d2a8efc-1]

## 11. Couverture {#coverage}

- Fichiers du pack : 17 ; avec au moins un fait en base : 16 ; sans fait après remise en file : 0.
- Faits en base : 28, repris d'autres packs : +0, hors périmètre : -0, doublons écartés à la déduplication : -0, soit 28 dans le pool.
- Faits du pool venus d'un autre pack : 0 (par pack : section Relations).
- Destination des 28 faits du pool : Conventions 23 ; Alertes / Questions ouvertes 2 ; annexe seule 1 ; écartés (sorte `other` ou inconnue) 2.
- Passe technique : scope 17 fichiers, lus 16 (94 %), non lus 1 : ce pack décrit le socle sur un échantillon, pas sur tout son scope.
- Base : sha256 456cf929db80…, générée le 2026-12-07.
