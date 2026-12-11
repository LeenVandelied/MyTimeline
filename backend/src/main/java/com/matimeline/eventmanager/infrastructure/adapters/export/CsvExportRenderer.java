package com.matimeline.eventmanager.infrastructure.adapters.export;

import java.io.BufferedWriter;
import java.io.IOException;
import java.io.OutputStream;
import java.io.OutputStreamWriter;
import java.io.Writer;
import java.nio.charset.StandardCharsets;

import org.springframework.stereotype.Component;

import com.matimeline.eventmanager.domain.models.export.ExportFormat;
import com.matimeline.eventmanager.domain.models.export.RenderedExport;
import com.matimeline.eventmanager.domain.models.export.UserDataExport;
import com.matimeline.eventmanager.domain.models.export.UserDataExport.ExportedCategory;
import com.matimeline.eventmanager.domain.models.export.UserDataExport.ExportedEvent;
import com.matimeline.eventmanager.domain.models.export.UserDataExport.ExportedProduct;
import com.matimeline.eventmanager.domain.ports.services.ExportRenderer;

/**
 * Rendu CSV de l'export RGPD (#58). Un seul fichier CSV sectionné (chaque entité a son bloc
 * {@code # SECTION} + en-tête + lignes). Échappement RFC 4180 manuel (guillemets doublés,
 * champs entourés si virgule / guillemet / saut de ligne) — pas de dépendance externe
 * ajoutée, cf. ADR-003.
 */
@Component
public class CsvExportRenderer implements ExportRenderer {

    private static final String PRODUCTS_HEADER = "id,name,color,categoryId,categoryName\n";
    private static final String EVENTS_HEADER = "id,productId,title,type,durationValue,durationUnit,isRecurring,"
            + "recurrenceUnit,recurrenceEndDate,startDate,endDate,isAllDay,color\n";

    @Override
    public boolean supports(ExportFormat format) {
        return format == ExportFormat.CSV;
    }

    @Override
    public RenderedExport render(UserDataExport data) {
        StringBuilder csv = new StringBuilder();
        appendProfileSection(csv, data);
        appendCategoriesSection(csv, data);
        appendProductsSection(csv, data);
        appendEventsSection(csv, data);

        byte[] content = csv.toString().getBytes(StandardCharsets.UTF_8);
        return new RenderedExport(content, ExportFormat.CSV.contentType(),
                ExportFilenames.forFormat(ExportFormat.CSV, data.generatedAt()));
    }

    // #266 : même contenu que render() (qui reste la référence, sans délégation), écrit ligne
    // par ligne dans le flux au lieu d'un StringBuilder complet.
    @Override
    public void renderTo(UserDataExport data, OutputStream out) throws IOException {
        Writer writer = new BufferedWriter(new OutputStreamWriter(out, StandardCharsets.UTF_8));
        StringBuilder head = new StringBuilder();
        appendProfileSection(head, data);
        appendCategoriesSection(head, data);
        writer.append(head);
        writer.write("\n# PRODUCTS\n");
        writer.write(PRODUCTS_HEADER);
        for (ExportedProduct product : data.products()) {
            writer.write(row(str(product.id()), product.name(), product.color(),
                    str(product.categoryId()), product.categoryName()));
        }
        writer.write("\n# EVENTS\n");
        writer.write(EVENTS_HEADER);
        for (ExportedProduct product : data.products()) {
            for (ExportedEvent e : product.events()) {
                writer.write(row(str(e.id()), str(product.id()), e.title(), e.type(),
                        str(e.durationValue()), e.durationUnit(), str(e.isRecurring()),
                        e.recurrenceUnit(), str(e.recurrenceEndDate()), str(e.startDate()),
                        str(e.endDate()), str(e.isAllDay()), e.color()));
            }
        }
        writer.flush(); // le flux appartient au stockage, qui le ferme
    }

    private static void appendProfileSection(StringBuilder csv, UserDataExport data) {
        csv.append("# PROFILE\n");
        csv.append("id,username,name,email,role,avatarPresent,themePreference\n");
        UserDataExport.ExportedProfile p = data.profile();
        csv.append(row(str(p.id()), p.username(), p.name(), p.email(), p.role(),
                String.valueOf(p.avatarPresent()), p.themePreference()));
    }

    private static void appendCategoriesSection(StringBuilder csv, UserDataExport data) {
        csv.append("\n# CATEGORIES\n");
        csv.append("id,name,color,description\n");
        for (ExportedCategory c : data.categories()) {
            csv.append(row(str(c.id()), c.name(), c.color(), c.description()));
        }
    }

    private static void appendProductsSection(StringBuilder csv, UserDataExport data) {
        csv.append("\n# PRODUCTS\n");
        csv.append(PRODUCTS_HEADER);
        for (ExportedProduct product : data.products()) {
            csv.append(row(str(product.id()), product.name(), product.color(),
                    str(product.categoryId()), product.categoryName()));
        }
    }

    private static void appendEventsSection(StringBuilder csv, UserDataExport data) {
        csv.append("\n# EVENTS\n");
        csv.append(EVENTS_HEADER);
        for (ExportedProduct product : data.products()) {
            for (ExportedEvent e : product.events()) {
                csv.append(row(str(e.id()), str(product.id()), e.title(), e.type(),
                        str(e.durationValue()), e.durationUnit(), str(e.isRecurring()),
                        e.recurrenceUnit(), str(e.recurrenceEndDate()), str(e.startDate()),
                        str(e.endDate()), str(e.isAllDay()), e.color()));
            }
        }
    }

    /** Assemble une ligne CSV terminée par un {@code \n}, chaque champ échappé RFC 4180. */
    private static String row(String... fields) {
        StringBuilder line = new StringBuilder();
        for (int i = 0; i < fields.length; i++) {
            if (i > 0) {
                line.append(',');
            }
            line.append(escape(fields[i]));
        }
        return line.append('\n').toString();
    }

    /**
     * Échappement RFC 4180 : entoure de guillemets si nécessaire, double les guillemets.
     * Neutralise d'abord l'injection de formule (préfixe apostrophe) — cf. {@link #neutralizeFormula}.
     */
    private static String escape(String value) {
        if (value == null) {
            return "";
        }
        String sanitized = neutralizeFormula(value);
        boolean needsQuoting = sanitized.contains(",") || sanitized.contains("\"")
                || sanitized.contains("\n") || sanitized.contains("\r");
        if (!needsQuoting) {
            return sanitized;
        }
        return "\"" + sanitized.replace("\"", "\"\"") + "\"";
    }

    /**
     * Mitigation OWASP CSV injection : un champ user-controlled commençant par
     * {@code = + - @} (ou une tabulation / un retour chariot) est interprété comme formule
     * à la réouverture dans Excel / Google Sheets. Un saut de ligne {@code \n} en tête est
     * également un déclencheur. On préfixe une apostrophe pour forcer
     * l'interprétation en texte, AVANT l'échappement RFC 4180. Surface élargie par RGPD
     * Art.20 (le fichier peut être transmis à un tiers). #58.
     */
    private static String neutralizeFormula(String value) {
        if (value.isEmpty()) {
            return value;
        }
        char first = value.charAt(0);
        if (first == '=' || first == '+' || first == '-' || first == '@'
                || first == '\t' || first == '\r' || first == '\n') {
            return "'" + value;
        }
        return value;
    }

    private static String str(Object value) {
        return value == null ? null : value.toString();
    }
}
