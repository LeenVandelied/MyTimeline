package com.matimeline.eventmanager.application.services;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.same;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;
import java.util.stream.IntStream;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import com.matimeline.eventmanager.domain.models.export.ExportFormat;
import com.matimeline.eventmanager.domain.models.export.ExportJob;
import com.matimeline.eventmanager.domain.models.export.ExportJobStatus;
import com.matimeline.eventmanager.domain.models.export.UserDataExport;
import com.matimeline.eventmanager.domain.models.export.UserDataExport.ExportedEvent;
import com.matimeline.eventmanager.domain.models.export.UserDataExport.ExportedProduct;
import com.matimeline.eventmanager.domain.models.export.UserDataExport.ExportedProfile;
import com.matimeline.eventmanager.domain.ports.repositories.ExportJobRepository;
import com.matimeline.eventmanager.domain.ports.services.StoragePort;
import com.matimeline.eventmanager.infrastructure.adapters.LocalStorageAdapter;

/**
 * #266 (ADR-003, dette d'échelle) — worker d'export asynchrone : écriture par flux, plafond de
 * volume borné, aucun fichier partiel après un échec en cours d'écriture.
 */
class AsyncExportRunnerTest {

    private static final String OWNER_EMAIL = "owner.secret@example.test";
    private static final String OWNER_NAME = "Ownerella Secretson";

    @TempDir
    Path tempDir;

    private ExportJobRepository jobRepository;
    private UserDataExportAssembler assembler;
    private ExportRendererRegistry registry;
    private Clock clock;

    /** État du job à chaque appel de {@code jobRepository.save} (l'objet est mutable). */
    private record Saved(ExportJobStatus status, String storageRef, String errorCode) {
    }

    private final List<Saved> saved = new ArrayList<>();

    private UUID jobId;
    private UUID ownerId;
    private ExportJob job;

    @BeforeEach
    void setUp() {
        jobRepository = mock(ExportJobRepository.class);
        assembler = mock(UserDataExportAssembler.class);
        registry = mock(ExportRendererRegistry.class);
        clock = Clock.fixed(Instant.parse("2026-12-11T10:00:00Z"), ZoneOffset.UTC);

        jobId = UUID.randomUUID();
        ownerId = UUID.randomUUID();
        job = new ExportJob(jobId, ownerId, ExportFormat.ZIP, ExportJobStatus.PENDING,
                null, null, LocalDateTime.of(2026, 12, 11, 10, 0), null, null);
        when(jobRepository.findDomainById(jobId)).thenReturn(Optional.of(job));
        saved.clear();
        when(jobRepository.save(any(ExportJob.class))).thenAnswer(inv -> {
            ExportJob j = inv.getArgument(0);
            saved.add(new Saved(j.getStatus(), j.getStorageRef(), j.getErrorCode()));
            return j;
        });
    }

    private AsyncExportRunner runner(StoragePort storage, long maxEvents) {
        return new AsyncExportRunner(jobRepository, assembler, registry, storage, clock, maxEvents);
    }

    /** Snapshot avec {@code eventCount} événements répartis dans un seul produit. */
    private UserDataExport dataWithEvents(int eventCount) {
        List<ExportedEvent> events = IntStream.range(0, eventCount)
                .mapToObj(i -> new ExportedEvent(UUID.randomUUID(), "Événement " + i, "single", 1, "days",
                        false, null, null, LocalDate.of(2026, 7, 1), LocalDate.of(2026, 7, 2), false, "#00ff00"))
                .toList();
        ExportedProduct product = new ExportedProduct(UUID.randomUUID(), "Projet", "#0000ff",
                UUID.randomUUID(), "Travail", events);
        ExportedProfile profile = new ExportedProfile(ownerId, "owner", OWNER_NAME, OWNER_EMAIL,
                "ROLE_USER", false, null);
        return new UserDataExport(profile, List.of(), List.of(product), LocalDateTime.of(2026, 12, 11, 10, 0));
    }

