# spaZy architecture

## Boundaries
- Next.js: responsive UI, route rendering, client interactions and GSAP animations.
- Spring Boot: validation, auth/session lifecycle, feed/search logic and upload authorization.
- Supabase PostgreSQL: application records.
- Supabase Storage: post images and avatars; uploads should be authorized by the backend.

## Initial data model
- `users`: UUID, name, case-insensitive unique username/email, auth mode, optional password hash, avatar and bio.
- `posts`: author UUID and ordered JSONB content blocks (text, image, code).

## API roadmap
- `GET /api/health`
- `POST /api/check/email`, `POST /api/check/username`
- `POST /api/auth/signup`, `/api/auth/login`, `/api/auth/logout`
- `GET /api/posts/trending`, `/api/posts/following`, `/api/posts/recent`
- `GET /api/search-suggestions`, `GET /api/search`

## Before production
1. Store BCrypt/Argon2id password hashes only.
2. Persist random opaque session tokens as hashes; raw tokens only in HTTP-only, Secure, SameSite cookies.
3. Re-enable CSRF with a cookie/header token strategy before cookie-authenticated mutations.
4. Implement Google OAuth with state and nonce validation.
5. Validate post block schemas and media type/size/count server-side.
6. Configure Storage policies; never expose service-role credentials in the browser.
7. Add rate limits and exact production CORS origins.

The current availability endpoints validate request shape but do not query the database. Auth endpoints deliberately return 501 until persistence and session handling are implemented; no fake successful login/signup is returned.
