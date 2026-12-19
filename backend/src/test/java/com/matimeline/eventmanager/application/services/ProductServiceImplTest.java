package com.matimeline.eventmanager.application.services;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.mockito.ArgumentCaptor;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.matimeline.eventmanager.application.policy.PlanPolicy;
import com.matimeline.eventmanager.domain.exceptions.CategoryNotFoundException;
import com.matimeline.eventmanager.domain.exceptions.EventQuotaExceededException;
import com.matimeline.eventmanager.domain.exceptions.ProductNotFoundException;
import com.matimeline.eventmanager.domain.exceptions.UserNotFoundException;
import com.matimeline.eventmanager.domain.models.Category;
import com.matimeline.eventmanager.domain.models.Event;
import com.matimeline.eventmanager.domain.models.EventCreateCommand;
import com.matimeline.eventmanager.domain.models.Product;
import com.matimeline.eventmanager.domain.models.ProductCreateCommand;
import com.matimeline.eventmanager.domain.models.ProductUpdateCommand;
import com.matimeline.eventmanager.domain.models.User;
import com.matimeline.eventmanager.domain.ports.repositories.CategoryRepository;
import com.matimeline.eventmanager.domain.ports.repositories.EventRepository;
import com.matimeline.eventmanager.domain.ports.repositories.ProductRepository;
import com.matimeline.eventmanager.domain.ports.repositories.UserRepository;

/**
 * #50 (faille cross-tenant category linkage + oracle d'énumération).
 * Une catégorie n'est assignable à un produit (create/update) QUE si elle est possédée
 * par l'appelant OU système (ownerId == null). Une catégorie d'autrui est traitée comme
 * INEXISTANTE -> CategoryNotFoundException (404, anti-énumération : pas de 403 qui
 * confirmerait l'ID).
 */
@ExtendWith(MockitoExtension.class)
class ProductServiceImplTest {

    @Mock
    private ProductRepository productRepository;
    @Mock
    private EventRepository eventRepository;
    @Mock
    private CategoryRepository categoryRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private PlanPolicy planPolicy;

    private ProductServiceImpl service;

    private UUID callerId;
    private UUID otherUserId;
    private UUID categoryId;
    private UUID productId;
    private User caller;

    @BeforeEach
    void setUp() {
        // #88 : politique permissive par défaut (cas existants, R9). Les cas de quota la surchargent.
        lenient().when(planPolicy.canCreateEvent(any(), anyLong())).thenReturn(true);
        service = new ProductServiceImpl(productRepository, eventRepository, categoryRepository, userRepository,
                planPolicy);
        callerId = UUID.randomUUID();
        otherUserId = UUID.randomUUID();
        categoryId = UUID.randomUUID();
        productId = UUID.randomUUID();
        caller = new User(callerId, "Caller", "caller", "pwd", "ROLE_USER", "c@c.com");
    }

    private ProductCreateCommand creationCommand(String color, List<EventCreateCommand> events) {
        return new ProductCreateCommand("Produit", categoryId, callerId, color, events);
    }

    private ProductCreateCommand creationCommand() {
        return creationCommand(null, new ArrayList<>());
    }

    // -------------------------------------------------------------------------
    // createProduct
    // -------------------------------------------------------------------------

    /** Catégorie appartenant à un AUTRE user -> 404 (CategoryNotFoundException), aucun save. */
    @Test
    void createProduct_categoryOwnedByAnotherUser_throwsCategoryNotFound_andDoesNotSave() {
        Category foreignCategory = new Category(categoryId, "Autrui", "#000", "desc", otherUserId);

        when(userRepository.findDomainUserById(callerId)).thenReturn(Optional.of(caller));
        when(categoryRepository.findDomainCategoryById(categoryId)).thenReturn(Optional.of(foreignCategory));

        assertThatThrownBy(() -> service.createProduct(creationCommand()))
                .isInstanceOf(CategoryNotFoundException.class);

        verify(productRepository, never()).save(any());
    }

