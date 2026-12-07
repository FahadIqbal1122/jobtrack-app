package com.jobtrack.api.applications;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import org.hibernate.validator.constraints.URL;

import com.fasterxml.jackson.annotation.JsonInclude;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

/** Request and response shapes for /api/v1/applications. */
public final class ApplicationDtos {

    private ApplicationDtos() {
    }

    /** POST body. company and role are required; status defaults to APPLIED. */
    public record CreateApplicationRequest(
            @NotBlank @Size(max = 255) String company,
            @NotBlank @Size(max = 255) String role,
            @Size(max = 255) String location,
            @URL @Size(max = 2048) String jobUrl,
            @Size(max = 100) String source,
            @PositiveOrZero Integer salaryMin,
            @PositiveOrZero Integer salaryMax,
            Status status,
            LocalDate appliedAt,
            @Size(max = 5000) String notes) {

        @AssertTrue(message = "salaryMin must not be greater than salaryMax")
        public boolean isSalaryRangeValid() {
            return salaryMin == null || salaryMax == null || salaryMin <= salaryMax;
        }
    }

    /**
     * PATCH body. Every field is optional: only the fields you send are changed.
     * Sending a new status records a StatusEvent in the history.
     */
    public record UpdateApplicationRequest(
            @Pattern(regexp = ".*\\S.*", message = "must not be blank") @Size(max = 255) String company,
            @Pattern(regexp = ".*\\S.*", message = "must not be blank") @Size(max = 255) String role,
            @Size(max = 255) String location,
            @URL @Size(max = 2048) String jobUrl,
            @Size(max = 100) String source,
            @PositiveOrZero Integer salaryMin,
            @PositiveOrZero Integer salaryMax,
            Status status,
            LocalDate appliedAt,
            @Size(max = 5000) String notes) {
    }

    public record StatusEventResponse(Status fromStatus, Status toStatus, Instant changedAt) {
        static StatusEventResponse from(StatusEvent e) {
            return new StatusEventResponse(e.getFromStatus(), e.getToStatus(), e.getChangedAt());
        }
    }

    /**
     * One application. "events" (status history) is included only in single-application responses;
     * the list endpoint leaves it out (null fields are not written to the JSON).
     */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record ApplicationResponse(
            UUID id, String company, String role, String location, String jobUrl, String source,
            Integer salaryMin, Integer salaryMax, Status status, LocalDate appliedAt, String notes,
            Instant createdAt, Instant updatedAt, List<StatusEventResponse> events) {

        static ApplicationResponse summary(JobApplication a) {
            return of(a, null);
        }

        static ApplicationResponse withHistory(JobApplication a) {
            return of(a, a.getEvents().stream().map(StatusEventResponse::from).toList());
        }

        private static ApplicationResponse of(JobApplication a, List<StatusEventResponse> events) {
            return new ApplicationResponse(a.getId(), a.getCompany(), a.getRole(), a.getLocation(),
                    a.getJobUrl(), a.getSource(), a.getSalaryMin(), a.getSalaryMax(), a.getStatus(),
                    a.getAppliedAt(), a.getNotes(), a.getCreatedAt(), a.getUpdatedAt(), events);
        }
    }
}
