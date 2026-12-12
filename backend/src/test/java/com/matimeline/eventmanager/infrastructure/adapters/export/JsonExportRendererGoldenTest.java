package com.matimeline.eventmanager.infrastructure.adapters.export;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.junit.jupiter.api.Test;

import com.matimeline.eventmanager.domain.models.export.UserDataExport;
import com.matimeline.eventmanager.domain.models.export.UserDataExport.ExportedCategory;
import com.matimeline.eventmanager.domain.models.export.UserDataExport.ExportedEvent;
import com.matimeline.eventmanager.domain.models.export.UserDataExport.ExportedProduct;
import com.matimeline.eventmanager.domain.models.export.UserDataExport.ExportedProfile;

/**
 * Fichier de référence du JSON d'export (#894) : fige l'ordre des clés, le format des dates et
 * l'indentation produits par {@link JsonExportRenderer} depuis la montée de Jackson 3. Les fins
 * de ligne sont normalisées en LF des deux côtés (le séparateur de Jackson dépend du système).
 * Dépôt public : la fixture ne contient que des données inventées.
 */
class JsonExportRendererGoldenTest {

    private static final String GOLDEN = "/export/user-data-export.golden.json";

    private static final UUID USER_ID = UUID.fromString("00000000-0000-4000-8000-000000000001");
    private static final UUID CATEGORY_A = UUID.fromString("00000000-0000-4000-8000-0000000000c1");
    private static final UUID CATEGORY_B = UUID.fromString("00000000-0000-4000-8000-0000000000c2");
    private static final UUID PRODUCT_A = UUID.fromString("00000000-0000-4000-8000-0000000000a1");
    private static final UUID PRODUCT_B = UUID.fromString("00000000-0000-4000-8000-0000000000a2");
    private static final UUID EVENT_A = UUID.fromString("00000000-0000-4000-8000-0000000000e1");
    private static final UUID EVENT_B = UUID.fromString("00000000-0000-4000-8000-0000000000e2");
    private static final UUID EVENT_C = UUID.fromString("00000000-0000-4000-8000-0000000000e3");
    private static final Set<UUID> FIXED_IDS = Set.of(USER_ID, CATEGORY_A, CATEGORY_B,
            PRODUCT_A, PRODUCT_B, EVENT_A, EVENT_B, EVENT_C);

    // Un identifiant inventé a la forme synthétique de la fixture (version 4, préfixe fixe) : un UUID
    // aléatoire réaliste, même copié dans FIXED_IDS par erreur, pourrait venir d'une vraie base.
    private static final String SYNTHETIC_ID_PREFIX = "00000000-0000-4000-8000-";

    private static final Pattern UUID_PATTERN = Pattern.compile(
            "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}");
    private static final Pattern EMAIL_PATTERN = Pattern.compile("[\\w.+-]+@[\\w.-]+");

    private UserDataExport fixedExport() {
        ExportedProfile profile = new ExportedProfile(USER_ID, "jdoe", "Jane Doe",
                "jane.doe@example.test", "ROLE_USER", true, "dark");
        List<ExportedCategory> categories = List.of(
                new ExportedCategory(CATEGORY_A, "Travail", "#ff0000", "Projets pro"),
                new ExportedCategory(CATEGORY_B, "Loisirs", "#00ff00", null));
        List<ExportedProduct> products = List.of(
                new ExportedProduct(PRODUCT_A, "Projet X", "#0000ff", CATEGORY_A, "Travail", List.of(
                        new ExportedEvent(EVENT_A, "Réunion, importante", "single", 1, "days",
                                true, "WEEK", LocalDate.of(2026, 12, 31),
                                LocalDate.of(2026, 1, 5), LocalDate.of(2026, 1, 6), false, "#00ff00"),
                        new ExportedEvent(EVENT_B, "Séminaire", "range", 3, "hours",
                                false, null, null,
                                LocalDate.of(2026, 7, 1), LocalDate.of(2026, 7, 1), true, null))),
                new ExportedProduct(PRODUCT_B, "Projet Y", "#123456", null, null, List.of(
                        new ExportedEvent(EVENT_C, "Bilan", "single", null, null,
                                null, null, null,
                                LocalDate.of(2027, 2, 28), null, null, "#abcdef"))));
        return new UserDataExport(profile, categories, products,
                LocalDateTime.of(2026, 12, 11, 9, 5, 7, 123_000_000));
    }

    private static String normalize(String text) {
        return text.replace("\r\n", "\n");
    }

    private static String readGolden() throws IOException {
        try (InputStream in = JsonExportRendererGoldenTest.class.getResourceAsStream(GOLDEN)) {
            assertTrue(in != null, "fichier de référence introuvable : " + GOLDEN);
            return normalize(new String(in.readAllBytes(), StandardCharsets.UTF_8));
        }
    }

    private static String firstDifference(String expected, String actual) {
        String[] e = expected.split("\n", -1);
        String[] a = actual.split("\n", -1);
        for (int i = 0; i < Math.max(e.length, a.length); i++) {
            String el = i < e.length ? e[i] : "<fin de fichier>";
            String al = i < a.length ? a[i] : "<fin de fichier>";
            if (!el.equals(al)) {
                return "première différence ligne " + (i + 1) + "\n  référence : " + el + "\n  obtenu    : " + al;
            }
        }
        return "aucune différence";
    }

    @Test
    void rendersAFixedExportIdenticallyToTheGoldenFile() throws IOException {
        String expected = readGolden();
        String actual = normalize(new String(new JsonExportRenderer().render(fixedExport()).content(),
                StandardCharsets.UTF_8));

        assertEquals(expected, actual, () -> "le JSON d'export diffère du fichier de référence : "
                + firstDifference(expected, actual));
    }

    @Test
    void goldenFileContainsOnlySyntheticData() throws IOException {
        String golden = readGolden();

        Matcher emails = EMAIL_PATTERN.matcher(golden);
        int emailCount = 0;
        while (emails.find()) {
            emailCount++;
            String domain = emails.group().substring(emails.group().indexOf('@') + 1);
            assertTrue(domain.equals("example.test") || domain.equals("example.com"),
                    "adresse hors domaine réservé : " + emails.group());
        }
        assertTrue(emailCount > 0, "aucune adresse trouvée : le contrôle serait vide");

        Matcher ids = UUID_PATTERN.matcher(golden);
        int idCount = 0;
        while (ids.find()) {
            idCount++;
            assertTrue(ids.group().startsWith(SYNTHETIC_ID_PREFIX),
                    "identifiant sans la forme synthétique " + SYNTHETIC_ID_PREFIX + "... : " + ids.group());
            assertTrue(FIXED_IDS.contains(UUID.fromString(ids.group())),
                    "identifiant qui n'est pas l'un des identifiants fixes : " + ids.group());
        }
        assertTrue(idCount > 0, "aucun identifiant trouvé : le contrôle serait vide");
    }
}
