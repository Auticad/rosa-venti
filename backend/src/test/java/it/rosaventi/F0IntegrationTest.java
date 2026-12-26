package it.rosaventi;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Prove su HTTP reale con PostgreSQL + pgvector. Database: RV_TEST_JDBC_URL oppure un container con Testcontainers. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "app.ai.chat-provider=anthropic", "app.ai.anthropic-api-key=chiave-segreta-di-prova", "app.ai.openai-api-key="})
class F0IntegrationTest {

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry r) {
        TestDatabase.register(r);
    }

    @LocalServerPort
    int port;

    HttpResponse<String> get(String path) throws Exception {
        var request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path)).build();
        return HttpClient.newHttpClient().send(request, HttpResponse.BodyHandlers.ofString());
    }

    @Test
    void statoMostraConfigurazioneMaNonLeChiavi() throws Exception {
        String corpo = get("/api/status").body();
        assertThat(corpo).doesNotContain("chiave-segreta-di-prova");
        JsonNode s = JsonMapper.builder().build().readTree(corpo);
        assertThat(s.get("pgvector").asString()).isNotBlank();
        assertThat(s.get("postgres").asString()).isNotBlank();
        assertThat(s.get("chatProvider").asString()).isEqualTo("anthropic");
        assertThat(s.get("anthropicKey").asBoolean()).isTrue();
        assertThat(s.get("openaiKey").asBoolean()).isFalse();
    }

    @Test
    void saluteDisponibileEPagineIgnoteRifiutate() throws Exception {
        assertThat(get("/actuator/health/readiness").statusCode()).isEqualTo(200);
        assertThat(get("/actuator/env").statusCode()).isEqualTo(404);
        var ignota = get("/api/niente");
        assertThat(ignota.statusCode()).isEqualTo(404);
        assertThat(ignota.body()).contains("Pagina non trovata");
    }
}
