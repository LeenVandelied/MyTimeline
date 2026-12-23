# Annexe : migrations

## Index des fichiers {#files-index}

| Fichier | Faits | Sortes |
|---|---|---|
| `backend:src/main/resources/db/migration/V18__products_user_id_not_null.sql` | 9 | db_change 6, convention 2, other 1 |
| `backend:src/main/resources/db/migration/V10__create_sessions.sql` | 5 | convention 4, suspicious 1 |
| `backend:src/main/resources/db/migration/V13__export_jobs.sql` | 3 | convention 3 |
| `backend:src/main/resources/db/migration/V8__category_ownership.sql` | 3 | convention 2, suspicious 1 |
| `backend:src/main/resources/db/migration/V12__users_role_not_null_check.sql` | 2 | convention 1, other 1 |
| `backend:src/main/resources/db/migration/V16__user_theme_preference.sql` | 2 | convention 2 |
| `backend:src/main/resources/db/migration/V4__reconcile_events_constraints.sql` | 2 | convention 2 |
| `backend:src/main/resources/db/migration/V9__neutralize_invalid_recurrence_unit.sql` | 2 | convention 1, suspicious 1 |
| `backend:src/main/resources/db/migration/V11__events_conditional_check_constraints.sql` | 1 | convention 1 |
| `backend:src/main/resources/db/migration/V14__idx_export_jobs_expires_at.sql` | 1 | convention 1 |
| `backend:src/main/resources/db/migration/V15__password_reset_tokens_version.sql` | 1 | convention 1 |
| `backend:src/main/resources/db/migration/V17__user_tier.sql` | 1 | convention 1 |
| `backend:src/main/resources/db/migration/V1__baseline.sql` | 1 | other 1 |
| `backend:src/main/resources/db/migration/V2__unique_constraints.sql` | 1 | convention 1 |
| `backend:src/main/resources/db/migration/V3__add_audit_columns.sql` | 1 | convention 1 |
| `backend:src/main/resources/db/migration/V5__fk_indexes.sql` | 1 | convention 1 |
| `backend:src/main/resources/db/migration/V6__create_password_reset_tokens.sql` | 1 | convention 1 |

## Lignes rétrogradées {#t-demoted_lines}

