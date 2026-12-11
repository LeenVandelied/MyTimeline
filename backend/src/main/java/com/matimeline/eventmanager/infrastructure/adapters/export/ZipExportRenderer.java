package com.matimeline.eventmanager.infrastructure.adapters.export;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.io.UncheckedIOException;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

import org.springframework.stereotype.Component;

import com.matimeline.eventmanager.domain.models.export.ExportFormat;
import com.matimeline.eventmanager.domain.models.export.RenderedExport;
import com.matimeline.eventmanager.domain.models.export.UserDataExport;
import com.matimeline.eventmanager.domain.ports.services.ExportRenderer;

/**
 * Rendu ZIP de l'export RGPD (#58). Archive regroupant les trois représentations du même
 * snapshot — {@code data.json}, {@code data.md}, {@code data.csv} — produites par les
 * renderers dédiés (composition, pas de duplication de logique de rendu). Utilise
 * {@code java.util.zip.ZipOutputStream} (JDK, aucune dépendance externe).
 */
@Component
public class ZipExportRenderer implements ExportRenderer {

    private final JsonExportRenderer jsonRenderer;
    private final MarkdownExportRenderer markdownRenderer;
    private final CsvExportRenderer csvRenderer;

    public ZipExportRenderer(JsonExportRenderer jsonRenderer,
                             MarkdownExportRenderer markdownRenderer,
                             CsvExportRenderer csvRenderer) {
        this.jsonRenderer = jsonRenderer;
        this.markdownRenderer = markdownRenderer;
        this.csvRenderer = csvRenderer;
    }

    @Override
    public boolean supports(ExportFormat format) {
        return format == ExportFormat.ZIP;
    }

    @Override
    public RenderedExport render(UserDataExport data) {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        try (ZipOutputStream zip = new ZipOutputStream(baos)) {
            addEntry(zip, "data.json", jsonRenderer.render(data).content());
            addEntry(zip, "data.md", markdownRenderer.render(data).content());
            addEntry(zip, "data.csv", csvRenderer.render(data).content());
        } catch (IOException e) {
            throw new UncheckedIOException("zip export rendering failed", e);
        }
        return new RenderedExport(baos.toByteArray(), ExportFormat.ZIP.contentType(),
                ExportFilenames.forFormat(ExportFormat.ZIP, data.generatedAt()));
    }

    // #266 : écrit l'archive directement dans le flux. Même entrées que render(), qui reste
    // la référence (pas de délégation de render() vers renderTo()).
    @Override
    public void renderTo(UserDataExport data, OutputStream out) throws IOException {
        ZipOutputStream zip = new ZipOutputStream(out);
        // JSON et Markdown restent rendus en mémoire (hors périmètre #266) ; seul le CSV, le
        // plus volumineux, est écrit directement dans l'entrée de l'archive.
        addEntry(zip, "data.json", jsonRenderer.render(data).content());
        addEntry(zip, "data.md", markdownRenderer.render(data).content());
        zip.putNextEntry(new ZipEntry("data.csv"));
        csvRenderer.renderTo(data, zip);
        zip.closeEntry();
        zip.finish(); // le flux appartient au stockage, qui le ferme
    }

    private void addEntry(ZipOutputStream zip, String name, byte[] content) throws IOException {
        zip.putNextEntry(new ZipEntry(name));
        zip.write(content);
        zip.closeEntry();
    }
}
