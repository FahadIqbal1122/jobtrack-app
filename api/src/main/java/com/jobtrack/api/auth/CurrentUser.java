package com.jobtrack.api.auth;

import java.util.UUID;

import org.springframework.security.oauth2.jwt.Jwt;

/** Reads the logged-in user's id from the validated access token ("sub" claim). */
public final class CurrentUser {

    private CurrentUser() {
    }

    public static UUID id(Jwt jwt) {
        return UUID.fromString(jwt.getSubject());
    }
}
