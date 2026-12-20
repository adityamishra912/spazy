package com.spazy.api.controller;

import com.spazy.api.model.User;
import com.spazy.api.repository.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.time.Instant;
import java.util.Locale;

@RestController
@RequestMapping("/api/users")
public class ProfileController {
    private final UserRepository users;

    public ProfileController(UserRepository users) {
        this.users = users;
    }

    @GetMapping("/me")
    public ProfileResponse myProfile() {
        return ProfileResponse.from(findCurrentUser());
    }

    @PatchMapping("/me")
    @Transactional
    public ProfileResponse updateMyProfile(@Valid @RequestBody UpdateProfileRequest request) {
        User user = findCurrentUser();
        String username = request.username().trim();

        if (!user.getUsername().equalsIgnoreCase(username)
                && users.existsByUsernameIgnoreCase(username)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This username is already taken.");
        }

        validateAvatarUrl(request.avatarUrl());

        user.setName(request.name().trim());
        user.setUsername(username);
        user.setBio(blankToNull(request.bio()));
        user.setAvatarUrl(blankToNull(request.avatarUrl()));

        try {
            users.flush();
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This username is already taken.");
        }

        return ProfileResponse.from(user);
    }

    @GetMapping("/{username}")
    public PublicProfileResponse publicProfile(@PathVariable String username) {
        User user = users.findByUsernameIgnoreCase(username.trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profile not found."));
        return PublicProfileResponse.from(user);
    }

    private User findCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }

        String email = null;
        Object principal = authentication.getPrincipal();
        if (principal instanceof String value) {
            email = value;
        } else if (principal instanceof OAuth2User googleUser) {
            email = googleUser.getAttribute("email");
        }

        if (email == null || email.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }

        return users.findByEmailIgnoreCase(email.trim().toLowerCase(Locale.ROOT))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private static void validateAvatarUrl(String value) {
        if (value == null || value.isBlank()) return;
        try {
            URI uri = URI.create(value.trim());
            if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getHost() == null) {
                throw new IllegalArgumentException();
            }
        } catch (IllegalArgumentException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Avatar URL must be a valid HTTPS URL.");
        }
    }

    public record UpdateProfileRequest(
            @NotBlank @Size(min = 1, max = 80) String name,
            @NotBlank @Size(min = 3, max = 24)
            @Pattern(regexp = "^[a-zA-Z0-9_.]+$") String username,
            @Size(max = 280) String bio,
            @Size(max = 2048) String avatarUrl
    ) {}

    public record ProfileResponse(
            String id, String name, String username, String email,
            String avatarUrl, String bio, String authMode, Instant createdAt
    ) {
        static ProfileResponse from(User user) {
            return new ProfileResponse(
                    user.getId().toString(), user.getName(), user.getUsername(),
                    user.getEmail(), user.getAvatarUrl(), user.getBio(),
                    user.getAuthMode().name(), user.getCreatedAt()
            );
        }
    }

    public record PublicProfileResponse(
            String id, String name, String username,
            String avatarUrl, String bio, Instant createdAt
    ) {
        static PublicProfileResponse from(User user) {
            return new PublicProfileResponse(
                    user.getId().toString(), user.getName(), user.getUsername(),
                    user.getAvatarUrl(), user.getBio(), user.getCreatedAt()
            );
        }
    }
}
