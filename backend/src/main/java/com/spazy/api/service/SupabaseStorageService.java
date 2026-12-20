package com.spazy.api.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.util.Locale;
import java.util.UUID;

@Service
public class SupabaseStorageService {
    private final String url, key, bucket;
    private final HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(15)).build();

    public SupabaseStorageService(@Value("${SUPABASE_URL:}") String url,
                                  @Value("${SUPABASE_SERVICE_ROLE_KEY:}") String key,
                                  @Value("${SUPABASE_STORAGE_BUCKET:spazy-posts}") String bucket) {
        this.url = url == null ? "" : url.replaceAll("/+$", "");
        this.key = key == null ? "" : key;
        this.bucket = bucket;
    }

    public String upload(UUID userId, byte[] bytes, String contentType) {
        if (url.isBlank() || key.isBlank()) throw new IllegalStateException("Supabase Storage is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the backend environment.");
        String extension = switch (contentType.toLowerCase(Locale.ROOT)) {
            case "image/jpeg" -> "jpg"; case "image/png" -> "png"; case "image/webp" -> "webp"; case "image/gif" -> "gif";
            default -> throw new IllegalArgumentException("Unsupported image type.");
        };
        String path = userId + "/" + UUID.randomUUID() + "." + extension;
        String encoded = java.util.Arrays.stream(path.split("/")).map(part -> java.net.URLEncoder.encode(part, java.nio.charset.StandardCharsets.UTF_8).replace("+", "%20")).collect(java.util.stream.Collectors.joining("/"));
        HttpRequest request = HttpRequest.newBuilder().uri(URI.create(url + "/storage/v1/object/" + bucket + "/" + encoded))
                .timeout(Duration.ofSeconds(60)).header("Authorization", "Bearer " + key).header("apikey", key)
                .header("Content-Type", contentType).header("x-upsert", "false").POST(HttpRequest.BodyPublishers.ofByteArray(bytes)).build();
        try {
            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300)
                throw new IllegalStateException("Supabase Storage upload failed (" + response.statusCode() + "). Check the bucket and service-role configuration.");
            return url + "/storage/v1/object/public/" + bucket + "/" + path;
        } catch (java.io.IOException exception) { throw new IllegalStateException("Could not connect to Supabase Storage.", exception); }
        catch (InterruptedException exception) { Thread.currentThread().interrupt(); throw new IllegalStateException("Supabase Storage upload was interrupted.", exception); }
    }

    public boolean isAllowedPublicUrl(String value) {
        return !url.isBlank() && value != null && value.startsWith(url + "/storage/v1/object/public/" + bucket + "/");
    }
}