package com.matimeline.eventmanager.application.services;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.matimeline.eventmanager.application.policy.PlanPolicy;
import com.matimeline.eventmanager.domain.exceptions.EventConflictException;
import com.matimeline.eventmanager.domain.models.Event;
import com.matimeline.eventmanager.domain.models.EventUpdateCommand;
import com.matimeline.eventmanager.domain.models.Product;
import com.matimeline.eventmanager.domain.models.User;
import com.matimeline.eventmanager.domain.ports.repositories.CategoryRepository;
import com.matimeline.eventmanager.domain.ports.repositories.EventRepository;
import com.matimeline.eventmanager.domain.ports.repositories.ProductRepository;
import com.matimeline.eventmanager.domain.ports.repositories.UserRepository;

/** Cas limites du quota de plan au désarchivage, avec la vraie politique (plafond gratuit : 2). */
@ExtendWith(MockitoExtension.class)
class UnarchiveQuotaEdgeCasesTest {

    private static final long FREE_LIMIT = 2;

    @Mock
    private EventRepository eventRepository;

    @Mock
    private ProductRepository productRepository;

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private UserRepository userRepository;

    private UUID eventId;
    private UUID productId;
    private User owner;

    @BeforeEach
    void setUp() {
        eventId = UUID.randomUUID();
        productId = UUID.randomUUID();
        owner = new User(UUID.randomUUID(), "Owner", "owner", "pwd", "ROLE_USER", "o@example.test");
    }

    private EventServiceImpl eventService(boolean monetizationEnabled) {
        return new EventServiceImpl(eventRepository, productRepository,
                new PlanPolicy(monetizationEnabled, FREE_LIMIT, 200));
    }

    private ProductServiceImpl productService(boolean monetizationEnabled) {
        return new ProductServiceImpl(productRepository, eventRepository, categoryRepository, userRepository,
                new PlanPolicy(monetizationEnabled, FREE_LIMIT, 200));
    }

    private Event archivedEvent() {
        return new Event(
                eventId, "T", "single", 0, null,
                false, null, null, LocalDate.now(), LocalDate.now(),
                productId, false, "#000000", true);
    }

    private static EventUpdateCommand unarchivePatch(Integer version) {
        return new EventUpdateCommand(null, null, null, null, null, null, null, null, null, null,
                false, version);
    }

    // lenient : les chemins testés n'ont pas tous à lire le propriétaire ni le décompte.
    private void ownerWithActiveCount(long activeCount) {
        lenient().when(productRepository.findDomainProductById(productId))
                .thenReturn(Optional.of(new Product(productId, "P", null, owner, null)));
        lenient().when(userRepository.findDomainUserById(owner.getId())).thenReturn(Optional.of(owner));
        lenient().when(eventRepository.countActiveByUserId(owner.getId())).thenReturn(activeCount);
    }

    @Test
    void updateEvent_staleVersion_atLimit_throwsConflict_notQuota() {
        Event event = archivedEvent();
        event.setVersion(5);
        when(eventRepository.findEventById(eventId)).thenReturn(Optional.of(event));
        ownerWithActiveCount(FREE_LIMIT);

        assertThatThrownBy(() -> eventService(true).updateEvent(eventId, unarchivePatch(4)))
                .isInstanceOf(EventConflictException.class);

        verify(eventRepository, never()).save(any(Event.class));
    }

    @Test
    void restoreProduct_withoutActiveEvent_aboveLimit_isRestored() {
        ownerWithActiveCount(FREE_LIMIT + 1);
        when(eventRepository.countActiveByArchivedProductIdAndUserId(productId, owner.getId())).thenReturn(0L);
        lenient().when(productRepository.restoreArchivedByIdAndUserId(productId, owner.getId())).thenReturn(1);

        assertThatCode(() -> productService(true).restoreProduct(productId, owner.getId()))
                .doesNotThrowAnyException();

        verify(productRepository).restoreArchivedByIdAndUserId(productId, owner.getId());
    }

    @Test
    void updateEvent_unarchive_monetizationDisabled_isSaved() {
        when(eventRepository.findEventById(eventId)).thenReturn(Optional.of(archivedEvent()));
        ownerWithActiveCount(FREE_LIMIT + 1);
        lenient().when(eventRepository.save(any(Event.class))).thenAnswer(inv -> inv.getArgument(0));

        Event restored = eventService(false).updateEvent(eventId, unarchivePatch(null));

        assertThat(restored.isArchived()).isFalse();
        verify(eventRepository).save(restored);
    }

    @Test
    void restoreProduct_monetizationDisabled_isRestored() {
        ownerWithActiveCount(FREE_LIMIT + 1);
        when(eventRepository.countActiveByArchivedProductIdAndUserId(productId, owner.getId())).thenReturn(1L);
        lenient().when(productRepository.restoreArchivedByIdAndUserId(productId, owner.getId())).thenReturn(1);

        assertThatCode(() -> productService(false).restoreProduct(productId, owner.getId()))
                .doesNotThrowAnyException();

        verify(productRepository).restoreArchivedByIdAndUserId(productId, owner.getId());
    }
}