    /** BR-CAT-005 : catégorie inconnue -> CategoryNotFoundException, aucun save. */
    @Test
    void createProduct_unknownCategory_throwsCategoryNotFound_andDoesNotSave_BR_CAT_005() {
        when(userRepository.findDomainUserById(callerId)).thenReturn(Optional.of(caller));
        when(categoryRepository.findDomainCategoryById(categoryId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.createProduct(creationCommand()))
                .isInstanceOf(CategoryNotFoundException.class);

        verify(productRepository, never()).save(any());
    }

    /** BR-PRO-003 : utilisateur absent -> UserNotFoundException, aucun save. */
    @Test
    void createProduct_unknownUser_throwsUserNotFound_andDoesNotSave_BR_PRO_003() {
        when(userRepository.findDomainUserById(callerId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.createProduct(creationCommand()))
                .isInstanceOf(UserNotFoundException.class);

        verify(productRepository, never()).save(any());
    }

    /** Catégorie système (ownerId == null) -> OK. */
    @Test
    void createProduct_systemCategory_succeeds() {
        Category systemCategory = new Category(categoryId, "Système", "#000", "desc", null);
        Product saved = new Product(productId, "Produit", systemCategory, caller, new ArrayList<>());

        when(userRepository.findDomainUserById(callerId)).thenReturn(Optional.of(caller));
        when(categoryRepository.findDomainCategoryById(categoryId)).thenReturn(Optional.of(systemCategory));
        when(productRepository.save(any(Product.class))).thenReturn(saved);

        Product result = service.createProduct(creationCommand());

        assertThat(result).isNotNull();
        verify(productRepository).save(any(Product.class));
    }

    /** Sa propre catégorie -> OK. */
    @Test
    void createProduct_ownCategory_succeeds() {
        Category ownCategory = new Category(categoryId, "Mienne", "#000", "desc", callerId);
        Product saved = new Product(productId, "Produit", ownCategory, caller, new ArrayList<>());

        when(userRepository.findDomainUserById(callerId)).thenReturn(Optional.of(caller));
        when(categoryRepository.findDomainCategoryById(categoryId)).thenReturn(Optional.of(ownCategory));
        when(productRepository.save(any(Product.class))).thenReturn(saved);

        Product result = service.createProduct(creationCommand());

        assertThat(result).isNotNull();
        verify(productRepository).save(any(Product.class));
    }

    /**
     * #186 (BR-PRO-005) : produit SANS événement autorisé. events == null ne doit PAS
     * lever de NPE -> null traité comme liste vide, produit persisté avec 0 event.
     */
    @Test
    void createProduct_nullEvents_doesNotThrow_savesProductWithNoEvents() {
        Category ownCategory = new Category(categoryId, "Mienne", "#abcdef", "desc", callerId);

        when(userRepository.findDomainUserById(callerId)).thenReturn(Optional.of(caller));
        when(categoryRepository.findDomainCategoryById(categoryId)).thenReturn(Optional.of(ownCategory));
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));

        // BR-PRO-005 : liste nulle tolérée (0 event)
        Product result = service.createProduct(creationCommand(null, null));

        assertThat(result).isNotNull();
        ArgumentCaptor<Product> captor = ArgumentCaptor.forClass(Product.class);
        verify(productRepository).save(captor.capture());
        assertThat(captor.getValue().hasEvents()).isFalse();
    }

