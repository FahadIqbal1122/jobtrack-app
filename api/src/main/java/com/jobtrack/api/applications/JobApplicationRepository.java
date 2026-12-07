package com.jobtrack.api.applications;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface JobApplicationRepository extends JpaRepository<JobApplication, UUID> {

    /** Always filter by user: this is what keeps each user's data private. */
    Optional<JobApplication> findByIdAndUserId(UUID id, UUID userId);

    /**
     * The list endpoint's query. status and pattern are optional: passing null skips that filter.
     * pattern is a lower-case LIKE pattern such as "%google%", matched against company and role.
     */
    @Query("""
            select a from JobApplication a
            where a.user.id = :userId
              and (:status is null or a.status = :status)
              and (:pattern is null or lower(a.company) like :pattern or lower(a.role) like :pattern)
            """)
    List<JobApplication> search(UUID userId, Status status, String pattern, Sort sort);

    // ---- queries for the dashboard (/stats) ----

    /** One row per status the user has, e.g. (APPLIED, 4), (INTERVIEW, 2). Counted by the database. */
    @Query("select a.status as status, count(a) as count from JobApplication a where a.user.id = :userId group by a.status")
    List<StatusCount> countByStatus(UUID userId);

    /** Just the two dates per application (not whole entities), to group applications by week. */
    @Query("select new com.jobtrack.api.applications.ActivityDates(a.appliedAt, a.createdAt) "
            + "from JobApplication a where a.user.id = :userId")
    List<ActivityDates> activityDates(UUID userId);

    /** A "projection": Spring Data fills this interface from the query's aliases (status, count). */
    interface StatusCount {
        Status getStatus();

        long getCount();
    }
}
