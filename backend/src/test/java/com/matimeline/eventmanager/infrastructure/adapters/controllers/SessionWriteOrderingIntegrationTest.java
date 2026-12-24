package com.matimeline.eventmanager.infrastructure.adapters.controllers;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.fail;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDateTime;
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
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import com.matimeline.eventmanager.domain.ports.services.SessionService;
import com.matimeline.eventmanager.infrastructure.entities.UserEntity;
import com.matimeline.eventmanager.infrastructure.security.JwtService;
import com.matimeline.eventmanager.support.AbstractPostgresIntegrationTest;

/**
 * Ordre des écritures sur le compte et ses sessions : une connexion revérifie le compte, une
 * déconnexion suit la session renouvelée, un changement de mot de passe écrit d'abord le compte.
 * L'ordre est fixé par un verrou tenu par le test.
 */
@SpringBootTest
@AutoConfigureMockMvc
class SessionWriteOrderingIntegrationTest extends AbstractPostgresIntegrationTest {

    private static final long TIMEOUT_SECONDS = 20;
    private static final String PASSWORD = "Secret60";
    private static final String NEW_PASSWORD = "Nouveau61";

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

    private ExecutorService pool;

    // Sous-réseau 10.121.x.y dédié : les plafonds de débit sont tenus par IP.
    private static final AtomicInteger IP_SEQ = new AtomicInteger(0);

    private static String nextIp() {
        int n = IP_SEQ.incrementAndGet();
        return "10.121." + ((n >> 8) & 0xFF) + "." + (n & 0xFF);
    }

    private record Account(UUID id, String username) {
    }

    // Même précaution que SessionRevocationIntegrationTest sur le SecurityContext résiduel.
    @BeforeEach
    void setUp() {
        SecurityContextHolder.clearContext();
        pool = Executors.newSingleThreadExecutor();
    }

