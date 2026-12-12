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
4. Même migration 3 (ou suivante), dans une instruction séparée :
   `ALTER TABLE users DROP CONSTRAINT ck_col_not_null;`
   Le `CHECK` devient redondant avec le `NOT NULL`.

Les étapes 3 et 4 doivent être deux instructions distinctes. La page `ALTER TABLE` précise que
le parcours est sauté seulement si le `CHECK` valide n'est pas supprimé dans la même commande.
Un `ALTER TABLE users ALTER COLUMN col SET NOT NULL, DROP CONSTRAINT ck_col_not_null;` relance donc
le parcours complet sous `ACCESS EXCLUSIVE`, ce que la procédure cherche à éviter.

Cette optimisation de `SET NOT NULL` date de PostgreSQL 12. Les notes de version 12 la
mentionnent ainsi : « Allow ALTER TABLE ... SET NOT NULL to avoid unnecessary table scans ».
Le projet étant en 16, elle s'applique.

### 3.3 Verrou pris à chaque étape

| Étape | Verrou sur la table | Durée de détention |
|---|---|---|
| `ADD CONSTRAINT ... CHECK ... NOT VALID` | `ACCESS EXCLUSIVE` | Très courte, pas de parcours |
| `VALIDATE CONSTRAINT` | `SHARE UPDATE EXCLUSIVE` | Parcours complet, sans bloquer les lectures ni les écritures concurrentes |
| `SET NOT NULL` avec `CHECK` validé (instruction seule) | `ACCESS EXCLUSIVE` | Très courte, parcours sauté |
| `DROP CONSTRAINT` | `ACCESS EXCLUSIVE` | Très courte |

La colonne décrit le temps pendant lequel le verrou est tenu une fois obtenu, pas le temps
d'attente pour l'obtenir (voir le §3.4).

Pour la documentation de PostgreSQL, la plupart des formes de `ADD table_constraint` demandent
un `ACCESS EXCLUSIVE` et tout `ALTER TABLE` en prend un sauf mention contraire. Avec `NOT VALID`,
le parcours est sauté, donc le verrou est tenu très peu de temps. La validation prend seulement
un `SHARE UPDATE EXCLUSIVE`. Selon la page sur les verrous explicites, ce mode n'entre pas en
conflit avec `ROW EXCLUSIVE` (pris par `INSERT`, `UPDATE`, `DELETE`) ni avec `ACCESS SHARE`
(pris par `SELECT`), alors que `ACCESS EXCLUSIVE` entre en conflit avec tous les modes. La colonne
durée est la conséquence de ces textes et non une mesure. Pour `DROP CONSTRAINT`, la page
`ALTER TABLE` ne mentionne pas de verrou plus léger, d'où `ACCESS EXCLUSIVE` par défaut.

### 3.4 `lock_timeout` en tête des migrations à verrou exclusif

Commencer chaque migration qui prend un `ACCESS EXCLUSIVE` (pose `NOT VALID`, `SET NOT NULL`,
`DROP CONSTRAINT`) par un délai d'attente de quelques secondes :

```sql
SET lock_timeout = '5s';
```

La valeur de 5 secondes est un point de départ à ajuster. Selon la page de configuration de
PostgreSQL 16, `lock_timeout` abandonne toute instruction qui attend plus longtemps que ce délai
pour obtenir un verrou, avec une limite appliquée à chaque tentative, et la valeur zéro (le
défaut) désactive le délai. La page déconseille de le régler dans `postgresql.conf`, car il
affecterait toutes les sessions. Le placer dans la migration limite l'effet à celle-ci.

