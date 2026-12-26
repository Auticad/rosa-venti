package it.rosaventi.system;

import it.rosaventi.config.AppProperties;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** Stato dell'installazione, mostrato nella pagina Informazioni. Non restituisce mai il valore delle chiavi. */
@RestController
public class StatusController {

    public record Status(String postgres, String pgvector, String chatProvider, boolean anthropicKey, boolean openaiKey) {
    }

    private final JdbcClient jdbc;
    private final AppProperties props;

    public StatusController(JdbcClient jdbc, AppProperties props) {
        this.jdbc = jdbc;
        this.props = props;
    }

    @GetMapping("/api/status")
    public Status status() {
        String postgres = jdbc.sql("SELECT current_setting('server_version')").query(String.class).single();
        String pgvector = jdbc.sql("SELECT extversion FROM pg_extension WHERE extname = 'vector'").query(String.class).single();
        var ai = props.ai();
        return new Status(postgres, pgvector, ai.chatProvider(), ai.hasAnthropicKey(), ai.hasOpenaiKey());
    }
}
