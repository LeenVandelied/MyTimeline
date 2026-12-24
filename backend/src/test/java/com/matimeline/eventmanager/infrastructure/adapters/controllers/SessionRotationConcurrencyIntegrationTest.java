package com.matimeline.eventmanager.infrastructure.adapters.controllers;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.fail;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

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

import com.matimeline.eventmanager.domain.ports.repositories.SessionRepository;
import com.matimeline.eventmanager.infrastructure.entities.UserEntity;
import com.matimeline.eventmanager.infrastructure.security.JwtService;
import com.matimeline.eventmanager.support.AbstractPostgresIntegrationTest;

/**
 * Le renouvellement d'une session est atomique : une session active donne au plus une session
 * active. L'ordre des écritures est fixé par un verrou sur la ligne de session, tenu par le test.
 */
@SpringBootTest
@AutoConfigureMockMvc
class SessionRotationConcurrencyIntegrationTest extends AbstractPostgresIntegrationTest {

    private static final long TIMEOUT_SECONDS = 20;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private EntityManager em;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private SessionRepository sessionRepository;

    @Autowired
    private PlatformTransactionManager txManager;

    @Value("${spring.datasource.url}")
    private String dbUrl;

    @Value("${spring.datasource.username}")
    private String dbUser;

    @Value("${spring.datasource.password}")
    private String dbPassword;

    // Sous-réseau 10.119.x.y dédié : les plafonds de débit sont tenus par IP.
    private static final AtomicInteger IP_SEQ = new AtomicInteger(0);

    private static String nextIp() {
        int n = IP_SEQ.incrementAndGet();
        return "10.119." + ((n >> 8) & 0xFF) + "." + (n & 0xFF);
    }

    private record Account(UUID id, String username) {
    }

