package com.matimeline.eventmanager.infrastructure.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.GrantedAuthority;

import io.jsonwebtoken.MalformedJwtException;

import com.matimeline.eventmanager.domain.models.User;
import com.matimeline.eventmanager.domain.ports.repositories.UserRepository;
import com.matimeline.eventmanager.domain.ports.services.SessionService;

/** Contrat de {@link SessionAccountResolver} : la session désigne son compte. */
@ExtendWith(MockitoExtension.class)
class SessionAccountResolverTest {

    private static final String TOKEN = "token";
    private static final String JTI = "jti-1";

    @Mock
    private JwtService jwtService;
    @Mock
    private SessionService sessionService;
    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private SessionAccountResolver resolver;

    private void validToken(String jti) {
        when(jwtService.extractJti(TOKEN)).thenReturn(jti);
        when(jwtService.validateToken(TOKEN)).thenReturn(true);
    }

    @Test
    void resolve_activeSession_returnsTheAccountOfItsOwner() {
        User owner = new User(UUID.randomUUID(), "Alice", "alice", "pwd", "ROLE_USER", "a@example.test");
        validToken(JTI);
        when(sessionService.findActiveSessionOwner(JTI)).thenReturn(Optional.of(owner.getId()));
        when(userRepository.findDomainUserById(owner.getId())).thenReturn(Optional.of(owner));

        Optional<CustomUserDetails> account = resolver.resolve(TOKEN);

        assertThat(account).isPresent();
        assertThat(account.get().getUser()).isSameAs(owner);
        assertThat(account.get().getAuthorities()).extracting(GrantedAuthority::getAuthority)
                .isEqualTo(java.util.List.of("ROLE_USER"));
    }

    @Test
    void resolve_withoutJti_isEmpty() {
        validToken(null);
        when(sessionService.findActiveSessionOwner(null)).thenReturn(Optional.empty());

        assertThat(resolver.resolve(TOKEN)).isEmpty();
        verifyNoInteractions(userRepository);
    }

    @Test
    void resolve_inactiveSession_isEmpty() {
        validToken(JTI);
        when(sessionService.findActiveSessionOwner(JTI)).thenReturn(Optional.empty());

        assertThat(resolver.resolve(TOKEN)).isEmpty();
        verifyNoInteractions(userRepository);
    }

    @Test
    void resolve_accountGone_isEmpty() {
        UUID ownerId = UUID.randomUUID();
        validToken(JTI);
        when(sessionService.findActiveSessionOwner(JTI)).thenReturn(Optional.of(ownerId));
        when(userRepository.findDomainUserById(ownerId)).thenReturn(Optional.empty());

        assertThat(resolver.resolve(TOKEN)).isEmpty();
    }

    @Test
    void resolve_tokenNotValidated_isEmpty_withoutReadingTheSession() {
        when(jwtService.extractJti(TOKEN)).thenReturn(JTI);
        when(jwtService.validateToken(TOKEN)).thenReturn(false);

        assertThat(resolver.resolve(TOKEN)).isEmpty();
        verifyNoInteractions(sessionService, userRepository);
    }

    @Test
    void resolve_unreadableToken_propagatesJwtException() {
        when(jwtService.extractJti("")).thenThrow(new MalformedJwtException("Jeton JWT absent ou blanc."));

        assertThatThrownBy(() -> resolver.resolve("")).isInstanceOf(MalformedJwtException.class);
        verifyNoInteractions(sessionService, userRepository);
    }
}
