package com.matimeline.eventmanager.infrastructure.adapters.controllers;

import java.util.Optional;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;

import org.springframework.http.MediaType;
import org.springframework.web.multipart.MultipartFile;

import com.matimeline.eventmanager.application.dtos.ChangePasswordRequest;
import com.matimeline.eventmanager.application.dtos.DeleteAccountRequest;
import com.matimeline.eventmanager.application.dtos.UpdatePreferencesRequest;
import com.matimeline.eventmanager.application.dtos.UserResponse;
import com.matimeline.eventmanager.application.dtos.UserUpdateRequest;
import com.matimeline.eventmanager.domain.exceptions.InvalidAvatarException;
import com.matimeline.eventmanager.domain.models.AvatarContent;
import com.matimeline.eventmanager.domain.models.ThemePreference;
import com.matimeline.eventmanager.domain.models.User;
import com.matimeline.eventmanager.domain.ports.services.AvatarService;
import com.matimeline.eventmanager.domain.ports.services.UserService;
import com.matimeline.eventmanager.infrastructure.security.CallerResolver;
import com.matimeline.eventmanager.infrastructure.security.CurrentJtiResolver;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;

/**
 * Endpoints de gestion du profil de l'utilisateur COURANT (#70).
 *
 * <p>Identité dérivée du JWT (cookie {@code jwt}), jamais d'un path/body param — même
 * principe que {@code EventController} (BR ownership). Routes protégées par
 * {@code .anyRequest().authenticated()} de {@code SecurityConfig} + {@code JwtFilter}
 * (qui ne bypass QUE {@code /api/auth/**}).
 *
 * <p>Hexagonal (A8) : dépend des PORTS ({@code UserService}) et de {@code CallerResolver}
 * (infra/security, identité via SecurityContext #93), pas du concret {@code UserServiceImpl}.
 * La logique de change-password (vérif ancien hash + re-hash + révocation des autres sessions)
 * vit dans {@code UserServiceImpl} via le port, pas ici.
 *
 * <p>BR-AUT-008 : aucune réponse n'expose le hash — {@code GET}/{@code PATCH} renvoient
 * {@code UserResponse} (projection sans {@code password}).
 */
@RestController
@RequestMapping("/api/me")
public class UserController {

    private final UserService userService;
    private final CallerResolver callerResolver;
    // #75 : gestion avatar via le PORT (A8/DIP), jamais l'impl concrète.
    private final AvatarService avatarService;
    private final CurrentJtiResolver currentJtiResolver;

    public UserController(UserService userService,
                          CallerResolver callerResolver,
                          AvatarService avatarService,
                          CurrentJtiResolver currentJtiResolver) {
        this.userService = userService;
        this.callerResolver = callerResolver;
        this.avatarService = avatarService;
        this.currentJtiResolver = currentJtiResolver;
    }

    private static final String JWT_COOKIE = "jwt";
    private static final String COOKIE_PATH = "/";
    private static final String COOKIE_SAME_SITE = "Lax";

    // BR-AUT-007 / A6/A7 : attributs Secure et Domain externalisés par profil, IDENTIQUES
    // à la pose du cookie dans AuthController. Sans cette identité (HttpOnly/Secure/Path/
    // Domain/SameSite), le navigateur ne matche pas le cookie à effacer (BR-AUT-010).
    @Value("${app.cookie.secure}")
    private boolean cookieSecure;

    @Value("${app.cookie.domain}")
    private String cookieDomain;

