# API contract draft

JSON requests use `Content-Type: application/json`. Session endpoints will use HTTP-only cookies after implementation.

- `POST /api/check/email` — `{ "email": "person@example.com" }`; current response is a syntax-only placeholder.
- `POST /api/check/username` — `{ "username": "person_01" }`; current response is a format-only placeholder.
- Planned signup: `POST /api/auth/signup` — `{ "email", "password", "name", "username" }`.
- Planned login: `POST /api/auth/login` — `{ "email", "password" }`.
- Planned feeds: `GET /api/posts/trending`, `/following`, `/recent`.
- Planned search: `GET /api/search-suggestions?q=...`, `GET /api/search?q=...&type=all|people|posts`.
