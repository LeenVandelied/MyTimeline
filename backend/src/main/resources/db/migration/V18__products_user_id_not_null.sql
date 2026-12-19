-- =============================================================
-- V18__products_user_id_not_null.sql : products.user_id devient obligatoire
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
-- @JoinColumn(nullable = false)).
-- =============================================================

DO $$
DECLARE
    orphan_count bigint;
BEGIN
    SELECT count(*) INTO orphan_count FROM products WHERE user_id IS NULL;

    IF orphan_count > 0 THEN
        RAISE EXCEPTION 'Migration V18 interrompue : % produit(s) sans utilisateur. Rattachez ou supprimez ces produits avant de relancer la migration. Aucune donnée n''a été modifiée.', orphan_count;
    END IF;

    ALTER TABLE products ALTER COLUMN user_id SET NOT NULL;
END
$$;
