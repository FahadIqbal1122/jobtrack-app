package com.jobtrack.api.common;

/** The request is well-formed JSON but breaks a business rule. Becomes HTTP 400. */
public class BadRequestException extends RuntimeException {

    public BadRequestException(String message) {
        super(message);
    }
}
