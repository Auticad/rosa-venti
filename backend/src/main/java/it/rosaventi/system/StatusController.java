package it.rosaventi.system;

import it.rosaventi.ai.LimitService;
import it.rosaventi.config.AppProperties;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** Stato dell'installazione, mostrato nella pagina Informazioni. Non restituisce mai il valore delle chiavi. */
@RestController
public class StatusController {

    public record Status(String postgres, String pgvector, String chatProvider, String chatModel, boolean anthropicKey, boolean openaiKey,
                         int passages, int embedded, LimitService.Consumption consumption) {
    }

    private final JdbcClient jdbc;
    private final AppProperties props;
    private final LimitService limits;

    public StatusController(JdbcClient jdbc, AppProperties props, LimitService limits) {
        this.jdbc = jdbc;
        this.props = props;
        this.limits = limits;
    }

    @GetMapping("/api/status")
    public Status status() {
        String postgres = jdbc.sql("SELECT current_setting('server_version')").query(String.class).single();
        String pgvector = jdbc.sql("SELECT extversion FROM pg_extension WHERE extname = 'vector'").query(String.class).single();
        var ai = props.ai();
        return new Status(postgres, pgvector, ai.chatProvider(), ai.chatModel(), ai.hasAnthropicKey(), ai.hasOpenaiKey(),
                count("SELECT count(*) FROM passage"), count("SELECT count(embedding) FROM passage"), limits.consumption());
    }

    private int count(String sql) {
        return jdbc.sql(sql).query(Integer.class).single();
    }
}
