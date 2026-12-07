package com.jobtrack.api.stats;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.jobtrack.api.applications.ActivityDates;
import com.jobtrack.api.applications.JobApplicationRepository;
import com.jobtrack.api.applications.Status;
import com.jobtrack.api.stats.StatsResponse.WeekCount;

@Service
public class StatsService {

    static final int WEEKS = 8;
    private static final Set<Status> RESPONDED = Set.of(Status.INTERVIEW, Status.OFFER, Status.REJECTED);

    private final JobApplicationRepository applications;
    private final Clock clock;

    // A Clock is injected (instead of calling LocalDate.now()) so "today" can be fixed in unit tests.
    // With two constructors Spring can't guess which one to use, so @Autowired marks the one for Spring.
    @Autowired
    public StatsService(JobApplicationRepository applications) {
        this(applications, Clock.systemUTC());
    }

    StatsService(JobApplicationRepository applications, Clock clock) {
        this.applications = applications;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public StatsResponse forUser(UUID userId) {
        // Start every status at 0 so the chart always shows all six, in pipeline order.
        Map<Status, Long> byStatus = new EnumMap<>(Status.class);
        for (Status s : Status.values()) byStatus.put(s, 0L);
        applications.countByStatus(userId).forEach(row -> byStatus.put(row.getStatus(), row.getCount()));

        long total = byStatus.values().stream().mapToLong(Long::longValue).sum();
        long applied = total - byStatus.get(Status.WISHLIST);
        long responded = RESPONDED.stream().mapToLong(byStatus::get).sum();
        Double responseRate = applied == 0 ? null : (double) responded / applied;

        return new StatsResponse(total, byStatus, perWeek(applications.activityDates(userId)),
                applied, responded, responseRate);
    }

    /** Buckets applications into the last 8 Monday-to-Sunday weeks; older ones are ignored. */
    List<WeekCount> perWeek(List<ActivityDates> dates) {
        LocalDate thisMonday = LocalDate.now(clock).with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        Map<LocalDate, Long> counts = new LinkedHashMap<>();
        for (int i = WEEKS - 1; i >= 0; i--) {
            counts.put(thisMonday.minusWeeks(i), 0L);   // oldest week first, all starting at 0
        }
        for (ActivityDates d : dates) {
            LocalDate monday = d.effectiveDate().with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
            counts.computeIfPresent(monday, (week, n) -> n + 1);
        }
        List<WeekCount> result = new ArrayList<>();
        counts.forEach((week, n) -> result.add(new WeekCount(week, n)));
        return result;
    }
}
