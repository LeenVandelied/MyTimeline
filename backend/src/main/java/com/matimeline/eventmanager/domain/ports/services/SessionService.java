package com.matimeline.eventmanager.domain.ports.services;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.matimeline.eventmanager.domain.models.Session;

/**
 * Port métier de gestion des sessions actives (issue #73).
 *
 * <p>Interface domaine ; implémentation en couche application
 * ({@code SessionServiceImpl}). Aucune dépendance framework / JWT / HTTP : la
 * troncature IP RGPD et la génération de jti sont assurées en amont (couche
 * infrastructure), le domaine ne manipule que des valeurs déjà nettoyées.
 *
 * <p>Contrat de révocation (BR-AUT-010/011, BR-AUT-009) :
 * <ul>
 *   <li>{@link #createSession} : enregistre une émission de token (au login).</li>
 *   <li>{@link #findActiveSessionOwner} : consulté à chaque requête authentifiée.</li>
 *   <li>{@link #rotateSession} : renouvellement du token, sur la même session.</li>
 *   <li>{@link #revokeCurrentSession} : logout (révoque le jti courant).</li>
 *   <li>{@link #revokeSession} : révocation ciblée avec ownership.</li>
 *   <li>{@link #revokeOtherSessions} : "déconnecter les autres appareils", changement de mot de passe.</li>
 *   <li>{@link #revokeAllSessions} : réinitialisation de mot de passe, suppression de compte.</li>
 * </ul>
 */
public interface SessionService {

    /**
     * Enregistre une nouvelle session active à l'émission d'un token, si le mot de passe du
     * compte est toujours celui avec lequel la connexion a été authentifiée. La vérification
     * et l'enregistrement partagent une transaction.
     *
     * @param jti          identifiant unique du JWT (claim jti)
     * @param userId       propriétaire de la session
     * @param authenticatedPasswordHash hash du mot de passe vérifié à l'authentification
     * @param deviceInfo   User-Agent (ou description device), peut être {@code null}
     * @param ipAddress    IP DÉJÀ TRONQUÉE (dernier octet IPv4 à zéro), jamais l'IP complète
     * @param expiresAt    expiration du token (alignée sur la durée de vie du JWT)
     * @return la session, ou vide si le mot de passe a changé ou si le compte n'existe plus :
     *         le token ne doit alors pas être remis au client.
     */
    Optional<Session> createSession(String jti, UUID userId, String authenticatedPasswordHash,
                                    String deviceInfo, String ipAddress,
                                    java.time.LocalDateTime expiresAt);

    /**
     * Id du propriétaire de la session ACTIVE (ni révoquée, ni expirée) qui porte ce
     * {@code jti} : c'est la session qui désigne le compte. Vide si le jti est
     * {@code null}, inconnu, révoqué ou expiré. Appelé à CHAQUE requête authentifiée
     * (lookup indexé — BR-AUT-011).
     */
    Optional<UUID> findActiveSessionOwner(String jti);

    /** Sessions actives du user courant (GET /api/sessions). */
    List<Session> getActiveSessions(UUID userId);

    /**
     * Fait passer la session active portant {@code currentJti} au jti du nouveau token
     * (POST /refresh, BR-AUT-009). La session garde son id, son propriétaire et sa date de
     * création ; l'ancien jti ne désigne plus aucune session.
     *
     * @param ipAddress IP DÉJÀ TRONQUÉE, comme pour {@link #createSession}
     * @return {@code false} si {@code currentJti} est {@code null} ou ne désigne plus une
     *         session active : le nouveau token ne doit alors pas être remis au client.
     */
    boolean rotateSession(String currentJti, String newJti, String deviceInfo, String ipAddress,
                          java.time.LocalDateTime expiresAt);

    /**
     * Révoque le token courant (POST /logout, BR-AUT-010). No-op idempotent si le jti
     * est inconnu / déjà révoqué. {@code jti} NULL toléré (no-op).
     */
    void revokeCurrentSession(String jti);

    /**
     * Révoque une session ciblée (DELETE /api/sessions/{id}). Vérifie l'OWNERSHIP :
     * la session doit appartenir à {@code userId}, sinon
     * {@code SessionNotFoundException} (404, anti-énumération).
     */
    void revokeSession(UUID sessionId, UUID userId);

    /**
     * Révoque toutes les sessions actives du user SAUF celle du jti courant
     * (DELETE /api/sessions/others, changement de mot de passe). Renvoie le nombre de
     * sessions révoquées.
     * {@code currentJti} NULL -> toutes sont révoquées.
     */
    int revokeOtherSessions(UUID userId, String currentJti);

    /**
     * Révoque TOUTES les sessions actives du user (déconnexion globale).
     * Consommé par la réinitialisation de mot de passe et la suppression de compte (#78).
     * Renvoie le nombre de sessions révoquées.
     */
    int revokeAllSessions(UUID userId);
}
