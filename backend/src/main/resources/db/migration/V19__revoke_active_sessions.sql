-- =============================================================
-- V19__revoke_active_sessions.sql — les sessions sont renouvelées au déploiement
--
-- Les sessions sont renouvelées avec la nouvelle résolution du compte par la
-- session. Toutes les sessions encore actives sont révoquées : chaque
-- utilisateur se reconnecte une fois.
--
-- Migration de données seule : aucun changement de schéma ni de mapping JPA.
--
-- revoked_at est un `timestamp` sans fuseau, alimenté par l'application avec
-- LocalDateTime.now() : localtimestamp garde la même forme.
--
-- IDEMPOTENCE : seules les lignes dont revoked_at est NULL sont modifiées, les
-- dates de révocation existantes restent.
--
-- NE PAS éditer V1..V18 (déjà appliquées -> checksum mismatch Flyway). V19 only.
-- =============================================================

-- lock_timeout local : la migration échoue vite plutôt que d'attendre les verrous
-- de lignes de `sessions`.
set local lock_timeout = '5s';

update sessions
   set revoked_at = localtimestamp
 where revoked_at is null;

-- =============================================================
-- ROLLBACK (manuel — Flyway Community ne rejoue pas les undo) :
--
--   Pas de retour arrière : les utilisateurs se reconnectent.
-- =============================================================
