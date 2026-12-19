-- =============================================================
-- V18__products_user_id_not_null.sql — products.user_id devient obligatoire (issue #1045)
--
-- Un produit appartient toujours à un utilisateur (règle PRO-003). Cette
-- migration porte la règle jusqu'en base avec NOT NULL.
--
-- Arrêt sans suppression : si des produits n'ont pas d'utilisateur, la
-- migration s'arrête avec un message explicite et ne modifie rien. Aucune
-- donnée n'est supprimée ni rattachée automatiquement. Il faut rattacher ou
-- supprimer ces produits à la main, puis relancer la migration.
--
-- Mapping JPA : ProductEntity.user (@ManyToOne(optional = false),
-- @JoinColumn(nullable = false)). ddl-auto=validate : le NOT NULL DOIT
-- correspondre au mapping.
--
-- IDEMPOTENCE : le contrôle et l'ALTER s'exécutent dans la transaction de la
-- migration. Si le contrôle échoue, rien n'est appliqué et la relance, après
-- rattachement des produits, repart d'une base à V17. SET NOT NULL est de
-- toute façon rejouable.
--
-- NE PAS éditer V1..V17 (déjà appliquées -> checksum mismatch Flyway). V18 only.
-- =============================================================

-- Un seul ALTER TABLE (un seul verrou ACCESS EXCLUSIVE) et un lock_timeout local :
-- la migration échoue vite plutôt que de bloquer les lectures de `products`.
set local lock_timeout = '5s';

do $$
declare
    orphan_count bigint;
begin
    select count(*) into orphan_count from products where user_id is null;

    if orphan_count > 0 then
        raise exception 'Migration V18 interrompue : % produit(s) sans utilisateur. Rattachez ou supprimez ces produits avant de relancer la migration. Aucune donnée n''a été modifiée.', orphan_count;
    end if;

    alter table products alter column user_id set not null;
end
$$;

-- =============================================================
-- ROLLBACK (manuel — Flyway Community ne rejoue pas les undo) :
--
--   alter table products alter column user_id drop not null;
--   -- NB : le mapping ProductEntity.user (optional, nullable) doit revenir en
--   --      arrière dans le même déploiement, sinon ddl-auto=validate échoue.
-- =============================================================
