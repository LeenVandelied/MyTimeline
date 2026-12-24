package com.matimeline.eventmanager.application.services;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.matimeline.eventmanager.domain.exceptions.SessionNotFoundException;
import com.matimeline.eventmanager.domain.models.Session;
import com.matimeline.eventmanager.domain.ports.repositories.SessionRepository;
import com.matimeline.eventmanager.domain.ports.repositories.UserRepository;

/**
 * #73 : sémantique de révocation portée par {@link SessionServiceImpl} — ownership
 * (404 anti-énumération), findActiveSessionOwner (révoqué/expiré/inconnu/sans jti), rotation.
 */
@ExtendWith(MockitoExtension.class)
class SessionServiceImplTest {

    @Mock
    private SessionRepository sessionRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private SessionServiceImpl service;

    private Session activeSession(UUID id, String jti, UUID userId, LocalDateTime revokedAt) {
        LocalDateTime now = LocalDateTime.now();
        return new Session(id, jti, userId, "UA", "192.168.1.0", now, now, now.plusDays(2), revokedAt);
    }

    @Test
    void createSession_passwordUnchanged_savesActiveSession() {
        UUID userId = UUID.randomUUID();
        LocalDateTime expiresAt = LocalDateTime.now().plusDays(2);
        when(userRepository.lockCurrentPasswordHash(userId)).thenReturn(Optional.of("hash"));
        when(sessionRepository.save(any())).thenAnswer(call -> call.getArgument(0));

        Session session = service.createSession("jti", userId, "hash", "UA", "192.168.1.0", expiresAt)
                .orElseThrow();

        assertEquals("jti", session.getJti());
        assertEquals(userId, session.getUserId());
        assertEquals(expiresAt, session.getExpiresAt());
        assertTrue(session.isActive());
    }

    @Test
    void createSession_passwordChanged_emptyAndNothingSaved() {
        UUID userId = UUID.randomUUID();
        when(userRepository.lockCurrentPasswordHash(userId)).thenReturn(Optional.of("new-hash"));

        assertTrue(service.createSession("jti", userId, "hash", "UA", "192.168.1.0",
                LocalDateTime.now().plusDays(2)).isEmpty());
        verifyNoInteractions(sessionRepository);
    }

    @Test
    void createSession_accountGone_emptyAndNothingSaved() {
        UUID userId = UUID.randomUUID();
        when(userRepository.lockCurrentPasswordHash(userId)).thenReturn(Optional.empty());

        assertTrue(service.createSession("jti", userId, "hash", "UA", "192.168.1.0",
                LocalDateTime.now().plusDays(2)).isEmpty());
        verifyNoInteractions(sessionRepository);
    }

    @Test
    void findActiveSessionOwner_activeJti_returnsOwner() {
        String jti = "jti-1";
        UUID owner = UUID.randomUUID();
        when(sessionRepository.findByJti(jti))
                .thenReturn(Optional.of(activeSession(UUID.randomUUID(), jti, owner, null)));
        assertEquals(Optional.of(owner), service.findActiveSessionOwner(jti));
    }

    @Test
    void findActiveSessionOwner_revokedJti_empty() {
        String jti = "jti-revoked";
        when(sessionRepository.findByJti(jti))
                .thenReturn(Optional.of(activeSession(UUID.randomUUID(), jti, UUID.randomUUID(), LocalDateTime.now())));
        assertTrue(service.findActiveSessionOwner(jti).isEmpty());
    }

    @Test
    void findActiveSessionOwner_expiredSession_empty() {
        String jti = "jti-expired";
        LocalDateTime now = LocalDateTime.now();
        when(sessionRepository.findByJti(jti)).thenReturn(Optional.of(new Session(UUID.randomUUID(), jti,
                UUID.randomUUID(), "UA", "192.168.1.0", now, now.minusDays(2), now.minusMinutes(1), null)));
        assertTrue(service.findActiveSessionOwner(jti).isEmpty());
    }

