package it.rosaventi.config;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@ConfigurationProperties(prefix = "app")
@Validated
public record AppProperties(@NotNull Ai ai) {

    /** Le chiavi restano nel backend: l'interfaccia sa solo se ci sono, mai quali sono. */
    public record Ai(@NotNull @Pattern(regexp = "anthropic|openai") String chatProvider, String anthropicApiKey, String openaiApiKey) {

        public boolean hasAnthropicKey() {
            return anthropicApiKey != null && !anthropicApiKey.isBlank();
        }

        public boolean hasOpenaiKey() {
            return openaiApiKey != null && !openaiApiKey.isBlank();
        }

        @Override
        public String toString() {
            return "Ai[chatProvider=" + chatProvider + ", chiavi nascoste]";
        }
    }
}
