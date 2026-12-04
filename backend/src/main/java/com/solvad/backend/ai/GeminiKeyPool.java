package com.solvad.backend.ai;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;

import java.time.Clock;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLongArray;
import java.util.function.Function;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Holds every configured Gemini API key and rotates between them.
 *
 * Keys are read from GEMINI_KEY (via gemini.key), then GEMINI_KEY_2, GEMINI_KEY_3, ... up to
 * GEMINI_KEY_{MAX_KEYS}. Gaps and blank values are skipped, so removing one key does not hide
 * the ones after it. Requests start on a different key each time (round robin). When Google
 * rejects a key for quota or rate limits (HTTP 429) or because the key is invalid, that key is
 * set aside for a cooldown and the same request is retried with the next key.
 *
 * Keys are only ever logged by their position (#1, #2, ...), never by value.
 */
@Component
public class GeminiKeyPool {

    private static final Logger log = LoggerFactory.getLogger(GeminiKeyPool.class);

    static final int MAX_KEYS = 20;
    static final Duration DEFAULT_RATE_LIMIT_COOLDOWN = Duration.ofSeconds(60);
    static final Duration INVALID_KEY_COOLDOWN = Duration.ofHours(1);

    // Google's 429 body carries RetryInfo, e.g. "retryDelay": "33s" or "12.5s".
    private static final Pattern RETRY_DELAY = Pattern.compile("\"retryDelay\"\\s*:\\s*\"(\\d+(?:\\.\\d+)?)s\"");

    private final List<String> keys;
    private final AtomicLongArray coolingUntilMillis;
    private final AtomicInteger cursor = new AtomicInteger();
    private final Clock clock;

    @Autowired
    public GeminiKeyPool(Environment environment) {
        this(loadKeys(environment), Clock.systemUTC());
    }

    GeminiKeyPool(List<String> keys, Clock clock) {
        if (keys.isEmpty()) {
            throw new IllegalStateException("No Gemini API key configured. Set GEMINI_KEY.");
        }
        this.keys = List.copyOf(keys);
        this.coolingUntilMillis = new AtomicLongArray(this.keys.size());
        this.clock = clock;
        log.info("Gemini key pool loaded with {} key(s)", this.keys.size());
    }

    static List<String> loadKeys(Environment environment) {
        Set<String> found = new LinkedHashSet<>(); // drops duplicates, keeps order
        addIfPresent(found, environment.getProperty("gemini.key"));
        for (int i = 2; i <= MAX_KEYS; i++) {
            addIfPresent(found, environment.getProperty("GEMINI_KEY_" + i));
        }
        return new ArrayList<>(found);
    }

    private static void addIfPresent(Set<String> keys, String value) {
        if (value != null && !value.isBlank()) {
            keys.add(value.trim());
        }
    }

    public int size() {
        return keys.size();
    }

    /**
     * Runs the request with a key from the pool. If Google rejects that key for quota, rate limit
     * or validity reasons, the key is cooled down and the request is retried with the next one.
     * Any other error is rethrown unchanged.
     *
     * @throws IllegalStateException when every key was rejected
     */
    public <T> T execute(Function<String, T> request) {
        HttpClientErrorException lastRejection = null;

        for (int index : attemptOrder()) {
            try {
                return request.apply(keys.get(index));
            } catch (HttpClientErrorException e) {
                Duration cooldown = cooldownFor(e);
                if (cooldown == null) {
                    throw e; // not a key problem, another key would fail the same way
                }
                coolingUntilMillis.set(index, clock.millis() + cooldown.toMillis());
                lastRejection = e;
                log.warn("Gemini key #{} of {} rejected (HTTP {}); cooling down for {}s",
                        index + 1, keys.size(), e.getStatusCode().value(), cooldown.toSeconds());
            }
        }

        throw new IllegalStateException(
                "All " + keys.size() + " Gemini API key(s) are rate-limited, out of quota or invalid", lastRejection);
    }

    /**
     * Keys not cooling down, in round-robin order. If every key is cooling down, the one whose
     * cooldown ends soonest is tried anyway, so a pool is never stricter than a single key was.
     */
    private List<Integer> attemptOrder() {
        int size = keys.size();
        int start = Math.floorMod(cursor.getAndIncrement(), size);
        long now = clock.millis();

        List<Integer> order = new ArrayList<>(size);
        int soonest = start;
        for (int i = 0; i < size; i++) {
            int index = (start + i) % size;
            long until = coolingUntilMillis.get(index);
            if (until <= now) {
                order.add(index);
            } else if (until < coolingUntilMillis.get(soonest)) {
                soonest = index;
            }
        }
        if (order.isEmpty()) {
            order.add(soonest);
        }
        return order;
    }

    /** How long to set a key aside after this error, or null if the error is not about the key. */
    static Duration cooldownFor(HttpClientErrorException e) {
        int status = e.getStatusCode().value();
        if (status == 429) {
            return parseRetryDelay(e.getResponseBodyAsString()).orElse(DEFAULT_RATE_LIMIT_COOLDOWN);
        }
        if (status == 401 || status == 403
                || (status == 400 && e.getResponseBodyAsString().contains("API_KEY_INVALID"))) {
            return INVALID_KEY_COOLDOWN;
        }
        return null;
    }

    private static Optional<Duration> parseRetryDelay(String body) {
        if (body == null) {
            return Optional.empty();
        }
        Matcher matcher = RETRY_DELAY.matcher(body);
        if (!matcher.find()) {
            return Optional.empty();
        }
        long millis = (long) Math.ceil(Double.parseDouble(matcher.group(1)) * 1000);
        return Optional.of(Duration.ofMillis(Math.max(millis, 1000)));
    }
}
