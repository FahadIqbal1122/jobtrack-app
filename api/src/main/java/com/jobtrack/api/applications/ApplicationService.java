package com.jobtrack.api.applications;

import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.jobtrack.api.applications.ApplicationDtos.ApplicationResponse;
import com.jobtrack.api.applications.ApplicationDtos.CreateApplicationRequest;
import com.jobtrack.api.applications.ApplicationDtos.UpdateApplicationRequest;
import com.jobtrack.api.common.BadRequestException;
import com.jobtrack.api.common.NotFoundException;
import com.jobtrack.api.users.UserRepository;

/**
 * Business logic for job applications. Every method takes the current user's id,
 * so a user can only ever see or change their own applications.
 */
@Service
public class ApplicationService {

    /** Fields the list can be sorted by. Anything else is rejected (never pass user input straight into a query). */
    private static final Set<String> SORTABLE = Set.of("createdAt", "updatedAt", "appliedAt", "company");

    private final JobApplicationRepository applications;
    private final UserRepository users;

    public ApplicationService(JobApplicationRepository applications, UserRepository users) {
        this.applications = applications;
        this.users = users;
    }

    @Transactional(readOnly = true)
    public List<ApplicationResponse> list(UUID userId, Status status, String query, String sort) {
        String pattern = (query == null || query.isBlank())
                ? null
                : "%" + query.trim().toLowerCase(Locale.ROOT) + "%";
        return applications.search(userId, status, pattern, parseSort(sort)).stream()
                .map(ApplicationResponse::summary)
                .toList();
    }

    @Transactional(readOnly = true)
    public ApplicationResponse get(UUID userId, UUID id) {
        return ApplicationResponse.withHistory(findOwned(userId, id));
    }

    @Transactional
    public ApplicationResponse create(UUID userId, CreateApplicationRequest req) {
        JobApplication app = new JobApplication();
        app.setUser(users.getReferenceById(userId));   // a reference: no extra SELECT for the user
        app.setCompany(req.company().trim());
        app.setRole(req.role().trim());
        app.setLocation(req.location());
        app.setJobUrl(req.jobUrl());
        app.setSource(req.source());
        app.setSalaryMin(req.salaryMin());
        app.setSalaryMax(req.salaryMax());
        app.setAppliedAt(req.appliedAt());
        app.setNotes(req.notes());

        Status initial = req.status() != null ? req.status() : Status.APPLIED;
        app.setStatus(initial);
        app.addEvent(new StatusEvent(null, initial));   // history starts with the first status

        // saveAndFlush runs the INSERT now, so generated values (ids, timestamps) are filled in.
        return ApplicationResponse.withHistory(applications.saveAndFlush(app));
    }

    @Transactional
    public ApplicationResponse update(UUID userId, UUID id, UpdateApplicationRequest req) {
        JobApplication app = findOwned(userId, id);

        // PATCH semantics: only change what was sent.
        if (req.company() != null) app.setCompany(req.company().trim());
        if (req.role() != null) app.setRole(req.role().trim());
        if (req.location() != null) app.setLocation(req.location());
        if (req.jobUrl() != null) app.setJobUrl(req.jobUrl());
        if (req.source() != null) app.setSource(req.source());
        if (req.salaryMin() != null) app.setSalaryMin(req.salaryMin());
        if (req.salaryMax() != null) app.setSalaryMax(req.salaryMax());
        if (req.appliedAt() != null) app.setAppliedAt(req.appliedAt());
        if (req.notes() != null) app.setNotes(req.notes());

        if (req.status() != null && req.status() != app.getStatus()) {
            app.addEvent(new StatusEvent(app.getStatus(), req.status()));
            app.setStatus(req.status());
        }

        // Check the range after merging, e.g. only salaryMin was sent but it's above the stored max.
        if (app.getSalaryMin() != null && app.getSalaryMax() != null && app.getSalaryMin() > app.getSalaryMax()) {
            throw new BadRequestException("salaryMin must not be greater than salaryMax");
        }

        // No save() needed: the entity is "managed", so JPA writes the changes at commit.
        // flush() writes them now so updatedAt and the new event's timestamp are in the response.
        applications.flush();
        return ApplicationResponse.withHistory(app);
    }

    @Transactional
    public void delete(UUID userId, UUID id) {
        applications.delete(findOwned(userId, id));
    }

    private JobApplication findOwned(UUID userId, UUID id) {
        // Another user's application gives the same 404 as a missing one: don't reveal that it exists.
        return applications.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new NotFoundException("Application not found"));
    }

    /** "createdAt" = ascending, "-createdAt" = descending. Missing dates sort last. */
    static Sort parseSort(String sort) {
        String value = (sort == null || sort.isBlank()) ? "-createdAt" : sort.trim();
        boolean descending = value.startsWith("-");
        String field = descending ? value.substring(1) : value;
        if (!SORTABLE.contains(field)) {
            throw new BadRequestException("sort must be one of " + SORTABLE + ", optionally prefixed with '-'");
        }
        Sort.Order order = descending ? Sort.Order.desc(field) : Sort.Order.asc(field);
        return Sort.by(order.nullsLast());
    }
}