Intérêt (inférence, non vérifiée dans la documentation) : `ACCESS EXCLUSIVE` entre en conflit avec
tous les modes, donc la demande attend la fin des transactions en cours sur `users`. Pendant
cette attente, les requêtes suivantes sur la table risquent de s'empiler derrière elle. Un
délai court fait échouer la migration proprement (Flyway s'arrête, on relance hors pic) au
lieu de laisser la table figée. Cet effet de file d'attente est à confirmer lors de l'essai
chronométré.

---

## 4. Exemple : la contrainte de rôle de V12

[`V12__users_role_not_null_check.sql`](../../backend/src/main/resources/db/migration/V12__users_role_not_null_check.sql)
fait, dans une seule migration :

```sql
update users set role = 'ROLE_USER'
 where role is null or role not in ('ROLE_USER', 'ROLE_ADMIN');

alter table users alter column role set not null;

alter table users drop constraint if exists ck_users_role;
alter table users add constraint ck_users_role
    check (role in ('ROLE_USER', 'ROLE_ADMIN'));
```

L'exemple ci-dessous décrit l'état d'avant V12, quand `ck_users_role` n'existait pas encore.
Dans la base réelle, V12 est appliquée et la contrainte existe déjà, donc ces migrations ne
sont pas à rejouer. Elles servent de modèle pour la prochaine migration de ce type.

Écrite en plusieurs temps, la même intention donne ceci. Les numéros Vn sont indicatifs.
Chaque migration qui prend un `ACCESS EXCLUSIVE` commence par `SET lock_timeout = '5s';` (§3.4).

```sql
-- Vn : poser les règles sur les nouvelles écritures (verrou très court)
set lock_timeout = '5s';
alter table users
    add constraint ck_users_role_not_null check (role is not null) not valid;
alter table users
    add constraint ck_users_role check (role in ('ROLE_USER', 'ROLE_ADMIN')) not valid;
```

Nettoyage des lignes non conformes, après la pose `NOT VALID`. L'ordre compte. Une fois les
contraintes posées, plus aucune écriture non conforme ne peut entrer, donc le nettoyage
rattrape un stock qui ne grossit plus. Fait avant, il laisserait passer des lignes non conformes
entre le nettoyage et la pose. Sur une grosse table, le faire par lots (par exemple par tranches
d'identifiants) plutôt qu'en un seul `UPDATE`, qui garde ses verrous de ligne jusqu'au commit.

```sql
-- Vn+1 (ou script hors migration) : nettoyage, valeur par défaut de V12
update users set role = 'ROLE_USER'
 where role is null or role not in ('ROLE_USER', 'ROLE_ADMIN');
```

Si le nettoyage se fait hors migration (script lancé à la main, par lots), la migration de
validation part dans un déploiement ultérieur, une fois le nettoyage terminé. Sinon Flyway
enchaîne les migrations en attente au démarrage, la validation échoue sur les lignes non
conformes restantes et bloque le démarrage de l'application. Si le nettoyage est lui-même une
migration, la validation peut le suivre dans le même déploiement.

```sql
-- Vn+2 : valider (SHARE UPDATE EXCLUSIVE), après le nettoyage
alter table users validate constraint ck_users_role_not_null;
alter table users validate constraint ck_users_role;

-- Vn+3 : NOT NULL sans parcours, puis retrait du CHECK devenu redondant
set lock_timeout = '5s';
alter table users alter column role set not null;
alter table users drop constraint ck_users_role_not_null;
```

Les deux dernières instructions restent séparées (§3.2). Pourquoi deux contraintes :
`CHECK (role IN (...))` ne rejette pas les `NULL` (la condition vaut alors `NULL`, et un
`CHECK` laisse passer ce résultat). Il ne remplace donc pas `CHECK (role IS NOT NULL)` pour
le détour.

V12 reste telle quelle. Elle est déjà appliquée, et la modifier provoquerait un
checksum mismatch Flyway.

Retour arrière manuel (Flyway Community ne rejoue pas les undo), comme dans le rollback de V12 :

```sql
alter table users drop constraint if exists ck_users_role;
alter table users drop constraint if exists ck_users_role_not_null;
alter table users alter column role drop not null;  -- seulement si Vn+3 est passée
```

Le nettoyage n'est pas réversible : les valeurs d'origine (`NULL` ou hors énumération) sont
perdues. Sur une base réelle, auditer les lignes concernées avant de le lancer. Le runbook
[`flyway-v11-validation.md`](flyway-v11-validation.md) montre une démarche d'audit avant
migration (table de trace, décision explicite) réutilisable ici.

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

Documentation officielle de PostgreSQL 16 :

- Page `ALTER TABLE` : <https://www.postgresql.org/docs/16/sql-altertable.html>
  (`ADD table_constraint [ NOT VALID ]`, `VALIDATE CONSTRAINT`, `SET/DROP NOT NULL`, section Notes).
- Verrous explicites : <https://www.postgresql.org/docs/16/explicit-locking.html>
  (modes de verrou de table et conflits).
- Configuration, valeurs par défaut des sessions : <https://www.postgresql.org/docs/16/runtime-config-client.html>
  (`lock_timeout`).
- Notes de version 12.0 : <https://www.postgresql.org/docs/release/12.0/>
  (« Allow ALTER TABLE ... SET NOT NULL to avoid unnecessary table scans »).

Dans ce dépôt : [`V12__users_role_not_null_check.sql`](../../backend/src/main/resources/db/migration/V12__users_role_not_null_check.sql)
et [`flyway-v11-validation.md`](flyway-v11-validation.md).
