package com.matimeline.eventmanager.infrastructure.adapters.controllers;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.matimeline.eventmanager.domain.exceptions.ProductNotFoundException;
import com.matimeline.eventmanager.domain.models.Category;
import com.matimeline.eventmanager.domain.models.Event;
import com.matimeline.eventmanager.domain.models.Product;
import com.matimeline.eventmanager.domain.models.ProductCreateCommand;
import com.matimeline.eventmanager.domain.models.ProductUpdateCommand;
import com.matimeline.eventmanager.domain.models.User;
import com.matimeline.eventmanager.domain.ports.services.EventService;
import com.matimeline.eventmanager.domain.ports.services.ProductService;
import com.matimeline.eventmanager.infrastructure.security.CallerResolver;

/**
 * Slice contrôleur (standaloneSetup) : Spring Security est bypassé, donc l'identité du caller
 * est fournie en mockant directement {@link CallerResolver#currentUser()} (le point d'extraction
 * JWT centralisé, #93/#154). {@code empty()} -> 401 ; {@code caller.id != {userId}} -> 403 ;
 * produit d'autrui -> 403 (anti-IDOR, BR-PRO-004).
 */
@ExtendWith(MockitoExtension.class)
class ProductControllerOwnershipTest {

    @Mock
    private ProductService productService;
    @Mock
    private EventService eventService;
    @Mock
    private CallerResolver callerResolver;

    private MockMvc mockMvc;

    private UUID callerId;
    private UUID otherUserId;
    private UUID productId;

    @BeforeEach
    void setUp() {
        ProductController controller = new ProductController(productService, eventService, callerResolver);
        mockMvc = MockMvcBuilders.standaloneSetup(controller).build();

        callerId = UUID.randomUUID();
        otherUserId = UUID.randomUUID();
        productId = UUID.randomUUID();
    }

    @Test
    void getProductById_productOwnedByAnotherUser_returns403() throws Exception {
        // Caller is authenticated and userId in path matches caller (passes the ownership check),
        // but the product actually belongs to another user -> IDOR must be blocked.
        User caller = new User(callerId, "Caller", "caller", "pwd", "ROLE_USER", "c@c.com");
        User realOwner = new User(otherUserId, "Other", "other", "pwd", "ROLE_USER", "o@o.com");
        Product foreignProduct = new Product(productId, "foreign", null, realOwner, List.of());

        when(callerResolver.currentUser()).thenReturn(Optional.of(caller));
        when(productService.findDomainProductById(productId)).thenReturn(Optional.of(foreignProduct));

        mockMvc.perform(get("/api/users/" + callerId + "/products/" + productId))
                .andExpect(status().isForbidden());
    }

    @Test
    void deleteProduct_productOwnedByAnotherUser_returns403_andDoesNotDelete() throws Exception {
        User caller = new User(callerId, "Caller", "caller", "pwd", "ROLE_USER", "c@c.com");
        User realOwner = new User(otherUserId, "Other", "other", "pwd", "ROLE_USER", "o@o.com");
        Product foreignProduct = new Product(productId, "foreign", null, realOwner, List.of());

        when(callerResolver.currentUser()).thenReturn(Optional.of(caller));
        when(productService.findDomainProductById(productId)).thenReturn(Optional.of(foreignProduct));

        mockMvc.perform(delete("/api/users/" + callerId + "/products/" + productId))
                .andExpect(status().isForbidden());

        verify(productService, never()).archiveById(productId);
    }

    // ---------------------------------------------------------------------
    // #92 — getProducts : le catch(Exception)->401 est retiré. Un vrai échec d'auth
    // reste 401 (currentUser vide, hors try) ; une erreur non-JWT du service ne doit
    // PLUS être masquée en 401 mais se propager au GlobalExceptionHandler (BR-AUT-005).
    // ---------------------------------------------------------------------

    /** BR-AUT-005 : caller non authentifié -> 401 (inchangé, géré avant l'appel service). */
    @Test
    void getProducts_unauthenticated_returns401() throws Exception {
        when(callerResolver.currentUser()).thenReturn(Optional.empty());

        mockMvc.perform(get("/api/users/" + callerId + "/products"))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(productService);
    }

