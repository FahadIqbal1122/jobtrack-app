package com.jobtrack.api.applications;

import java.net.URI;
import java.util.List;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.jobtrack.api.applications.ApplicationDtos.ApplicationResponse;
import com.jobtrack.api.applications.ApplicationDtos.CreateApplicationRequest;
import com.jobtrack.api.applications.ApplicationDtos.UpdateApplicationRequest;
import com.jobtrack.api.auth.CurrentUser;

import jakarta.validation.Valid;

/**
 * HTTP layer only: read the request, call the service, shape the response.
 * Every endpoint requires a valid access token (see SecurityConfig).
 */
@RestController
@RequestMapping("/api/v1/applications")
public class ApplicationController {

    private final ApplicationService service;

    public ApplicationController(ApplicationService service) {
        this.service = service;
    }

    /** GET /api/v1/applications?status=INTERVIEW&q=google&sort=-appliedAt */
    @GetMapping
    public List<ApplicationResponse> list(@AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) Status status,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "-createdAt") String sort) {
        return service.list(CurrentUser.id(jwt), status, q, sort);
    }

    /** POST → 201 Created, with a Location header pointing at the new application. */
    @PostMapping
    public ResponseEntity<ApplicationResponse> create(@AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody CreateApplicationRequest request) {
        ApplicationResponse created = service.create(CurrentUser.id(jwt), request);
        return ResponseEntity.created(URI.create("/api/v1/applications/" + created.id())).body(created);
    }

    /** GET one, including its status history. */
    @GetMapping("/{id}")
    public ApplicationResponse get(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return service.get(CurrentUser.id(jwt), id);
    }

    /** PATCH: change only the fields sent. Changing "status" adds a history entry. */
    @PatchMapping("/{id}")
    public ApplicationResponse update(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
            @Valid @RequestBody UpdateApplicationRequest request) {
        return service.update(CurrentUser.id(jwt), id, request);
    }

    /** DELETE → 204 No Content. */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        service.delete(CurrentUser.id(jwt), id);
        return ResponseEntity.noContent().build();
    }
}
