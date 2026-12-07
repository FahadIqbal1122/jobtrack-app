package com.jobtrack.api.applications;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;

/** The dates the dashboard needs from one application (filled by a JPQL "select new ..." query). */
public record ActivityDates(LocalDate appliedAt, Instant createdAt) {

    /** The day this application counts for: the date applied, or the day it was added if that's missing. */
    public LocalDate effectiveDate() {
        return appliedAt != null ? appliedAt : createdAt.atZone(ZoneOffset.UTC).toLocalDate();
    }
}
