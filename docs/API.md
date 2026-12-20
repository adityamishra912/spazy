# API contract

JSON requests use `Content-Type: application/json`. Browser requests include the HTTP-only session cookie.

## Authentication
- `POST /api/check/email` — body `{"email":"person@example.com"}`; returns `available` using a case-insensitive database lookup.
- `POST /api/check/username` — body `{"username":"person_01"}`; returns `available` using a case-insensitive database lookup.
- `POST /api/auth/signup` — body `{"email":"...","password":"...","name":"...","username":"..."}`; stores a BCrypt password hash and starts a session.
- `POST /api/auth/login` — body `{"email":"...","password":"..."}`; verifies the password and starts a session.
- `POST /api/auth/logout` — invalidates the current session.
- `GET /api/auth/me` — returns the authenticated user's public account details.
- `GET /api/auth/google/pending` — returns verified Google identity details while a new Google user chooses a username.
- `POST /api/auth/google/complete` — body `{"username":"..."}`; creates the Google-authenticated account and starts a normal app session.
- `GET /oauth2/authorization/google` — starts Google OAuth 2.0.

## Planned
- Feeds: `GET /api/posts/trending`, `/following`, `/recent`.
- Search: `GET /api/search-suggestions?q=...`, `GET /api/search?q=...&type=all|people|posts`.
