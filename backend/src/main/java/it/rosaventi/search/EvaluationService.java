package it.rosaventi.search;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import it.rosaventi.ai.AiGateway;
import it.rosaventi.ai.LimitService;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Misura la ricerca: quante volte un brano giusto compare fra i primi cinque. */
@Service
public class EvaluationService {

    /** Soglia decisa nel documento di progetto. */
    public static final double TARGET = 0.85;

    public record Miss(String input, String expected, String got) {
    }

    public record Report(String name, String method, int passed, int total, double target, List<Miss> misses) {
    }

    private final SearchService search;
    private final AiGateway ai;
    private final LimitService limits;

    public EvaluationService(SearchService search, AiGateway ai, LimitService limits) {
        this.search = search;
        this.ai = ai;
        this.limits = limits;
    }

    /** Coppie [testo, atteso] dell'insieme indicato in prove.json. */
    public static List<JsonNode> suite(String name) {
        try (InputStream in = new ClassPathResource("content/prove.json").getInputStream()) {
            List<JsonNode> out = new ArrayList<>();
            JsonMapper.builder().build().readTree(in).get(name).forEach(out::add);
            return out;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    public Report retrieval() {
        List<JsonNode> questions = suite("ricerca");
        boolean semantic = search.semantic();
        List<float[]> vectors = null;
        if (semantic) {
            UUID request = limits.openService("PROVE");
            vectors = ai.embed(request, questions.stream().map(q -> q.get(0).asString()).toList());
        }
        List<Miss> misses = new ArrayList<>();
        for (int i = 0; i < questions.size(); i++) {
            String question = questions.get(i).get(0).asString();
            String expected = questions.get(i).get(1).asString();
            List<String> keys = search.search(question, semantic ? vectors.get(i) : null, 5).stream().map(SearchService.Hit::key).toList();
            if (keys.stream().noneMatch(k -> k.startsWith(expected))) {
                misses.add(new Miss(question, expected, String.join(", ", keys)));
            }
        }
        return new Report("Ricerca", semantic ? "Significato e parole" : "Solo parole: manca la chiave OpenAI",
                questions.size() - misses.size(), questions.size(), TARGET, misses);
    }
}
