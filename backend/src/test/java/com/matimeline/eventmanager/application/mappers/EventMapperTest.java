package com.matimeline.eventmanager.application.mappers;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import com.matimeline.eventmanager.domain.models.Event;
import com.matimeline.eventmanager.infrastructure.entities.EventEntity;
import com.matimeline.eventmanager.infrastructure.entities.ProductEntity;

/**
 * #678 : la date de création (colonne {@code events.created_at}) traverse le mapper
 * entité vers domaine, pour être exposée par {@code EventResponse}.
 */
class EventMapperTest {

    private final EventMapper mapper = new EventMapper();

    @Test
    void toDomainCarriesCreationDateFromEntity() {
        LocalDateTime createdAt = LocalDateTime.of(2026, 3, 14, 9, 30, 15);
        ProductEntity product = new ProductEntity();
        product.setId(UUID.randomUUID());
        EventEntity entity = new EventEntity();
        entity.setId(UUID.randomUUID());
        entity.setTitle("Anniv");
        entity.setStartDate(LocalDate.of(2026, 7, 2));
        entity.setProduct(product);
        // createdAt est posé par l'auditing JPA (pas de setter) : on simule la valeur lue en base.
        ReflectionTestUtils.setField(entity, "createdAt", createdAt);

        Event event = mapper.toDomain(entity);

        assertThat(event.getCreatedAt()).isEqualTo(createdAt);
    }
}
