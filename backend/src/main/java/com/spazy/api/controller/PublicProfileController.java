package com.spazy.api.controller;

import com.spazy.api.model.User;
import com.spazy.api.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.time.Instant;

@RestController
@RequestMapping("/api/profiles")
public class PublicProfileController {
    private final UserRepository users;
    public PublicProfileController(UserRepository users) { this.users = users; }

    @GetMapping("/{username}")
    public PublicProfileResponse getPublicProfile(@PathVariable String username) {
        User user = users.findByUsernameIgnoreCase(username.trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profile not found."));
        return new PublicProfileResponse(user.getId().toString(), user.getName(), user.getUsername(),
                user.getAvatarUrl(), user.getBio(), user.getCreatedAt());
    }

    public record PublicProfileResponse(String id, String name, String username,
            String avatarUrl, String bio, Instant createdAt) {}
}
