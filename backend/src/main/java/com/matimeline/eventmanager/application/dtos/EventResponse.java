package com.matimeline.eventmanager.application.dtos;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

import com.matimeline.eventmanager.domain.models.Event;
import com.matimeline.eventmanager.domain.models.RecurrenceUnit;

import lombok.AllArgsConstructor;
import lombok.Getter;

/**
 * Projection HTTP d'un {@link Event} (absorb S10, AP-CAT-03) — stoppe l'exposition
 * du domain model en sortie, dans la lignée de {@link CategoryResponse} (#52).
 *
 * <p>Changement de FORME uniquement : les champs et leurs noms JSON reproduisent
 * exactement ce que le front lit aujourd'hui (cf. {@code frontend/src/types/event.ts}
 * {@code eventSchema} + {@code mapToFullCalendarEvent}).
 *
 * <p>#165 : {@code archived} est désormais EXPOSÉ (BR-EVE-013). Le flag de soft-delete
 * fait partie du contrat de sortie que #150 type côté frontend (asymétrie assumée :
 * absent de la création, réglable au PATCH, lisible en réponse).
 *
 * <p>#absorb (BR-EVE-015) : {@code version} (optimiste, @Version) est désormais EXPOSÉE.
 * Contrairement à la convention « ne pas exposer version » (masquage d'interne), c'est ici
 * un CHAMP DE CONTRAT délibéré : le client la relit au chargement et la renvoie dans le PATCH
 * pour armer le contrôle de concurrence optimiste (409 déterministe). Déjà transportée par le
 * corps 409 enrichi #231 ({@code serverVersion}) — l'exposer sur le GET/PATCH ferme la boucle.
 */
@Getter
@AllArgsConstructor
public class EventResponse {
    private UUID id;
    private String title;
    private String type;
    private Integer durationValue;
    private String durationUnit;
    private Boolean isRecurring;
    private RecurrenceUnit recurrenceUnit;
    private LocalDate recurrenceEndDate;
    private LocalDate startDate;
    private LocalDate endDate;
    private UUID productId;
    private Boolean isAllDay;
    private String color;
    private boolean archived;
    private Integer version;
    // Date de création (events.created_at), horodatage sans fuseau. Optionnelle côté client.
    private LocalDateTime createdAt;

    public static EventResponse fromDomain(Event event) {
        return new EventResponse(
                event.getId(),
                event.getTitle(),
                event.getType(),
                event.getDurationValue(),
                event.getDurationUnit(),
                event.getIsRecurring(),
                event.getRecurrenceUnit(),
                event.getRecurrenceEndDate(),
                event.getStartDate(),
                event.getEndDate(),
                event.getProductId(),
                event.getIsAllDay(),
                event.getColor(),
                event.isArchived(),
                event.getVersion(),
                event.getCreatedAt());
    }
}
