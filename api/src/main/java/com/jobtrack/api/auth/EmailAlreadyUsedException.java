package com.jobtrack.api.auth;

/** Thrown when registering with an email that already has an account. Becomes HTTP 409. */
public class EmailAlreadyUsedException extends RuntimeException {

    public EmailAlreadyUsedException() {
        super("An account with this email already exists");
    }
}
