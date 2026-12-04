package com.solvad.backend.ai;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.web.client.HttpClientErrorException;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;

class GeminiKeyPoolTest {

    /** A clock the test can move forward. */
    private static class MutableClock extends Clock {
        private Instant now = Instant.parse("2026-01-01T00:00:00Z");

        void advance(Duration d) { now = now.plus(d); }
        @Override public Instant instant() { return now; }
        @Override public java.time.ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(java.time.ZoneId zone) { return this; }
    }

    private static HttpClientErrorException error(HttpStatus status, String body) {
        return HttpClientErrorException.create(status, status.getReasonPhrase(), null,
                body.getBytes(StandardCharsets.UTF_8), StandardCharsets.UTF_8);
    }

    private static HttpClientErrorException quota() {
        return error(HttpStatus.TOO_MANY_REQUESTS, "{\"error\":{\"status\":\"RESOURCE_EXHAUSTED\"}}");
    }

    @Test
    void loadsNumberedKeysSkippingGapsBlanksAndDuplicates() {
        MockEnvironment env = new MockEnvironment()
                .withProperty("gemini.key", "k1")
                .withProperty("GEMINI_KEY_2", "k2")
                .withProperty("GEMINI_KEY_3", " ")
                .withProperty("GEMINI_KEY_5", "k5")
                .withProperty("GEMINI_KEY_6", "k1");

        assertEquals(List.of("k1", "k2", "k5"), GeminiKeyPool.loadKeys(env));
    }

    @Test
    void failsWithoutAnyKey() {
        assertThrows(IllegalStateException.class, () -> new GeminiKeyPool(List.of(), Clock.systemUTC()));
    }

    @Test
    void rotatesRoundRobin() {
        GeminiKeyPool pool = new GeminiKeyPool(List.of("a", "b", "c"), new MutableClock());
        List<String> used = new ArrayList<>();
        for (int i = 0; i < 4; i++) {
            used.add(pool.execute(key -> key));
        }
        assertEquals(List.of("a", "b", "c", "a"), used);
    }

    @Test
    void failsOverToNextKeyOnQuotaAndSkipsTheExhaustedKey() {
        GeminiKeyPool pool = new GeminiKeyPool(List.of("a", "b"), new MutableClock());
        List<String> attempted = new ArrayList<>();

        String result = pool.execute(key -> {
            attempted.add(key);
            if (key.equals("a")) throw quota();
            return key;
        });
        assertEquals("b", result);
        assertEquals(List.of("a", "b"), attempted);

        // Next call would start on "b" anyway; the one after would start on "a" but must skip it.
        assertEquals("b", pool.execute(key -> key));
        assertEquals("b", pool.execute(key -> key));
    }

    @Test
    void cooledKeyComesBackAfterRetryDelay() {
        MutableClock clock = new MutableClock();
        GeminiKeyPool pool = new GeminiKeyPool(List.of("a", "b"), clock);
        String body = "{\"error\":{\"details\":[{\"@type\":\"type.googleapis.com/google.rpc.RetryInfo\",\"retryDelay\":\"30s\"}]}}";

        pool.execute(key -> { if (key.equals("a")) throw error(HttpStatus.TOO_MANY_REQUESTS, body); return key; });
        pool.execute(key -> key); // "b"
        assertEquals("b", pool.execute(key -> key)); // "a" still cooling, skipped

        clock.advance(Duration.ofSeconds(31));
        pool.execute(key -> key); // "b"
        assertEquals("a", pool.execute(key -> key));
    }

    @Test
    void throwsWhenEveryKeyIsExhausted() {
        GeminiKeyPool pool = new GeminiKeyPool(List.of("a", "b"), new MutableClock());
        IllegalStateException e = assertThrows(IllegalStateException.class,
                () -> pool.execute(key -> { throw quota(); }));
        assertInstanceOf(HttpClientErrorException.class, e.getCause());
    }

    @Test
    void stillTriesOneKeyWhenAllAreCoolingDown() {
        GeminiKeyPool pool = new GeminiKeyPool(List.of("a"), new MutableClock());
        assertThrows(IllegalStateException.class, () -> pool.execute(key -> { throw quota(); }));

        // A single key in cooldown is still attempted, matching the old single-key behavior.
        assertEquals("a", pool.execute(key -> key));
    }

    @Test
    void doesNotRotateOnErrorsUnrelatedToTheKey() {
        GeminiKeyPool pool = new GeminiKeyPool(List.of("a", "b"), new MutableClock());
        Set<String> attempted = new java.util.HashSet<>();

        assertThrows(HttpClientErrorException.BadRequest.class, () -> pool.execute(key -> {
            attempted.add(key);
            throw error(HttpStatus.BAD_REQUEST, "{\"error\":{\"status\":\"INVALID_ARGUMENT\"}}");
        }));
        assertEquals(1, attempted.size());
    }

    @Test
    void cooldownRules() {
        assertEquals(GeminiKeyPool.DEFAULT_RATE_LIMIT_COOLDOWN, GeminiKeyPool.cooldownFor(quota()));
        assertEquals(Duration.ofMillis(12_500), GeminiKeyPool.cooldownFor(
                error(HttpStatus.TOO_MANY_REQUESTS, "{\"retryDelay\": \"12.5s\"}")));
        assertEquals(GeminiKeyPool.INVALID_KEY_COOLDOWN, GeminiKeyPool.cooldownFor(
                error(HttpStatus.BAD_REQUEST, "{\"reason\":\"API_KEY_INVALID\"}")));
        assertEquals(GeminiKeyPool.INVALID_KEY_COOLDOWN, GeminiKeyPool.cooldownFor(error(HttpStatus.FORBIDDEN, "")));
        assertNull(GeminiKeyPool.cooldownFor(error(HttpStatus.NOT_FOUND, "")));
    }
}
