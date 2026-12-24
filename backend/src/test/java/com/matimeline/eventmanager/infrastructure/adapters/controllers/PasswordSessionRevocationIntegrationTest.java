package com.matimeline.eventmanager.infrastructure.adapters.controllers;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import java.time.LocalDateTime;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;

import jakarta.persistence.EntityManager;
import jakarta.servlet.http.Cookie;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import com.matimeline.eventmanager.domain.models.PasswordResetToken;
import com.matimeline.eventmanager.domain.ports.repositories.PasswordResetTokenRepository;
import com.matimeline.eventmanager.infrastructure.entities.UserEntity;
import com.matimeline.eventmanager.support.AbstractPostgresIntegrationTest;

/**
 * Un changement de mot de passe garde la session courante et révoque les autres sessions du
 * compte, une réinitialisation les révoque toutes. Parcourt la vraie chaîne HTTP.
 */
@SpringBootTest
@AutoConfigureMockMvc
class PasswordSessionRevocationIntegrationTest extends AbstractPostgresIntegrationTest {

    private static final String PASSWORD = "Secret60";
    private static final String NEW_PASSWORD = "Nouveau61";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private EntityManager em;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private PasswordResetTokenRepository tokenRepository;

    @Autowired
    private PlatformTransactionManager txManager;

    // Sous-réseau 10.118.x.y dédié : les plafonds de débit sont tenus par IP.
    private static final AtomicInteger IP_SEQ = new AtomicInteger(0);

    private static String nextIp() {
        int n = IP_SEQ.incrementAndGet();
        return "10.118." + ((n >> 8) & 0xFF) + "." + (n & 0xFF);
    }

    private record Account(UUID id, String username) {
    }

    // Même précaution que SessionRevocationIntegrationTest sur le SecurityContext résiduel.
    @BeforeEach
    void clearSecurityContextBefore() {
        SecurityContextHolder.clearContext();
    }

    @AfterEach
    void clearSecurityContextAfter() {
        SecurityContextHolder.clearContext();
    }

    private Account seedAccount() {
        String username = "u" + UUID.randomUUID().toString().replace("-", "").substring(0, 16);
        UUID id = new TransactionTemplate(txManager).execute(status -> {
            UserEntity user = new UserEntity();
            user.setName("SessTest");
            user.setUsername(username);
            user.setEmail(username + "@example.test");
            user.setPassword(passwordEncoder.encode(PASSWORD));
            user.setRole("ROLE_USER");
            em.persist(user);
            return user.getId();
        });
        return new Account(id, username);
    }

    private MvcResult perform(MockHttpServletRequestBuilder request) throws Exception {
        String ip = nextIp();
        return mockMvc.perform(request.with(req -> {
            req.setRemoteAddr(ip);
            return req;
        })).andReturn();
    }

    private Cookie login(Account account) throws Exception {
        MvcResult result = perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"username\":\"" + account.username() + "\",\"password\":\"" + PASSWORD + "\"}"));
        assertEquals(200, result.getResponse().getStatus(), "login");
        Cookie jwt = result.getResponse().getCookie("jwt");
        assertNotNull(jwt, "cookie jwt attendu");
        return jwt;
    }

    private static MockHttpServletRequestBuilder withBearer(MockHttpServletRequestBuilder request, Cookie jwt) {
        return request.header(HttpHeaders.AUTHORIZATION, "Bearer " + jwt.getValue());
    }

    private static MockHttpServletRequestBuilder changePassword() {
        return post("/api/me/change-password")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"oldPassword\":\"" + PASSWORD + "\",\"newPassword\":\"" + NEW_PASSWORD + "\"}");
    }

    private void assertStatus(int expected, MockHttpServletRequestBuilder request, String label) throws Exception {
        assertEquals(expected, perform(request).getResponse().getStatus(), label);
    }

    @Test
    void changePassword_withCookie_keepsCurrentSessionAndRevokesOthers() throws Exception {
        Account account = seedAccount();
        Cookie other = login(account);
        Cookie current = login(account);
        Cookie witness = login(seedAccount());

        assertStatus(204, changePassword().cookie(current), "changement de mot de passe");

        assertAll(
                () -> assertStatus(200, get("/api/me").cookie(current), "session courante"),
                () -> assertStatus(401, get("/api/me").cookie(other), "autre session du compte"),
                () -> assertStatus(200, get("/api/me").cookie(witness), "session d'un autre compte"));
    }

    @Test
    void changePassword_withBearer_keepsCurrentSessionAndRevokesOthers() throws Exception {
        Account account = seedAccount();
        Cookie other = login(account);
        Cookie current = login(account);
        Cookie witness = login(seedAccount());

        assertStatus(204, withBearer(changePassword(), current), "changement de mot de passe");

        assertAll(
                () -> assertStatus(200, withBearer(get("/api/me"), current), "session courante"),
                () -> assertStatus(401, withBearer(get("/api/me"), other), "autre session du compte"),
                () -> assertStatus(200, withBearer(get("/api/me"), witness), "session d'un autre compte"));
    }

    @Test
    void resetPassword_revokesAllSessions() throws Exception {
        Account account = seedAccount();
        Cookie first = login(account);
        Cookie second = login(account);
        Cookie witness = login(seedAccount());
        UUID token = UUID.randomUUID();
        new TransactionTemplate(txManager).executeWithoutResult(status -> tokenRepository.create(
                new PasswordResetToken(UUID.randomUUID(), account.id(), token,
                        LocalDateTime.now().plusMinutes(10), null)));

        assertStatus(200, post("/api/auth/reset-password")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"token\":\"" + token + "\",\"newPassword\":\"" + NEW_PASSWORD + "\"}"),
                "réinitialisation du mot de passe");

        assertAll(
                () -> assertStatus(401, get("/api/me").cookie(first), "première session du compte"),
                () -> assertStatus(401, get("/api/me").cookie(second), "seconde session du compte"),
                () -> assertStatus(200, get("/api/me").cookie(witness), "session d'un autre compte"));
    }
}
