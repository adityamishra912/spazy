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
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/social")
public class SocialController {
    private static final TypeReference<List<Map<String, Object>>> CONTENT_TYPE = new TypeReference<>() {};
    private final JdbcTemplate jdbc;
    private final UserRepository users;
    private final ObjectMapper mapper;

    public SocialController(JdbcTemplate jdbc, UserRepository users, ObjectMapper mapper) {
        this.jdbc = jdbc;
        this.users = users;
        this.mapper = mapper;
    }

    @GetMapping("/feed")
    public List<FeedPost> feed(
            @RequestParam(defaultValue = "TRENDING") String type,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        User viewer = currentUser();
        int safePage = Math.max(0, page);
        int safeSize = Math.min(30, Math.max(1, size));
        String normalized = type.trim().toUpperCase();
        String where = "";
        String order;
        if ("FOLLOWING".equals(normalized)) {
            where = " and exists (select 1 from public.user_follows f where f.follower_id = ? and f.following_id = p.user_id)";
            order = "p.created_at desc";
        } else if ("RECENT".equals(normalized)) {
            order = "p.created_at desc";
        } else if ("TRENDING".equals(normalized)) {
            order = "((coalesce(stats.likes,0) * 3 + coalesce(stats.comments,0) * 2 + 1)::numeric / power(greatest(extract(epoch from (now() - p.created_at)) / 3600, 0) + 2, 1.35)) desc, p.created_at desc";
        } else {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Feed type must be TRENDING, FOLLOWING or RECENT.");
        }
        String sql = feedSelect() + " where true " + where + " order by " + order + " limit ? offset ?";
        if ("FOLLOWING".equals(normalized)) {
            return jdbc.query(sql, (rs, row) -> mapPost(rs), viewer.getId(), viewer.getId(), safeSize, safePage * safeSize);
        }
        return jdbc.query(sql, (rs, row) -> mapPost(rs), viewer.getId(), safeSize, safePage * safeSize);
    }