    /**
     * #88 (R3) : créer un produit avec des événements ne contourne pas le quota. La politique
     * est interrogée pour le propriétaire du produit et son refus empêche toute la création :
     * ni le produit ni aucun événement n'est enregistré.
     */
    @Test
    void createProduct_withEvents_consultsPlanPolicy() {
        Category ownCategory = new Category(categoryId, "Mienne", "#000", "desc", callerId);
        when(userRepository.findDomainUserById(callerId)).thenReturn(Optional.of(caller));
        when(categoryRepository.findDomainCategoryById(categoryId)).thenReturn(Optional.of(ownCategory));
        // La politique refuse pour cet utilisateur.
        when(planPolicy.canCreateEvent(eq(caller), anyLong())).thenReturn(false);

        List<EventCreateCommand> events = new ArrayList<>();
        for (int i = 0; i < 3; i++) {
            events.add(new EventCreateCommand(
                    "event-" + i, "single", 1, "days", false, null, null, null, null, null));
        }
        ProductCreateCommand request = creationCommand(null, events);

        assertThatThrownBy(() -> service.createProduct(request))
                .isInstanceOf(EventQuotaExceededException.class);

        verify(planPolicy, atLeastOnce()).canCreateEvent(eq(caller), anyLong());
        verify(productRepository, never()).save(any(Product.class));
        verify(eventRepository, never()).save(any(Event.class));
    }

    // -------------------------------------------------------------------------
    // getProductsByUser (#124 filtre SQL user_id / #41 produits sans event visibles)
    // -------------------------------------------------------------------------

    /**
     * #124 : le service délègue à findByUserId (filtre user_id EN SQL) et n'appelle
     * PLUS findAllProducts() (ex-full scan + filtre Java par userId).
     */
    @Test
    void getProductsByUser_delegatesToFindByUserId_notFindAll() {
        when(productRepository.findByUserId(callerId)).thenReturn(new ArrayList<>());

        service.getProductsByUser(callerId);

        verify(productRepository).findByUserId(callerId);
        verify(productRepository, never()).findAllProducts();
    }

    /**
     * #41 : un produit SANS événement (events == []) reste dans la liste — plus de
     * filter(hasEvents) qui l'excluait. Le service renvoie tel quel ce que le repo
     * (déjà filtré par user en SQL) retourne, sans re-filtrer.
     */
    @Test
    void getProductsByUser_returnsProductWithoutEvents() {
        Category ownCategory = new Category(categoryId, "Mienne", "#000", "desc", callerId);
        Product noEvents = new Product(productId, "SansEvent", ownCategory, caller, new ArrayList<>());
        Product withEvents = new Product(UUID.randomUUID(), "AvecEvent", ownCategory, caller, new ArrayList<>());
        withEvents.addEvent(new com.matimeline.eventmanager.domain.models.Event(
                UUID.randomUUID(), "e", "single", null, null, false, null, null, null, withEvents.getId(), false));

        when(productRepository.findByUserId(callerId)).thenReturn(List.of(noEvents, withEvents));

        List<Product> result = service.getProductsByUser(callerId);

        assertThat(result).containsExactly(noEvents, withEvents);
        assertThat(result.get(0).hasEvents()).isFalse();
        assertThat(result.get(0).getEvents()).isEmpty(); // events == [] (pas null)
        assertThat(result.get(1).hasEvents()).isTrue();   // non-régression produit avec events
    }

    // -------------------------------------------------------------------------
    // updateProduct (PATCH categoryId)
    // -------------------------------------------------------------------------

    /** categoryId d'un AUTRE user -> 404, catégorie du produit inchangée, aucun save. */
    @Test
    void updateProduct_categoryOwnedByAnotherUser_throwsCategoryNotFound_andLeavesProductUnchanged() {
        Category currentCategory = new Category(UUID.randomUUID(), "Actuelle", "#000", "desc", callerId);
        Product product = new Product(productId, "Produit", currentCategory, caller, new ArrayList<>());
        Category foreignCategory = new Category(categoryId, "Autrui", "#000", "desc", otherUserId);

        when(productRepository.findDomainProductById(productId)).thenReturn(Optional.of(product));
        when(categoryRepository.findDomainCategoryById(categoryId)).thenReturn(Optional.of(foreignCategory));

        ProductUpdateCommand request = new ProductUpdateCommand(null, categoryId, null, false);

        assertThatThrownBy(() -> service.updateProduct(productId, request))
                .isInstanceOf(CategoryNotFoundException.class);

        assertThat(product.getCategory()).isSameAs(currentCategory);
        verify(productRepository, never()).save(any());
    }

