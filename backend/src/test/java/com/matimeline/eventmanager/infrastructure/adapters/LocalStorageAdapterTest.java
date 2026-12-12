package com.matimeline.eventmanager.infrastructure.adapters;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.List;
import java.util.Random;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

/**
 * Issue #75 — adapter de stockage LOCAL PRIVÉ. Round-trip store/load/delete sur un
 * répertoire temporaire réel + garde-fous anti path-traversal (référence opaque).
 */
class LocalStorageAdapterTest {

    @TempDir
    Path tempDir;

    private LocalStorageAdapter adapter;

    @BeforeEach
    void setUp() {
        adapter = new LocalStorageAdapter(tempDir.toString());
    }

    @Test
    void store_thenLoad_roundTrips() {
        byte[] content = {1, 2, 3, 4, 5};

        String ref = adapter.store(content, "jpg");

        assertTrue(ref.endsWith(".jpg"), "extension conservée");
        assertFalse(ref.contains("/") || ref.contains("\\"), "référence sans séparateur");
        Optional<byte[]> loaded = adapter.load(ref);
        assertTrue(loaded.isPresent());
        assertArrayEquals(content, loaded.get());
    }

    @Test
    void load_unknownReference_returnsEmpty() {
        assertTrue(adapter.load("does-not-exist.png").isEmpty());
    }

    @Test
    void delete_removesFile_andIsIdempotent() {
        String ref = adapter.store(new byte[] {9}, "png");
        assertTrue(adapter.load(ref).isPresent());

        adapter.delete(ref);
        assertTrue(adapter.load(ref).isEmpty());
        adapter.delete(ref); // 2e appel : no-op, aucune exception
    }

    @Test
    void store_rejectsInvalidExtension() {
        // Le service ne passe que jpg/png/webp ; défense en profondeur ici.
        assertThrows(IllegalArgumentException.class,
                () -> adapter.store(new byte[] {1}, "../etc"));
    }

    @Test
    void load_rejectsPathTraversalReference() {
        assertThrows(IllegalArgumentException.class,
                () -> adapter.load("../../etc/passwd"));
    }

    @Test
    void delete_rejectsPathTraversalReference() {
        assertThrows(IllegalArgumentException.class,
                () -> adapter.delete("../secret"));
    }

    // ---- #266 : écriture par flux ----

    @Test
    @DisplayName("T1 stores content from a stream without requiring a full byte array")
    void storeStreaming_writesLargeContentCompletely() throws Exception {
        int chunkSize = 8 * 1024;
        int chunks = 640; // ~5 Mo, écrits morceau par morceau (jamais un tableau complet)
        MessageDigest expected = MessageDigest.getInstance("SHA-256");
        Random random = new Random(266);

        String ref = adapter.storeStreaming(out -> {
            byte[] chunk = new byte[chunkSize];
            for (int i = 0; i < chunks; i++) {
                random.nextBytes(chunk);
                expected.update(chunk);
                out.write(chunk);
                if (i == chunks / 2) {
                    // Écriture progressive : à mi-parcours, un fichier non vide existe déjà sur disque.
                    out.flush();
                    try (var files = Files.list(tempDir)) {
                        List<Path> present = files.toList();
                        assertEquals(1, present.size(), "un fichier en cours d'écriture dans le stockage");
                        assertTrue(Files.size(present.get(0)) > 0, "taille non nulle avant la fin de l'écriture");
                    }
                }
            }
        }, "zip");

        assertTrue(ref.endsWith(".zip"), "extension conservée");
        assertFalse(ref.contains("/") || ref.contains("\\"), "référence sans séparateur");
        Path stored = tempDir.resolve(ref);
        assertTrue(Files.exists(stored), "fichier présent");
        assertEquals((long) chunkSize * chunks, Files.size(stored), "taille complète");
        MessageDigest actual = MessageDigest.getInstance("SHA-256");
        try (var in = Files.newInputStream(stored)) {
            byte[] buffer = new byte[chunkSize];
            int read;
            while ((read = in.read(buffer)) != -1) {
                actual.update(buffer, 0, read);
            }
        }
        assertEquals(HexFormat.of().formatHex(expected.digest()),
                HexFormat.of().formatHex(actual.digest()), "empreinte identique");
    }
}
