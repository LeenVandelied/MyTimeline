package com.matimeline.eventmanager.infrastructure.adapters.controllers;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import jakarta.servlet.http.Cookie;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.matimeline.eventmanager.domain.exceptions.CategoryInUseException;
import com.matimeline.eventmanager.domain.exceptions.CategoryNameConflictException;
import com.matimeline.eventmanager.domain.exceptions.CategoryReassignTargetInvalidException;
import com.matimeline.eventmanager.domain.models.Category;
import com.matimeline.eventmanager.domain.models.CategoryProductCounts;
import com.matimeline.eventmanager.domain.models.User;
import com.matimeline.eventmanager.domain.ports.services.CategoryService;
import com.matimeline.eventmanager.infrastructure.security.CallerResolver;

/**
 * Issue #52 — CRUD catégorie + ownership (ADR-002).
 * Montage standalone MockMvc + GlobalExceptionHandler (comme les autres tests de
 * contrôleur du repo), pour que @Valid -> 400 et les exceptions métier -> 409.
 *
 * Couvre : POST 400/409 ; PATCH 200/400/404/409/403 ; DELETE 204/409/403 + réassignation.
 */
@ExtendWith(MockitoExtension.class)
class CategoryControllerTest {

    @Mock private CategoryService categoryService;
    @Mock private CallerResolver callerResolver;

    private MockMvc mockMvc;

    private static final String TOKEN = "caller-token";
    private UUID callerId;
    private User caller;

    @BeforeEach
    void setUp() {
        CategoryController controller = new CategoryController(categoryService, callerResolver);
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        callerId = UUID.randomUUID();
        caller = new User(callerId, "Caller", "caller", "pwd", "ROLE_USER", "c@c.com");
    }

    // #93 : identité résolue via CallerResolver (SecurityContext), plus via le cookie brut.
    // Les tests noJwt n'appellent pas stubCaller() -> currentUser() renvoie Optional.empty()
    // par défaut (Mockito) -> 401, préservant le contrat.
    private void stubCaller() {
        when(callerResolver.currentUser()).thenReturn(Optional.of(caller));
    }

    private Category owned(UUID id, String name) {
        return new Category(id, name, null, null, callerId);
    }

    // ---------------- POST ----------------

    @Test
    void createCategory_emptyName_returns400() throws Exception {
        // @Valid @NotBlank échoue avant le corps -> pas de stub JWT (sinon UnnecessaryStubbing).
        mockMvc.perform(post("/api/categories")
                        .cookie(new Cookie("jwt", TOKEN))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"\"}"))
                .andExpect(status().isBadRequest());

