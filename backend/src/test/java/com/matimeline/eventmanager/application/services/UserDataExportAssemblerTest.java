package com.matimeline.eventmanager.application.services;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.atLeast;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.IntStream;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.DisplayName;

import com.matimeline.eventmanager.domain.models.Category;
import com.matimeline.eventmanager.domain.models.Product;
import com.matimeline.eventmanager.domain.models.User;
import com.matimeline.eventmanager.domain.models.export.UserDataExport;
import com.matimeline.eventmanager.domain.ports.repositories.CategoryRepository;
import com.matimeline.eventmanager.domain.ports.repositories.ProductRepository;
import com.matimeline.eventmanager.domain.ports.repositories.UserRepository;

/**
 * #266 (R3) — l'assembleur lit les produits par lots paginés et les rend tous.
 */
class UserDataExportAssemblerTest {

    @Test
    @DisplayName("T5 reads products in batches and returns all of them")
    void assemble_readsProductsInBatches_andReturnsAll() {
        UUID ownerId = UUID.randomUUID();
        UserRepository userRepository = mock(UserRepository.class);
        ProductRepository productRepository = mock(ProductRepository.class);
        CategoryRepository categoryRepository = mock(CategoryRepository.class);
        Clock clock = Clock.fixed(Instant.parse("2026-12-11T10:00:00Z"), ZoneOffset.UTC);

        User user = new User(ownerId, "Alice", "alice", "$2a$10$hash", "ROLE_USER", "alice@example.test");
        Category category = new Category(UUID.randomUUID(), "Travail", "#ff0000", "Pro", ownerId);
        // Plus d'un lot : 2 lots pleins + un lot partiel.
        int total = 2 * UserDataExportAssembler.PRODUCT_BATCH_SIZE + 3;
        List<Product> all = IntStream.range(0, total)
                .mapToObj(i -> new Product(UUID.randomUUID(), "Produit " + i, category, user, new ArrayList<>()))
                .toList();

        when(userRepository.findDomainUserById(ownerId)).thenReturn(Optional.of(user));
        when(categoryRepository.findByOwnerIdOrSystem(ownerId)).thenReturn(List.of(category));
        // Dépôt paginé : page base 0, taille demandée respectée.
        when(productRepository.findByUserId(eq(ownerId), anyInt(), anyInt())).thenAnswer(inv -> {
            int page = inv.getArgument(1);
            int size = inv.getArgument(2);
            int from = Math.min(page * size, all.size());
            int to = Math.min(from + size, all.size());
            return all.subList(from, to);
        });

        UserDataExport export = new UserDataExportAssembler(userRepository, productRepository,
                categoryRepository, clock).assemble(ownerId);

        assertEquals(total, export.products().size(), "tous les produits sont exportés");
        assertEquals(all.stream().map(Product::getId).toList(),
                export.products().stream().map(UserDataExport.ExportedProduct::id).toList(),
                "même ordre, aucun doublon ni perte entre les lots");
        verify(productRepository, atLeast(3)).findByUserId(eq(ownerId), anyInt(),
                eq(UserDataExportAssembler.PRODUCT_BATCH_SIZE));
        verify(productRepository, never()).findByUserId(ownerId);
    }
}