    @AfterEach
    void tearDown() throws InterruptedException {
        SecurityContextHolder.clearContext();
        pool.shutdownNow();
        assertTrue(pool.awaitTermination(TIMEOUT_SECONDS, TimeUnit.SECONDS), "arrêt du thread du test");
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

    private MockHttpServletResponse perform(MockHttpServletRequestBuilder request) throws Exception {
        String ip = nextIp();
        try {
            return mockMvc.perform(request.with(req -> {
                req.setRemoteAddr(ip);
                return req;
            })).andReturn().getResponse();
        } finally {
            SecurityContextHolder.clearContext();
        }
    }

    private MockHttpServletResponse postLogin(Account account) throws Exception {
        return perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"username\":\"" + account.username() + "\",\"password\":\"" + PASSWORD + "\"}"));
    }

    private Cookie login(Account account) throws Exception {
        MockHttpServletResponse response = postLogin(account);
        assertEquals(200, response.getStatus(), "login");
        Cookie jwt = response.getCookie("jwt");
        assertNotNull(jwt, "cookie jwt attendu");
        return jwt;
    }

    private int activeSessions(Account account) {
        return sessionService.getActiveSessions(account.id()).size();
    }

    // Hors du pool Hikari, limité à 2 connexions en profil test.
    private Connection openConnection() throws SQLException {
        return DriverManager.getConnection(dbUrl, dbUser, dbPassword);
    }

    private static int backendPid(Connection connection) throws SQLException {
        try (PreparedStatement statement = connection.prepareStatement("SELECT pg_backend_pid()");
                ResultSet rows = statement.executeQuery()) {
            rows.next();
            return rows.getInt(1);
        }
    }

    /** Attend que {@code task} attende un verrou du détenteur ; rend false si elle finit sans attendre. */
    private boolean awaitBlockedOrDone(int holderPid, Future<?> task) throws Exception {
        long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(TIMEOUT_SECONDS);
        try (Connection probe = openConnection();
                PreparedStatement statement = probe.prepareStatement(
                        "SELECT count(*) FROM pg_stat_activity WHERE ? = ANY (pg_blocking_pids(pid))")) {
            statement.setInt(1, holderPid);
            while (System.nanoTime() < deadline) {
                try (ResultSet rows = statement.executeQuery()) {
                    rows.next();
                    if (rows.getInt(1) > 0) {
                        return true;
                    }
                }
                if (task.isDone()) {
                    return false;
                }
                TimeUnit.MILLISECONDS.sleep(20);
            }
        }
        return fail("opération ni terminée ni en attente du verrou");
    }

    private boolean accountRowIsLocked(Account account) throws SQLException {
        try (Connection probe = openConnection();
                PreparedStatement statement = probe.prepareStatement(
                        "SELECT id FROM users WHERE id = ? FOR UPDATE SKIP LOCKED")) {
            statement.setObject(1, account.id());
            try (ResultSet rows = statement.executeQuery()) {
                return !rows.next();
            }
        }
    }

    @Test
    void login_whenPasswordChangedMeanwhile_returns401AndOpensNoSession() throws Exception {
        Account account = seedAccount();
        MockHttpServletResponse response;

        try (Connection holder = openConnection()) {
            holder.setAutoCommit(false);
            try (PreparedStatement password = holder.prepareStatement("UPDATE users SET password = ? WHERE id = ?");
                    PreparedStatement sessions = holder.prepareStatement(
                            "UPDATE sessions SET revoked_at = now() WHERE user_id = ? AND revoked_at IS NULL")) {
                password.setString(1, passwordEncoder.encode(NEW_PASSWORD));
                password.setObject(2, account.id());
                assertEquals(1, password.executeUpdate(), "compte à modifier");
                sessions.setObject(1, account.id());
                sessions.executeUpdate();
            }
            Future<MockHttpServletResponse> login = pool.submit(() -> postLogin(account));
            awaitBlockedOrDone(backendPid(holder), login);
            holder.commit();
            response = login.get(TIMEOUT_SECONDS, TimeUnit.SECONDS);
        }

        int active = activeSessions(account);
        // Le cookie n'est rendu que par sa présence : un message d'échec n'imprime jamais de jeton.
        boolean cookieSet = response.getCookie("jwt") != null;
        assertAll(
                () -> assertEquals(401, response.getStatus(), "statut de la connexion"),
                () -> assertFalse(cookieSet, "cookie jwt posé"),
                () -> assertEquals(0, active, "sessions actives du compte"));
    }

    @Test
    void logout_duringUncommittedRotation_leavesNoActiveSession() throws Exception {
        Account account = seedAccount();
        String currentJti = jwtService.extractJti(login(account).getValue());

        Future<?> logout = new TransactionTemplate(txManager).execute(status -> {
            assertTrue(sessionService.rotateSession(currentJti, UUID.randomUUID().toString(), null, null,
                    LocalDateTime.now().plusDays(2)), "rotation");
            int holderPid = ((Number) em.createNativeQuery("SELECT pg_backend_pid()").getSingleResult()).intValue();
            Future<?> pending = pool.submit(() -> sessionService.revokeCurrentSession(currentJti));
            try {
                assertTrue(awaitBlockedOrDone(holderPid, pending), "la déconnexion attend le renouvellement");
            } catch (Exception e) {
                throw new IllegalStateException(e);
            }
            return pending;
        });
        assertNull(logout.get(TIMEOUT_SECONDS, TimeUnit.SECONDS));

        assertEquals(0, activeSessions(account), "sessions actives du compte");
    }

    @Test
    void changePassword_locksAccountBeforeSessions() throws Exception {
        Account account = seedAccount();
        String otherJti = jwtService.extractJti(login(account).getValue());
        Cookie current = login(account);
        boolean accountLocked;
        MockHttpServletResponse response;

        try (Connection holder = openConnection()) {
            holder.setAutoCommit(false);
            try (PreparedStatement statement = holder.prepareStatement(
                    "SELECT id FROM sessions WHERE jti = ? FOR UPDATE")) {
                statement.setString(1, otherJti);
                try (ResultSet rows = statement.executeQuery()) {
                    assertTrue(rows.next(), "ligne de session à verrouiller");
                }
            }
            Future<MockHttpServletResponse> change = pool.submit(() -> perform(post("/api/me/change-password")
                    .cookie(current)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"oldPassword\":\"" + PASSWORD + "\",\"newPassword\":\"" + NEW_PASSWORD + "\"}")));
            assertTrue(awaitBlockedOrDone(backendPid(holder), change), "le changement attend l'autre session");
            accountLocked = accountRowIsLocked(account);
            holder.commit();
            response = change.get(TIMEOUT_SECONDS, TimeUnit.SECONDS);
        }

        assertAll(
                () -> assertTrue(accountLocked, "compte verrouillé avant les sessions"),
                () -> assertEquals(204, response.getStatus(), "changement de mot de passe"));
    }
}