        verify(categoryService, never())
                .createCategory(any(), any(), any(), any());
    }

    @Test
    void createCategory_valid_returns201() throws Exception {
        stubCaller();
        UUID newId = UUID.randomUUID();
        when(categoryService.createCategory(eq("Travail"), isNull(), isNull(), eq(callerId)))
                .thenReturn(owned(newId, "Travail"));

        mockMvc.perform(post("/api/categories")
                        .cookie(new Cookie("jwt", TOKEN))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Travail\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Travail"))
                // FIX review #153 : ownerId n'est PLUS exposé ; un booléen system dérivé le remplace.
                .andExpect(jsonPath("$.ownerId").doesNotExist())
                .andExpect(jsonPath("$.system").value(false));
    }

    @Test
    void createCategory_duplicateNameForUser_returns409_withNameConflictCode() throws Exception {
        stubCaller();
        when(categoryService.createCategory(eq("Travail"), isNull(), isNull(), eq(callerId)))
                .thenThrow(new CategoryNameConflictException("Travail"));

        mockMvc.perform(post("/api/categories")
                        .cookie(new Cookie("jwt", TOKEN))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Travail\"}"))
                .andExpect(status().isConflict())
                // #692 : code stable propre à la cause, texte humain en `message`.
                .andExpect(jsonPath("$.error").value("category_name_conflict"))
                .andExpect(jsonPath("$.message").value("category name already used"));
    }

    // ---------------- GET (scoping cross-tenant, FIX review #153) ----------------

    @Test
    void getAllCategories_noJwt_returns401() throws Exception {
        mockMvc.perform(get("/api/categories"))
                .andExpect(status().isUnauthorized());

        verify(categoryService, never()).getCategoriesForOwner(any());
    }

    @Test
    void getAllCategories_returnsOnlyOwnAndSystem_notOtherUsers() throws Exception {
        stubCaller();
        UUID sysId = UUID.randomUUID();
        // Le service scopé ne renvoie QUE le caller + système ; le contrôleur délègue
        // le filtre au service (getCategoriesForOwner) et sérialise system sans ownerId.
        when(categoryService.getCategoriesForOwner(callerId)).thenReturn(List.of(
                owned(UUID.randomUUID(), "Mine"),
                new Category(sysId, "Système", null, null, null)));
        // #695 : le listing joint les compteurs — stub neutre ici, le contrat des
        // compteurs est vérifié par les deux tests dédiés plus bas.
        when(categoryService.getProductCountsForOwner(callerId)).thenReturn(Map.of());

        mockMvc.perform(get("/api/categories").cookie(new Cookie("jwt", TOKEN)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].name").value("Mine"))
                .andExpect(jsonPath("$[0].system").value(false))
                .andExpect(jsonPath("$[0].ownerId").doesNotExist())
                .andExpect(jsonPath("$[1].name").value("Système"))
                .andExpect(jsonPath("$[1].system").value(true))
                .andExpect(jsonPath("$[1].ownerId").doesNotExist());

        verify(categoryService).getCategoriesForOwner(callerId);
    }

    /**
     * #695 — le listing expose `productCount` / `archivedProductCount` DU CALLER, actifs et
     * archivés SÉPARÉS. Le cas qui motive l'issue est la 2e catégorie : 0 actif, 1 archivé —
     * la carte doit pouvoir dire « 1 archivé » au lieu de « aucun produit ». La 3e catégorie
     * est absente de la map de compteurs (aucun produit) et retombe sur 0/0, pas sur une
     * absence de champ : le front distingue « pas de produit » de « route sans compteur ».
     */
    @Test
    void getAllCategories_exposesActiveAndArchivedProductCounts() throws Exception {
        stubCaller();
        UUID mixedId = UUID.randomUUID();
        UUID archivedOnlyId = UUID.randomUUID();
        UUID emptyId = UUID.randomUUID();
        when(categoryService.getCategoriesForOwner(callerId)).thenReturn(List.of(
                owned(mixedId, "Mixte"),
                owned(archivedOnlyId, "Archivés seulement"),
                owned(emptyId, "Vide")));
        when(categoryService.getProductCountsForOwner(callerId)).thenReturn(Map.of(
                mixedId, new CategoryProductCounts(2L, 1L),
                archivedOnlyId, new CategoryProductCounts(0L, 1L)));

        mockMvc.perform(get("/api/categories").cookie(new Cookie("jwt", TOKEN)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].productCount").value(2))
                .andExpect(jsonPath("$[0].archivedProductCount").value(1))
                .andExpect(jsonPath("$[1].productCount").value(0))
                .andExpect(jsonPath("$[1].archivedProductCount").value(1))
                .andExpect(jsonPath("$[2].productCount").value(0))
                .andExpect(jsonPath("$[2].archivedProductCount").value(0));

        verify(categoryService).getProductCountsForOwner(callerId);
    }

    /**
     * #695 — hors listing, les compteurs sont ABSENTS du JSON (et pas à 0) : POST/GET{id}/
     * PATCH n'ont pas de quoi les calculer, et un 0 s'y lirait comme « catégorie vide ».
     * C'est ce qui justifie le `.optional()` côté Zod ; si le champ apparaissait ici à 0,
     * la carte pourrait se peindre sur une réponse de PATCH et retomber dans le bug #695.
     */
    @Test
    void createCategory_omitsProductCounts() throws Exception {
        stubCaller();
        UUID created = UUID.randomUUID();
        when(categoryService.createCategory(eq("Neuve"), any(), any(), eq(callerId)))
                .thenReturn(owned(created, "Neuve"));

        mockMvc.perform(post("/api/categories")
                        .cookie(new Cookie("jwt", TOKEN))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Neuve\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Neuve"))
                .andExpect(jsonPath("$.productCount").doesNotExist())
                .andExpect(jsonPath("$.archivedProductCount").doesNotExist());
    }

    @Test
    void getCategoryById_noJwt_returns401() throws Exception {
        mockMvc.perform(get("/api/categories/" + UUID.randomUUID()))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void getCategoryById_own_returns200() throws Exception {
        stubCaller();
        UUID id = UUID.randomUUID();
        when(categoryService.getCategoryById(id)).thenReturn(Optional.of(owned(id, "Mine")));

        mockMvc.perform(get("/api/categories/" + id).cookie(new Cookie("jwt", TOKEN)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Mine"))
                .andExpect(jsonPath("$.system").value(false))
                .andExpect(jsonPath("$.ownerId").doesNotExist());
    }

    @Test
    void getCategoryById_system_returns200() throws Exception {
        stubCaller();
        UUID id = UUID.randomUUID();
        when(categoryService.getCategoryById(id))
                .thenReturn(Optional.of(new Category(id, "Système", null, null, null)));

        mockMvc.perform(get("/api/categories/" + id).cookie(new Cookie("jwt", TOKEN)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.system").value(true))
                .andExpect(jsonPath("$.ownerId").doesNotExist());
    }

    @Test
    void getCategoryById_ownedByAnotherUser_returns404() throws Exception {
        stubCaller();
        UUID id = UUID.randomUUID();
        // Catégorie d'un AUTRE user : ni possédée ni système -> 404 (anti fuite + anti-énumération).
        when(categoryService.getCategoryById(id))
                .thenReturn(Optional.of(new Category(id, "Foreign", null, null, UUID.randomUUID())));

        mockMvc.perform(get("/api/categories/" + id).cookie(new Cookie("jwt", TOKEN)))
                .andExpect(status().isNotFound());
    }

    @Test
    void getCategoryById_unknown_returns404() throws Exception {
        stubCaller();
        UUID id = UUID.randomUUID();
        when(categoryService.getCategoryById(id)).thenReturn(Optional.empty());

        mockMvc.perform(get("/api/categories/" + id).cookie(new Cookie("jwt", TOKEN)))
                .andExpect(status().isNotFound());
    }

    // ---------------- PATCH ----------------

    // BR-CAT-006 : la modification de catégorie est tenue par PATCH /api/categories/{id}.
    @Test
    void patchCategory_ownValid_returns200() throws Exception {
        stubCaller();
        UUID id = UUID.randomUUID();
        when(categoryService.getCategoryById(id)).thenReturn(Optional.of(owned(id, "old")));
        when(categoryService.updateCategory(eq(id), eq("new"), eq("#fff"), isNull()))
                .thenReturn(new Category(id, "new", "#fff", null, callerId));

        mockMvc.perform(patch("/api/categories/" + id)
                        .cookie(new Cookie("jwt", TOKEN))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"new\",\"color\":\"#fff\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("new"))
                .andExpect(jsonPath("$.color").value("#fff"));
    }

    @Test
    void patchCategory_emptyName_returns400() throws Exception {
        UUID id = UUID.randomUUID();
        mockMvc.perform(patch("/api/categories/" + id)
                        .cookie(new Cookie("jwt", TOKEN))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"\"}"))
                .andExpect(status().isBadRequest());

        verify(categoryService, never()).updateCategory(any(), any(), any(), any());
    }

    @Test
    void patchCategory_notFound_returns404() throws Exception {
        stubCaller();
        UUID id = UUID.randomUUID();
        when(categoryService.getCategoryById(id)).thenReturn(Optional.empty());

        mockMvc.perform(patch("/api/categories/" + id)
                        .cookie(new Cookie("jwt", TOKEN))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"new\"}"))
                .andExpect(status().isNotFound());

        verify(categoryService, never()).updateCategory(any(), any(), any(), any());
    }

    @Test
    void patchCategory_ownedByAnotherUser_returns403() throws Exception {
        stubCaller();
        UUID id = UUID.randomUUID();
        Category foreign = new Category(id, "x", null, null, UUID.randomUUID());
        when(categoryService.getCategoryById(id)).thenReturn(Optional.of(foreign));

        mockMvc.perform(patch("/api/categories/" + id)
                        .cookie(new Cookie("jwt", TOKEN))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"new\"}"))
                .andExpect(status().isForbidden());

        verify(categoryService, never()).updateCategory(any(), any(), any(), any());
    }

    @Test
    void patchCategory_systemCategoryNullOwner_returns403() throws Exception {
        stubCaller();
        UUID id = UUID.randomUUID();
        Category system = new Category(id, "Système", null, null, null);
        when(categoryService.getCategoryById(id)).thenReturn(Optional.of(system));

        mockMvc.perform(patch("/api/categories/" + id)
                        .cookie(new Cookie("jwt", TOKEN))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"new\"}"))
                .andExpect(status().isForbidden());

        verify(categoryService, never()).updateCategory(any(), any(), any(), any());
    }

    @Test
    void patchCategory_duplicateName_returns409_withNameConflictCode() throws Exception {
        stubCaller();
        UUID id = UUID.randomUUID();
        when(categoryService.getCategoryById(id)).thenReturn(Optional.of(owned(id, "old")));
        when(categoryService.updateCategory(eq(id), eq("dup"), isNull(), isNull()))
                .thenThrow(new CategoryNameConflictException("dup"));

        mockMvc.perform(patch("/api/categories/" + id)
                        .cookie(new Cookie("jwt", TOKEN))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"dup\"}"))
                .andExpect(status().isConflict())
                // #692 : code stable propre à la cause, texte humain en `message`.
                .andExpect(jsonPath("$.error").value("category_name_conflict"))
                .andExpect(jsonPath("$.message").value("category name already used"));
    }

    // ---------------- DELETE ----------------

    @Test
    void deleteCategory_ownNoProducts_returns204() throws Exception {
        stubCaller();
        UUID id = UUID.randomUUID();
        when(categoryService.getCategoryById(id)).thenReturn(Optional.of(owned(id, "c")));

        mockMvc.perform(delete("/api/categories/" + id)
                        .cookie(new Cookie("jwt", TOKEN)))
                .andExpect(status().isNoContent());

        verify(categoryService).deleteCategory(id, null);
    }

    @Test
    void deleteCategory_referencedWithoutReassign_returns409_withCategoryInUseCode() throws Exception {
        stubCaller();
        UUID id = UUID.randomUUID();
        when(categoryService.getCategoryById(id)).thenReturn(Optional.of(owned(id, "c")));
        doThrow(new CategoryInUseException(3))
                .when(categoryService).deleteCategory(id, null);

        mockMvc.perform(delete("/api/categories/" + id)
                        .cookie(new Cookie("jwt", TOKEN)))
                .andExpect(status().isConflict())
                // #692 : code stable propre à la cause, message métier dynamique en `message`.
                .andExpect(jsonPath("$.error").value("category_in_use"))
                .andExpect(jsonPath("$.message")
                        .value("La catégorie est utilisée par 3 produits. Fournissez reassignToCategoryId."));
    }

    @Test
    void deleteCategory_withReassign_returns204_andReassigns() throws Exception {
        stubCaller();
        UUID id = UUID.randomUUID();
        UUID targetId = UUID.randomUUID();
        when(categoryService.getCategoryById(id)).thenReturn(Optional.of(owned(id, "src")));
        when(categoryService.getCategoryById(targetId)).thenReturn(Optional.of(owned(targetId, "dst")));

        mockMvc.perform(delete("/api/categories/" + id + "?reassignToCategoryId=" + targetId)
                        .cookie(new Cookie("jwt", TOKEN)))
                .andExpect(status().isNoContent());

        verify(categoryService).deleteCategory(id, targetId);
    }

    /**
     * FIX review #153 : DELETE avec reassignToCategoryId == id (cible == source) -> 409
     * avec un message DÉDIÉ (CategoryReassignTargetInvalidException), plus le message
     * trompeur « fournissez reassignToCategoryId ». On vérifie le contrat HTTP end-to-end.
     */
    @Test
    void deleteCategory_reassignToSelf_returns409_withReassignTargetInvalidCode() throws Exception {
        stubCaller();
        UUID id = UUID.randomUUID();
        when(categoryService.getCategoryById(id)).thenReturn(Optional.of(owned(id, "src")));
        doThrow(new CategoryReassignTargetInvalidException())
                .when(categoryService).deleteCategory(id, id);

        mockMvc.perform(delete("/api/categories/" + id + "?reassignToCategoryId=" + id)
                        .cookie(new Cookie("jwt", TOKEN)))
                .andExpect(status().isConflict())
                // #692 : code stable propre à la cause, message dédié en `message`.
                .andExpect(jsonPath("$.error").value("category_reassign_target_invalid"))
                .andExpect(jsonPath("$.message")
                        .value("The reassignment target category cannot be the category being deleted."));
    }

    @Test
    void deleteCategory_reassignTargetOwnedByAnotherUser_returns403() throws Exception {
        stubCaller();
        UUID id = UUID.randomUUID();
        UUID targetId = UUID.randomUUID();
        when(categoryService.getCategoryById(id)).thenReturn(Optional.of(owned(id, "src")));
        when(categoryService.getCategoryById(targetId))
                .thenReturn(Optional.of(new Category(targetId, "dst", null, null, UUID.randomUUID())));

        mockMvc.perform(delete("/api/categories/" + id + "?reassignToCategoryId=" + targetId)
                        .cookie(new Cookie("jwt", TOKEN)))
                .andExpect(status().isForbidden());

        verify(categoryService, never()).deleteCategory(any(), any());
    }

    @Test
    void deleteCategory_ownedByAnotherUser_returns403() throws Exception {
        stubCaller();
        UUID id = UUID.randomUUID();
        when(categoryService.getCategoryById(id))
                .thenReturn(Optional.of(new Category(id, "c", null, null, UUID.randomUUID())));

        mockMvc.perform(delete("/api/categories/" + id)
                        .cookie(new Cookie("jwt", TOKEN)))
                .andExpect(status().isForbidden());

        verify(categoryService, never()).deleteCategory(any(), any());
    }
}
