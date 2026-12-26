package it.rosaventi.search;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.locks.ReentrantLock;

import it.rosaventi.ai.AiGateway;
import it.rosaventi.ai.LimitService;
import it.rosaventi.common.ApiException;
import it.rosaventi.config.AppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

/**
 * Tiene i brani della ricerca allineati alle pagine dell'app. Calcola l'embedding solo dei brani nuovi o cambiati.
 * Ogni parte breve (una scheda, un paragrafo, un esercizio) e' un brano, senza tagli a meta' frase.
 */
@Service
public class PassageIndexer {

    private static final Logger log = LoggerFactory.getLogger(PassageIndexer.class);
    private static final int BATCH = 64;
    private static final JsonMapper JSON = JsonMapper.builder().build();

    record Passage(String key, String kind, String heading, String body, List<Source> sources, String link) {
        String hash() {
            return sha256(heading + "\n" + body + "\n" + sources + "\n" + link);
        }
    }

    private final JdbcClient jdbc;
    private final AiGateway ai;
    private final LimitService limits;
    private final AppProperties props;
    private final ReentrantLock lock = new ReentrantLock();

    public PassageIndexer(JdbcClient jdbc, AiGateway ai, LimitService limits, AppProperties props) {
        this.jdbc = jdbc;
        this.ai = ai;
        this.limits = limits;
        this.props = props;
    }

        @EventListener(ApplicationReadyEvent.class)
    void started() {
        syncLater();
    }

    /** In un altro thread: l'avvio non aspetta OpenAI. */
    public void syncLater() {
        Thread.ofVirtual().name("indice").start(() -> {
            try {
                sync();
            } catch (RuntimeException e) {
                log.warn("Indice non aggiornato: {}", e.getMessage());
            }
        });
    }

    public void sync() {
        lock.lock();
        try {
            Map<String, Passage> wanted = new LinkedHashMap<>();
            pages().forEach(p -> wanted.put(p.key(), p));
            jdbc.sql("DELETE FROM passage WHERE NOT key = ANY (?)").param(wanted.keySet().toArray(String[]::new)).update();
            for (Passage p : wanted.values()) {
                jdbc.sql("""
                                INSERT INTO passage (key, kind, heading, body, sources, link, hash)
                                VALUES (?, ?, ?, ?, ?::jsonb, ?, ?)
                                ON CONFLICT (key) DO UPDATE SET kind = excluded.kind, heading = excluded.heading,
                                    body = excluded.body, sources = excluded.sources, link = excluded.link,  hash = excluded.hash, embedding = NULL, model = NULL
                                WHERE passage.hash <> excluded.hash""")
                        .param(p.key()).param(p.kind()).param(p.heading()).param(p.body())
                        .param(JSON.writeValueAsString(p.sources())).param(p.link()).param(p.hash()).update();
            }
            embedMissing();
        } finally {
            lock.unlock();
        }
    }

    private void embedMissing() {
        if (!ai.canEmbed()) {
            return;
        }
        String model = props.ai().embeddingModel();
        UUID request = null;
        int done = 0;
        while (true) {
            record Row(long id, String text) {
            }
            List<Row> rows = jdbc.sql("SELECT id, heading, body FROM passage WHERE embedding IS NULL OR model <> ? ORDER BY id LIMIT " + BATCH)
                    .param(model).query((rs, n) -> new Row(rs.getLong("id"), rs.getString("heading") + "\n" + rs.getString("body"))).list();
            if (rows.isEmpty()) {
                break;
            }
            request = request == null ? limits.openService("INDICE") : request;
            List<float[]> vectors;
            try {
                vectors = ai.embed(request, rows.stream().map(Row::text).toList());
            } catch (ApiException e) {
                log.warn("Embedding rimandati: {}", e.getMessage());
                return;
            }
            for (int i = 0; i < rows.size(); i++) {
                jdbc.sql("UPDATE passage SET embedding = ?::vector, model = ? WHERE id = ?")
                        .params(Vectors.literal(vectors.get(i)), model, rows.get(i).id()).update();
            }
            done += rows.size();
        }
        if (done > 0) {
            log.info("Embedding calcolati per {} brani", done);
        }
    }

    /** Schede, capitoli, esercizi e strumenti: scritti nell'interfaccia, esportati con "npm run indice". */
    static List<Passage> pages() {
        try (InputStream in = new ClassPathResource("content/brani.json").getInputStream()) {
            return JSON.readValue(in, new TypeReference<List<Passage>>() {
            });
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    static String sha256(String text) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(text.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
