package com.matimeline.eventmanager.infrastructure.security;

import org.springframework.stereotype.Component;

import io.jsonwebtoken.JwtException;

/**
 * Résout le jti du token COURANT à la même source que {@link JwtFilter} (BR-AUT-011) : cookie
 * {@code jwt} en priorité, sinon header {@code Authorization: Bearer <token>}. Le jti n'est pas
 * porté par le SecurityContext, d'où cette lecture côté contrôleur.
 */
@Component
public class CurrentJtiResolver {

    private final JwtService jwtService;

    public CurrentJtiResolver(JwtService jwtService) {
        this.jwtService = jwtService;
    }

    /** jti du token courant, ou {@code null} si le token est absent ou illisible. */
    public String resolve(String cookieToken, String authHeader) {
        try {
            return jwtService.extractJti(resolveToken(cookieToken, authHeader));
        } catch (JwtException e) {
            return null;
        }
    }

    private String resolveToken(String cookieToken, String authHeader) {
        if (cookieToken != null && !cookieToken.isEmpty()) {
            return cookieToken;
        }
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            return authHeader.substring(7);
        }
        return null;
    }
}
