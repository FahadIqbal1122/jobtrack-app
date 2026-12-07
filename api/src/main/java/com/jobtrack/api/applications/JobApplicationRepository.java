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
}
