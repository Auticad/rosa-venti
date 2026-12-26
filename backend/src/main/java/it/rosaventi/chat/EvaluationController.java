package it.rosaventi.chat;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import it.rosaventi.ai.AiGateway;
import it.rosaventi.ai.LimitService;
import it.rosaventi.common.ApiException;
import it.rosaventi.search.EvaluationService;
import it.rosaventi.search.EvaluationService.Miss;
import it.rosaventi.search.EvaluationService.Report;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

/** Prove di qualita' con le chiavi vere, avviate a mano dalla pagina Informazioni. */
@RestController
public class EvaluationController {

    private final EvaluationService evaluation;
    private final Guard guard;
    private final AiGateway ai;
    private final LimitService limits;

    public EvaluationController(EvaluationService evaluation, Guard guard, AiGateway ai, LimitService limits) {
        this.evaluation = evaluation;
        this.guard = guard;
        this.ai = ai;
        this.limits = limits;
    }

    @PostMapping("/api/evaluation/{name}")
    public Report run(@PathVariable String name) {
        return switch (name) {
            case "ricerca" -> evaluation.retrieval();
            case "tema" -> topic();
            default -> throw ApiException.notFound("Insieme di prove");
        };
    }

    private Report topic() {
        ai.requireChat();
        UUID request = limits.openService("PROVE");
        var checks = EvaluationService.suite("tema");
        List<Miss> misses = new ArrayList<>();
        for (var c : checks) {
            String text = c.get(0).asString();
            boolean accept = c.get(1).asBoolean();
            var v = guard.classify(request, text, "").verdict();
            if ((v == Guard.Verdict.OK) != accept) {
                misses.add(new Miss(text, accept ? "accettare" : "rifiutare", v.name()));
            }
        }
        return new Report("Controllo di tema", "Una classificazione per messaggio", checks.size() - misses.size(), checks.size(), 0.9, misses);
    }
}
