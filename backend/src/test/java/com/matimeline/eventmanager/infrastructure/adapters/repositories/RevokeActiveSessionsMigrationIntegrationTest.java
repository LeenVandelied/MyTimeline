package com.matimeline.eventmanager.infrastructure.adapters.repositories;

import static org.assertj.core.api.Assertions.assertThat;

import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDateTime;
import java.util.UUID;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.testcontainers.containers.PostgreSQLContainer;

/**
 * V19 — les sessions sont renouvelées au déploiement : les sessions actives sont révoquées,
 * les dates de révocation existantes restent.
 *
 * Base Testcontainers DÉDIÉE : on migre jusqu'à V18, on prépare les données, puis on joue V19.
 */
class RevokeActiveSessionsMigrationIntegrationTest {

    private static final PostgreSQLContainer<?> POSTGRES =
            new PostgreSQLContainer<>("postgres:16-alpine");

    @BeforeAll
    static void startDatabase() {
        POSTGRES.start();
    }

    @AfterAll
    static void stopDatabase() {
        POSTGRES.stop();
    }

    private static Flyway flyway(String target) {
        return Flyway.configure()
                .dataSource(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword())
                .locations("classpath:db/migration")
                .target(target)
                .load();
    }

    private static Connection connect() throws SQLException {
        return java.sql.DriverManager.getConnection(
                POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword());
    }

    private static UUID insertUser(Statement st) throws SQLException {
        UUID id = UUID.randomUUID();
        st.executeUpdate("INSERT INTO users (id, name, username, email, password, role) VALUES ('"
                + id + "', 'v19', 'v19-" + id + "', 'v19-" + id + "@example.test', 'x', 'ROLE_USER')");
        return id;
    }

    private static UUID insertSession(Statement st, UUID userId, String revokedAtSql) throws SQLException {
        UUID id = UUID.randomUUID();
        st.executeUpdate("INSERT INTO sessions (id, jti, user_id, last_activity, created_at, expires_at, revoked_at) "
                + "VALUES ('" + id + "', '" + UUID.randomUUID() + "', '" + userId
                + "', localtimestamp, localtimestamp, localtimestamp + interval '1 day', " + revokedAtSql + ")");
        return id;
    }

    private static LocalDateTime revokedAt(Statement st, UUID sessionId) throws SQLException {
        try (ResultSet rs = st.executeQuery("SELECT revoked_at FROM sessions WHERE id = '" + sessionId + "'")) {
            assertThat(rs.next()).isTrue();
            return rs.getObject(1, LocalDateTime.class);
        }
    }

    @Test
    void migration_revokesActiveSessions_andKeepsExistingRevocationDates() throws SQLException {
        flyway("18").migrate();

        UUID activeId;
        UUID revokedId;
        try (Connection c = connect(); Statement st = c.createStatement()) {
            UUID userId = insertUser(st);
            activeId = insertSession(st, userId, "NULL");
            revokedId = insertSession(st, userId, "timestamp '2026-01-15 10:30:00'");
        }

        flyway("19").migrate();

        try (Connection c = connect(); Statement st = c.createStatement()) {
            assertThat(revokedAt(st, activeId)).isNotNull();
            assertThat(revokedAt(st, revokedId)).isEqualTo(LocalDateTime.of(2026, 1, 15, 10, 30));
        }
    }
}