    @GetMapping("/profiles/{username}/posts")
    public List<FeedPost> profilePosts(@PathVariable String username,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        User profile = users.findByUsernameIgnoreCase(username.trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profile not found."));
        UUID viewerId = currentUserOrNull();
        int safeSize = Math.min(30, Math.max(1, size));
        int safePage = Math.max(0, page);
        String sql = feedSelect() + " where p.user_id = ? order by p.created_at desc limit ? offset ?";
        return jdbc.query(sql, (rs, row) -> mapPost(rs), viewerId, profile.getId(), safeSize, safePage * safeSize);
    }

    @PostMapping("/posts/{postId}/like")
    @Transactional
    public LikeResponse toggleLike(@PathVariable UUID postId) {
        User viewer = currentUser();
        Integer exists = jdbc.queryForObject(
                "select count(*) from public.post_likes where post_id = ? and user_id = ?",
                Integer.class, postId, viewer.getId());
        if (exists != null && exists > 0) {
            jdbc.update("delete from public.post_likes where post_id = ? and user_id = ?", postId, viewer.getId());
            return likeState(postId, viewer.getId(), false);
        }
        int inserted = jdbc.update(
                "insert into public.post_likes(post_id,user_id) values (?,?) on conflict do nothing",
                postId, viewer.getId());
        return likeState(postId, viewer.getId(), inserted > 0 || isLiked(postId, viewer.getId()));
    }

    @GetMapping("/posts/{postId}")
    public FeedPost getPost(@PathVariable UUID postId) {
        UUID viewerId = currentUserOrNull();
        List<FeedPost> result = jdbc.query(feedSelect() + " where p.id = ? limit 1",
                (rs, row) -> mapPost(rs), viewerId, postId);
        if (result.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found.");
        return result.get(0);
    }

    @GetMapping("/posts/{postId}/likes")
    public List<PersonResponse> postLikes(@PathVariable UUID postId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        ensurePostExists(postId);
        return jdbc.query("""
                select u.id::text, u.name, u.username, u.avatar_url
                from public.post_likes l join public.users u on u.id=l.user_id
                where l.post_id=? order by l.created_at desc limit ? offset ?
                """, (rs,row) -> new PersonResponse(rs.getString("id"), rs.getString("name"),
                rs.getString("username"), rs.getString("avatar_url")),
                postId, Math.min(50, Math.max(1,size)), Math.max(0,page)*Math.min(50, Math.max(1,size)));
    }

    @GetMapping("/users/{username}/connections")
    public List<PersonResponse> connections(@PathVariable String username,
            @RequestParam(defaultValue = "followers") String type,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        User target = findProfile(username);
        String normalized = type.toLowerCase();
        String sql;
        if ("followers".equals(normalized)) {
            sql = "select u.id::text,u.name,u.username,u.avatar_url from public.user_follows f join public.users u on u.id=f.follower_id where f.following_id=? order by f.created_at desc limit ? offset ?";
        } else if ("following".equals(normalized)) {
            sql = "select u.id::text,u.name,u.username,u.avatar_url from public.user_follows f join public.users u on u.id=f.following_id where f.follower_id=? order by f.created_at desc limit ? offset ?";
        } else {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Type must be followers or following.");
        }
        int safeSize = Math.min(50, Math.max(1,size));
        return jdbc.query(sql, (rs,row) -> new PersonResponse(rs.getString("id"), rs.getString("name"),
                rs.getString("username"), rs.getString("avatar_url")), target.getId(), safeSize, Math.max(0,page)*safeSize);
    }

    @GetMapping("/posts/{postId}/comments")
    public List<CommentResponse> comments(@PathVariable UUID postId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        ensurePostExists(postId);
        int safeSize = Math.min(50, Math.max(1, size));
        int safePage = Math.max(0, page);
        return jdbc.query("""
                select c.id::text, c.body, c.created_at, c.parent_comment_id::text as parent_id,
                       (select count(*) from public.post_comments r where r.parent_comment_id=c.id) as reply_count,
                       u.id::text as user_id, u.name, u.username, u.avatar_url
                from public.post_comments c join public.users u on u.id = c.user_id
                where c.post_id = ? and c.parent_comment_id is null
                order by c.created_at asc limit ? offset ?
                """, (rs, row) -> new CommentResponse(
                    rs.getString("id"), rs.getString("body"), rs.getTimestamp("created_at").toInstant(),
                    rs.getString("user_id"), rs.getString("name"), rs.getString("username"),
                    rs.getString("avatar_url"), rs.getString("parent_id"), rs.getInt("reply_count")),
                postId, safeSize, safePage * safeSize);
    }

    @GetMapping("/posts/{postId}/comments/{commentId}/replies")
    public List<CommentResponse> replies(@PathVariable UUID postId, @PathVariable UUID commentId,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "10") int size) {
        ensurePostExists(postId);
        Boolean parentExists = jdbc.queryForObject("select exists(select 1 from public.post_comments where id=? and post_id=? and parent_comment_id is null)", Boolean.class, commentId, postId);
        if (!Boolean.TRUE.equals(parentExists)) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Comment not found.");
        int safeSize = Math.min(30, Math.max(1,size));
        return jdbc.query("""
                select c.id::text,c.body,c.created_at,c.parent_comment_id::text as parent_id,
                       0 as reply_count,u.id::text as user_id,u.name,u.username,u.avatar_url
                from public.post_comments c join public.users u on u.id=c.user_id
                where c.post_id=? and c.parent_comment_id=? order by c.created_at asc limit ? offset ?
                """, (rs,row) -> new CommentResponse(rs.getString("id"),rs.getString("body"),
                rs.getTimestamp("created_at").toInstant(),rs.getString("user_id"),rs.getString("name"),
                rs.getString("username"),rs.getString("avatar_url"),rs.getString("parent_id"),0),
                postId, commentId, safeSize, Math.max(0,page)*safeSize);
    }

    @PostMapping("/posts/{postId}/comments")
    @Transactional
    public CommentResponse addComment(@PathVariable UUID postId, @RequestBody CommentRequest request) {
        User viewer = currentUser();
        ensurePostExists(postId);
        String body = request == null || request.body() == null ? "" : request.body().trim();
        if (body.isEmpty() || body.length() > 2000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Comments must contain 1–2,000 characters.");
        }
        UUID parentId = request == null ? null : request.parentCommentId();
        if (parentId != null) {
            Boolean parentExists = jdbc.queryForObject("select exists(select 1 from public.post_comments where id=? and post_id=? and parent_comment_id is null)", Boolean.class, parentId, postId);
            if (!Boolean.TRUE.equals(parentExists)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Reply target must be a top-level comment on this post.");
        }
        return jdbc.queryForObject("""
                insert into public.post_comments(post_id,user_id,body,parent_comment_id)
                values (?,?,?,?) returning id::text, body, created_at
                """, (rs, row) -> new CommentResponse(
                    rs.getString("id"), rs.getString("body"), rs.getTimestamp("created_at").toInstant(),
                    viewer.getId().toString(), viewer.getName(), viewer.getUsername(), viewer.getAvatarUrl(),
                    parentId == null ? null : parentId.toString(), 0),
                postId, viewer.getId(), body, parentId);
    }

    @PostMapping("/users/{username}/follow")
    @Transactional
    public FollowResponse follow(@PathVariable String username) {
        User viewer = currentUser();
        User target = findProfile(username);
        if (viewer.getId().equals(target.getId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot follow your own account.");
        }
        jdbc.update("insert into public.user_follows(follower_id,following_id) values (?,?) on conflict do nothing",
                viewer.getId(), target.getId());
        return followState(target.getId(), viewer.getId());
    }

    @DeleteMapping("/users/{username}/follow")
    @Transactional
    public FollowResponse unfollow(@PathVariable String username) {
        User viewer = currentUser();
        User target = findProfile(username);
        jdbc.update("delete from public.user_follows where follower_id = ? and following_id = ?",
                viewer.getId(), target.getId());
        return followState(target.getId(), viewer.getId());
    }

    private String feedSelect() {
        return """
            select p.id::text as id, p.user_id::text as user_id, p.content::text as content,
                   p.created_at, u.name, u.username, u.avatar_url,
                   coalesce(stats.likes,0) as like_count,
                   coalesce(stats.comments,0) as comment_count,
                   exists(select 1 from public.post_likes mine where mine.post_id=p.id and mine.user_id=cast(? as uuid)) as liked_by_me
            from public.posts p
            join public.users u on u.id=p.user_id
            left join lateral (
                select (select count(*) from public.post_likes l where l.post_id=p.id) as likes,
                       (select count(*) from public.post_comments c where c.post_id=p.id) as comments
            ) stats on true
            """;
    }

    private FeedPost mapPost(java.sql.ResultSet rs) throws java.sql.SQLException {
        try {
            return new FeedPost(rs.getString("id"), rs.getString("user_id"), rs.getString("name"),
                    rs.getString("username"), rs.getString("avatar_url"),
                    mapper.readValue(rs.getString("content"), CONTENT_TYPE),
                    rs.getTimestamp("created_at").toInstant(), rs.getInt("like_count"),
                    rs.getInt("comment_count"), rs.getBoolean("liked_by_me"));
        } catch (java.io.IOException exception) {
            throw new java.sql.SQLException("Could not decode post content.", exception);
        }
    }

    private LikeResponse likeState(UUID postId, UUID viewerId, boolean liked) {
        Integer count = jdbc.queryForObject("select count(*) from public.post_likes where post_id = ?", Integer.class, postId);
        return new LikeResponse(liked, count == null ? 0 : count);
    }

    private boolean isLiked(UUID postId, UUID viewerId) {
        Boolean value = jdbc.queryForObject(
                "select exists(select 1 from public.post_likes where post_id=? and user_id=?)",
                Boolean.class, postId, viewerId);
        return Boolean.TRUE.equals(value);
    }

    private FollowResponse followState(UUID targetId, UUID viewerId) {
        Boolean following = jdbc.queryForObject(
                "select exists(select 1 from public.user_follows where follower_id=? and following_id=?)",
                Boolean.class, viewerId, targetId);
        Integer count = jdbc.queryForObject(
                "select count(*) from public.user_follows where following_id=?", Integer.class, targetId);
        return new FollowResponse(Boolean.TRUE.equals(following), count == null ? 0 : count);
    }

    private void ensurePostExists(UUID postId) {
        Boolean exists = jdbc.queryForObject("select exists(select 1 from public.posts where id=?)", Boolean.class, postId);
        if (!Boolean.TRUE.equals(exists)) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found.");
    }

    private User findProfile(String username) {
        return users.findByUsernameIgnoreCase(username.trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profile not found."));
    }

    private User currentUser() {
        String email = currentEmail();
        return users.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }

    private UUID currentUserOrNull() {
        try { return currentUser().getId(); }
        catch (ResponseStatusException exception) { return null; }
    }

    private String currentEmail() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        Object principal = auth.getPrincipal();
        String email = principal instanceof String value ? value
                : principal instanceof OAuth2User google ? google.getAttribute("email") : null;
        if (email == null || email.isBlank()) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        return email.trim();
    }

    public record FeedPost(String id, String userId, String authorName, String authorUsername,
            String authorAvatarUrl, List<Map<String, Object>> content, Instant createdAt,
            int likeCount, int commentCount, boolean likedByMe) {}
    public record LikeResponse(boolean liked, int likeCount) {}
    public record CommentRequest(String body, UUID parentCommentId) {}
    public record CommentResponse(String id, String body, Instant createdAt, String userId,
            String name, String username, String avatarUrl, String parentId, int replyCount) {}
    public record PersonResponse(String id, String name, String username, String avatarUrl) {}
    public record FollowResponse(boolean following, int followerCount) {}
}
