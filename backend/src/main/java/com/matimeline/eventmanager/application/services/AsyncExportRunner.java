package com.matimeline.eventmanager.application.services;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.matimeline.eventmanager.domain.models.export.ExportJob;
import com.matimeline.eventmanager.domain.models.export.UserDataExport;
import com.matimeline.eventmanager.domain.ports.repositories.ExportJobRepository;
import com.matimeline.eventmanager.domain.ports.services.StoragePort;

/**
 * Worker asynchrone d'export (#58, ADR-003). Exécuté sur l'executor dédié
 * {@code exportExecutor} ({@code AsyncConfig}). Reprend le job {@code PENDING} (committé par
 * le use case avant l'appel), le passe {@code RUNNING}, génère + stocke le fichier, puis
 * {@code COMPLETED} (+ ref + expiration 24h) ou {@code FAILED} (code borné, jamais de PII).
 *
 * <p>Bean SÉPARÉ de {@code ExportServiceImpl} : {@code @Async} n'agit que sur un appel
 * inter-bean (via proxy), jamais en self-invocation.
 */
@Component
public class AsyncExportRunner {

    private static final Logger log = LoggerFactory.getLogger(AsyncExportRunner.class);

    /** Durée de vie du fichier téléchargeable (ADR-003). */
    public static final int DOWNLOAD_TTL_HOURS = 24;

    private final ExportJobRepository jobRepository;
    private final UserDataExportAssembler assembler;
    private final ExportRendererRegistry rendererRegistry;
    private final StoragePort storagePort;
    private final Clock clock;
    // Plafond d'événements par export (#266), contrôlé avant rendu.
    private final long maxEvents;

    public AsyncExportRunner(ExportJobRepository jobRepository,
                             UserDataExportAssembler assembler,
                             ExportRendererRegistry rendererRegistry,
                             @Qualifier("exportStorage") StoragePort storagePort,
                             Clock clock,
                             @Value("${app.export.max-events:100000}") long maxEvents) {
        this.jobRepository = jobRepository;
        this.assembler = assembler;
        this.rendererRegistry = rendererRegistry;
        this.storagePort = storagePort;
        this.clock = clock;
        this.maxEvents = maxEvents;
    }

    /**
     * Génère le fichier du job {@code jobId} en tâche de fond. Ne propage aucune exception
     * (thread async) : tout échec est capturé et matérialisé en statut {@code FAILED}.
     */
    @Async("exportExecutor")
    @Transactional
    public void run(UUID jobId) {
        ExportJob job = jobRepository.findDomainById(jobId).orElse(null);
        if (job == null) {
            log.warn("export job introuvable, abandon: job={}", jobId);
            return;
        }
        job.markRunning();
        jobRepository.save(job);

        try {
            // Plafond de volume (#266) : compté en base AVANT tout chargement.
            long total = assembler.countEvents(job.getOwnerId());
            if (total > maxEvents) {
                failTooLarge(job, total);
                return;
            }
            UserDataExport data = assembler.assemble(job.getOwnerId());
            // Filet : le compte a pu grossir entre le comptage et la lecture.
            long loaded = data.products().stream().mapToLong(p -> p.events().size()).sum();
            if (loaded > maxEvents) {
                failTooLarge(job, loaded);
                return;
            }
            String storageRef = storagePort.storeStreaming(
                    out -> rendererRegistry.renderTo(job.getFormat(), data, out),
                    job.getFormat().extension());

            LocalDateTime now = LocalDateTime.now(clock);
            LocalDateTime expiresAt = now.plusHours(DOWNLOAD_TTL_HOURS);
            job.markCompleted(storageRef, now, expiresAt);
            jobRepository.save(job);
            log.info("export job terminé: job={} format={}", jobId, job.getFormat());
        } catch (RuntimeException | Error e) {
            // Code d'erreur BORNÉ (jamais le message/stack : évite toute fuite PII/interne).
            job.markFailed(ExportJob.ERROR_GENERATION);
            jobRepository.save(job);
            log.error("export job échoué: job={} cause={}", jobId, e.getClass().getSimpleName());
            if (e instanceof Error error) {
                throw error; // le job est FAILED, l'erreur grave remonte
            }
        }
    }

    private void failTooLarge(ExportJob job, long events) {
        job.markFailed(ExportJob.ERROR_EXPORT_TOO_LARGE);
        jobRepository.save(job);
        log.warn("export job refusé (trop volumineux): job={} events={} max={}",
                job.getId(), events, maxEvents);
    }
}
