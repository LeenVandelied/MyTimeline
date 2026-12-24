package com.matimeline.eventmanager.infrastructure.adapters.controllers;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

import com.matimeline.eventmanager.domain.models.UserTier;
import com.matimeline.eventmanager.infrastructure.entities.CategoryEntity;
import com.matimeline.eventmanager.infrastructure.entities.EventEntity;
import com.matimeline.eventmanager.infrastructure.entities.ProductEntity;
import com.matimeline.eventmanager.infrastructure.entities.UserEntity;
import com.matimeline.eventmanager.support.AbstractPostgresIntegrationTest;

import jakarta.persistence.EntityManager;

/**
 * Quota de plan au désarchivage d'un événement et à la restauration d'un produit : chaîne Spring
 * Security réelle + Postgres, monétisation activée dans ce contexte de test seulement (FREE : 2,
 * PLUS : 3). L'état est relu en base après chaque requête.
 */
@SpringBootTest(properties = {
        "app.monetization.enabled=true",
        "app.monetization.free-limit=2",
        "app.monetization.plus-limit=3"
})
@AutoConfigureMockMvc
@Transactional
class UnarchiveQuotaIntegrationTest extends AbstractPostgresIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private EntityManager em;

    private UserEntity persistUser(UserTier tier) {
        UserEntity u = new UserEntity();
        String suffix = UUID.randomUUID().toString();
        u.setName("uq-" + suffix);
        u.setUsername("uq-" + suffix);
        u.setEmail("uq-" + suffix + "@example.test");
        u.setPassword("x");
        u.setRole("ROLE_USER");
        u.setTier(tier);
        em.persist(u);
        return u;
    }

    private ProductEntity persistProduct(UserEntity owner, boolean archived) {
        CategoryEntity c = new CategoryEntity();
        c.setName("uq-cat-" + UUID.randomUUID());
        em.persist(c);
        ProductEntity p = new ProductEntity();
        p.setName("uq-product-" + UUID.randomUUID());
        p.setCategory(c);
        p.setUser(owner);
        p.setArchived(archived);
        em.persist(p);
        return p;
    }

    private EventEntity persistEvent(ProductEntity product, boolean archived) {
        EventEntity e = new EventEntity();
        e.setTitle("uq-event");
        e.setType("single");
        e.setStartDate(LocalDate.now());
        e.setEndDate(LocalDate.now());
        e.setProduct(product);
        e.setArchived(archived);
        em.persist(e);
        return e;
    }

    private RequestPostProcessor as(UserEntity u) {
        return user(u.getUsername()).authorities(new SimpleGrantedAuthority("ROLE_USER"));
    }

    private void sync() {
        em.flush();
        em.clear();
    }

    private ResultActions unarchive(UserEntity caller, UUID eventId) throws Exception {
        return mockMvc.perform(patch("/api/events/" + eventId)
                .with(as(caller))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"uq-renamed\",\"archived\":false}"));
    }

    private ResultActions restore(UserEntity caller, UUID productId) throws Exception {
        return mockMvc.perform(post("/api/users/" + caller.getId() + "/products/" + productId + "/restore")
                .with(as(caller)));
    }

    private static void expectQuotaExceeded(ResultActions result) throws Exception {
        result.andExpect(status().isPaymentRequired())
                .andExpect(jsonPath("$.status").value(402))
                .andExpect(jsonPath("$.error").value("event_quota_exceeded"))
                .andExpect(jsonPath("$.message").isNotEmpty());
    }

    private Object column(String sql, UUID id) {
        return em.createNativeQuery(sql).setParameter("id", id).getSingleResult();
    }

    private boolean isEventArchivedInDb(UUID eventId) {
        return (Boolean) column("SELECT archived FROM events WHERE id = :id", eventId);
    }

    private String eventTitleInDb(UUID eventId) {
        return (String) column("SELECT title FROM events WHERE id = :id", eventId);
    }

    private boolean isProductArchivedInDb(UUID productId) {
        return (Boolean) column("SELECT archived FROM products WHERE id = :id", productId);
    }

    private int productVersionInDb(UUID productId) {
        return ((Number) column("SELECT version FROM products WHERE id = :id", productId)).intValue();
    }

    @Test
    void patchUnarchive_atLimit_returns402_andEventStaysArchived() throws Exception {
        UserEntity caller = persistUser(UserTier.FREE);
        ProductEntity product = persistProduct(caller, false);
        persistEvent(product, false);
        persistEvent(product, false);
        UUID eventId = persistEvent(product, true).getId();
        sync();

        ResultActions result = unarchive(caller, eventId);
        sync();

        expectQuotaExceeded(result);
        assertThat(isEventArchivedInDb(eventId)).isTrue();
        assertThat(eventTitleInDb(eventId)).isEqualTo("uq-event");
    }

    @Test
    void patchUnarchive_belowLimit_returns200_andEventIsActive() throws Exception {
        UserEntity caller = persistUser(UserTier.FREE);
        ProductEntity product = persistProduct(caller, false);
        persistEvent(product, false);
        UUID eventId = persistEvent(product, true).getId();
        sync();

        ResultActions result = unarchive(caller, eventId);
        sync();

        result.andExpect(status().isOk());
        assertThat(isEventArchivedInDb(eventId)).isFalse();
        assertThat(eventTitleInDb(eventId)).isEqualTo("uq-renamed");
    }

    /** Un seul actif possédé (sous le plafond), mais deux de plus dans le produit : refus en bloc. */
    @Test
    void restoreProduct_activeEventsExceedLimit_returns402_andProductStaysArchived() throws Exception {
        UserEntity caller = persistUser(UserTier.FREE);
        persistEvent(persistProduct(caller, false), false);
        ProductEntity archived = persistProduct(caller, true);
        persistEvent(archived, false);
        persistEvent(archived, false);
        persistEvent(archived, true);
        UUID productId = archived.getId();
        sync();

        ResultActions result = restore(caller, productId);
        sync();

        expectQuotaExceeded(result);
        assertThat(isProductArchivedInDb(productId)).isTrue();
        assertThat(productVersionInDb(productId)).isZero();
    }

    /** L'événement archivé du produit restauré ne compte pas : 1 + 1 tient sous le plafond de 2. */
    @Test
    void restoreProduct_activeEventsFitExactly_returns204() throws Exception {
        UserEntity caller = persistUser(UserTier.FREE);
        persistEvent(persistProduct(caller, false), false);
        ProductEntity archived = persistProduct(caller, true);
        persistEvent(archived, false);
        persistEvent(archived, true);
        UUID productId = archived.getId();
        sync();

        ResultActions result = restore(caller, productId);
        sync();

        result.andExpect(status().isNoContent());
        assertThat(isProductArchivedInDb(productId)).isFalse();
    }

    @Test
    void restoreProduct_withoutActiveEvent_atLimit_returns204() throws Exception {
        UserEntity caller = persistUser(UserTier.FREE);
        ProductEntity active = persistProduct(caller, false);
        persistEvent(active, false);
        persistEvent(active, false);
        ProductEntity archived = persistProduct(caller, true);
        persistEvent(archived, true);
        UUID productId = archived.getId();
        sync();

        ResultActions result = restore(caller, productId);
        sync();

        result.andExpect(status().isNoContent());
        assertThat(isProductArchivedInDb(productId)).isFalse();
    }

    @Test
    void restoreProduct_ofAnotherUser_atLimit_returns404() throws Exception {
        UserEntity caller = persistUser(UserTier.FREE);
        ProductEntity own = persistProduct(caller, false);
        persistEvent(own, false);
        persistEvent(own, false);
        ProductEntity foreign = persistProduct(persistUser(UserTier.FREE), true);
        persistEvent(foreign, false);
        persistEvent(foreign, false);
        UUID productId = foreign.getId();
        sync();

        ResultActions result = restore(caller, productId);
        sync();

        result.andExpect(status().isNotFound());
        assertThat(isProductArchivedInDb(productId)).isTrue();
        assertThat(productVersionInDb(productId)).isZero();
    }

    /** 1 + 2 = 3 événements actifs : refusé par la limite FREE (2), accepté par la limite PLUS (3). */
    @Test
    void restoreProduct_plusOwner_usesPlusLimit_returns204() throws Exception {
        UserEntity caller = persistUser(UserTier.PLUS);
        persistEvent(persistProduct(caller, false), false);
        ProductEntity archived = persistProduct(caller, true);
        persistEvent(archived, false);
        persistEvent(archived, false);
        UUID productId = archived.getId();
        sync();

        ResultActions result = restore(caller, productId);
        sync();

        result.andExpect(status().isNoContent());
        assertThat(isProductArchivedInDb(productId)).isFalse();
    }
}