    /** categoryId vers catégorie système -> OK, catégorie réassignée. */
    @Test
    void updateProduct_toSystemCategory_succeeds() {
        Category currentCategory = new Category(UUID.randomUUID(), "Actuelle", "#000", "desc", callerId);
        Product product = new Product(productId, "Produit", currentCategory, caller, new ArrayList<>());
        Category systemCategory = new Category(categoryId, "Système", "#000", "desc", null);

        when(productRepository.findDomainProductById(productId)).thenReturn(Optional.of(product));
        when(categoryRepository.findDomainCategoryById(categoryId)).thenReturn(Optional.of(systemCategory));
        when(productRepository.save(any(Product.class))).thenReturn(product);

        ProductUpdateCommand request = new ProductUpdateCommand(null, categoryId, null, false);

        service.updateProduct(productId, request);

        assertThat(product.getCategory()).isSameAs(systemCategory);
        verify(productRepository).save(product);
    }

    /** categoryId vers sa propre catégorie -> OK, catégorie réassignée. */
    @Test
    void updateProduct_toOwnCategory_succeeds() {
        Category currentCategory = new Category(UUID.randomUUID(), "Actuelle", "#000", "desc", callerId);
        Product product = new Product(productId, "Produit", currentCategory, caller, new ArrayList<>());
        Category ownCategory = new Category(categoryId, "Mienne", "#000", "desc", callerId);

        when(productRepository.findDomainProductById(productId)).thenReturn(Optional.of(product));
        when(categoryRepository.findDomainCategoryById(categoryId)).thenReturn(Optional.of(ownCategory));
        when(productRepository.save(any(Product.class))).thenReturn(product);

        ProductUpdateCommand request = new ProductUpdateCommand(null, categoryId, null, false);

        service.updateProduct(productId, request);

        assertThat(product.getCategory()).isSameAs(ownCategory);
        verify(productRepository).save(product);
    }

    // -------------------------------------------------------------------------
    // #158 — couleur produit (BR-PRO-001/002/009/010, follow-up S11 #61)
    // -------------------------------------------------------------------------

