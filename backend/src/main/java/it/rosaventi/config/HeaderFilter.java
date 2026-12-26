package it.rosaventi.config;

import java.io.IOException;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * L'app non ha accesso con password: la porta e' aperta solo su questo PC. Un sito aperto nel browser potrebbe pero' inviare
 * richieste a localhost e consumare il credito. L'intestazione propria obbliga il browser a chiedere un permesso (CORS)
 * che il server non concede mai, quindi solo le pagine dell'app possono scrivere.
 */
@Component
public class HeaderFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(HttpServletRequest q, HttpServletResponse r, FilterChain chain) throws ServletException, IOException {
        boolean reads = q.getMethod().equals("GET") || q.getMethod().equals("HEAD");
        if (!reads && !"1".equals(q.getHeader("X-Rosa-Venti"))) {
            r.setStatus(403);
            r.setContentType("application/json;charset=UTF-8");
            r.getWriter().write("{\"message\":\"Richiesta rifiutata\"}");
            return;
        }
        chain.doFilter(q, r);
    }
}
