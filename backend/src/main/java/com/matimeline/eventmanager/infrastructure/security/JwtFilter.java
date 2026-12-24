package com.matimeline.eventmanager.infrastructure.security;

import java.io.IOException;
import java.util.Optional;

import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.security.core.context.SecurityContextHolder;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class JwtFilter extends OncePerRequestFilter {

    // #73 : session vérifiée à chaque requête, par un lookup indexé (uq_sessions_jti) pour
    // rester O(index) sur le chemin chaud.
    private final SessionAccountResolver sessionAccountResolver;
    private final Logger logger = LoggerFactory.getLogger(JwtFilter.class);

    public JwtFilter(SessionAccountResolver sessionAccountResolver) {
        this.sessionAccountResolver = sessionAccountResolver;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
    
        String token = null;
    
        if (request.getCookies() != null) {
            for (Cookie cookie : request.getCookies()) {
                if ("jwt".equals(cookie.getName())) {
                    token = cookie.getValue();
                    break;
                }
            }
        }
    
        if (token == null) {
            String authorizationHeader = request.getHeader("Authorization");
            if (authorizationHeader != null && authorizationHeader.startsWith("Bearer ")) {
                token = authorizationHeader.substring(7);
            }
        }
    
        if (token == null) {
            // MEMO-007 zero-stderr : requête anonyme = cas NOMINAL (pages publiques,
            // health checks). debug, pas warn, pour ne pas polluer stderr.
            logger.debug("JWT Token not found in request");
            chain.doFilter(request, response);
            return;
        }
    
        try {
            if (SecurityContextHolder.getContext().getAuthentication() == null) {
                // #73 (BR-AUT-011) : signature + expiration valides ET session active. Sinon le
                // contexte reste anonyme -> SecurityConfig.authenticationEntryPoint renvoie 401.
                Optional<CustomUserDetails> account = sessionAccountResolver.resolve(token);
                if (account.isPresent()) {
                    CustomUserDetails userDetails = account.get();
                    UsernamePasswordAuthenticationToken authenticationToken =
                            new UsernamePasswordAuthenticationToken(userDetails, null, userDetails.getAuthorities());
                    authenticationToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                    SecurityContextHolder.getContext().setAuthentication(authenticationToken);
                } else {
                    // MEMO-007 : session révoquée ou compte disparu = cas nominal, pas une
                    // anomalie technique. debug pour éviter le bruit stderr.
                    logger.debug("JWT sans session active ou sans compte (cas nominal)");
                }
            }
        } catch (io.jsonwebtoken.JwtException e) {
            // MEMO-007 : JwtException (ExpiredJwtException/MalformedJwtException/
            // SignatureException) = token expiré/malformé côté client = cas NOMINAL.
            // Le contexte reste anonyme -> 401 via SecurityConfig. debug, pas error.
            // Type seul : le message de jjwt peut reprendre un fragment du jeton.
            logger.debug("JWT invalide/expiré (cas nominal): {}", e.getClass().getSimpleName());
        } catch (Exception e) {
            // Vraie anomalie technique inattendue (I/O, NPE...) -> error légitime.
            logger.error("Erreur technique inattendue dans JwtFilter", e);
        }
    
        chain.doFilter(request, response);
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return request.getServletPath().startsWith("/api/auth");
    }
}