    /** color null à la création -> produit persisté avec color=null (héritage catégorie côté front). */
    @Test
    void createProduct_nullColor_persistsNullColor_inheritsCategory() {
        Category ownCategory = new Category(categoryId, "Mienne", "#abcdef", "desc", callerId);

        when(userRepository.findDomainUserById(callerId)).thenReturn(Optional.of(caller));
        when(categoryRepository.findDomainCategoryById(categoryId)).thenReturn(Optional.of(ownCategory));
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));

        service.createProduct(creationCommand()); // creationCommand() ne pose pas de color

        ArgumentCaptor<Product> captor = ArgumentCaptor.forClass(Product.class);
        verify(productRepository).save(captor.capture());
        assertThat(captor.getValue().getColor()).isNull();
    }

    /** color fournie à la création -> surcharge persistée telle quelle. */
    @Test
    void createProduct_withColor_persistsOverride() {
        Category ownCategory = new Category(categoryId, "Mienne", "#abcdef", "desc", callerId);

        when(userRepository.findDomainUserById(callerId)).thenReturn(Optional.of(caller));
        when(categoryRepository.findDomainCategoryById(categoryId)).thenReturn(Optional.of(ownCategory));
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));

        service.createProduct(creationCommand("#123456", new ArrayList<>()));

        ArgumentCaptor<Product> captor = ArgumentCaptor.forClass(Product.class);
        verify(productRepository).save(captor.capture());
        assertThat(captor.getValue().getColor()).isEqualTo("#123456");
    }

    /** PATCH color non-null -> pose la surcharge sur l'entité chargée. */
    @Test
    void updateProduct_withColor_setsOverride() {
        Category currentCategory = new Category(UUID.randomUUID(), "Actuelle", "#000000", "desc", callerId);
        Product product = new Product(productId, "Produit", currentCategory, caller, new ArrayList<>());

        when(productRepository.findDomainProductById(productId)).thenReturn(Optional.of(product));
        when(productRepository.save(any(Product.class))).thenReturn(product);

        ProductUpdateCommand request = new ProductUpdateCommand(null, null, "#ff8800", false);

        service.updateProduct(productId, request);

        assertThat(product.getColor()).isEqualTo("#ff8800");
        verify(productRepository).save(product);
    }

    /** PATCH clearColor=true -> réinitialise la surcharge (color -> null, ré-héritage). */
    @Test
    void updateProduct_clearColor_resetsToInherit() {
        Category currentCategory = new Category(UUID.randomUUID(), "Actuelle", "#000000", "desc", callerId);
        Product product = new Product(productId, "Produit", currentCategory, caller, new ArrayList<>());
        product.setColor("#ff8800"); // surcharge existante

        when(productRepository.findDomainProductById(productId)).thenReturn(Optional.of(product));
        when(productRepository.save(any(Product.class))).thenReturn(product);

        ProductUpdateCommand request = new ProductUpdateCommand(null, null, null, true);

        service.updateProduct(productId, request);

        assertThat(product.getColor()).isNull();
        verify(productRepository).save(product);
    }

    /** PATCH sans color ni clearColor -> couleur inchangée. */
    @Test
    void updateProduct_colorAbsent_leavesColorUnchanged() {
        Category currentCategory = new Category(UUID.randomUUID(), "Actuelle", "#000000", "desc", callerId);
        Product product = new Product(productId, "Produit", currentCategory, caller, new ArrayList<>());
        product.setColor("#ff8800");

        when(productRepository.findDomainProductById(productId)).thenReturn(Optional.of(product));
        when(productRepository.save(any(Product.class))).thenReturn(product);

        ProductUpdateCommand request = new ProductUpdateCommand("Renommé", null, null, false);

        service.updateProduct(productId, request);

        assertThat(product.getColor()).isEqualTo("#ff8800");
        verify(productRepository).save(product);
    }

    /** clearColor=true prime sur un color fourni simultanément (reset). */
    @Test
    void updateProduct_clearColorWinsOverProvidedColor() {
        Category currentCategory = new Category(UUID.randomUUID(), "Actuelle", "#000000", "desc", callerId);
        Product product = new Product(productId, "Produit", currentCategory, caller, new ArrayList<>());
        product.setColor("#ff8800");

        when(productRepository.findDomainProductById(productId)).thenReturn(Optional.of(product));
        when(productRepository.save(any(Product.class))).thenReturn(product);

        ProductUpdateCommand request = new ProductUpdateCommand(null, null, "#123456", true);

        service.updateProduct(productId, request);

        assertThat(product.getColor()).isNull();
        verify(productRepository).save(product);
    }

    // -------------------------------------------------------------------------
    // #711 — désarchivage (BR-PRO-011) : la ligne modifiée par l'UPDATE natif décide.
    // -------------------------------------------------------------------------

    @Test
    void restoreProduct_oneRowRestored_passesProductAndCallerIds() {
        when(productRepository.restoreArchivedByIdAndUserId(productId, callerId)).thenReturn(1);

        service.restoreProduct(productId, callerId);

        verify(productRepository).restoreArchivedByIdAndUserId(productId, callerId);
        verify(productRepository, never()).save(any(Product.class));
    }

    /** 0 ligne = inconnu, non archivé ou produit d'autrui : même exception (404 uniforme). */
    @Test
    void restoreProduct_noRowRestored_throwsProductNotFound() {
        when(productRepository.restoreArchivedByIdAndUserId(productId, callerId)).thenReturn(0);

        assertThatThrownBy(() -> service.restoreProduct(productId, callerId))
                .isInstanceOf(ProductNotFoundException.class);
    }

    @Test
    void getArchivedProducts_delegatesToNativeUserScopedQuery() {
        Product archived = new Product(productId, "Archivé", null, caller, new ArrayList<>(), true, null);
        when(productRepository.findArchivedByUserId(callerId)).thenReturn(List.of(archived));

        assertThat(service.getArchivedProducts(callerId)).containsExactly(archived);
    }
}
