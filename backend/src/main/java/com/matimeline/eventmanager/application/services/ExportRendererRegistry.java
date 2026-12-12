package com.matimeline.eventmanager.application.services;

import java.io.IOException;
import java.io.OutputStream;
import java.util.List;

import org.springframework.stereotype.Component;

import com.matimeline.eventmanager.domain.exceptions.ExportFormatNotSupportedException;
import com.matimeline.eventmanager.domain.models.export.ExportFormat;
import com.matimeline.eventmanager.domain.models.export.RenderedExport;
import com.matimeline.eventmanager.domain.models.export.UserDataExport;
import com.matimeline.eventmanager.domain.ports.services.ExportRenderer;

/**
 * Sélectionne le {@link ExportRenderer} adapté à un {@link ExportFormat} (#58). Spring
 * injecte toutes les implémentations du port ; la résolution se fait via
 * {@link ExportRenderer#supports(ExportFormat)}. Ajouter un format = ajouter un renderer,
 * sans toucher au use case (OCP).
 */
@Component
public class ExportRendererRegistry {

    private final List<ExportRenderer> renderers;

    public ExportRendererRegistry(List<ExportRenderer> renderers) {
        this.renderers = renderers;
    }

    /**
     * @throws ExportFormatNotSupportedException si aucun renderer ne gère {@code format}
     *         (garde-fou : ne devrait pas arriver, les 4 formats ayant un renderer).
     */
    public RenderedExport render(ExportFormat format, UserDataExport data) {
        return rendererFor(format).render(data);
    }

    /** #266 : variante par flux de {@link #render}, pour les formats asynchrones (ZIP, CSV). */
    public void renderTo(ExportFormat format, UserDataExport data, OutputStream out) throws IOException {
        rendererFor(format).renderTo(data, out);
    }

    private ExportRenderer rendererFor(ExportFormat format) {
        return renderers.stream()
                .filter(renderer -> renderer.supports(format))
                .findFirst()
                .orElseThrow(() -> new ExportFormatNotSupportedException(format.name()));
    }
}
