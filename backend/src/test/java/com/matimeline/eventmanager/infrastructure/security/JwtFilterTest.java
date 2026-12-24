package com.matimeline.eventmanager.infrastructure.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.context.SecurityContextHolder;
import org.slf4j.LoggerFactory;

import io.jsonwebtoken.MalformedJwtException;

import jakarta.servlet.http.Cookie;

import ch.qos.logback.classic.Level;
import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;

import com.matimeline.eventmanager.domain.models.User;
import com.matimeline.eventmanager.domain.ports.repositories.UserRepository;
import com.matimeline.eventmanager.domain.ports.services.SessionService;

/**
 * FU2 (S57) — la garde posée dans {@link JwtService#extractJti} (jeton vide/blanc ->
 * {@link MalformedJwtException} au lieu d'une {@code IllegalArgumentException} brute de jjwt)
 * est partagée par {@link JwtFilter}. Ce test ancre que le chemin non-{@code /api/auth} reste
 * NON authentifié et n'explose pas quand le cookie {@code jwt} est présent mais vide — cas
 * qui, avant la garde, remontait à {@code catch (Exception)} (log error, mais requête non
 * bloquante : {@code chain.doFilter} est déjà appelé dans tous les cas par {@link JwtFilter}).
 *
 * <p>{@link JwtService} est MOCKÉ ici (comme dans {@code AuthControllerSecurityTest}) : on
 * simule le comportement RÉEL de {@link JwtService#extractJti} pour un jeton vide,
 * vérifié séparément par {@code JwtServiceRs256Test#extractJti_withEmptyToken_*}.
 * Le {@link SessionAccountResolver} est réel, sur des ports mockés.
 */
class JwtFilterTest {

    private JwtService jwtService;
    private UserRepository userRepository;
    private SessionService sessionService;
    private JwtFilter filter;

    @BeforeEach
    void setUp() {
        jwtService = mock(JwtService.class);
        userRepository = mock(UserRepository.class);
        sessionService = mock(SessionService.class);
        filter = new JwtFilter(new SessionAccountResolver(jwtService, sessionService, userRepository));
        SecurityContextHolder.clearContext();
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void doFilter_withEmptyJwtCookie_staysUnauthenticated_andDoesNotThrow() throws Exception {
        when(jwtService.extractJti(""))
                .thenThrow(new MalformedJwtException("Jeton JWT absent ou blanc."));

        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/events");
        request.setCookies(new Cookie("jwt", ""));
        MockHttpServletResponse response = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain();

        assertThatCode(() -> filter.doFilter(request, response, chain))
                .as("un cookie jwt vide ne doit jamais faire exploser le filtre (500)")
                .doesNotThrowAnyException();

        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
        // La chaîne continue toujours (comportement JwtFilter existant : anonyme -> 401 plus
        // loin via SecurityConfig, pas d'interruption ici) et aucun user n'est chargé.
        verify(userRepository, never()).findDomainUserById(any());
        verify(sessionService, never()).findActiveSessionOwner(anyString());
    }

    private void filterWithToken() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/events");
        request.setCookies(new Cookie("jwt", "token"));
        filter.doFilter(request, new MockHttpServletResponse(), new MockFilterChain());
    }

    @Test
    void doFilter_activeSession_authenticatesTheAccountOfTheSession() throws Exception {
        User owner = new User(UUID.randomUUID(), "Alice", "alice", "pwd", "ROLE_USER", "a@example.test");
        when(jwtService.extractJti("token")).thenReturn("jti-1");
        when(jwtService.validateToken("token")).thenReturn(true);
        when(sessionService.findActiveSessionOwner("jti-1")).thenReturn(Optional.of(owner.getId()));
        when(userRepository.findDomainUserById(owner.getId())).thenReturn(Optional.of(owner));

        filterWithToken();

        assertThat(SecurityContextHolder.getContext().getAuthentication().getPrincipal())
                .isInstanceOfSatisfying(CustomUserDetails.class,
                        details -> assertThat(details.getUser()).isSameAs(owner));
    }

    @Test
    void doFilter_accountGone_staysUnauthenticated_withoutErrorLog() throws Exception {
        UUID ownerId = UUID.randomUUID();
        when(jwtService.extractJti("token")).thenReturn("jti-1");
        when(jwtService.validateToken("token")).thenReturn(true);
        when(sessionService.findActiveSessionOwner("jti-1")).thenReturn(Optional.of(ownerId));
        when(userRepository.findDomainUserById(ownerId)).thenReturn(Optional.empty());

        Logger logger = (Logger) LoggerFactory.getLogger(JwtFilter.class);
        ListAppender<ILoggingEvent> logs = new ListAppender<>();
        logs.start();
        logger.addAppender(logs);
        try {
            filterWithToken();
        } finally {
            logger.detachAppender(logs);
        }

        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
        assertThat(logs.list).as("compte disparu = cas nominal")
                .noneMatch(event -> event.getLevel().isGreaterOrEqual(Level.WARN));
    }
}
