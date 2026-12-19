package com.matimeline.eventmanager.infrastructure.adapters.email;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assumptions.assumeThat;

import java.util.List;

import ch.qos.logback.classic.Level;
import ch.qos.logback.classic.LoggerContext;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.slf4j.LoggerFactory;
import org.springframework.boot.test.context.ConfigDataApplicationContextInitializer;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.client.RestClient;

/**
 * #563 : la base du lien de réinitialisation porte {@code {locale}} par défaut, et une base
 * sans cet emplacement est signalée une fois au démarrage.
 *
 * <p>Test de contexte léger ({@link ApplicationContextRunner}) : seul le service est enregistré,
 * les vrais application*.properties sont lus et la valeur injectée est celle que Spring résout
 * (placeholder avec accolades dans la valeur par défaut), sans @SpringBootTest ni base.
 */
@DisplayName("BrevoEmailService — base d'URL de réinitialisation (#563)")
class BrevoEmailServiceResetUrlBaseConfigTest {

    private static final String PROPERTY = "app.frontend.reset-url-base";

    private ListAppender<ILoggingEvent> appender;
    private ch.qos.logback.classic.Logger logbackLogger;

    @BeforeEach
    void setUp() {
        LoggerContext context = (LoggerContext) LoggerFactory.getILoggerFactory();
        logbackLogger = context.getLogger(BrevoEmailService.class);
        appender = new ListAppender<>();
        appender.start();
        logbackLogger.addAppender(appender);
    }

    @AfterEach
    void tearDown() {
        logbackLogger.detachAppender(appender);
    }

    @Test
    @DisplayName("T1 sans RESET_URL_BASE → la base injectée est http://localhost:3000/{locale}/reset-password")
    void defaultBase_injectedWithLocalePlaceholderIntact() {
        assumeThat(System.getenv("RESET_URL_BASE")).as("RESET_URL_BASE absent de l'environnement").isNull();

        String injected = injectedBase();

        assertThat(injected).isEqualTo("http://localhost:3000/{locale}/reset-password");
    }

    @Test
    @DisplayName("T2 RESET_URL_BASE avec {locale} → valeur conservée telle quelle, sans avertissement")
    void overrideWithPlaceholder_keptVerbatim_noWarning() {
        String injected = injectedBase("RESET_URL_BASE=https://app.example.com/{locale}/reset-password");

        assertThat(injected).isEqualTo("https://app.example.com/{locale}/reset-password");
        assertThat(warnings()).isEmpty();
    }

    @Test
    @DisplayName("T3 base par défaut avec {locale} → aucun avertissement au démarrage")
    void defaultBase_noWarning() {
        assumeThat(System.getenv("RESET_URL_BASE")).as("RESET_URL_BASE absent de l'environnement").isNull();

        injectedBase();

        assertThat(warnings()).isEmpty();
    }

    @Test
    @DisplayName("T4 RESET_URL_BASE sans {locale} → un seul WARN, langue figée, sans valeur ni clé")
    void overrideWithoutPlaceholder_warnsOnce() {
        String injected = injectedBase(
                "RESET_URL_BASE=https://secret-host.example.com/reset-password",
                "brevo.api.key=xkeysib-test-key");

        assertThat(injected).isEqualTo("https://secret-host.example.com/reset-password");
        List<ILoggingEvent> warnings = warnings();
        assertThat(warnings).hasSize(1);
        String message = warnings.get(0).getFormattedMessage();
        assertThat(message)
                .contains(PROPERTY)
                .contains("{locale}")
                .contains("langue figée")
                .doesNotContain("secret-host")
                .doesNotContain("xkeysib")
                .doesNotContain("token");
    }

    /** Démarre un contexte avec le service seul et rend la base que Spring lui a injectée. */
    private String injectedBase(String... properties) {
        String[] injected = new String[1];
        new ApplicationContextRunner()
                // charge les vrais application*.properties
                .withInitializer(new ConfigDataApplicationContextInitializer())
                .withPropertyValues("spring.profiles.active=test")
                .withPropertyValues(properties)
                .withBean(RestClient.Builder.class, RestClient::builder)
                .withUserConfiguration(BrevoEmailService.class)
                .run(context -> {
                    assertThat(context).hasNotFailed();
                    injected[0] = (String) ReflectionTestUtils.getField(
                            context.getBean(BrevoEmailService.class), "resetUrlBase");
                });
        return injected[0];
    }

    private List<ILoggingEvent> warnings() {
        return appender.list.stream().filter(e -> e.getLevel() == Level.WARN).toList();
    }
}
