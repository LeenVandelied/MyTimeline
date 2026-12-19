package com.matimeline.eventmanager.infrastructure.adapters.email;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

import tools.jackson.databind.ObjectMapper;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.http.HttpMethod;
import org.springframework.mock.http.client.MockClientHttpRequest;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

/**
 * #563 : seule la langue résolue par le modèle d'email entre dans le chemin du lien. Une
 * langue hostile (traversée, autre hôte, balisage) retombe sur le français ou sur la langue
 * réelle du modèle, jamais sur la valeur reçue.
 */
class BrevoEmailServiceHostileLocaleTest {

    private static final String BASE = "http://localhost:3000/{locale}/reset-password";
    private static final String TOKEN = "11111111-2222-3333-4444-555555555555";

    @ParameterizedTest
    @ValueSource(strings = {"../admin", "fr/../../x", "fr@evil.example", "//evil.example", "en\"><script>"})
    void hostileLocale_linkKeepsFrenchPath(String locale) {
        String html = sendAndCaptureHtml(locale);

        assertThat(html).contains("<a href=\"http://localhost:3000/fr/reset-password?token=" + TOKEN + "\">");
        assertThat(html).doesNotContain("evil").doesNotContain("admin").doesNotContain("<script>");
    }

    /** Le séparateur de sous-étiquette coupe avant le balisage : la langue réelle du modèle est en. */
    @ParameterizedTest
    @ValueSource(strings = {"en-\"><script>", "en_../admin"})
    void hostileRegionSuffix_linkUsesResolvedLanguage(String locale) {
        String html = sendAndCaptureHtml(locale);

        assertThat(html).contains("<a href=\"http://localhost:3000/en/reset-password?token=" + TOKEN + "\">");
        assertThat(html).doesNotContain("<script>").doesNotContain("admin");
    }

    private String sendAndCaptureHtml(String locale) {
        List<String> bodies = new ArrayList<>();
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo("https://api.brevo.com/v3/smtp/email"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(request -> bodies.add(
                        new String(((MockClientHttpRequest) request).getBodyAsBytes(), StandardCharsets.UTF_8)))
                .andRespond(withSuccess());
        new BrevoEmailService(builder, "xkeysib-test-key", "no-reply@mytimeline.app", "MyTimeline", BASE)
                .sendPasswordResetEmail("alice@example.com", "Alice", TOKEN, locale);
        assertThat(bodies).hasSize(1);
        return new ObjectMapper().readTree(bodies.get(0)).get("htmlContent").asString();
    }
}
