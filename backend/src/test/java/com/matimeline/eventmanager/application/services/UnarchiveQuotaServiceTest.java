package com.matimeline.eventmanager.application.services;

import static org.assertj.core.api.Assertions.assertThat;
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
import com.matimeline.eventmanager.domain.exceptions.EventQuotaExceededException;
import com.matimeline.eventmanager.domain.models.Event;
import com.matimeline.eventmanager.domain.models.EventUpdateCommand;
import com.matimeline.eventmanager.domain.models.Product;
import com.matimeline.eventmanager.domain.models.User;
import com.matimeline.eventmanager.domain.ports.repositories.EventRepository;
import com.matimeline.eventmanager.domain.ports.repositories.ProductRepository;

/** Quota de plan au désarchivage d'un événement, avec la vraie politique (plafond gratuit : 2). */
@ExtendWith(MockitoExtension.class)
class UnarchiveQuotaServiceTest {

    private static final long FREE_LIMIT = 2;

    @Mock
    private EventRepository eventRepository;

    @Mock
    private ProductRepository productRepository;

    private EventServiceImpl eventService;

    private UUID eventId;
    private UUID productId;

    @BeforeEach
    void setUp() {
        eventService = new EventServiceImpl(eventRepository, productRepository,
                new PlanPolicy(true, FREE_LIMIT, 200));
        eventId = UUID.randomUUID();
        productId = UUID.randomUUID();
    }

    private Event event(boolean archived) {
        return new Event(
                eventId, "T", "single", 0, null,
                false, null, null, LocalDate.now(), LocalDate.now(),
                productId, false, "#000000", archived);
    }

    private static EventUpdateCommand archivedPatch(boolean archived) {
        return new EventUpdateCommand(null, null, null, null, null, null, null, null, null, null,
                archived, null);
    }

    // lenient : une modification sans désarchivage n'a pas à lire le propriétaire ni le décompte.
    private void ownerAtLimit() {
        User owner = new User(UUID.randomUUID(), "Owner", "owner", "pwd", "ROLE_USER", "o@example.test");
        lenient().when(productRepository.findDomainProductById(productId))
                .thenReturn(Optional.of(new Product(productId, "P", null, owner, null)));
        lenient().when(eventRepository.countActiveByUserId(owner.getId())).thenReturn(FREE_LIMIT);
    }

    @Test
    void updateEvent_unarchive_atLimit_throwsQuotaExceeded_andSavesNothing() {
        when(eventRepository.findEventById(eventId)).thenReturn(Optional.of(event(true)));
        ownerAtLimit();

        assertThatThrownBy(() -> eventService.updateEvent(eventId, archivedPatch(false)))
                .isInstanceOf(EventQuotaExceededException.class);

        verify(eventRepository, never()).save(any(Event.class));
    }

    @Test
    void updateEvent_alreadyActiveOrArchiving_atLimit_isSaved() {
        ownerAtLimit();
        when(eventRepository.save(any(Event.class))).thenAnswer(inv -> inv.getArgument(0));

        // Le formulaire envoie toujours archived : un événement déjà actif ne consomme rien de plus.
        when(eventRepository.findEventById(eventId)).thenReturn(Optional.of(event(false)));
        Event stillActive = eventService.updateEvent(eventId, archivedPatch(false));
        assertThat(stillActive.isArchived()).isFalse();
        verify(eventRepository).save(stillActive);

        when(eventRepository.findEventById(eventId)).thenReturn(Optional.of(event(false)));
        Event archived = eventService.updateEvent(eventId, archivedPatch(true));
        assertThat(archived.isArchived()).isTrue();
        verify(eventRepository).save(archived);
    }
}
