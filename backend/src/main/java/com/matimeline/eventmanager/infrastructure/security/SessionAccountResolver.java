package com.matimeline.eventmanager.infrastructure.security;

import java.util.List;
import java.util.Optional;

import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.stereotype.Component;

import com.matimeline.eventmanager.domain.ports.repositories.UserRepository;
import com.matimeline.eventmanager.domain.ports.services.SessionService;

/**
 * Unique point de résolution jeton -> compte, partagé par {@link JwtFilter} et
 * {@code AuthController} (/me, /refresh). La session désigne son compte : jti, session
 * active, id du propriétaire, compte. Le sujet du jeton n'identifie personne.
 *
 * <p>Dépend du port {@link UserRepository}, comme {@link CustomUserDetailsService}, et non de
 * {@code UserService} : celui-ci requiert le {@code PasswordEncoder} de {@link SecurityConfig},
 * qui dépend elle-même de {@link JwtFilter}.
 */
@Component
public class SessionAccountResolver {

    private final JwtService jwtService;
    private final SessionService sessionService;
    private final UserRepository userRepository;

    public SessionAccountResolver(JwtService jwtService, SessionService sessionService,
                                  UserRepository userRepository) {
        this.jwtService = jwtService;
        this.sessionService = sessionService;
        this.userRepository = userRepository;
    }

    /**
     * @return le compte de la session, ou vide si le jeton n'a pas d'expiration ou de jti, si
     *         la session n'est pas active ou si le compte n'existe plus.
     * @throws io.jsonwebtoken.JwtException jeton vide, malformé, mal signé ou expiré.
     */
    public Optional<CustomUserDetails> resolve(String token) {
        String jti = jwtService.extractJti(token);
        if (!jwtService.validateToken(token)) {
            return Optional.empty();
        }
        return sessionService.findActiveSessionOwner(jti)
                .flatMap(userRepository::findDomainUserById)
                .map(user -> new CustomUserDetails(user,
                        List.of(new SimpleGrantedAuthority(user.getRole()))));
    }
}
