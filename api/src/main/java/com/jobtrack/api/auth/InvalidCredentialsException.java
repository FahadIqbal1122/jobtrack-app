package com.jobtrack.api.auth;

/**
 * Wrong email/password, or a missing/invalid refresh token. Becomes HTTP 401.
 * The message is deliberately vague so attackers can't learn which emails are registered.
 */
public class InvalidCredentialsException extends RuntimeException {

    public InvalidCredentialsException() {
        super("Invalid credentials");
    }
}