| Section | Ligne | Motif |
|---|---|---|
| rules | - Sur `users`, un `lock_timeout` local de 5 s limite le verrou. [#4fb665d4a5d4cc11-1] [#60d03ad1ee427f99-1] | deducible |

## Faits suspects {#t-suspicious}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/resources/db/migration/V10__create_sessions.sql:30` | Le fichier contient un commentaire périmé : il réserve V11 à l'issue #78 alors que V11 existe dans le lot. | [#74d577652399ad7c-1] |
| `backend:src/main/resources/db/migration/V8__category_ownership.sql:43` | Le préfixe d'index ix_ est utilisé ici, alors que les autres migrations du lot nomment les index idx_ : écart à la convention de nommage observée. | [#5d29ca418c49ce28-1] |
| `backend:src/main/resources/db/migration/V9__neutralize_invalid_recurrence_unit.sql:28` | Le fichier contient un commentaire périmé : il indique de ne pas créer de V10 alors que V10 existe dans le lot. | [#fc693c3c5d2a8efc-1] |

## Changements de base {#t-db_change}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/resources/db/migration/V18__products_user_id_not_null.sql:2` | Commentaire : Le nom d'un changeset suit la forme V{N}__description_en_snake_case.sql, et l'en-tête de fichier répète ce nom suivi de l'objet modifié et du numéro d'issue. | [#beae49c2014df8f5-1] |
| `backend:src/main/resources/db/migration/V18__products_user_id_not_null.sql:26` | La migration pose un lock_timeout local à la transaction de 5 secondes avant de modifier la table, pour échouer vite plutôt que bloquer les lectures. | [#2e513bfe5a440271-1] |
| `backend:src/main/resources/db/migration/V18__products_user_id_not_null.sql:28-40` | Une migration qui ajoute une contrainte sur des données existantes encapsule la vérification et l'ALTER dans un bloc DO $$ déclarant un compteur, qui lève une exception si des lignes non conformes existent, puis exécute l'ALTER TABLE. | [#c71cd9ddbf8da8a2-1] |
| `backend:src/main/resources/db/migration/V18__products_user_id_not_null.sql:32` | Le contrôle préalable compte les lignes non conformes par un select count(*) dans une variable bigint, sans supprimer ni rattacher de données. | [#22df65904eb15fbe-1] |
| `backend:src/main/resources/db/migration/V18__products_user_id_not_null.sql:38` | La contrainte NOT NULL est posée par un ALTER TABLE ... ALTER COLUMN ... SET NOT NULL unique, exécuté après le contrôle. | [#c7f5093698b4d6d9-1] |
| `backend:src/main/resources/db/migration/V18__products_user_id_not_null.sql:43-48` | Commentaire : Le rollback n'est pas une migration Flyway, il est documenté en commentaire sous forme de ALTER ... DROP NOT NULL à exécuter à la main, avec la mise à jour de l'entité dans le même déploiement. | [#7c42d85b49ee81c8-1] |

## Conventions {#t-convention}

| Pointeur | Énoncé | Fait |
|---|---|---|
| `backend:src/main/resources/db/migration/V10__create_sessions.sql:2` | Commentaire : Une migration porte le nom V{N}__description_snake_case.sql et commence par un en-tête de commentaires qui cite le numéro d'issue. | [#e4bbf5c299b5cff5-1] |
| `backend:src/main/resources/db/migration/V10__create_sessions.sql:10` | Commentaire : Le schéma d'une table doit refléter exactement son entité JPA, car le projet tourne en ddl-auto=validate sur tous les profils. | [#8fb5ac9e1a1bd779-1] |
| `backend:src/main/resources/db/migration/V10__create_sessions.sql:29` | Commentaire : Une migration déjà appliquée n'est jamais éditée : toute modification passe par une nouvelle migration V{N} suivante. | [#e4bbf5c299b5cff5-2] |
| `backend:src/main/resources/db/migration/V10__create_sessions.sql:49-51` | Les tables de données propres à un utilisateur déclarent une clé étrangère vers users(id) avec on delete cascade, nommée fk_<table>_user. | [#a56e52c557fc0098-1] |
| `backend:src/main/resources/db/migration/V11__events_conditional_check_constraints.sql:66-80` | Une contrainte CHECK conditionnelle s'écrit sous la forme condition OR colonne is not null, avec un nom ck_<table>_<colonne>_required, et est précédée d'un drop constraint if exists pour rester rejouable. | [#40c035e935fae1d6-1] |
| `backend:src/main/resources/db/migration/V12__users_role_not_null_check.sql:37-52` | Pour durcir une colonne existante, la migration suit l'ordre update des valeurs non conformes vers une valeur sûre, puis set not null, puis drop constraint if exists et add constraint check. | [#f577509d29c8efd4-1] |
| `backend:src/main/resources/db/migration/V13__export_jobs.sql:10-11` | Commentaire : Les types de colonnes suivent une grille fixe : uuid pour les clés primaires et étrangères, varchar pour les chaînes, timestamp pour les LocalDateTime, et une colonne version absente quand l'entité n'a pas de @Version. | [#454fff3fc53fa747-1] |
| `backend:src/main/resources/db/migration/V13__export_jobs.sql:41-43` | Les colonnes énumérées sont des varchar bornées par un CHECK nommé ck_<table>_<colonne> dont la liste IN reprend les valeurs de l'enum Java. | [#a90b094c8792fdd0-1] |
| `backend:src/main/resources/db/migration/V13__export_jobs.sql:49-52` | Commentaire : Chaque migration se termine par un bloc de commentaires ROLLBACK (manuel) listant les instructions inverses, Flyway Community ne rejouant pas les undo. | [#bbce7f6d84146283-1] |
| `backend:src/main/resources/db/migration/V14__idx_export_jobs_expires_at.sql:18` | Un index de requête se crée sur une seule colonne avec la forme create index idx_<table>_<colonne> on <table> (<colonne>). | [#cd42ade2a009e3d8-1] |
| `backend:src/main/resources/db/migration/V15__password_reset_tokens_version.sql:28-29` | Une colonne de verrou optimiste s'ajoute avec add column integer not null default 0 pour être mappée sur un champ @Version Integer. | [#20d423176902d752-1] |
| `backend:src/main/resources/db/migration/V16__user_theme_preference.sql:21-22` | Commentaire : Chaque CHECK doit être nommé explicitement, car un CHECK anonyme reçoit un nom automatique que le drop constraint if exists ne retire jamais. | [#13fb68686a3b86a7-1] |
| `backend:src/main/resources/db/migration/V16__user_theme_preference.sql:35-41` | Une migration qui modifie la table users peuvent poser set local lock_timeout puis un seul alter table regroupant add column if not exists, drop constraint if exists et add constraint. | [#60d03ad1ee427f99-1] |
| `backend:src/main/resources/db/migration/V17__user_tier.sql:22-28` | Une colonne ajoutée à users avec un défaut constant se fait en un seul alter table avec add column if not exists, et un set local lock_timeout de 5 secondes limite le verrou sur une table peuplée. | [#4fb665d4a5d4cc11-1] |
| `backend:src/main/resources/db/migration/V18__products_user_id_not_null.sql:12-14` | Commentaire : Toute contrainte NOT NULL ajoutée en migration doit correspondre au mapping JPA de l'entité, ici optional = false et nullable = false, car ddl-auto=validate échoue sinon. | [#d26fba164d91807a-1] |
| `backend:src/main/resources/db/migration/V18__products_user_id_not_null.sql:21` | Commentaire : Les migrations déjà appliquées ne sont jamais éditées, chaque modification de schéma passe par une nouvelle migration versionnée. | [#c65a2bda050cb41b-1] |
| `backend:src/main/resources/db/migration/V2__unique_constraints.sql:14-17` | Les contraintes UNIQUE sont posées dans une migration dédiée, avec un nom stable de la forme uq_<table>_<colonne>, et ne sont pas laissées aux noms générés par Hibernate. | [#51d3cbc0f484b438-1] |
| `backend:src/main/resources/db/migration/V3__add_audit_columns.sql:17-19` | Les colonnes d'audit sont timestamp not null default now() pour created_at et updated_at, et integer not null default 0 pour version, afin de correspondre à @CreatedDate, @LastModifiedDate et @Version. | [#eef63b6f4bcf88bc-1] |
| `backend:src/main/resources/db/migration/V4__reconcile_events_constraints.sql:40-64` | Avant de durcir une table peuplée, une migration peut lancer un bloc do $$ qui compte les lignes non conformes et lève une exception actionnable si le compte est non nul, sans corriger les données. | [#d9c47a5d258e4ce3-1] |
| `backend:src/main/resources/db/migration/V4__reconcile_events_constraints.sql:82-88` | Chaque ajout de CHECK est précédé d'un drop constraint if exists du même nom, ce qui rend la migration rejouable sans erreur already exists. | [#67278f77aca4c76f-1] |
| `backend:src/main/resources/db/migration/V5__fk_indexes.sql:25` | Chaque colonne de clé étrangère reçoit un index explicite, car PostgreSQL n'en crée pas automatiquement, avec la forme create index if not exists idx_<table>_<colonne>. | [#23e6ccafd3906cf1-1] |
| `backend:src/main/resources/db/migration/V6__create_password_reset_tokens.sql:38-44` | Les contraintes et index suivent les préfixes uq_ (unique), fk_ (clé étrangère) et idx_ (index) suivis du nom de table et de colonne. | [#a33a26eefece2755-1] |
| `backend:src/main/resources/db/migration/V8__category_ownership.sql:31-39` | Une nouvelle colonne de propriété est ajoutée nullable sans backfill, avec une clé étrangère fk_<table>_owner sans cascade, documentée par un commentaire d'intention. | [#86e64cf2e82b78f8-1] |
| `backend:src/main/resources/db/migration/V8__category_ownership.sql:51-52` | Une contrainte d'unicité multi-colonnes se nomme uq_<table>_<colonne1>_<colonne2> et couvre la paire (owner_id, name). | [#b6682c214e8f84ee-1] |
| `backend:src/main/resources/db/migration/V9__neutralize_invalid_recurrence_unit.sql:31-68` | Pour reposer un CHECK après une réécriture de données, la migration retire le CHECK, réécrit les valeurs, neutralise le reste à NULL, puis repose le CHECK sur les valeurs de l'enum Java. | [#bc12c21792839901-1] |
