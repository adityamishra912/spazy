package com.spazy.api.controller;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.spazy.api.model.User;
import com.spazy.api.repository.UserRepository;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/search")
public class SearchController {
    private static final TypeReference<List<Map<String, Object>>> CONTENT_TYPE = new TypeReference<>() {};
    private final JdbcTemplate jdbc;
    private final UserRepository users;
    private final ObjectMapper mapper;

    public SearchController(JdbcTemplate jdbc, UserRepository users, ObjectMapper mapper) {
        this.jdbc = jdbc;
        this.users = users;
        this.mapper = mapper;
    }

    @GetMapping
    public SearchResponse search(
            @RequestParam(defaultValue = "") String q,
            @RequestParam(defaultValue = "ALL") String type,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        User viewer = currentUser();
        String query = q == null ? "" : q.trim();
        if (query.length() > 100) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Search text must be 100 characters or fewer.");
        String normalized = type.trim().toUpperCase();
        if (!List.of("ALL", "PEOPLE", "POSTS").contains(normalized))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Type must be ALL, PEOPLE or POSTS.");
        if (query.isBlank()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter something to search for.");
        int safePage = Math.max(0, page);
        int safeSize = Math.min(20, Math.max(1, size));
        String pattern = "%" + query + "%";

        List<PersonResult> people = List.of();
        List<SocialPost> posts = List.of();
        int peopleCount = 0;
        int postsCount = 0;

        if ("ALL".equals(normalized) || "PEOPLE".equals(normalized)) {
            peopleCount = count("select count(*) from public.users u where u.id <> ? and (u.name ilike ? or u.username ilike ?)",
                    viewer.getId(), pattern, pattern);
            people = jdbc.query("""
                    select u.id::text, u.name, u.username, u.avatar_url, u.bio,
                           exists(select 1 from public.user_follows f where f.follower_id=? and f.following_id=u.id) as following,
                           (select count(*) from public.user_follows followers where followers.following_id=u.id) as follower_count
                    from public.users u
                    where u.id <> ? and (u.name ilike ? or u.username ilike ?)
                    order by follower_count desc, u.name asc
                    limit ? offset ?
                    """, (rs, row) -> new PersonResult(rs.getString("id"), rs.getString("name"),
                    rs.getString("username"), rs.getString("avatar_url"), rs.getString("bio"),
                    rs.getBoolean("following"), rs.getLong("follower_count")),
                    viewer.getId(), viewer.getId(), pattern, pattern, safeSize, safePage * safeSize);
        }

        if ("ALL".equals(normalized) || "POSTS".equals(normalized)) {
            String matching = """
                    exists (
                      select 1 from jsonb_array_elements(p.content) as blocks(block)
                      where (block->>'type'='text' and block->>'text' ilike ?)
                         or (block->>'type'='code' and block->>'code' ilike ?)
                    )
                    """;
            postsCount = count("select count(*) from public.posts p where " + matching, pattern, pattern);
            String sql = """
                    select p.id::text as id, p.user_id::text as user_id, p.content::text as content,
                           p.created_at, u.name, u.username, u.avatar_url,
                           (select count(*) from public.post_likes l where l.post_id=p.id) as like_count,
                           (select count(*) from public.post_comments c where c.post_id=p.id) as comment_count,
                           exists(select 1 from public.post_likes mine where mine.post_id=p.id and mine.user_id=?) as liked_by_me
                    from public.posts p join public.users u on u.id=p.user_id
                    where """ + " " + matching + " order by p.created_at desc limit ? offset ?";
            posts = jdbc.query(sql, (rs, row) -> mapPost(rs), viewer.getId(),
                    pattern, pattern, safeSize, safePage * safeSize);
        }
        return new SearchResponse(people, posts, peopleCount, postsCount, safePage, safeSize);
    }

    @GetMapping("/suggestions")
    public SuggestionsResponse suggestions(
            @RequestParam(defaultValue = "6") int peopleLimit,
            @RequestParam(defaultValue = "5") int postLimit) {
        User viewer = currentUser();
        int safePeople = Math.min(10, Math.max(1, peopleLimit));
        int safePosts = Math.min(10, Math.max(1, postLimit));
        List<PersonResult> people = jdbc.query("""
                select u.id::text, u.name, u.username, u.avatar_url, u.bio,
                       exists(select 1 from public.user_follows f where f.follower_id=? and f.following_id=u.id) as following,
                       (select count(*) from public.user_follows followers where followers.following_id=u.id) as follower_count
                from public.users u
                where u.id <> ?
                  and not exists(select 1 from public.user_follows f where f.follower_id=? and f.following_id=u.id)
                order by follower_count desc, u.created_at desc
                limit ?
                """, (rs, row) -> new PersonResult(rs.getString("id"), rs.getString("name"),
                rs.getString("username"), rs.getString("avatar_url"), rs.getString("bio"),
                rs.getBoolean("following"), rs.getLong("follower_count")),
                viewer.getId(), viewer.getId(), viewer.getId(), safePeople);
        List<SocialPost> posts = jdbc.query("""
                select p.id::text as id, p.user_id::text as user_id, p.content::text as content,
                       p.created_at, u.name, u.username, u.avatar_url,
                       (select count(*) from public.post_likes l where l.post_id=p.id) as like_count,
                       (select count(*) from public.post_comments c where c.post_id=p.id) as comment_count,
                       exists(select 1 from public.post_likes mine where mine.post_id=p.id and mine.user_id=?) as liked_by_me
                from public.posts p join public.users u on u.id=p.user_id
                order by p.created_at desc limit ?
                """, (rs, row) -> mapPost(rs), viewer.getId(), safePosts);
        return new SuggestionsResponse(people, posts);
    }

    private int count(String sql, Object... args) {
        Long value = jdbc.queryForObject(sql, Long.class, args);
        return value == null ? 0 : Math.toIntExact(value);
    }

    private SocialPost mapPost(java.sql.ResultSet rs) throws java.sql.SQLException {
        try {
            return new SocialPost(rs.getString("id"), rs.getString("user_id"), rs.getString("name"),
                    rs.getString("username"), rs.getString("avatar_url"),
                    mapper.readValue(rs.getString("content"), CONTENT_TYPE),
                    rs.getTimestamp("created_at").toInstant(), rs.getInt("like_count"),
                    rs.getInt("comment_count"), rs.getBoolean("liked_by_me"));
        } catch (java.io.IOException exception) {
            throw new java.sql.SQLException("Could not decode post content.", exception);
        }
    }

    private User currentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        Object principal = auth.getPrincipal();
        String email = principal instanceof String value ? value
                : principal instanceof OAuth2User google ? google.getAttribute("email") : null;
        if (email == null || email.isBlank()) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        return users.findByEmailIgnoreCase(email.trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }

    public record SearchResponse(List<PersonResult> people, List<SocialPost> posts,
            int peopleCount, int postsCount, int page, int size) {}
    public record SuggestionsResponse(List<PersonResult> people, List<SocialPost> posts) {}
    public record PersonResult(String id, String name, String username, String avatarUrl,
            String bio, boolean following, long followerCount) {}
    public record SocialPost(String id, String userId, String authorName, String authorUsername,
            String authorAvatarUrl, List<Map<String, Object>> content, Instant createdAt,
            int likeCount, int commentCount, boolean likedByMe) {}
}
