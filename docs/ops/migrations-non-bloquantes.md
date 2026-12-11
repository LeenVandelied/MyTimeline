# Note de décision : migrations de contraintes non bloquantes (issue #242)

> Objectif : savoir quand une contrainte ajoutée sur une grosse table doit être posée en
> deux temps, et comment le faire sans bloquer les lectures et les écritures.
>
> Statut : décision d'exploitation. Aucune migration n'est modifiée ni lancée par cette note.
> La base du projet est PostgreSQL 16 (`postgres:16` dans `docker-compose.prod.yml`).

---

## 1. Pourquoi cette note

La migration `V12__users_role_not_null_check.sql` rend `users.role` obligatoire (`SET NOT NULL`)
et ajoute un `CHECK (role IN ('ROLE_USER', 'ROLE_ADMIN'))`. Chacune de ces deux instructions
prend un verrou `ACCESS EXCLUSIVE` sur `users` et parcourt toute la table pour vérifier les
lignes existantes. Pendant ce temps, plus aucune lecture ni écriture sur `users` ne passe,
et sur cette table cela veut dire plus d'authentification.

Sur la volumétrie actuelle, le parcours est trop court pour être perceptible. Le problème
apparaît si la table grossit en production et qu'une migration du même type arrive.

Une analogie : poser un cadenas sur la porte d'un magasin le temps de vérifier chaque rayon.
Avec une petite boutique, personne ne remarque l'attente. Avec un entrepôt, la file s'allonge
devant la porte. La version en deux temps affiche d'abord la règle à l'entrée (les nouveaux
articles sont contrôlés tout de suite), puis vérifie les rayons existants porte ouverte.

---

## 2. Quand basculer

Basculer vers la version en deux temps quand une migration ajoute une contrainte
(`CHECK`, ou `NOT NULL` sur une colonne existante) sur une table volumineuse, et en
particulier sur `users`, qui est lue à chaque requête authentifiée.

Seuil retenu : environ 100 000 lignes dans la table concernée.

Ce chiffre est une estimation, un ordre de grandeur et non une mesure. Il est à ajuster après
un essai chronométré de la migration sur une copie de la base de production (même volume,
même matériel que possible). Sous ce seuil, le verrou reste négligeable et la migration en
un temps, comme V12, reste acceptable. Au-dessus, ou si l'essai chronométré montre un verrou
perceptible, appliquer la procédure du §3.

