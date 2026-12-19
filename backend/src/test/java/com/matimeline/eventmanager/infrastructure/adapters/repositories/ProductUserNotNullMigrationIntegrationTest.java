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
 * #1045 — migration qui rend products.user_id NOT NULL.
 *   - T2 : produit orphelin -> la migration s'arrête avec un message clair, rien n'est supprimé.
 *   - T3 : données saines -> la migration passe et la colonne devient NOT NULL.
 *
 * Base Testcontainers DÉDIÉE (pas celle partagée du socle) : on migre jusqu'à V17,
 * on prépare les données, puis on joue le reste. La migration visée est désignée par
 * son effet (« la dernière version »), pas par un nom de fichier.
 * Schéma recréé avant chaque test (clean).
 */
class ProductUserNotNullMigrationIntegrationTest {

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

    private static UUID insertCategory(Statement st) throws SQLException {
        UUID id = UUID.randomUUID();
        st.executeUpdate("INSERT INTO categories (id, name) VALUES ('" + id + "', 'i1045-" + id + "')");
        return id;
    }

    private static UUID insertUser(Statement st) throws SQLException {
        UUID id = UUID.randomUUID();
        st.executeUpdate("INSERT INTO users (id, name, username, email, password, role) VALUES ('"
                + id + "', 'i1045', 'i1045-" + id + "', 'i1045-" + id + "@example.test', 'x', 'ROLE_USER')");
        return id;
    }

    private static UUID insertProduct(Statement st, UUID categoryId, String userIdOrNull) throws SQLException {
        String user = userIdOrNull == null ? "NULL" : "'" + userIdOrNull + "'";
        UUID id = UUID.randomUUID();
        st.executeUpdate("INSERT INTO products (id, name, category_id, user_id) VALUES ('"
                + id + "', 'p', '" + categoryId + "', " + user + ")");
        return id;
    }

    @Test
    void migration_withOrphanProduct_abortsWithClearMessage_andKeepsData() throws SQLException {
        UUID orphanId;
        try (Connection c = connect(); Statement st = c.createStatement()) {
            orphanId = insertProduct(st, insertCategory(st), null);
        }

        assertThatThrownBy(() -> flyway("latest").migrate())
                .satisfies(e -> {
                    String message = fullMessage(e);
                    // Message propre à la migration, pas l'erreur brute de PostgreSQL.
                    assertThat(message).contains("produit(s) sans utilisateur");
                    assertThat(message).doesNotContain("contains null values");
                    assertThat(message).doesNotContain("23502");
                    for (Throwable t = e; t != null; t = t.getCause()) {
                        if (t instanceof SQLException sql) {
                            assertThat(sql.getSQLState()).isNotEqualTo("23502");
                        }
                    }
                });

        try (Connection c = connect(); Statement st = c.createStatement();
                ResultSet rs = st.executeQuery("SELECT id, user_id FROM products")) {
            assertThat(rs.next()).isTrue();
            assertThat(rs.getObject(1, UUID.class)).isEqualTo(orphanId);
            assertThat(rs.getObject(2)).isNull();
            assertThat(rs.next()).isFalse();
        }
    }

    @Test
    void migration_withOnlyOwnedProducts_succeeds_andColumnBecomesNotNull() throws SQLException {
        try (Connection c = connect(); Statement st = c.createStatement()) {
            insertProduct(st, insertCategory(st), insertUser(st).toString());
        }

        flyway("latest").migrate();

        try (Connection c = connect(); Statement st = c.createStatement();
                ResultSet rs = st.executeQuery(
                        "SELECT is_nullable FROM information_schema.columns "
                        + "WHERE table_name = 'products' AND column_name = 'user_id'")) {
            assertThat(rs.next()).isTrue();
            assertThat(rs.getString(1)).isEqualTo("NO");
        }
    }

    private static String fullMessage(Throwable e) {
        StringBuilder sb = new StringBuilder();
        for (Throwable t = e; t != null; t = t.getCause()) {
            sb.append(t.getMessage()).append('\n');
        }
        return sb.toString();
    }
}