    /**
     * GET /api/me — profil de l'utilisateur courant SANS hash (BR-AUT-008).
     */
    @GetMapping
    public ResponseEntity<?> getCurrentUser() {
        Optional<User> callerOpt = callerResolver.currentUser();
        if (callerOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        return ResponseEntity.ok(UserResponse.fromDomain(callerOpt.get()));
    }

    /**
     * PATCH /api/me — met à jour name/email/username de l'utilisateur courant.
     * BR-AUT-001 : un {@code username} déjà porté par un AUTRE compte -> 409 CONFLICT.
     * BR-AUT-008 : renvoie {@code UserResponse} (jamais le hash).
     *
     * <p>#134 — politique anti-énumération de username. Le STATUT reste 409 (contrat
     * inchangé : {@code ProfileSection.tsx} et {@code register/page.tsx} discriminent
     * sur le statut HTTP seul, jamais sur le corps). C'est le MESSAGE qui devient
     * neutre : le corps portait {@code {"error":"username already taken"}}, qui
     * CONFIRMAIT textuellement l'existence d'un compte tiers. Il porte désormais le
     * MÊME code générique {@code {"error":"conflict"}} que {@code AuthController.register}
     * (#288) — corps strictement identique sur les deux surfaces, donc aucun oracle
     * exploitable dans le body sur l'une et pas l'autre.
     *
     * <p>Le 409 lui-même reste un oracle par statut : arbitrage produit assumé (#134,
     * l'UX de correction inline du champ username le vaut). L'atténuation est le
     * throttle par IP posé sur {@code PATCH /api/me} dans {@code RateLimitingFilter} —
     * il borne le DÉBIT d'énumération, il ne la supprime pas.
     */
    @PatchMapping
    public ResponseEntity<?> updateCurrentUser(@Valid @RequestBody UserUpdateRequest request) {
        Optional<User> callerOpt = callerResolver.currentUser();
        if (callerOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        User caller = callerOpt.get();

        // BR-AUT-001 : unicité du username. On rejette si le username demandé est déjà
        // pris par un AUTRE compte (id différent). Le changement vers son propre username
        // inchangé reste autorisé. (Check applicatif seul — race possible tant que la
        // contrainte DB unique n'est pas posée, cf. #42.)
        if (!request.getUsername().equals(caller.getUsername())) {
            Optional<User> existing = userService.findDomainUserByUsername(request.getUsername());
            if (existing.isPresent() && !existing.get().getId().equals(caller.getId())) {
                // #134 : corps NEUTRE, identique au 409 de register (AuthController).
                // Ne jamais réintroduire ici un libellé du type "username already taken".
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body(java.util.Map.of("error", ErrorCode.CONFLICT.getCode()));
            }
        }

        // User est immuable : on reconstruit en conservant id/role/password (hash),
        // seuls name/username/email sont modifiés.
        User updated = new User(
                caller.getId(),
                request.getName(),
                request.getUsername(),
                caller.getPassword(),
                caller.getRole(),
                request.getEmail(),
                caller.getAvatar());

        User saved = userService.updateUser(updated);
        return ResponseEntity.ok(UserResponse.fromDomain(saved));
    }

    /**
     * PUT /api/me/preferences — pose la préférence de thème du compte courant (#653,
     * ADR-010, BR-AUT-013). Route DÉDIÉE : {@code PATCH /api/me} n'est pas assoupli (il
     * exige name/username/email et porte l'oracle 409 du username, #134).
     *
     * <p>Corps {@code {"themePreference":"light"|"dark"|"system"}}, validation stricte
     * ({@link UpdatePreferencesRequest}) : toute autre valeur, {@code null} ou absente -> 400.
     * Remplacement idempotent. Identité TOUJOURS dérivée du JWT ({@code CallerResolver}),
     * jamais du corps (ownership structurel). 401 si non authentifié ; 200 +
     * {@code UserResponse} à jour (BR-AUT-008 : jamais le hash).
     *
     * <p>Plafonné PAR UTILISATEUR authentifié (30/min), pas par IP : {@code UserRateLimitingFilter}
     * (#831, ADR-010 § 7 amendé S112) — 429 {@code {"error":"too_many_requests"}} au-delà.
     */
    @PutMapping("/preferences")
    public ResponseEntity<?> updatePreferences(@Valid @RequestBody UpdatePreferencesRequest request) {
        Optional<User> callerOpt = callerResolver.currentUser();
        if (callerOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        // @Pattern garantit une valeur connue : fromValue ne peut pas lever ici.
        ThemePreference preference = ThemePreference.fromValue(request.themePreference());
        User saved = userService.updateThemePreference(callerOpt.get(), preference);
        return ResponseEntity.ok(UserResponse.fromDomain(saved));
    }

    /**
     * POST /api/me/change-password — délègue au port {@code UserService.changePassword}
     * (vérif ancien hash + re-hash, A8/DIP), qui garde la session courante et révoque les autres
     * sessions du compte. Le nouveau pwd est validé via {@code @Valid}
     * ({@code StrongPassword} : 8 à 100 caractères, une majuscule, un chiffre). 400 si l'ancien est faux ({@code InvalidCredentialsException}
     * mappée par {@code GlobalExceptionHandler}), 204 en cas de succès.
     */
    @PostMapping("/change-password")
    public ResponseEntity<?> changePassword(
            @Valid @RequestBody ChangePasswordRequest request,
            @CookieValue(value = "jwt", required = false) String cookieToken,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        Optional<User> callerOpt = callerResolver.currentUser();
        if (callerOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        User caller = callerOpt.get();

        userService.changePassword(caller, request.getOldPassword(), request.getNewPassword(),
                currentJtiResolver.resolve(cookieToken, authHeader));
        return ResponseEntity.noContent().build();
    }

    /**
     * DELETE /api/me — supprime DÉFINITIVEMENT le compte du caller (#78, RGPD droit à
     * l'effacement). Confirmation par re-saisie du {@code username} (double-sécurité UX) :
     * l'identité vient TOUJOURS du JWT ({@code CallerResolver#currentUser()}), jamais du body.
     *
     * <p>Flux : 401 si non authentifié ; 400 si body absent/vide (@Valid) ou username !=
     * caller ({@code AccountDeletionMismatchException}, GlobalExceptionHandler) ; sinon la
     * purge ordonnée (events -> products archivés inclus -> catégories possédées -> user)
     * + révocation des sessions s'exécute dans UNE transaction ({@code UserService}). En
     * cas de succès : cookie {@code jwt} effacé (MaxAge=0, BR-AUT-010) + 204 sans body.
     * Un 2e appel avec le même token -> {@code CallerResolver#currentUser()} renvoie
     * {@code Optional.empty()} (user purgé) -> 401 (BR-AUT-011).
     */
    @DeleteMapping
    public ResponseEntity<?> deleteCurrentUser(@Valid @RequestBody DeleteAccountRequest request,
                                               HttpServletResponse response) {
        Optional<User> callerOpt = callerResolver.currentUser();
        if (callerOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        User caller = callerOpt.get();

        // Mismatch username -> AccountDeletionMismatchException (400) levée ici, AVANT toute
        // écriture. Sinon suppression ordonnée + révocation sessions dans la transaction.
        userService.deleteAccount(caller, request.getUsername());

        // BR-AUT-010 : effacer le cookie avec des attributs IDENTIQUES à la pose (login),
        // pour que le navigateur matche et supprime. MaxAge=0 = suppression immédiate.
        response.addCookie(buildExpiredJwtCookie());
        return ResponseEntity.noContent().build();
    }

    /**
     * POST /api/me/avatar — upload de l'avatar de l'utilisateur COURANT (#75, BR-AUT-001).
     *
     * <p>Multipart mono-fichier (part {@code file}). Le service valide le type par MAGIC
     * BYTES (pas le Content-Type client) + la taille (5 Mo), stocke via {@code StoragePort}
     * (nom généré, jamais le filename client), met à jour {@code User.avatar} et nettoie
     * l'ancien fichier. Ownership STRUCTUREL : l'action porte sur {@code caller} (JWT),
     * jamais sur un id client. 400 si fichier invalide/absent/trop lourd
     * ({@code InvalidAvatarException} -> GlobalExceptionHandler) ; 401 si non authentifié.
     * Succès -> 200 + {@code UserResponse} (contient {@code avatarUrl} = /api/me/avatar).
     */
    @PostMapping(path = "/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> uploadAvatar(@RequestParam("file") MultipartFile file) {
        Optional<User> callerOpt = callerResolver.currentUser();
        if (callerOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        User caller = callerOpt.get();

        byte[] content;
        try {
            // Un part présent mais vide (file.isEmpty()) est traité comme fichier invalide
            // par le service (content vide -> 400), pas comme une erreur technique.
            content = file.isEmpty() ? new byte[0] : file.getBytes();
        } catch (IOException e) {
            // Lecture du part impossible -> 400 message générique (aucune fuite de détail).
            throw new InvalidAvatarException("fichier illisible");
        }

        avatarService.uploadAvatar(caller, content);

        // Relire le caller pour renvoyer un UserResponse à jour (avatarUrl désormais posé).
        User refreshed = userService.findDomainUserById(caller.getId()).orElse(caller);
        return ResponseEntity.ok(UserResponse.fromDomain(refreshed));
    }

    /**
     * GET /api/me/avatar — streame les octets de l'avatar du caller (#75). AUTHENTIFIÉ :
     * pas de resource statique publique, pas d'URL permanente. Ownership structurel
     * (BR-AUT-001). 404 si aucun avatar ({@code AvatarNotFoundException}) ; 401 si non
     * authentifié. Content-Type dérivé du type réel stocké (jpeg/png/webp).
     */
    @GetMapping("/avatar")
    public ResponseEntity<?> getAvatar() {
        Optional<User> callerOpt = callerResolver.currentUser();
        if (callerOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        User caller = callerOpt.get();
        AvatarContent avatar = avatarService.getAvatar(caller);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(avatar.contentType()))
                .body(avatar.bytes());
    }

    /**
     * DELETE /api/me/avatar — réinitialise {@code User.avatar} à null + supprime le fichier
     * stocké (#75, BR-AUT-001). Idempotent (caller sans avatar -> no-op). 401 si non
     * authentifié ; 204 sinon. Ownership structurel : agit sur le caller (JWT) uniquement.
     */
    @DeleteMapping("/avatar")
    public ResponseEntity<?> deleteAvatar() {
        Optional<User> callerOpt = callerResolver.currentUser();
        if (callerOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        avatarService.deleteAvatar(callerOpt.get());
        return ResponseEntity.noContent().build();
    }

    /**
     * Construit le cookie {@code jwt} de SUPPRESSION (valeur vide, MaxAge=0) avec des
     * attributs identiques à la pose (AuthController.buildJwtCookie) — HttpOnly, Secure,
     * Path, Domain, SameSite — sans quoi le navigateur ne matche pas le cookie (BR-AUT-010).
     */
    private Cookie buildExpiredJwtCookie() {
        Cookie jwtCookie = new Cookie(JWT_COOKIE, "");
        jwtCookie.setHttpOnly(true);
        jwtCookie.setSecure(cookieSecure);
        jwtCookie.setPath(COOKIE_PATH);
        if (cookieDomain != null && !cookieDomain.isBlank()) {
            jwtCookie.setDomain(cookieDomain);
        }
        jwtCookie.setMaxAge(0);
        jwtCookie.setAttribute("SameSite", COOKIE_SAME_SITE);
        return jwtCookie;
    }
}
