package com.spazy.api.controller;

import com.spazy.api.model.User;
import com.spazy.api.repository.UserRepository;
import java.time.Instant;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/profiles")
public class PublicProfileController {
    private final UserRepository users;
    private final JdbcTemplate jdbc;

    public PublicProfileController(UserRepository users, JdbcTemplate jdbc) {
        this.users = users;
        this.jdbc = jdbc;
    }

    @GetMapping("/{username}")
    public PublicProfileResponse getPublicProfile(@PathVariable String username) {
        User user = users.findByUsernameIgnoreCase(username.trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profile not found."));
        Integer posts = jdbc.queryForObject("select count(*) from public.posts where user_id=?", Integer.class, user.getId());
        Integer followers = jdbc.queryForObject("select count(*) from public.user_follows where following_id=?", Integer.class, user.getId());
        Integer following = jdbc.queryForObject("select count(*) from public.user_follows where follower_id=?", Integer.class, user.getId());
        UUID viewerId = currentUserIdOrNull();
        boolean isFollowing = false;
        if (viewerId != null && !viewerId.equals(user.getId())) {
            Boolean value = jdbc.queryForObject(
                    "select exists(select 1 from public.user_follows where follower_id=? and following_id=?)",
                    Boolean.class, viewerId, user.getId());
            isFollowing = Boolean.TRUE.equals(value);
        }
        return new PublicProfileResponse(user.getId().toString(), user.getName(), user.getUsername(),
                user.getAvatarUrl(), user.getBio(), user.getCreatedAt(),
                posts == null ? 0 : posts, followers == null ? 0 : followers,
                following == null ? 0 : following, isFollowing);
    }

    private UUID currentUserIdOrNull() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) return null;
        Object principal = auth.getPrincipal();
        String email = principal instanceof String value ? value
                : principal instanceof OAuth2User google ? google.getAttribute("email") : null;
        if (email == null || email.isBlank() || "anonymousUser".equals(email)) return null;
        return users.findByEmailIgnoreCase(email.trim()).map(User::getId).orElse(null);
    }

    public record PublicProfileResponse(String id, String name, String username,
            String avatarUrl, String bio, Instant createdAt, int postCount,
            int followerCount, int followingCount, boolean following) {}
}
