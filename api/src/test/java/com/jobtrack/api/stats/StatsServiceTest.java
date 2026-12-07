package com.jobtrack.api.stats;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;

import org.junit.jupiter.api.Test;

import com.jobtrack.api.applications.ActivityDates;
import com.jobtrack.api.stats.StatsResponse.WeekCount;

/**
 * A plain unit test: no Spring, no database, runs in milliseconds.
 * "Today" is fixed with a Clock so the week maths is predictable.
 */
class StatsServiceTest {

    // Wednesday 9 December 2026 → the current week starts Monday 7 December.
    private final Clock clock = Clock.fixed(Instant.parse("2026-12-09T10:00:00Z"), ZoneOffset.UTC);
    private final StatsService service = new StatsService(null, clock);

    @Test
    void bucketsIntoLastEightMondayWeeksOldestFirst() {
        List<WeekCount> weeks = service.perWeek(List.of(
                applied("2026-12-07"),                  // this week (Monday)
                applied("2026-12-13"),                  // this week (Sunday)
                applied("2026-12-06"),                  // last week (Sunday)
                applied("2026-10-01"),                  // older than 8 weeks → ignored
                new ActivityDates(null, Instant.parse("2026-12-08T23:00:00Z"))));   // no appliedAt → created date

        assertThat(weeks).hasSize(8);
        assertThat(weeks.getFirst().weekStart()).isEqualTo(LocalDate.parse("2026-10-19"));
        assertThat(weeks.getLast()).isEqualTo(new WeekCount(LocalDate.parse("2026-12-07"), 3));
        assertThat(weeks.get(6)).isEqualTo(new WeekCount(LocalDate.parse("2026-11-30"), 1));
        assertThat(weeks.stream().mapToLong(WeekCount::count).sum()).isEqualTo(4);
    }

    private static ActivityDates applied(String date) {
        return new ActivityDates(LocalDate.parse(date), Instant.parse("2026-01-01T00:00:00Z"));
    }
}
