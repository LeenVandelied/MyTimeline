package com.matimeline.eventmanager.build;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;

/**
 * Le dialecte PostgreSQL est détecté par Hibernate (#895) : aucun fichier de configuration ne le
 * force.
 *
 * <p>Test unitaire pur : les fichiers sont lus comme du texte, sans contexte Spring.
 */
class NoExplicitDialectTest {

  private static final List<Path> CONFIG_DIRECTORIES =
      List.of(Path.of("src/main/resources"), Path.of("src/test/resources"));

  private static final List<String> FORBIDDEN_KEYS =
      List.of("spring.jpa.database-platform", "spring.jpa.properties.hibernate.dialect");

  @Test
  void noConfigurationFileDeclaresDatabasePlatform() throws IOException {
    List<Path> files = configurationFiles();
    assertThat(files)
        .as("aucun fichier application*.properties lu : le test ne vérifierait rien")
        .isNotEmpty();

    List<String> declarations = new ArrayList<>();
    for (Path file : files) {
      List<String> lines = Files.readAllLines(file);
      for (int i = 0; i < lines.size(); i++) {
        if (declaresForbiddenKey(lines.get(i))) {
          declarations.add(file + ":" + (i + 1) + " " + lines.get(i).strip());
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
    for (Path directory : CONFIG_DIRECTORIES) {
      if (!Files.isDirectory(directory)) {
        continue;
      }
      try (Stream<Path> children = Files.list(directory)) {
        children
            .filter(Files::isRegularFile)
            .filter(path -> path.getFileName().toString().startsWith("application"))
            .filter(
                path -> {
                  String name = path.getFileName().toString();
                  return name.endsWith(".properties") || name.endsWith(".properties.example");
                })
            .sorted()
            .forEach(files::add);
      }
    }
    return files;
  }

  private static boolean declaresForbiddenKey(String line) {
    String content = line.strip();
    if (content.startsWith("#") || content.startsWith("!")) {
      return false;
    }
    return FORBIDDEN_KEYS.stream().anyMatch(key -> content.replace(" ", "").startsWith(key + "=")
        || content.startsWith(key + ":"));
  }
}
