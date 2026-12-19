package com.matimeline.eventmanager.infrastructure.adapters.repositories;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import com.matimeline.eventmanager.infrastructure.entities.ProductEntity;
import com.matimeline.eventmanager.support.AbstractPostgresIntegrationTest;

import jakarta.persistence.EntityManager;
import jakarta.persistence.JoinColumn;

/**
 * #1045 — products.user_id obligatoire (PRO-003 appliquée jusqu'en base).
 *   - T1 : un INSERT SQL direct sans utilisateur est refusé par la base (NOT NULL).
 *   - T4 : le mapping de ProductEntity.user est déclaré obligatoire (la validation
 *          Hibernate ne contrôle pas la nullabilité, d'où ce test dédié).
 *
 * SQL natif pour court-circuiter le service et les validations JPA.
 * @Transactional -> rollback après chaque test.
 */
@SpringBootTest
@Transactional
class ProductUserNotNullConstraintIntegrationTest extends AbstractPostgresIntegrationTest {

    @Autowired
    private EntityManager em;

    @Test
    void insertProductWithoutUser_isRejectedByDatabase() {
        UUID categoryId = UUID.randomUUID();
        em.createNativeQuery(
                "INSERT INTO categories (id, created_at, updated_at, version, name) "
                + "VALUES (:id, now(), now(), 0, :name)")
                .setParameter("id", categoryId)
                .setParameter("name", "i1045-" + categoryId)
                .executeUpdate();

        assertThatThrownBy(() -> {
            em.createNativeQuery(
                    "INSERT INTO products "
                    + "(id, created_at, updated_at, version, archived, name, category_id, user_id) "
                    + "VALUES (:id, now(), now(), 0, false, 'orphan', :categoryId, NULL)")
                    .setParameter("id", UUID.randomUUID())
                    .setParameter("categoryId", categoryId)
                    .executeUpdate();
            em.flush();
        }).rootCause()
                .hasMessageContaining("user_id")
                .hasMessageContaining("not-null constraint");
    }

    @Test
    void productEntityUserMapping_isNotOptional() throws NoSuchFieldException {
        boolean optional = em.getMetamodel()
                .entity(ProductEntity.class)
                .getSingularAttribute("user")
                .isOptional();
        JoinColumn joinColumn = ProductEntity.class.getDeclaredField("user").getAnnotation(JoinColumn.class);

        assertThat(optional).as("relation optional").isFalse();
        assertThat(joinColumn).as("@JoinColumn on ProductEntity.user").isNotNull();
        assertThat(joinColumn.nullable()).as("@JoinColumn(nullable)").isFalse();
    }
}
