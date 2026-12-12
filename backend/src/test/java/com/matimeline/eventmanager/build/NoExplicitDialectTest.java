package com.matimeline.eventmanager.build;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Properties;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;

/**
 * Le dialecte PostgreSQL est détecté par Hibernate (#895) : aucun fichier de configuration ne le
 * force.
 *
 * <p>Test unitaire pur : les fichiers sont lus avec java.util.Properties, sans contexte Spring.
 */
class NoExplicitDialectTest {

  private static final Path MAIN_RESOURCES = Path.of("src/main/resources");
  private static final Path TEST_RESOURCES = Path.of("src/test/resources");

  /** Fichiers qui doivent exister et être lus : leur absence fait échouer le test. */
  private static final List<Path> EXPECTED_FILES =
      List.of(
          MAIN_RESOURCES.resolve("application.properties"),
          MAIN_RESOURCES.resolve("application-dev.properties"),
          MAIN_RESOURCES.resolve("application-prod.properties"),
          MAIN_RESOURCES.resolve("application-e2e.properties"),
          MAIN_RESOURCES.resolve("application.properties.example"),
          TEST_RESOURCES.resolve("application-test.properties"));

  private static final List<String> FORBIDDEN_KEYS =
      List.of("spring.jpa.database-platform", "spring.jpa.properties.hibernate.dialect");

  @Test
  void noConfigurationFileDeclaresDatabasePlatform() throws IOException {
    List<Path> files = configurationFiles();
    assertThat(files)
        .as("aucun fichier application*.properties lu : le test ne vérifierait rien")
        .isNotEmpty();
    assertThat(files)
        .as("fichiers de configuration attendus absents de la liste lue")
        .containsAll(EXPECTED_FILES);

    List<String> declarations = new ArrayList<>();
    for (Path file : files) {
      Properties properties = new Properties();
      try (InputStream in = Files.newInputStream(file)) {
        properties.load(in);
      }
      for (String key : FORBIDDEN_KEYS) {
        if (properties.containsKey(key)) {
          declarations.add(file + " déclare " + key);
        }
      }
    }
    assertThat(declarations)
        .as(
            "des fichiers de configuration forcent le dialecte, qu'Hibernate détecte seul : %s",
            declarations)
        .isEmpty();
  }

  private static List<Path> configurationFiles() throws IOException {
    List<Path> files = new ArrayList<>();
    for (Path directory : List.of(MAIN_RESOURCES, TEST_RESOURCES)) {
      assertThat(directory).as("dossier de ressources manquant").isDirectory();
      try (Stream<Path> children = Files.list(directory)) {
        children
            .filter(Files::isRegularFile)
            .filter(
                path -> {
                  String name = path.getFileName().toString();
                  return name.startsWith("application")
                      && (name.endsWith(".properties") || name.endsWith(".properties.example"));
                })
            .sorted()
            .forEach(files::add);
      }
    }
    return files;
  }
}
