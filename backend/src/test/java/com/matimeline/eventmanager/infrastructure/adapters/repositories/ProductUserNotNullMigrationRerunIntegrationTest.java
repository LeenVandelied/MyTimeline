package com.matimeline.eventmanager.infrastructure.adapters.repositories;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.UUID;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.testcontainers.containers.PostgreSQLContainer;

/**
 * #1045 — relance de la migration après un échec : on rattache l'orphelin à un utilisateur,
 * puis on rejoue migrate(). La relance doit passer, la colonne devenir NOT NULL, et aucune
 * ligne en échec ne doit rester dans flyway_schema_history.
 *
 * Base Testcontainers DÉDIÉE, schéma recréé avant chaque test (clean), migré jusqu'à V17.
 */
class ProductUserNotNullMigrationRerunIntegrationTest {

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

    @BeforeEach
    void migrateUpToV17() {
        Flyway.configure()
                .dataSource(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword())
                .locations("classpath:db/migration")
                .cleanDisabled(false)
                .load()
                .clean();
        flyway("17").migrate();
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

    @Test
    void rerunAfterAttachingOrphan_succeeds_andLeavesNoFailedRow() throws SQLException {
        UUID categoryId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        UUID productId = UUID.randomUUID();
        try (Connection c = connect(); Statement st = c.createStatement()) {
            st.executeUpdate("INSERT INTO categories (id, name) VALUES ('" + categoryId + "', 'i1045-" + categoryId + "')");
            st.executeUpdate("INSERT INTO products (id, name, category_id, user_id) VALUES ('"
                    + productId + "', 'p', '" + categoryId + "', NULL)");
        }

        assertThatThrownBy(() -> flyway("latest").migrate()).isInstanceOf(Exception.class);

        try (Connection c = connect(); Statement st = c.createStatement()) {
            st.executeUpdate("INSERT INTO users (id, name, username, email, password, role) VALUES ('"
                    + userId + "', 'i1045', 'i1045-" + userId + "', 'i1045-" + userId
                    + "@example.test', 'x', 'ROLE_USER')");
            st.executeUpdate("UPDATE products SET user_id = '" + userId + "' WHERE id = '" + productId + "'");
        }

        flyway("latest").migrate();

        try (Connection c = connect(); Statement st = c.createStatement()) {
            try (ResultSet rs = st.executeQuery(
                    "SELECT is_nullable FROM information_schema.columns "
                    + "WHERE table_name = 'products' AND column_name = 'user_id'")) {
                assertThat(rs.next()).isTrue();
                assertThat(rs.getString(1)).isEqualTo("NO");
            }
            try (ResultSet rs = st.executeQuery(
                    "SELECT count(*) FROM flyway_schema_history WHERE success = false")) {
                assertThat(rs.next()).isTrue();
                assertThat(rs.getInt(1)).isZero();
            }
        }
    }
}