Le seuil ne dit rien des autres opérations coûteuses d'une migration, par exemple un
`UPDATE` massif de correction de données. Celui-ci se traite à part (voir l'étape 0 du §4).

---

## 3. Procédure

### 3.1 Contrainte `CHECK` ordinaire

1. Migration 1 : poser la contrainte sans vérifier l'existant.

   ```sql
   ALTER TABLE users
       ADD CONSTRAINT ck_exemple CHECK (condition) NOT VALID;
   ```

2. Migration 2, séparée : valider la contrainte.

   ```sql
   ALTER TABLE users VALIDATE CONSTRAINT ck_exemple;
   ```

La séparation compte avec Flyway, qui exécute chaque migration dans sa propre transaction.
Le verrou fort de l'étape 1 est relâché au commit de la migration 1, avant que la validation
(le parcours long) ne démarre dans la migration 2.

Avant la migration 2, aucune ligne existante ne doit violer la contrainte, sinon la
validation échoue. Les nouvelles écritures, elles, sont contrôlées dès la migration 1.

### 3.2 Colonne obligatoire : le détour par un `CHECK`

`SET NOT NULL` n'accepte pas `NOT VALID`. Le détour :

1. Migration 1 : `ALTER TABLE users ADD CONSTRAINT ck_col_not_null CHECK (col IS NOT NULL) NOT VALID;`
2. Migration 2 : `ALTER TABLE users VALIDATE CONSTRAINT ck_col_not_null;`
3. Migration 3 : `ALTER TABLE users ALTER COLUMN col SET NOT NULL;`
   PostgreSQL saute alors le parcours de la table, car un `CHECK` valide prouve déjà
   l'absence de `NULL`.
4. Même migration 3 (ou suivante) : `ALTER TABLE users DROP CONSTRAINT ck_col_not_null;`
   Le `CHECK` devient redondant avec le `NOT NULL`.

La documentation de la version 16 décrit ce raccourci sans le dater. Le comportement est
attribué à PostgreSQL 12 et plus, ce que cette page 16 ne confirme pas. Le projet étant en 16,
cela ne change rien en pratique.

### 3.3 Verrou pris à chaque étape

| Étape | Verrou sur la table | Durée |
|---|---|---|
| `ADD CONSTRAINT ... CHECK ... NOT VALID` | `ACCESS EXCLUSIVE` | Très courte, pas de parcours |
| `VALIDATE CONSTRAINT` | `SHARE UPDATE EXCLUSIVE` | Parcours complet, sans bloquer les lectures ni les écritures concurrentes |
| `SET NOT NULL` avec `CHECK` validé | `ACCESS EXCLUSIVE` | Très courte, parcours sauté |
| `DROP CONSTRAINT` | `ACCESS EXCLUSIVE` | Très courte |

Pour la documentation de PostgreSQL, la plupart des formes de `ADD table_constraint` demandent
un `ACCESS EXCLUSIVE` et tout `ALTER TABLE` en prend un sauf mention contraire. Avec `NOT VALID`,
le parcours est sauté, donc le verrou est tenu très peu de temps. La validation prend seulement
un `SHARE UPDATE EXCLUSIVE`. La colonne durée est la conséquence de ces textes et non une
mesure. Pour `DROP CONSTRAINT`, la page ne mentionne pas de verrou plus léger, d'où
`ACCESS EXCLUSIVE` par défaut.

---

## 4. Exemple : la contrainte de rôle de V12

`V12` fait, dans une seule migration :

```sql
update users set role = 'ROLE_USER'
 where role is null or role not in ('ROLE_USER', 'ROLE_ADMIN');

alter table users alter column role set not null;

alter table users drop constraint if exists ck_users_role;
alter table users add constraint ck_users_role
    check (role in ('ROLE_USER', 'ROLE_ADMIN'));
```

Écrite en plusieurs temps, la même intention donne ceci. Les numéros Vn sont indicatifs.

Étape 0, hors migration ou dans une migration dédiée : le nettoyage des lignes non conformes.
Sur une grosse table, le faire par lots (par exemple par tranches d'identifiants) plutôt qu'en
un seul `UPDATE`, qui garde ses verrous de ligne jusqu'au commit.

```sql
-- Vn : poser les règles sur les nouvelles écritures (verrou très court)
alter table users
    add constraint ck_users_role_not_null check (role is not null) not valid;
alter table users
    add constraint ck_users_role check (role in ('ROLE_USER', 'ROLE_ADMIN')) not valid;

-- Vn+1 : valider (SHARE UPDATE EXCLUSIVE), après l'étape 0
alter table users validate constraint ck_users_role_not_null;
alter table users validate constraint ck_users_role;

-- Vn+2 : NOT NULL sans parcours, puis retrait du CHECK devenu redondant
alter table users alter column role set not null;
alter table users drop constraint ck_users_role_not_null;
```

Pourquoi deux contraintes : `CHECK (role IN (...))` ne rejette pas les `NULL` (la condition
vaut alors `NULL`, et un `CHECK` laisse passer ce résultat). Il ne remplace donc pas
`CHECK (role IS NOT NULL)` pour le détour.

V12 reste telle quelle. Elle est déjà appliquée, et la modifier provoquerait un
checksum mismatch Flyway. Cet exemple sert de modèle pour la prochaine migration de ce type.

Retour arrière manuel (Flyway Community ne rejoue pas les undo) : `drop constraint` de chaque
contrainte posée, et `alter column role drop not null` si l'étape Vn+2 est passée.

---

## 5. Décision tracée

| Élément | Valeur |
|---|---|
| Date | 2026-12-11 |
| Décideur | Loïc de Laforcade |
| Ticket | #242 |
| Décision | Poser les contraintes sur une table de plus d'environ 100 000 lignes en deux temps (`NOT VALID` puis `VALIDATE CONSTRAINT`), avec le détour `CHECK (col IS NOT NULL)` pour les colonnes obligatoires |
| Réserve | Le seuil est une estimation à ajuster après un essai chronométré sur une copie de la base |

---

## 6. Références

Documentation officielle de PostgreSQL 16, page `ALTER TABLE` :
<https://www.postgresql.org/docs/16/sql-altertable.html>

Passages utilisés : `ADD table_constraint [ NOT VALID ]`, `VALIDATE CONSTRAINT`,
`SET/DROP NOT NULL` et la section Notes sur `NOT VALID`.
