package com.jobtrack.api.common;

/** Something doesn't exist, or belongs to another user. Becomes HTTP 404. */
public class NotFoundException extends RuntimeException {

    public NotFoundException(String message) {
        super(message);
    }
}
