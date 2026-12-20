package com.spazy.api.controller;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.spazy.api.model.User;
import com.spazy.api.repository.UserRepository;
import com.spazy.api.service.SupabaseStorageService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api/posts")
public class PostController {
    private final UserRepository users;
    private final JdbcTemplate jdbc;
    private final ObjectMapper mapper;
    private final SupabaseStorageService storage;

    public PostController(UserRepository users, JdbcTemplate jdbc, ObjectMapper mapper, SupabaseStorageService storage) {
        this.users = users; this.jdbc = jdbc; this.mapper = mapper; this.storage = storage;
    }

    @PostMapping(value = "/media", consumes = "multipart/form-data")
    public MediaResponse uploadMedia(@RequestPart("file") MultipartFile file) {
        if (file == null || file.isEmpty()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose an image first.");
        if (file.getSize() > 5L * 1024 * 1024) throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Images must be 5 MB or smaller.");
        String type = file.getContentType();
        if (type == null || !Set.of("image/jpeg", "image/png", "image/webp", "image/gif").contains(type.toLowerCase(Locale.ROOT)))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only JPG, PNG, WEBP and GIF images are supported.");
        User user = currentUser();
        try { return new MediaResponse(storage.upload(user.getId(), file.getBytes(), type)); }
        catch (java.io.IOException exception) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Could not read the selected image."); }
        catch (IllegalStateException exception) { throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, exception.getMessage()); }
    }

    @PostMapping
    @Transactional
    public PostResponse create(@Valid @RequestBody CreatePostRequest request) {
        User user = currentUser();
        int images = 0;
        for (ContentBlock block : request.content()) {
            if (block == null || block.type() == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid content block.");
            switch (block.type()) {
                case "text" -> { if (block.text() == null || block.text().isBlank() || block.text().length() > 10000) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Text blocks must contain 1–10,000 characters."); }
                case "code" -> {
                    if (block.code() == null || block.code().isBlank() || block.code().length() > 20000) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Code blocks must contain 1–20,000 characters.");
                    if (block.language() == null || !Set.of("text","java","javascript","typescript","python","c","cpp","sql","json","bash").contains(block.language())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a supported code language.");
                }
                case "image" -> { images++; if (images > 3 || block.url() == null || !storage.isAllowedPublicUrl(block.url())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Use up to 3 images uploaded to spaZy Storage."); }
                default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported content block type.");
            }
        }
        try {
            String json = mapper.writeValueAsString(request.content());
            UUID id = UUID.randomUUID();
            Instant created = jdbc.queryForObject("insert into public.posts (id,user_id,content) values (?,?,cast(? as jsonb)) returning created_at",
                    (rs, row) -> rs.getTimestamp("created_at").toInstant(), id, user.getId(), json);
            return new PostResponse(id.toString(), user.getId().toString(), request.content(), created);
        } catch (JsonProcessingException exception) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Could not read post content."); }
    }

    private User currentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        Object principal = auth.getPrincipal();
        String email = principal instanceof String value ? value : principal instanceof OAuth2User google ? google.getAttribute("email") : null;
        if (email == null || email.isBlank()) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        return users.findByEmailIgnoreCase(email.trim()).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }

    public record CreatePostRequest(@NotEmpty @Size(max = 20) List<ContentBlock> content) {}
    public record ContentBlock(String type, String text, String language, String code, String url, String alt) {}
    public record MediaResponse(String url) {}
    public record PostResponse(String id, String userId, List<ContentBlock> content, Instant createdAt) {}
}