    @Test
    @DisplayName("T2 async zip export is written through the streaming storage path")
    void zipExport_isWrittenThroughStreamingPath() throws IOException {
        StoragePort storage = mock(StoragePort.class);
        UserDataExport data = dataWithEvents(2);
        when(assembler.assemble(ownerId)).thenReturn(data);
        AtomicReference<OutputStream> storageStream = new AtomicReference<>();
        when(storage.storeStreaming(any(StoragePort.ContentWriter.class), eq("zip"))).thenAnswer(inv -> {
            StoragePort.ContentWriter writer = inv.getArgument(0);
            storageStream.set(new ByteArrayOutputStream());
            writer.writeTo(storageStream.get());
            return "stored-ref.zip";
        });

        runner(storage, 100_000).run(jobId);

        verify(storage).storeStreaming(any(StoragePort.ContentWriter.class), eq("zip"));
        // Le rendu écrit dans le flux fourni par le stockage, pas dans un autre.
        verify(registry).renderTo(eq(ExportFormat.ZIP), eq(data), same(storageStream.get()));
        verify(storage, never()).store(any(byte[].class), anyString());
        assertEquals(ExportJobStatus.COMPLETED, job.getStatus());
        assertEquals("stored-ref.zip", job.getStorageRef());
        assertNotNull(job.getExpiresAt());
        assertEquals(new Saved(ExportJobStatus.COMPLETED, "stored-ref.zip", null), saved.get(saved.size() - 1),
                "le job est sauvegardé à l'état final COMPLETED");
    }

    @Test
    @DisplayName("T6 export above the volume cap ends FAILED with a bounded error code")
    void exportAboveCap_endsFailedWithBoundedCode() throws IOException {
        StoragePort storage = mock(StoragePort.class);
        when(assembler.assemble(ownerId)).thenReturn(dataWithEvents(3));

        runner(storage, 2).run(jobId); // plafond configuré bas : 3 événements > 2

        assertEquals(ExportJobStatus.FAILED, job.getStatus());
        assertEquals("EXPORT_TOO_LARGE", job.getErrorCode());
        assertFalse(job.getErrorCode().contains(OWNER_EMAIL), "aucun e-mail dans le code");
        assertFalse(job.getErrorCode().contains("Ownerella"), "aucun nom dans le code");
        assertFalse(job.getErrorCode().contains(ownerId.toString()), "aucun identifiant utilisateur");
        assertEquals(new Saved(ExportJobStatus.FAILED, null, "EXPORT_TOO_LARGE"), saved.get(saved.size() - 1),
                "le job est sauvegardé à l'état final FAILED");
        verify(registry, never()).renderTo(any(), any(), any(OutputStream.class));
        verify(storage, never()).storeStreaming(any(StoragePort.ContentWriter.class), anyString());
        verify(storage, never()).store(any(byte[].class), anyString());
    }

    @Test
    @DisplayName("T7 failure while writing leaves no stored file")
    void failureWhileWriting_leavesNoStoredFile() throws IOException {
        // Stockage réel temporaire : on constate l'absence de fichier, où que le nettoyage se fasse.
        StoragePort storage = new LocalStorageAdapter(tempDir.toString());
        UserDataExport data = dataWithEvents(2);
        when(assembler.assemble(ownerId)).thenReturn(data);
        doAnswer(inv -> {
            OutputStream out = inv.getArgument(2);
            out.write(new byte[] {1, 2, 3}); // début d'écriture, puis échec du rendu
            throw new IOException("rendu interrompu");
        }).when(registry).renderTo(eq(ExportFormat.ZIP), eq(data), any(OutputStream.class));

        runner(storage, 100_000).run(jobId);

        verify(registry).renderTo(eq(ExportFormat.ZIP), eq(data), any(OutputStream.class));
        assertEquals(ExportJobStatus.FAILED, job.getStatus());
        assertEquals("GENERATION_ERROR", job.getErrorCode());
        assertEquals(new Saved(ExportJobStatus.FAILED, null, "GENERATION_ERROR"), saved.get(saved.size() - 1),
                "le job est sauvegardé à l'état final FAILED");
        try (var files = Files.list(tempDir)) {
            assertEquals(List.of(), files.toList(), "aucun fichier partiel dans le stockage");
        }
    }
}