    @Test
    void findActiveSessionOwner_unknownJti_empty() {
        when(sessionRepository.findByJti("ghost")).thenReturn(Optional.empty());
        assertTrue(service.findActiveSessionOwner("ghost").isEmpty());
    }

    @Test
    void findActiveSessionOwner_nullJti_empty() {
        // Sans jti, aucune session à désigner : refusé. Aucun lookup DB.
        assertTrue(service.findActiveSessionOwner(null).isEmpty());
        verify(sessionRepository, never()).findByJti(org.mockito.ArgumentMatchers.any());
    }

    @Test
    void rotateSession_oneRowUpdated_true() {
        LocalDateTime expiresAt = LocalDateTime.now().plusDays(2);
        when(sessionRepository.rotateJti(eq("old"), eq("new"), eq("UA"), eq("192.168.1.0"), any(), eq(expiresAt)))
                .thenReturn(1);
        assertTrue(service.rotateSession("old", "new", "UA", "192.168.1.0", expiresAt));
    }

    @Test
    void rotateSession_noRowUpdated_false() {
        LocalDateTime expiresAt = LocalDateTime.now().plusDays(2);
        when(sessionRepository.rotateJti(eq("old"), eq("new"), eq("UA"), eq("192.168.1.0"), any(), eq(expiresAt)))
                .thenReturn(0);
        assertFalse(service.rotateSession("old", "new", "UA", "192.168.1.0", expiresAt));
    }

    @Test
    void rotateSession_nullCurrentJti_false() {
        assertFalse(service.rotateSession(null, "new", "UA", "192.168.1.0", LocalDateTime.now().plusDays(2)));
        verifyNoInteractions(sessionRepository);
    }

    @Test
    void revokeSession_ownedByCaller_revokes() {
        UUID sessionId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        when(sessionRepository.findDomainSessionById(sessionId))
                .thenReturn(Optional.of(activeSession(sessionId, "jti", userId, null)));

        service.revokeSession(sessionId, userId);

        verify(sessionRepository).revokeById(sessionId);
    }

    @Test
    void revokeSession_ownedByOther_throws404_andDoesNotRevoke() {
        UUID sessionId = UUID.randomUUID();
        UUID owner = UUID.randomUUID();
        UUID intruder = UUID.randomUUID();
        when(sessionRepository.findDomainSessionById(sessionId))
                .thenReturn(Optional.of(activeSession(sessionId, "jti", owner, null)));

        assertThrows(SessionNotFoundException.class, () -> service.revokeSession(sessionId, intruder));
        verify(sessionRepository, never()).revokeById(org.mockito.ArgumentMatchers.any());
    }

    @Test
    void revokeSession_unknownId_throws404() {
        UUID sessionId = UUID.randomUUID();
        when(sessionRepository.findDomainSessionById(sessionId)).thenReturn(Optional.empty());
        assertThrows(SessionNotFoundException.class,
                () -> service.revokeSession(sessionId, UUID.randomUUID()));
    }

    @Test
    void revokeOtherSessions_delegatesWithCurrentJtiPreserved() {
        UUID userId = UUID.randomUUID();
        when(sessionRepository.revokeAllByUserIdExcept(userId, "current")).thenReturn(3);
        assertEquals(3, service.revokeOtherSessions(userId, "current"));
        verify(sessionRepository).revokeAllByUserIdExcept(userId, "current");
    }

    @Test
    void revokeAllSessions_revokesWithNullException() {
        UUID userId = UUID.randomUUID();
        when(sessionRepository.revokeAllByUserIdExcept(userId, null)).thenReturn(5);
        assertEquals(5, service.revokeAllSessions(userId));
        verify(sessionRepository).revokeAllByUserIdExcept(userId, null);
    }

    @Test
    void revokeCurrentSession_nullJti_noOp() {
        service.revokeCurrentSession(null);
        verify(sessionRepository, never()).revokeByJti(org.mockito.ArgumentMatchers.any());
    }
}
