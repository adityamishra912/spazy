package com.spazy.api.service;

import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

public final class PasswordPolicy {
    private static final Pattern UPPER = Pattern.compile("[A-Z]");
    private static final Pattern LOWER = Pattern.compile("[a-z]");
    private static final Pattern DIGIT = Pattern.compile("[0-9]");

    private PasswordPolicy() {}

    public static void validate(String password) {
        if (password == null || password.length() < 10 || password.length() > 100
                || !UPPER.matcher(password).find()
                || !LOWER.matcher(password).find()
                || !DIGIT.matcher(password).find()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Password must be 10–100 characters and include uppercase, lowercase and a number.");
        }
    }
}
