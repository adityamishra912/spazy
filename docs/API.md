# spaZy API

## Authentication
- `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`
- `GET /api/auth/me`, `GET /api/auth/csrf`
- `GET /api/check/email?email=...`, `GET /api/check/username?username=...`
- Google OAuth completion: `GET /api/auth/google/pending`, `POST /api/auth/google/complete`

## Profiles
- `GET /api/users/me`, `PATCH /api/users/me`
- `GET /api/profiles/{username}` — public profile, counts and viewer follow state.
- `GET /api/social/profiles/{username}/posts?page=0&size=20` — public profile timeline.
- `POST /api/social/users/{username}/follow`, `DELETE /api/social/users/{username}/follow` — follow/unfollow.

## Posts and media
- `POST /api/posts/media` — authenticated multipart upload; form field `file`; JPG, PNG, WEBP and GIF, max 5 MB. Returns a public Supabase Storage URL.
- `POST /api/posts` — authenticated create; accepts ordered content blocks (max 20):
  - Text: `{"type":"text","text":"..."}`
  - Code: `{"type":"code","language":"java","code":"..."}`
  - Image: `{"type":"image","url":"uploaded storage URL","alt":"..."}`

## Social feed and interactions
- `GET /api/social/feed?type=TRENDING|FOLLOWING|RECENT&page=0&size=20` — authenticated paginated feed. Trending ranks recent engagement, Recent sorts chronologically, Following shows posts from followed accounts.
- `POST /api/social/posts/{postId}/like` — toggle the current user's like; returns current like state and count.
- `GET /api/social/posts/{postId}/comments?page=0&size=20` — list comments.
- `POST /api/social/posts/{postId}/comments` — add a comment; body is `{"body":"..."}` (1–2,000 characters).

## Search and discovery
- `GET /api/search?q=term&type=ALL|PEOPLE|POSTS&page=0&size=10` — authenticated search across profile names/usernames and post text/code blocks. Returns paginated people and post results with counts; size is capped at 20.
- `GET /api/search/suggestions?peopleLimit=6&postLimit=5` — authenticated discovery suggestions based on followed-by counts and recent posts. Limits are capped at 10.

## Account security
- `GET /api/account/security` — current email, auth mode and whether password changes are supported.
- `POST /api/account/email-change/request` — authenticated; body `{"newEmail":"new@example.com","currentPassword":"current password"}`. Sends a 30-minute verification link to the new address. Requires SMTP configuration; maximum three requests per account per hour.
- `POST /api/account/email-change/confirm` — CSRF-protected public callback; body `{"token":"one-time-token"}`. Confirms the new address and invalidates the browser session that opened the link.
- `POST /api/account/password` — authenticated; body `{"currentPassword":"...","newPassword":"..."}`. Requires 10–100 characters with uppercase, lowercase and a digit. Invalidates the current browser session.
- Google-authenticated users manage email/password through Google.

## Health and error responses
- `GET /api/health/live` — process liveness.
- `GET /api/health` — readiness check including PostgreSQL; returns 503 if the database is unavailable.
- API errors use JSON Problem Details with a safe detail, timestamp and request path. Unexpected server errors do not expose stack traces or SQL details.

## Supabase setup
Run migrations `001_initial_schema.sql` through `004_social_features.sql` in order in the Supabase SQL editor. Configure `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in the backend environment. Keep the service-role key server-side only. The backend connects directly to PostgreSQL; apply schema migrations before running the new social endpoints.


## Social discovery and conversations

- `GET /api/social/posts/{postId}` — fetch one complete post for its detail page.
- `GET /api/social/posts/{postId}/likes?page=0&size=20` — paginated list of people who liked a post.
- `GET /api/social/users/{username}/connections?type=followers&page=0&size=20` — paginated followers.
- `GET /api/social/users/{username}/connections?type=following&page=0&size=20` — paginated following list.
- `GET /api/social/posts/{postId}/comments?page=0&size=10` — paginated top-level comments (includes reply counts).
- `GET /api/social/posts/{postId}/comments/{commentId}/replies?page=0&size=10` — paginated replies for a top-level comment.
- `POST /api/social/posts/{postId}/comments` — create a comment with `{"body":"..."}`, or a reply with `{"body":"...","parentCommentId":"<comment UUID>"}`.

Apply Supabase migration `006_threaded_comments.sql` after migrations 001–005 before deploying the threaded-comment API.
