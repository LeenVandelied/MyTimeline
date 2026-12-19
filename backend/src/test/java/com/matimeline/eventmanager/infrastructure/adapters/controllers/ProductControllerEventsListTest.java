package com.matimeline.eventmanager.infrastructure.adapters.controllers;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.matimeline.eventmanager.domain.models.Event;
import com.matimeline.eventmanager.domain.models.Product;
import com.matimeline.eventmanager.domain.models.User;
import com.matimeline.eventmanager.domain.ports.services.EventService;
import com.matimeline.eventmanager.domain.ports.services.ProductService;
import com.matimeline.eventmanager.infrastructure.security.CallerResolver;

/**
 * Slice contrôleur (standaloneSetup) : liste des événements d'un produit à soi, cas non vide.
 * Le cas vide (BR-PRO-008) est dans {@link ProductControllerOwnershipTest}.
 */
@ExtendWith(MockitoExtension.class)
class ProductControllerEventsListTest {

    @Mock
    private ProductService productService;
    @Mock
    private EventService eventService;
    @Mock
    private CallerResolver callerResolver;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        ProductController controller = new ProductController(productService, eventService, callerResolver);
        mockMvc = MockMvcBuilders.standaloneSetup(controller).build();
    }

    @Test
    void getEventsByProductId_ownProductWithEvents_returns200WithList() throws Exception {
        UUID callerId = UUID.randomUUID();
        UUID productId = UUID.randomUUID();
        UUID eventId = UUID.randomUUID();
        User caller = new User(callerId, "Caller", "caller", "pwd", "ROLE_USER", "c@c.com");
        Product ownProduct = new Product(productId, "mine", null, caller, List.of());
        Event event = new Event(eventId, "Release", "MEETING", 1, "HOURS", false, null,
                LocalDate.of(2026, 1, 10), LocalDate.of(2026, 1, 10), productId, false);

        when(callerResolver.currentUser()).thenReturn(Optional.of(caller));
        when(productService.findDomainProductById(productId)).thenReturn(Optional.of(ownProduct));
        when(eventService.findDomainEventByProductId(productId)).thenReturn(List.of(event));

        mockMvc.perform(get("/api/users/" + callerId + "/products/" + productId + "/events"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(eventId.toString()));
    }
}
