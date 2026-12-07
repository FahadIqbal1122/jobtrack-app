package com.jobtrack.api.stats;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import com.jobtrack.api.applications.Status;

/**
 * Everything the dashboard shows.
 *
 * @param total        all applications
 * @param byStatus     count for every status (statuses with no applications are 0)
 * @param perWeek      the last 8 weeks, oldest first; weeks start on Monday
 * @param applied      applications that were actually sent (everything except WISHLIST)
 * @param responded    applications that got an answer (INTERVIEW, OFFER or REJECTED)
 * @param responseRate responded / applied, from 0 to 1; null when nothing has been applied to yet
 */
public record StatsResponse(
        long total,
        Map<Status, Long> byStatus,
        List<WeekCount> perWeek,
        long applied,
        long responded,
        Double responseRate) {

    public record WeekCount(LocalDate weekStart, long count) {
    }
}
