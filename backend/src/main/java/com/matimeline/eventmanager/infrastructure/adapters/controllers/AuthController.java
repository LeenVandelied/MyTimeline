package com.matimeline.eventmanager.infrastructure.adapters.controllers;

import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.MalformedJwtException;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.Optional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.matimeline.eventmanager.application.dtos.AuthRequest;
import com.matimeline.eventmanager.application.dtos.ForgotPasswordRequest;
import com.matimeline.eventmanager.application.dtos.RegisterRequest;
import com.matimeline.eventmanager.application.dtos.ResetPasswordRequest;
import com.matimeline.eventmanager.application.dtos.UserResponse;
import com.matimeline.eventmanager.domain.models.User;
import com.matimeline.eventmanager.domain.ports.services.PasswordResetService;
import com.matimeline.eventmanager.domain.ports.services.SessionService;
import com.matimeline.eventmanager.domain.ports.services.UserService;
import com.matimeline.eventmanager.infrastructure.security.ClientIpAnonymizer;
import com.matimeline.eventmanager.infrastructure.security.CustomUserDetails;
import com.matimeline.eventmanager.infrastructure.security.CustomUserDetailsService;
import com.matimeline.eventmanager.infrastructure.security.JwtService;
import com.matimeline.eventmanager.infrastructure.security.SessionAccountResolver;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    // Diagnostic : les catch (Exception e) génériques renvoyaient 500 SANS trace,
    // rendant tout incident (secret JWT invalide, DB HS...) aveugle. On loggue
    // désormais la stacktrace. logger.error(msg, e) — jamais la valeur d'un secret.
    private static final Logger logger = LoggerFactory.getLogger(AuthController.class);

    private final AuthenticationManager authenticationManager;
    private final UserService userService;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;
    // A8/DIP : injection via le PORT (interface domaine), pas l'impl concrète.
    private final PasswordResetService passwordResetService;
    // #73 : enregistrement/révocation des sessions (jti). Port métier, pas l'impl.
    private final SessionService sessionService;
    private final SessionAccountResolver sessionAccountResolver;

    public AuthController(AuthenticationManager authenticationManager, JwtService jwtService, CustomUserDetailsService userDetailsService, UserService userService, PasswordEncoder passwordEncoder, PasswordResetService passwordResetService, SessionService sessionService, SessionAccountResolver sessionAccountResolver) {
        this.authenticationManager = authenticationManager;
        this.userService = userService;
        this.jwtService = jwtService;
        this.passwordEncoder = passwordEncoder;
        this.passwordResetService = passwordResetService;
        this.sessionService = sessionService;
        this.sessionAccountResolver = sessionAccountResolver;
    }

    private static final String JWT_COOKIE = "jwt";
    private static final String COOKIE_PATH = "/";
    private static final String COOKIE_SAME_SITE = "Lax";
    private static final int COOKIE_MAX_AGE = 60 * 60 * 24 * 2;

    // BR-AUT-007 / A6 / A7 : attributs Secure et Domain externalisés par profil
    // (application-{dev,prod}.properties). En dur, Secure=false exposait le token
    // hors HTTPS et domain="localhost" cassait tout déploiement non-localhost.
    @Value("${app.cookie.secure}")
    private boolean cookieSecure;

    @Value("${app.cookie.domain}")
    private String cookieDomain;

    /**
     * Construit le cookie {@code jwt} avec des attributs IDENTIQUES pour la pose
     * et la suppression (BR-AUT-010 / A6). Sans cette identité (HttpOnly, Secure,
     * Path, Domain, SameSite), le navigateur ne matche pas le cookie à effacer.
     * Secure et Domain proviennent du profil actif ({@code app.cookie.*}).
     *
     * @param value   valeur du token (vide pour suppression)
     * @param maxAge  durée de vie en secondes ; 0 pour supprimer
     */
    private Cookie buildJwtCookie(String value, int maxAge) {
        Cookie jwtCookie = new Cookie(JWT_COOKIE, value);
        jwtCookie.setHttpOnly(true);
        jwtCookie.setSecure(cookieSecure);
        jwtCookie.setPath(COOKIE_PATH);
        if (cookieDomain != null && !cookieDomain.isBlank()) {
            jwtCookie.setDomain(cookieDomain);
        }
        jwtCookie.setMaxAge(maxAge);
        jwtCookie.setAttribute("SameSite", COOKIE_SAME_SITE);
        return jwtCookie;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody AuthRequest authRequest,
                                   HttpServletRequest request, HttpServletResponse response) {
        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(authRequest.getUsername(), authRequest.getPassword()));

            SecurityContextHolder.getContext().setAuthentication(authentication);
            String jwtToken = jwtService.generateToken(authentication);

            // #73 : enregistrer la session pour rendre le token révocable. Le jti est
            // porté par le token (généré dans generateToken) ; on l'extrait pour la clé
            // de session. deviceInfo = User-Agent (borné) ; IP TRONQUÉE (RGPD) avant
            // persistance (jamais l'IP complète en clair).
            CustomUserDetails userDetails = (CustomUserDetails) authentication.getPrincipal();
            if (!registerSession(jwtToken, userDetails.getUser(), request)) {
                // Mot de passe changé (ou compte supprimé) depuis l'authentification : même
                // réponse que des identifiants refusés.
                throw new BadCredentialsException("compte modifié pendant la connexion");
            }

            response.addCookie(buildJwtCookie(jwtToken, COOKIE_MAX_AGE));
            // BR-AUT-007 / anti-pattern A3 : le JWT est transmis UNIQUEMENT via le
            // cookie HttpOnly. Ne jamais renvoyer le token brut dans le body, sinon
            // un script XSS pourrait le lire et annuler le bénéfice du HttpOnly.
            return ResponseEntity.ok(Map.of("message", "Authentification réussie"));
        } catch (BadCredentialsException e) {
            // BR-AUT-005 : code neutre (ne distingue pas username inconnu vs mot de
            // passe faux). #288 : vocabulaire unifié sur ErrorCode, code au niveau du
            // statut HTTP (401 -> "unauthorized"), forme plate {"error": <code>}.
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", ErrorCode.UNAUTHORIZED.getCode()));
        } catch (Exception e) {
            logger.error("Échec inattendu du login (username={})", authRequest.getUsername(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", ErrorCode.INTERNAL_ERROR.getCode()));
        }
    }

    @GetMapping("/me")
    public ResponseEntity<?> getUserDetails(@CookieValue(name = "jwt", required = false) String token) {
        try {
            if (token == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Map.of("error", ErrorCode.UNAUTHORIZED.getCode()));
            }

            // #73 (BR-AUT-011) : /api/auth/** est bypassé par JwtFilter, la session n'est
            // donc PAS vérifiée par la chaîne Security : elle l'est ici. Sans ce contrôle, un
            // token RÉVOQUÉ (logout / DELETE session) lirait encore /me (200) et le frontend
            // croirait la session active.
            Optional<CustomUserDetails> account = sessionAccountResolver.resolve(token);

            if (account.isEmpty()) {
                // Anti-énumération de compte (#289, cohérence avec /refresh #113) : session
                // inactive ou compte disparu renvoient le MÊME 401 générique qu'un token
                // invalide/expiré, jamais un 404 "User not found" distinct.
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Map.of("error", ErrorCode.UNAUTHORIZED.getCode()));
            }

            return ResponseEntity.ok(UserResponse.fromDomain(account.get().getUser()));
        } catch (ExpiredJwtException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", ErrorCode.UNAUTHORIZED.getCode()));
        } catch (MalformedJwtException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", ErrorCode.UNAUTHORIZED.getCode()));
        } catch (JwtException e) {
            // #312 : catch-all JJWT aligné sur /refresh (BR-AUT-009). Placé APRÈS les
            // catchs spécifiques ExpiredJwtException/MalformedJwtException (sous-types
            // de JwtException, sinon erreur de compilation "catch inatteignable") pour
            // ne rien changer à leur comportement existant. Couvre notamment
            // SignatureException (token altéré/signé avec une autre clé), qui tombait
            // jusqu'ici dans le catch (Exception) générique -> 500. Même 401 générique
            // que les deux catchs ci-dessus et que /refresh : aucun side-channel
            // supplémentaire (un 500 vs 401 révélerait le type d'échec de parsing).
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", ErrorCode.UNAUTHORIZED.getCode()));
        } catch (Exception e) {
            logger.error("Échec inattendu de /me", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", ErrorCode.INTERNAL_ERROR.getCode()));
        }
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@Valid @RequestBody RegisterRequest registerRequest) {
        try {
            Optional<User> existingUser = userService.findDomainUserByUsername(registerRequest.getUsername());

            if (existingUser.isPresent()) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body(Map.of("error", ErrorCode.CONFLICT.getCode()));
            }

            String hashedPassword = passwordEncoder.encode(registerRequest.getPassword());

            // BR-AUT-006 : le rôle est forcé à ROLE_USER à l'inscription. Le RegisterRequest
            // ne porte aucun champ de rôle, le client ne peut donc pas en choisir un.
            User newUser = new User(
                null,
                registerRequest.getName(),
                registerRequest.getUsername(),
                hashedPassword,
                "ROLE_USER", 
                registerRequest.getEmail()
            );

            userService.createUser(newUser);

            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(Map.of("message", "User registered successfully"));
        } catch (DataIntegrityViolationException e) {
            // BR-AUT-001 : violation de contrainte unique (username/email).
            // Couvre la course concurrente non rattrapée par le pré-check applicatif
            // ainsi que l'unicité de l'email (aucun pré-check applicatif).
            // #288 : discriminant username/email supprimé du body — le frontend
            // (register/page.tsx) mappe le 409 par STATUT HTTP seul, jamais par le
            // champ. Code unique "conflict" au niveau du statut, forme plate.
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", ErrorCode.CONFLICT.getCode()));
        } catch (Exception e) {
            logger.error("Échec inattendu de register (username={})", registerRequest.getUsername(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", ErrorCode.INTERNAL_ERROR.getCode()));
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout(@CookieValue(name = "jwt", required = false) String token,
                                    HttpServletResponse response) {
        try {
            // #73 (BR-AUT-010) : logout révoque désormais le jti courant EN BASE — le
            // token capturé avant expiration est neutralisé côté serveur, pas seulement
            // effacé du navigateur. Idempotent : jti inconnu/déjà révoqué/absent -> no-op.
            revokeSessionSilently(token);
            // BR-AUT-010 : attributs identiques à la pose (login/refresh) pour
            // que le navigateur matche et efface le cookie. maxAge=0 = suppression.
            response.addCookie(buildJwtCookie("", 0));
            return ResponseEntity.ok(Map.of("message", "Logged out successfully"));
        } catch (Exception e) {
            logger.error("Échec inattendu du logout", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", ErrorCode.INTERNAL_ERROR.getCode()));
        }
    }

    @PostMapping("/refresh")
    public ResponseEntity<?> refreshToken(@CookieValue(name = "jwt", required = false) String token,
                                         HttpServletRequest request,
                                         HttpServletResponse response) {
        try {
            if (token == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Map.of("error", ErrorCode.UNAUTHORIZED.getCode()));
            }

            // BR-AUT-009 / anti-pattern A5 : valider l'expiration, la signature ET la session
            // du token courant AVANT toute ré-émission. Sans ce contrôle, un token expiré ou
            // révoqué (logout / DELETE session) pourrait être renouvelé indéfiniment. Les
            // JwtException levées par la résolution sont rattrapées ci-dessous.
            Optional<CustomUserDetails> account = sessionAccountResolver.resolve(token);

            if (account.isEmpty()) {
                // Anti-énumération de compte (review PR #113) : session inactive ou compte
                // disparu renvoient le MÊME 401 générique qu'un token expiré/invalide.
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Map.of("error", ErrorCode.UNAUTHORIZED.getCode()));
            }

            CustomUserDetails userDetails = account.get();
            Authentication authentication = new UsernamePasswordAuthenticationToken(
                userDetails, null, userDetails.getAuthorities());

            String newToken = jwtService.generateToken(authentication);

            // Rotation de session : la même ligne passe au nouveau jti, en une écriture. Si la
            // session a été révoquée ou renouvelée depuis la résolution ci-dessus, le nouveau
            // token n'est pas remis : même 401 générique, cookie inchangé.
            if (!rotateSession(token, newToken, request)) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Map.of("error", ErrorCode.UNAUTHORIZED.getCode()));
            }

            response.addCookie(buildJwtCookie(newToken, COOKIE_MAX_AGE));
            return ResponseEntity.ok(Map.of("message", "Token refreshed successfully"));
        } catch (JwtException e) {
            // BR-AUT-009 : token expiré (ExpiredJwtException) ou signature/format
            // invalide (SignatureException, MalformedJwtException...) levé par
            // la résolution du compte -> 401, jamais de ré-émission ni de 500.
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", ErrorCode.UNAUTHORIZED.getCode()));
        } catch (Exception e) {
            logger.error("Échec inattendu du refresh", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", ErrorCode.INTERNAL_ERROR.getCode()));
        }
    }

    /**
     * Mot de passe oublié (#49). Génère + envoie un token de réinitialisation si
     * l'email correspond à un compte existant.
     *
     * <p>BR-AUT-012 (anti-énumération) : répond TOUJOURS 200 quel que soit le
     * résultat du lookup — le service ne lève aucune exception révélant l'existence
     * du compte. Le seul 400 possible vient de la validation @Valid (corps malformé /
     * email absent), traité par GlobalExceptionHandler.
     *
     * <p>#142 : le champ {@code locale} du corps (optionnel, non validé) choisit la
     * langue de l'email. Il n'est PAS contraint : une locale absente ou inconnue
     * retombe sur le français côté adapter, sans changer le code de réponse.
     */
    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        passwordResetService.requestReset(request.getEmail(), request.getLocale());
        // Message neutre identique dans tous les cas (compte trouvé ou non).
        return ResponseEntity.ok(Map.of(
                "message", "Si un compte correspond à cet email, un lien de réinitialisation a été envoyé."));
    }

    /**
     * Réinitialise le mot de passe (#49). Token valide (existant, non expiré >15 min,
     * non consommé) -> met à jour le hash BCrypt + marque consommé + révoque toutes les
     * sessions du compte -> 200. Token
     * invalide/expiré/déjà utilisé -> InvalidPasswordResetTokenException -> 400
     * (GlobalExceptionHandler).
     */
    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        passwordResetService.resetPassword(request.getToken(), request.getNewPassword());
        return ResponseEntity.ok(Map.of("message", "Mot de passe réinitialisé avec succès."));
    }

    /**
     * #73 : enregistre la session correspondant au token émis (jti extrait du token).
     * deviceInfo = User-Agent borné à 255 caractères ; IP TRONQUÉE (RGPD) — l'IP
     * complète n'est JAMAIS persistée. expiresAt aligné sur la durée de vie du JWT.
     * Best-effort : un jti absent (ne devrait pas arriver) ne casse pas le login.
     *
     * @param user compte authentifié par l'appelant, tel que lu à l'authentification
     * @return {@code false} si le compte a changé depuis : le token ne doit pas être remis
     */
    private boolean registerSession(String token, User user, HttpServletRequest request) {
        String jti = jwtService.extractJti(token);
        if (jti == null) {
            return true;
        }
        return sessionService.createSession(
                jti,
                user.getId(),
                user.getPassword(),
                deviceInfo(request),
                anonymizedIp(request),
                sessionExpiry()).isPresent();
    }

    /** Passe la session du token courant au jti du nouveau, avec les mêmes règles que registerSession. */
    private boolean rotateSession(String currentToken, String newToken, HttpServletRequest request) {
        return sessionService.rotateSession(
                jwtService.extractJti(currentToken),
                jwtService.extractJti(newToken),
                deviceInfo(request),
                anonymizedIp(request),
                sessionExpiry());
    }

    /**
     * Révoque le jti porté par {@code token}. Silencieux : un token null/malformé/expiré
     * ou sans jti est un no-op (logout doit toujours réussir côté cookie).
     */
    private void revokeSessionSilently(String token) {
        if (token == null || token.isEmpty()) {
            return;
        }
        try {
            sessionService.revokeCurrentSession(jwtService.extractJti(token));
        } catch (JwtException e) {
            // token expiré/malformé -> rien à révoquer (déjà inutilisable).
        }
    }

    /** User-Agent borné (255 car., taille de la colonne device_info). */
    private String deviceInfo(HttpServletRequest request) {
        String ua = request.getHeader("User-Agent");
        if (ua == null) {
            return null;
        }
        return ua.length() > 255 ? ua.substring(0, 255) : ua;
    }

    private String anonymizedIp(HttpServletRequest request) {
        return ClientIpAnonymizer.anonymize(request.getRemoteAddr());
    }

    private LocalDateTime sessionExpiry() {
        return LocalDateTime.now().plusSeconds(COOKIE_MAX_AGE);
    }
}