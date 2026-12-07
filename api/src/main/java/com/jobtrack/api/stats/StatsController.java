package com.jobtrack.api.stats;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.jobtrack.api.auth.CurrentUser;

@RestController
@RequestMapping("/api/v1/stats")
public class StatsController {

    private final StatsService stats;

    public StatsController(StatsService stats) {
        this.stats = stats;
    }

    /** GET /api/v1/stats → counts per status, applications per week, response rate. */
    @GetMapping
    public StatsResponse get(@AuthenticationPrincipal Jwt jwt) {
        return stats.forUser(CurrentUser.id(jwt));
    }
}