    /** Liste de ses propres produits -> 200 avec les produits fournis par le service. */
    @Test
    void getProducts_ownList_returns200_withProductsFromService() throws Exception {
        User caller = new User(callerId, "Caller", "caller", "pwd", "ROLE_USER", "c@c.com");
        Category category = new Category(UUID.randomUUID(), "Cat", "#000000", "desc", callerId);
        Product mine = new Product(productId, "mine", category, caller, new java.util.ArrayList<>());

        when(callerResolver.currentUser()).thenReturn(Optional.of(caller));
        when(productService.getProductsByUser(callerId)).thenReturn(List.of(mine));

        mockMvc.perform(get("/api/users/" + callerId + "/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(productId.toString()))
                .andExpect(jsonPath("$[0].name").value("mine"));
    }

    /** BR-PRO-004 : liste des produits d'un autre user -> 403, aucune donnée lue par le service. */
    @Test
    void getProductsByUser_pathUserDiffersFromCaller_returns403() throws Exception {
        User caller = new User(callerId, "Caller", "caller", "pwd", "ROLE_USER", "c@c.com");
        when(callerResolver.currentUser()).thenReturn(Optional.of(caller));

        mockMvc.perform(get("/api/users/" + otherUserId + "/products"))
                .andExpect(status().isForbidden());

        verifyNoInteractions(productService);
    }

    /**
     * #92 (cœur) : une erreur serveur (RuntimeException du service) NE DOIT PLUS être avalée
     * en 401. Avec le try/catch retiré, l'exception se propage (elle atteindrait le
     * GlobalExceptionHandler -> 500 en runtime, absent du standaloneSetup ici). On prouve
     * la propagation : la requête lève, elle NE renvoie PAS un 401 trompeur.
     */
    @Test
    void getProducts_serviceThrows_propagates_notMaskedAs401() throws Exception {
        User caller = new User(callerId, "Caller", "caller", "pwd", "ROLE_USER", "c@c.com");
        when(callerResolver.currentUser()).thenReturn(Optional.of(caller));
        when(productService.getProductsByUser(callerId))
                .thenThrow(new RuntimeException("boom DB/NPE non-JWT"));

        // L'exception remonte au lieu d'être transformée en 401 (avant #92 : ResponseEntity 401).
        assertThrows(Exception.class, () ->
                mockMvc.perform(get("/api/users/" + callerId + "/products")));
    }

    @Test
    void getProductById_ownProduct_returns200() throws Exception {
        User caller = new User(callerId, "Caller", "caller", "pwd", "ROLE_USER", "c@c.com");
        Product ownProduct = new Product(productId, "mine", null, caller, List.of());

        when(callerResolver.currentUser()).thenReturn(Optional.of(caller));
        when(productService.findDomainProductById(productId)).thenReturn(Optional.of(ownProduct));

        mockMvc.perform(get("/api/users/" + callerId + "/products/" + productId))
                .andExpect(status().isOk());
    }

    // ---------------------------------------------------------------------
    // #50 — PATCH partiel + soft delete (archive). BR-PRO-001/004/007.
    // ---------------------------------------------------------------------

    /** BR-PRO-001/004 : PATCH d'un nom valide sur son propre produit -> 200 + produit à jour. */
    @Test
    void patchProduct_ownProduct_validName_returns200_withUpdatedProduct() throws Exception {
        User caller = new User(callerId, "Caller", "caller", "pwd", "ROLE_USER", "c@c.com");
        Product ownProduct = new Product(productId, "old", null, caller, List.of());
        Product updated = new Product(productId, "renamed", null, caller, List.of());

        when(callerResolver.currentUser()).thenReturn(Optional.of(caller));
        when(productService.findDomainProductById(productId)).thenReturn(Optional.of(ownProduct));
        when(productService.updateProduct(eq(productId), any(ProductUpdateCommand.class))).thenReturn(updated);

        mockMvc.perform(patch("/api/users/" + callerId + "/products/" + productId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"renamed\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("renamed"));
    }

    /**
     * BR-PRO-001 : nom vide -> 400 via @Valid (@Size min=1). La validation @RequestBody
     * échoue AVANT le corps du contrôleur : aucun stub d'identité requis (sinon
     * UnnecessaryStubbingException). Le service n'est jamais appelé.
     */
    @Test
    void patchProduct_emptyName_returns400() throws Exception {
        mockMvc.perform(patch("/api/users/" + callerId + "/products/" + productId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"\"}"))
                .andExpect(status().isBadRequest());

        verify(productService, never()).updateProduct(any(), any());
    }

    /**
     * FIX review S10 (BR-PRO-001) : un nom purement blanc (" ", longueur 1) passait @Size(min=1)
     * mais viole BR-PRO-001. Le @Pattern(".*\\S.*") le rejette -> 400, avant le corps du
     * contrôleur (aucun stub requis). Le service update n'est jamais appelé.
     */
    @Test
    void patchProduct_blankName_returns400() throws Exception {
        mockMvc.perform(patch("/api/users/" + callerId + "/products/" + productId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\" \"}"))
                .andExpect(status().isBadRequest());

        verify(productService, never()).updateProduct(any(), any());
    }

    /**
     * FIX review S10 : patch partiel SANS name (name = null / champ absent) reste valide —
     * @Pattern et @Size ignorent null. Ici seul categoryId change ; pas de 400 sur le motif nom.
     */
    @Test
    void patchProduct_nameAbsent_categoryOnly_returns200() throws Exception {
        User caller = new User(callerId, "Caller", "caller", "pwd", "ROLE_USER", "c@c.com");
        Product ownProduct = new Product(productId, "kept", null, caller, List.of());
        Product updated = new Product(productId, "kept", null, caller, List.of());
        UUID newCategoryId = UUID.randomUUID();

        when(callerResolver.currentUser()).thenReturn(Optional.of(caller));
        when(productService.findDomainProductById(productId)).thenReturn(Optional.of(ownProduct));
        when(productService.updateProduct(eq(productId), any(ProductUpdateCommand.class))).thenReturn(updated);

        mockMvc.perform(patch("/api/users/" + callerId + "/products/" + productId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"categoryId\":\"" + newCategoryId + "\"}"))
                .andExpect(status().isOk());
    }

    /** BR-PRO-001 : nom > 100 caractères -> 400 via @Valid (@Size max=100), avant le corps. */
    @Test
    void patchProduct_nameTooLong_returns400() throws Exception {
        String longName = "a".repeat(101);

        mockMvc.perform(patch("/api/users/" + callerId + "/products/" + productId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"" + longName + "\"}"))
                .andExpect(status().isBadRequest());

        verify(productService, never()).updateProduct(any(), any());
    }

    /** BR-PRO-007 : produit inexistant -> 404, service update jamais appelé. */
    @Test
    void patchProduct_productNotFound_returns404() throws Exception {
        User caller = new User(callerId, "Caller", "caller", "pwd", "ROLE_USER", "c@c.com");

        when(callerResolver.currentUser()).thenReturn(Optional.of(caller));
        when(productService.findDomainProductById(productId)).thenReturn(Optional.empty());

        mockMvc.perform(patch("/api/users/" + callerId + "/products/" + productId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"renamed\"}"))
                .andExpect(status().isNotFound());

        verify(productService, never()).updateProduct(any(), any());
    }

    /** BR-PRO-004 : PATCH d'un produit appartenant à un autre user -> 403 (anti-IDOR). */
    @Test
    void patchProduct_productOwnedByAnotherUser_returns403() throws Exception {
        User caller = new User(callerId, "Caller", "caller", "pwd", "ROLE_USER", "c@c.com");
        User realOwner = new User(otherUserId, "Other", "other", "pwd", "ROLE_USER", "o@o.com");
        Product foreignProduct = new Product(productId, "foreign", null, realOwner, List.of());

        when(callerResolver.currentUser()).thenReturn(Optional.of(caller));
        when(productService.findDomainProductById(productId)).thenReturn(Optional.of(foreignProduct));

        mockMvc.perform(patch("/api/users/" + callerId + "/products/" + productId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"renamed\"}"))
                .andExpect(status().isForbidden());

        verify(productService, never()).updateProduct(any(), any());
    }

    /** BR-PRO-007 : DELETE d'un produit possédé -> 204 (No Content) + soft delete (archiveById). */
    @Test
    void deleteProduct_ownProduct_returns204_andArchives() throws Exception {
        User caller = new User(callerId, "Caller", "caller", "pwd", "ROLE_USER", "c@c.com");
        Product ownProduct = new Product(productId, "mine", null, caller, List.of());

        when(callerResolver.currentUser()).thenReturn(Optional.of(caller));
        when(productService.findDomainProductById(productId)).thenReturn(Optional.of(ownProduct));

        mockMvc.perform(delete("/api/users/" + callerId + "/products/" + productId))
                .andExpect(status().isNoContent());

        verify(productService).archiveById(productId);
    }

    // ---------------------------------------------------------------------
    // #711 — liste des archivés + désarchivage (BR-PRO-011). L'ownership de la cible est
    // dans le SQL natif (couvert par ProductRestoreIntegrationTest) ; ici, le contrat du
    // contrôleur : 401/403 avant tout appel service, délégation (productId, userId), 204/404.
    // ---------------------------------------------------------------------

    @Test
    void getArchivedProducts_unauthenticated_returns401() throws Exception {
        when(callerResolver.currentUser()).thenReturn(Optional.empty());

        mockMvc.perform(get("/api/users/" + callerId + "/products/archived"))
                .andExpect(status().isUnauthorized());

        verify(productService, never()).getArchivedProducts(any());
    }

    @Test
    void getArchivedProducts_pathUserDiffersFromCaller_returns403() throws Exception {
        User caller = new User(callerId, "Caller", "caller", "pwd", "ROLE_USER", "c@c.com");
        when(callerResolver.currentUser()).thenReturn(Optional.of(caller));

        mockMvc.perform(get("/api/users/" + otherUserId + "/products/archived"))
                .andExpect(status().isForbidden());

        verify(productService, never()).getArchivedProducts(any());
    }

    @Test
    void getArchivedProducts_own_returns200_withArchivedShape_withoutEventsNorUser() throws Exception {
        User caller = new User(callerId, "Caller", "caller", "s3cr3t", "ROLE_USER", "c@c.com");
        UUID categoryId = UUID.randomUUID();
        Category category = new Category(categoryId, "Travail", "#112233", "desc", callerId);
        Product archived = new Product(productId, "vieux", category, caller, List.of(), true, "#abcdef");

        when(callerResolver.currentUser()).thenReturn(Optional.of(caller));
        when(productService.getArchivedProducts(callerId)).thenReturn(List.of(archived));

        mockMvc.perform(get("/api/users/" + callerId + "/products/archived"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(productId.toString()))
                .andExpect(jsonPath("$[0].name").value("vieux"))
                .andExpect(jsonPath("$[0].color").value("#abcdef"))
                .andExpect(jsonPath("$[0].category.id").value(categoryId.toString()))
                .andExpect(jsonPath("$[0].category.color").value("#112233"))
                .andExpect(jsonPath("$[0].events").doesNotExist())
                .andExpect(jsonPath("$[0].archived").doesNotExist())
                .andExpect(jsonPath("$[0].user").doesNotExist())
                .andExpect(jsonPath("$[0].category.ownerId").doesNotExist());
    }

    @Test
    void restoreProduct_unauthenticated_returns401() throws Exception {
        when(callerResolver.currentUser()).thenReturn(Optional.empty());

        mockMvc.perform(post("/api/users/" + callerId + "/products/" + productId + "/restore"))
                .andExpect(status().isUnauthorized());

        verify(productService, never()).restoreProduct(any(), any());
    }

    @Test
    void restoreProduct_pathUserDiffersFromCaller_returns403_andDoesNotRestore() throws Exception {
        User caller = new User(callerId, "Caller", "caller", "pwd", "ROLE_USER", "c@c.com");
        when(callerResolver.currentUser()).thenReturn(Optional.of(caller));

        mockMvc.perform(post("/api/users/" + otherUserId + "/products/" + productId + "/restore"))
                .andExpect(status().isForbidden());

        verify(productService, never()).restoreProduct(any(), any());
    }

    /** Délégation : l'id du CALLER (== path) est passé au service, qui le lie dans le WHERE natif. */
    @Test
    void restoreProduct_own_returns204_andDelegatesWithCallerId() throws Exception {
        User caller = new User(callerId, "Caller", "caller", "pwd", "ROLE_USER", "c@c.com");
        when(callerResolver.currentUser()).thenReturn(Optional.of(caller));

        mockMvc.perform(post("/api/users/" + callerId + "/products/" + productId + "/restore"))
                .andExpect(status().isNoContent());

        verify(productService).restoreProduct(productId, callerId);
    }

    /** Aucune ligne restaurée (inconnu / non archivé / d'autrui) -> ProductNotFoundException -> 404. */
    @Test
    void restoreProduct_serviceNotFound_returns404() throws Exception {
        MockMvc withAdvice = MockMvcBuilders
                .standaloneSetup(new ProductController(productService, eventService, callerResolver))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
        User caller = new User(callerId, "Caller", "caller", "pwd", "ROLE_USER", "c@c.com");
        when(callerResolver.currentUser()).thenReturn(Optional.of(caller));
        doThrow(new ProductNotFoundException(productId)).when(productService).restoreProduct(productId, callerId);

        withAdvice.perform(post("/api/users/" + callerId + "/products/" + productId + "/restore"))
                .andExpect(status().isNotFound());
    }

    // ---------------------------------------------------------------------
    // Absorb S10 (AP-CAT-03) — ProductResponse DTO : forme JSON préservée
    // {id, name, category:{id,name}, events:[...]} + PAS de fuite du User/owner.
    // ---------------------------------------------------------------------

    /**
     * GET produit possédé : la réponse respecte {@code {id, name, category:{id,name},
     * events:[...]}} ET n'expose NI {@code user}/owner NI le mot de passe du propriétaire
     * (fin de la fuite du domain model produit). La catégorie est réduite à {id, name}.
     */
    @Test
    void getProductById_ownProduct_returnsResponseShape_withoutUserLeak() throws Exception {
        User caller = new User(callerId, "Caller", "caller", "s3cr3t", "ROLE_USER", "c@c.com");
        UUID categoryId = UUID.randomUUID();
        UUID eventId = UUID.randomUUID();
        Category category = new Category(categoryId, "Travail", "#fff", "desc", callerId);
        Event event = new Event(eventId, "Sortie", "single", null, null,
                Boolean.FALSE, null, null, null, productId, Boolean.TRUE);
        Product ownProduct = new Product(productId, "mine", category, caller, List.of(event));

        when(callerResolver.currentUser()).thenReturn(Optional.of(caller));
        when(productService.findDomainProductById(productId)).thenReturn(Optional.of(ownProduct));

        mockMvc.perform(get("/api/users/" + callerId + "/products/" + productId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(productId.toString()))
                .andExpect(jsonPath("$.name").value("mine"))
                .andExpect(jsonPath("$.category.id").value(categoryId.toString()))
                .andExpect(jsonPath("$.category.name").value("Travail"))
                .andExpect(jsonPath("$.events[0].id").value(eventId.toString()))
                .andExpect(jsonPath("$.events[0].title").value("Sortie"))
                // Anti-fuite : aucun objet user/owner, ni PII, ni ownerId de catégorie.
                .andExpect(jsonPath("$.user").doesNotExist())
                .andExpect(jsonPath("$.owner").doesNotExist())
                .andExpect(jsonPath("$.category.ownerId").doesNotExist())
                .andExpect(jsonPath("$.category.description").doesNotExist());
    }

    /**
     * POST création : 201 + même forme {@code {id, name, category:{id,name}, events:[...]}}
     * SANS champ {@code user}/owner exposé.
     */
    @Test
    void createProduct_returns201_withResponseShape_withoutUserLeak() throws Exception {
        User caller = new User(callerId, "Caller", "caller", "s3cr3t", "ROLE_USER", "c@c.com");
        UUID categoryId = UUID.randomUUID();
        Category category = new Category(categoryId, "Travail");
        Product created = new Product(productId, "nouveau", category, caller, List.of());

        when(callerResolver.currentUser()).thenReturn(Optional.of(caller));
        when(productService.createProduct(any(ProductCreateCommand.class))).thenReturn(created);

        mockMvc.perform(post("/api/users/" + callerId + "/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"nouveau\",\"category\":\"" + categoryId
                                + "\",\"userId\":\"" + callerId + "\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(productId.toString()))
                .andExpect(jsonPath("$.name").value("nouveau"))
                .andExpect(jsonPath("$.category.id").value(categoryId.toString()))
                .andExpect(jsonPath("$.category.name").value("Travail"))
                .andExpect(jsonPath("$.events").isArray())
                .andExpect(jsonPath("$.user").doesNotExist())
                .andExpect(jsonPath("$.owner").doesNotExist());
    }

    /**
     * BR-PRO-004 : le propriétaire du chemin écrase celui du corps. Le service reçoit une commande
     * domaine portant le userId du chemin. Le mock rend un produit quelle que soit la surcharge
     * appelée, pour que l'échec porte sur l'assertion et non sur une réponse vide.
     */
    @Test
    void createProduct_pathUserOverridesBodyUserId_serviceReceivesCommandWithPathUser() throws Exception {
        User caller = new User(callerId, "Caller", "caller", "pwd", "ROLE_USER", "c@c.com");
        UUID categoryId = UUID.randomUUID();
        Product created = new Product(productId, "nouveau", new Category(categoryId, "Travail"), caller, List.of());
        ProductService service = org.mockito.Mockito.mock(ProductService.class, invocation ->
                invocation.getMethod().getReturnType() == Product.class ? created : null);
        MockMvc mvc = MockMvcBuilders
                .standaloneSetup(new ProductController(service, eventService, callerResolver))
                .build();
        when(callerResolver.currentUser()).thenReturn(Optional.of(caller));

        mvc.perform(post("/api/users/" + callerId + "/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"nouveau\",\"category\":\"" + categoryId
                                + "\",\"userId\":\"" + otherUserId + "\"}"))
                .andExpect(status().isCreated());

        org.mockito.ArgumentCaptor<ProductCreateCommand> captor =
                org.mockito.ArgumentCaptor.forClass(ProductCreateCommand.class);
        verify(service).createProduct(captor.capture());
        org.assertj.core.api.Assertions.assertThat(captor.getValue().userId()).isEqualTo(callerId);
    }

    // ---------------------------------------------------------------------
    // GET /api/users/{userId}/products/{productId}/events : BR-PRO-008, un produit à soi sans
    // événement rend 200 et une liste vide ; produit inconnu -> 404 ; produit d'autrui -> 403.
    // ---------------------------------------------------------------------

    /** BR-PRO-008 : produit possédé sans événement -> 200 avec une liste vide (le service rend []). */
    @Test
    void getEventsByProductId_ownProductWithoutEvents_returns200WithEmptyList() throws Exception {
        User caller = new User(callerId, "Caller", "caller", "pwd", "ROLE_USER", "c@c.com");
        Product ownProduct = new Product(productId, "mine", null, caller, List.of());

        when(callerResolver.currentUser()).thenReturn(Optional.of(caller));
        when(productService.findDomainProductById(productId)).thenReturn(Optional.of(ownProduct));
        when(eventService.findDomainEventByProductId(productId)).thenReturn(List.of());

        mockMvc.perform(get("/api/users/" + callerId + "/products/" + productId + "/events"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$.length()").value(0));
    }

    /** Produit inconnu -> 404, aucun événement lu. */
    @Test
    void getEventsByProductId_unknownProduct_returns404() throws Exception {
        User caller = new User(callerId, "Caller", "caller", "pwd", "ROLE_USER", "c@c.com");

        when(callerResolver.currentUser()).thenReturn(Optional.of(caller));
        when(productService.findDomainProductById(productId)).thenReturn(Optional.empty());

        mockMvc.perform(get("/api/users/" + callerId + "/products/" + productId + "/events"))
                .andExpect(status().isNotFound());

        verifyNoInteractions(eventService);
    }

    /** BR-PRO-004 : produit d'un autre user -> accès refusé (403, anti-IDOR), aucun événement lu. */
    @Test
    void getEventsByProductId_productOwnedByAnotherUser_isRefused() throws Exception {
        User caller = new User(callerId, "Caller", "caller", "pwd", "ROLE_USER", "c@c.com");
        User realOwner = new User(otherUserId, "Other", "other", "pwd", "ROLE_USER", "o@o.com");
        Product foreignProduct = new Product(productId, "foreign", null, realOwner, List.of());

        when(callerResolver.currentUser()).thenReturn(Optional.of(caller));
        when(productService.findDomainProductById(productId)).thenReturn(Optional.of(foreignProduct));

        mockMvc.perform(get("/api/users/" + callerId + "/products/" + productId + "/events"))
                .andExpect(status().isForbidden());

        verifyNoInteractions(eventService);
    }
}
