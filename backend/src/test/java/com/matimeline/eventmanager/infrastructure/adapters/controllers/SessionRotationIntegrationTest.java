package com.matimeline.eventmanager.infrastructure.adapters.controllers;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.fail;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import com.jayway.jsonpath.JsonPath;

import jakarta.persistence.EntityManager;
import jakarta.servlet.http.Cookie;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import com.matimeline.eventmanager.domain.ports.services.SessionService;
import com.matimeline.eventmanager.infrastructure.entities.UserEntity;
import com.matimeline.eventmanager.infrastructure.security.JwtService;
import com.matimeline.eventmanager.support.AbstractPostgresIntegrationTest;

/**
 * Le renouvellement garde la même session (même id) sous un nouveau jti, et une révocation
 * globale qui l'attend révoque la session renouvelée.
 */
@SpringBootTest
@AutoConfigureMockMvc
class SessionRotationIntegrationTest extends AbstractPostgresIntegrationTest {

    private static final long TIMEOUT_SECONDS = 20;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private SessionService sessionService;

    @Autowired
    private EntityManager em;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private PlatformTransactionManager txManager;

    @Value("${spring.datasource.url}")
    private String dbUrl;

    @Value("${spring.datasource.username}")
    private String dbUser;

    @Value("${spring.datasource.password}")
    private String dbPassword;

    // Sous-réseau 10.120.x.y dédié : les plafonds de débit sont tenus par IP.
    private static final AtomicInteger IP_SEQ = new AtomicInteger(0);

    private static String nextIp() {
        int n = IP_SEQ.incrementAndGet();
        return "10.120." + ((n >> 8) & 0xFF) + "." + (n & 0xFF);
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
            user.setPassword(passwordEncoder.encode("Secret60"));
            user.setRole("ROLE_USER");
            em.persist(user);
            return user.getId();
        });
        return new Account(id, username);
    }

    private MvcResult perform(MockHttpServletRequestBuilder request, int expectedStatus) throws Exception {
        String ip = nextIp();
        MvcResult result = mockMvc.perform(request.with(req -> {
            req.setRemoteAddr(ip);
            return req;
        })).andReturn();
        SecurityContextHolder.clearContext();
        assertEquals(expectedStatus, result.getResponse().getStatus(), result.getRequest().getRequestURI());
        return result;
    }

    private static Cookie jwtCookie(MvcResult result) {
        Cookie jwt = result.getResponse().getCookie("jwt");
        assertNotNull(jwt, "cookie jwt attendu");
        return jwt;
    }

    private Cookie login(Account account) throws Exception {
        return jwtCookie(perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"username\":\"" + account.username() + "\",\"password\":\"Secret60\"}"), 200));
    }

    private List<String> sessionIds(Cookie jwt) throws Exception {
        String json = perform(get("/api/sessions").cookie(jwt), 200).getResponse().getContentAsString();
        return JsonPath.read(json, "$[*].id");
    }

    /** Attend qu'une connexion attende un verrou tenu par {@code holderPid}. */
    private void awaitOneBlockedBy(int holderPid) throws Exception {
        long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(TIMEOUT_SECONDS);
        // Hors du pool Hikari, limité à 2 connexions en profil test : rotation et révocation les occupent.
        try (Connection probe = DriverManager.getConnection(dbUrl, dbUser, dbPassword);
                PreparedStatement statement = probe.prepareStatement(
                        "SELECT count(*) FROM pg_stat_activity WHERE ? = ANY (pg_blocking_pids(pid))")) {
            statement.setInt(1, holderPid);
            while (System.nanoTime() < deadline) {
                try (ResultSet rows = statement.executeQuery()) {
                    rows.next();
                    if (rows.getInt(1) == 1) {
                        return;
                    }
                }
                TimeUnit.MILLISECONDS.sleep(20);
            }
        }
        fail("la révocation globale n'attend pas la rotation");
    }

    @Test
    void refresh_keepsSameSessionUnderNewToken() throws Exception {
        Cookie before = login(seedAccount());
        List<String> idsBefore = sessionIds(before);

        Cookie after = jwtCookie(perform(post("/api/auth/refresh").cookie(before), 200));

        perform(get("/api/sessions").cookie(before), 401);
        List<String> idsAfter = sessionIds(after);
        assertAll(
                () -> assertEquals(1, idsBefore.size(), "sessions avant le renouvellement"),
                () -> assertEquals(idsBefore, idsAfter, "sessions après le renouvellement"));
    }

    @Test
    void revokeAllSessions_duringUncommittedRotation_leavesNoActiveSession() throws Exception {
        Account account = seedAccount();
        String currentJti = jwtService.extractJti(login(account).getValue());
        ExecutorService pool = Executors.newSingleThreadExecutor();
        try {
            Future<Integer> revocation = new TransactionTemplate(txManager).execute(status -> {
                assertTrue(sessionService.rotateSession(currentJti, UUID.randomUUID().toString(), null, null,
                        LocalDateTime.now().plusDays(2)), "rotation");
                int holderPid = ((Number) em.createNativeQuery("SELECT pg_backend_pid()").getSingleResult())
                        .intValue();
                Future<Integer> pending = pool.submit(() -> sessionService.revokeAllSessions(account.id()));
                try {
                    awaitOneBlockedBy(holderPid);
                } catch (Exception e) {
                    throw new IllegalStateException(e);
                }
                return pending;
            });

            assertEquals(1, revocation.get(TIMEOUT_SECONDS, TimeUnit.SECONDS), "sessions révoquées");
        } finally {
            pool.shutdownNow();
            assertTrue(pool.awaitTermination(TIMEOUT_SECONDS, TimeUnit.SECONDS), "arrêt du thread du test");
        }
        assertEquals(0, sessionService.getActiveSessions(account.id()).size(), "sessions actives du compte");
    }
}