    private record RefreshOutcome(int status, boolean cookieSet) {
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
                .content("{\"username\":\"" + account.username() + "\",\"password\":\"Secret60\"}"));
        assertEquals(200, result.getResponse().getStatus(), "login");
        Cookie jwt = result.getResponse().getCookie("jwt");
        assertNotNull(jwt, "cookie jwt attendu");
        return jwt;
    }

    /** Le cookie n'est rendu que par sa présence : un message d'échec n'imprime jamais de jeton. */
    private RefreshOutcome refresh(Cookie jwt) throws Exception {
        try {
            MvcResult result = perform(post("/api/auth/refresh").cookie(jwt));
            return new RefreshOutcome(result.getResponse().getStatus(),
                    result.getResponse().getCookie("jwt") != null);
        } finally {
            SecurityContextHolder.clearContext();
        }
    }

    private int activeSessions(Account account) {
        return sessionRepository.findActiveByUserId(account.id()).size();
    }

    // Hors du pool Hikari, limité à 2 connexions en profil test : les deux requêtes les occupent.
    private Connection openConnection() throws SQLException {
        return DriverManager.getConnection(dbUrl, dbUser, dbPassword);
    }

    /** Exécute sur la ligne de session un ordre qui la verrouille jusqu'à la fin de la transaction. */
    private static void lockSession(Connection holder, String sql, String jti) throws SQLException {
        holder.setAutoCommit(false);
        try (PreparedStatement statement = holder.prepareStatement(sql)) {
            statement.setString(1, jti);
            if (statement.execute()) {
                try (ResultSet rows = statement.getResultSet()) {
                    assertTrue(rows.next(), "ligne de session à verrouiller");
                }
            } else {
                assertEquals(1, statement.getUpdateCount(), "ligne de session à verrouiller");
            }
        }
    }

    private static int backendPid(Connection connection) throws SQLException {
        try (PreparedStatement statement = connection.prepareStatement("SELECT pg_backend_pid()");
                ResultSet rows = statement.executeQuery()) {
            rows.next();
            return rows.getInt(1);
        }
    }

    /** Attend que {@code expected} connexions attendent le détenteur, directement ou l'une derrière l'autre. */
    private void awaitBlockedBy(Connection holder, int expected) throws Exception {
        String sql = """
                WITH RECURSIVE waiting(pid) AS (
                    SELECT a.pid FROM pg_stat_activity a WHERE ? = ANY (pg_blocking_pids(a.pid))
                    UNION
                    SELECT a.pid FROM pg_stat_activity a JOIN waiting w ON w.pid = ANY (pg_blocking_pids(a.pid))
                )
                SELECT count(*) FROM waiting
                """;
        long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(TIMEOUT_SECONDS);
        int observed = 0;
        try (Connection probe = openConnection();
                PreparedStatement statement = probe.prepareStatement(sql)) {
            statement.setInt(1, backendPid(holder));
            while (System.nanoTime() < deadline) {
                try (ResultSet rows = statement.executeQuery()) {
                    rows.next();
                    observed = rows.getInt(1);
                }
                if (observed == expected) {
                    return;
                }
                TimeUnit.MILLISECONDS.sleep(20);
            }
        }
        fail("connexions en attente du verrou : " + expected + " attendues, " + observed + " observées");
    }

    private static void stop(ExecutorService pool) throws InterruptedException {
        pool.shutdownNow();
        assertTrue(pool.awaitTermination(TIMEOUT_SECONDS, TimeUnit.SECONDS), "arrêt des threads du test");
    }

    @Test
    void concurrentRefreshes_leaveOneActiveSession() throws Exception {
        Account account = seedAccount();
        Cookie jwt = login(account);
        List<RefreshOutcome> outcomes;

        ExecutorService pool = Executors.newFixedThreadPool(2);
        // La connexion détentrice se ferme avant le finally : le verrou tombe avant l'arrêt des threads.
        try (Connection holder = openConnection()) {
            lockSession(holder, "SELECT id FROM sessions WHERE jti = ? FOR UPDATE",
                    jwtService.extractJti(jwt.getValue()));
            Future<RefreshOutcome> first = pool.submit(() -> refresh(jwt));
            Future<RefreshOutcome> second = pool.submit(() -> refresh(jwt));
            awaitBlockedBy(holder, 2);
            holder.commit();
            outcomes = List.of(first.get(TIMEOUT_SECONDS, TimeUnit.SECONDS),
                    second.get(TIMEOUT_SECONDS, TimeUnit.SECONDS));
        } finally {
            stop(pool);
        }

        List<Integer> statuses = outcomes.stream()
                .map(RefreshOutcome::status).sorted().toList();
        int active = activeSessions(account);
        assertAll(
                () -> assertEquals(List.of(200, 401), statuses, "statuts des deux renouvellements"),
                () -> assertEquals(1, active, "sessions actives du compte"));
    }

    @Test
    void refresh_whenSessionRevokedMeanwhile_returns401AndLeavesNoActiveSession() throws Exception {
        Account account = seedAccount();
        Cookie jwt = login(account);
        RefreshOutcome outcome;

        ExecutorService pool = Executors.newSingleThreadExecutor();
        try (Connection holder = openConnection()) {
            lockSession(holder, "UPDATE sessions SET revoked_at = now() WHERE jti = ? AND revoked_at IS NULL",
                    jwtService.extractJti(jwt.getValue()));
            Future<RefreshOutcome> refresh = pool.submit(() -> refresh(jwt));
            awaitBlockedBy(holder, 1);
            holder.commit();
            outcome = refresh.get(TIMEOUT_SECONDS, TimeUnit.SECONDS);
        } finally {
            stop(pool);
        }

        int active = activeSessions(account);
        assertAll(
                () -> assertEquals(401, outcome.status(), "statut du renouvellement"),
                () -> assertFalse(outcome.cookieSet(), "cookie jwt posé"),
                () -> assertEquals(0, active, "sessions actives du compte"));
    }
}
